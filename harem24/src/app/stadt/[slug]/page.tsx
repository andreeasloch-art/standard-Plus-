import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, MapPin, ShieldCheck } from "lucide-react";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { COUNTRIES, countByCity } from "@/lib/filters";
import { ALLOW_INDEXING, citySlug } from "@/lib/utils";
import { CityProfiles } from "./CityProfiles";

/**
 * Stadtseiten (SEO): neutraler Einleitungstext, echte Zahlen, interne Links.
 * Keine Bilder oder Profile ohne Altersprüfung (JMStV) – die erscheinen erst nach dem AVS.
 */
const CITIES = COUNTRIES.flatMap((c) => c.cities.map((city) => ({ city, country: c.name, slug: citySlug(city) })));
const find = (slug: string) => CITIES.find((c) => c.slug === slug);

export function generateStaticParams() {
  return CITIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = find((await params).slug);
  if (!c) return {};
  return {
    title: `Escort, Begleitung & Live-Cams in ${c.city} – verifiziert`,
    description: `Verifizierte Escorts, Begleitung, Pornostars, Kreator:innen und Videochat in ${c.city}: echte Fotos mit Prüfdatum, Antwortzeiten, Bewertungen nur nach bezahlter Buchung. Nur ab 18.`,
    alternates: { canonical: `/stadt/${c.slug}` },
    robots: { index: ALLOW_INDEXING, follow: ALLOW_INDEXING },
  };
}

export default async function CityPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = find((await params).slug);
  if (!c) notFound();
  const counts = countByCity(DEMO_PROFILES);
  const n = counts.get(c.city) ?? 0;
  const nearby = CITIES.filter((x) => x.country === c.country && x.city !== c.city);
  return (
    <div className="mx-auto max-w-5xl space-y-6 pt-6">
      <header className="space-y-3">
        <p className="flex items-center gap-1.5 text-sm text-muted"><MapPin className="h-4 w-4 text-magenta" /> {c.country}</p>
        <h1 className="font-serif text-4xl sm:text-5xl">Escort, Begleitung & Live-Cams in {c.city}</h1>
        <p className="max-w-3xl leading-relaxed text-ink/80">
          {n > 0 ? `${n} verifizierte Profile in ${c.city}` : `Bald verifizierte Profile in ${c.city}`} – Escorts, Begleitung für Dinner und Reisen, Pornostars, Kreator:innen und Videochat.
          Jede Anbieterin und jeder Anbieter ist per Ausweis und Live-Selfie geprüft, Fotos tragen ein Prüfdatum, und Bewertungen gibt es nur nach einer bezahlten Buchung.
        </p>
        <ul className="flex flex-wrap gap-2 text-sm">
          <li className="chip"><BadgeCheck className="h-4 w-4 text-sky-600" /> 100 % verifiziert</li>
          <li className="chip"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Schutz vor Vorkasse-Betrug</li>
          <li className="chip">Diskrete Abrechnung</li>
        </ul>
      </header>
      <CityProfiles city={c.city} country={c.country} />
      {nearby.length > 0 && (
        <nav aria-label={`Weitere Städte in ${c.country}`} className="border-t border-line pt-4">
          <h2 className="mb-2 font-serif text-xl">Weitere Städte in {c.country}</h2>
          <ul className="flex flex-wrap gap-2">
            {nearby.map((x) => <li key={x.slug}><Link href={`/stadt/${x.slug}`} className="chip hover:border-magenta">{x.city}</Link></li>)}
          </ul>
        </nav>
      )}
    </div>
  );
}
