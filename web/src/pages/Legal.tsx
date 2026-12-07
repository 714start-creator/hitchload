// Terms, Driver Agreement, Privacy Policy and Prohibited Items: rendered from the Markdown texts in src/legal.
// English and French only; every other site language shows English.
import { Fragment, type ReactNode } from 'react';
import { Link, useApp } from '../lib/app';
import { legalText, type LegalDoc } from '../legal';

/** **bold**, *italic* and [text](href) inside one line. */
function inline(s: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const k = `${key}-${i++}`;
    if (m[1] !== undefined) out.push(<b key={k}>{inline(m[1], k)}</b>);
    else if (m[2] !== undefined) out.push(<i key={k}>{m[2]}</i>);
    else {
      const href = m[4]!;
      out.push(href.startsWith('/') ? <Link key={k} to={href}>{m[3]}</Link> : <a key={k} href={href} rel="noopener">{m[3]}</a>);
    }
    last = re.lastIndex;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

/** The small Markdown subset the legal texts use: #/## headings, paragraphs and "- " lists. */
export function renderLegal(md: string): ReactNode {
  const blocks = md.trim().split(/\n\s*\n/);
  return blocks.map((b, n) => {
    const key = `b${n}`;
    const lines = b.split('\n');
    if (lines.every((l) => l.startsWith('- '))) return <ul key={key}>{lines.map((l, j) => <li key={j}>{inline(l.slice(2), `${key}-${j}`)}</li>)}</ul>;
    if (b.startsWith('## ')) return <h2 key={key} id={b.slice(3).replace(/^(\d+)\..*/, 's$1')}>{inline(b.slice(3), key)}</h2>;
    if (b.startsWith('# ')) return <h1 key={key}>{inline(b.slice(2), key)}</h1>;
    return <p key={key}>{lines.map((l, j) => <Fragment key={j}>{j ? <br /> : null}{inline(l, `${key}-${j}`)}</Fragment>)}</p>;
  });
}

export function Legal({ doc }: { doc: LegalDoc }) {
  const { lang } = useApp();
  return <article className="page prose legal" id={`legal-${doc}`}>{renderLegal(legalText(doc, lang))}</article>;
}
