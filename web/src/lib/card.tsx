// Saving a payment card: Stripe Payment Element on a SetupIntent.
// In test mode (no Stripe keys on the server) a test card is saved instead.
import { useEffect, useRef, useState } from 'react';
import { api } from './api';
import { useApp } from './app';
import { Button, ErrorBox, Notice } from './ui';
import type { Me } from './types';

declare global {
  interface Window { Stripe?: (key: string) => any }
}

let stripeJs: Promise<void> | null = null;
const loadStripe = () => (stripeJs ??= new Promise<void>((resolve, reject) => {
  if (window.Stripe) return resolve();
  const s = document.createElement('script');
  s.src = 'https://js.stripe.com/v3/';
  s.onload = () => resolve();
  s.onerror = () => {
    stripeJs = null;
    reject(new Error('Stripe failed to load'));
  };
  document.head.appendChild(s);
}));

export function CardForm({ onSaved }: { onSaved: (me: Me) => void }) {
  const { site, t, lang } = useApp();
  const [error, setError] = useState<unknown>(null);
  const [ready, setReady] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const stripe = useRef<any>(null);
  const elements = useRef<any>(null);
  const card = useRef<any>(null);
  const secret = useRef<string>('');
  const test = site?.fakePayments || !site?.stripePublishableKey;

  useEffect(() => {
    if (test) return;
    let alive = true;
    (async () => {
      try {
        const [setup] = await Promise.all([api.cardSetup(), loadStripe()]);
        if (!alive || !box.current) return;
        stripe.current = window.Stripe!(setup.publishableKey || site!.stripePublishableKey);
        // a plain card field without Link: Link remembers cards per browser, so on a shared computer
        // it offered one person's saved card and phone to another account
        const css = getComputedStyle(document.documentElement);
        secret.current = setup.setupIntentClientSecret;
        elements.current = stripe.current.elements({ locale: (lang === 'pa' || lang === 'uk' ? 'en' : lang) as string });
        card.current = elements.current.create('card', {
          disableLink: true,
          hidePostalCode: false,
          style: { base: { fontSize: '16px', color: css.getPropertyValue('--ink').trim() || '#18201c', fontFamily: 'IBM Plex Sans, system-ui, sans-serif', '::placeholder': { color: css.getPropertyValue('--muted').trim() || '#5c6862' } } },
        });
        card.current.mount(box.current);
        setReady(true);
      } catch (e) {
        if (alive) setError(e);
      }
    })();
    return () => {
      alive = false;
    };
  }, [test, lang, site]);

  if (test) {
    return (
      <div className="stack">
        <Notice>{t('testCardNote')}</Notice>
        <Button kind="primary" onClick={async () => {
          try {
            onSaved(await api.testCard());
          } catch (e) {
            setError(e);
          }
        }}>{t('testCard')}</Button>
        <ErrorBox error={error} />
      </div>
    );
  }
  return (
    <div className="stack">
      <div ref={box} className="stripe-box card-field" />
      <Button kind="primary" disabled={!ready} onClick={async () => {
        setError(null);
        const r = await stripe.current.confirmCardSetup(secret.current, { payment_method: { card: card.current } });
        if (r.error) {
          setError({ message: r.error.message });
          return;
        }
        try {
          onSaved(await api.cardSync());
        } catch (e) {
          setError(e);
        }
      }}>{t('saveCard')}</Button>
      <p className="small muted">{t('needCardText')}</p>
      <ErrorBox error={error} />
    </div>
  );
}
