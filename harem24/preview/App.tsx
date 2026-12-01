"use client";
/** Vorschau-Router: ordnet Hash-Pfade den echten Seiten der App zu */
import { Component, type ReactNode } from "react";
import Link from "next/link";
import { NotFoundError, ParamsContext, parseHash, useHash } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { PAGES } from "@/lib/legal";
import Home from "@/app/page";
import Entdecken from "@/app/entdecken/page";
import Profil from "@/app/profil/[slug]/page";
import Buchen from "@/app/buchen/[slug]/page";
import Buchungen from "@/app/buchungen/page";
import ChatList from "@/app/chat/page";
import ChatDetail from "@/app/chat/[id]/page";
import Registrieren from "@/app/registrieren/page";
import Anmelden from "@/app/anmelden/page";
import Verifizierung from "@/app/verifizierung/page";
import Konto from "@/app/konto/page";
import Wallet from "@/app/wallet/page";
import Anbieter from "@/app/anbieter/page";
import AnbieterAnfragen from "@/app/anbieter/anfragen/page";
import AdminVerifizierung from "@/app/admin/verifizierung/page";
import PasswortVergessen from "@/app/passwort-vergessen/page";
import PasswortNeu from "@/app/passwort-neu/page";
import { CityProfiles } from "@/app/stadt/[slug]/CityProfiles";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { COUNTRIES, countByCity } from "@/lib/filters";
import { citySlug } from "@/lib/utils";

const ROUTES: [string, () => ReactNode][] = [
  ["/", () => <Home />],
  ["/entdecken", () => <Entdecken />],
  ["/profil/:slug", () => <Profil />],
  ["/buchen/:slug", () => <Buchen />],
  ["/buchungen", () => <Buchungen />],
  ["/chat", () => <ChatList />],
  ["/chat/:id", () => <ChatDetail />],
  ["/registrieren", () => <Registrieren />],
  ["/anmelden", () => <Anmelden />],
  ["/verifizierung", () => <Verifizierung />],
  ["/konto", () => <Konto />],
  ["/wallet", () => <Wallet />],
  ["/anbieter", () => <Anbieter />],
  ["/anbieter/anfragen", () => <AnbieterAnfragen />],
  ["/admin/verifizierung", () => <AdminVerifizierung />],
  ["/rechtliches/:seite", () => <Legal />],
  ["/passwort-vergessen", () => <PasswortVergessen />],
  ["/passwort-neu", () => <PasswortNeu />],
  ["/stadt/:slug", () => <City />],
];

/** Stadtseite (in der echten App serverseitig gerendert) */
function City() {
  const slug = parseHash(useHash()).path.split("/").pop() ?? "";
  const c = COUNTRIES.flatMap((x) => x.cities.map((city) => ({ city, country: x.name }))).find((x) => citySlug(x.city) === slug);
  if (!c) return <NotFound />;
  const n = countByCity(DEMO_PROFILES).get(c.city) ?? 0;
  return (
    <div className="mx-auto max-w-5xl space-y-6 pt-6">
      <h1 className="font-serif text-4xl sm:text-5xl">Escort, Begleitung & Live-Cams in {c.city}</h1>
      <p className="max-w-3xl leading-relaxed text-ink/80">{n > 0 ? `${n} verifizierte Profile in ${c.city}` : `Bald verifizierte Profile in ${c.city}`} – jede Anbieterin per Ausweis und Live-Selfie geprüft, Fotos mit Prüfdatum, Bewertungen nur nach bezahlter Buchung.</p>
      <CityProfiles city={c.city} country={c.country} />
    </div>
  );
}

function match(path: string) {
  const parts = path.replace(/\/+$/, "").split("/").filter(Boolean);
  for (const [pattern, render] of ROUTES) {
    const pp = pattern.split("/").filter(Boolean);
    if (pp.length !== parts.length) continue;
    const params: Record<string, string> = {};
    if (pp.every((seg, i) => (seg.startsWith(":") ? ((params[seg.slice(1)] = decodeURIComponent(parts[i])), true) : seg === parts[i]))) return { render, params };
  }
  return null;
}

function Legal() {
  const path = parseHash(useHash()).path;
  const page = PAGES[path.split("/").pop() ?? ""];
  if (!page) return <NotFound />;
  return (
    <article className="mx-auto max-w-2xl space-y-4 py-6">
      <h1 className="font-serif text-4xl">{page.title}</h1>
      {page.body.map((p, i) => <p key={i} className="leading-relaxed text-ink/85">{p}</p>)}
      <Link href="/" className="btn btn-ghost">← Startseite</Link>
    </article>
  );
}

function NotFound() {
  return (
    <div className="mx-auto mt-16 max-w-sm text-center">
      <p className="font-serif text-3xl">Seite nicht gefunden</p>
      <Link href="/" className="btn btn-primary mt-6">Zur Startseite</Link>
    </div>
  );
}

class Boundary extends Component<{ children: ReactNode; k: string }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) {
    return { err };
  }
  componentDidUpdate(prev: { k: string }) {
    if (prev.k !== this.props.k && this.state.err) this.setState({ err: null });
  }
  render() {
    if (this.state.err) return this.state.err instanceof NotFoundError ? <NotFound /> : <div className="p-8 text-center text-muted">Ups – hier ist etwas schiefgelaufen.</div>;
    return this.props.children;
  }
}

export function PreviewApp() {
  const hash = useHash();
  const { path } = parseHash(hash);
  const m = match(path);
  return (
    <>
      <div className="relative z-[60] bg-[#2b2b2b] px-4 py-1.5 text-center text-[11px] text-white">
        Vorschau · Demo-Daten: Profile, Bewertungen &amp; Zahlungen sind fiktiv
      </div>
      <AppShell>
        <Boundary k={hash}>
          <ParamsContext.Provider value={m?.params ?? {}}>{m ? m.render() : <NotFound />}</ParamsContext.Provider>
        </Boundary>
      </AppShell>
    </>
  );
}
