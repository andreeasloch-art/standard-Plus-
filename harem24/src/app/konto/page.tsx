"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { CalendarDays, Coins, Crown, EyeOff, Inbox, LogOut, Plus, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { useStore } from "@/lib/store";
import { DEMO_PROFILES, getProfile } from "@/lib/demo-data";
import { getProduct } from "@/lib/shop";
import { LANGUAGES } from "@/lib/config";
import { LOYALTY, loyaltyOf, PLUS_TOKENS, scheduleOf, wishlistOf } from "@/lib/extras";
import { signOut } from "@/lib/auth";
import { PrivacyPanel, SecurityPanel } from "@/components/account/SecurityPanel";
import { ClientAtAGlance } from "@/components/account/AtAGlance";
import { SpendLimitCard } from "@/components/account/SpendLimitCard";
import { SavedSearchesCard } from "@/components/account/SavedSearches";
import { InstallCard } from "@/components/AppInstall";
import { useUI } from "@/lib/ui";
import { cn, tokensToEur } from "@/lib/utils";
import { ProfileTile } from "@/components/ProfileTile";
import { ProfileVisual } from "@/components/ProfileVisual";

type Tab = "favoriten" | "verlauf" | "abos" | "bestellungen" | "wallet";

export default function AccountPage() {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const updateUser = useStore((s) => s.updateUser);
  const blocked = useStore((s) => s.blocked);
  const unblock = useStore((s) => s.unblock);
  const tx = useStore((s) => s.transactions);
  const balance = useStore((s) => s.balance);
  const plusUntil = useStore((s) => s.plusUntil);
  const buyPlus = useStore((s) => s.buyPlus);
  const favorites = useStore((s) => s.favorites);
  const recent = useStore((s) => s.recentlyViewed);
  const subs = useStore((s) => s.subscriptions);
  const orders = useStore((s) => s.orders);
  const gifts = useStore((s) => s.gifts);
  const tickets = useStore((s) => s.tickets);
  const snapshots = useStore((s) => s.snapshots);
  const open = useUI((s) => s.open);
  const [tab, setTab] = useState<Tab>("favoriten");

  const spent = useMemo(() => tx.filter((t) => t.tokens < 0).reduce((a, t) => a - t.tokens, 0), [tx]);
  const level = loyaltyOf(spent);

  if (!user)
    return (
      <div className="card mx-auto mt-6 max-w-md space-y-3 p-6 text-center">
        <p>Du bist nicht angemeldet.</p>
        <div className="flex justify-center gap-2">
          <Link href="/anmelden" className="btn btn-ghost">Anmelden</Link>
          <Link href="/registrieren" className="btn btn-primary">Registrieren</Link>
        </div>
      </div>
    );

  const plus = !!plusUntil && new Date(plusUntil).getTime() > Date.now();

  const doSignOut = async () => {
    await signOut();
    router.push("/");
  };

  const tiles = (ids: string[]) => ids.map(getProfile).filter(Boolean) as NonNullable<ReturnType<typeof getProfile>>[];
  const allSlots = DEMO_PROFILES.flatMap((p) => scheduleOf(p).map((s) => ({ ...s, name: p.displayName })));

  return (
    <div className="mx-auto max-w-4xl space-y-5 pt-4">
      <ClientAtAGlance
        onShowAbos={() => {
          setTab("abos");
          document.getElementById("uebersicht")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />

      {/* Kopf mit Treue-Level */}
      <div className="grid gap-4 md:grid-cols-[1fr_1fr]">
        <div className="card p-5">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-magenta to-violet font-serif text-2xl text-white">{user.username[0]?.toUpperCase()}</span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-lg font-semibold">
                {user.username}
                {plus && <span className="rounded-full bg-magenta px-2 py-0.5 text-[10px] font-bold uppercase text-white">Plus</span>}
              </div>
              <div className="text-sm text-muted">{user.email} · {user.city}</div>
            </div>
          </div>
          <div className="mt-4 rounded-2xl border border-champagne/50 bg-champagne/10 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-serif text-xl"><Crown className="h-5 w-5 text-champagne" /> Treue-Level {level.label}</span>
              <span className="text-xs text-muted">{spent} Tokens ausgegeben</span>
            </div>
            <div className="mt-2 flex gap-1">
              {LOYALTY.map((l) => (
                <span key={l.key} className={cn("h-1.5 flex-1 rounded-full", spent >= l.min ? "bg-champagne" : "bg-line")} />
              ))}
            </div>
            <ul className="mt-2 space-y-0.5 text-xs text-ink/80">
              {level.perks.map((p) => <li key={p}>✦ {p}</li>)}
            </ul>
            {level.next && <p className="mt-2 text-xs text-gold">Noch {level.toNext} Tokens bis {level.next.label}</p>}
          </div>
        </div>

        {/* Plus */}
        <div className={cn("card relative overflow-hidden p-5", plus && "ring-2 ring-magenta")}>
          <div className="flex items-center gap-2 font-serif text-2xl"><Sparkles className="h-5 w-5 text-magenta" /> Plus-Mitgliedschaft</div>
          <ul className="mt-3 space-y-1.5 text-sm">
            <li>✦ Werbefrei – keine gesponserten Hinweise im Raster</li>
            <li>✦ Inkognito-Modus: Profilbesuche bleiben unsichtbar</li>
            <li>✦ Vorabzugang zu neuen Profilen und Ticket-Shows</li>
          </ul>
          {plus ? (
            <p className="mt-4 text-sm text-emerald-300">Aktiv bis {new Date(plusUntil!).toLocaleDateString("de-DE")}</p>
          ) : (
            <button className="btn btn-primary mt-4 w-full" onClick={() => buyPlus()}>Plus für {PLUS_TOKENS} Tokens / Monat</button>
          )}
          <label className={cn("mt-4 flex items-center justify-between gap-3 rounded-2xl bg-base-2 p-3 text-sm", !plus && "opacity-50")}>
            <span className="flex items-center gap-2"><EyeOff className="h-4 w-4 text-violet" /> Inkognito-Modus</span>
            <input type="checkbox" role="switch" className="h-5 w-5 accent-magenta" disabled={!plus} checked={plus && user.incognito} onChange={(e) => updateUser({ incognito: e.target.checked })} />
          </label>
        </div>
      </div>

      {/* Übersicht */}
      <div className="card p-2 sm:p-4" id="uebersicht">
        <div className="flex gap-1 overflow-x-auto p-1 scrollbar-none">
          {([["favoriten", `Favoriten (${favorites.length})`], ["verlauf", "Verlauf"], ["abos", `Abos (${subs.length})`], ["bestellungen", "Bestellungen"], ["wallet", "Wallet"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={cn("shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold", tab === k ? "bg-magenta text-white" : "text-muted hover:bg-white hover:text-ink")}>{l}</button>
          ))}
        </div>
        <div className="p-2">
          {(tab === "favoriten" || tab === "verlauf") &&
            ((tab === "favoriten" ? favorites : recent).length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {tiles(tab === "favoriten" ? favorites : recent).map((p) => <ProfileTile key={p.id} profile={p} />)}
              </div>
            ) : (
              <Empty text={tab === "favoriten" ? "Noch keine Favoriten – tippe auf ♥ an einem Profil." : "Noch keine angesehenen Profile."} />
            ))}
          {tab === "abos" &&
            (subs.length ? (
              <ul className="space-y-2">
                {subs.map((s) => {
                  const p = getProfile(s.profileId);
                  const active = new Date(s.until).getTime() > Date.now();
                  return (
                    <li key={s.profileId} className="flex items-center justify-between rounded-2xl bg-white p-3 text-sm ring-1 ring-line">
                      <button onClick={() => p && open({ t: "profile", id: p.id })} className="font-semibold hover:text-magenta">{p?.displayName}</button>
                      <span className={active ? "text-emerald-300" : "text-muted"}>{active ? `aktiv bis ${new Date(s.until).toLocaleDateString("de-DE")}` : "abgelaufen"}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty text="Noch keine Abos." />
            ))}
          {tab === "bestellungen" && (
            <ul className="space-y-2 text-sm">
              {orders.map((o) => (
                <li key={o.id} className="flex items-center justify-between rounded-2xl bg-white p-3 ring-1 ring-line">
                  <span>🛍 {getProduct(o.productId)?.title} <span className="text-muted">· {getProfile(getProduct(o.productId)?.profileId ?? "")?.displayName}</span></span>
                  <span className="text-muted">{o.status === "freigeschaltet" ? "freigeschaltet" : "Versand anonym"}</span>
                </li>
              ))}
              {gifts.map((g) => {
                const p = getProfile(g.profileId);
                const w = p ? wishlistOf(p).find((x) => x.id === g.wishId) : undefined;
                return (
                  <li key={g.id} className="flex items-center justify-between rounded-2xl bg-white p-3 ring-1 ring-line">
                    <span>{w?.emoji} {w?.title} <span className="text-muted">· Geschenk an {p?.displayName}</span></span>
                    <span className="text-muted">Versand anonym</span>
                  </li>
                );
              })}
              {tickets.map((id) => {
                const s = allSlots.find((x) => x.id === id);
                return s ? (
                  <li key={id} className="flex items-center justify-between rounded-2xl bg-white p-3 ring-1 ring-line">
                    <span>🎟 {s.title} <span className="text-muted">· {s.name}</span></span>
                    <span className="text-muted">{new Date(s.start).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  </li>
                ) : null;
              })}
              {snapshots.map((x) => (
                <li key={x.id} className="flex items-center justify-between rounded-2xl bg-white p-3 ring-1 ring-line">
                  <span className="flex items-center gap-3">
                    <ProfileVisual profile={{ displayName: getProfile(x.profileId)?.displayName ?? "?", hue: getProfile(x.profileId)?.hue ?? 300 }} variant={x.variant} className="h-10 w-10 rounded-lg" />
                    <span>📸 Snapshot <span className="text-muted">· Live-Show von {getProfile(x.profileId)?.displayName}</span></span>
                  </span>
                  <span className="text-muted">{new Date(x.at).toLocaleDateString("de-DE")}</span>
                </li>
              ))}
              {!orders.length && !gifts.length && !tickets.length && !snapshots.length && <Empty text="Noch keine Bestellungen, Geschenke oder Tickets." />}
            </ul>
          )}
          {tab === "wallet" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-2xl bg-white p-4 ring-1 ring-line">
                <span className="flex items-baseline gap-2"><Coins className="h-5 w-5 self-center text-champagne" /><span className="font-serif text-3xl">{balance}</span><span className="text-sm text-muted">≈ {tokensToEur(balance)}</span></span>
                <button className="btn btn-primary" onClick={() => open({ t: "wallet" })}><Plus className="h-4 w-4" /> Aufladen</button>
              </div>
              {level.bonus > 0 && <p className="text-xs text-gold">Treue-Bonus: +{Math.round(level.bonus * 100)} % Tokens bei jeder Aufladung</p>}
              <ul className="space-y-1.5 text-sm">
                {tx.slice(0, 8).map((t) => (
                  <li key={t.id} className="flex justify-between gap-3"><span className="truncate text-ink/80">{t.label}</span><span className={t.tokens > 0 ? "text-emerald-300" : "text-muted"}>{t.tokens > 0 ? "+" : ""}{t.tokens}</span></li>
                ))}
              </ul>
              <Link href="/wallet" className="text-sm text-magenta">Alle Transaktionen →</Link>
            </div>
          )}
        </div>
      </div>

      <ClientProfileCard />

      <InstallCard />
      <SavedSearchesCard />
      <SpendLimitCard />
      <SecurityPanel />
      <PrivacyPanel />

      <div className="card divide-y divide-line">
        <Link href="/buchungen" className="flex items-center gap-3 p-4 hover:bg-white"><CalendarDays className="h-5 w-5 text-magenta" /> Meine Buchungen</Link>
        <Link href="/anbieter" className="flex items-center gap-3 p-4 hover:bg-white"><Inbox className="h-5 w-5 text-gold" /> Anbieter-Bereich</Link>
        <Link href="/verifizierung" className="flex items-center gap-3 p-4 hover:bg-white">
          <ShieldCheck className="h-5 w-5 text-sky-300" /> {user.roles.includes("anbieter") ? `Verifizierung (${user.verification})` : "Auch als Anbieter:in starten"}
        </Link>
      </div>

      {blocked.length > 0 && (
        <div className="card p-4">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Blockiert</h2>
          {blocked.map((b) => (
            <div key={b} className="flex items-center justify-between py-1.5 text-sm">
              {getProfile(b)?.displayName ?? b}
              <button className="text-magenta" onClick={() => unblock(b)}>Aufheben</button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <button className="btn btn-ghost" onClick={doSignOut}><LogOut className="h-4 w-4" /> Abmelden</button>
      </div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-2xl bg-white py-10 text-center text-sm text-muted ring-1 ring-line">{text}</p>;
}

/** Kundenprofil: kurze Vorstellung, die Anbieter:innen bei Anfragen sehen */
function ClientProfileCard() {
  const user = useStore((s) => s.user);
  const updateUser = useStore((s) => s.updateUser);
  const completed = useStore((s) => s.bookings.filter((b) => b.status === "completed").length);
  const intro = user?.clientIntro ?? { text: "", ageRange: "30–39", languages: ["Deutsch"] };
  const [draft, setDraft] = useState(intro);
  const [saved, setSaved] = useState(false);
  if (!user) return null;
  return (
    <div className="card space-y-3 p-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-serif text-xl"><UserRound className="h-5 w-5 text-magenta" /> Mein Kundenprofil</h2>
        <span className="text-xs text-muted">sichtbar für Anbieter:innen bei Anfragen & Chats</span>
      </div>
      <textarea className="input min-h-24 bg-white" maxLength={300} placeholder="Stell dich kurz vor: Wer bist du, was ist dir bei einem Treffen wichtig?" value={draft.text} onChange={(e) => { setDraft({ ...draft, text: e.target.value }); setSaved(false); }} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="label">Alter</span>
          <select className="input bg-white" value={draft.ageRange} onChange={(e) => { setDraft({ ...draft, ageRange: e.target.value }); setSaved(false); }}>
            {["18–24", "25–29", "30–39", "40–49", "50–59", "60+"].map((a) => <option key={a}>{a}</option>)}
          </select>
        </label>
        <div><span className="label">Sprachen</span>
          <div className="flex flex-wrap gap-1.5">
            {LANGUAGES.slice(0, 6).map((l) => {
              const on = draft.languages.includes(l);
              return <button key={l} onClick={() => { setDraft({ ...draft, languages: on ? draft.languages.filter((x) => x !== l) : [...draft.languages, l] }); setSaved(false); }} className={cn("chip !py-1", on && "!border-magenta !bg-magenta/10 text-magenta")}>{l}</button>;
            })}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span className="chip text-sky-700">✓ 18+ geprüft</span>
        <span className="chip">{completed} abgeschlossene Buchungen</span>
        <span className="chip">Mitglied seit {new Date().toLocaleDateString("de-DE", { month: "short", year: "numeric" })}</span>
      </div>
      <button className="btn btn-primary" onClick={() => { updateUser({ clientIntro: draft }); setSaved(true); }}>{saved ? "Gespeichert ✓" : "Speichern"}</button>
    </div>
  );
}
