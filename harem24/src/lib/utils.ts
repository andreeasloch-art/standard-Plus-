import clsx, { type ClassValue } from "clsx";
import type { Profile } from "./types";
import type { Filters } from "./store";
import { EUR_PER_TOKEN } from "./config";
import { cityTopFor, isSponsored } from "./boost";

export const cn = (...c: ClassValue[]) => clsx(c);

export const eur = (n: number) =>
  n.toLocaleString("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: n % 1 ? 2 : 0 });

export const tokensToEur = (t: number) => eur(t * EUR_PER_TOKEN);

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  Berlin: { lat: 52.52, lng: 13.405 },
  Hamburg: { lat: 53.55, lng: 9.99 },
  München: { lat: 48.137, lng: 11.575 },
  Köln: { lat: 50.937, lng: 6.96 },
  Frankfurt: { lat: 50.11, lng: 8.68 },
  Düsseldorf: { lat: 51.227, lng: 6.773 },
  Stuttgart: { lat: 48.775, lng: 9.18 },
  Leipzig: { lat: 51.34, lng: 12.37 },
};

export function minPrice(p: Profile) {
  const vals = p.prices.map((x) => x.eur).filter((x) => x > 0);
  return vals.length ? Math.min(...vals) : 0;
}

export function applyFilters(list: Profile[], f: Filters, blocked: string[] = []) {
  return list.filter((p) => {
    if (blocked.includes(p.id)) return false;
    if (f.city) {
      const c = CITY_COORDS[f.city];
      if (c && distanceKm(c, p) > f.radiusKm) return false;
    }
    if (f.offer && !p.offers.includes(f.offer)) return false;
    if (f.maxPrice < 1000 && minPrice(p) > f.maxPrice) return false;
    if (p.age < f.minAge || p.age > f.maxAge) return false;
    if (f.language && !p.languages.includes(f.language)) return false;
    if (f.todayOnly && !["available_today", "live", "online"].includes(p.status)) return false;
    if (f.verifiedOnly && !p.verified) return false;
    return true;
  });
}

/** Sortierung: Stadt-Top (bei gewählter Stadt) → gesponserte Profile (Boost) → live → VIP. */
export function rank(list: Profile[], city?: string) {
  const w: Record<Profile["status"], number> = { live: 4, available_today: 3, online: 2, traveling: 1, offline: 0 };
  const top = city ? cityTopFor(city) : undefined;
  return [...list].sort(
    (a, b) =>
      Number(b.id === top) - Number(a.id === top) ||
      Number(isSponsored(b.id)) - Number(isSponsored(a.id)) ||
      w[b.status] - w[a.status] ||
      Number(b.vip) - Number(a.vip),
  );
}

export function timeUntil(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "jetzt";
  const h = Math.floor(ms / 3.6e6);
  const m = Math.floor((ms % 3.6e6) / 6e4);
  return h ? `${h} Std ${m} Min` : `${m} Min`;
}

/** Nur interne Pfade als Weiterleitungsziel zulassen (kein Open Redirect über ?next=//evil.com) */
export function safeNext(next: string | null | undefined) {
  return next && /^\/(?![\/\\])/.test(next) && !/[\r\n]/.test(next) ? next : "/";
}

/** „München“ → „muenchen“ (URL-Pfade für Stadtseiten) */
export function citySlug(s: string) {
  return s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

/** Indexierung durch Suchmaschinen nur, wenn ausdrücklich freigegeben (nie im Demo) */
export const ALLOW_INDEXING = process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://harem24.com";
