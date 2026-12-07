"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, CalendarDays, Check, Clock, LogIn, LogOut, MapPin, Siren, X } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { COMMISSION, OFFER_LABELS, UNIT_LABELS } from "@/lib/config";
import { DEPOSIT_LABELS, LOCATION_LABELS, STATUS_LABELS, overlaps, type Booking } from "@/lib/bookings";
import { useStore } from "@/lib/store";
import { cn, eur, timeUntil } from "@/lib/utils";

const DECLINE_REASONS = ["Zu diesem Zeitpunkt nicht verfügbar", "Ort passt leider nicht", "Anfrage passt nicht zu meinem Angebot", "Sonstiges"];

/**
 * Anbieter-Posteingang für Buchungsanfragen.
 * Produktion: zeigt nur Buchungen, deren provider_id = auth.uid() ist.
 * Demo: Die Demo-Profile haben keine echten Personen dahinter. Damit der Ablauf testbar ist,
 * kannst du hier in die Rolle der jeweiligen Anbieterin schlüpfen. Nichts passiert automatisch.
 */
export function ProviderBookings({ embedded = false }: { embedded?: boolean }) {
  const bookings = useStore((s) => s.bookings);
  const sweep = useStore((s) => s.sweepBookings);
  useEffect(() => sweep(), [sweep]);

  const open = bookings.filter((b) => b.status === "requested").sort((a, b) => +new Date(a.respondBy) - +new Date(b.respondBy));
  const upcoming = bookings.filter((b) => b.status === "accepted").sort((a, b) => +new Date(a.start) - +new Date(b.start));
  const past = bookings.filter((b) => !["requested", "accepted"].includes(b.status));
  const earned = bookings
    .filter((b) => b.depositState === "paid_out" || b.depositState === "forfeited")
    .reduce((a, b) => a + b.depositEur * (1 - COMMISSION.booking), 0);

  return (
    <div className={embedded ? "space-y-6" : "mx-auto max-w-4xl space-y-6"}>
      <div>
        {!embedded && <h1 className="font-serif text-3xl">Buchungsanfragen</h1>}
        <p className="mt-1 rounded-lg bg-gold/10 p-3 text-xs text-gold">
          Demo-Werkzeug: Du handelst hier stellvertretend für die Demo-Anbieterinnen, um den Ablauf zu testen. Im Livebetrieb sieht jede Anbieterin nur ihre eigenen Anfragen und entscheidet selbst – es gibt keine automatischen Zusagen.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Offene Anfragen" value={String(open.length)} />
        <Stat label="Bestätigte Termine" value={String(upcoming.length)} />
        <Stat label="Ausgezahlt (Anzahlungen, netto)" value={eur(earned)} gold />
      </div>

      <Section title="Offen – bitte beantworten" empty="Keine offenen Anfragen.">
        {open.map((b) => <RequestCard key={b.id} b={b} all={bookings} />)}
      </Section>
      <Section title="Bevorstehend" empty="Keine bestätigten Termine.">
        {upcoming.map((b) => <UpcomingCard key={b.id} b={b} />)}
      </Section>
      <Section title="Verlauf" empty="Noch nichts.">
        {past.map((b) => (
          <div key={b.id} className="card flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
            <span>{getProfile(b.profileId)?.displayName} ← {b.clientName} · {new Date(b.start).toLocaleDateString("de-DE")}</span>
            <span className="text-muted">{STATUS_LABELS[b.status]} · Anzahlung {DEPOSIT_LABELS[b.depositState]}</span>
          </div>
        ))}
      </Section>
    </div>
  );
}

function Stat({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div className="card p-4">
      <div className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</div>
      <div className={cn("mt-1 font-serif text-3xl", gold && "text-gold")}>{value}</div>
    </div>
  );
}

function Section({ title, empty, children }: { title: string; empty: string; children: React.ReactNode[] }) {
  return (
    <section>
      <h2 className="mb-3 font-serif text-xl">{title}</h2>
      {children.length ? <div className="space-y-3">{children}</div> : <p className="card p-6 text-center text-sm text-muted">{empty}</p>}
    </section>
  );
}

function Head({ b }: { b: Booking }) {
  const p = getProfile(b.profileId);
  const me = useStore((s) => s.user);
  const intro = me && me.id === b.clientId ? me.clientIntro : undefined;
  const net = b.priceEur * (1 - COMMISSION.booking);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm text-muted">
          für <b className="text-ink">{p?.displayName}</b> · von <b className="text-ink">{b.clientName}</b>{" "}
          <span className="chip !py-0 text-[10px] text-sky-300"><BadgeCheck className="h-3 w-3" /> 18+ geprüft</span>
          <ClientPresence clientId={b.clientId} />
        </div>
        <span className="text-sm">
          <b className="text-gold">{eur(b.priceEur)}</b> <span className="text-xs text-muted">(du erhältst {eur(net)})</span>
        </span>
      </div>
      {intro?.text && (
        <p className="mt-2 rounded-xl bg-base-2 px-3 py-2 text-xs text-ink/80">
          <b>Kundenprofil:</b> {intro.text} <span className="text-muted">· {intro.ageRange} · {intro.languages.join(", ")}</span>
        </p>
      )}
      <div className="mt-2 grid gap-1 text-sm sm:grid-cols-3">
        <span>{OFFER_LABELS[b.offer]} · {b.quantity} × {UNIT_LABELS[b.unit]}</span>
        <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-muted" />{new Date(b.start).toLocaleString("de-DE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
        <span className="flex items-center gap-1.5 truncate"><MapPin className="h-4 w-4 shrink-0 text-muted" />{LOCATION_LABELS[b.locationType]} · {b.locationText}</span>
      </div>
    </>
  );
}

function RequestCard({ b, all }: { b: Booking; all: Booking[] }) {
  const decide = useStore((s) => s.providerDecide);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState(DECLINE_REASONS[0]);
  const conflict = all.some((o) => o.id !== b.id && o.profileId === b.profileId && o.status === "accepted" && overlaps(o, b));

  return (
    <article className="card p-4">
      <Head b={b} />
      <blockquote className="mt-3 rounded-xl bg-base p-3 text-sm italic text-ink/85">„{b.message}“</blockquote>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs text-gold"><Clock className="h-3.5 w-3.5" /> Antwortfrist: noch {timeUntil(b.respondBy)} · Anzahlung {eur(b.depositEur)} reserviert</span>
        {!declining && (
          <div className="flex gap-2">
            <button className="btn btn-ghost !py-1.5 text-red-300" onClick={() => setDeclining(true)}><X className="h-4 w-4" /> Ablehnen</button>
            <button className="btn btn-primary !py-1.5" disabled={conflict} title={conflict ? "Überschneidung mit bestätigtem Termin" : undefined} onClick={() => decide(b.id, true)}>
              <Check className="h-4 w-4" /> Bestätigen
            </button>
          </div>
        )}
      </div>
      {conflict && <p className="mt-2 text-xs text-red-300">Überschneidet sich mit einem bereits bestätigten Termin.</p>}
      {declining && (
        <div className="mt-3 flex flex-wrap gap-2">
          <select className="input max-w-xs" value={reason} onChange={(e) => setReason(e.target.value)}>
            {DECLINE_REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <button className="btn btn-ghost" onClick={() => setDeclining(false)}>Abbrechen</button>
          <button className="btn btn-primary" onClick={() => decide(b.id, false, reason)}>Absage senden</button>
        </div>
      )}
      <p className="mt-2 text-[11px] text-muted">Du entscheidest frei – eine Absage braucht keine Begründung gegenüber der Kund:in und hat keine Nachteile für dein Ranking.</p>
    </article>
  );
}

function UpcomingCard({ b }: { b: Booking }) {
  const cancel = useStore((s) => s.providerCancel);
  const checkIn = useStore((s) => s.providerCheckIn);
  const checkOut = useStore((s) => s.providerCheckOut);
  const sos = useStore((s) => s.providerSOS);
  const blockClient = useStore((s) => s.providerBlockClient);
  const [blockedNow, setBlockedNow] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [sosSent, setSosSent] = useState(false);

  return (
    <article className="card p-4">
      <Head b={b} />
      <blockquote className="mt-3 rounded-xl bg-base p-3 text-sm italic text-ink/85">„{b.message}“</blockquote>

      {/* Sicherheits-Check-in */}
      <div className="mt-3 rounded-xl border border-violet/40 bg-violet/10 p-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-violet-200">Sicherheit</div>
        <p className="mt-1 text-xs text-muted">
          Check-in beim Treffen, Check-out danach. Ohne Check-out bis 30 Min. nach Terminende fragt das Safety-Team bei dir nach und informiert ggf. deinen Notfallkontakt.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {!b.providerCheckIn ? (
            <button className="btn btn-violet !py-1.5" onClick={() => checkIn(b.id)}><LogIn className="h-4 w-4" /> Check-in</button>
          ) : !b.providerCheckOut ? (
            <button className="btn btn-violet !py-1.5" onClick={() => checkOut(b.id)}><LogOut className="h-4 w-4" /> Check-out (alles okay)</button>
          ) : (
            <span className="chip text-emerald-300">✓ Check-out {new Date(b.providerCheckOut).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span>
          )}
          <button
            className="btn !py-1.5 bg-red-600 text-white"
            onClick={() => {
              sos(b.id);
              setSosSent(true);
            }}
          >
            <Siren className="h-4 w-4" /> Stiller Notruf
          </button>
        </div>
        {sosSent && <p className="mt-2 text-xs text-red-300">Alarm ausgelöst: Safety-Team und Notfallkontakt werden informiert. Bei akuter Gefahr: 110.</p>}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-xs text-muted">Anzahlung {eur(b.depositEur)} {DEPOSIT_LABELS[b.depositState]} · Rest {eur(b.priceEur - b.depositEur)} beim Treffen</span>
        <div className="flex gap-2">
          <button className="btn btn-ghost !py-1.5" disabled={blockedNow} onClick={() => { blockClient(b.profileId, b.clientId); setBlockedNow(true); }}>{blockedNow ? "Gesperrt" : "Kund:in sperren"}</button>
          <button className="btn btn-ghost !py-1.5 text-red-300" onClick={() => setCancelOpen(!cancelOpen)}>Absagen</button>
        </div>
      </div>
      {cancelOpen && (
        <div className="mt-3 flex flex-wrap gap-2">
          <input className="input max-w-sm" placeholder="Kurzer Grund (Kund:in erhält volle Erstattung)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="btn btn-primary" disabled={reason.trim().length < 3} onClick={() => cancel(b.id, reason.trim())}>Termin absagen</button>
        </div>
      )}
      <p className="mt-2 text-[11px] text-muted">
        Du kannst jederzeit absagen – deine Sicherheit geht vor. <Link href="/rechtliches/sicherheit" className="underline">Hilfe & Beratung</Link>
      </p>
    </article>
  );
}

/** Online-Status / „zuletzt aktiv“ der Kund:in – nur, wenn sie das nicht in ihren Privatsphäre-Einstellungen verborgen hat */
function ClientPresence({ clientId }: { clientId: string }) {
  const me = useStore((s) => s.user);
  const session = useStore((s) => s.session);
  if (!me || me.id !== clientId || !session) return null; // Produktion: Presence-Daten der Kund:in vom Server
  const privacy = me.privacy ?? { hideOnline: false, hideLastSeen: true, hideFromSearchEngines: true };
  const mins = Math.round((Date.now() - new Date(session.lastActive).getTime()) / 6e4);
  const parts = [privacy.hideOnline ? "" : mins < 5 ? "online" : "", privacy.hideLastSeen ? "" : mins < 5 ? "" : `zuletzt aktiv vor ${mins < 60 ? `${mins} Min.` : `${Math.round(mins / 60)} Std.`}`].filter(Boolean);
  if (!parts.length) return null;
  return <span className="ml-1 text-[11px] text-emerald-700">● {parts.join(" · ")}</span>;
}
