/**
 * Erweiterte Demo-Daten je Profil: Trinkgeld-Menü & -Ziel, Sendeplan inkl. Ticket-Shows,
 * Wunschliste, Beiträge (mit Umfragen), City-Tours, Duo-Partnerinnen, Agenturen & Clubs.
 * Produktion: eigene Tabellen je Bereich, gepflegt von der Anbieter:in im Dashboard.
 */
import { DEMO_PROFILES, getProfile } from "./demo-data";
import type { Profile } from "./types";

/* ───────────── Trinkgeld ───────────── */
export const TOKENS_PER_EUR = 10;
export const QUICK_TIPS_EUR = [5, 10, 25, 50];

export interface TipMenuItem {
  id: string;
  label: string;
  tokens: number;
}

const MENU_POOL: [string, number][] = [
  ["Wunschfoto", 20],
  ["Kuss in die Kamera", 15],
  ["Lieblingssong tanzen", 40],
  ["Outfit-Wechsel", 60],
  ["Persönlicher Gruß per Sprachnachricht", 30],
  ["Kurzes Wunschvideo (1 Min.)", 120],
  ["Deinen Namen auf die Haut schreiben", 80],
];

export function tipMenuOf(p: Pick<Profile, "id">): TipMenuItem[] {
  const n = parseInt(p.id.slice(1));
  return Array.from({ length: 4 }, (_, k) => {
    const [label, tokens] = MENU_POOL[(n + k * 2) % MENU_POOL.length];
    return { id: `${p.id}-m${k}`, label, tokens };
  });
}

export function tipGoalOf(p: Pick<Profile, "id">) {
  const n = parseInt(p.id.slice(1));
  const titles = ["Neues Dessous-Shooting", "Tanz im Glitzerkleid", "Q&A ohne Tabus", "Champagner-Toast mit euch"];
  return { title: titles[n % titles.length], target: 150 + (n % 4) * 100 };
}

/** Lovense-Stufen: Trinkgeld → Vibration */
export function toyLevel(tokens: number) {
  if (tokens >= 50) return { level: "Stark", seconds: 30 };
  if (tokens >= 10) return { level: "Mittel", seconds: 10 };
  return { level: "Sanft", seconds: 3 };
}
export const hasToy = (p: Pick<Profile, "id">) => parseInt(p.id.slice(1)) % 2 === 1;
/** Anbieterin verlangt ein Trinkgeld vor der ersten Nachricht */
export const tipBeforeFirstMessage = (p: Pick<Profile, "id">) => (["p3", "p10"].includes(p.id) ? 20 : 0);

export const WHEEL_ACTIONS = ["Kuss in die Kamera", "Outfit-Wechsel", "Deine Frage wird beantwortet", "Lieblingspose", "Persönlicher Gruß", "Tanz-Einlage", "Nochmal drehen", "Foto nur für dich"];
export const WHEEL_TOKENS = 25;
export const SURPRISES = [
  { id: "rose", label: "Rose", emoji: "🌹", tokens: 10 },
  { id: "champagner", label: "Champagner", emoji: "🍾", tokens: 50 },
  { id: "diamant", label: "Diamant", emoji: "💎", tokens: 200 },
];

/* ───────────── Sendeplan & Ticket-Shows ───────────── */
export interface ScheduleSlot {
  id: string;
  profileId: string;
  start: string; // ISO
  end: string;
  kind: "free" | "ticket";
  title: string;
  ticketTokens?: number;
}

export function scheduleOf(p: Pick<Profile, "id">): ScheduleSlot[] {
  const n = parseInt(p.id.slice(1));
  return Array.from({ length: 4 }, (_, k) => {
    const d = new Date();
    d.setDate(d.getDate() + k * 2 + (n % 2));
    d.setHours(19 + ((n + k) % 4), 0, 0, 0);
    const ticket = k === 1;
    return {
      id: `${p.id}-sch${k}`,
      profileId: p.id,
      start: d.toISOString(),
      end: new Date(d.getTime() + (ticket ? 60 : 120) * 6e4).toISOString(),
      kind: ticket ? ("ticket" as const) : ("free" as const),
      title: ticket ? ["Burlesque-Show", "Dessous-Fashion-Show", "Massage-Tutorial", "Q&A exklusiv"][n % 4] : "Free-Chat",
      ticketTokens: ticket ? 60 + (n % 3) * 20 : undefined,
    };
  });
}

/* ───────────── Wunschliste (echte Geschenke) ───────────── */
export interface WishItem {
  id: string;
  title: string;
  eur: number;
  emoji: string;
}
const WISH_POOL: [string, number, string][] = [
  ["Parfum – Lieblingsduft", 120, "🌸"],
  ["Seidenpyjama", 89, "🌙"],
  ["Yoga-Kurs (10er-Karte)", 150, "🧘"],
  ["Kochbuch Italienisch", 35, "📖"],
  ["Wellness-Gutschein", 200, "💆"],
  ["Blumenabo (1 Monat)", 60, "💐"],
];
export const wishlistOf = (p: Pick<Profile, "id">): WishItem[] => {
  const n = parseInt(p.id.slice(1));
  return Array.from({ length: 3 }, (_, k) => {
    const [title, eur, emoji] = WISH_POOL[(n + k) % WISH_POOL.length];
    return { id: `${p.id}-w${k}`, title, eur, emoji };
  });
};

/* ───────────── Beiträge & Umfragen ───────────── */
export interface Post {
  id: string;
  profileId: string;
  text: string;
  variant: number;
  locked: boolean;
  poll?: { question: string; options: string[] };
  at: string;
}
export function postsOf(p: Pick<Profile, "id">): Post[] {
  const n = parseInt(p.id.slice(1));
  return [
    { id: `${p.id}-post0`, profileId: p.id, text: "Neues Shooting im Kasten – wie gefällt euch das Licht? ✨", variant: 60 + n, locked: false, at: new Date(Date.now() - 5 * 3.6e6).toISOString() },
    {
      id: `${p.id}-post1`,
      profileId: p.id,
      text: "Ihr entscheidet über meinen nächsten Live-Stream:",
      variant: 61 + n,
      locked: false,
      poll: { question: "Welches Thema?", options: ["Dessous-Show", "Q&A", "Tanzabend"] },
      at: new Date(Date.now() - 26 * 3.6e6).toISOString(),
    },
    { id: `${p.id}-post2`, profileId: p.id, text: "Nur für meine Abonnent:innen 💋", variant: 62 + n, locked: true, at: new Date(Date.now() - 50 * 3.6e6).toISOString() },
  ];
}

/* ───────────── Abo-Pakete ───────────── */
export const hasTrial = (p: Pick<Profile, "id">) => parseInt(p.id.slice(1)) % 3 === 0;
export const SUB_PLANS = [
  { months: 1, discount: 0 },
  { months: 3, discount: 0.1 },
  { months: 6, discount: 0.2 },
];

/* ───────────── City-Tours ───────────── */
export interface Tour {
  id: string;
  profileId?: string;
  city: string;
  from: string; // ISO (Tag)
  to: string;
}
const day = (offset: number) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toISOString();
};
export const DEMO_TOURS: Tour[] = [
  { id: "t1", profileId: "p7", city: "Mailand", from: day(-1), to: day(3) },
  { id: "t2", profileId: "p14", city: "Paris", from: day(0), to: day(4) },
  { id: "t3", profileId: "p1", city: "München", from: day(12), to: day(15) },
  { id: "t4", profileId: "p9", city: "Hamburg", from: day(5), to: day(8) },
  { id: "t5", profileId: "p13", city: "Wien", from: day(20), to: day(23) },
];
export const toursOf = (id: string) => DEMO_TOURS.filter((t) => t.profileId === id && new Date(t.to).getTime() >= Date.now() - 864e5);
export const activeTourOf = (id: string) => toursOf(id).find((t) => new Date(t.from).getTime() <= Date.now());
export const nextTourOf = (id: string) => toursOf(id).sort((a, b) => +new Date(a.from) - +new Date(b.from))[0];
export function tourLabel(t: Tour) {
  const f = new Date(t.from);
  const e = new Date(t.to);
  const sameMonth = f.getMonth() === e.getMonth();
  const range = sameMonth ? `${f.getDate()}.–${e.getDate()}.${e.getMonth() + 1}.` : `${f.getDate()}.${f.getMonth() + 1}.–${e.getDate()}.${e.getMonth() + 1}.`;
  return new Date(t.from).getTime() <= Date.now() ? `Bis ${e.getDate()}.${e.getMonth() + 1}. in ${t.city}` : `Ab ${range} in ${t.city}`;
}

/* ───────────── Duo ───────────── */
const DUOS: [string, string][] = [
  ["p1", "p13"],
  ["p4", "p12"],
];
export const duoPartnerOf = (id: string) => {
  const d = DUOS.find(([a, b]) => a === id || b === id);
  return d ? getProfile(d[0] === id ? d[1] : d[0]) : undefined;
};

/* ───────────── Agenturen & Clubs ───────────── */
export interface Agency {
  id: string;
  kind: "agentur" | "club";
  name: string;
  city: string;
  hue: number;
  about: string;
  profileIds: string[];
  verifiedBusiness: boolean;
}
export const AGENCIES: Agency[] = [
  { id: "a1", kind: "agentur", name: "Velvet Escort Berlin", city: "Berlin", hue: 330, about: "Diskrete High-Class-Begleitung für Berlin und auf Reisen.", profileIds: DEMO_PROFILES.filter((p) => !p.independent && ["Berlin", "Leipzig", "Hamburg"].includes(p.city)).map((p) => p.id), verifiedBusiness: true },
  { id: "a2", kind: "agentur", name: "Maison Rhein", city: "Düsseldorf", hue: 40, about: "Begleitung für Business, Events und Wochenenden am Rhein.", profileIds: DEMO_PROFILES.filter((p) => !p.independent && ["Düsseldorf", "Köln", "Frankfurt"].includes(p.city)).map((p) => p.id), verifiedBusiness: true },
  { id: "c1", kind: "club", name: "Club Lumière", city: "München", hue: 280, about: "Stilvoller Club mit Bar, Lounge und wechselnden Gästen.", profileIds: DEMO_PROFILES.filter((p) => !p.independent && ["München", "Stuttgart"].includes(p.city)).map((p) => p.id), verifiedBusiness: true },
];
export const agencyOf = (id: string) => AGENCIES.find((a) => a.profileIds.includes(id));

/* ───────────── Kunden: Treue & Plus ───────────── */
export const LOYALTY = [
  { key: "bronze", label: "Bronze", min: 0, bonus: 0, perks: ["Favoriten & Live-Erinnerungen"] },
  { key: "silber", label: "Silber", min: 1000, bonus: 0.05, perks: ["+5 % Bonus-Tokens beim Aufladen", "Bevorzugte Antworten auf Buchungsanfragen"] },
  { key: "gold", label: "Gold", min: 5000, bonus: 0.1, perks: ["+10 % Bonus-Tokens beim Aufladen", "Vorabzugang zu Ticket-Shows", "Gold-Badge im Chat"] },
] as const;
export function loyaltyOf(spentTokens: number) {
  const lvl = [...LOYALTY].reverse().find((l) => spentTokens >= l.min) ?? LOYALTY[0];
  const next = LOYALTY.find((l) => l.min > spentTokens);
  return { ...lvl, next, toNext: next ? next.min - spentTokens : 0 };
}
export const PLUS_TOKENS = 99;

/* ───────────── Blacklist ───────────── */
export const BLACKLIST_REASONS = ["Nicht erschienen", "Zahlungsbetrug", "Grenzen missachtet", "Gewalt / Bedrohung", "Aufnahmen ohne Einverständnis", "Drogen / Alkoholexzess"];
