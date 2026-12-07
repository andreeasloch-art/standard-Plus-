/**
 * Autovervollständigung für die Suche: Städte, Länder (inkl. englischer Namen und
 * Schreibweisen ohne Umlaute) sowie Profilnamen.
 */
import { DEMO_PROFILES } from "./demo-data";

/** Vergleichsform: klein, ohne Akzente/Umlaute, ß→ss, ae/oe/ue→a/o/u */
export function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ae/g, "a")
    .replace(/oe/g, "o")
    .replace(/ue/g, "u")
    .trim();
}

/** Alternative Namen (Englisch u. a.) → offizieller Name */
export const ALIASES: Record<string, string[]> = {
  München: ["Munich", "Monaco di Baviera"],
  Köln: ["Cologne", "Koeln"],
  Wien: ["Vienna"],
  Zürich: ["Zurich"],
  Genf: ["Geneva", "Genève"],
  Basel: ["Bâle"],
  Mailand: ["Milan", "Milano"],
  Rom: ["Rome", "Roma"],
  Nizza: ["Nice"],
  Frankfurt: ["Frankfurt am Main"],
  Düsseldorf: ["Duesseldorf"],
  Deutschland: ["Germany", "DE"],
  Österreich: ["Austria", "AT"],
  Schweiz: ["Switzerland", "Suisse", "CH"],
  Italien: ["Italy", "Italia"],
  Frankreich: ["France"],
  Niederlande: ["Netherlands", "Holland"],
  Spanien: ["Spain", "España"],
  "Vereinigte Arabische Emirate": ["UAE", "VAE", "Emirate"],
  Thailand: ["Thai"],
};

export interface PlaceSuggestion {
  kind: "city" | "country";
  name: string;
  country: string;
  count: number;
  /** Welcher Name hat gepasst (z. B. „Munich“) */
  matched: string;
}

export function suggestPlaces(
  query: string,
  countries: { name: string; cities: string[] }[],
  counts: Map<string, number>,
  limit = 8,
): PlaceSuggestion[] {
  const q = normalize(query);
  const out: (PlaceSuggestion & { score: number })[] = [];
  const score = (name: string) => {
    const n = normalize(name);
    if (!q) return 1;
    if (n.startsWith(q)) return 3;
    if (n.split(/[\s-]/).some((w) => w.startsWith(q))) return 2;
    if (n.includes(q)) return 1;
    return 0;
  };
  for (const c of countries) {
    const total = c.cities.reduce((a, x) => a + (counts.get(x) ?? 0), 0);
    const names = [c.name, ...(ALIASES[c.name] ?? [])];
    const best = names.map((n) => [n, score(n)] as const).sort((a, b) => b[1] - a[1])[0];
    if (best[1] > 0) out.push({ kind: "country", name: c.name, country: c.name, count: total, matched: best[0], score: best[1] + 0.5 });
    for (const city of c.cities) {
      const cn = [city, ...(ALIASES[city] ?? [])];
      const b = cn.map((n) => [n, score(n)] as const).sort((a, b2) => b2[1] - a[1])[0];
      if (b[1] > 0) out.push({ kind: "city", name: city, country: c.name, count: counts.get(city) ?? 0, matched: b[0], score: b[1] });
    }
  }
  return out
    .sort((a, b) => b.score - a.score || b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map(({ score: _s, ...rest }) => {
      void _s;
      return rest;
    });
}

/** Namen & Stichworte für „Wen?“ */
export function suggestNames(query: string, limit = 6) {
  const q = normalize(query);
  if (!q) return [];
  return DEMO_PROFILES.filter((p) => normalize(p.displayName).startsWith(q) || normalize(p.headline).includes(q))
    .slice(0, limit)
    .map((p) => ({ id: p.id, name: p.displayName, city: p.city, headline: p.headline }));
}
