import Link from "next/link";
import { citySlug } from "@/lib/utils";

const TOP_CITIES = ["Berlin", "Hamburg", "München", "Köln", "Frankfurt", "Düsseldorf", "Wien", "Zürich"];

const LINKS = [
  ["impressum", "Impressum"],
  ["datenschutz", "Datenschutz"],
  ["agb", "AGB"],
  ["jugendschutz", "Jugendschutz"],
  ["sicherheit", "Sicherheit & Hilfe"],
  ["cookies", "Cookies & Speicher"],
] as const;

/** Pflichtangaben: Impressum (§ 5 DDG) und Datenschutz müssen von jeder Seite aus erreichbar sein */
export function Footer({ compact = false }: { compact?: boolean }) {
  return (
    <footer className={compact ? "mt-6 text-center text-xs text-muted" : "mx-auto max-w-[1440px] border-t border-line px-4 pb-28 pt-6 text-xs text-muted sm:px-6 lg:pb-8"}>
      <nav aria-label="Rechtliches" className={compact ? "flex flex-wrap justify-center gap-x-3 gap-y-1" : "flex flex-wrap gap-x-4 gap-y-2"}>
        {LINKS.map(([slug, label]) => (
          <Link key={slug} href={`/rechtliches/${slug}`} className="hover:text-magenta">{label}</Link>
        ))}
      </nav>
      {!compact && (
        <nav aria-label="Städte" className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
          {TOP_CITIES.map((c) => <Link key={c} href={`/stadt/${citySlug(c)}`} className="hover:text-magenta">{c}</Link>)}
        </nav>
      )}
      {!compact && <p className="mt-3">© {new Date().getFullYear()} Harem24 · Nur für Erwachsene ab 18 Jahren · Alle Anbieter:innen sind verifiziert.</p>}
    </footer>
  );
}
