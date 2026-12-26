// Site layout and routes. Shared by the browser entry (main.tsx) and the build-time pre-renderer (ssr.tsx).
import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { Link, match, navigate, useApp, useLocation } from './lib/app';
import { LangSelect } from './lib/ui';
import { api } from './lib/api';
import { registerSW, resyncPush } from './lib/push';
import { stopTracking, track } from './lib/track';
import { Home, } from './pages/Home';
import { Info } from './pages/Info';
import { Legal } from './pages/Legal';
import { Loads } from './pages/Loads';
import { Send } from './pages/Send';
import { Contact, CONTACT_LABEL } from './pages/Contact';
import { CitiesIndex, CityPage, RoutePageView, SERVICE_LABEL, ServicePageView } from './pages/Seo';
import { SERVICES } from './seo/content';
import { hasFrench, splitPath } from './seo/meta';

// pages behind sign-in load on demand, so public pages download less
const named = <K extends string>(load: () => Promise<Record<K, (p: any) => ReactNode>>, name: K) => lazy(() => load().then((m) => ({ default: m[name] as (p: any) => ReactNode })));
const Account = named(() => import('./pages/Account'), 'Account');
const Notifications = named(() => import('./pages/Account'), 'Notifications');
const NewOrder = named(() => import('./pages/NewOrder'), 'NewOrder');
const Orders = named(() => import('./pages/Orders'), 'Orders');
const OrderPage = named(() => import('./pages/Orders'), 'OrderPage');
const OrderLink = named(() => import('./pages/Orders'), 'OrderLink');
const SignIn = named(() => import('./pages/SignIn'), 'SignIn');
const DriverHome = named(() => import('./pages/driver/Feed'), 'DriverHome');
const Job = named(() => import('./pages/driver/Jobs'), 'Job');
const Jobs = named(() => import('./pages/driver/Jobs'), 'Jobs');
const Earnings = named(() => import('./pages/driver/Money'), 'Earnings');
const Tax = named(() => import('./pages/driver/Money'), 'Tax');
const Setup = named(() => import('./pages/driver/Setup'), 'Setup');
const Trips = named(() => import('./pages/driver/Trips'), 'Trips');

type Route = [string, (p: Record<string, string>) => ReactNode];
const ROUTES: Route[] = [
  ['/contact', () => <Contact />],
  ['/cities', () => <CitiesIndex />],
  ['/cities/:slug', (p) => <CityPage slug={p.slug!} />],
  ['/routes/:slug', (p) => <RoutePageView slug={p.slug!} />],
  ...SERVICES.map((s): Route => [`/${s.slug}`, () => <ServicePageView slug={s.slug} />]),
  ['/', () => <Home />],
  ['/send', () => <Send />],
  ['/send/new', () => <NewOrder />],
  ['/loads', () => <Loads />],
  ['/drive', () => <Info page="drive" />],
  ['/how-it-works', () => <Info page="how" />],
  ['/pricing', () => <Info page="pricing" />],
  ['/safety', () => <Info page="safety" />],
  ['/faq', () => <Info page="faq" />],
  ['/terms', () => <Legal doc="terms" />],
  ['/privacy', () => <Legal doc="privacy" />],
  ['/driver-agreement', () => <Legal doc="driver-agreement" />],
  ['/prohibited-items', () => <Legal doc="prohibited-items" />],
  ['/sign-in', () => <SignIn />],
  ['/account', () => <Account />],
  ['/notifications', () => <Notifications />],
  ['/orders', () => <Orders />],
  ['/orders/:id', (p) => <OrderPage id={p.id!} />],
  ['/o/:id', (p) => <OrderLink id={p.id!} />],
  ['/driver', () => <DriverHome />],
  ['/driver/setup', () => <Setup />],
  ['/driver/trips', () => <Trips />],
  ['/driver/jobs', () => <Jobs />],
  ['/driver/jobs/:id', (p) => <Job id={p.id!} />],
  ['/driver/earnings', () => <Earnings />],
  ['/driver/tax', () => <Tax />],
];

/** App pages (signed-in areas, forms): served as the plain app shell, not indexed. */
export const APP_PATTERNS = ['/send/new', '/sign-in', '/account', '/notifications', '/orders', '/orders/:id', '/o/:id', '/driver', '/driver/setup', '/driver/trips', '/driver/jobs', '/driver/jobs/:id', '/driver/earnings', '/driver/tax', '/driver/loads/:id'];

function Header() {
  const { me, t, site, unread, lang } = useApp();
  const { path: full } = useLocation();
  const path = splitPath(full).base;
  const [open, setOpen] = useState(false);
  const isDriver = Boolean(me?.driver);
  const nav: [string, string][] = [
    ['/send', t('navSend')],
    ['/loads', t('navLoads')],
    [isDriver ? '/driver' : '/drive', isDriver ? t('navDriver') : t('navDrive')],
  ];
  if (me) nav.push(['/orders', t('navOrders')]);
  nav.push(['/contact', CONTACT_LABEL[lang]]);
  const brand = site?.brand ?? 'Hitchload';
  return (
    <header className="site-head">
      <div className="head-inner">
        <Link to="/" className="brand" aria-label={brand}>
          <img src="/logo.svg" alt={brand} className="brand-logo" width="160" height="40" />
        </Link>
        <nav className={`nav ${open ? 'open' : ''}`} aria-label="Main">
          {nav.map(([to, label]) => (
            <Link key={to} to={to} className={path === to || (to !== '/' && path.startsWith(to + '/')) ? 'on' : ''} onClick={() => setOpen(false)} aria-current={path === to ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="head-tools">
          <LangSelect id="lang-head" compact />
          <LangSelect id="lang-mobile" mini />
          {me ? (
            <>
              <Link to="/notifications" className="bell" aria-label={t('navNotifications')}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 22a2.5 2.5 0 0 0 2.45-2h-4.9A2.5 2.5 0 0 0 12 22Zm7-6V11a7 7 0 0 0-5.5-6.84V3a1.5 1.5 0 0 0-3 0v1.16A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2Z" /></svg>
                {unread > 0 ? <span className="badge">{unread > 9 ? '9+' : unread}</span> : null}
              </Link>
              <Link to="/account" className="btn small">{me.name?.split(' ')[0] ?? t('navAccount')}</Link>
            </>
          ) : (
            <Link to={`/sign-in?next=${encodeURIComponent(path === '/' ? '/send' : full)}`} className="btn small primary">{t('signIn')}</Link>
          )}
          <button className="btn small ghost burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const { t, site, lang } = useApp();
  const brand = site?.brand ?? 'Hitchload';
  return (
    <footer className="site-foot">
      <div className="foot-inner">
        <div>
          <Link to="/" className="brand" aria-label={brand}><img src="/logo.svg" alt={brand} className="brand-logo small" width="128" height="32" /></Link>
          <p className="small muted">{t('footerAbout')}</p>
          <p className="small muted">{t('footerLegal')}</p>
        </div>
        <nav className="foot-links small" aria-label="Footer">
          <Link to="/cities">{lang === 'fr' ? 'Villes' : lang === 'ru' ? 'Города' : 'Cities'}</Link>
          {SERVICES.map((s) => <Link key={s.slug} to={`/${s.slug}`}>{SERVICE_LABEL[s.slug]![lang === 'fr' ? 'fr' : lang === 'ru' ? 'ru' : 'en']}</Link>)}
          <Link to="/how-it-works">{t('howPage')}</Link>
          <Link to="/pricing">{t('pricingPage')}</Link>
          <Link to="/safety">{t('safetyPage')}</Link>
          <Link to="/faq">{t('faqPage')}</Link>
          <Link to="/contact">{CONTACT_LABEL[lang]}</Link>
          <Link to="/drive">{t('navDrive')}</Link>
          <Link to="/terms">{t('termsPage')}</Link>
          <Link to="/privacy">{t('privacyPage')}</Link>
          <Link to="/driver-agreement">{lang === 'fr' ? 'Entente avec les chauffeurs' : 'Driver Agreement'}</Link>
          <Link to="/prohibited-items">{lang === 'fr' ? 'Articles interdits' : 'Prohibited items'}</Link>
          {site?.supportEmail ? <a href={`mailto:${site.supportEmail}`}>{t('contact')}: {site.supportEmail}</a> : null}
        </nav>
      </div>
      <p className="small muted copy" id="operator">© {new Date().getFullYear()} {brand} · operated by Hitchload Services (Artur Udovichenko, sole proprietor), Edmonton, Alberta, Canada</p>
    </footer>
  );
}

/** Signed-in users who accepted an older version of the Terms accept the current one before going on. */
function TermsUpdate({ path }: { path: string }) {
  const { t, me, refreshMe } = useApp();
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!me || !me.name || !me.email || me.termsAccepted || ['/terms', '/privacy', '/sign-in', '/driver-agreement', '/prohibited-items'].includes(path)) return null;
  return (
    <div className="page narrow-page" id="terms-update">
      <div className="card hl stack">
        <p>{t('termsUpdated')}</p>
        <label className="check">
          <input id="terms-update-check" type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
          <span>{t('acceptTerms', { terms: '\u0000', privacy: '\u0001' }).split(/(\u0000|\u0001)/).map((part, i) =>
            part === '\u0000' ? <Link key={i} to="/terms">{t('termsLink')}</Link> : part === '\u0001' ? <Link key={i} to="/privacy">{t('privacyLink')}</Link> : <span key={i}>{part}</span>)}</span>
        </label>
        <div><button className="btn primary" id="terms-update-accept" disabled={!ok || busy} onClick={async () => {
          setBusy(true);
          try {
            await api.updateMe({ acceptTerms: true });
            await refreshMe();
          } finally {
            setBusy(false);
          }
        }}>{t('acceptContinue')}</button></div>
      </div>
    </div>
  );
}

function NotFound() {
  const { t } = useApp();
  return (
    <div className="center-page">
      <h1>{t('notFound')}</h1>
      <Link to="/" className="btn primary">{t('goHome')}</Link>
    </div>
  );
}

export function App() {
  const { path: full, query } = useLocation();
  const { fr, base: path } = splitPath(full);
  const { me, ready } = useApp();
  useEffect(() => {
    void registerSW();
  }, []);
  useEffect(() => {
    if (me) void resyncPush();
  }, [me?.id]);
  // anonymous counter: which steps people reach (admins are not counted)
  const toDriver = (query.get('next') ?? '').startsWith('/driver');
  useEffect(() => {
    if (!ready) return;
    if (me?.isAdmin) return stopTracking();
    track('visit');
    if (path === '/drive') track('drive');
    if (path === '/sign-in' && toDriver && !me) track('driver_signin');
    if (path === '/driver/setup' && me && !me.driver) track('driver_form');
    if (path === '/send/new') track('order_form');
  }, [ready, path, me?.id]);
  // old links from emails: /driver/loads/:id → the job page
  useEffect(() => {
    const m = match('/driver/loads/:id', path);
    if (m) navigate(`/driver/jobs/${m.id}`, true);
  }, [path]);
  let page: ReactNode = null;
  for (const [pattern, render] of fr && !hasFrench(path) ? [] : ROUTES) {
    const p = match(pattern, path);
    if (p) {
      page = render(p);
      break;
    }
  }
  return (
    <>
      <Header />
      <TermsUpdate path={path} />
      <main className={path === '/' ? 'main home' : 'main'}><Suspense fallback={<div className="center-page" />}>{page ?? <NotFound />}</Suspense></main>
      <Footer />
    </>
  );
}

