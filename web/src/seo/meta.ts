// Every public page: its title, description, language versions and structured data.
// Used at build time (pre-rendered HTML, sitemap) and in the browser (title on navigation).
import { PLACES, placeBySlug, placeName, provName, type Place } from './places';
import { ROUTES, SERVICES, routeBySlug, serviceBySlug, type SeoLang } from './content';

export const SITE_URL = 'https://hitchload.ca';
/** Date the page texts last changed (sitemap lastmod). Update it when you edit landing-page content. */
export const CONTENT_DATE = '2026-12-04';
const BRAND = 'Hitchload';

/** "/fr/drive" → { fr: true, base: "/drive" }; "/fr" → base "/" */
export function splitPath(path: string): { fr: boolean; base: string } {
  if (path === '/fr' || path === '/fr/') return { fr: true, base: '/' };
  if (path.startsWith('/fr/')) return { fr: true, base: path.slice(3) };
  return { fr: false, base: path };
}

export const langPath = (base: string, lang: SeoLang) => (lang === 'fr' ? (base === '/' ? '/fr' : `/fr${base}`) : base);

interface Def {
  title: Record<SeoLang, string>;
  desc: Record<SeoLang, string>;
  /** has a French version at /fr… */
  fr: boolean;
  jsonld?: (lang: SeoLang) => object[];
}

const ORG = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#org`,
  name: BRAND,
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  email: 'support@hitchload.ca',
  areaServed: { '@type': 'AdministrativeArea', name: 'Alberta, Canada' },
};

const crumbs = (lang: SeoLang, items: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [[lang === 'fr' ? 'Accueil' : 'Home', '/'] as [string, string], ...items].map(([name, base], i) => ({
    '@type': 'ListItem', position: i + 1, name, item: SITE_URL + langPath(base, lang),
  })),
});

const faqLd = (faq: { q: string; a: string }[]) => ({
  '@type': 'FAQPage',
  mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

const STATIC: Record<string, Def> = {
  '/': {
    title: { en: 'Same-Day & Intercity Delivery in Alberta | Hitchload', fr: 'Livraison le jour même et entre villes en Alberta | Hitchload' },
    desc: {
      en: 'Send parcels, furniture, appliances and Marketplace buys with verified drivers already going your way. Same-day delivery in town and trips between Alberta cities: Edmonton, Calgary, Red Deer and more.',
      fr: 'Envoyez colis, meubles, électroménagers et achats Marketplace avec des chauffeurs vérifiés qui vont déjà dans votre direction. Livraison en ville et entre les villes de l’Alberta : Edmonton, Calgary, Red Deer et plus.',
    },
    fr: true,
    jsonld: (lang) => [ORG, { '@type': 'WebSite', '@id': `${SITE_URL}/#site`, name: BRAND, url: SITE_URL + langPath('/', lang), inLanguage: lang === 'fr' ? 'fr-CA' : 'en-CA', publisher: { '@id': `${SITE_URL}/#org` } }],
  },
  '/send': {
    title: { en: 'Find a Driver Going Your Way | Hitchload', fr: 'Trouver un chauffeur qui va dans votre direction | Hitchload' },
    desc: { en: 'Search drivers already driving between two Canadian cities, see when they leave, and send your item with them. Or post an order and let drivers come to you.', fr: 'Cherchez les chauffeurs qui roulent déjà entre deux villes canadiennes, voyez leur heure de départ et envoyez votre article avec eux.' },
    fr: true,
  },
  '/loads': {
    title: { en: 'Delivery Loads for Pickup Trucks, Vans & Hotshots | Hitchload', fr: 'Chargements à livrer pour pick-up et fourgonnettes | Hitchload' },
    desc: { en: 'Open delivery loads posted by customers across Alberta: furniture, appliances, parcels and backhaul loads for drivers with a car, pickup truck, van or trailer.', fr: 'Chargements publiés par des clients partout en Alberta : meubles, électroménagers, colis et chargements de retour pour chauffeurs avec voiture, pick-up, fourgonnette ou remorque.' },
    fr: true,
  },
  '/drive': {
    title: { en: 'Make Money with Your Pickup Truck or Van | Hitchload', fr: 'Gagnez de l’argent avec votre pick-up ou fourgonnette | Hitchload' },
    desc: { en: 'Drive with Hitchload: carry deliveries on trips you already make, take local jobs or hotshot and backhaul loads. Set your own schedule, get paid 72 hours after delivery.', fr: 'Conduisez avec Hitchload : transportez des livraisons pendant vos trajets, prenez des courses en ville ou des chargements de retour. Votre horaire, payé 72 h après la livraison.' },
    fr: true,
  },
  '/how-it-works': {
    title: { en: 'How Hitchload Delivery Works | Hitchload', fr: 'Comment fonctionne la livraison Hitchload | Hitchload' },
    desc: { en: 'Post an order or pick a driver already going your way, agree on the price, pay when a driver confirms, and hand over with a PIN. How it works for customers and drivers.', fr: 'Publiez une commande ou choisissez un chauffeur qui va déjà dans votre direction, convenez du prix, payez à la confirmation et remettez l’article avec un NIP.' },
    fr: true,
  },
  '/pricing': {
    title: { en: 'Delivery Prices and Fees | Hitchload', fr: 'Prix et frais de livraison | Hitchload' },
    desc: { en: 'How delivery prices are set on Hitchload: you agree on the price with the driver, plus a small service fee. Cancellation rules.', fr: 'Comment les prix sont fixés sur Hitchload : vous convenez du prix avec le chauffeur, plus de petits frais de service. Règles d’annulation.' },
    fr: true,
  },
  '/safety': {
    title: { en: 'Safety, Insurance and Driver Checks | Hitchload', fr: 'Sécurité, assurance et vérification des chauffeurs | Hitchload' },
    desc: { en: 'How drivers are approved, who is responsible for the goods, photos at pickup and delivery, and PIN handover. What cannot be sent.', fr: 'Comment les chauffeurs sont approuvés, qui est responsable des marchandises, photos au ramassage et à la livraison, remise avec NIP.' },
    fr: true,
  },
  '/faq': {
    title: { en: 'Delivery Questions and Answers (FAQ) | Hitchload', fr: 'Questions fréquentes sur la livraison | Hitchload' },
    desc: { en: 'When your card is charged, insurance, which cities we cover, Marketplace pickups, small moves and what drivers need. Answers to common questions.', fr: 'Quand votre carte est débitée, assurance, villes desservies, achats Marketplace, petits déménagements et exigences pour les chauffeurs.' },
    fr: true,
  },
  '/contact': {
    title: { en: 'Contact Us: Support and Complaints | Hitchload', fr: 'Nous joindre : soutien et plaintes | Hitchload' },
    desc: { en: 'Questions, complaints or a problem with a delivery: how to report a problem on an order and how to write to Hitchload support.', fr: 'Questions, plaintes ou problème de livraison : comment signaler un problème sur une commande et écrire au soutien Hitchload.' },
    fr: true,
  },
  '/terms': {
    title: { en: 'Terms of Service | Hitchload', fr: 'Conditions d’utilisation | Hitchload' },
    desc: { en: 'The terms for using the Hitchload delivery marketplace: orders, fees, cancellations, items, disputes and liability.', fr: 'Les conditions d’utilisation de Hitchload : commandes, frais, annulations, articles, différends et responsabilité.' },
    fr: true,
  },
  '/privacy': {
    title: { en: 'Privacy Policy | Hitchload', fr: 'Politique de confidentialité | Hitchload' },
    desc: { en: 'What personal information Hitchload collects, why, who it is shared with, how long it is kept and your rights.', fr: 'Quels renseignements personnels Hitchload recueille, pourquoi, avec qui ils sont communiqués, combien de temps ils sont conservés et vos droits.' },
    fr: true,
  },
  '/driver-agreement': {
    title: { en: 'Driver Agreement | Hitchload', fr: 'Entente avec les chauffeurs | Hitchload' },
    desc: { en: 'The agreement between Hitchload and independent drivers: requirements, insurance, payment, taxes and conduct.', fr: 'L’entente entre Hitchload et les chauffeurs indépendants : exigences, assurance, paiement, impôts et conduite.' },
    fr: true,
  },
  '/prohibited-items': {
    title: { en: 'Prohibited Items | Hitchload', fr: 'Articles interdits | Hitchload' },
    desc: { en: 'Items that cannot be sent or carried through Hitchload: dangerous goods, weapons, illegal goods, valuables, animals and more.', fr: 'Articles qui ne peuvent pas être expédiés ni transportés par Hitchload : marchandises dangereuses, armes, biens illégaux, objets de valeur, animaux et plus.' },
    fr: true,
  },
  '/cities': {
    title: { en: 'Delivery by City: Alberta, BC, Ontario, Quebec & More | Hitchload', fr: 'Livraison par ville : Alberta, C.-B., Ontario, Québec | Hitchload' },
    desc: { en: 'Local and intercity delivery in cities across Alberta, British Columbia, Saskatchewan, Manitoba, Ontario, Quebec, Yukon and the Northwest Territories.', fr: 'Livraison locale et entre villes en Alberta, en Colombie-Britannique, en Saskatchewan, au Manitoba, en Ontario, au Québec, au Yukon et dans les T.N.-O.' },
    fr: true,
    jsonld: (lang) => [crumbs(lang, [[lang === 'fr' ? 'Villes' : 'Cities', '/cities']])],
  },
};

function cityDef(p: Place): Def {
  const n = { en: placeName(p, 'en'), fr: placeName(p, 'fr') };
  const pv = { en: provName(p.province, 'en'), fr: provName(p.province, 'fr') };
  return {
    title: { en: `${n.en} Delivery & Courier Service | Hitchload`, fr: `Livraison et messagerie à ${n.fr} | Hitchload` },
    desc: {
      en: `Same-day delivery in ${n.en}, ${p.province}: furniture, appliances, Facebook Marketplace and Kijiji pickups, small moves and trips to ${p.near.slice(0, 2).join(' and ')}. Verified local drivers.`,
      fr: `Livraison le jour même à ${n.fr} : meubles, électroménagers, achats Marketplace et Kijiji, petits déménagements et trajets vers ${p.near.slice(0, 2).join(' et ')}. Chauffeurs vérifiés.`,
    },
    fr: true,
    jsonld: (lang) => [
      {
        '@type': 'Service',
        name: lang === 'fr' ? `Livraison à ${n.fr}` : `Delivery in ${n.en}`,
        serviceType: lang === 'fr' ? 'Livraison locale et messagerie' : 'Local delivery and courier',
        provider: { '@id': `${SITE_URL}/#org` },
        areaServed: { '@type': 'City', name: n[lang], containedInPlace: { '@type': 'AdministrativeArea', name: pv[lang] } },
        url: SITE_URL + langPath(`/cities/${p.slug}`, lang),
      },
      crumbs(lang, [[lang === 'fr' ? 'Villes' : 'Cities', '/cities'], [n[lang], `/cities/${p.slug}`]]),
      faqLd(cityFaq(p, lang)),
    ],
  };
}

/** City-page questions; also shown on the page. */
export function cityFaq(p: Place, lang: SeoLang): { q: string; a: string }[] {
  const n = placeName(p, lang);
  const near = p.near.slice(0, 3).join(', ');
  return lang === 'fr'
    ? [
        { q: `Puis-je faire livrer quelque chose le jour même à ${n} ?`, a: `Oui. Publiez une commande avec une plage de chargement aujourd’hui : les chauffeurs proches de ${n} reçoivent une notification et confirment s’ils peuvent la prendre. Votre carte n’est débitée qu’à la confirmation.` },
        { q: `Livrez-vous aussi autour de ${n} ?`, a: `Oui, entre autres vers ${near}. Indiquez l’adresse de livraison ; les chauffeurs qui vont dans ce secteur verront la commande.` },
        { q: `Combien coûte une livraison à ${n} ?`, a: `Vous voyez un prix suggéré selon la taille et la distance, que vous pouvez accepter ou modifier ; le chauffeur l’accepte ou fait une contre-offre. Les frais de service sont détaillés sur la page des prix.` },
      ]
    : [
        { q: `Can I get something delivered the same day in ${n}?`, a: `Yes. Post an order with a loading window today: drivers near ${n} get a notification and confirm if they can take it. Your card is charged only when a driver confirms.` },
        { q: `Do you deliver around ${n} too?`, a: `Yes, including ${near}. Enter the drop-off address; drivers heading that way will see the order.` },
        { q: `How much does delivery in ${n} cost?`, a: `You see a suggested price for the size and distance and can accept it or set your own; the driver accepts or makes a counter-offer. Service fees are listed on the pricing page.` },
      ];
}

function serviceDef(slug: string): Def | null {
  const s = serviceBySlug(slug);
  if (!s) return null;
  return {
    title: { en: s.title.en.includes(BRAND) ? s.title.en : `${s.title.en} | ${BRAND}`, fr: s.title.fr.includes(BRAND) ? s.title.fr : `${s.title.fr} | ${BRAND}` },
    desc: s.desc,
    fr: true,
    jsonld: (lang) => [
      { '@type': 'Service', name: s.h1[lang], serviceType: s.h1[lang], provider: { '@id': `${SITE_URL}/#org` }, areaServed: { '@type': 'AdministrativeArea', name: 'Alberta, Canada' }, url: SITE_URL + langPath(`/${s.slug}`, lang) },
      crumbs(lang, [[s.h1[lang], `/${s.slug}`]]),
      faqLd(s.faq.map((f) => ({ q: f.q[lang], a: f.a[lang] }))),
    ],
  };
}

function routeDef(slug: string): Def | null {
  const r = routeBySlug(slug);
  if (!r) return null;
  const a = placeBySlug(r.a)!;
  const b = placeBySlug(r.b)!;
  const n = (p: Place, l: SeoLang) => placeName(p, l);
  return {
    title: { en: `${n(a, 'en')} to ${n(b, 'en')} Delivery & Shipping | Hitchload`, fr: `Livraison ${n(a, 'fr')} – ${n(b, 'fr')} | Hitchload` },
    desc: {
      en: `Send furniture, boxes and Marketplace buys between ${n(a, 'en')} and ${n(b, 'en')} with drivers already making the trip, in both directions. See departures and agree on the price.`,
      fr: `Envoyez meubles, boîtes et achats Marketplace entre ${n(a, 'fr')} et ${n(b, 'fr')} avec des chauffeurs qui font déjà le trajet, dans les deux sens.`,
    },
    fr: true,
    jsonld: (lang) => [
      { '@type': 'Service', name: lang === 'fr' ? `Livraison ${n(a, 'fr')} – ${n(b, 'fr')}` : `${n(a, 'en')} to ${n(b, 'en')} delivery`, provider: { '@id': `${SITE_URL}/#org` }, areaServed: [a, b].map((p) => ({ '@type': 'City', name: n(p, lang) })), url: SITE_URL + langPath(`/routes/${r.slug}`, lang) },
      crumbs(lang, [[lang === 'fr' ? 'Villes' : 'Cities', '/cities'], [lang === 'fr' ? `${n(a, 'fr')} – ${n(b, 'fr')}` : `${n(a, 'en')} to ${n(b, 'en')}`, `/routes/${r.slug}`]]),
    ],
  };
}

function def(base: string): Def | null {
  if (STATIC[base]) return STATIC[base]!;
  let m = /^\/cities\/([a-z0-9-]+)$/.exec(base);
  if (m) {
    const p = placeBySlug(m[1]!);
    return p ? cityDef(p) : null;
  }
  m = /^\/routes\/([a-z0-9-]+)$/.exec(base);
  if (m) return routeDef(m[1]!);
  m = /^\/([a-z0-9-]+)$/.exec(base);
  if (m) return serviceDef(m[1]!);
  return null;
}

/** All public, indexable base paths (English URLs). */
export function publicPaths(): string[] {
  return [
    ...Object.keys(STATIC),
    ...SERVICES.map((s) => `/${s.slug}`),
    ...PLACES.map((p) => `/cities/${p.slug}`),
    ...ROUTES.map((r) => `/routes/${r.slug}`),
  ];
}

export interface PageMeta {
  lang: SeoLang;
  base: string;
  path: string;
  title: string;
  desc: string;
  canonical: string;
  alternates: { hreflang: string; href: string }[];
  jsonld: object[];
}

/** Meta for a public page URL, or null if it is not one (app pages, unknown paths, /fr pages without a French version). */
export function pageMeta(path: string): PageMeta | null {
  const { fr, base } = splitPath(path);
  const d = def(base);
  if (!d || (fr && !d.fr)) return null;
  const lang: SeoLang = fr ? 'fr' : 'en';
  const en = SITE_URL + langPath(base, 'en');
  const alternates = d.fr
    ? [{ hreflang: 'en-CA', href: en }, { hreflang: 'fr-CA', href: SITE_URL + langPath(base, 'fr') }, { hreflang: 'x-default', href: en }]
    : [];
  return {
    lang,
    base,
    path: langPath(base, lang),
    title: d.title[lang],
    desc: d.desc[lang],
    canonical: SITE_URL + langPath(base, lang),
    alternates,
    jsonld: (d.jsonld?.(lang) ?? []).map((x) => ({ '@context': 'https://schema.org', ...x })),
  };
}

export const hasFrench = (base: string) => Boolean(def(base)?.fr);
