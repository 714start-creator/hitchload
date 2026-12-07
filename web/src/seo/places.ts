// Cities with their own landing page (/cities/<slug>). Each has its own facts so the pages are not copies of one template.
// `city` must match the server's city list (server/src/data/cities.ts) so the route search can be prefilled.

export type Prov = 'AB' | 'BC' | 'SK' | 'MB' | 'ON' | 'QC' | 'YT' | 'NT';

export interface Place {
  slug: string;
  city: string;
  /** English name when it differs from `city` (Québec → Quebec City) */
  en?: string;
  province: Prov;
  lat: number;
  lng: number;
  /** neighbouring communities a driver often goes to from here */
  near: string[];
  /** main roads */
  roads: string[];
  note: { en: string; fr: string };
}

export const PROVINCES: { code: Prov; en: string; fr: string }[] = [
  { code: 'AB', en: 'Alberta', fr: 'Alberta' },
  { code: 'BC', en: 'British Columbia', fr: 'Colombie-Britannique' },
  { code: 'SK', en: 'Saskatchewan', fr: 'Saskatchewan' },
  { code: 'MB', en: 'Manitoba', fr: 'Manitoba' },
  { code: 'ON', en: 'Ontario', fr: 'Ontario' },
  { code: 'QC', en: 'Quebec', fr: 'Québec' },
  { code: 'YT', en: 'Yukon', fr: 'Yukon' },
  { code: 'NT', en: 'Northwest Territories', fr: 'Territoires du Nord-Ouest' },
];

export const provName = (p: Prov, lang: 'en' | 'fr') => PROVINCES.find((x) => x.code === p)![lang];
export const placeName = (p: Place, lang: 'en' | 'fr') => (lang === 'en' && p.en ? p.en : p.city);

const ALL_PLACES: Place[] = [
  // ---------------------------------------------------------------- Alberta
  { slug: 'edmonton', city: 'Edmonton', province: 'AB', lat: 53.5461, lng: -113.4938, near: ['St. Albert', 'Sherwood Park', 'Spruce Grove', 'Leduc', 'Fort Saskatchewan'], roads: ['Anthony Henday Drive', 'Hwy 2 (QEII)', 'Yellowhead Hwy 16'],
    note: { en: 'Alberta’s capital, split by the North Saskatchewan River and ringed by Anthony Henday Drive, so a driver crosses from Mill Woods to St. Albert in well under an hour.', fr: 'La capitale de l’Alberta, traversée par la rivière Saskatchewan Nord et entourée par l’Anthony Henday Drive : de Mill Woods à St. Albert, il faut bien moins d’une heure.' } },
  { slug: 'calgary', city: 'Calgary', province: 'AB', lat: 51.0447, lng: -114.0719, near: ['Airdrie', 'Cochrane', 'Chestermere', 'Okotoks'], roads: ['Stoney Trail', 'Deerfoot Trail', 'Trans-Canada Hwy 1', 'Hwy 2'],
    note: { en: 'The largest city in Alberta, built along the Bow and Elbow rivers, with Stoney Trail and Deerfoot Trail linking the deep suburbs to the core.', fr: 'La plus grande ville de l’Alberta, le long des rivières Bow et Elbow ; Stoney Trail et Deerfoot Trail relient les banlieues au centre.' } },
  { slug: 'red-deer', city: 'Red Deer', province: 'AB', lat: 52.2681, lng: -113.8112, near: ['Sylvan Lake', 'Lacombe', 'Blackfalds', 'Innisfail'], roads: ['Hwy 2 (QEII)', 'Hwy 11', 'Hwy 2A'],
    note: { en: 'Halfway between Edmonton and Calgary on the QEII, so drivers on that corridor pass through every day and can pick up on the way.', fr: 'À mi-chemin entre Edmonton et Calgary sur l’autoroute QEII : les chauffeurs de ce corridor y passent chaque jour et peuvent prendre un envoi en route.' } },
  { slug: 'lethbridge', city: 'Lethbridge', province: 'AB', lat: 49.6956, lng: -112.8451, near: ['Coaldale', 'Taber', 'Fort Macleod', 'Cardston'], roads: ['Crowsnest Hwy 3', 'Hwy 4', 'Hwy 5'],
    note: { en: 'Southern Alberta’s largest city, on the coulees of the Oldman River, with farm towns and the U.S. border within an hour’s drive.', fr: 'La plus grande ville du sud de l’Alberta, sur les coulées de la rivière Oldman, à moins d’une heure des villes agricoles et de la frontière américaine.' } },
  { slug: 'st-albert', city: 'St. Albert', province: 'AB', lat: 53.6305, lng: -113.6256, near: ['Edmonton', 'Morinville', 'Spruce Grove', 'Sturgeon County'], roads: ['St. Albert Trail (Hwy 2)', 'Ray Gibbon Drive', 'Anthony Henday Drive'],
    note: { en: 'A city of its own on the Sturgeon River, right at Edmonton’s north-west edge, so most jobs here run to or from Edmonton.', fr: 'Une ville à part entière sur la rivière Sturgeon, collée au nord-ouest d’Edmonton : la plupart des envois partent vers Edmonton ou en arrivent.' } },
  { slug: 'medicine-hat', city: 'Medicine Hat', province: 'AB', lat: 50.0405, lng: -110.6766, near: ['Redcliff', 'Dunmore', 'Irvine', 'Brooks'], roads: ['Trans-Canada Hwy 1', 'Crowsnest Hwy 3'],
    note: { en: 'South-east Alberta on the South Saskatchewan River and the Trans-Canada, the last big stop before Saskatchewan.', fr: 'Au sud-est de l’Alberta, sur la rivière Saskatchewan Sud et la Transcanadienne : la dernière grande étape avant la Saskatchewan.' } },
  { slug: 'grande-prairie', city: 'Grande Prairie', province: 'AB', lat: 55.1707, lng: -118.7947, near: ['Clairmont', 'Sexsmith', 'Wembley', 'Beaverlodge'], roads: ['Hwy 43', 'Hwy 40', 'Hwy 2'],
    note: { en: 'The hub of the Peace Region in north-west Alberta, about five hours from Edmonton, where trucks run oilfield and farm supplies back and forth all week.', fr: 'Le centre de la région de la Peace, au nord-ouest de l’Alberta, à environ cinq heures d’Edmonton ; les pick-up y font l’aller-retour toute la semaine.' } },
  { slug: 'airdrie', city: 'Airdrie', province: 'AB', lat: 51.2927, lng: -114.0134, near: ['Calgary', 'Crossfield', 'Balzac', 'Cochrane'], roads: ['Hwy 2 (QEII)', 'Hwy 567'],
    note: { en: 'A fast-growing city just north of Calgary on the QEII; plenty of residents drive into Calgary daily and can bring things back.', fr: 'Une ville en pleine croissance juste au nord de Calgary, sur la QEII ; beaucoup d’habitants font le trajet chaque jour et peuvent rapporter un envoi.' } },
  { slug: 'fort-mcmurray', city: 'Fort McMurray', province: 'AB', lat: 56.7268, lng: -111.381, near: ['Anzac', 'Fort McKay', 'Gregoire Lake'], roads: ['Hwy 63', 'Hwy 881'],
    note: { en: 'The oil sands city at the meeting of the Athabasca and Clearwater rivers; Hwy 63 is the only paved road south, so shared trips save real money.', fr: 'La ville des sables bitumineux, au confluent des rivières Athabasca et Clearwater ; l’autoroute 63 est la seule route asphaltée vers le sud, alors partager un trajet coûte bien moins cher.' } },
  { slug: 'lloydminster', city: 'Lloydminster', province: 'AB', lat: 53.2783, lng: -110.0056, near: ['Vermilion', 'Kitscoty', 'Maidstone', 'Marshall'], roads: ['Yellowhead Hwy 16', 'Hwy 17'],
    note: { en: 'The border city that sits on both sides of the Alberta–Saskatchewan line, on the Yellowhead between Edmonton and Saskatoon.', fr: 'La ville frontalière à cheval sur l’Alberta et la Saskatchewan, sur la Yellowhead entre Edmonton et Saskatoon.' } },

  // ---------------------------------------------------------------- British Columbia
  { slug: 'vancouver', city: 'Vancouver', province: 'BC', lat: 49.2827, lng: -123.1207, near: ['Burnaby', 'North Vancouver', 'Richmond', 'New Westminster'], roads: ['Trans-Canada Hwy 1', 'Hwy 99', 'Hwy 7'],
    note: { en: 'From downtown towers with booked elevators and loading bays to East Van houses with back lanes: drivers here know the building rules.', fr: 'Des tours du centre-ville avec ascenseur réservé et quai de chargement aux maisons d’East Van avec ruelle : les chauffeurs d’ici connaissent les règles des immeubles.' } },
  { slug: 'surrey', city: 'Surrey', province: 'BC', lat: 49.1913, lng: -122.849, near: ['Langley', 'Delta', 'White Rock', 'New Westminster'], roads: ['Trans-Canada Hwy 1', 'Hwy 99', 'Fraser Hwy', 'Hwy 10'],
    note: { en: 'The biggest city south of the Fraser River, spread from Whalley and Guildford to South Surrey and the Peace Arch border crossing.', fr: 'La plus grande ville au sud du fleuve Fraser, de Whalley et Guildford jusqu’à South Surrey et au poste frontalier Peace Arch.' } },
  { slug: 'burnaby', city: 'Burnaby', province: 'BC', lat: 49.2488, lng: -122.9805, near: ['Vancouver', 'New Westminster', 'Coquitlam', 'Port Moody'], roads: ['Trans-Canada Hwy 1', 'Lougheed Hwy 7', 'Kingsway'],
    note: { en: 'Between Vancouver and the Tri-Cities, with Metrotown, Brentwood and SFU; lots of high-rise moves and store pickups.', fr: 'Entre Vancouver et les Tri-Cities, avec Metrotown, Brentwood et SFU : beaucoup de petits déménagements en tour et de retraits en magasin.' } },
  { slug: 'richmond', city: 'Richmond', province: 'BC', lat: 49.1666, lng: -123.1336, near: ['Vancouver', 'Delta', 'Steveston', 'Sea Island'], roads: ['Hwy 99', 'Hwy 91', 'No. 3 Road'],
    note: { en: 'An island city next to Vancouver International Airport, reached by the Oak Street, Knight Street and Alex Fraser bridges and the Massey Tunnel.', fr: 'Une ville insulaire voisine de l’aéroport international de Vancouver, reliée par les ponts Oak Street, Knight Street et Alex Fraser et par le tunnel Massey.' } },
  { slug: 'coquitlam', city: 'Coquitlam', province: 'BC', lat: 49.2838, lng: -122.7932, near: ['Port Coquitlam', 'Port Moody', 'Maple Ridge', 'Burnaby'], roads: ['Lougheed Hwy 7', 'Trans-Canada Hwy 1', 'Mary Hill Bypass'],
    note: { en: 'The largest of the Tri-Cities, with hillside neighbourhoods like Westwood Plateau and Burke Mountain where stairs and steep driveways matter.', fr: 'La plus grande des Tri-Cities, avec des quartiers en pente comme Westwood Plateau et Burke Mountain, où escaliers et entrées raides comptent.' } },
  { slug: 'langley', city: 'Langley', province: 'BC', lat: 49.1044, lng: -122.6604, near: ['Surrey', 'Aldergrove', 'Abbotsford', 'Maple Ridge'], roads: ['Trans-Canada Hwy 1', 'Fraser Hwy', 'Hwy 10', 'Golden Ears Bridge'],
    note: { en: 'The City and the Township of Langley, where farms and acreages sit next to new suburbs; trailers and truck beds are common here.', fr: 'La ville et le canton de Langley, où fermes et terrains côtoient les nouvelles banlieues ; remorques et pick-up y sont courants.' } },
  { slug: 'abbotsford', city: 'Abbotsford', province: 'BC', lat: 49.0504, lng: -122.3045, near: ['Mission', 'Chilliwack', 'Langley', 'Aldergrove'], roads: ['Trans-Canada Hwy 1', 'Hwy 11'],
    note: { en: 'The Fraser Valley’s largest city, about an hour from Vancouver on Hwy 1, with the Sumas border crossing at the end of Hwy 11.', fr: 'La plus grande ville de la vallée du Fraser, à environ une heure de Vancouver par l’autoroute 1, avec le poste frontalier de Sumas au bout de l’autoroute 11.' } },
  { slug: 'chilliwack', city: 'Chilliwack', province: 'BC', lat: 49.1579, lng: -121.9515, near: ['Abbotsford', 'Agassiz', 'Hope', 'Cultus Lake'], roads: ['Trans-Canada Hwy 1', 'Hwy 9'],
    note: { en: 'The eastern Fraser Valley, the last city before Hope and the Coquihalla, so it sits on most trips between the coast and the Interior.', fr: 'L’est de la vallée du Fraser, la dernière ville avant Hope et la Coquihalla : elle est sur la plupart des trajets entre la côte et l’Intérieur.' } },
  { slug: 'kelowna', city: 'Kelowna', province: 'BC', lat: 49.888, lng: -119.496, near: ['West Kelowna', 'Lake Country', 'Vernon', 'Peachland'], roads: ['Hwy 97', 'Hwy 33', 'W.R. Bennett Bridge'],
    note: { en: 'The Okanagan’s biggest city, on Okanagan Lake; Hwy 97 and the W.R. Bennett Bridge tie it to West Kelowna, Vernon and Penticton.', fr: 'La plus grande ville de l’Okanagan, sur le lac Okanagan ; l’autoroute 97 et le pont W.R. Bennett la relient à West Kelowna, Vernon et Penticton.' } },
  { slug: 'kamloops', city: 'Kamloops', province: 'BC', lat: 50.6745, lng: -120.3273, near: ['Merritt', 'Chase', 'Logan Lake', 'Barriere'], roads: ['Trans-Canada Hwy 1', 'Coquihalla Hwy 5', 'Hwy 97'],
    note: { en: 'Where the North and South Thompson rivers meet and where Hwy 1 and the Coquihalla cross: a natural stop between Alberta and the coast.', fr: 'Au confluent des rivières Thompson Nord et Sud, au croisement de l’autoroute 1 et de la Coquihalla : une étape naturelle entre l’Alberta et la côte.' } },
  { slug: 'vernon', city: 'Vernon', province: 'BC', lat: 50.267, lng: -119.272, near: ['Coldstream', 'Armstrong', 'Lake Country', 'Lumby'], roads: ['Hwy 97', 'Hwy 97A', 'Hwy 6'],
    note: { en: 'The North Okanagan, between Kalamalka, Okanagan and Swan lakes, on the route drivers take from the Trans-Canada down to Kelowna.', fr: 'Le nord de l’Okanagan, entre les lacs Kalamalka, Okanagan et Swan, sur la route que prennent les chauffeurs de la Transcanadienne vers Kelowna.' } },
  { slug: 'nanaimo', city: 'Nanaimo', province: 'BC', lat: 49.1659, lng: -123.9401, near: ['Lantzville', 'Ladysmith', 'Parksville', 'Gabriola Island'], roads: ['Hwy 19', 'Trans-Canada Hwy 1', 'Departure Bay and Duke Point ferries'],
    note: { en: 'The Harbour City on Vancouver Island, with ferries to Horseshoe Bay and Tsawwassen; drivers who already have a sailing booked can carry your item.', fr: 'La « Harbour City » de l’île de Vancouver, avec des traversiers vers Horseshoe Bay et Tsawwassen ; un chauffeur qui a déjà sa traversée peut prendre votre envoi.' } },
  { slug: 'victoria', city: 'Victoria', province: 'BC', lat: 48.4284, lng: -123.3656, near: ['Saanich', 'Langford', 'Esquimalt', 'Sidney'], roads: ['Trans-Canada Hwy 1', 'Pat Bay Hwy 17', 'Hwy 14'],
    note: { en: 'BC’s capital at the south tip of Vancouver Island; the Swartz Bay ferry links it with the mainland, and the West Shore keeps growing.', fr: 'La capitale de la Colombie-Britannique, à la pointe sud de l’île de Vancouver ; le traversier de Swartz Bay la relie au continent.' } },
  { slug: 'prince-george', city: 'Prince George', province: 'BC', lat: 53.9171, lng: -122.7497, near: ['Vanderhoof', 'Quesnel', 'Mackenzie', 'Hixon'], roads: ['Yellowhead Hwy 16', 'Hwy 97'],
    note: { en: 'Northern BC’s hub where the Fraser and Nechako rivers meet and Hwy 16 crosses Hwy 97; most freight heading north passes through.', fr: 'Le centre du nord de la Colombie-Britannique, au confluent du Fraser et de la Nechako, là où l’autoroute 16 croise la 97.' } },
  { slug: 'fort-st-john', city: 'Fort St. John', province: 'BC', lat: 56.2465, lng: -120.8476, near: ['Taylor', 'Charlie Lake', 'Dawson Creek', 'Hudson’s Hope'], roads: ['Alaska Hwy 97', 'Hwy 29'],
    note: { en: 'The energy city of the BC Peace, on the Alaska Highway, closer to Grande Prairie than to any big BC city.', fr: 'La ville de l’énergie de la Peace britanno-colombienne, sur la route de l’Alaska, plus proche de Grande Prairie que de toute grande ville de la province.' } },
  { slug: 'cranbrook', city: 'Cranbrook', province: 'BC', lat: 49.5097, lng: -115.7693, near: ['Kimberley', 'Fernie', 'Invermere', 'Creston'], roads: ['Crowsnest Hwy 3', 'Hwy 93/95'],
    note: { en: 'The East Kootenay centre, on the Crowsnest Highway that leads over the pass to Lethbridge and southern Alberta.', fr: 'Le centre de l’East Kootenay, sur la route du Crowsnest qui mène par le col jusqu’à Lethbridge et au sud de l’Alberta.' } },

  // ---------------------------------------------------------------- Saskatchewan
  { slug: 'saskatoon', city: 'Saskatoon', province: 'SK', lat: 52.1332, lng: -106.67, near: ['Martensville', 'Warman', 'Dalmeny', 'Clavet'], roads: ['Yellowhead Hwy 16', 'Hwy 11', 'Hwy 7', 'Circle Drive'],
    note: { en: 'Saskatchewan’s largest city, with its bridges over the South Saskatchewan River and Circle Drive around the core.', fr: 'La plus grande ville de la Saskatchewan, avec ses ponts sur la rivière Saskatchewan Sud et le boulevard Circle Drive autour du centre.' } },
  { slug: 'regina', city: 'Regina', province: 'SK', lat: 50.4452, lng: -104.6189, near: ['White City', 'Pilot Butte', 'Lumsden', 'Balgonie'], roads: ['Trans-Canada Hwy 1', 'Hwy 6', 'Hwy 11', 'Regina Bypass'],
    note: { en: 'The provincial capital on the Trans-Canada, with the Regina Bypass sending through traffic around the city.', fr: 'La capitale provinciale sur la Transcanadienne ; le contournement de Regina fait passer la circulation de transit autour de la ville.' } },
  { slug: 'prince-albert', city: 'Prince Albert', province: 'SK', lat: 53.2033, lng: -105.7531, near: ['Shellbrook', 'Birch Hills', 'Christopher Lake', 'Waskesiu'], roads: ['Hwy 2', 'Hwy 3', 'Hwy 11'],
    note: { en: 'The gateway to northern Saskatchewan on the North Saskatchewan River, where cabin-country deliveries start.', fr: 'La porte du nord de la Saskatchewan, sur la rivière Saskatchewan Nord ; c’est d’ici que partent les livraisons vers les chalets.' } },
  { slug: 'moose-jaw', city: 'Moose Jaw', province: 'SK', lat: 50.3934, lng: -105.5519, near: ['Regina', 'Pense', 'Caronport', 'Mortlach'], roads: ['Trans-Canada Hwy 1', 'Hwy 2'],
    note: { en: 'About 70 km west of Regina on the Trans-Canada, so trips between the two cities are frequent and short.', fr: 'À environ 70 km à l’ouest de Regina sur la Transcanadienne : les trajets entre les deux villes sont fréquents et courts.' } },
  { slug: 'swift-current', city: 'Swift Current', province: 'SK', lat: 50.2851, lng: -107.7972, near: ['Gull Lake', 'Maple Creek', 'Herbert', 'Cabri'], roads: ['Trans-Canada Hwy 1', 'Hwy 4'],
    note: { en: 'South-west Saskatchewan’s centre on the Trans-Canada, on the way for anyone driving between Calgary and Regina.', fr: 'Le centre du sud-ouest de la Saskatchewan, sur la Transcanadienne, sur le chemin de tous ceux qui roulent entre Calgary et Regina.' } },
  { slug: 'north-battleford', city: 'North Battleford', province: 'SK', lat: 52.7575, lng: -108.2861, near: ['Battleford', 'Unity', 'Meota', 'Cut Knife'], roads: ['Yellowhead Hwy 16', 'Hwy 40', 'Hwy 4'],
    note: { en: 'One of the Battlefords, on the Yellowhead halfway between Saskatoon and Lloydminster.', fr: 'L’une des deux Battlefords, sur la Yellowhead à mi-chemin entre Saskatoon et Lloydminster.' } },
  { slug: 'yorkton', city: 'Yorkton', province: 'SK', lat: 51.2139, lng: -102.4628, near: ['Melville', 'Canora', 'Esterhazy', 'Springside'], roads: ['Yellowhead Hwy 16', 'Hwy 9', 'Hwy 10'],
    note: { en: 'East-central Saskatchewan’s trading centre, on the Yellowhead towards Manitoba and Hwy 10 to Regina.', fr: 'Le centre commercial du centre-est de la Saskatchewan, sur la Yellowhead vers le Manitoba et la route 10 vers Regina.' } },

  // ---------------------------------------------------------------- Manitoba
  { slug: 'winnipeg', city: 'Winnipeg', province: 'MB', lat: 49.8951, lng: -97.1384, near: ['Selkirk', 'Steinbach', 'Stonewall', 'Headingley'], roads: ['Perimeter Hwy 100/101', 'Trans-Canada Hwy 1', 'Hwy 75'],
    note: { en: 'Manitoba’s capital at the forks of the Red and Assiniboine rivers, ringed by the Perimeter Highway and on the main road between East and West.', fr: 'La capitale du Manitoba, à la fourche des rivières Rouge et Assiniboine, entourée par la route périphérique et sur le grand axe entre l’Est et l’Ouest.' } },
  { slug: 'brandon', city: 'Brandon', province: 'MB', lat: 49.8485, lng: -99.9501, near: ['Virden', 'Souris', 'Carberry', 'Shilo'], roads: ['Trans-Canada Hwy 1', 'Hwy 10'],
    note: { en: 'Western Manitoba’s city on the Assiniboine River and the Trans-Canada, about two hours west of Winnipeg.', fr: 'La ville de l’ouest du Manitoba, sur l’Assiniboine et la Transcanadienne, à environ deux heures à l’ouest de Winnipeg.' } },
  { slug: 'steinbach', city: 'Steinbach', province: 'MB', lat: 49.5258, lng: -96.6845, near: ['Niverville', 'Ste. Anne', 'Mitchell', 'Grunthal'], roads: ['Hwy 12', 'Hwy 52', 'Trans-Canada Hwy 1'],
    note: { en: 'South-east Manitoba’s fastest-growing city, under an hour from Winnipeg, with many people commuting both ways.', fr: 'La ville qui croît le plus vite au sud-est du Manitoba, à moins d’une heure de Winnipeg, avec beaucoup de navetteurs dans les deux sens.' } },
  { slug: 'thompson', city: 'Thompson', province: 'MB', lat: 55.7435, lng: -97.8558, near: ['Nelson House', 'Wabowden', 'Split Lake'], roads: ['Hwy 6', 'Hwy 391'],
    note: { en: 'The service centre of northern Manitoba, at the end of a long drive up Hwy 6, where every shared trip from Winnipeg counts.', fr: 'Le centre de services du nord du Manitoba, au bout d’un long trajet par la route 6 : chaque trajet partagé depuis Winnipeg compte.' } },

  // ---------------------------------------------------------------- North
  { slug: 'whitehorse', city: 'Whitehorse', province: 'YT', lat: 60.7212, lng: -135.0568, near: ['Marsh Lake', 'Carcross', 'Haines Junction', 'Ibex Valley'], roads: ['Alaska Hwy 1', 'Klondike Hwy 2'],
    note: { en: 'Yukon’s capital on the Yukon River and the Alaska Highway; drivers coming up through BC and Alberta can bring what is hard to ship north.', fr: 'La capitale du Yukon, sur le fleuve Yukon et la route de l’Alaska ; les chauffeurs qui montent par la Colombie-Britannique et l’Alberta peuvent apporter ce qui est difficile à expédier.' } },
  { slug: 'yellowknife', city: 'Yellowknife', province: 'NT', lat: 62.454, lng: -114.3718, near: ['Behchokǫ̀', 'Fort Providence', 'Hay River', 'Dettah'], roads: ['Yellowknife Hwy 3', 'Mackenzie Hwy 1', 'Alberta Hwy 35'],
    note: { en: 'The capital of the Northwest Territories on Great Slave Lake, reached by road from Alberta through Hay River and the Deh Cho Bridge.', fr: 'La capitale des Territoires du Nord-Ouest, sur le Grand lac des Esclaves, accessible par la route depuis l’Alberta par Hay River et le pont Deh Cho.' } },

  // ---------------------------------------------------------------- Ontario
  { slug: 'toronto', city: 'Toronto', province: 'ON', lat: 43.6532, lng: -79.3832, near: ['Mississauga', 'Vaughan', 'Markham', 'Pickering'], roads: ['Hwy 401', 'Gardiner Expressway', 'Don Valley Parkway', 'Hwy 427'],
    note: { en: 'Canada’s largest city, from downtown condos with booked freight elevators to Scarborough and Etobicoke houses; same-day trips across the city are routine.', fr: 'La plus grande ville du Canada, des condos du centre avec monte-charge réservé aux maisons de Scarborough et d’Etobicoke ; les trajets dans la journée y sont courants.' } },
  { slug: 'ottawa', city: 'Ottawa', province: 'ON', lat: 45.4215, lng: -75.6972, near: ['Gatineau', 'Kanata', 'Orléans', 'Barrhaven'], roads: ['Hwy 417 (Queensway)', 'Hwy 416', 'Hwy 174'],
    note: { en: 'The national capital on the Ottawa River, with Gatineau across the bridges and Kanata, Orléans and Barrhaven spread along the Queensway.', fr: 'La capitale nationale sur la rivière des Outaouais, avec Gatineau de l’autre côté des ponts et Kanata, Orléans et Barrhaven le long du Queensway.' } },
  { slug: 'mississauga', city: 'Mississauga', province: 'ON', lat: 43.589, lng: -79.6441, near: ['Brampton', 'Oakville', 'Etobicoke', 'Milton'], roads: ['Hwy 401', 'Hwy 403', 'Hwy 410', 'QEW'],
    note: { en: 'West of Toronto around Pearson Airport, with Square One condos, big-box stores and warehouses on the 401 and 403.', fr: 'À l’ouest de Toronto, autour de l’aéroport Pearson, avec les condos de Square One, les grandes surfaces et les entrepôts le long de la 401 et de la 403.' } },
  { slug: 'brampton', city: 'Brampton', province: 'ON', lat: 43.7315, lng: -79.7624, near: ['Mississauga', 'Caledon', 'Vaughan', 'Georgetown'], roads: ['Hwy 410', 'Hwy 407', 'Hwy 401'],
    note: { en: 'A city of more than 650,000 in Peel Region, where many drivers already run deliveries and have a van or pickup ready.', fr: 'Une ville de plus de 650 000 habitants dans la région de Peel, où beaucoup de chauffeurs font déjà de la livraison et ont une fourgonnette ou un pick-up.' } },
  { slug: 'hamilton', city: 'Hamilton', province: 'ON', lat: 43.2557, lng: -79.8711, near: ['Burlington', 'Stoney Creek', 'Ancaster', 'Grimsby'], roads: ['QEW', 'Hwy 403', 'Lincoln Alexander Parkway', 'Red Hill Valley Parkway'],
    note: { en: 'At the west end of Lake Ontario, split by the Niagara Escarpment into the lower city and “the Mountain”, joined by the Linc and the Red Hill.', fr: 'À l’extrémité ouest du lac Ontario, coupée par l’escarpement du Niagara entre la ville basse et « la Montagne », reliées par la Linc et la Red Hill.' } },
  { slug: 'london', city: 'London', province: 'ON', lat: 42.9849, lng: -81.2453, near: ['St. Thomas', 'Strathroy', 'Ingersoll', 'Komoka'], roads: ['Hwy 401', 'Hwy 402', 'Veterans Memorial Parkway'],
    note: { en: 'South-western Ontario’s largest city, on the Thames River where the 401 and 402 meet, home to Western University and Fanshawe College.', fr: 'La plus grande ville du sud-ouest de l’Ontario, sur la rivière Thames, à la jonction de la 401 et de la 402, avec Western University et le collège Fanshawe.' } },
  { slug: 'markham', city: 'Markham', province: 'ON', lat: 43.8561, lng: -79.337, near: ['Richmond Hill', 'Scarborough', 'Stouffville', 'Unionville'], roads: ['Hwy 404', 'Hwy 407', 'Hwy 7'],
    note: { en: 'York Region north-east of Toronto, with tech campuses, new townhouse communities and old Unionville.', fr: 'La région de York au nord-est de Toronto, avec ses campus technologiques, ses nouveaux quartiers de maisons en rangée et le vieux Unionville.' } },
  { slug: 'vaughan', city: 'Vaughan', province: 'ON', lat: 43.8361, lng: -79.4983, near: ['Woodbridge', 'Maple', 'Richmond Hill', 'Brampton'], roads: ['Hwy 400', 'Hwy 407', 'Hwy 427'],
    note: { en: 'North of Toronto between the 400 and the 427, with the Vaughan Metropolitan Centre, IKEA Vaughan and large warehouse districts.', fr: 'Au nord de Toronto entre la 400 et la 427, avec le Vaughan Metropolitan Centre, l’IKEA de Vaughan et de grandes zones d’entrepôts.' } },
  { slug: 'kitchener', city: 'Kitchener', province: 'ON', lat: 43.4516, lng: -80.4925, near: ['Waterloo', 'Cambridge', 'Guelph', 'New Hamburg'], roads: ['Conestoga Parkway', 'Hwy 401', 'Hwy 7/8'],
    note: { en: 'The larger half of Kitchener-Waterloo, about an hour from Toronto on the 401, with the ION light rail running through the core.', fr: 'La plus grande moitié de Kitchener-Waterloo, à environ une heure de Toronto par la 401, traversée par le train léger ION.' } },
  { slug: 'waterloo', city: 'Waterloo', province: 'ON', lat: 43.4643, lng: -80.5204, near: ['Kitchener', 'St. Jacobs', 'Elmira', 'Cambridge'], roads: ['Conestoga Parkway', 'Hwy 85', 'Hwy 7/8'],
    note: { en: 'Home to the University of Waterloo and Wilfrid Laurier; move-in and move-out weeks bring lots of small moves and Marketplace buys.', fr: 'Ville de l’Université de Waterloo et de Wilfrid Laurier ; les semaines d’emménagement et de déménagement amènent beaucoup de petits déménagements et d’achats sur Marketplace.' } },
  { slug: 'windsor', city: 'Windsor', province: 'ON', lat: 42.3149, lng: -83.0364, near: ['Tecumseh', 'LaSalle', 'Amherstburg', 'Leamington'], roads: ['Hwy 401', 'E.C. Row Expressway', 'Hwy 3'],
    note: { en: 'Canada’s southernmost city, across the Detroit River from Detroit, at the western end of the 401.', fr: 'La ville la plus au sud du Canada, en face de Detroit de l’autre côté de la rivière Détroit, à l’extrémité ouest de la 401.' } },
  { slug: 'oakville', city: 'Oakville', province: 'ON', lat: 43.4675, lng: -79.6877, near: ['Burlington', 'Mississauga', 'Milton', 'Bronte'], roads: ['QEW', 'Hwy 403', 'Hwy 407'],
    note: { en: 'Halton Region on Lake Ontario between Mississauga and Burlington, with large homes and many furniture and appliance deliveries.', fr: 'La région de Halton, au bord du lac Ontario entre Mississauga et Burlington, avec de grandes maisons et beaucoup de livraisons de meubles et d’électroménagers.' } },
  { slug: 'burlington', city: 'Burlington', province: 'ON', lat: 43.3255, lng: -79.799, near: ['Hamilton', 'Oakville', 'Waterdown', 'Milton'], roads: ['QEW', 'Hwy 403', 'Hwy 407'],
    note: { en: 'Between Hamilton and Oakville where the QEW, 403 and 407 meet, a quick hop to both and to the Niagara corridor.', fr: 'Entre Hamilton et Oakville, là où se rejoignent la QEW, la 403 et la 407, à deux pas des deux villes et du corridor du Niagara.' } },
  { slug: 'oshawa', city: 'Oshawa', province: 'ON', lat: 43.8971, lng: -78.8658, near: ['Whitby', 'Ajax', 'Courtice', 'Bowmanville'], roads: ['Hwy 401', 'Hwy 407', 'Hwy 412'],
    note: { en: 'Durham Region’s largest city, east of Toronto on the 401, with Ontario Tech University and Durham College.', fr: 'La plus grande ville de la région de Durham, à l’est de Toronto sur la 401, avec Ontario Tech University et le collège Durham.' } },
  { slug: 'barrie', city: 'Barrie', province: 'ON', lat: 44.3894, lng: -79.6903, near: ['Innisfil', 'Orillia', 'Angus', 'Midhurst'], roads: ['Hwy 400', 'Hwy 11', 'Hwy 26'],
    note: { en: 'On Kempenfelt Bay of Lake Simcoe, an hour up the 400 from Toronto; cottage-country runs pass right through.', fr: 'Sur la baie Kempenfelt du lac Simcoe, à une heure de Toronto par la 400 ; les trajets vers les chalets passent juste à côté.' } },
  { slug: 'st-catharines', city: 'St. Catharines', province: 'ON', lat: 43.1594, lng: -79.2469, near: ['Niagara Falls', 'Welland', 'Thorold', 'Niagara-on-the-Lake'], roads: ['QEW', 'Hwy 406', 'Welland Canal bridges'],
    note: { en: 'Niagara’s largest city, on the Welland Canal and the QEW, with Brock University and wine country next door.', fr: 'La plus grande ville du Niagara, sur le canal Welland et la QEW, avec l’Université Brock et la région viticole à côté.' } },
  { slug: 'guelph', city: 'Guelph', province: 'ON', lat: 43.5448, lng: -80.2482, near: ['Kitchener', 'Cambridge', 'Fergus', 'Rockwood'], roads: ['Hanlon Expressway (Hwy 6)', 'Hwy 7', 'Hwy 401'],
    note: { en: 'Wellington County’s city and the University of Guelph, between Kitchener-Waterloo and the GTA.', fr: 'La ville du comté de Wellington et de l’Université de Guelph, entre Kitchener-Waterloo et la région de Toronto.' } },
  { slug: 'kingston', city: 'Kingston', province: 'ON', lat: 44.2312, lng: -76.486, near: ['Napanee', 'Gananoque', 'Amherstview', 'Sydenham'], roads: ['Hwy 401', 'Hwy 15', 'Hwy 38'],
    note: { en: 'At the east end of Lake Ontario on the 401, halfway between Toronto and Montréal, home to Queen’s University.', fr: 'À l’extrémité est du lac Ontario sur la 401, à mi-chemin entre Toronto et Montréal, avec l’Université Queen’s.' } },
  { slug: 'peterborough', city: 'Peterborough', province: 'ON', lat: 44.3091, lng: -78.3197, near: ['Lakefield', 'Cobourg', 'Lindsay', 'Millbrook'], roads: ['Hwy 115', 'Hwy 7', 'Hwy 28'],
    note: { en: 'The gateway to the Kawarthas on the Trent-Severn Waterway, with Trent University and lots of cottage deliveries in summer.', fr: 'La porte des Kawarthas, sur la voie navigable Trent-Severn, avec l’Université Trent et beaucoup de livraisons vers les chalets l’été.' } },
  { slug: 'sudbury', city: 'Sudbury', province: 'ON', lat: 46.4917, lng: -80.993, near: ['Espanola', 'Chelmsford', 'Val Caron', 'Garson'], roads: ['Hwy 17', 'Hwy 69', 'Hwy 144'],
    note: { en: 'Greater Sudbury, Northern Ontario’s largest city, where Hwy 17 meets the road south to Toronto.', fr: 'Le Grand Sudbury, la plus grande ville du Nord de l’Ontario, là où l’autoroute 17 rejoint la route vers Toronto.' } },
  { slug: 'thunder-bay', city: 'Thunder Bay', province: 'ON', lat: 48.3809, lng: -89.2477, near: ['Kakabeka Falls', 'Nipigon', 'Shuniah', 'Neebing'], roads: ['Trans-Canada Hwy 11/17', 'Hwy 61'],
    note: { en: 'On the north shore of Lake Superior, the only big city on the Trans-Canada between Sault Ste. Marie and Winnipeg.', fr: 'Sur la rive nord du lac Supérieur, la seule grande ville sur la Transcanadienne entre Sault Ste. Marie et Winnipeg.' } },
  { slug: 'sault-ste-marie', city: 'Sault Ste. Marie', province: 'ON', lat: 46.5219, lng: -84.3461, near: ['Echo Bay', 'Garden River', 'Wawa', 'Prince Township'], roads: ['Trans-Canada Hwy 17', 'International Bridge'],
    note: { en: 'On the St. Marys River across from Sault Ste. Marie, Michigan, where the Trans-Canada turns north along Lake Superior.', fr: 'Sur la rivière St. Marys, en face de Sault Ste. Marie au Michigan, là où la Transcanadienne remonte le long du lac Supérieur.' } },
  { slug: 'north-bay', city: 'North Bay', province: 'ON', lat: 46.3091, lng: -79.4608, near: ['Callander', 'Sturgeon Falls', 'Mattawa', 'Powassan'], roads: ['Hwy 11', 'Hwy 17'],
    note: { en: 'On Lake Nipissing where Hwy 11 from Toronto meets Hwy 17 to Ottawa and Sudbury.', fr: 'Sur le lac Nipissing, là où l’autoroute 11 venant de Toronto croise la 17 vers Ottawa et Sudbury.' } },
  { slug: 'timmins', city: 'Timmins', province: 'ON', lat: 48.4758, lng: -81.3305, near: ['South Porcupine', 'Iroquois Falls', 'Cochrane', 'Kirkland Lake'], roads: ['Hwy 101', 'Hwy 655', 'Hwy 11'],
    note: { en: 'North-eastern Ontario’s gold-mining city, a long drive from anywhere, which makes sharing a trip worth it.', fr: 'La ville minière du nord-est de l’Ontario, loin de tout : partager un trajet y vaut vraiment la peine.' } },

  // ---------------------------------------------------------------- Quebec
  { slug: 'montreal', city: 'Montréal', en: 'Montreal', province: 'QC', lat: 45.5019, lng: -73.5674, near: ['Laval', 'Longueuil', 'Brossard', 'Dorval'], roads: ['A-40 (Métropolitaine)', 'A-20', 'A-15', 'A-25'],
    note: { en: 'Quebec’s biggest city, where outside staircases and walk-up plexes make an extra pair of hands worth asking for; July 1 is the busiest moving day of the year.', fr: 'La plus grande ville du Québec, où les escaliers extérieurs et les plex sans ascenseur justifient une deuxième paire de bras ; le 1er juillet est la journée la plus chargée de l’année.' } },
  { slug: 'quebec-city', city: 'Québec', en: 'Quebec City', province: 'QC', lat: 46.8139, lng: -71.208, near: ['Lévis', 'Saint-Augustin-de-Desmaures', 'L’Ancienne-Lorette', 'Lac-Beauport'], roads: ['A-40', 'A-73', 'Pont Pierre-Laporte'],
    note: { en: 'The provincial capital above the St. Lawrence, from the narrow streets of the old city to Sainte-Foy and Charlesbourg, with Lévis across the bridges.', fr: 'La capitale nationale au-dessus du Saint-Laurent, des rues étroites du Vieux-Québec à Sainte-Foy et Charlesbourg, avec Lévis de l’autre côté des ponts.' } },
  { slug: 'laval', city: 'Laval', province: 'QC', lat: 45.6066, lng: -73.7124, near: ['Montréal', 'Terrebonne', 'Boisbriand', 'Sainte-Thérèse'], roads: ['A-15', 'A-13', 'A-440', 'A-25'],
    note: { en: 'Île Jésus, just north of Montreal across the Rivière des Prairies, with Carrefour Laval and large furniture stores along the 440.', fr: 'L’île Jésus, juste au nord de Montréal de l’autre côté de la rivière des Prairies, avec le Carrefour Laval et de grands magasins de meubles le long de la 440.' } },
  { slug: 'gatineau', city: 'Gatineau', province: 'QC', lat: 45.4765, lng: -75.7013, near: ['Ottawa', 'Chelsea', 'Cantley', 'Aylmer'], roads: ['A-5', 'A-50', 'Ottawa River bridges'],
    note: { en: 'Across the Ottawa River from Ottawa; drivers cross the bridges every day, so trips between the two cities are easy to match.', fr: 'De l’autre côté de la rivière des Outaouais face à Ottawa ; les chauffeurs traversent les ponts chaque jour, alors les trajets entre les deux villes se trouvent facilement.' } },
  { slug: 'longueuil', city: 'Longueuil', province: 'QC', lat: 45.5312, lng: -73.5181, near: ['Brossard', 'Boucherville', 'Saint-Lambert', 'Saint-Hubert'], roads: ['A-20', 'Route 132', 'A-30', 'Pont Jacques-Cartier'],
    note: { en: 'Montreal’s South Shore, linked by the Jacques-Cartier Bridge and the Louis-Hippolyte-La Fontaine tunnel.', fr: 'La Rive-Sud de Montréal, reliée par le pont Jacques-Cartier et le tunnel Louis-Hippolyte-La Fontaine.' } },
  { slug: 'sherbrooke', city: 'Sherbrooke', province: 'QC', lat: 45.4042, lng: -71.8929, near: ['Magog', 'Lennoxville', 'Coaticook', 'East Angus'], roads: ['A-10', 'A-55', 'Route 112'],
    note: { en: 'The capital of the Eastern Townships, about an hour and a half from Montreal on the A-10, with two universities.', fr: 'La capitale de l’Estrie, à environ une heure et demie de Montréal par l’A-10, avec deux universités.' } },
  { slug: 'saguenay', city: 'Saguenay', province: 'QC', lat: 48.4284, lng: -71.0685, near: ['Alma', 'Saint-Honoré', 'Saint-Fulgence', 'Larouche'], roads: ['Route 175', 'Route 170', 'A-70'],
    note: { en: 'Chicoutimi, Jonquière and La Baie on the Saguenay River, reached from Quebec City through the Laurentides wildlife reserve on Route 175.', fr: 'Chicoutimi, Jonquière et La Baie sur la rivière Saguenay, à rejoindre depuis Québec par la réserve faunique des Laurentides sur la route 175.' } },
  { slug: 'levis', city: 'Lévis', province: 'QC', lat: 46.8033, lng: -71.1779, near: ['Québec', 'Saint-Nicolas', 'Saint-Henri', 'Saint-Romuald'], roads: ['A-20', 'A-73', 'Québec–Lévis ferry'],
    note: { en: 'The South Shore city facing Quebec City, linked by the Pierre-Laporte and Quebec bridges and the ferry.', fr: 'La ville de la Rive-Sud face à Québec, reliée par les ponts Pierre-Laporte et de Québec et par le traversier.' } },
  { slug: 'trois-rivieres', city: 'Trois-Rivières', province: 'QC', lat: 46.3432, lng: -72.5418, near: ['Shawinigan', 'Bécancour', 'Cap-de-la-Madeleine', 'Nicolet'], roads: ['A-40', 'A-55', 'Pont Laviolette'],
    note: { en: 'Halfway between Montreal and Quebec City on the A-40, where the Saint-Maurice meets the St. Lawrence.', fr: 'À mi-chemin entre Montréal et Québec sur l’A-40, là où le Saint-Maurice rejoint le Saint-Laurent.' } },
  { slug: 'terrebonne', city: 'Terrebonne', province: 'QC', lat: 45.7004, lng: -73.6473, near: ['Laval', 'Mascouche', 'Repentigny', 'Bois-des-Filion'], roads: ['A-25', 'A-640', 'A-40'],
    note: { en: 'On the Rivière des Mille Îles north of Laval, one of the largest suburbs in the Montreal area.', fr: 'Sur la rivière des Mille Îles au nord de Laval, l’une des plus grandes banlieues de la région de Montréal.' } },
  { slug: 'drummondville', city: 'Drummondville', province: 'QC', lat: 45.8838, lng: -72.4843, near: ['Saint-Hyacinthe', 'Victoriaville', 'Saint-Cyrille-de-Wendover', 'Saint-Germain-de-Grantham'], roads: ['A-20', 'A-55'],
    note: { en: 'Centre-du-Québec, where the A-20 between Montreal and Quebec City meets the A-55 to Sherbrooke and Trois-Rivières.', fr: 'Le Centre-du-Québec, là où l’A-20 entre Montréal et Québec croise l’A-55 vers Sherbrooke et Trois-Rivières.' } },
  { slug: 'saint-jerome', city: 'Saint-Jérôme', province: 'QC', lat: 45.7804, lng: -74.0036, near: ['Mirabel', 'Prévost', 'Saint-Sauveur', 'Sainte-Sophie'], roads: ['A-15', 'Route 117', 'Route 158'],
    note: { en: 'The gateway to the Laurentians at the end of the A-15 suburbs, with chalet runs heading north every weekend.', fr: 'La porte des Laurentides au bout des banlieues de l’A-15, avec des trajets vers les chalets chaque fin de semaine.' } },
  { slug: 'rimouski', city: 'Rimouski', province: 'QC', lat: 48.4489, lng: -68.523, near: ['Mont-Joli', 'Sainte-Luce', 'Le Bic', 'Trois-Pistoles'], roads: ['A-20', 'Route 132'],
    note: { en: 'The Bas-Saint-Laurent’s main city on the St. Lawrence estuary, about three hours from Quebec City.', fr: 'La ville principale du Bas-Saint-Laurent, sur l’estuaire du Saint-Laurent, à environ trois heures de Québec.' } },
];

/** Provinces Hitchload serves (must match SERVICE_PROVINCES on the server). Alberta first; the other places stay here for later. */
export const SERVICE_PROVINCES: Prov[] = ['AB'];
export const PLACES: Place[] = ALL_PLACES.filter((p) => SERVICE_PROVINCES.includes(p.province));

export const placeBySlug = (slug: string) => PLACES.find((p) => p.slug === slug);

const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};

/** Other city pages nearest to this one (straight-line), for links. */
export function nearestPlaces(p: Place, n = 5): Place[] {
  return PLACES.filter((x) => x !== p).sort((a, b) => km(p, a) - km(p, b)).slice(0, n);
}
