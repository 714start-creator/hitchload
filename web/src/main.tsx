// Browser entry: shows the page. Public pages arrive pre-rendered as HTML and are hydrated; app pages start empty.
import { createRoot, hydrateRoot } from 'react-dom/client';
import { App } from './App';
import { AppProvider } from './lib/app';

const root = document.getElementById('root')!;
const tree = (
  <AppProvider>
    <App />
  </AppProvider>
);
// pre-rendered pages: reuse the HTML; if the visitor's language or session differs, React re-renders on its own
if (root.dataset.ssr) hydrateRoot(root, tree, { onRecoverableError: (e) => ((window as any).__hydrationErrors ??= []).push(String(e)) });
else createRoot(root).render(tree);
