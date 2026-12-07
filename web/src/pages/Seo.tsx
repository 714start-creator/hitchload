// Landing pages for search: cities, services and intercity routes, in English (/…) and French (/fr/…).
import { Link, useApp, useLocation } from '../lib/app';
import { RouteSearch } from './Home';
import { PLACES, PROVINCES, nearestPlaces, placeBySlug, placeName, provName, type Place } from '../seo/places';
import { ROUTES, SERVICES, routeBySlug, serviceBySlug, type Faq, type SeoLang, type Section } from '../seo/content';
import { cityFaq, splitPath } from '../seo/meta';

/** Language of a landing page comes from its URL, not from the visitor's setting. */
export function useSeoLang(): SeoLang {
  const { path } = useLocation();
  return splitPath(path).fr ? 'fr' : 'en';
}

const T = {
  en: {
    home: 'Home', cities: 'Cities', services: 'Services', routes: 'Popular intercity routes',
    post: 'Post an order', find: 'Find drivers', drive: 'Drive and earn', loads: 'See open loads',
    whatSend: (c: string) => `What you can send in ${c}`,
    around: (c: string) => `Around ${c}`,
    nearTowns: 'Nearby communities', roads: 'Main roads',
    intercity: (c: string) => `Intercity delivery from ${c}`,
    intercityText: (c: string) => `Drivers leave ${c} for other cities every day. Pick a city to see who is going there, or post an order and drivers on that route get notified.`,
    driveIn: (c: string) => `Drive in ${c}`,
    driveText: (c: string) => `Have a pickup truck, a van, a trailer or just a big trunk? Post the trips you already make from ${c} and take the loads that fit. You choose the jobs and get paid every week.`,
    faq: 'Questions',
    otherServices: 'Other services', popularCities: 'Popular cities',
    allCities: 'All cities',
    onTheWay: 'Towns on the way', both: 'Both directions',
    bothText: (a: string, b: string) => `Drivers post trips from ${a} to ${b} and back. Search either direction; if nobody is going on your dates, post the order and turn on route alerts.`,
    whatRoute: 'What people send on this route',
    citiesH1: 'Delivery across Alberta, city by city',
    citiesLead: 'Local same-day delivery and trips between Alberta cities with verified drivers: Edmonton, Calgary, Red Deer, Lethbridge, Grande Prairie and more. Choose your city.',
    noPrice: 'You agree on the price with the driver for each order.',
  },
  fr: {
    home: 'Accueil', cities: 'Villes', services: 'Services', routes: 'Trajets populaires entre villes',
    post: 'Publier une commande', find: 'Trouver un chauffeur', drive: 'Conduire et gagner', loads: 'Voir les chargements',
    whatSend: (c: string) => `Ce que vous pouvez envoyer à ${c}`,
    around: (c: string) => `Autour de ${c}`,
    nearTowns: 'Localités voisines', roads: 'Grands axes',
    intercity: (c: string) => `Livraison entre villes depuis ${c}`,
    intercityText: (c: string) => `Des chauffeurs partent de ${c} vers d’autres villes chaque jour. Choisissez une ville pour voir qui y va, ou publiez une commande : les chauffeurs de ce trajet seront avertis.`,
    driveIn: (c: string) => `Conduire à ${c}`,
    driveText: (c: string) => `Vous avez un pick-up, une fourgonnette, une remorque ou simplement un grand coffre ? Publiez les trajets que vous faites déjà depuis ${c} et prenez les chargements qui conviennent. Vous choisissez vos courses et êtes payé chaque semaine.`,
    faq: 'Questions',
    otherServices: 'Autres services', popularCities: 'Villes populaires',
    allCities: 'Toutes les villes',
    onTheWay: 'Villes sur le trajet', both: 'Dans les deux sens',
    bothText: (a: string, b: string) => `Les chauffeurs publient des trajets de ${a} à ${b} et retour. Cherchez dans un sens ou dans l’autre ; si personne ne part à vos dates, publiez la commande et activez les alertes de trajet.`,
    whatRoute: 'Ce qu’on envoie sur ce trajet',
    citiesH1: 'Livraison partout en Alberta, ville par ville',
    citiesLead: 'Livraison locale le jour même et trajets entre les villes de l’Alberta avec des chauffeurs vérifiés : Edmonton, Calgary, Red Deer, Lethbridge, Grande Prairie et plus. Choisissez votre ville.',
    noPrice: 'Vous convenez du prix avec le chauffeur pour chaque commande.',
  },
};

/** Short names of the services, for link lists (also used on the home page and in the footer). */
export const SERVICE_LABEL: Record<string, Record<'en' | 'fr' | 'ru', string>> = {
  'same-day-delivery': { en: 'Same-day delivery', fr: 'Livraison le jour même', ru: 'Доставка в тот же день' },
  'furniture-delivery': { en: 'Furniture delivery', fr: 'Livraison de meubles', ru: 'Доставка мебели' },
  'appliance-delivery': { en: 'Appliance delivery', fr: 'Livraison d’électroménagers', ru: 'Доставка бытовой техники' },
  'marketplace-delivery': { en: 'Marketplace & Kijiji pickup', fr: 'Ramassage Marketplace et Kijiji', ru: 'Покупки с Marketplace и Kijiji' },
  'store-pickup': { en: 'Store pickup (IKEA, Home Depot)', fr: 'Retrait en magasin (IKEA, Home Depot)', ru: 'Из магазина (IKEA, Home Depot)' },
  'small-moves': { en: 'Small moves', fr: 'Petits déménagements', ru: 'Небольшие переезды' },
  'junk-removal': { en: 'Junk removal', fr: 'Enlèvement de déchets', ru: 'Вывоз мусора' },
};

/** The biggest cities, linked from the home page, service pages and the footer. */
export const TOP_CITIES = ['edmonton', 'calgary', 'red-deer', 'lethbridge', 'st-albert', 'airdrie', 'medicine-hat', 'grande-prairie', 'fort-mcmurray', 'lloydminster'].filter((s) => placeBySlug(s));

const searchValue = (p: Place) => `${p.city}, ${p.province}`;

function Crumbs({ items }: { items: [string, string][] }) {
  const l = useSeoLang();
  const all: [string, string][] = [[T[l].home, '/'], ...items];
  return (
    <nav className="crumbs small muted" aria-label="Breadcrumb">
      {all.map(([name, to], i) => (
        <span key={to}>
          {i > 0 ? ' › ' : ''}
          {i < all.length - 1 ? <Link to={to}>{name}</Link> : <span aria-current="page">{name}</span>}
        </span>
      ))}
    </nav>
  );
}

function Sections({ list }: { list: Section[] }) {
  const l = useSeoLang();
  return (
    <>
      {list.map((s) => (
        <section key={s.h.en}>
          <h2>{s.h[l]}</h2>
          {s.p?.map((p) => <p key={p.en}>{p[l]}</p>)}
          {s.li ? <ul>{s.li.map((x) => <li key={x.en}>{x[l]}</li>)}</ul> : null}
        </section>
      ))}
    </>
  );
}

function FaqList({ items }: { items: { q: string; a: string }[] }) {
  const l = useSeoLang();
  return (
    <section>
      <h2>{T[l].faq}</h2>
      {items.map((f) => (
        <div key={f.q}>
          <h3>{f.q}</h3>
          <p>{f.a}</p>
        </div>
      ))}
    </section>
  );
}

const faqIn = (faq: Faq[], l: SeoLang) => faq.map((f) => ({ q: f.q[l], a: f.a[l] }));

function ServiceLinks({ exclude }: { exclude?: string }) {
  const l = useSeoLang();
  return (
    <ul className="link-grid">
      {SERVICES.filter((s) => s.slug !== exclude).map((s) => <li key={s.slug}><Link to={`/${s.slug}`}>{SERVICE_LABEL[s.slug]![l]}</Link></li>)}
    </ul>
  );
}

function CityLinks({ slugs }: { slugs: string[] }) {
  const l = useSeoLang();
  return (
    <ul className="link-grid">
      {slugs.map((s) => placeBySlug(s)!).map((p) => <li key={p.slug}><Link to={`/cities/${p.slug}`}>{placeName(p, l)}</Link></li>)}
    </ul>
  );
}

function Ctas() {
  const l = useSeoLang();
  return (
    <div className="row">
      <Link to="/send/new" className="btn primary">{T[l].post}</Link>
      <Link to="/send" className="btn">{T[l].find}</Link>
    </div>
  );
}

// ---------------------------------------------------------------- /cities

export function CitiesIndex() {
  const l = useSeoLang();
  const t = T[l];
  return (
    <article className="page prose seo">
      <Crumbs items={[[t.cities, '/cities']]} />
      <h1>{t.citiesH1}</h1>
      <p className="lead">{t.citiesLead}</p>
      {PROVINCES.filter((pv) => PLACES.some((p) => p.province === pv.code)).map((pv) => (
        <section key={pv.code}>
          <h2>{pv[l]}</h2>
          <CityLinks slugs={PLACES.filter((p) => p.province === pv.code).map((p) => p.slug)} />
        </section>
      ))}
      <section>
        <h2>{t.routes}</h2>
        <RouteLinks />
      </section>
      <section>
        <h2>{t.services}</h2>
        <ServiceLinks />
      </section>
    </article>
  );
}

function RouteLinks({ only }: { only?: string }) {
  const l = useSeoLang();
  const list = ROUTES.filter((r) => !only || r.a === only || r.b === only);
  if (!list.length) return null;
  return (
    <ul className="link-grid">
      {list.map((r) => {
        const a = placeName(placeBySlug(r.a)!, l);
        const b = placeName(placeBySlug(r.b)!, l);
        return <li key={r.slug}><Link to={`/routes/${r.slug}`}>{a} ⇄ {b}</Link></li>;
      })}
    </ul>
  );
}

// ---------------------------------------------------------------- /cities/:slug

export function CityPage({ slug }: { slug: string }) {
  const l = useSeoLang();
  const t = T[l];
  const p = placeBySlug(slug);
  if (!p) return null;
  const n = placeName(p, l);
  const pv = provName(p.province, l);
  const near = nearestPlaces(p, 6);
  return (
    <article className="page prose seo">
      <Crumbs items={[[t.cities, '/cities'], [n, `/cities/${p.slug}`]]} />
      <h1>{l === 'fr' ? `Livraison et messagerie à ${n} (${pv})` : `Delivery and courier service in ${n}, ${pv}`}</h1>
      <p className="lead">{p.note[l]}</p>
      <p>{l === 'fr'
        ? `Sur Hitchload, des chauffeurs vérifiés de ${n} transportent colis, meubles, électroménagers et achats Marketplace pendant des trajets qu’ils font déjà — le jour même en ville ou vers une autre ville. ${t.noPrice}`
        : `On Hitchload, verified drivers in ${n} carry parcels, furniture, appliances and Marketplace buys on trips they are already making — the same day across town or to another city. ${t.noPrice}`}</p>
      <div className="seo-search"><RouteSearch initialFrom={searchValue(p)} compact /></div>
      <section>
        <h2>{t.whatSend(n)}</h2>
        <ServiceLinks />
      </section>
      <section>
        <h2>{t.around(n)}</h2>
        <p><b>{t.nearTowns}:</b> {p.near.join(', ')}.</p>
        <p><b>{t.roads}:</b> {p.roads.join(', ')}.</p>
      </section>
      <section>
        <h2>{t.intercity(n)}</h2>
        <p>{t.intercityText(n)}</p>
        <CityLinks slugs={near.map((x) => x.slug)} />
        <RouteLinks only={p.slug} />
      </section>
      <section>
        <h2>{t.driveIn(n)}</h2>
        <p>{t.driveText(n)}</p>
        <div className="row"><Link to="/drive" className="btn">{t.drive}</Link><Link to="/loads" className="btn">{t.loads}</Link></div>
      </section>
      <FaqList items={cityFaq(p, l)} />
      <Ctas />
    </article>
  );
}

// ---------------------------------------------------------------- /<service>

export function ServicePageView({ slug }: { slug: string }) {
  const l = useSeoLang();
  const t = T[l];
  const s = serviceBySlug(slug);
  if (!s) return null;
  return (
    <article className="page prose seo">
      <Crumbs items={[[s.h1[l], `/${s.slug}`]]} />
      <h1>{s.h1[l]}</h1>
      <p className="lead">{s.lead[l]}</p>
      <Ctas />
      <Sections list={s.sections} />
      <FaqList items={faqIn(s.faq, l)} />
      <section>
        <h2>{t.popularCities}</h2>
        <CityLinks slugs={TOP_CITIES} />
        <p><Link to="/cities">{t.allCities} →</Link></p>
      </section>
      <section>
        <h2>{t.otherServices}</h2>
        <ServiceLinks exclude={s.slug} />
      </section>
    </article>
  );
}

// ---------------------------------------------------------------- /routes/:slug

export function RoutePageView({ slug }: { slug: string }) {
  const l = useSeoLang();
  const t = T[l];
  const r = routeBySlug(slug);
  if (!r) return null;
  const a = placeBySlug(r.a)!;
  const b = placeBySlug(r.b)!;
  const an = placeName(a, l);
  const bn = placeName(b, l);
  return (
    <article className="page prose seo">
      <Crumbs items={[[t.cities, '/cities'], [`${an} ⇄ ${bn}`, `/routes/${r.slug}`]]} />
      <h1>{l === 'fr' ? `Livraison de ${an} à ${bn} et retour` : `${an} to ${bn} delivery and shipping, both ways`}</h1>
      <p className="lead">{r.note[l]}</p>
      <div className="seo-search"><RouteSearch initialFrom={searchValue(a)} initialTo={searchValue(b)} compact /></div>
      <section>
        <h2>{t.onTheWay}</h2>
        <p>{r.via.join(' · ')}</p>
        <p><b>{t.roads}:</b> {r.roads.join(', ')}.</p>
      </section>
      <section>
        <h2>{t.both}</h2>
        <p>{t.bothText(an, bn)}</p>
      </section>
      <section>
        <h2>{t.whatRoute}</h2>
        <ServiceLinks />
      </section>
      <section>
        <h2>{t.cities}</h2>
        <CityLinks slugs={[a.slug, b.slug]} />
      </section>
      <Ctas />
    </article>
  );
}

// ---------------------------------------------------------------- home page and footer blocks

export function HomeLinks() {
  const { lang } = useApp();
  const l = lang === 'fr' ? 'fr' : lang === 'ru' ? 'ru' : 'en';
  const h = { en: ['What we deliver', 'Popular cities'], fr: ['Ce que nous livrons', 'Villes populaires'], ru: ['Что мы возим', 'Популярные города'] }[l];
  const ll: SeoLang = l === 'fr' ? 'fr' : 'en';
  return (
    <section className="band seo-links">
      <div>
        <h2>{h[0]}</h2>
        <ul className="link-grid">{SERVICES.map((s) => <li key={s.slug}><Link to={`/${s.slug}`}>{SERVICE_LABEL[s.slug]![l]}</Link></li>)}</ul>
      </div>
      <div>
        <h2>{h[1]}</h2>
        <ul className="link-grid">
          {TOP_CITIES.map((c) => placeBySlug(c)!).map((p) => <li key={p.slug}><Link to={`/cities/${p.slug}`}>{placeName(p, ll)}</Link></li>)}
          <li><Link to="/cities">{{ en: 'All cities →', fr: 'Toutes les villes →', ru: 'Все города →' }[l]}</Link></li>
        </ul>
      </div>
    </section>
  );
}
