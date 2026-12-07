/**
 * DEMO-DATEN – nur für Entwicklung & Design-Review.
 * Alle Personen sind frei erfunden und als "Demo" gekennzeichnet.
 * In Produktion stammen Profile ausschließlich aus KYC-verifizierten Accounts (Supabase `profiles`).
 * Es gibt keine Bots oder automatisierten Antworten im Namen von Personen.
 */
import type { LiveStatus, OfferType, PriceItem, Profile, ProfileKind, Review } from "./types";

interface Seed {
  name: string;
  age: number;
  gender: Profile["gender"];
  city: string;
  region: string;
  lat: number;
  lng: number;
  offers: OfferType[];
  status: LiveStatus;
  travel?: string;
  langs: string[];
  headline: string;
  hue: number;
  vip?: boolean;
  top?: boolean;
  hourly: number;
  chat: Profile["chatPricing"];
  figure: string;
  hair: string;
  eyes: string;
  height: number;
}

const seeds: Seed[] = [
  { name: "Valentina", age: 27, gender: "frau", city: "Berlin", region: "Berlin", lat: 52.52, lng: 13.405, offers: ["erotik", "begleitung", "travel"], status: "live", langs: ["Deutsch", "Englisch", "Italienisch"], headline: "Elegant am Abend, verspielt danach", hue: 330, vip: true, top: true, hourly: 300, chat: { mode: "per_message", tokens: 3 }, figure: "schlank", hair: "brünett", eyes: "braun", height: 172 },
  { name: "Mila", age: 24, gender: "frau", city: "Hamburg", region: "Hamburg", lat: 53.55, lng: 9.99, offers: ["erotik", "begleitung"], status: "live", langs: ["Deutsch", "Englisch"], headline: "Hanseatisch kühl? Nur auf den ersten Blick.", hue: 285, hourly: 220, chat: { mode: "free" }, figure: "sportlich", hair: "blond", eyes: "blau", height: 168 },
  { name: "Leonie", age: 31, gender: "frau", city: "München", region: "Bayern", lat: 48.137, lng: 11.575, offers: ["begleitung", "travel", "sugar"], status: "available_today", langs: ["Deutsch", "Englisch", "Französisch"], headline: "Business-Dinner, Oper, Wochenende am See", hue: 40, vip: true, hourly: 400, chat: { mode: "per_minute", tokens: 8 }, figure: "schlank", hair: "rotblond", eyes: "grün", height: 175 },
  { name: "Ana", age: 26, gender: "frau", city: "Köln", region: "NRW", lat: 50.937, lng: 6.96, offers: ["erotik"], status: "online", langs: ["Deutsch", "Rumänisch", "Englisch"], headline: "Warmherzig, direkt, ehrlich", hue: 350, hourly: 180, chat: { mode: "per_message", tokens: 2 }, figure: "kurvig", hair: "schwarz", eyes: "braun", height: 163 },
  { name: "Noah", age: 29, gender: "mann", city: "Berlin", region: "Berlin", lat: 52.5, lng: 13.42, offers: ["begleitung", "erotik"], status: "live", langs: ["Deutsch", "Englisch", "Spanisch"], headline: "Gentleman-Begleitung für Sie & Ihn", hue: 260, hourly: 250, chat: { mode: "free" }, figure: "athletisch", hair: "dunkelblond", eyes: "grau", height: 186 },
  { name: "Sofia", age: 23, gender: "frau", city: "Frankfurt", region: "Hessen", lat: 50.11, lng: 8.68, offers: ["sugar", "begleitung"], status: "live", langs: ["Deutsch", "Russisch", "Englisch"], headline: "Studentin, neugierig, stilvoll", hue: 310, top: true, hourly: 200, chat: { mode: "per_message", tokens: 2 }, figure: "zierlich", hair: "brünett", eyes: "grün", height: 160 },
  { name: "Isabelle", age: 34, gender: "frau", city: "Düsseldorf", region: "NRW", lat: 51.227, lng: 6.773, offers: ["travel", "begleitung"], status: "traveling", travel: "Mailand", langs: ["Deutsch", "Französisch", "Englisch"], headline: "Travelgirl mit Stil – Europa & darüber hinaus", hue: 25, vip: true, hourly: 450, chat: { mode: "per_minute", tokens: 10 }, figure: "schlank", hair: "blond", eyes: "blau", height: 178 },
  { name: "Kim", age: 28, gender: "divers", city: "Leipzig", region: "Sachsen", lat: 51.34, lng: 12.37, offers: ["erotik", "begleitung"], status: "online", langs: ["Deutsch", "Englisch"], headline: "Queer, kreativ, aufmerksam", hue: 200, hourly: 190, chat: { mode: "free" }, figure: "schlank", hair: "türkis", eyes: "braun", height: 170 },
  { name: "Giulia", age: 25, gender: "frau", city: "Stuttgart", region: "BW", lat: 48.775, lng: 9.18, offers: ["erotik", "travel"], status: "live", langs: ["Deutsch", "Italienisch"], headline: "Dolce Vita, auch im Schwabenland", hue: 0, hourly: 260, chat: { mode: "per_message", tokens: 3 }, figure: "kurvig", hair: "schwarz", eyes: "braun", height: 165 },
  { name: "Marlene", age: 38, gender: "frau", city: "München", region: "Bayern", lat: 48.15, lng: 11.56, offers: ["sugar", "begleitung"], status: "available_today", langs: ["Deutsch", "Englisch"], headline: "Sugarmommy sucht charmanten Begleiter", hue: 45, vip: true, hourly: 350, chat: { mode: "per_minute", tokens: 6 }, figure: "sportlich", hair: "blond", eyes: "grün", height: 171 },
  { name: "Lara", age: 22, gender: "frau", city: "Hamburg", region: "Hamburg", lat: 53.56, lng: 10.0, offers: [], status: "live", langs: ["Deutsch", "Polnisch"], headline: "Neu auf der Cam – sag hallo!", hue: 320, hourly: 0, chat: { mode: "free" }, figure: "zierlich", hair: "blond", eyes: "blau", height: 158 },
  { name: "Elias", age: 33, gender: "mann", city: "Köln", region: "NRW", lat: 50.94, lng: 6.95, offers: ["sugar", "begleitung"], status: "offline", langs: ["Deutsch", "Englisch"], headline: "Diskreter Begleiter für besondere Anlässe", hue: 220, hourly: 280, chat: { mode: "per_message", tokens: 2 }, figure: "athletisch", hair: "braun", eyes: "braun", height: 183 },
  { name: "Nadia", age: 30, gender: "frau", city: "Berlin", region: "Berlin", lat: 52.53, lng: 13.38, offers: ["erotik", "begleitung", "travel"], status: "available_today", langs: ["Deutsch", "Russisch", "Englisch"], headline: "Heute Abend frei – Berlin Mitte", hue: 340, top: true, hourly: 280, chat: { mode: "per_message", tokens: 3 }, figure: "schlank", hair: "schwarz", eyes: "grün", height: 174 },
  { name: "Chloé", age: 27, gender: "frau", city: "Frankfurt", region: "Hessen", lat: 50.12, lng: 8.66, offers: ["travel", "erotik"], status: "traveling", travel: "Paris", langs: ["Französisch", "Deutsch", "Englisch"], headline: "Bientôt à Paris – Termine ab Freitag", hue: 300, hourly: 320, chat: { mode: "free" }, figure: "schlank", hair: "brünett", eyes: "braun", height: 169 },
  { name: "Jasmin", age: 29, gender: "frau", city: "Düsseldorf", region: "NRW", lat: 51.22, lng: 6.78, offers: [], status: "live", langs: ["Deutsch", "Englisch"], headline: "Preisgekrönte Darstellerin – exklusiv im Videochat & Abo", hue: 275, hourly: 0, chat: { mode: "per_minute", tokens: 5 }, figure: "kurvig", hair: "brünett", eyes: "braun", height: 166 },
  { name: "Viktor", age: 36, gender: "mann", city: "Hamburg", region: "Hamburg", lat: 53.54, lng: 9.98, offers: ["sugar"], status: "online", langs: ["Deutsch", "Englisch", "Russisch"], headline: "Sugardaddy – Großzügig, respektvoll, ehrlich", hue: 230, hourly: 0, chat: { mode: "free" }, figure: "normal", hair: "grau meliert", eyes: "blau", height: 181 },
  { name: "Lea & Tom", age: 31, gender: "paar", city: "Köln", region: "NRW", lat: 50.94, lng: 6.96, offers: ["erotik", "begleitung"], status: "online", langs: ["Deutsch", "Englisch"], headline: "Verliebtes Paar für Paare und Singles", hue: 315, hourly: 380, chat: { mode: "free" }, figure: "sportlich", hair: "brünett", eyes: "grün", height: 172 },
];

const reviewPool = [
  "Pünktlich, herzlich und genau so wie im Profil beschrieben.",
  "Ein wunderbarer Abend. Sehr gebildet, tolle Gespräche.",
  "Diskret und professionell – gerne wieder.",
  "Die Private Show war persönlich und entspannt.",
  "Absolut verlässlich, Kommunikation über die Plattform top.",
];

function prices(seed: Seed): PriceItem[] {
  const out: PriceItem[] = [];
  const h = seed.hourly;
  if (seed.offers.includes("erotik")) {
    out.push({ offer: "erotik", unit: "stunde", eur: h });
    out.push({ offer: "erotik", unit: "nacht", eur: h * 5 });
  }
  if (seed.offers.includes("begleitung")) {
    out.push({ offer: "begleitung", unit: "abend", eur: Math.round(h * 2.5) });
    out.push({ offer: "begleitung", unit: "wochenende", eur: h * 10 });
  }
  if (seed.offers.includes("travel")) out.push({ offer: "travel", unit: "reise", eur: h * 6 });
  if (seed.offers.includes("sugar")) out.push({ offer: "sugar", unit: "monat", eur: Math.max(1500, h * 12) });
  return out;
}

function reviews(i: number): Review[] {
  if (i % 5 === 4) return [];
  return Array.from({ length: 2 + (i % 3) }, (_, k) => ({
    id: `r${i}-${k}`,
    author: ["Thomas", "M.", "Anonym", "Jan K.", "Sebastian"][(i + k) % 5],
    rating: 4 + ((i + k) % 2),
    text: reviewPool[(i + k) % reviewPool.length],
    date: new Date(Date.UTC(2026, 10, 1 + ((i * 3 + k * 5) % 27))).toISOString(),
    verifiedBooking: (i + k) % 3 !== 0,
  }));
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-");
}

/** Pornostar-Status braucht in Produktion einen Nachweis (Studio/Produktion, 2257-Records o. Ä.) */
const PORNOSTARS = ["Giulia", "Jasmin", "Noah"];
/** Kreator:innen = verkaufen Abo-Inhalte und Shop-Artikel */
const CREATORS = ["Valentina", "Mila", "Sofia", "Kim", "Giulia", "Lara", "Chloé", "Jasmin", "Noah", "Lea & Tom"];
/** reine Escort-/Begleit-Profile ohne Cam */
const NO_CAM = ["Leonie", "Isabelle", "Marlene", "Elias", "Viktor"];
function kindsOf(s: Seed): ProfileKind[] {
  const k: ProfileKind[] = [];
  if (s.offers.some((o) => o === "erotik" || o === "begleitung" || o === "travel")) k.push("escort");
  if (PORNOSTARS.includes(s.name)) k.push("pornostar");
  if (CREATORS.includes(s.name)) k.push("creator");
  if (!NO_CAM.includes(s.name)) k.push("videochat");
  return k;
}

const NEW_IDX = [7, 10, 12, 16];
/** Demo: diese Profile haben „Jetzt verfügbar“ eingeschaltet */
const AVAILABLE_NOW = ["Nadia", "Ana", "Kim", "Leonie", "Lea & Tom"];
/** Demo: gerade in einer Private Show (nur Live-Profile) */
const IN_PRIVATE = ["Jasmin", "Lara"];
const TRAITS: string[][] = [
  ["Tattoos", "Nichtraucher:in"], ["Piercings", "Nichtraucher:in"], ["Nichtraucher:in"], ["Tattoos", "Piercings", "Raucher:in"],
  ["Tattoos", "Nichtraucher:in"], ["Nichtraucher:in"], ["Nichtraucher:in"], ["Tattoos", "Piercings", "Nichtraucher:in"],
  ["Tattoos", "Raucher:in"], ["Nichtraucher:in"], ["Piercings", "Nichtraucher:in"], ["Nichtraucher:in"], ["Tattoos", "Nichtraucher:in"],
  ["Piercings", "Raucher:in"], ["Tattoos", "Nichtraucher:in"], ["Raucher:in"], ["Tattoos", "Nichtraucher:in"],
];
/** Arbeitszeiten: Mo–Sa abends, manche auch tagsüber oder am Sonntag */
function hoursOf(i: number) {
  const evening = i % 3 === 0 ? { from: "18:00", to: "02:00" } : i % 3 === 1 ? { from: "12:00", to: "22:00" } : { from: "20:00", to: "04:00" };
  const days = i % 4 === 0 ? [1, 2, 3, 4, 5, 6, 0] : i % 4 === 1 ? [1, 2, 3, 4, 5] : [3, 4, 5, 6];
  return days.map((day) => ({ day, ...evening }));
}
const ORIGINS = ["Italien", "Deutschland", "Deutschland", "Rumänien", "Spanien", "Ukraine", "Frankreich", "Deutschland", "Italien", "Österreich", "Polen", "Deutschland", "Ukraine", "Frankreich", "Deutschland", "Deutschland", "Deutschland"];

export const DEMO_PROFILES: Profile[] = seeds.map((s, i) => ({
  id: `p${i + 1}`,
  slug: `${slugify(s.name)}-${slugify(s.city)}`,
  displayName: s.name,
  age: s.age,
  gender: s.gender,
  city: s.city,
  region: s.region,
  lat: s.lat,
  lng: s.lng,
  languages: s.langs,
  headline: s.headline,
  about:
    `${s.headline}. Ich nehme mir Zeit für dich und lege Wert auf Respekt, Diskretion und klare Absprachen. ` +
    `Anfragen bitte immer über die Plattform – so sind wir beide geschützt.`,
  offers: s.offers,
  kinds: kindsOf(s),
  prices: prices(s),
  looks: { heightCm: s.height, figure: s.figure, hair: s.hair, eyes: s.eyes },
  likes: ["Gute Gespräche", "Dinner", "Rollenspiel", "Massagen", "Reisen"].slice(0, 3 + (i % 3)),
  noGos: ["Ohne Schutz", "Drogen", "Unangekündigte Fotos", "Respektlosigkeit"],
  status: s.status,
  travelDestination: s.travel,
  availableFrom: s.status === "available_today" ? todayAt(19 + (i % 3)) : undefined,
  viewers: s.status === "live" ? 40 + ((i * 37) % 400) : undefined,
  verified: true,
  vip: Boolean(s.vip),
  chatPricing: s.chat,
  privateShowPerMinute: 30 + (i % 4) * 10,
  subscriptionEur: 9.99 + (i % 3) * 5,
  hue: s.hue,
  galleryCount: 6,
  lockedCount: 3 + (i % 4),
  reviews: reviews(i),
  joinedAt: new Date(Date.now() - (NEW_IDX.includes(i) ? 3 + i % 5 : 40 + i * 9) * 864e5).toISOString(),
  hasVideo: i % 3 !== 1,
  independent: i % 3 !== 2,
  origin: ORIGINS[i] ?? "Deutschland",
  travelRange: s.offers.includes("travel") ? (i % 2 ? "weltweit" : "europa") : "lokal",
  hours: hoursOf(i),
  availableNowUntil: AVAILABLE_NOW.includes(s.name) ? hoursFromNow(3 + (i % 3)) : undefined,
  responseMinutes: [8, 15, 25, 40, 12, 60, 20, 30, 10, 45, 18, 90, 22, 35, 14, 50, 16][i] ?? 30,
  reliability: { bookings: 4 + ((i * 7) % 23), providerCancels: i % 5 === 3 ? 1 : 0 },
  photosVerifiedAt: new Date(Date.now() - ((i * 11) % 80 + 2) * 864e5).toISOString(),
  traits: TRAITS[i] ?? [],
  geoBlock: i === 4 ? { cities: ["München"], countries: [] } : i === 9 ? { cities: [], countries: ["Österreich"] } : undefined,
  inPrivateShow: IN_PRIVATE.includes(s.name),
  promo: s.name === "Mila" ? { id: "promo-mila", audience: "neu", percent: 30, until: hoursFromNow(24 * 5) } : s.name === "Giulia" ? { id: "promo-giulia", audience: "rueckkehr", percent: 50, until: hoursFromNow(24 * 2) } : undefined,
  isDemo: true,
}));

function hoursFromNow(h: number) {
  return new Date(Date.now() + h * 36e5).toISOString();
}

function todayAt(hour: number) {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export function getProfile(idOrSlug: string) {
  return DEMO_PROFILES.find((p) => p.id === idOrSlug || p.slug === idOrSlug);
}

/**
 * Demo: Anbieter:innen, die auf das Like des Demo-Kunden mit "Interesse" reagiert haben.
 * In Produktion: Tabelle `likes` mit gegenseitigen Einträgen (liker → liked) – ein Match
 * entsteht nur, wenn die Anbieterin selbst aktiv zurück-liked.
 */
export const DEMO_MUTUAL_INTEREST = new Set(["p1", "p3", "p6", "p13"]);

/** Sugar-Rollen: wer gibt (Sugardaddy/-mommy) – alle anderen Sugar-Profile suchen (Sugarbaby). */
export const SUGAR_GIVERS = new Set(["p10", "p16"]);
