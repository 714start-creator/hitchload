// Build-time renderer: turns a public page into HTML (see build.mjs). Runs in Node with a stubbed `location`.
import { renderToString } from 'react-dom/server';
import { App, APP_PATTERNS } from './App';
import { StaticAppProvider } from './lib/app';
import type { Lang } from './lib/i18n';

export { APP_PATTERNS };
export { pageMeta, publicPaths, langPath, hasFrench, SITE_URL, CONTENT_DATE } from './seo/meta';

export function render(path: string, lang: Lang): string {
  (globalThis as any).location = { pathname: path, search: '', hash: '', protocol: 'https:', host: 'hitchload.ca', origin: 'https://hitchload.ca' };
  return renderToString(
    <StaticAppProvider lang={lang}>
      <App />
    </StaticAppProvider>,
  );
}
