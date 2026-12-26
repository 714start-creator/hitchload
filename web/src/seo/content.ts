// Text of the service and route landing pages, in English and French. No prices: the customer and driver agree on one per order.

import { PLACES } from './places';

export type SeoLang = 'en' | 'fr';
export type L = Record<SeoLang, string>;
export interface Section { h: L; p?: L[]; li?: L[] }
export interface Faq { q: L; a: L }

export interface ServicePage {
  slug: string;
  title: L;
  desc: L;
  h1: L;
  lead: L;
  /** what to pre-select as the item size in the order form */
  sections: Section[];
  faq: Faq[];
}

// facts shared by several pages (true for every order on the platform)
const VERIFIED: L = {
  en: 'Before a driver’s first job we ask for a photo of their licence and of their vehicle with the plate, and our team approves the account. Drivers confirm that their auto insurance covers paid deliveries and take responsibility for the goods. Hitchload does not check the policy itself.',
  fr: 'Avant la première course, nous demandons au chauffeur une photo de son permis et de son véhicule avec la plaque, et notre équipe approuve son compte. Le chauffeur confirme que son assurance auto couvre les livraisons rémunérées et assume la responsabilité des marchandises. Hitchload ne vérifie pas la police elle-même.',
};
const PIN: L = {
  en: 'The driver photographs the item at pickup and again at the drop-off. You check the delivery photo, and only then give the driver the PIN that closes the order.',
  fr: 'Le chauffeur photographie l’article au ramassage et à la livraison. Vous vérifiez la photo de livraison, et seulement ensuite vous lui donnez le NIP qui clôt la commande.',
};
const CHARGE: L = {
  en: 'Posting an order is free. Your card is charged only when a driver confirms; if nobody does, nothing is charged.',
  fr: 'Publier une commande est gratuit. Votre carte n’est débitée que lorsqu’un chauffeur confirme ; sinon, rien n’est débité.',
};
const PRICE: L = {
  en: 'You see a suggested price for the size and distance, and you can accept it or set your own. Drivers accept it or make one counter-offer.',
  fr: 'Vous voyez un prix suggéré selon la taille et la distance, que vous pouvez accepter ou modifier. Les chauffeurs l’acceptent ou font une contre-offre.',
};
const DESCRIBE: L = {
  en: 'Write in the description how many floors, whether there is an elevator and whether you need help carrying. The driver reads it before taking the job.',
  fr: 'Indiquez dans la description le nombre d’étages, s’il y a un ascenseur et si vous avez besoin d’aide pour porter. Le chauffeur le lit avant d’accepter.',
};

export const SERVICES: ServicePage[] = [
  {
    slug: 'same-day-delivery',
    title: { en: 'Same-Day Delivery & Courier Service in Alberta', fr: 'Livraison le jour même et service de messagerie en Alberta' },
    desc: {
      en: 'Same-day delivery across town with verified local drivers: parcels, boxes, furniture and store pickups. Post your order, a driver confirms, track it to the door.',
      fr: 'Livraison le jour même en ville avec des chauffeurs locaux vérifiés : colis, boîtes, meubles et retraits en magasin. Publiez votre commande, un chauffeur confirme, suivez-la jusqu’à la porte.',
    },
    h1: { en: 'Same-day delivery and courier service with local drivers', fr: 'Livraison le jour même et messagerie avec des chauffeurs locaux' },
    lead: {
      en: 'Need something across town today? Drivers who are already out in your city see your order and pick it up within your time window. You agree on the price before anyone moves.',
      fr: 'Besoin d’envoyer quelque chose à l’autre bout de la ville aujourd’hui ? Les chauffeurs déjà sur la route voient votre commande et passent la prendre dans votre plage horaire. Le prix est convenu avant le départ.',
    },
    sections: [
      { h: { en: 'What people send the same day', fr: 'Ce qu’on envoie dans la journée' }, li: [
        { en: 'Parcels and envelopes between home, office and job site', fr: 'Colis et enveloppes entre la maison, le bureau et le chantier' },
        { en: 'Boxes, a bike or a TV — up to 25 kg', fr: 'Des boîtes, un vélo ou une télé — jusqu’à 25 kg' },
        { en: 'Furniture and appliances from a store or a seller', fr: 'Des meubles et électroménagers d’un magasin ou d’un vendeur' },
        { en: 'Tools and parts for a job that cannot wait', fr: 'Des outils et des pièces pour un travail urgent' },
      ] },
      { h: { en: 'How same-day works', fr: 'Comment fonctionne le jour même' }, p: [
        { en: 'Set the loading window to today: for example 1 pm to 4 pm. The order goes to drivers near the pickup right away, and they get a notification. Once a driver confirms, you see who is coming and follow the job on the order page.', fr: 'Choisissez une plage de chargement pour aujourd’hui, par exemple de 13 h à 16 h. La commande est envoyée tout de suite aux chauffeurs proches du point de ramassage, qui reçoivent une notification. Dès qu’un chauffeur confirme, vous voyez qui arrive et suivez la course sur la page de la commande.' },
        PRICE, CHARGE,
      ] },
      { h: { en: 'Safe from pickup to drop-off', fr: 'En sécurité du ramassage à la livraison' }, p: [VERIFIED, PIN] },
    ],
    faq: [
      { q: { en: 'How fast can a driver come?', fr: 'En combien de temps un chauffeur peut-il venir ?' }, a: { en: 'It depends on drivers near you at that moment. In larger cities orders posted in the morning are often picked up the same day; choose a wider loading window to get more offers.', fr: 'Cela dépend des chauffeurs proches à ce moment-là. Dans les grandes villes, une commande publiée le matin est souvent ramassée le jour même ; une plage plus large attire plus d’offres.' } },
      { q: { en: 'Can I send to another city the same day?', fr: 'Puis-je envoyer dans une autre ville le jour même ?' }, a: { en: 'Yes, if a driver is making that trip today. Search the route to see drivers already going there and when they leave.', fr: 'Oui, si un chauffeur fait ce trajet aujourd’hui. Cherchez l’itinéraire pour voir les chauffeurs qui y vont déjà et leur heure de départ.' } },
      { q: { en: 'Do I need to be there at pickup?', fr: 'Dois-je être présent au ramassage ?' }, a: { en: 'Someone needs to hand the item over at pickup. At the drop-off the driver sends you a photo, and you give the PIN from the app, wherever you are.', fr: 'Quelqu’un doit remettre l’article au ramassage. À la livraison, le chauffeur vous envoie une photo et vous donnez le NIP depuis l’application, où que vous soyez.' } },
    ],
  },
  {
    slug: 'furniture-delivery',
    title: { en: 'Furniture Delivery: Couches, Beds, Dressers | Local & Intercity', fr: 'Livraison de meubles : canapés, lits, commodes | En ville et entre villes' },
    desc: {
      en: 'Furniture delivery with verified drivers who have a pickup truck, van or trailer. Couches, beds, dressers and tables, across town or to another city. Agree on the price first.',
      fr: 'Livraison de meubles avec des chauffeurs vérifiés qui ont un pick-up, une fourgonnette ou une remorque. Canapés, lits, commodes et tables, en ville ou vers une autre ville.',
    },
    h1: { en: 'Furniture delivery with a pickup truck, van or trailer', fr: 'Livraison de meubles en pick-up, fourgonnette ou remorque' },
    lead: {
      en: 'A couch from a store, a dresser from a seller across town, a bed frame to another city. Drivers with a truck bed or a cargo van to spare take it on a trip they are already making.',
      fr: 'Un canapé du magasin, une commode chez un vendeur à l’autre bout de la ville, un cadre de lit vers une autre ville. Des chauffeurs avec une caisse de pick-up ou une fourgonnette libre l’emportent pendant un trajet qu’ils font déjà.',
    },
    sections: [
      { h: { en: 'What we move', fr: 'Ce que nous transportons' }, li: [
        { en: 'Sofas, sectionals and recliners', fr: 'Canapés, sectionnels et fauteuils inclinables' },
        { en: 'Beds, mattresses and bed frames', fr: 'Lits, matelas et cadres de lit' },
        { en: 'Dressers, wardrobes, bookcases and desks', fr: 'Commodes, armoires, bibliothèques et bureaux' },
        { en: 'Dining tables and chairs, patio sets, flat-pack boxes', fr: 'Tables et chaises, mobilier de jardin, meubles en boîte' },
      ] },
      { h: { en: 'Choose the right size', fr: 'Choisissez la bonne taille' }, p: [
        { en: 'Pick “Furniture” for one piece like a sofa or a dresser, or “Bulky” for a fridge or several big items. Drivers see the size, the photos and the description, and only take what fits their vehicle.', fr: 'Choisissez « Meuble » pour une pièce comme un canapé ou une commode, ou « Volumineux » pour un réfrigérateur ou plusieurs gros articles. Les chauffeurs voient la taille, les photos et la description, et ne prennent que ce qui entre dans leur véhicule.' },
        DESCRIBE,
      ] },
      { h: { en: 'Protected on the way', fr: 'Protégé en route' }, p: [
        PIN,
        { en: 'The driver is responsible for the item, and Hitchload does not insure it. Enter the real value of a valuable piece, so the driver knows what they are taking on, and ask in the chat what their insurance covers.', fr: 'Le chauffeur est responsable de l’article, et Hitchload ne l’assure pas. Indiquez la valeur réelle d’une pièce de valeur pour que le chauffeur sache ce qu’il prend en charge, et demandez-lui dans le clavardage ce que couvre son assurance.' },
      ] },
      { h: { en: 'Pricing', fr: 'Le prix' }, p: [PRICE, CHARGE] },
    ],
    faq: [
      { q: { en: 'Will the driver carry it upstairs?', fr: 'Le chauffeur montera-t-il le meuble à l’étage ?' }, a: { en: 'Write the floors and whether you need help in the description. Drivers who agree to it take the job knowing that; for heavy pieces, plan a second person.', fr: 'Indiquez les étages et si vous avez besoin d’aide dans la description. Le chauffeur qui accepte la course le sait ; pour les pièces lourdes, prévoyez une deuxième personne.' } },
      { q: { en: 'Can you deliver furniture to another city?', fr: 'Pouvez-vous livrer un meuble dans une autre ville ?' }, a: { en: 'Yes. Search the route: drivers already going there take furniture on the way, which usually costs less than a dedicated truck.', fr: 'Oui. Cherchez l’itinéraire : les chauffeurs qui y vont déjà prennent le meuble en route, ce qui coûte généralement moins cher qu’un camion dédié.' } },
      { q: { en: 'Do drivers bring blankets and straps?', fr: 'Les chauffeurs apportent-ils couvertures et sangles ?' }, a: { en: 'Most do. If your piece needs wrapping, say so in the description so the driver comes prepared.', fr: 'La plupart, oui. Si votre meuble doit être emballé, dites-le dans la description pour que le chauffeur vienne préparé.' } },
    ],
  },
  {
    slug: 'appliance-delivery',
    title: { en: 'Appliance Delivery: Fridges, Washers, Stoves | Hitchload', fr: 'Livraison d’électroménagers : réfrigérateurs, laveuses, cuisinières' },
    desc: {
      en: 'Appliance delivery with verified drivers: fridges, washers, dryers, stoves and freezers, from the store, a seller or your old home. Describe the stairs, agree on the price, track the job.',
      fr: 'Livraison d’électroménagers avec des chauffeurs vérifiés : réfrigérateurs, laveuses, sécheuses, cuisinières et congélateurs, du magasin, d’un vendeur ou de votre ancien logement.',
    },
    h1: { en: 'Appliance delivery: fridges, washers, dryers and stoves', fr: 'Livraison d’électroménagers : réfrigérateurs, laveuses, sécheuses et cuisinières' },
    lead: {
      en: 'Bought a used fridge or a new washer and the store wants days and a big fee to deliver it? A driver with a truck and a dolly can bring it today.',
      fr: 'Vous avez acheté un réfrigérateur d’occasion ou une laveuse neuve et le magasin demande des jours d’attente et des frais élevés ? Un chauffeur avec un pick-up et un diable peut l’apporter aujourd’hui.',
    },
    sections: [
      { h: { en: 'Appliances drivers take', fr: 'Les appareils que les chauffeurs prennent' }, li: [
        { en: 'Fridges and chest freezers', fr: 'Réfrigérateurs et congélateurs coffres' },
        { en: 'Washers and dryers', fr: 'Laveuses et sécheuses' },
        { en: 'Stoves, ranges and dishwashers', fr: 'Cuisinières et lave-vaisselle' },
        { en: 'Microwaves, BBQs, air conditioners', fr: 'Micro-ondes, barbecues, climatiseurs' },
      ] },
      { h: { en: 'Before you post', fr: 'Avant de publier' }, li: [
        { en: 'Measure the appliance and the doors it has to fit through', fr: 'Mesurez l’appareil et les portes par lesquelles il doit passer' },
        { en: 'Disconnect it, and drain a washer; a fridge should stand upright after the trip before you plug it in', fr: 'Débranchez-le et videz la laveuse ; un réfrigérateur doit reposer debout après le transport avant d’être rebranché' },
        DESCRIBE,
      ] },
      { h: { en: 'Price and payment', fr: 'Prix et paiement' }, p: [PRICE, CHARGE] },
      { h: { en: 'Who comes', fr: 'Qui vient' }, p: [VERIFIED] },
    ],
    faq: [
      { q: { en: 'Will the driver install the appliance?', fr: 'Le chauffeur installe-t-il l’appareil ?' }, a: { en: 'Delivery means bringing it to the spot you describe. Gas and water hook-ups need a qualified installer.', fr: 'La livraison consiste à l’apporter à l’endroit indiqué. Les branchements au gaz et à l’eau doivent être faits par un installateur qualifié.' } },
      { q: { en: 'Can a fridge lie down in a truck?', fr: 'Un réfrigérateur peut-il être couché dans le camion ?' }, a: { en: 'Upright is best. If you need it upright, write that in the description so only drivers with enough height take the job.', fr: 'Debout, c’est mieux. Si c’est nécessaire, écrivez-le dans la description pour que seuls les chauffeurs avec assez de hauteur prennent la course.' } },
      { q: { en: 'Can the old appliance go to the recycling depot?', fr: 'L’ancien appareil peut-il aller au centre de recyclage ?' }, a: { en: 'Yes: post a second order from your address to the depot. See junk removal.', fr: 'Oui : publiez une deuxième commande de chez vous vers le centre. Voir l’enlèvement de déchets.' } },
    ],
  },
  {
    slug: 'marketplace-delivery',
    title: { en: 'Facebook Marketplace & Kijiji Pickup and Delivery', fr: 'Ramassage et livraison Facebook Marketplace et Kijiji' },
    desc: {
      en: 'Bought something on Facebook Marketplace or Kijiji and have no truck? A verified driver picks it up from the seller and brings it to you, across town or from another city.',
      fr: 'Vous avez acheté sur Facebook Marketplace ou Kijiji et n’avez pas de camion ? Un chauffeur vérifié le récupère chez le vendeur et vous l’apporte, en ville ou depuis une autre ville.',
    },
    h1: { en: 'Facebook Marketplace and Kijiji pickup and delivery', fr: 'Ramassage et livraison pour Facebook Marketplace et Kijiji' },
    lead: {
      en: 'Found the right couch, a dresser or a treadmill on Marketplace or Kijiji, but it is across the city or in another town? A driver picks it up from the seller and brings it to your door.',
      fr: 'Vous avez trouvé le bon canapé, une commode ou un tapis roulant sur Marketplace ou Kijiji, mais il est à l’autre bout de la ville ou dans une autre ville ? Un chauffeur le récupère chez le vendeur et l’apporte chez vous.',
    },
    sections: [
      { h: { en: 'How it works with a seller', fr: 'Comment ça marche avec un vendeur' }, li: [
        { en: 'Agree with the seller on the item and a pickup time window', fr: 'Entendez-vous avec le vendeur sur l’article et une plage de ramassage' },
        { en: 'Post an order: the seller’s address as pickup, yours as drop-off, and photos from the listing', fr: 'Publiez une commande : l’adresse du vendeur comme ramassage, la vôtre comme livraison, avec les photos de l’annonce' },
        { en: 'Pay the seller yourself, by e-transfer for example; the driver does not carry cash', fr: 'Payez vous-même le vendeur, par virement Interac par exemple ; le chauffeur ne transporte pas d’argent' },
        { en: 'The driver photographs the item at pickup, so you see its condition before it leaves', fr: 'Le chauffeur photographie l’article au ramassage : vous voyez son état avant le départ' },
      ] },
      { h: { en: 'From another city', fr: 'Depuis une autre ville' }, p: [
        { en: 'The best deal is often a few hours away. Search the route between the seller’s city and yours: drivers already making that trip pick it up on the way.', fr: 'La meilleure affaire est souvent à quelques heures de route. Cherchez l’itinéraire entre la ville du vendeur et la vôtre : les chauffeurs qui font déjà ce trajet le prennent en route.' },
      ] },
      { h: { en: 'Safe for both sides', fr: 'Sûr pour les deux côtés' }, p: [VERIFIED, PIN] },
      { h: { en: 'Price', fr: 'Le prix' }, p: [PRICE, CHARGE] },
    ],
    faq: [
      { q: { en: 'Can the driver check the item before taking it?', fr: 'Le chauffeur peut-il vérifier l’article avant de le prendre ?' }, a: { en: 'The driver takes photos at pickup and can message you in the order chat if something does not match the listing.', fr: 'Le chauffeur prend des photos au ramassage et peut vous écrire dans le clavardage de la commande si quelque chose ne correspond pas à l’annonce.' } },
      { q: { en: 'Can the driver pay the seller for me?', fr: 'Le chauffeur peut-il payer le vendeur à ma place ?' }, a: { en: 'No. Pay the seller directly before pickup; the driver only moves the item.', fr: 'Non. Payez le vendeur directement avant le ramassage ; le chauffeur ne fait que transporter l’article.' } },
      { q: { en: 'Is this only for Facebook Marketplace and Kijiji?', fr: 'Est-ce seulement pour Facebook Marketplace et Kijiji ?' }, a: { en: 'No. Any private sale works: Craigslist, garage sales, a friend’s place. Hitchload is not affiliated with Meta or Kijiji.', fr: 'Non. Toute vente entre particuliers fonctionne : Craigslist, vente de garage, chez un ami. Hitchload n’est pas affilié à Meta ni à Kijiji.' } },
    ],
  },
  {
    slug: 'store-pickup',
    title: { en: 'Store Pickup & Delivery: IKEA, Home Depot, Costco', fr: 'Retrait et livraison en magasin : IKEA, Home Depot, Costco' },
    desc: {
      en: 'A driver picks up your order from IKEA, Home Depot, Costco, Rona, Lowe’s, Canadian Tire or any store and delivers it the same day. Post the order with your receipt details.',
      fr: 'Un chauffeur récupère votre commande chez IKEA, Home Depot, Costco, Rona, Canadian Tire ou tout autre magasin et la livre le jour même.',
    },
    h1: { en: 'Store pickup and delivery from IKEA, Home Depot, Costco and more', fr: 'Retrait et livraison chez IKEA, Home Depot, Costco et autres' },
    lead: {
      en: 'The flat-pack wardrobe does not fit in your car, and store delivery is days away. Buy online for in-store pickup, and a driver brings it home today.',
      fr: 'L’armoire en boîte n’entre pas dans votre voiture et la livraison du magasin prend des jours. Achetez en ligne avec retrait en magasin, et un chauffeur l’apporte chez vous aujourd’hui.',
    },
    sections: [
      { h: { en: 'Stores people order from', fr: 'Les magasins les plus demandés' }, li: [
        { en: 'IKEA: flat-pack furniture, mattresses, kitchen boxes', fr: 'IKEA : meubles en boîte, matelas, cuisines' },
        { en: 'Home Depot, Rona and Lowe’s: lumber, drywall, tools, appliances', fr: 'Home Depot, Rona et Lowe’s : bois, gypse, outils, électroménagers' },
        { en: 'Costco and Walmart: TVs, patio sets, bulky boxes', fr: 'Costco et Walmart : téléviseurs, mobilier de jardin, grosses boîtes' },
        { en: 'Canadian Tire, Structube, The Brick, Leon’s and local stores', fr: 'Canadian Tire, Structube, The Brick, Leon’s et les commerces locaux' },
      ] },
      { h: { en: 'How to set it up', fr: 'Comment procéder' }, li: [
        { en: 'Order online with in-store pickup and wait for the “ready for pickup” email', fr: 'Commandez en ligne avec retrait en magasin et attendez le courriel « prêt pour le ramassage »' },
        { en: 'Check the store’s rule for someone else picking up; many accept the order number and a name', fr: 'Vérifiez la règle du magasin pour un retrait par une autre personne ; beaucoup acceptent le numéro de commande et un nom' },
        { en: 'Post an order with the store as pickup and add the order number in the chat after a driver confirms', fr: 'Publiez une commande avec le magasin comme ramassage et donnez le numéro de commande dans le clavardage après la confirmation du chauffeur' },
      ] },
      { h: { en: 'Price and safety', fr: 'Prix et sécurité' }, p: [PRICE, CHARGE, VERIFIED] },
    ],
    faq: [
      { q: { en: 'Can the driver buy the item for me?', fr: 'Le chauffeur peut-il acheter l’article pour moi ?' }, a: { en: 'No. Pay for the order with the store yourself; the driver only collects and delivers it.', fr: 'Non. Payez la commande au magasin vous-même ; le chauffeur ne fait que la récupérer et la livrer.' } },
      { q: { en: 'Can you bring lumber or drywall?', fr: 'Pouvez-vous apporter du bois ou des panneaux de gypse ?' }, a: { en: 'Yes, if it fits the driver’s truck or trailer. Give lengths and the number of sheets in the description.', fr: 'Oui, si cela entre dans le pick-up ou la remorque du chauffeur. Indiquez les longueurs et le nombre de panneaux dans la description.' } },
      { q: { en: 'Is Hitchload part of these stores?', fr: 'Hitchload fait-il partie de ces magasins ?' }, a: { en: 'No. Hitchload is an independent marketplace and is not affiliated with any store named here.', fr: 'Non. Hitchload est une plateforme indépendante, sans lien avec les magasins cités ici.' } },
    ],
  },
  {
    slug: 'small-moves',
    title: { en: 'Small Moves & Moving Help with a Truck | Hitchload', fr: 'Petits déménagements et aide au déménagement avec camion' },
    desc: {
      en: 'Small moves with a pickup truck or van: a studio, a dorm room, a few pieces of furniture or a storage unit. Verified drivers, a price you agree on, no minimum hours.',
      fr: 'Petits déménagements en pick-up ou fourgonnette : un studio, une chambre en résidence, quelques meubles ou un casier d’entreposage. Chauffeurs vérifiés, prix convenu, sans minimum d’heures.',
    },
    h1: { en: 'Small moves and moving help with a pickup truck or van', fr: 'Petits déménagements et aide avec un pick-up ou une fourgonnette' },
    lead: {
      en: 'Not enough stuff to book a moving company, too much for your car. A driver with a truck or a cargo van moves a room, a studio or a storage unit at a price you agree on before the job.',
      fr: 'Pas assez d’affaires pour une entreprise de déménagement, trop pour votre voiture. Un chauffeur avec un pick-up ou une fourgonnette déménage une pièce, un studio ou un casier d’entreposage à un prix convenu d’avance.',
    },
    sections: [
      { h: { en: 'Good fit for', fr: 'Idéal pour' }, li: [
        { en: 'A studio or one-bedroom with few large pieces', fr: 'Un studio ou un 3 ½ avec peu de gros meubles' },
        { en: 'Students moving into or out of residence', fr: 'Les étudiants qui entrent en résidence ou en sortent' },
        { en: 'A storage unit to a new home', fr: 'Un casier d’entreposage vers un nouveau logement' },
        { en: 'Moving a few items to a cottage or another city', fr: 'Quelques articles vers un chalet ou une autre ville' },
      ] },
      { h: { en: 'Not a full-service mover', fr: 'Pas un déménageur à service complet' }, p: [
        { en: 'Drivers are independent and bring their own vehicle. For a whole house with packing and a crew, a moving company is the better choice. For everything smaller, describe the load, the stairs and the help you need, and drivers decide if they can do it.', fr: 'Les chauffeurs sont indépendants et utilisent leur propre véhicule. Pour une maison complète avec emballage et équipe, une entreprise de déménagement convient mieux. Pour tout le reste, décrivez le chargement, les escaliers et l’aide nécessaire, et les chauffeurs décident s’ils peuvent le faire.' },
        DESCRIBE,
      ] },
      { h: { en: 'Price and protection', fr: 'Prix et protection' }, p: [PRICE, CHARGE, VERIFIED] },
    ],
    faq: [
      { q: { en: 'Do you charge by the hour?', fr: 'Facturez-vous à l’heure ?' }, a: { en: 'No. You agree on one price for the job before it starts.', fr: 'Non. Vous convenez d’un prix pour la course avant qu’elle commence.' } },
      { q: { en: 'Can I book two drivers?', fr: 'Puis-je réserver deux chauffeurs ?' }, a: { en: 'Each order goes to one driver. For more stuff, split it into two orders, or ask in the description for a driver who works with a helper.', fr: 'Chaque commande va à un seul chauffeur. Pour plus d’affaires, faites deux commandes ou demandez dans la description un chauffeur qui travaille avec un aidant.' } },
      { q: { en: 'Can I ride along?', fr: 'Puis-je monter avec le chauffeur ?' }, a: { en: 'Hitchload moves items, not passengers. Meet the driver at the drop-off.', fr: 'Hitchload transporte des objets, pas des passagers. Retrouvez le chauffeur à la livraison.' } },
    ],
  },
  {
    slug: 'junk-removal',
    title: { en: 'Junk Removal & Dump Runs with a Truck | Hitchload', fr: 'Enlèvement de déchets et voyages à l’écocentre en camion' },
    desc: {
      en: 'Junk removal and dump runs: old furniture, appliances, yard waste and renovation debris taken to the landfill, transfer station or recycling depot by a verified driver with a truck.',
      fr: 'Enlèvement de déchets et voyages à l’écocentre : vieux meubles, électroménagers, résidus de jardin et débris de rénovation apportés au site d’enfouissement ou au centre de recyclage.',
    },
    h1: { en: 'Junk removal and dump runs with a pickup truck', fr: 'Enlèvement de déchets et voyages à l’écocentre en pick-up' },
    lead: {
      en: 'An old couch, a broken fridge, renovation scraps or yard waste. A driver loads it and takes it to the landfill, transfer station, eco station or recycling depot you choose.',
      fr: 'Un vieux canapé, un réfrigérateur brisé, des restes de rénovation ou des résidus de jardin. Un chauffeur charge le tout et l’apporte au site d’enfouissement, à l’écocentre ou au centre de recyclage choisi.',
    },
    sections: [
      { h: { en: 'What drivers haul away', fr: 'Ce que les chauffeurs emportent' }, li: [
        { en: 'Old furniture and mattresses', fr: 'Vieux meubles et matelas' },
        { en: 'Appliances for recycling', fr: 'Électroménagers à recycler' },
        { en: 'Renovation debris, boxes and scrap metal', fr: 'Débris de rénovation, boîtes et métal' },
        { en: 'Yard waste and branches', fr: 'Résidus de jardin et branches' },
      ] },
      { h: { en: 'How to post a dump run', fr: 'Comment publier un voyage à l’écocentre' }, li: [
        { en: 'Pickup: your address. Drop-off: the landfill, transfer station or eco station', fr: 'Ramassage : votre adresse. Livraison : le site d’enfouissement, la station de transfert ou l’écocentre' },
        { en: 'Name the site in the description, include its tipping fee in your price, and add photos of the pile', fr: 'Nommez le site dans la description, incluez ses frais de dépôt dans votre prix et ajoutez des photos du tas' },
        { en: 'Choose “Bulky” for a truckload', fr: 'Choisissez « Volumineux » pour un chargement complet' },
      ] },
      { h: { en: 'Not allowed', fr: 'Interdit' }, p: [
        { en: 'Hazardous waste — paint, fuel, propane tanks, chemicals, asbestos — cannot go through Hitchload. Take it to a household hazardous waste drop-off.', fr: 'Les déchets dangereux — peinture, carburant, bonbonnes de propane, produits chimiques, amiante — ne passent pas par Hitchload. Apportez-les à un point de dépôt de résidus domestiques dangereux.' },
      ] },
      { h: { en: 'Price', fr: 'Le prix' }, p: [PRICE, CHARGE] },
    ],
    faq: [
      { q: { en: 'Who pays the landfill fee?', fr: 'Qui paie les frais du site d’enfouissement ?' }, a: { en: 'Include it in the price you offer: say in the description which site and roughly what it charges, so the driver can accept or counter-offer knowing the full cost.', fr: 'Incluez-les dans le prix proposé : indiquez dans la description le site et ce qu’il facture environ, pour que le chauffeur accepte ou fasse une contre-offre en connaissant le coût total.' } },
      { q: { en: 'Is the PIN needed at the landfill?', fr: 'Le NIP est-il nécessaire au site d’enfouissement ?' }, a: { en: 'When the driver sends the delivery photo from the site, check it in the order and give the PIN in the order chat to close the job.', fr: 'Quand le chauffeur envoie la photo de livraison depuis le site, vérifiez-la dans la commande et donnez le NIP dans le clavardage pour clore la course.' } },
      { q: { en: 'Can usable things go to a donation centre?', fr: 'Les objets utilisables peuvent-ils aller à un centre de dons ?' }, a: { en: 'Yes. Make the drop-off the thrift store or donation centre instead of the landfill.', fr: 'Oui. Choisissez la friperie ou le centre de dons comme lieu de livraison au lieu du site d’enfouissement.' } },
    ],
  },
];

export const serviceBySlug = (slug: string) => SERVICES.find((s) => s.slug === slug);

// ---------------------------------------------------------------- intercity routes

export interface RoutePage {
  slug: string;
  /** place slugs */
  a: string;
  b: string;
  roads: string[];
  /** towns on the way */
  via: string[];
  note: L;
}

const ALL_ROUTES: RoutePage[] = [
  { slug: 'edmonton-calgary', a: 'edmonton', b: 'calgary', roads: ['Hwy 2 (Queen Elizabeth II Highway)'], via: ['Leduc', 'Red Deer', 'Innisfail', 'Airdrie'],
    note: { en: 'The busiest road in Alberta. Drivers commute it for work, family and business every day in both directions, so a spare truck bed is easy to find.', fr: 'La route la plus fréquentée de l’Alberta. Des chauffeurs la font chaque jour dans les deux sens pour le travail, la famille ou les affaires : une caisse de pick-up libre se trouve facilement.' } },
  { slug: 'calgary-vancouver', a: 'calgary', b: 'vancouver', roads: ['Trans-Canada Hwy 1', 'Coquihalla Hwy 5'], via: ['Canmore', 'Golden', 'Revelstoke', 'Kamloops', 'Chilliwack', 'Abbotsford'],
    note: { en: 'Through the Rockies and the Coquihalla. Plenty of people drive between Calgary and the coast and are happy to carry a load in a trailer or truck bed.', fr: 'À travers les Rocheuses et la Coquihalla. Beaucoup de gens roulent entre Calgary et la côte et prennent volontiers un chargement dans leur remorque ou leur pick-up.' } },
  { slug: 'edmonton-vancouver', a: 'edmonton', b: 'vancouver', roads: ['Yellowhead Hwy 16', 'Hwy 5', 'Coquihalla Hwy 5', 'Trans-Canada Hwy 1'], via: ['Hinton', 'Jasper', 'Valemount', 'Kamloops', 'Chilliwack'],
    note: { en: 'West on the Yellowhead past Jasper, then south through Kamloops to the coast — a long drive that is cheaper shared.', fr: 'Vers l’ouest par la Yellowhead après Jasper, puis vers le sud par Kamloops jusqu’à la côte — un long trajet qui coûte moins cher à plusieurs.' } },
  { slug: 'edmonton-saskatoon', a: 'edmonton', b: 'saskatoon', roads: ['Yellowhead Hwy 16'], via: ['Vegreville', 'Vermilion', 'Lloydminster', 'North Battleford'],
    note: { en: 'Straight along the Yellowhead through Lloydminster and the Battlefords, a regular run for oilfield and farm workers.', fr: 'Tout droit par la Yellowhead, via Lloydminster et les Battlefords, un trajet régulier pour les travailleurs pétroliers et agricoles.' } },
  { slug: 'calgary-kelowna', a: 'calgary', b: 'kelowna', roads: ['Trans-Canada Hwy 1', 'Hwy 97A', 'Hwy 97'], via: ['Canmore', 'Golden', 'Revelstoke', 'Salmon Arm', 'Vernon'],
    note: { en: 'Calgarians with Okanagan cabins and family make this trip all year; furniture and bikes ride along.', fr: 'Les Calgariens qui ont un chalet ou de la famille dans l’Okanagan font ce trajet toute l’année ; meubles et vélos les accompagnent.' } },
  { slug: 'edmonton-grande-prairie', a: 'edmonton', b: 'grande-prairie', roads: ['Yellowhead Hwy 16', 'Hwy 43'], via: ['Spruce Grove', 'Whitecourt', 'Fox Creek', 'Valleyview'],
    note: { en: 'North-west on Hwy 43 through Whitecourt and Valleyview, with oilfield crews and suppliers driving it every week.', fr: 'Vers le nord-ouest par la route 43, via Whitecourt et Valleyview, avec des équipes et fournisseurs pétroliers chaque semaine.' } },
  { slug: 'edmonton-fort-mcmurray', a: 'edmonton', b: 'fort-mcmurray', roads: ['Hwy 28', 'Hwy 63'], via: ['Radway', 'Boyle', 'Wandering River'],
    note: { en: 'Hwy 63 north to the oil sands: workers drive it at every rotation change, often with room to spare.', fr: 'La route 63 vers les sables bitumineux : les travailleurs la font à chaque changement de rotation, souvent avec de la place libre.' } },
  { slug: 'saskatoon-regina', a: 'saskatoon', b: 'regina', roads: ['Hwy 11 (Louis Riel Trail)'], via: ['Dundurn', 'Davidson', 'Craik', 'Lumsden'],
    note: { en: 'Saskatchewan’s two big cities, about two and a half hours apart on Hwy 11.', fr: 'Les deux grandes villes de la Saskatchewan, à environ deux heures et demie l’une de l’autre par la route 11.' } },
  { slug: 'regina-winnipeg', a: 'regina', b: 'winnipeg', roads: ['Trans-Canada Hwy 1'], via: ['Moosomin', 'Virden', 'Brandon', 'Portage la Prairie'],
    note: { en: 'East on the Trans-Canada through Brandon; an easy prairie run for drivers heading to Manitoba.', fr: 'Vers l’est par la Transcanadienne via Brandon ; un trajet de prairie facile pour les chauffeurs qui vont au Manitoba.' } },
  { slug: 'toronto-montreal', a: 'toronto', b: 'montreal', roads: ['Hwy 401', 'A-20'], via: ['Oshawa', 'Kingston', 'Brockville', 'Cornwall'],
    note: { en: 'The 401 and the A-20, one of the busiest corridors in Canada; students, families and businesses drive it every day.', fr: 'La 401 et l’A-20, l’un des corridors les plus fréquentés du Canada ; étudiants, familles et entreprises le font chaque jour.' } },
  { slug: 'toronto-ottawa', a: 'toronto', b: 'ottawa', roads: ['Hwy 401', 'Hwy 416'], via: ['Oshawa', 'Belleville', 'Kingston', 'Prescott'],
    note: { en: 'East on the 401 and north on the 416 to the capital, a trip many people make for work and family.', fr: 'Vers l’est par la 401 puis vers le nord par la 416 jusqu’à la capitale, un trajet que beaucoup font pour le travail ou la famille.' } },
  { slug: 'montreal-quebec-city', a: 'montreal', b: 'quebec-city', roads: ['A-40', 'A-20'], via: ['Trois-Rivières', 'Drummondville', 'Lévis'],
    note: { en: 'Two routes along the St. Lawrence — the A-40 on the north shore or the A-20 on the south — and drivers on both every day.', fr: 'Deux routes le long du Saint-Laurent — l’A-40 sur la rive nord ou l’A-20 sur la rive sud — avec des chauffeurs sur les deux chaque jour.' } },
];

/** Only routes inside the service area (both ends on a city page). */
export const ROUTES: RoutePage[] = ALL_ROUTES.filter((r) => PLACES.some((p) => p.slug === r.a) && PLACES.some((p) => p.slug === r.b));

export const routeBySlug = (slug: string) => ROUTES.find((r) => r.slug === slug);
