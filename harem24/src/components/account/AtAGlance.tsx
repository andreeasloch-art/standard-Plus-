"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, CalendarClock, CalendarDays, CheckCircle2, Circle, Coins, Heart, Inbox, MessageCircle, Radio, Rocket, Sparkles, Wallet } from "lucide-react";
import { bookingEarningsNet, type Booking } from "@/lib/bookings";
import { COMMISSION } from "@/lib/config";
import { isAvailableNow } from "@/lib/trust";
import { DEMO_PROFILES, getProfile } from "@/lib/demo-data";
import { useStore } from "@/lib/store";
import { useUI, type DashPanel } from "@/lib/ui";
import { cn, eur, tokensToEur } from "@/lib/utils";

/* ───────────── Bausteine ───────────── */
type Tone = "magenta" | "gold" | "violet" | "online" | "ink";
const TONES: Record<Tone, string> = {
  magenta: "bg-magenta/10 text-magenta",
  gold: "bg-champagne/20 text-gold",
  violet: "bg-violet/10 text-violet",
  online: "bg-online/10 text-emerald-700",
  ink: "bg-base-3 text-ink",
};

function Kpi({
  icon: Icon,
  label,
  value,
  sub,
  tone = "ink",
  onClick,
  href,
  alert,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: Tone;
  onClick?: () => void;
  href?: string;
  alert?: boolean;
}) {
  const body = (
    <>
      <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl", TONES[tone])}>
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn("block text-[11px] font-semibold uppercase tracking-wider text-muted", alert && "pr-4")}>{label}</span>
        <span className="block truncate font-serif text-2xl leading-tight">{value}</span>
        {sub && <span className="line-clamp-2 block break-words text-xs leading-snug text-muted">{sub}</span>}
      </span>
      {alert && <span className="absolute right-3 top-3 h-2.5 w-2.5 rounded-full bg-magenta" aria-label="neu" />}
    </>
  );
  const cls = "relative flex items-start gap-3 rounded-2xl bg-white p-3.5 text-left ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-magenta/40";
  if (href) return <Link href={href} className={cls}>{body}</Link>;
  return <button onClick={onClick} className={cls}>{body}</button>;
}

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-serif text-2xl">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Groß: „Heute“ / „Morgen“ / „6. Dez.“ · klein: „So., 20:00“ */
const dayParts = (iso: string) => {
  const d = new Date(iso);
  const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  const time = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const big = days === 0 ? "Heute" : days === 1 ? "Morgen" : d.toLocaleDateString("de-DE", { day: "numeric", month: "short" });
  return { big, small: `${d.toLocaleDateString("de-DE", { weekday: "short" })}, ${time}` };
};

const dateLabel = (iso: string) => {
  const d = new Date(iso);
  const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);
  const time = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  if (days === 0) return `heute, ${time}`;
  if (days === 1) return `morgen, ${time}`;
  return `${d.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" })}, ${time}`;
};

/** Minuten-Takt, damit Fristen und „heute/morgen“ aktuell bleiben */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

const nextOf = (list: Booking[], now: number) =>
  list.filter((b) => b.status === "accepted" && new Date(b.end).getTime() > now).sort((a, b) => +new Date(a.start) - +new Date(b.start))[0];

/* ───────────── Anbieter:in ───────────── */
export function ProviderAtAGlance() {
  const now = useNow();
  const open = useUI((s) => s.open);
  const user = useStore((s) => s.user);
  const provider = useStore((s) => s.provider);
  const bookings = useStore((s) => s.bookings);
  const content = useStore((s) => s.myContent);
  const products = useStore((s) => s.myProducts);
  const boosts = useStore((s) => s.myBoosts);
  const tipMenu = useStore((s) => s.myTipMenu);
  const contact = useStore((s) => s.trustedContact);
  const tours = useStore((s) => s.myTours);
  if (!user) return null;

  const dash = (panel: DashPanel) => () => open({ t: "dash", panel });
  const requests = bookings.filter((b) => b.status === "requested");
  const urgent = requests.sort((a, b) => +new Date(a.respondBy) - +new Date(b.respondBy))[0];
  const hoursLeft = urgent ? Math.max(0, Math.round((new Date(urgent.respondBy).getTime() - now) / 36e5)) : 0;
  const next = nextOf(bookings, now);
  const earnings = bookingEarningsNet(bookings);
  const reserved = bookings.filter((b) => b.depositState === "authorized" || b.depositState === "captured").reduce((a, b) => a + b.depositEur * (1 - COMMISSION.booking), 0);
  const activeBoost = boosts.filter((b) => new Date(b.endsAt).getTime() > now).sort((a, b) => +new Date(a.endsAt) - +new Date(b.endsAt))[0];
  const verified = user.verification === "approved";
  const availableNow = isAvailableNow(provider, now);

  // Profil-Fortschritt: jeder Schritt führt direkt zur passenden Stelle
  const steps: { done: boolean; label: string; go: () => void }[] = [
    { done: verified, label: "Identität verifizieren", go: () => (window.location.href = "/verifizierung") },
    { done: content.length > 0, label: "Erste Fotos oder Videos hochladen", go: dash("upload") },
    { done: !!provider.photoCheckSubmittedAt || !!provider.photosVerifiedAt, label: "Echtheits-Selfie aufnehmen", go: dash("verfuegbar") },
    { done: provider.services && Object.values(provider.services).some(Boolean), label: "Angebote & Preise festlegen", go: dash("profil") },
    { done: tipMenu.length > 0, label: "Trinkgeld-Menü anlegen", go: dash("tipmenu") },
    { done: !!contact.name && !!contact.phone, label: "Notfallkontakt hinterlegen", go: dash("safety") },
    { done: products.length > 0, label: "Ersten Shop-Artikel anbieten", go: dash("shop") },
  ];
  const done = steps.filter((s) => s.done).length;
  const pct = Math.round((done / steps.length) * 100);
  const nextStep = steps.find((s) => !s.done);

  return (
    <Section title="Auf einen Blick" aside={<span className="text-xs text-muted">{new Date(now).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}</span>}>
      <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3">
        <Kpi
          icon={Inbox}
          label="Offene Anfragen"
          value={requests.length}
          sub={urgent ? `antworten in ${hoursLeft} Std` : "nichts offen"}
          tone={requests.length ? "magenta" : "ink"}
          alert={requests.length > 0}
          onClick={dash("termine")}
        />
        <Kpi
          icon={CalendarClock}
          label="Nächster Termin"
          value={next ? dayParts(next.start).big : "–"}
          sub={next ? `${dayParts(next.start).small} · ${next.clientName}` : "keiner bestätigt"}
          tone={next ? "gold" : "ink"}
          onClick={dash("termine")}
        />
        <Kpi icon={Wallet} label="Auszahlbar" value={eur(earnings)} sub={reserved > 0 ? `+ ${eur(reserved)} reserviert` : "netto nach Provision"} tone="gold" onClick={dash("einnahmen")} />
        <Kpi
          icon={Radio}
          label="Status"
          value={provider.live ? "Live" : availableNow ? "Verfügbar" : verified ? "Offline" : "In Prüfung"}
          sub={
            provider.live
              ? "tippen zum Verwalten"
              : availableNow
                ? `bis ${new Date(provider.availableNowUntil!).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`
                : verified
                  ? "„Jetzt verfügbar“ einschalten"
                  : "Verifizierung läuft"
          }
          tone={provider.live ? "magenta" : availableNow || verified ? "online" : "ink"}
          onClick={dash(provider.live ? "live" : "verfuegbar")}
        />
        <Kpi icon={Sparkles} label="Inhalte" value={content.length + products.length} sub={`${content.length} Medien · ${products.length} Shop`} tone="violet" onClick={dash("vault")} />
        <Kpi
          icon={Rocket}
          label="Boost"
          value={activeBoost ? "aktiv" : "aus"}
          sub={activeBoost ? `bis ${dateLabel(activeBoost.endsAt)}` : tours.length ? `${tours.length} Tour(en) geplant` : "mehr Sichtbarkeit"}
          tone={activeBoost ? "gold" : "ink"}
          onClick={dash("boost")}
        />
      </div>

      <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
        <div className="flex items-center justify-between gap-3">
          <b className="text-sm">Profil {pct} % vollständig</b>
          <span className="text-xs text-muted">{done} von {steps.length}</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-base-3" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Profil-Fortschritt">
          <div className="h-full rounded-full bg-gradient-to-r from-magenta to-champagne transition-all" style={{ width: `${pct}%` }} />
        </div>
        {nextStep ? (
          <button onClick={nextStep.go} className="mt-3 flex w-full items-center gap-2 rounded-xl bg-base-2 px-3 py-2 text-left text-sm hover:bg-base-3">
            <Circle className="h-4 w-4 shrink-0 text-magenta" />
            <span className="flex-1">Nächster Schritt: <b>{nextStep.label}</b></span>
            <span className="text-magenta">→</span>
          </button>
        ) : (
          <p className="mt-3 flex items-center gap-2 text-sm text-emerald-700"><CheckCircle2 className="h-4 w-4" /> Alles eingerichtet – vollständige Profile werden öfter gefunden.</p>
        )}
      </div>
    </Section>
  );
}

/* ───────────── Kund:in ───────────── */
export function ClientAtAGlance({ onShowAbos }: { onShowAbos?: () => void }) {
  const now = useNow();
  const open = useUI((s) => s.open);
  const user = useStore((s) => s.user);
  const balance = useStore((s) => s.balance);
  const bookings = useStore((s) => s.bookings);
  const conversations = useStore((s) => s.conversations);
  const subs = useStore((s) => s.subscriptions);
  const favorites = useStore((s) => s.favorites);
  const notifications = useStore((s) => s.notifications);
  const tickets = useStore((s) => s.tickets);
  if (!user) return null;

  const mine = bookings.filter((b) => b.clientId === user.id);
  const next = nextOf(mine, now);
  const pending = mine.filter((b) => b.status === "requested");
  const toReview = mine.filter((b) => b.status === "completed" && !b.reviewed).length;
  const activeSubs = subs.filter((s) => new Date(s.until).getTime() > now).sort((a, b) => +new Date(a.until) - +new Date(b.until));
  const liveFavs = DEMO_PROFILES.filter((p) => favorites.includes(p.id) && p.status === "live");
  const unread = notifications.filter((n) => !n.read).length;
  const last = [...conversations]
    .map((c) => ({ c, m: c.messages[c.messages.length - 1] }))
    .filter((x) => x.m)
    .sort((a, b) => +new Date(b.m.at) - +new Date(a.m.at))[0];
  const lastName = last ? getProfile(last.c.profileId)?.displayName : undefined;

  return (
    <Section title="Auf einen Blick">
      <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3">
        <Kpi icon={Coins} label="Guthaben" value={`${balance}`} sub={`Tokens · ≈ ${tokensToEur(balance)}`} tone="gold" onClick={() => open({ t: "wallet" })} />
        <Kpi
          icon={CalendarDays}
          label={next ? "Nächstes Treffen" : pending.length ? "Anfrage offen" : "Buchungen"}
          value={next ? dayParts(next.start).big : pending.length ? pending.length : toReview ? "bewerten" : "–"}
          sub={
            next
              ? `${dayParts(next.start).small} · ${getProfile(next.profileId)?.displayName ?? ""}`
              : pending.length
                ? `wartet auf ${getProfile(pending[0].profileId)?.displayName ?? "Antwort"}`
                : toReview
                  ? `${toReview} Bewertung offen`
                  : "noch nichts geplant"
          }
          tone={next ? "magenta" : pending.length || toReview ? "gold" : "ink"}
          alert={toReview > 0}
          href="/buchungen"
        />
        <Kpi icon={MessageCircle} label="Chats" value={conversations.length} sub={lastName ? `zuletzt mit ${lastName}` : "noch keine Unterhaltung"} tone="violet" href="/chat" />
        <Kpi icon={Sparkles} label="Aktive Abos" value={activeSubs.length} sub={activeSubs[0] ? `${getProfile(activeSubs[0].profileId)?.displayName} bis ${new Date(activeSubs[0].until).toLocaleDateString("de-DE", { day: "numeric", month: "short" })}` : "keine"} tone="magenta" onClick={onShowAbos} />
        <Kpi
          icon={Heart}
          label="Favoriten live"
          value={liveFavs.length}
          sub={liveFavs.length ? liveFavs.map((p) => p.displayName).slice(0, 3).join(", ") : `${favorites.length} Favoriten gespeichert`}
          tone={liveFavs.length ? "online" : "ink"}
          alert={liveFavs.length > 0}
          onClick={() => (liveFavs[0] ? open({ t: "live", id: liveFavs[0].id }) : open({ t: "search" }))}
        />
        <Kpi
          icon={unread ? Bell : CalendarClock}
          label={unread ? "Neuigkeiten" : "Tickets"}
          value={unread || tickets.length}
          sub={unread ? (notifications.find((n) => !n.read)?.text ?? "") : tickets.length ? "für Live-Shows" : "keine Show gebucht"}
          tone={unread ? "magenta" : "ink"}
          alert={unread > 0}
          onClick={() => document.querySelector<HTMLButtonElement>('header button[aria-label="Benachrichtigungen"]')?.click()}
        />
      </div>
    </Section>
  );
}
