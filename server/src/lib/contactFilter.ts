// Hides phone numbers, emails, links and messenger handles in chat, so that
// talking and paying stay inside the app (that is what keeps payment
// protection and the cargo record valid).
//
// Phone numbers are caught however they are typed: digits with any separators,
// numbers spelled out in English, French, Russian or Ukrainian ("seven eight zero…",
// "семь восемь ноль…"), mixes of both, letter O for zero, full-width and keycap
// digits, and numbers split over several short messages (see numberFragment).

const HIDDEN = '[contact hidden]';

const patterns: RegExp[] = [
  // links and bare domains
  /\b(?:https?:\/\/|www\.)\S+/gi,
  /\b[\w-]+(?:\.[\w-]+)*\.(?:com|ca|net|org|io|me|app|info|biz|co|ru|ua|link|ly)\b(?:\/\S*)?/gi,
  // emails (also "name at gmail dot com")
  /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g,
  /\b[\w.+-]+\s*(?:\(at\)|\[at\]|\sat\s|собака)\s*[\w-]+\s*(?:\(dot\)|\[dot\]|\sdot\s|точка)\s*\w+/gi,
  // mail providers named on their own ("john.smith gmail")
  /(?<![\p{L}\p{N}_])[\w.+-]*\s*(?:gmail|hotmail|yahoo|outlook|icloud|protonmail|yandex|яндекс|mail\.ru)(?![\p{L}\p{N}_])/giu,
  // messenger names and handles
  /(?<![\p{L}\p{N}_])(?:whats\s?app|wa\.me|telegram|t\.me|viber|signal|instagram|insta|snapchat|facebook|fb\.com|messenger|wechat|вотсап\p{L}*|ватсап\p{L}*|вацап\p{L}*|телегр\p{L}*|телег[уаие](?![\p{L}])|вайбер\p{L}*|инстаграм\p{L}*|инст[уае](?![\p{L}]))(?![\p{L}\p{N}_])/giu,
  /(?:^|\s)@[A-Za-z0-9_]{3,}/g,
];

// digit words → digits (English, French, Russian, Ukrainian)
const WORDS: Record<string, string> = {};
const add = (d: number, ...ws: string[]) => ws.forEach((w) => (WORDS[w] = String(d)));
add(0, 'zero', 'oh', 'zéro', 'ноль', 'нуль');
add(1, 'one', 'un', 'une', 'один', 'одна', 'адин');
add(2, 'two', 'deux', 'два', 'две', 'дві');
add(3, 'three', 'trois', 'три');
add(4, 'four', 'quatre', 'четыре', 'чотири');
add(5, 'five', 'cinq', 'пять', 'пʼять', "п'ять", 'пьять');
add(6, 'six', 'шесть', 'шість');
add(7, 'seven', 'sept', 'семь', 'сім');
add(8, 'eight', 'huit', 'восемь', 'вісім');
add(9, 'nine', 'neuf', 'девять', 'девʼять', "дев'ять");

const WORD_ALT = Object.keys(WORDS).sort((a, b) => b.length - a.length).map((w) => w.replace(/'/g, "['’ʼ]")).join('|');
// one "digit": a digit, a digit word, or a letter O/l standing for 0/1 between digits
const TOKEN = `(?:\\d|(?<![\\p{L}])(?:${WORD_ALT})(?![\\p{L}])|[oOоО](?=[\\s().\\-_/*,+|~]*\\d))`;
const SEP = `[\\s().\\-_/*,+|~]{0,4}`;
// 7 or more "digits" in a row: a phone number
const PHONE = new RegExp(`\\+?${TOKEN}(?:${SEP}${TOKEN}){6,}`, 'giu');

/** Full-width and keycap digits to plain ones. */
function normalize(text: string): string {
  return text.normalize('NFKC').replace(/[️⃣]/g, '');
}

function digitsIn(s: string): string {
  return [...s.toLowerCase().matchAll(new RegExp(TOKEN, 'giu'))].map((m) => (/\d/.test(m[0]) ? m[0] : WORDS[m[0].replace(/[’ʼ]/g, "'")] ?? (/[oо]/i.test(m[0]) ? '0' : ''))).join('');
}

export function filterContacts(text: string): { text: string; hidden: boolean } {
  let hidden = false;
  let out = normalize(text);
  for (const re of patterns) {
    out = out.replace(re, (m) => {
      hidden = true;
      const lead = m.match(/^\s+/)?.[0] ?? '';
      return lead + HIDDEN;
    });
  }
  out = out.replace(PHONE, (m) => {
    if (digitsIn(m).length < 7) return m;
    // a date such as 2026-12-08 is not a phone number
    if (/^\s*\d{4}-\d{2}-\d{2}\s*$/.test(m)) return m;
    hidden = true;
    const trail = m.match(/\s+$/)?.[0] ?? '';
    return HIDDEN + trail;
  });
  return { text: out, hidden };
}

/**
 * The digits of a message that is nothing but a piece of a number ("780", "five five five", "12-34"),
 * or null. Used to catch a phone number sent in parts over several messages.
 */
export function numberFragment(text: string): string | null {
  const t = normalize(text).trim();
  const rest = t.replace(new RegExp(TOKEN, 'giu'), '').replace(/[\s().\-_/*,+|~]/g, '');
  if (rest.length > 0) return null;
  const d = digitsIn(t);
  return d.length >= 2 ? d : null;
}
