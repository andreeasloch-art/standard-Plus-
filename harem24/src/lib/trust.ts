/**
 * Vertrauen & Verfügbarkeit: „Jetzt verfügbar“, Arbeitszeiten, Antwortzeit, Zuverlässigkeit,
 * Foto-Echtheit und Geo-Blocking. Alle Werte stammen aus echten Daten des Profils
 * (in Produktion aus Chats, Buchungen und Moderations-Prüfungen berechnet – nie geschätzt).
 */
import type { Profile } from "./types";

export const WEEKDAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"] as const;
export const PHOTO_CHECK_DAYS = 90;

const mins = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
};

export function isAvailableNow(p: Pick<Profile, "availableNowUntil">, now = Date.now()) {
  return !!p.availableNowUntil && new Date(p.availableNowUntil).getTime() > now;
}

/** Liegt der Zeitpunkt in den Arbeitszeiten? (berücksichtigt Zeiten über Mitternacht) */
export function withinHours(p: Pick<Profile, "hours">, at = new Date()) {
  const t = at.getHours() * 60 + at.getMinutes();
  const today = at.getDay();
  const yesterday = (today + 6) % 7;
  return p.hours.some((h) => {
    const from = mins(h.from);
    const to = mins(h.to);
    if (to > from) return h.day === today && t >= from && t < to;
    return (h.day === today && t >= from) || (h.day === yesterday && t < to);
  });
}

/** „Mo–Fr 18:00–02:00 · Sa 20:00–04:00“ – gleiche Zeiten werden zusammengefasst */
export function hoursSummary(p: Pick<Profile, "hours">) {
  if (!p.hours.length) return "nach Vereinbarung";
  const order = [1, 2, 3, 4, 5, 6, 0];
  const byTime = new Map<string, number[]>();
  for (const h of [...p.hours].sort((a, b) => order.indexOf(a.day) - order.indexOf(b.day))) {
    const k = `${h.from}–${h.to}`;
    byTime.set(k, [...(byTime.get(k) ?? []), h.day]);
  }
  return [...byTime.entries()]
    .map(([time, days]) => {
      const idx = days.map((d) => order.indexOf(d));
      const consecutive = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
      const label = days.length === 7 ? "täglich" : consecutive && days.length > 2 ? `${WEEKDAYS[days[0]]}–${WEEKDAYS[days[days.length - 1]]}` : days.map((d) => WEEKDAYS[d]).join(", ");
      return `${label} ${time}`;
    })
    .join(" · ");
}

export function responseLabel(minutes: number) {
  if (minutes <= 10) return "antwortet meist in wenigen Minuten";
  if (minutes < 60) return `antwortet meist in ~${Math.round(minutes / 5) * 5} Min.`;
  if (minutes < 180) return `antwortet meist in ~${Math.round(minutes / 60)} Std.`;
  return "antwortet meist am selben Tag";
}

export function reliabilityLabel(r: Profile["reliability"]) {
  if (r.bookings === 0) return "noch keine Treffen";
  if (r.providerCancels === 0) return `${r.bookings} Treffen · keine Absage`;
  return `${r.bookings} Treffen · ${r.providerCancels} Absage${r.providerCancels > 1 ? "n" : ""}`;
}

/** Foto-Echtheit: Live-Selfie-Abgleich durch die Moderation, alle 90 Tage zu erneuern */
export function photoCheck(p: Pick<Profile, "photosVerifiedAt">, now = Date.now()) {
  const at = new Date(p.photosVerifiedAt);
  const days = Math.floor((now - at.getTime()) / 864e5);
  return { at, days, fresh: days <= PHOTO_CHECK_DAYS, label: at.toLocaleDateString("de-DE", { day: "numeric", month: "short" }) };
}

/** Geo-Blocking: Profil für Besucher:innen aus gesperrten Städten/Ländern ausblenden */
export function geoBlocked(p: Pick<Profile, "geoBlock">, viewer?: { city?: string; country?: string }) {
  if (!p.geoBlock || !viewer) return false;
  return (!!viewer.city && p.geoBlock.cities.includes(viewer.city)) || (!!viewer.country && p.geoBlock.countries.includes(viewer.country));
}

export const TRAIT_OPTIONS = ["Tattoos", "Piercings", "Nichtraucher:in", "Raucher:in"] as const;

/** Aktive Abo-Aktion für diese Person: „neu“ = nie abonniert, „rueckkehr“ = Abo abgelaufen */
export function activePromo(p: Pick<Profile, "promo">, history: { profileId: string; until: string }[] | undefined, profileId: string, now = Date.now()) {
  const promo = p.promo;
  if (!promo || new Date(promo.until).getTime() <= now) return undefined;
  if (promo.maxUses && (promo.used ?? 0) >= promo.maxUses) return undefined;
  const past = history?.find((h) => h.profileId === profileId);
  if (promo.audience === "neu" && past) return undefined;
  if (promo.audience === "rueckkehr" && (!past || new Date(past.until).getTime() > now)) return undefined;
  return promo;
}
