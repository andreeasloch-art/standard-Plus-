"use client";

import Link from "next/link";
import { CITIES, LANGUAGES, OFFER_LABELS } from "@/lib/config";
import { useStore } from "@/lib/store";
import type { OfferType } from "@/lib/types";
import { cn } from "@/lib/utils";

const QUICK = [
  { href: "/?tab=live", label: "🔴 Jetzt live" },
  { href: "/?tab=escort", label: "💋 Escort" },
  { href: "/?tab=begleitung", label: "🥂 Begleitung" },
  { href: "/?tab=travel", label: "✈️ Travel" },
  { href: "/?tab=sugar", label: "💎 Sugar" },
  { href: "/?tab=shop", label: "🛍 Shop" },
  { href: "/entdecken", label: "🔥 Entdecken" },
  { href: "/buchungen", label: "📅 Meine Buchungen" },
];

export function FilterPanel() {
  const f = useStore((s) => s.filters);
  const set = useStore((s) => s.setFilters);
  const reset = useStore((s) => s.resetFilters);

  return (
    <div className="space-y-5">
      <nav className="card p-2">
        {QUICK.map((q) => (
          <Link key={q.href} href={q.href} className="block rounded-lg px-3 py-2 text-sm hover:bg-white/5">
            {q.label}
          </Link>
        ))}
      </nav>

      <div className="card space-y-4 p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Filter</h3>
          <button className="text-xs text-magenta" onClick={reset}>
            Zurücksetzen
          </button>
        </div>

        <div>
          <label className="label" htmlFor="f-city">Stadt</label>
          <select id="f-city" className="input" value={f.city} onChange={(e) => set({ city: e.target.value })}>
            <option value="">Alle Städte</option>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>

        {f.city && (
          <div>
            <label className="label" htmlFor="f-radius">Umkreis: {f.radiusKm} km</label>
            <input id="f-radius" type="range" min={5} max={300} step={5} value={f.radiusKm} onChange={(e) => set({ radiusKm: +e.target.value })} className="w-full accent-magenta" />
          </div>
        )}

        <div>
          <span className="label">Angebotsart</span>
          <div className="flex flex-wrap gap-1.5">
            {(["", "erotik", "begleitung", "travel", "sugar"] as (OfferType | "")[]).map((o) => (
              <button
                key={o || "all"}
                onClick={() => set({ offer: o })}
                className={cn("chip", f.offer === o && "!border-magenta !bg-magenta/20 text-white")}
              >
                {o ? OFFER_LABELS[o] : "Alle"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="f-price">Preis bis: {f.maxPrice >= 1000 ? "egal" : `${f.maxPrice} €`}</label>
          <input id="f-price" type="range" min={100} max={1000} step={25} value={f.maxPrice} onChange={(e) => set({ maxPrice: +e.target.value })} className="w-full accent-magenta" />
        </div>

        <div>
          <span className="label">Alter: {f.minAge}–{f.maxAge}</span>
          <div className="flex gap-2">
            <input aria-label="Mindestalter" type="number" min={18} max={f.maxAge} className="input" value={f.minAge} onChange={(e) => set({ minAge: Math.max(18, +e.target.value) })} />
            <input aria-label="Höchstalter" type="number" min={f.minAge} max={99} className="input" value={f.maxAge} onChange={(e) => set({ maxAge: +e.target.value })} />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="f-lang">Sprache</label>
          <select id="f-lang" className="input" value={f.language} onChange={(e) => set({ language: e.target.value })}>
            <option value="">Alle</option>
            {LANGUAGES.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>

        <label className="flex items-center justify-between text-sm">
          Heute verfügbar
          <input type="checkbox" className="h-4 w-4 accent-magenta" checked={f.todayOnly} onChange={(e) => set({ todayOnly: e.target.checked })} />
        </label>
        <label className="flex items-center justify-between text-sm">
          Nur verifiziert
          <input type="checkbox" className="h-4 w-4 accent-magenta" checked={f.verifiedOnly} onChange={(e) => set({ verifiedOnly: e.target.checked })} />
        </label>
      </div>
      <p className="px-1 text-[11px] leading-relaxed text-muted">
        Alle Anbieter:innen sind ausweis- und altersgeprüft. Keine Fake-Profile, keine Bots.{" "}
        <Link href="/rechtliches/sicherheit" className="underline">Sicherheit</Link>
      </p>
    </div>
  );
}
