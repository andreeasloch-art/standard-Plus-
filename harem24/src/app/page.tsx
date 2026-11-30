"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo } from "react";
import { Compass, Radio, ShoppingBag, Sparkles } from "lucide-react";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { useStore } from "@/lib/store";
import { applyFilters, rank } from "@/lib/utils";
import type { OfferType, Profile } from "@/lib/types";
import { ProfileTile } from "@/components/ProfileTile";

const TAB_OFFER: Record<string, OfferType | undefined> = {
  escort: "erotik",
  begleitung: "begleitung",
  travel: "travel",
  sugar: "sugar",
};

const TAB_COPY: Record<string, { title: string; sub: string }> = {
  live: { title: "Jetzt live", sub: "Free-Chat mit Trinkgeld, Private- & Exklusiv-Shows – direkt zwischen den Terminen." },
  escort: { title: "Erotik-Treffen", sub: "Verifizierte Escorts in deiner Nähe – mit Buchungsanfrage & Anzahlung über die Plattform." },
  begleitung: { title: "Begleitung", sub: "Dinner, Events, Business, Reisen – stilvolle Begleitung ohne Erotik-Fokus." },
  travel: { title: "Travel-Escort", sub: "Travelgirls & -boys für mehrtägige Reisen und Destinationen." },
  sugar: { title: "Sugar-Arrangements", sub: "Sugardaddys, Sugarmommys und Sugarbabys mit klaren Vereinbarungen." },
};

export default function HomePage() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}

function Home() {
  const tab = useSearchParams().get("tab") ?? "live";
  const filters = useStore((s) => s.filters);
  const blocked = useStore((s) => s.blocked);

  const list = useMemo(() => {
    let base = applyFilters(DEMO_PROFILES, filters, blocked);
    const offer = TAB_OFFER[tab];
    if (offer) base = base.filter((p) => p.offers.includes(offer));
    return rank(base);
  }, [filters, blocked, tab]);

  if (tab === "shop") return <ShopTeaser />;

  const copy = TAB_COPY[tab] ?? TAB_COPY.live;
  const live = list.filter((p) => p.status === "live");
  const rest = tab === "live" ? list.filter((p) => p.status !== "live") : list;

  return (
    <div className="space-y-10">
      {tab === "live" && <Hero liveCount={live.length} />}

      <section>
        <SectionHead title={copy.title} sub={copy.sub} count={tab === "live" ? live.length : list.length} live={tab === "live"} />
        {tab === "live" ? (
          live.length ? <Grid profiles={live} big /> : <Empty />
        ) : list.length ? (
          <Grid profiles={list} />
        ) : (
          <Empty />
        )}
      </section>

      {tab === "live" && rest.length > 0 && (
        <section>
          <SectionHead title="Heute verfügbar & online" sub="Jetzt anschreiben oder für heute Abend anfragen." count={rest.length} />
          <Grid profiles={rest} />
        </section>
      )}
    </div>
  );
}

function Hero({ liveCount }: { liveCount: number }) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-line p-6 sm:p-10">
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 80% at 0% 0%, #ff2e8840, transparent 60%), radial-gradient(50% 70% at 100% 100%, #8b5cf640, transparent 60%), radial-gradient(30% 40% at 70% 10%, #e8c27a22, transparent)",
        }}
      />
      <div className="relative max-w-2xl">
        <span className="chip !border-magenta/40 !bg-magenta/15 text-magenta">
          <Radio className="h-3.5 w-3.5" /> {liveCount} Models gerade live
        </span>
        <h1 className="mt-4 font-serif text-4xl leading-tight sm:text-6xl">
          Echte Nähe. <span className="italic text-magenta">Verifiziert.</span>
        </h1>
        <p className="mt-3 max-w-lg text-muted sm:text-lg">
          Escort, Begleitung, Live-Cam und exklusive Inhalte auf einer Plattform – jedes Profil ausweisgeprüft, jede
          Zahlung diskret.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/entdecken" className="btn btn-primary">
            <Compass className="h-4 w-4" /> Entdecken & swipen
          </Link>
          <Link href="/registrieren?rolle=anbieter" className="btn btn-gold">
            <Sparkles className="h-4 w-4" /> Als Anbieter:in starten
          </Link>
        </div>
      </div>
    </section>
  );
}

function SectionHead({ title, sub, count, live }: { title: string; sub: string; count: number; live?: boolean }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="flex items-center gap-2 font-serif text-2xl sm:text-3xl">
          {live && <span className="h-2.5 w-2.5 rounded-full bg-magenta live-pulse" />}
          {title}
        </h2>
        <p className="text-sm text-muted">{sub}</p>
      </div>
      <span className="text-sm text-muted">{count} Profile</span>
    </div>
  );
}

function Grid({ profiles, big }: { profiles: Profile[]; big?: boolean }) {
  return (
    <div
      className={
        big
          ? "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 2xl:grid-cols-4"
          : "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-3 2xl:grid-cols-5"
      }
    >
      {profiles.map((p) => (
        <ProfileTile key={p.id} profile={p} size={big ? "lg" : "md"} />
      ))}
    </div>
  );
}

function Empty() {
  const reset = useStore((s) => s.resetFilters);
  return (
    <div className="card p-10 text-center">
      <p className="text-muted">Keine Profile für diese Filter gefunden.</p>
      <button className="btn btn-ghost mt-4" onClick={reset}>
        Filter zurücksetzen
      </button>
    </div>
  );
}

function ShopTeaser() {
  return (
    <section className="card relative overflow-hidden p-8 sm:p-12">
      <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-gold/15 blur-3xl" />
      <ShoppingBag className="h-10 w-10 text-gold" />
      <h1 className="mt-4 font-serif text-3xl sm:text-4xl">Content-Shop</h1>
      <p className="mt-2 max-w-xl text-muted">
        Abos, Pay-per-View, Bundles, Wunschvideos und getragene Artikel mit anonymem Versand über die Plattform –
        folgt in Ausbaustufe 2.
      </p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {["Monats-Abo pro Profil", "PPV-Beiträge & gesperrte Nachrichten", "Wunschvideos auf Bestellung", "Getragene Artikel mit Varianten & anonymem Versand"].map((x) => (
          <li key={x} className="rounded-xl border border-line bg-base p-4 text-sm">✦ {x}</li>
        ))}
      </ul>
    </section>
  );
}
