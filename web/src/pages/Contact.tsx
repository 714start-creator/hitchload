// Contact page: how to report a problem with an order, and a form that reaches support by email.
import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { Link, useApp } from '../lib/app';
import { Button, Card, ErrorBox, Field, Notice } from '../lib/ui';
import type { Lang } from '../lib/i18n';

type Topic = 'question' | 'order' | 'complaint' | 'driver' | 'payment' | 'account' | 'other';
const TOPICS: Topic[] = ['question', 'order', 'complaint', 'driver', 'payment', 'account', 'other'];

interface Text {
  title: string; lead: string;
  orderH: string; orderP: string; orderSteps: string[]; ordersLink: string;
  formH: string; name: string; email: string; topic: string; topics: Record<Topic, string>; orderNo: string; message: string; send: string; sent: string;
  mailH: string; mailP: string;
}

const EN: Text = {
  title: 'Contact us',
  lead: 'Questions, complaints and problems with an order. We reply by email.',
  orderH: 'A problem with an order',
  orderP: 'Damage, a missing item, a no-show or a payment dispute is handled on the order itself, so everything about it stays in one place:',
  orderSteps: ['Open the order in My orders.', 'Press “Report a problem” and describe what happened; add photos in the order chat.', 'Our team reviews it with both sides. The payment for the order can be held until it is resolved.'],
  ordersLink: 'Go to My orders',
  formH: 'Write to us', name: 'Your name', email: 'Email for the reply', topic: 'Topic',
  topics: { question: 'A question', order: 'An order', complaint: 'A complaint', driver: 'Becoming a driver', payment: 'Payments and payouts', account: 'My account', other: 'Something else' },
  orderNo: 'Order number (if any)', message: 'Message', send: 'Send', sent: 'Message sent. We will reply to {email}.',
  mailH: 'Email', mailP: 'You can also write to us directly:',
};

const T: Partial<Record<Lang, Text>> = {
  en: EN,
  ru: {
    title: 'Связаться с нами',
    lead: 'Вопросы, жалобы и проблемы с заказом. Мы отвечаем по электронной почте.',
    orderH: 'Проблема с заказом',
    orderP: 'Повреждение, пропажа, неявка или спор об оплате решаются в самом заказе, чтобы всё по нему было в одном месте:',
    orderSteps: ['Откройте заказ в разделе «Мои заказы».', 'Нажмите «Сообщить о проблеме» и опишите, что случилось; фото добавьте в чат заказа.', 'Наша команда разберётся с обеими сторонами. Оплата по заказу может быть задержана до решения.'],
    ordersLink: 'Перейти в «Мои заказы»',
    formH: 'Написать нам', name: 'Ваше имя', email: 'Email для ответа', topic: 'Тема',
    topics: { question: 'Вопрос', order: 'Заказ', complaint: 'Жалоба', driver: 'Как стать водителем', payment: 'Оплата и выплаты', account: 'Мой аккаунт', other: 'Другое' },
    orderNo: 'Номер заказа (если есть)', message: 'Сообщение', send: 'Отправить', sent: 'Сообщение отправлено. Ответим на {email}.',
    mailH: 'Почта', mailP: 'Можно написать и напрямую:',
  },
  fr: {
    title: 'Nous joindre',
    lead: 'Questions, plaintes et problèmes avec une commande. Nous répondons par courriel.',
    orderH: 'Un problème avec une commande',
    orderP: 'Un dommage, un article manquant, une absence ou un litige de paiement se règle dans la commande elle-même, pour que tout reste au même endroit :',
    orderSteps: ['Ouvrez la commande dans Mes commandes.', 'Appuyez sur « Signaler un problème » et décrivez ce qui s’est passé; ajoutez des photos dans le clavardage de la commande.', 'Notre équipe examine la situation avec les deux parties. Le paiement de la commande peut être retenu jusqu’à la résolution.'],
    ordersLink: 'Aller à Mes commandes',
    formH: 'Nous écrire', name: 'Votre nom', email: 'Courriel pour la réponse', topic: 'Sujet',
    topics: { question: 'Une question', order: 'Une commande', complaint: 'Une plainte', driver: 'Devenir chauffeur', payment: 'Paiements et versements', account: 'Mon compte', other: 'Autre chose' },
    orderNo: 'Numéro de commande (s’il y a lieu)', message: 'Message', send: 'Envoyer', sent: 'Message envoyé. Nous répondrons à {email}.',
    mailH: 'Courriel', mailP: 'Vous pouvez aussi nous écrire directement :',
  },
  uk: {
    title: 'Зв’язатися з нами',
    lead: 'Питання, скарги та проблеми із замовленням. Ми відповідаємо електронною поштою.',
    orderH: 'Проблема із замовленням',
    orderP: 'Пошкодження, нестача, неявка чи суперечка щодо оплати вирішуються в самому замовленні, щоб усе було в одному місці:',
    orderSteps: ['Відкрийте замовлення в розділі «Мої замовлення».', 'Натисніть «Повідомити про проблему» й опишіть, що сталося; фото додайте в чат замовлення.', 'Наша команда розбереться з обома сторонами. Оплату за замовлення може бути затримано до вирішення.'],
    ordersLink: 'Перейти до «Моїх замовлень»',
    formH: 'Написати нам', name: 'Ваше ім’я', email: 'Email для відповіді', topic: 'Тема',
    topics: { question: 'Питання', order: 'Замовлення', complaint: 'Скарга', driver: 'Як стати водієм', payment: 'Оплата й виплати', account: 'Мій акаунт', other: 'Інше' },
    orderNo: 'Номер замовлення (якщо є)', message: 'Повідомлення', send: 'Надіслати', sent: 'Повідомлення надіслано. Відповімо на {email}.',
    mailH: 'Пошта', mailP: 'Можна написати й напряму:',
  },
  de: {
    title: 'Kontakt',
    lead: 'Fragen, Beschwerden und Probleme mit einem Auftrag. Wir antworten per E-Mail.',
    orderH: 'Ein Problem mit einem Auftrag',
    orderP: 'Schäden, fehlende Teile, ein Nichterscheinen oder Zahlungsstreit werden im Auftrag selbst geklärt, damit alles an einem Ort bleibt:',
    orderSteps: ['Öffnen Sie den Auftrag unter „Meine Aufträge“.', 'Tippen Sie auf „Problem melden“ und beschreiben Sie, was passiert ist; Fotos fügen Sie im Auftragschat hinzu.', 'Unser Team klärt es mit beiden Seiten. Die Zahlung für den Auftrag kann bis zur Klärung zurückgehalten werden.'],
    ordersLink: 'Zu meinen Aufträgen',
    formH: 'Schreiben Sie uns', name: 'Ihr Name', email: 'E-Mail für die Antwort', topic: 'Thema',
    topics: { question: 'Eine Frage', order: 'Ein Auftrag', complaint: 'Eine Beschwerde', driver: 'Fahrer werden', payment: 'Zahlungen und Auszahlungen', account: 'Mein Konto', other: 'Etwas anderes' },
    orderNo: 'Auftragsnummer (falls vorhanden)', message: 'Nachricht', send: 'Senden', sent: 'Nachricht gesendet. Wir antworten an {email}.',
    mailH: 'E-Mail', mailP: 'Sie können uns auch direkt schreiben:',
  },
  it: {
    title: 'Contattaci',
    lead: 'Domande, reclami e problemi con un ordine. Rispondiamo via email.',
    orderH: 'Un problema con un ordine',
    orderP: 'Danni, oggetti mancanti, mancate presentazioni o contestazioni sul pagamento si gestiscono nell’ordine stesso, così tutto resta in un unico posto:',
    orderSteps: ['Apri l’ordine in I miei ordini.', 'Premi «Segnala un problema» e descrivi cosa è successo; aggiungi le foto nella chat dell’ordine.', 'Il nostro team esamina il caso con entrambe le parti. Il pagamento dell’ordine può essere trattenuto fino alla soluzione.'],
    ordersLink: 'Vai a I miei ordini',
    formH: 'Scrivici', name: 'Il tuo nome', email: 'Email per la risposta', topic: 'Argomento',
    topics: { question: 'Una domanda', order: 'Un ordine', complaint: 'Un reclamo', driver: 'Diventare autista', payment: 'Pagamenti e accrediti', account: 'Il mio account', other: 'Altro' },
    orderNo: 'Numero d’ordine (se presente)', message: 'Messaggio', send: 'Invia', sent: 'Messaggio inviato. Risponderemo a {email}.',
    mailH: 'Email', mailP: 'Puoi anche scriverci direttamente:',
  },
  he: {
    title: 'צור קשר',
    lead: 'שאלות, תלונות ובעיות בהזמנה. אנחנו עונים במייל.',
    orderH: 'בעיה בהזמנה',
    orderP: 'נזק, פריט חסר, אי-הגעה או מחלוקת על תשלום מטופלים בהזמנה עצמה, כדי שהכול יישאר במקום אחד:',
    orderSteps: ['פתחו את ההזמנה ב„ההזמנות שלי”.', 'לחצו „דיווח על בעיה” ותארו מה קרה; הוסיפו תמונות בצ׳אט ההזמנה.', 'הצוות שלנו בודק את המקרה עם שני הצדדים. התשלום על ההזמנה עשוי להיות מעוכב עד לפתרון.'],
    ordersLink: 'מעבר להזמנות שלי',
    formH: 'כתבו לנו', name: 'השם שלכם', email: 'מייל לתשובה', topic: 'נושא',
    topics: { question: 'שאלה', order: 'הזמנה', complaint: 'תלונה', driver: 'להצטרף כנהג', payment: 'תשלומים והעברות', account: 'החשבון שלי', other: 'משהו אחר' },
    orderNo: 'מספר הזמנה (אם יש)', message: 'הודעה', send: 'שליחה', sent: 'ההודעה נשלחה. נענה ל-{email}.',
    mailH: 'מייל', mailP: 'אפשר גם לכתוב לנו ישירות:',
  },
  pa: {
    title: 'ਸਾਡੇ ਨਾਲ ਸੰਪਰਕ ਕਰੋ',
    lead: 'ਸਵਾਲ, ਸ਼ਿਕਾਇਤਾਂ ਅਤੇ ਆਰਡਰ ਨਾਲ ਸਮੱਸਿਆਵਾਂ। ਅਸੀਂ ਈਮੇਲ ਰਾਹੀਂ ਜਵਾਬ ਦਿੰਦੇ ਹਾਂ।',
    orderH: 'ਆਰਡਰ ਨਾਲ ਸਮੱਸਿਆ',
    orderP: 'ਨੁਕਸਾਨ, ਗੁੰਮ ਚੀਜ਼, ਨਾ ਆਉਣਾ ਜਾਂ ਭੁਗਤਾਨ ਬਾਰੇ ਵਿਵਾਦ ਆਰਡਰ ਵਿੱਚ ਹੀ ਨਿਪਟਾਇਆ ਜਾਂਦਾ ਹੈ, ਤਾਂ ਜੋ ਸਭ ਕੁਝ ਇੱਕ ਥਾਂ ਰਹੇ:',
    orderSteps: ['“ਮੇਰੇ ਆਰਡਰ” ਵਿੱਚ ਆਰਡਰ ਖੋਲ੍ਹੋ।', '“ਸਮੱਸਿਆ ਦੱਸੋ” ਦਬਾਓ ਅਤੇ ਦੱਸੋ ਕਿ ਕੀ ਹੋਇਆ; ਫ਼ੋਟੋਆਂ ਆਰਡਰ ਚੈਟ ਵਿੱਚ ਪਾਓ।', 'ਸਾਡੀ ਟੀਮ ਦੋਵਾਂ ਧਿਰਾਂ ਨਾਲ ਮਾਮਲਾ ਦੇਖਦੀ ਹੈ। ਨਿਪਟਾਰੇ ਤੱਕ ਆਰਡਰ ਦਾ ਭੁਗਤਾਨ ਰੋਕਿਆ ਜਾ ਸਕਦਾ ਹੈ।'],
    ordersLink: '“ਮੇਰੇ ਆਰਡਰ” ’ਤੇ ਜਾਓ',
    formH: 'ਸਾਨੂੰ ਲਿਖੋ', name: 'ਤੁਹਾਡਾ ਨਾਮ', email: 'ਜਵਾਬ ਲਈ ਈਮੇਲ', topic: 'ਵਿਸ਼ਾ',
    topics: { question: 'ਸਵਾਲ', order: 'ਆਰਡਰ', complaint: 'ਸ਼ਿਕਾਇਤ', driver: 'ਡਰਾਈਵਰ ਬਣਨਾ', payment: 'ਭੁਗਤਾਨ ਅਤੇ ਅਦਾਇਗੀਆਂ', account: 'ਮੇਰਾ ਖਾਤਾ', other: 'ਕੁਝ ਹੋਰ' },
    orderNo: 'ਆਰਡਰ ਨੰਬਰ (ਜੇ ਹੈ)', message: 'ਸੁਨੇਹਾ', send: 'ਭੇਜੋ', sent: 'ਸੁਨੇਹਾ ਭੇਜਿਆ ਗਿਆ। ਅਸੀਂ {email} ’ਤੇ ਜਵਾਬ ਦੇਵਾਂਗੇ।',
    mailH: 'ਈਮੇਲ', mailP: 'ਤੁਸੀਂ ਸਾਨੂੰ ਸਿੱਧਾ ਵੀ ਲਿਖ ਸਕਦੇ ਹੋ:',
  },
};

/** Menu label, in every language. */
export const CONTACT_LABEL: Record<Lang, string> = { en: 'Contact', ru: 'Связаться', fr: 'Nous joindre', uk: 'Зв’язатися', de: 'Kontakt', it: 'Contatti', he: 'צור קשר', pa: 'ਸੰਪਰਕ' };

export function Contact() {
  const { lang, me, site } = useApp();
  const x = T[lang] ?? EN;
  const support = site?.supportEmail ?? 'support@hitchload.ca';
  const [f, setF] = useState({ name: '', email: '', topic: 'question' as Topic, orderNumber: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);
  // signed in: fill name and email from the profile
  useEffect(() => {
    if (me) setF((v) => ({ ...v, name: v.name || me.name || '', email: v.email || me.email || '' }));
  }, [me]);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((v) => ({ ...v, [k]: e.target.value }));

  return (
    <div className="page narrow-page">
      <h1>{x.title}</h1>
      <p className="lead">{x.lead}</p>

      <Card>
        <h2>{x.orderH}</h2>
        <p>{x.orderP}</p>
        <ol>{x.orderSteps.map((s) => <li key={s}>{s}</li>)}</ol>
        <div><Link to="/orders" className="btn">{x.ordersLink}</Link></div>
      </Card>

      <Card>
        <h2>{x.formH}</h2>
        {sentTo ? (
          <Notice tone="go">{x.sent.replace('{email}', sentTo)}</Notice>
        ) : (
          <form
            className="stack"
            id="contact-form"
            onSubmit={async (e) => {
              e.preventDefault();
              setError(null);
              setBusy(true);
              try {
                await api.contact({ ...f, orderNumber: f.orderNumber.trim() || undefined });
                setSentTo(f.email);
              } catch (er) {
                setError(er);
              } finally {
                setBusy(false);
              }
            }}
          >
            <div className="grid2">
              <Field label={x.name}><input id="contact-name" value={f.name} onChange={set('name')} required maxLength={80} autoComplete="name" /></Field>
              <Field label={x.email}><input id="contact-email" type="email" value={f.email} onChange={set('email')} required maxLength={120} autoComplete="email" /></Field>
            </div>
            <div className="grid2">
              <Field label={x.topic}>
                <select id="contact-topic" value={f.topic} onChange={set('topic')}>
                  {TOPICS.map((k) => <option key={k} value={k}>{x.topics[k]}</option>)}
                </select>
              </Field>
              <Field label={x.orderNo}><input id="contact-order" value={f.orderNumber} onChange={set('orderNumber')} maxLength={20} inputMode="numeric" /></Field>
            </div>
            <Field label={x.message}><textarea id="contact-message" value={f.message} onChange={set('message')} required minLength={10} maxLength={3000} rows={6} /></Field>
            <ErrorBox error={error} />
            <Button kind="primary" id="contact-send" type="submit" disabled={busy}>{x.send}</Button>
          </form>
        )}
      </Card>

      <Card>
        <h2>{x.mailH}</h2>
        <p>{x.mailP} <a href={`mailto:${support}`}>{support}</a></p>
      </Card>
    </div>
  );
}
