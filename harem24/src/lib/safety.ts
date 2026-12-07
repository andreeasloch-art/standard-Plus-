/**
 * Schutz vor Abzocke im Chat: erkennt Zahlungs- und Kontaktdaten, mit denen Betrüger:innen
 * Gespräche und Geld von der Plattform weglocken (Vorkasse, Gutscheinkarten, Messenger).
 * – Zahlung außerhalb (IBAN, Vorkasse, Paysafecard, Krypto …): Senden wird blockiert
 * – Kontaktdaten (Telefon, E-Mail, Messenger): Warnung, Senden nach Bestätigung möglich
 */
export interface ScanResult {
  block: boolean;
  warn: boolean;
  reasons: string[];
}

const PAYMENT = /(?<!\p{L})(vorkasse|vorab\s*(zahl|überweis)|anzahlung\s*per|überweis(e|ung|en)?|paysafe(card)?|amazon[-\s]?gutschein|google[-\s]?play[-\s]?karte|itunes[-\s]?karte|western\s*union|moneygram|bitcoin|btc|usdt|krypto|crypto|paypal\s*(freunde|friends))(?!\p{L})/iu;
const IBAN = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){3,7}\b/;
const PHONE = /(?:\+|00)\s?\d{2}[\s\-/]?\d{2,4}[\s\-/]?\d{3,}|(?:\b0\d{2,4}[\s\-/]?\d{5,})/;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const MESSENGER = /(?<!\p{L})(whats\s?app|telegram|signal|snap(chat)?|wickr|threema|insta(gram)?\s*dm)(?!\p{L})/iu;

export function scanMessage(text: string | undefined): ScanResult {
  const t = text ?? "";
  const reasons: string[] = [];
  if (PAYMENT.test(t)) reasons.push("Zahlung außerhalb von Harem24");
  if (IBAN.test(t.toUpperCase())) reasons.push("Bankverbindung");
  const block = reasons.length > 0;
  if (PHONE.test(t)) reasons.push("Telefonnummer");
  if (EMAIL.test(t)) reasons.push("E-Mail-Adresse");
  if (MESSENGER.test(t)) reasons.push("Wechsel zu einem Messenger");
  return { block, warn: !block && reasons.length > 0, reasons };
}

/** Eigener Wortfilter der Anbieterin: Treffer werden nicht zugestellt */
export const hitsBannedWord = (text: string, words: string[]) => {
  const t = text.toLowerCase();
  return words.find((w) => w && t.includes(w.toLowerCase()));
};

/** No-Gos der Anbieterin als Wortfilter: „Ohne Schutz“ → „ohne schutz“, „ohne gummi“ … */
const NOGO_WORDS: Record<string, string[]> = {
  "ohne schutz": ["ohne schutz", "ohne gummi", "ohne kondom", "tabulos ohne"],
  drogen: ["drogen", "koks", "kokain", "chems"],
};
export function bannedWordsFor(p: { noGos: string[]; bannedWords?: string[] }) {
  const fromNoGos = p.noGos.flatMap((n) => NOGO_WORDS[n.toLowerCase()] ?? []);
  return [...new Set([...fromNoGos, ...(p.bannedWords ?? [])])];
}
