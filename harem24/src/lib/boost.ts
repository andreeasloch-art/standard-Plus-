/**
 * Bewerben & Reichweite.
 * Produktion: Tabelle `boosts` (provider_id, kind, city, audience, starts_at, ends_at, tokens) und
 * Ereignis-Tabelle `boost_events` (impression/click/chat/revenue) für die Statistik.
 */
export type BoostKind = "story_highlight" | "profile_boost" | "city_top";
export type BoostAudience = "alle" | "interessen" | "neu" | "premium";

export const BOOST_DURATIONS = [
  { hours: 24, label: "24 Std." },
  { hours: 72, label: "3 Tage" },
  { hours: 168, label: "7 Tage" },
] as const;

export const BOOST_PACKAGES: Record<BoostKind, { title: string; desc: string; tokens: Record<number, number> }> = {
  story_highlight: {
    title: "Story-Highlight",
    desc: "Platz vorne in der Story-Leiste mit Gold-Ring & „Empfohlen“",
    tokens: { 24: 150, 72: 380, 168: 750 },
  },
  profile_boost: {
    title: "Profil-Boost",
    desc: "Höher im Raster und häufiger im Swipe-Modus",
    tokens: { 24: 100, 72: 260, 168: 520 },
  },
  city_top: {
    title: "Stadt-Top",
    desc: "Platz 1 in deiner Stadt",
    tokens: { 24: 220, 72: 560, 168: 1100 },
  },
};

export const AUDIENCE_LABELS: Record<BoostAudience, string> = {
  alle: "Alle Mitglieder",
  interessen: "Passende Interessen",
  neu: "Neue Mitglieder",
  premium: "Premium-Mitglieder",
};

export interface Boost {
  id: string;
  profileId?: string; // Demo-Profile; eigene Boosts ohne profileId
  kind: BoostKind;
  hours: number;
  city?: string;
  audience: BoostAudience;
  startsAt: string;
  endsAt: string;
  tokens: number;
  createdAt: string;
  /** Statistik – nur echte, gemessene Ereignisse (Demo: es gibt keine Besucher, daher 0) */
  stats: { views: number; clicks: number; chats: number; revenueTokens: number };
}

const now = Date.now();
const iso = (ms: number) => new Date(ms).toISOString();

/** Laufende Demo-Buchungen der Demo-Profile (als „Gesponsert“/„Empfohlen“ gekennzeichnet) */
export const DEMO_BOOSTS: Boost[] = [
  { id: "db1", profileId: "p1", kind: "story_highlight", hours: 72, audience: "alle", startsAt: iso(now - 3.6e6), endsAt: iso(now + 70 * 3.6e6), tokens: 380, createdAt: iso(now - 3.6e6), stats: { views: 0, clicks: 0, chats: 0, revenueTokens: 0 } },
  { id: "db2", profileId: "p10", kind: "story_highlight", hours: 24, audience: "premium", startsAt: iso(now - 3.6e6), endsAt: iso(now + 20 * 3.6e6), tokens: 150, createdAt: iso(now - 3.6e6), stats: { views: 0, clicks: 0, chats: 0, revenueTokens: 0 } },
  { id: "db3", profileId: "p6", kind: "profile_boost", hours: 168, audience: "alle", startsAt: iso(now - 864e5), endsAt: iso(now + 6 * 864e5), tokens: 520, createdAt: iso(now - 864e5), stats: { views: 0, clicks: 0, chats: 0, revenueTokens: 0 } },
  { id: "db4", profileId: "p13", kind: "city_top", hours: 72, city: "Berlin", audience: "alle", startsAt: iso(now - 864e5), endsAt: iso(now + 2 * 864e5), tokens: 560, createdAt: iso(now - 864e5), stats: { views: 0, clicks: 0, chats: 0, revenueTokens: 0 } },
];

export const isActiveBoost = (b: Pick<Boost, "startsAt" | "endsAt">, t = Date.now()) =>
  new Date(b.startsAt).getTime() <= t && new Date(b.endsAt).getTime() > t;

export function activeBoostsFor(profileId: string, kind?: BoostKind) {
  return DEMO_BOOSTS.filter((b) => b.profileId === profileId && (!kind || b.kind === kind) && isActiveBoost(b));
}

/** Gesponsert = laufender Profil-Boost oder Stadt-Top */
export const isSponsored = (profileId: string) =>
  activeBoostsFor(profileId).some((b) => b.kind === "profile_boost" || b.kind === "city_top");

export const cityTopFor = (city: string) =>
  DEMO_BOOSTS.find((b) => b.kind === "city_top" && b.city === city && isActiveBoost(b))?.profileId;
