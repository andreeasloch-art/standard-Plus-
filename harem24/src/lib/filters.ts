/**
 * Such- & Filtermodell der Startseite (Schnellfilter + Seitenleiste + Land/Stadt).
 * Trefferzahlen je Option werden „facettiert“ berechnet: mit allen aktiven Filtern
 * außer der eigenen Gruppe – so sieht man, wie viele Profile eine Auswahl ergibt.
 */
import type { Profile, ProfileKind } from "./types";
import { productsOf } from "./shop";
import { minPrice } from "./utils";
import { activeTourOf, duoPartnerOf } from "./extras";
import { dayState } from "./bookings";
import { normalize } from "./search";
import { isAvailableNow } from "./trust";

export type QuickKey = "now" | "verified" | "new" | "video" | "reviews" | "independent" | "tour" | "today" | "recent";
export const QUICK_KEYS: QuickKey[] = ["now", "verified", "new", "video", "reviews", "independent", "tour", "today", "recent"];

export type ServiceKey = "erotik" | "begleitung" | "travel" | "sugar" | "live" | "shop";
export const SERVICE_KEYS: ServiceKey[] = ["erotik", "begleitung", "travel", "sugar", "live", "shop"];

export type GroupKey = "hair" | "figure" | "service" | "language" | "origin" | "travel" | "traits";

/** Rubrik der Suche („Was suchst du?“) */
export type CategoryKey = "" | "erotik" | "begleitung" | "travel" | "sugar" | "live" | "shop" | "agenturen";
export const CATEGORY_KEYS: Exclude<CategoryKey, "">[] = ["erotik", "begleitung", "travel", "sugar", "live", "shop", "agenturen"];
/** „Wann?“: "" = jederzeit, today, tomorrow, weekend oder ein Datum (YYYY-MM-DD) */
export type WhenKey = string;

export interface HomeFilters {
  country: string; // "" = alle
  city: string; // "" = alle Städte im Land
  /** Profiltyp: Escort, Pornostar, Kreator:in, Videochat */
  kind: "" | ProfileKind;
  category: CategoryKey;
  gender: "" | "frau" | "mann" | "divers" | "paar";
  when: WhenKey;
  q: string; // Name oder Stichwort
  quick: QuickKey[];
  age: [number, number];
  price: [number, number];
  height: [number, number];
  hair: string[];
  figure: string[];
  service: ServiceKey[];
  language: string[];
  origin: string[];
  travel: Profile["travelRange"][];
  traits: string[];
}

export const BOUNDS = { age: [18, 60] as [number, number], price: [0, 1000] as [number, number], height: [150, 200] as [number, number] };

export const DEFAULT_HOME_FILTERS: HomeFilters = {
  country: "",
  city: "",
  kind: "",
  category: "",
  gender: "",
  when: "",
  q: "",
  quick: [],
  age: BOUNDS.age,
  price: BOUNDS.price,
  height: BOUNDS.height,
  hair: [],
  figure: [],
  service: [],
  language: [],
  origin: [],
  travel: [],
  traits: [],
};

/* ───────────── Standorte ───────────── */
export interface CountryDef {
  code: string;
  name: string;
  region: "europa" | "welt";
  cities: string[];
}

export const COUNTRIES: CountryDef[] = [
  { code: "DE", name: "Deutschland", region: "europa", cities: ["Berlin", "Hamburg", "München", "Köln", "Frankfurt", "Düsseldorf", "Stuttgart", "Leipzig"] },
  { code: "AT", name: "Österreich", region: "europa", cities: ["Wien", "Salzburg", "Graz"] },
  { code: "CH", name: "Schweiz", region: "europa", cities: ["Zürich", "Genf", "Basel"] },
  { code: "IT", name: "Italien", region: "europa", cities: ["Mailand", "Rom"] },
  { code: "FR", name: "Frankreich", region: "europa", cities: ["Paris", "Nizza"] },
  { code: "NL", name: "Niederlande", region: "europa", cities: ["Amsterdam"] },
  { code: "ES", name: "Spanien", region: "europa", cities: ["Barcelona", "Madrid", "Ibiza"] },
  { code: "AE", name: "Vereinigte Arabische Emirate", region: "welt", cities: ["Dubai"] },
  { code: "US", name: "USA", region: "welt", cities: ["New York", "Miami"] },
  { code: "TH", name: "Thailand", region: "welt", cities: ["Bangkok"] },
];

const COUNTRY_OF_CITY = new Map(COUNTRIES.flatMap((c) => c.cities.map((city) => [city, c.name] as const)));

/** Wo ist das Profil gerade? Heimatstadt – oder bei „Auf Reisen“ das Reiseziel. */
export function locationsOf(p: Profile): { city: string; country: string }[] {
  const out = [{ city: p.city, country: COUNTRY_OF_CITY.get(p.city) ?? "Deutschland" }];
  const tour = activeTourOf(p.id);
  const dest = tour?.city ?? (p.status === "traveling" ? p.travelDestination : undefined);
  if (dest && dest !== p.city) out.push({ city: dest, country: COUNTRY_OF_CITY.get(dest) ?? "" });
  return out;
}

export const isOnTour = (p: Profile) => p.status === "traveling" || !!activeTourOf(p.id);

export function countByCity(profiles: Profile[]) {
  const m = new Map<string, number>();
  profiles.forEach((p) => locationsOf(p).forEach((l) => m.set(l.city, (m.get(l.city) ?? 0) + 1)));
  return m;
}

/* ───────────── Matching ───────────── */
const isNew = (p: Profile) => Date.now() - new Date(p.joinedAt).getTime() < 14 * 864e5;
export const profileTags = (p: Profile) => ({
  verified: p.verified,
  new: isNew(p),
  video: p.hasVideo,
  tour: isOnTour(p),
  duo: !!duoPartnerOf(p.id),
});

export interface MatchCtx {
  recent: string[];
}

function quickMatch(p: Profile, k: QuickKey, ctx?: MatchCtx) {
  switch (k) {
    case "now":
      return isAvailableNow(p);
    case "verified":
      return p.verified;
    case "new":
      return isNew(p);
    case "video":
      return p.hasVideo;
    case "reviews":
      return p.reviews.length > 0;
    case "independent":
      return p.independent;
    case "tour":
      return isOnTour(p);
    case "recent":
      return !!ctx?.recent.includes(p.id);
    case "today":
      return p.status === "available_today" || p.status === "online" || p.status === "live";
  }
}

function serviceMatch(p: Profile, s: ServiceKey) {
  if (s === "live") return p.status === "live";
  if (s === "shop") return productsOf(p.id).length > 0;
  return p.offers.includes(s);
}

/** Wert(e) eines Profils je Gruppe – für Optionen & Zählung */
export function groupValues(p: Profile, g: GroupKey): string[] {
  switch (g) {
    case "hair":
      return [p.looks.hair];
    case "figure":
      return [p.looks.figure];
    case "service":
      return SERVICE_KEYS.filter((s) => serviceMatch(p, s));
    case "language":
      return p.languages;
    case "origin":
      return [p.origin];
    case "travel":
      return [p.travelRange];
    case "traits":
      return p.traits;
  }
}

const inRange = (v: number, [a, b]: [number, number], bounds: [number, number]) => (a <= bounds[0] || v >= a) && (b >= bounds[1] || v <= b);

export function matches(p: Profile, f: HomeFilters, except?: GroupKey, ctx?: MatchCtx) {
  if (f.country || f.city) {
    const locs = locationsOf(p);
    if (f.city ? !locs.some((l) => l.city === f.city) : !locs.some((l) => l.country === f.country)) return false;
  }
  if (!f.quick.every((k) => quickMatch(p, k, ctx))) return false;
  if (!searchMatch(p, f)) return false;
  if (!inRange(p.age, f.age, BOUNDS.age)) return false;
  const price = minPrice(p);
  if (price > 0 && !inRange(price, f.price, BOUNDS.price)) return false;
  if (!inRange(p.looks.heightCm, f.height, BOUNDS.height)) return false;
  const groups: GroupKey[] = ["hair", "figure", "service", "language", "origin", "travel", "traits"];
  for (const g of groups) {
    if (g === except) continue;
    const sel = f[g] as string[];
    if (!sel.length) continue;
    const vals = groupValues(p, g);
    // Service: alle gewählten müssen passen; sonst reicht eine Übereinstimmung
    if (g === "service" ? !sel.every((s) => vals.includes(s)) : !sel.some((s) => vals.includes(s))) return false;
  }
  return true;
}

/** Rubrik, Geschlecht, Zeitpunkt und Stichwort aus der Suche */
export function searchMatch(p: Profile, f: Pick<HomeFilters, "kind" | "category" | "gender" | "when" | "q">) {
  if (f.kind && !p.kinds.includes(f.kind)) return false;
  if (f.category && f.category !== "agenturen") {
    if (f.category === "live" ? p.status !== "live" : f.category === "shop" ? productsOf(p.id).length === 0 : !p.offers.includes(f.category)) return false;
  }
  if (f.category === "agenturen" && p.independent) return false;
  if (f.gender && p.gender !== f.gender) return false;
  if (f.when && !availableOn(p, f.when)) return false;
  if (f.q.trim()) {
    const q = normalize(f.q);
    const hay = [p.displayName, p.headline, p.city, p.origin, ...p.languages].map(normalize);
    if (!hay.some((h) => h.includes(q))) return false;
  }
  return true;
}

/** Verfügbarkeit an einem Tag (Kalender der Anbieter:in) */
export function availableOn(p: Profile, when: WhenKey) {
  const offsets = whenOffsets(when);
  return offsets.some((o) => {
    if (o === 0 && ["available_today", "online", "live"].includes(p.status)) return true;
    return dayState(p, o) === "frei";
  });
}

export function whenOffsets(when: WhenKey): number[] {
  if (!when) return [];
  if (when === "today") return [0];
  if (when === "tomorrow") return [1];
  if (when === "weekend") {
    const d = new Date().getDay(); // 0 = So
    const toSat = (6 - d + 7) % 7;
    return d === 0 ? [0] : [toSat, toSat + 1];
  }
  const t = new Date(when + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const o = Math.round((t.getTime() - today.getTime()) / 864e5);
  return o >= 0 ? [o] : [];
}

/** Anzahl aktiver Suchangaben (Wo/Was/Wann/Wen) */
export function activeSearchCount(f: HomeFilters) {
  return [f.country || f.city, f.kind || f.category, f.when, f.gender || f.q].filter(Boolean).length;
}

/** Optionen einer Gruppe mit Trefferzahl (facettiert) */
export function facet(all: Profile[], f: HomeFilters, g: GroupKey, ctx?: MatchCtx) {
  const base = all.filter((p) => matches(p, f, g, ctx));
  const options = new Map<string, number>();
  all.forEach((p) => groupValues(p, g).forEach((v) => options.has(v) || options.set(v, 0)));
  base.forEach((p) => groupValues(p, g).forEach((v) => options.set(v, (options.get(v) ?? 0) + 1)));
  return [...options.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function activeFilterCount(f: HomeFilters) {
  return (
    f.quick.length +
    (f.age !== BOUNDS.age && (f.age[0] > BOUNDS.age[0] || f.age[1] < BOUNDS.age[1]) ? 1 : 0) +
    (f.price[0] > BOUNDS.price[0] || f.price[1] < BOUNDS.price[1] ? 1 : 0) +
    (f.height[0] > BOUNDS.height[0] || f.height[1] < BOUNDS.height[1] ? 1 : 0) +
    f.hair.length + f.figure.length + f.service.length + f.language.length + f.origin.length + f.travel.length + f.traits.length
  );
}
