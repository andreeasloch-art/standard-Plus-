/**
 * Stories (24 h sichtbar). Demo: generierte Visuals statt Fotos/Videos.
 * Produktion: Tabelle `stories` (provider_id, media_path, kind, duration_s, created_at, expires_at),
 * nur moderierte Medien, Auslieferung per signierter URL mit Wasserzeichen.
 */
import { DEMO_PROFILES } from "./demo-data";
import { activeBoostsFor } from "./boost";

export interface StoryItem {
  id: string;
  profileId: string;
  kind: "image" | "video";
  durationS: number; // 5–15 Sekunden
  variant: number;
  caption?: string;
  createdAt: string;
}

const CAPTIONS = ["Heute Abend in der Stadt ✨", "Neues Shooting 📸", "Bin gleich live 💋", "Kaffee-Date gefällig? ☕", undefined, "Schon Pläne fürs Wochenende?"];

export const DEMO_STORIES: StoryItem[] = DEMO_PROFILES.filter((_, i) => i % 4 !== 3).flatMap((p, i) =>
  Array.from({ length: 2 + (i % 3) }, (_, k) => {
    const video = (i + k) % 3 === 1;
    return {
      id: `${p.id}-s${k}`,
      profileId: p.id,
      kind: video ? ("video" as const) : ("image" as const),
      durationS: video ? 8 + ((i + k) % 3) * 3 : 5,
      variant: 40 + i * 3 + k,
      caption: CAPTIONS[(i + k) % CAPTIONS.length],
      createdAt: new Date(Date.now() - (k + 1) * (i + 1) * 9e5).toISOString(),
    };
  }),
);

/** Von Harem24 redaktionell ausgewählte Profile (z. B. Top-Bewertung, neu & verifiziert) */
export const CURATED = new Set(["p3", "p5", "p8", "p9", "p14"]);

export const storiesOf = (profileId: string) => DEMO_STORIES.filter((s) => s.profileId === profileId);

export type StoryRingKind = "highlight" | "curated" | "favorite";

/** Reihenfolge: 1. bezahlte Story-Highlights, 2. Harem24-Auswahl, 3. Favoriten der Nutzer:in */
export function storyOrder(favorites: string[], blocked: string[]) {
  const withStories = new Set(DEMO_STORIES.map((s) => s.profileId));
  const ok = (id: string) => withStories.has(id) && !blocked.includes(id);
  const out: { profileId: string; ring: StoryRingKind }[] = [];
  const seen = new Set<string>();
  const push = (id: string, ring: StoryRingKind) => {
    if (!ok(id) || seen.has(id)) return;
    seen.add(id);
    out.push({ profileId: id, ring });
  };
  DEMO_PROFILES.filter((p) => activeBoostsFor(p.id, "story_highlight").length).forEach((p) => push(p.id, "highlight"));
  DEMO_PROFILES.filter((p) => CURATED.has(p.id)).forEach((p) => push(p.id, "curated"));
  favorites.forEach((id) => push(id, "favorite"));
  return out;
}
