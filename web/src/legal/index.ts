// The legal documents, in English and French only (other site languages show English).
// Versions must match server/src/legal.ts (a server test checks it).
import driverEn from './driver-agreement.en.md';
import driverFr from './driver-agreement.fr.md';
import privacyEn from './privacy.en.md';
import privacyFr from './privacy.fr.md';
import prohibitedEn from './prohibited.en.md';
import prohibitedFr from './prohibited.fr.md';
import termsEn from './terms.en.md';
import termsFr from './terms.fr.md';

export type LegalDoc = 'terms' | 'privacy' | 'driver-agreement' | 'prohibited-items';

export const LEGAL: Record<LegalDoc, { en: string; fr: string }> = {
  terms: { en: termsEn, fr: termsFr },
  privacy: { en: privacyEn, fr: privacyFr },
  'driver-agreement': { en: driverEn, fr: driverFr },
  'prohibited-items': { en: prohibitedEn, fr: prohibitedFr },
};

export const legalText = (doc: LegalDoc, lang: string) => LEGAL[doc][lang === 'fr' ? 'fr' : 'en'];
