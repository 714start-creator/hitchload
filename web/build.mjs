// Builds the website into dist/ (served by the API server at /).
//  - JS (split into chunks), CSS and fonts get content hashes so browsers can cache them forever
//  - every public page is pre-rendered to HTML with its own title, description, canonical, hreflang and structured data
//  - sitemap.xml, the app shell for signed-in pages, the 404 page, and .br/.gz copies of text files
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const hash = (b) => createHash('sha256').update(b).digest('hex').slice(0, 10);
const write = async (file, body) => {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, body);
};

await rm('dist', { recursive: true, force: true });
await mkdir('dist', { recursive: true });

// ---------------------------------------------------------------- browser JS
const r = await build({
  entryPoints: { app: 'src/main.tsx' },
  loader: { '.md': 'text' },
  bundle: true,
  minify: true,
  splitting: true,
  format: 'esm',
  target: 'es2020',
  jsx: 'automatic',
  charset: 'utf8',
  outdir: 'dist',
  entryNames: '[name].[hash]',
  chunkNames: 'chunk.[hash]',
  metafile: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
});
const outputs = Object.entries(r.metafile.outputs);
const jsName = outputs.find(([, o]) => o.entryPoint === 'src/main.tsx')[0].replace(/^dist\//, '');

// ---------------------------------------------------------------- fonts (self-hosted, only the subsets the languages need)
const FONTS = [
  ['barlow-semi-condensed', 'Barlow Semi Condensed', [500, 600, 700]],
  ['ibm-plex-sans', 'IBM Plex Sans', [400, 500, 600]],
  ['ibm-plex-mono', 'IBM Plex Mono', [500, 600]],
];
const SUBSETS = ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'];
let fontCss = '';
const fontFile = {};
for (const [pkg, family, weights] of FONTS) {
  for (const w of weights) {
    const css = await readFile(`node_modules/@fontsource/${pkg}/${w}.css`, 'utf8');
    for (const block of css.split('@font-face').slice(1)) {
      const sub = /\/\* [a-z-]+-(latin-ext|latin|cyrillic-ext|cyrillic|greek-ext|greek|vietnamese)-\d+-normal \*\//.exec('/* ' + block.split('/* ')[1]) ?? /files\/[a-z-]+?-(latin-ext|latin|cyrillic-ext|cyrillic|greek-ext|greek|vietnamese)-\d+-normal\.woff2/.exec(block);
      const subset = sub?.[1];
      if (!subset || !SUBSETS.includes(subset)) continue;
      const src = /url\(\.\/files\/([^)]+\.woff2)\)/.exec(block)[1];
      const range = /unicode-range:\s*([^;]+);/.exec(block)?.[1];
      const body = await readFile(`node_modules/@fontsource/${pkg}/files/${src}`);
      const name = src.replace('.woff2', `.${hash(body)}.woff2`);
      fontFile[src] = name;
      await write(`dist/fonts/${name}`, body);
      fontCss += `@font-face{font-family:'${family}';font-style:normal;font-display:swap;font-weight:${w};src:url(/fonts/${name}) format('woff2');${range ? `unicode-range:${range};` : ''}}\n`;
    }
  }
}
const css = Buffer.from(fontCss + (await readFile('src/styles.css', 'utf8')));
const cssName = `styles.${hash(css)}.css`;
await writeFile(`dist/${cssName}`, css);
const preload = ['ibm-plex-sans-latin-400-normal.woff2', 'barlow-semi-condensed-latin-700-normal.woff2']
  .map((f) => `<link rel="preload" href="/fonts/${fontFile[f]}" as="font" type="font/woff2" crossorigin>`)
  .join('\n');

await cp('src/public', 'dist', { recursive: true });

// ---------------------------------------------------------------- pre-rendered pages
await build({
  entryPoints: ['src/ssr.tsx'],
  loader: { '.md': 'text' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  jsx: 'automatic',
  charset: 'utf8',
  outfile: '.ssr/ssr.mjs',
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
});
// the app reads these browser globals while rendering; give it harmless stand-ins
globalThis.addEventListener ??= () => undefined;
globalThis.removeEventListener ??= () => undefined;
const ssr = await import(pathToFileURL(join(process.cwd(), '.ssr/ssr.mjs')).href + `?t=${Date.now()}`);
const { SITE_URL } = ssr;

const template = (await readFile('src/index.html', 'utf8')).replace('/app.js', `/${jsName}`).replace('/styles.css', `/${cssName}`).replace('%PRELOAD%', preload);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const page = ({ lang, head, app, ssrFlag }) => template.replace('%LANG%', lang).replace('%HEAD%', head).replace('%SSR%', ssrFlag ? ' data-ssr="1"' : '').replace('%APP%', app);

function headFor(m) {
  const locale = m.lang === 'fr' ? 'fr_CA' : 'en_CA';
  return [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.desc)}">`,
    `<link rel="canonical" href="${m.canonical}">`,
    ...m.alternates.map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${a.href}">`),
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="Hitchload">`,
    `<meta property="og:locale" content="${locale}">`,
    `<meta property="og:title" content="${esc(m.title)}">`,
    `<meta property="og:description" content="${esc(m.desc)}">`,
    `<meta property="og:url" content="${m.canonical}">`,
    `<meta property="og:image" content="${SITE_URL}/og.png?v=2">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    ...m.jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`),
  ].join('\n');
}

const pages = [];
for (const base of ssr.publicPaths()) {
  for (const lang of ssr.hasFrench(base) ? ['en', 'fr'] : ['en']) {
    const path = ssr.langPath(base, lang);
    const m = ssr.pageMeta(path);
    if (!m) throw new Error(`no meta for ${path}`);
    const app = ssr.render(path, lang);
    if (!app.includes('<h1')) throw new Error(`no <h1> on ${path}`);
    const file = path === '/' ? 'index' : path.slice(1);
    await write(`dist/_pages/${file}.html`, page({ lang, head: headFor(m), app, ssrFlag: true }));
    pages.push({ path, base, alternates: m.alternates });
  }
}

// signed-in and form pages: an empty shell, not indexed
const noindex = (title) => `<title>${title}</title>\n<meta name="robots" content="noindex">`;
await writeFile('dist/app.html', page({ lang: 'en', head: noindex('Hitchload'), app: '', ssrFlag: false }));
await writeFile('dist/404.html', page({ lang: 'en', head: noindex('Page not found · Hitchload'), app: ssr.render('/404', 'en'), ssrFlag: true }));
await writeFile('dist/app-routes.json', JSON.stringify(ssr.APP_PATTERNS));

// sitemap with both language versions of every page
const today = ssr.CONTENT_DATE;
const urls = pages.map((p) => `<url><loc>${SITE_URL}${p.path}</loc><lastmod>${today}</lastmod>${p.alternates.map((a) => `<xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${a.href}"/>`).join('')}</url>`);
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`);
await rm('.ssr', { recursive: true, force: true });

// ---------------------------------------------------------------- compressed copies for the server
async function* walk(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else yield p;
  }
}
let raw = 0;
let br = 0;
for await (const f of walk('dist')) {
  if (!/\.(html|js|css|svg|xml|json|webmanifest|txt)$/.test(f)) continue;
  const body = await readFile(f);
  if (body.length < 1024) continue;
  const b = brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: body.length } });
  await writeFile(f + '.br', b);
  await writeFile(f + '.gz', gzipSync(body, { level: 9 }));
  if (f.endsWith('.js')) {
    raw += body.length;
    br += b.length;
  }
}
const first = r.metafile.outputs[`dist/${jsName}`].bytes;
console.log(`built ${jsName} (${(first / 1024).toFixed(0)} KB first load, ${(raw / 1024).toFixed(0)} KB all JS, ${(br / 1024).toFixed(0)} KB brotli), ${cssName}, ${pages.length} pre-rendered pages`);
