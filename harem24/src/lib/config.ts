import type { OfferType, PriceUnit } from "./types";

/** 1 Token = 0,10 € Kundenpreis */
export const EUR_PER_TOKEN = 0.1;

/** Plattform-Provision je Bereich (anpassbar im Admin, hier Defaults) */
export const COMMISSION = {
  booking: 0.2,
  show: 0.3,
  subscription: 0.2,
  shop: 0.25,
  chat: 0.3,
} as const;

export const SUPER_LIKE_TOKENS = 15;

export const TOKEN_PACKAGES = [
  { tokens: 100, eur: 10 },
  { tokens: 275, eur: 25, bonus: "+10 %" },
  { tokens: 575, eur: 50, bonus: "+15 %" },
  { tokens: 1200, eur: 100, bonus: "+20 %" },
];

export const OFFER_LABELS: Record<OfferType, string> = {
  erotik: "Erotik-Treffen",
  begleitung: "Begleitung",
  travel: "Travel-Escort",
  sugar: "Sugar-Arrangement",
};

export const UNIT_LABELS: Record<PriceUnit, string> = {
  stunde: "Stunde",
  abend: "Abend",
  nacht: "Übernachtung",
  wochenende: "Wochenende",
  reise: "Reise (pro Tag)",
  monat: "Monatsarrangement",
};

export const CATEGORY_TABS = [
  { key: "live", label: "Live", href: "/?tab=live" },
  { key: "escort", label: "Escort", href: "/?tab=escort" },
  { key: "begleitung", label: "Begleitung", href: "/?tab=begleitung" },
  { key: "travel", label: "Travel", href: "/?tab=travel" },
  { key: "sugar", label: "Sugar", href: "/?tab=sugar" },
  { key: "shop", label: "Shop", href: "/?tab=shop" },
  { key: "entdecken", label: "Entdecken", href: "/entdecken" },
] as const;

export const CITIES = [
  "Berlin",
  "Hamburg",
  "München",
  "Köln",
  "Frankfurt",
  "Düsseldorf",
  "Stuttgart",
  "Leipzig",
];

export const LANGUAGES = ["Deutsch", "Englisch", "Französisch", "Spanisch", "Italienisch", "Russisch", "Rumänisch", "Polnisch"];

export const isSupabaseConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
