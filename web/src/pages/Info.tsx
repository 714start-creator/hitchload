// Static pages: for drivers, how it works, prices, safety and FAQ. Legal texts are in Legal.tsx.
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import { Link, useApp } from '../lib/app';
import { money } from '../lib/format';

type Page = 'drive' | 'how' | 'pricing' | 'safety' | 'faq';
type Rules = Awaited<ReturnType<typeof api.config>>['rules'];

export function Info({ page }: { page: Page }) {
  const { lang, site, me } = useApp();
  const [rules, setRules] = useState<Rules | null>(null);
  useEffect(() => void api.config().then((c) => setRules(c.rules)).catch(() => undefined), []);
  const brand = site?.brand ?? 'Hitchload';
  const email = site?.supportEmail ?? 'support@hitchload.ca';
  const fee = rules ? Math.round(rules.clientFeeRate * 100) : 5;
  const feeMin = rules?.clientFeeMinCents != null ? money(rules.clientFeeMinCents) : '$3.00';
  const dfee = rules ? Math.round(rules.driverFeeRate * 100) : 5;
  const ins = rules ? (rules.insuranceRate * 100).toFixed(1).replace(/\.0$/, '') : '1.5';
  const insMin = rules ? money(rules.insuranceMinCents) : '$3.00';
  const late = rules?.cancelLateHours ?? 24;
  // item-value limits are off for now (CARGO_LIMITS); texts follow the server's switch
  const limits = rules?.cargoLimits ?? false;
  const v = { brand, email, fee, feeMin, dfee, ins, insMin, late, limits, driveTo: me?.driver ? '/driver/setup' : '/driver/setup' };
  const content = (lang === 'ru' ? RU : lang === 'fr' ? FR : EN)[page](v);
  return <article className="page prose">{content}</article>;
}

interface V { brand: string; email: string; fee: number; feeMin: string; dfee: number; ins: string; insMin: string; late: number; limits: boolean; driveTo: string }


const EN: Record<Page, (v: V) => ReactNode> = {
  drive: (v) => (
    <>
      <h1>Make money with your pickup truck, van or car: drive with {v.brand}</h1>
      <p className="lead">Post the route you are driving. We show you loads along the way and tell people who need something sent on that route that you are going. You set when you go; we bring the cargo.</p>
      <div className="row"><Link to={v.driveTo} className="btn primary">Apply to drive</Link><Link to="/loads" className="btn">See open loads</Link></div>
      <h2>Who drives</h2>
      <ul>
        <li><b>Pickup trucks and cargo vans</b>: furniture, appliances, Marketplace and store pickups, small moves and dump runs</li>
        <li><b>Cars and SUVs</b>: parcels, boxes and smaller items across town</li>
        <li><b>Trailers and hotshot rigs</b>: bulky and intercity loads, backhaul on the way home</li>
      </ul>
      <h2>Side hustle or full days</h2>
      <p>Drive when it suits you: an evening run across town, the trip to another city you already planned, or a backhaul instead of coming home empty. There are no shifts and no minimums.</p>
      <h2>What you earn</h2>
      <p>Signing up is free: there is no sign-up fee and no monthly fee. You keep {100 - v.dfee}% of the agreed price. The platform fee is {v.dfee}%. Your earnings for a job go to your Stripe balance 72 hours after delivery: that is the time the customer has to report a problem. Stripe then pays them out to your bank once a week, on Fridays.</p>
      <h2>Two levels</h2>
      <ul>
        {v.limits ? <li><b>Basic</b>: with your acceptance of full liability for the goods, loads worth up to $3,000 with a personal auto policy and up to $50,000 with a commercial auto policy; with a cargo insurance policy, up to $100,000.</li>
          : <li><b>Basic</b>: any load, whatever the item is worth. You accept full liability for the goods, and your auto insurance must cover paid deliveries.</li>}
        <li><b>Pro</b>: commercial auto and cargo policies. You see new orders first (about 2–3 minutes in town, 30 minutes for intercity) and can take any load, whatever the item is worth.</li>
      </ul>
      <h2>What you need</h2>
      <ul>
        <li><b>Age</b>: 18 or older. The account must be your own: nobody else may drive under your name.</li>
        <li><b>To sign up</b> (about a minute): your phone, name, email, city and vehicle, and one box accepting the terms. No documents.</li>
        <li><b>Before your first job</b>: a photo of your driver’s licence (front) and one photo of your vehicle from behind with the plate readable. Your auto insurance must cover paid deliveries: both drivers and customers have to be protected if something goes wrong.</li>
        <li><b>Before your first payout</b>: your bank account in a free Stripe account, and your SIN or business number. The law requires it: under the Income Tax Act, Part XX (Reporting Rules for Digital Platform Operators, section 284), every platform must collect it and report drivers’ earnings to CRA each year. We store your SIN encrypted (AES-256) and use it only for that report.</li>
        <li>Only you and the {v.brand} team see your photos, through private links that expire after 15 minutes. Your bank details stay with Stripe.</li>
      </ul>
      <h2>How a job works</h2>
      <ol>
        <li>Take a load at its price or offer yours; the customer can make one counter-offer.</li>
        <li>When you confirm, the customer’s card is charged. Pick up and take photos of the item.</li>
        <li>At the drop-off, send the customer a photo of the delivered item. They check it and give you the PIN; enter it and your payout starts right away.</li>
      </ol>
      <p className="small muted">Drivers are independent contractors. You decide which jobs to take and are responsible for your vehicle, insurance, permits and taxes.</p>
    </>
  ),
  how: (v) => (
    <>
      <h1>How {v.brand} works</h1>
      <h2>For people sending things</h2>
      <ol>
        <li><b>Find a trip or post an order.</b> Enter where from, where to and the loading window. You see drivers already driving that route, with their departure time and when they pass each city.</li>
        <li><b>Agree on the price.</b> Take the suggested price or set your own. Drivers accept, or offer another price; each side gets one counter-offer.</li>
        <li><b>Payment.</b> You add a card when you sign up. Nothing is charged while you wait; the card is charged at the moment a driver confirms.</li>
        <li><b>Pickup and delivery.</b> The driver photographs the item at pickup. At the drop-off the driver sends you a photo of the delivered item; you check it and only then give the driver the PIN that closes the order.</li>
        <li><b>Route alerts.</b> No driver on your route yet? Press “Notify me”: we email you and send a browser notification the moment someone posts a trip through your cities.</li>
      </ol>
      <h2>For drivers</h2>
      <ol>
        <li>Sign up in a minute; before your first job, add your licence and a rear photo of your vehicle.</li>
        <li>Post a trip: start, stops on the way, destination and departure time.</li>
        <li>We match loads along your trip and tell shippers on that route. New loads posted later are sent to you as notifications.</li>
      </ol>
      <h2>All communication stays on {v.brand}</h2>
      <p>Phone numbers, emails and links are hidden in the chat. This keeps payment protection, insurance and dispute handling working for both sides.</p>
    </>
  ),
  pricing: (v) => (
    <>
      <h1>Prices and fees</h1>
      <h2>For customers</h2>
      <ul>
        <li><b>The price to the driver</b> is what you agree on. We suggest one based on size and distance; on-the-way trips are usually cheaper.</li>
        <li><b>Service fee: {v.fee}%</b> of the driver price, at least {v.feeMin}, charged with the order.</li>
      </ul>
      <h2>For drivers</h2>
      <p>Platform fee <b>{v.dfee}%</b> of the agreed price. You receive the rest 72 hours after delivery, if the customer has not reported a problem, minus any fines you owe; Stripe sends it to your bank on Fridays.</p>
      <h2>Cancellation by the customer</h2>
      <table className="table">
        <tbody>
          <tr><td>Before a driver confirms</td><td>Free</td></tr>
          <tr><td>After confirmation, more than {v.late} h before loading</td><td>5% to the driver, 5% to the platform</td></tr>
          <tr><td>Less than {v.late} h before loading, or the driver has set off</td><td>30% to the driver, 10% to the platform</td></tr>
          <tr><td>Driver arrived and there was no item</td><td>40% to the driver, 10% to the platform</td></tr>
        </tbody>
      </table>
      <p>After confirmation the service fee is not refunded. Everything else comes back to your card.</p>
      <h2>If the driver cancels</h2>
      <p>You get a full refund and the order goes back to other drivers.</p>
    </>
  ),
  safety: (v) => (
    <>
      <h1>Safety and insurance</h1>
      <h2>Who drives</h2>
      <p>Every driver accepts full responsibility for the goods they carry and confirms that their auto insurance covers paid deliveries. Before the first job they upload a photo of their driver’s licence and of their vehicle with the plate, and our team reviews them before the driver can take jobs. If a driver uploaded a policy and it expires, the account pauses automatically.</p>
      <h2>Protection during the job</h2>
      <ul>
        <li>Photos of the item at pickup and delivery are stored with the order.</li>
        <li>The delivery is closed only with your PIN, which you give after checking the photo from the drop-off.</li>
        <li>The customer sees the driver’s position while the job is active.</li>
        <li>Both sides rate each other after delivery.</li>
      </ul>
      <h2>Insurance</h2>
      <p>Drivers carry their own insurance and confirm that it covers paid deliveries. {v.brand} does not check every policy and does not insure your item. If the item is valuable, ask the driver in the chat what their insurance covers before you agree. {v.brand} is a marketplace and does not transport goods itself.</p>
      <h2>What cannot be sent</h2>
      <p>Dangerous goods (explosives, flammable liquids, gas cylinders, corrosives), weapons and ammunition, illegal items, cannabis and alcohol, prescription drugs, cash, live animals, human remains, and anything a driver is not allowed to carry by law. Full list: <Link to="/prohibited-items">Prohibited Items Policy</Link>.</p>
      <h2>Problems</h2>
      <p>Use “Report a problem” on the order page or write to <a href={`mailto:${v.email}`}>{v.email}</a>. The driver is paid 72 hours after delivery, so report damage as soon as you see it; a payout stays on hold while a problem is being reviewed.</p>
    </>
  ),
  faq: (v) => (
    <>
      <h1>Delivery questions and answers</h1>
      <h3>When is my card charged?</h3><p>When a driver confirms your order. Posting an order is free.</p>
      <h3>Can you pick up something I bought on Facebook Marketplace or Kijiji?</h3><p>Yes. Pay the seller yourself, then post an order with the seller’s address as the pickup. See <Link to="/marketplace-delivery">Marketplace and Kijiji pickup</Link>.</p>
      <h3>Do you do small moves and junk removal?</h3><p>Yes, with drivers who have a pickup truck, van or trailer. See <Link to="/small-moves">small moves</Link> and <Link to="/junk-removal">junk removal</Link>.</p>
      <h3>What if nobody takes my order?</h3><p>If no driver confirms before the loading window ends, the order closes and nothing is charged.</p>
      <h3>Can I talk to the driver by phone?</h3><p>Use the chat on the order page. Contacts are hidden to keep payment protection and insurance in place.</p>
      <h3>Is my item insured?</h3>{v.limits ? <p>The driver’s policy covers it up to its limits. Enter the item’s real value when you order: a Basic driver can only take a load within their coverage limit.</p>
        : <p>{v.brand} does not insure it. The driver is fully liable for the goods; what their own policy pays depends on that policy, and we do not check every one. Enter the item’s real value when you order, so the driver knows what they are taking on.</p>}
      <h3>Which cities do you cover?</h3><p>Alberta for now: local deliveries in Alberta cities and trips between them (for example Edmonton–Calgary). Other provinces will follow. Availability depends on drivers on your route; route alerts tell you when one appears. See <Link to="/cities">cities</Link>.</p>
      <h3>I am a driver. Do I need a commercial licence?</h3><p>For most cars, SUVs, pickups and vans a regular licence is enough. Heavier vehicles and interprovincial commercial trips may need a carrier safety certificate; check your province’s rules.</p>
      <h3>I am a driver. When do I get paid?</h3><p>72 hours after delivery, if the customer has not reported a problem. The money then goes to your Stripe balance and Stripe sends it to your bank on the next Friday. Fines, if any, are deducted first and shown on your Earnings page.</p>
      <h3>Why do you ask drivers for a SIN or BN?</h3><p>Canadian law requires platforms to report sellers’ earnings to CRA every year. Without it we must hold payouts.</p>
    </>
  ),
};

const RU: Record<Page, (v: V) => ReactNode> = {
  drive: (v) => (
    <>
      <h1>Возите с {v.brand}: получайте деньги за поездки, которые вы и так делаете</h1>
      <p className="lead">Укажите маршрут, по которому едете. Мы покажем грузы по пути и сообщим тем, кому нужно что-то отправить по этому направлению, что вы едете. Когда ехать — решаете вы, груз находим мы.</p>
      <div className="row"><Link to={v.driveTo} className="btn primary">Подать анкету</Link><Link to="/loads" className="btn">Открытые грузы</Link></div>
      <h2>Сколько вы получаете</h2>
      <p>Регистрация бесплатная: без платы за регистрацию и без абонплаты. Вам остаётся {100 - v.dfee}% согласованной цены. Комиссия платформы — {v.dfee}%. Заработок за заказ поступает на ваш баланс в Stripe через 72 часа после доставки: это время, за которое клиент может сообщить о проблеме. На банковский счёт Stripe выплачивает его раз в неделю, по пятницам.</p>
      <h2>Два уровня</h2>
      <ul>
        {v.limits ? <li><b>Basic</b>: с согласием нести полную ответственность за груз — с личным автополисом грузы стоимостью до $3 000, с коммерческим — до $50 000; с полисом на груз — до $100 000.</li>
          : <li><b>Basic</b>: любые грузы, независимо от их стоимости. Вы несёте полную ответственность за груз, а ваша автостраховка должна покрывать платную доставку.</li>}
        <li><b>Pro</b>: коммерческий автополис и полис на груз. Вы видите новые заказы первыми (около 2–3 минут по городу, 30 минут по межгороду) и можете брать любые грузы, независимо от их стоимости.</li>
      </ul>
      <h2>Что нужно</h2>
      <ul>
        <li><b>Возраст</b>: от 18 лет. Аккаунт должен быть вашим: возить под чужим именем нельзя.</li>
        <li><b>Для регистрации</b> (около минуты): телефон, имя, email, город и машина и одна галочка о согласии с условиями. Без документов.</li>
        <li><b>Перед первым заказом</b>: фото водительских прав (лицевая сторона) и одно фото машины сзади, чтобы читался номер. Ваша автостраховка должна покрывать платную доставку: и водители, и заказчики должны быть защищены, если что-то пойдёт не так.</li>
        <li><b>Перед первой выплатой</b>: банковский счёт в бесплатном аккаунте Stripe и SIN или номер бизнеса. Этого требует закон: по Налоговому кодексу Канады (Income Tax Act), часть XX, «Правила отчётности для операторов цифровых платформ», статья 284, каждая платформа обязана получить этот номер и ежегодно сообщать в CRA о доходах водителей. SIN хранится у нас в зашифрованном виде (AES-256) и используется только для этого отчёта.</li>
        <li>Ваши фото видите только вы и команда {v.brand}, по закрытым ссылкам, которые действуют 15 минут. Банковские данные остаются в Stripe.</li>
      </ul>
      <h2>Как проходит заказ</h2>
      <ol>
        <li>Возьмите груз по его цене или предложите свою; клиент может сделать одно встречное предложение.</li>
        <li>Когда вы подтвердили, с карты клиента списываются деньги. Заберите груз и сфотографируйте его.</li>
        <li>На месте доставки отправьте отправителю фото груза. Он проверит его и назовёт PIN; введите его, и выплата начнётся сразу.</li>
      </ol>
      <p className="small muted">Водители — независимые подрядчики. Вы сами решаете, какие заказы брать, и отвечаете за свою машину, страховку, разрешения и налоги.</p>
    </>
  ),
  how: (v) => (
    <>
      <h1>Как работает {v.brand}</h1>
      <h2>Для тех, кто отправляет</h2>
      <ol>
        <li><b>Найдите поездку или разместите заказ.</b> Укажите откуда, куда и окно погрузки. Вы увидите водителей, которые уже едут по этому маршруту, время выезда и когда они будут в каждом городе.</li>
        <li><b>Договоритесь о цене.</b> Согласитесь с рекомендованной ценой или назовите свою. Водитель принимает или предлагает другую цену; у каждой стороны одно встречное предложение.</li>
        <li><b>Оплата.</b> Карта добавляется при регистрации. Пока вы ждёте, ничего не списывается; деньги списываются в момент, когда водитель подтвердил заказ.</li>
        <li><b>Погрузка и доставка.</b> Водитель фотографирует груз при погрузке. На месте доставки он присылает вам фото доставленного груза; вы проверяете его и только после этого называете водителю PIN, который закрывает заказ.</li>
        <li><b>Оповещения о маршруте.</b> На вашем маршруте пока нет водителя? Нажмите «Сообщить мне»: пришлём письмо и уведомление в браузере, как только кто-то опубликует поездку через ваши города.</li>
      </ol>
      <h2>Для водителей</h2>
      <ol>
        <li>Зарегистрируйтесь за минуту; перед первым заказом добавьте права и фото машины сзади.</li>
        <li>Опубликуйте поездку: откуда, города по пути, куда и время выезда.</li>
        <li>Мы подберём грузы по пути и сообщим отправителям на этом маршруте. О новых грузах вы узнаете из уведомлений.</li>
      </ol>
      <h2>Всё общение — на {v.brand}</h2>
      <p>Телефоны, email и ссылки в чате скрываются. Так для обеих сторон работают защита оплаты, страховка и разбор споров.</p>
    </>
  ),
  pricing: (v) => (
    <>
      <h1>Цены и комиссии</h1>
      <h2>Для клиентов</h2>
      <ul>
        <li><b>Цена водителю</b> — та, о которой вы договорились. Мы предлагаем цену по размеру и расстоянию; попутные поездки обычно дешевле.</li>
        <li><b>Сервисный сбор: {v.fee}%</b> от цены водителю, но не меньше {v.feeMin}, списывается вместе с заказом.</li>
      </ul>
      <h2>Для водителей</h2>
      <p>Комиссия платформы <b>{v.dfee}%</b> от согласованной цены. Остальное вы получаете через 72 часа после доставки, если клиент не сообщил о проблеме, за вычетом штрафов, если они есть; на банковский счёт Stripe переводит по пятницам.</p>
      <h2>Отмена клиентом</h2>
      <table className="table">
        <tbody>
          <tr><td>До подтверждения водителем</td><td>Бесплатно</td></tr>
          <tr><td>После подтверждения, больше чем за {v.late} ч до погрузки</td><td>5% водителю, 5% платформе</td></tr>
          <tr><td>Меньше чем за {v.late} ч до погрузки или водитель уже выехал</td><td>30% водителю, 10% платформе</td></tr>
          <tr><td>Водитель приехал, а груза нет</td><td>40% водителю, 10% платформе</td></tr>
        </tbody>
      </table>
      <p>После подтверждения сервисный сбор не возвращается. Всё остальное вернётся на карту.</p>
      <h2>Если отказался водитель</h2>
      <p>Деньги возвращаются полностью, заказ снова видят другие водители.</p>
    </>
  ),
  safety: (v) => (
    <>
      <h1>Безопасность и страховка</h1>
      <h2>Кто везёт</h2>
      <p>Каждый водитель принимает полную ответственность за груз и подтверждает, что его автостраховка покрывает платную доставку. Перед первым заказом он загружает фото водительских прав и машины с номером, и наша команда проверяет их, прежде чем водитель сможет брать заказы. Если водитель загрузил полис и срок его действия истёк, аккаунт автоматически ставится на паузу.</p>
      <h2>Защита во время заказа</h2>
      <ul>
        <li>Фото груза при погрузке и доставке сохраняются в заказе.</li>
        <li>Доставка закрывается только вашим PIN-кодом, который вы называете, проверив фото с места доставки.</li>
        <li>Клиент видит, где водитель, пока заказ выполняется.</li>
        <li>После доставки стороны оценивают друг друга.</li>
      </ul>
      <h2>Страховка</h2>
      <p>Водители страхуются сами и подтверждают, что полис покрывает платную доставку. {v.brand} не проверяет каждый полис и не страхует ваш груз. Если вещь дорогая, до согласия спросите водителя в чате, что покрывает его страховка. {v.brand} — площадка и сама грузы не перевозит.</p>
      <h2>Что нельзя отправлять</h2>
      <p>Опасные грузы (взрывчатые вещества, легковоспламеняющиеся жидкости, газовые баллоны, едкие вещества), оружие и боеприпасы, незаконные предметы, каннабис и алкоголь, рецептурные лекарства, наличные, живых животных, останки и всё, что водителю запрещено перевозить по закону. Полный список: <Link to="/prohibited-items">Prohibited Items Policy</Link> (на английском).</p>
      <h2>Проблемы</h2>
      <p>Нажмите «Сообщить о проблеме» на странице заказа или напишите на <a href={`mailto:${v.email}`}>{v.email}</a>. Водитель получает оплату через 72 часа после доставки, поэтому сообщайте о повреждении сразу; пока проблема разбирается, выплата водителю задержана.</p>
    </>
  ),
  faq: (v) => (
    <>
      <h1>Вопросы</h1>
      <h3>Когда списываются деньги?</h3><p>Когда водитель подтвердил заказ. Разместить заказ — бесплатно.</p>
      <h3>Что если заказ никто не возьмёт?</h3><p>Если водитель не подтвердит заказ до конца окна погрузки, заказ закроется и ничего не спишется.</p>
      <h3>Можно поговорить с водителем по телефону?</h3><p>Используйте чат на странице заказа. Контакты скрываются, чтобы работали защита оплаты и страховка.</p>
      <h3>Застрахован ли мой груз?</h3>{v.limits ? <p>Его покрывает полис водителя в пределах лимитов. Указывайте реальную стоимость груза: водитель Basic может взять только груз в пределах своего лимита.</p>
        : <p>{v.brand} его не страхует. Водитель несёт полную ответственность за груз; что выплатит его полис, зависит от самого полиса, и каждый полис мы не проверяем. Указывайте реальную стоимость груза, чтобы водитель знал, за что берёт ответственность.</p>}
      <h3>В каких городах вы работаете?</h3><p>Пока только Альберта: доставка по городу и между городами Альберты (например, Эдмонтон–Калгари). Другие провинции добавим позже. Наличие водителей зависит от маршрута; оповещения сообщат, когда водитель появится.</p>
      <h3>Я водитель. Нужны ли коммерческие права?</h3><p>Для большинства легковых, внедорожников, пикапов и фургонов достаточно обычных прав. Для тяжёлых машин и коммерческих поездок между провинциями может понадобиться сертификат безопасности перевозчика; проверьте правила своей провинции.</p>
      <h3>Я водитель. Когда я получу деньги?</h3><p>Через 72 часа после доставки, если клиент не сообщил о проблеме. Деньги поступают на баланс Stripe, и Stripe переводит их на ваш счёт в ближайшую пятницу. Штрафы, если они есть, вычитаются первыми и видны на странице «Заработок».</p>
      <h3>Зачем водителям указывать SIN или BN?</h3><p>Закон Канады обязывает платформы ежегодно сообщать в CRA о доходах продавцов. Без этого мы обязаны задерживать выплаты.</p>
    </>
  ),
};

const FR: Record<Page, (v: V) => ReactNode> = {
  drive: (v) => (
    <>
      <h1>Gagnez de l’argent avec votre pick-up, fourgonnette ou voiture : conduisez avec {v.brand}</h1>
      <p className="lead">Publiez le trajet que vous faites. Nous vous montrons les chargements en chemin et prévenons les personnes qui ont quelque chose à envoyer sur ce trajet. Vous décidez quand partir ; nous apportons la marchandise.</p>
      <div className="row"><Link to={v.driveTo} className="btn primary">Devenir chauffeur</Link><Link to="/loads" className="btn">Voir les chargements</Link></div>
      <h2>Qui conduit</h2>
      <ul>
        <li><b>Pick-up et fourgonnettes</b> : meubles, électroménagers, retraits en magasin et Marketplace, petits déménagements, voyages à l’écocentre</li>
        <li><b>Voitures et VUS</b> : colis, boîtes et petits articles en ville</li>
        <li><b>Remorques</b> : chargements volumineux et entre villes, chargements de retour</li>
      </ul>
      <h2>Revenu d’appoint ou journées complètes</h2>
      <p>Conduisez quand ça vous convient : une course en ville le soir, le trajet vers une autre ville que vous aviez déjà prévu, ou un chargement de retour au lieu de rentrer à vide. Pas de quarts de travail, pas de minimum.</p>
      <h2>Ce que vous gagnez</h2>
      <p>L’inscription est gratuite : aucuns frais d’inscription ni frais mensuels. Vous gardez {100 - v.dfee} % du prix convenu. Les frais de la plateforme sont de {v.dfee} %. Vos gains pour une course arrivent sur votre solde Stripe 72 heures après la livraison : c’est le délai dont dispose le client pour signaler un problème. Stripe les verse ensuite sur votre compte bancaire une fois par semaine, le vendredi.</p>
      <h2>Deux niveaux</h2>
      <ul>
        {v.limits ? <li><b>Basic</b> : en acceptant l’entière responsabilité de la marchandise, des chargements d’une valeur jusqu’à 3 000 $ avec une assurance auto personnelle et jusqu’à 50 000 $ avec une assurance auto commerciale ; avec une assurance marchandise, jusqu’à 100 000 $.</li>
          : <li><b>Basic</b> : tout chargement, quelle que soit sa valeur. Vous acceptez l’entière responsabilité de la marchandise, et votre assurance auto doit couvrir les livraisons rémunérées.</li>}
        <li><b>Pro</b> : assurances auto commerciale et marchandise. Vous voyez les nouvelles commandes en premier (environ 2–3 minutes en ville, 30 minutes entre villes) et pouvez prendre tout chargement, quelle que soit sa valeur.</li>
      </ul>
      <h2>Ce qu’il vous faut</h2>
      <ul>
        <li><b>Âge</b> : 18 ans ou plus. Le compte doit être le vôtre : personne d’autre ne peut conduire sous votre nom.</li>
        <li><b>Pour vous inscrire</b> (environ une minute) : téléphone, nom, courriel, ville et véhicule, et une case pour accepter les conditions. Aucun document.</li>
        <li><b>Avant votre première course</b> : une photo de votre permis de conduire (recto) et une photo de votre véhicule de l’arrière, plaque lisible. Votre assurance auto doit couvrir les livraisons rémunérées : chauffeurs et clients doivent être protégés en cas de problème.</li>
        <li><b>Avant votre premier paiement</b> : votre compte bancaire dans un compte Stripe gratuit, et votre NAS ou numéro d’entreprise. La loi l’exige : selon la Loi de l’impôt sur le revenu, partie XX (Règles de déclaration pour les opérateurs de plateformes numériques, article 284), chaque plateforme doit le recueillir et déclarer chaque année les revenus des chauffeurs à l’ARC. Nous conservons votre NAS chiffré (AES-256) et ne l’utilisons que pour cette déclaration.</li>
        <li>Seuls vous et l’équipe {v.brand} voyez vos photos, par des liens privés qui expirent après 15 minutes. Vos coordonnées bancaires restent chez Stripe.</li>
      </ul>
      <h2>Comment se passe une course</h2>
      <ol>
        <li>Prenez un chargement au prix affiché ou proposez le vôtre ; le client peut faire une contre-offre.</li>
        <li>À votre confirmation, la carte du client est débitée. Ramassez l’article et prenez-le en photo.</li>
        <li>À la livraison, envoyez au client une photo de l’article livré. Il la vérifie et vous donne le NIP; entrez-le et votre paiement part aussitôt.</li>
      </ol>
      <p className="small muted">Les chauffeurs sont des travailleurs autonomes. Vous choisissez vos courses et êtes responsable de votre véhicule, de vos assurances, permis et impôts.</p>
    </>
  ),
  how: (v) => (
    <>
      <h1>Comment fonctionne la livraison {v.brand}</h1>
      <h2>Pour ceux qui envoient</h2>
      <ol>
        <li><b>Trouvez un trajet ou publiez une commande.</b> Indiquez le départ, l’arrivée et la plage de chargement. Vous voyez les chauffeurs qui font déjà ce trajet, leur heure de départ et leur passage dans chaque ville.</li>
        <li><b>Convenez du prix.</b> Acceptez le prix suggéré ou fixez le vôtre. Les chauffeurs acceptent ou proposent un autre prix ; chaque côté a droit à une contre-offre.</li>
        <li><b>Paiement.</b> Vous ajoutez une carte à l’inscription. Rien n’est débité pendant l’attente ; la carte est débitée quand un chauffeur confirme.</li>
        <li><b>Ramassage et livraison.</b> Le chauffeur photographie l’article au ramassage. À la livraison, il vous envoie une photo de l’article livré; vous la vérifiez et seulement ensuite vous lui donnez le NIP qui clôt la commande.</li>
        <li><b>Alertes de trajet.</b> Personne sur votre trajet pour l’instant ? Appuyez sur « M’avertir » : nous vous écrivons dès qu’un chauffeur publie un trajet par vos villes.</li>
      </ol>
      <h2>Pour les chauffeurs</h2>
      <ol>
        <li>Inscrivez-vous en une minute ; avant votre première course, ajoutez votre permis et une photo de l’arrière de votre véhicule.</li>
        <li>Publiez un trajet : départ, arrêts en chemin, destination et heure de départ.</li>
        <li>Nous trouvons les chargements sur votre trajet et prévenons les clients. Les nouveaux chargements vous sont envoyés en notification.</li>
      </ol>
      <h2>Toute la communication reste sur {v.brand}</h2>
      <p>Numéros de téléphone, courriels et liens sont masqués dans le clavardage. La protection des paiements, l’assurance et le règlement des litiges restent ainsi actifs pour les deux côtés.</p>
    </>
  ),
  pricing: (v) => (
    <>
      <h1>Prix et frais de livraison</h1>
      <h2>Pour les clients</h2>
      <ul>
        <li><b>Le prix pour le chauffeur</b> est celui que vous convenez ensemble. Nous en suggérons un selon la taille et la distance ; les trajets déjà prévus coûtent généralement moins cher.</li>
        <li><b>Frais de service : {v.fee} %</b> du prix du chauffeur, au minimum {v.feeMin}, débités avec la commande.</li>
      </ul>
      <h2>Pour les chauffeurs</h2>
      <p>Frais de plateforme : <b>{v.dfee} %</b> du prix convenu. Vous recevez le reste 72 heures après la livraison, si le client n’a signalé aucun problème, moins les pénalités éventuelles ; Stripe le verse à votre banque le vendredi.</p>
      <h2>Annulation par le client</h2>
      <table className="table">
        <tbody>
          <tr><td>Avant la confirmation d’un chauffeur</td><td>Gratuit</td></tr>
          <tr><td>Après confirmation, plus de {v.late} h avant le chargement</td><td>5 % au chauffeur, 5 % à la plateforme</td></tr>
          <tr><td>Moins de {v.late} h avant le chargement, ou le chauffeur est parti</td><td>30 % au chauffeur, 10 % à la plateforme</td></tr>
          <tr><td>Le chauffeur est arrivé et l’article n’était pas là</td><td>40 % au chauffeur, 10 % à la plateforme</td></tr>
        </tbody>
      </table>
      <p>Après la confirmation, les frais de service ne sont pas remboursés. Tout le reste revient sur votre carte.</p>
      <h2>Si le chauffeur annule</h2>
      <p>Vous êtes remboursé en entier et la commande retourne aux autres chauffeurs.</p>
    </>
  ),
  safety: (v) => (
    <>
      <h1>Sécurité et assurance</h1>
      <h2>Qui conduit</h2>
      <p>Chaque chauffeur accepte l’entière responsabilité des marchandises qu’il transporte et confirme que son assurance auto couvre les livraisons rémunérées. Avant la première course, il téléverse une photo de son permis de conduire et de son véhicule avec la plaque, et notre équipe les examine avant qu’il puisse prendre des courses. Si un chauffeur a téléversé une police et qu’elle expire, le compte est suspendu automatiquement.</p>
      <h2>Protection pendant la course</h2>
      <ul>
        <li>Les photos de l’article au ramassage et à la livraison sont conservées avec la commande.</li>
        <li>La livraison n’est close qu’avec votre NIP, donné après avoir vérifié la photo du lieu de livraison.</li>
        <li>Le client voit la position du chauffeur pendant la course.</li>
        <li>Les deux côtés s’évaluent après la livraison.</li>
      </ul>
      <h2>Assurance</h2>
      <p>Les chauffeurs ont leur propre assurance et confirment qu’elle couvre les livraisons rémunérées. {v.brand} ne vérifie pas chaque police et n’assure pas votre article. Si l’article a de la valeur, demandez au chauffeur dans le clavardage ce que couvre son assurance avant d’accepter. {v.brand} est une plateforme et ne transporte pas de marchandises elle-même.</p>
      <h2>Ce qu’on ne peut pas envoyer</h2>
      <p>Matières dangereuses (explosifs, liquides inflammables, bonbonnes de gaz, corrosifs), armes et munitions, objets illégaux, cannabis et alcool, médicaments sur ordonnance, argent comptant, animaux vivants, restes humains, et tout ce qu’un chauffeur n’a pas le droit de transporter. Liste complète : <Link to="/prohibited-items">Politique sur les articles interdits</Link>.</p>
      <h2>Problèmes</h2>
      <p>Utilisez « Signaler un problème » sur la page de la commande ou écrivez à <a href={`mailto:${v.email}`}>{v.email}</a>. Le chauffeur est payé 72 heures après la livraison : signalez un dommage dès que vous le voyez ; le versement reste retenu pendant l’examen d’un problème.</p>
    </>
  ),
  faq: (v) => (
    <>
      <h1>Questions fréquentes sur la livraison</h1>
      <h3>Quand ma carte est-elle débitée ?</h3><p>Quand un chauffeur confirme votre commande. Publier une commande est gratuit.</p>
      <h3>Pouvez-vous récupérer un article acheté sur Facebook Marketplace ou Kijiji ?</h3><p>Oui. Payez le vendeur vous-même, puis publiez une commande avec son adresse comme ramassage. Voir <Link to="/marketplace-delivery">ramassage Marketplace et Kijiji</Link>.</p>
      <h3>Faites-vous les petits déménagements et l’enlèvement de déchets ?</h3><p>Oui, avec des chauffeurs qui ont un pick-up, une fourgonnette ou une remorque. Voir <Link to="/small-moves">petits déménagements</Link> et <Link to="/junk-removal">enlèvement de déchets</Link>.</p>
      <h3>Et si personne ne prend ma commande ?</h3><p>Si aucun chauffeur ne confirme avant la fin de la plage de chargement, la commande se ferme et rien n’est débité.</p>
      <h3>Puis-je parler au chauffeur par téléphone ?</h3><p>Utilisez le clavardage de la commande. Les coordonnées sont masquées pour garder la protection des paiements et l’assurance.</p>
      <h3>Mon article est-il assuré ?</h3>{v.limits ? <p>L’assurance du chauffeur le couvre jusqu’à ses limites. Indiquez la valeur réelle de l’article : un chauffeur Basic ne peut prendre qu’un chargement dans sa limite de couverture.</p>
        : <p>{v.brand} ne l’assure pas. Le chauffeur est entièrement responsable de la marchandise ; ce que paie son assurance dépend de sa police, et nous ne les vérifions pas toutes. Indiquez la valeur réelle de l’article pour que le chauffeur sache ce qu’il prend en charge.</p>}
      <h3>Quelles villes desservez-vous ?</h3><p>L’Alberta pour l’instant : livraisons locales dans les villes de l’Alberta et trajets entre elles (par exemple Edmonton–Calgary). Les autres provinces suivront. La disponibilité dépend des chauffeurs sur votre trajet ; les alertes vous préviennent quand un chauffeur apparaît. Voir les <Link to="/cities">villes</Link>.</p>
      <h3>Je suis chauffeur. Ai-je besoin d’un permis commercial ?</h3><p>Pour la plupart des voitures, VUS, pick-up et fourgonnettes, un permis ordinaire suffit. Les véhicules plus lourds et les trajets commerciaux entre provinces peuvent exiger un certificat de sécurité de transporteur ; vérifiez les règles de votre province.</p>
      <h3>Je suis chauffeur. Quand suis-je payé ?</h3><p>72 heures après la livraison, si le client n’a signalé aucun problème. L’argent arrive alors sur votre solde Stripe et Stripe le verse à votre banque le vendredi suivant. Les pénalités éventuelles sont déduites d’abord et affichées dans votre page Revenus.</p>
      <h3>Pourquoi demandez-vous un NAS ou un NE aux chauffeurs ?</h3><p>La loi canadienne oblige les plateformes à déclarer chaque année les revenus des vendeurs à l’ARC. Sans ce numéro, nous devons retenir les paiements.</p>
    </>
  ),
};
