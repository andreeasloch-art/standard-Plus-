"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, BadgeCheck, CalendarDays, CircleAlert, Clock, Lock, MapPin, Minus, Plus, ShieldCheck } from "lucide-react";
import type { Profile } from "@/lib/types";
import { OFFER_LABELS, UNIT_LABELS } from "@/lib/config";
import { BILLING_DESCRIPTOR, PAYMENT_PROVIDERS, type PaymentProviderId } from "@/lib/payments";
import {
  dayState,
  depositRate,
  endOf,
  FREE_CANCEL_HOURS,
  LOCATION_LABELS,
  MIN_LEAD_HOURS,
  quote,
  RESPONSE_HOURS,
  UNIT_HOURS,
  UNIT_MAX_QTY,
  type LocationType,
} from "@/lib/bookings";
import { useStore } from "@/lib/store";
import { cn, eur } from "@/lib/utils";
import { ProfileVisual } from "@/components/ProfileVisual";
import { hoursSummary, withinHours } from "@/lib/trust";

const TIMES = Array.from({ length: 48 }, (_, i) => {
  const m = i * 30; // 00:00 – 23:30 (viele arbeiten bis spät in die Nacht)
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

function locationsFor(offer: string): LocationType[] {
  if (offer === "travel") return ["reiseziel"];
  if (offer === "begleitung") return ["restaurant", "hotel"];
  if (offer === "sugar") return ["restaurant", "hotel", "privat"];
  return ["incall", "hotel", "privat"];
}

export function BookingForm({
  profile,
  initialOffer,
  embedded = false,
  onDone,
}: {
  profile: Profile;
  initialOffer?: string | null;
  embedded?: boolean;
  onDone?: (bookingId: string) => void;
}) {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const blocked = useStore((s) => (profile ? s.blocked.includes(profile.id) : false));
  const requestBooking = useStore((s) => s.requestBooking);

  const bookable = useMemo(() => (profile?.prices ?? []).filter((p) => p.eur > 0), [profile]);
  const initial = Math.max(0, bookable.findIndex((p) => p.offer === initialOffer));
  const [priceIdx, setPriceIdx] = useState(initial);
  const [qty, setQty] = useState(1);
  const [dayOffset, setDayOffset] = useState<number | null>(null);
  const [time, setTime] = useState("20:00");
  const sel = bookable[priceIdx];
  const [locType, setLocType] = useState<LocationType>(locationsFor(sel?.offer ?? "erotik")[0]);
  const [locText, setLocText] = useState(profile?.offers.includes("travel") && sel?.offer === "travel" ? "" : profile?.city ?? "");
  const [message, setMessage] = useState("");
  const [ackNoGos, setAckNoGos] = useState(false);
  const [ackRules, setAckRules] = useState(false);
  const [payProvider, setPayProvider] = useState<PaymentProviderId>("ccbill");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);


  if (!user)
    return (
      <div className="card mx-auto mt-6 max-w-md p-6 text-center">
        <p>Melde dich an, um eine Buchungsanfrage zu senden.</p>
        <Link href={`/anmelden?next=/buchen/${profile.slug}`} className="btn btn-primary mt-4">Anmelden</Link>
      </div>
    );

  if (blocked || bookable.length === 0)
    return (
      <div className="card mx-auto mt-6 max-w-md p-6 text-center text-muted">
        {blocked ? "Dieses Profil ist blockiert." : `${profile.displayName} bietet derzeit keine buchbaren Termine an.`}
        <div><Link href={`/profil/${profile.slug}`} className="btn btn-ghost mt-4">Zum Profil</Link></div>
      </div>
    );

  const q = quote(sel.eur, sel.unit, qty);
  const days = Array.from({ length: 21 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return { i, d, state: dayState(profile, i) };
  });

  const startIso = (() => {
    if (dayOffset === null) return null;
    const d = new Date();
    d.setDate(d.getDate() + dayOffset);
    const [h, m] = time.split(":").map(Number);
    d.setHours(h, m, 0, 0);
    return d.toISOString();
  })();
  const endIso = startIso ? endOf(startIso, sel.unit, qty) : null;
  const inHoursAt = (t: string) => {
    const d = new Date();
    d.setDate(d.getDate() + (dayOffset ?? 0));
    const [hh, mm] = t.split(":").map(Number);
    d.setHours(hh, mm, 0, 0);
    return withinHours(profile, d);
  };
  const tooSoon = startIso ? new Date(startIso).getTime() < Date.now() + MIN_LEAD_HOURS * 3.6e6 : false;

  /** Mehrtägige Buchungen dürfen keine belegten Tage überspannen */
  const spansBlocked = (() => {
    if (dayOffset === null) return false;
    const spanDays = Math.ceil((UNIT_HOURS[sel.unit] * qty) / 24);
    for (let k = 0; k < Math.min(spanDays, 30); k++) if (dayState(profile, dayOffset + k) === "belegt") return true;
    return false;
  })();

  const chooseOffer = (i: number) => {
    setPriceIdx(i);
    setQty(1);
    const locs = locationsFor(bookable[i].offer);
    setLocType(locs[0]);
    if (bookable[i].offer === "travel") setLocText("");
  };

  const submit = async () => {
    setError("");
    if (!startIso) return setError("Bitte Datum wählen.");
    if (tooSoon) return setError(`Der Termin muss mindestens ${MIN_LEAD_HOURS} Stunden in der Zukunft liegen.`);
    if (spansBlocked) return setError("Im gewählten Zeitraum ist ein Tag bereits belegt.");
    if (locText.trim().length < 2) return setError(sel.offer === "travel" ? "Bitte Reiseziel angeben." : "Bitte Stadt bzw. Hotel angeben.");
    if (message.trim().length < 20) return setError("Bitte stell dich kurz vor (mind. 20 Zeichen) – das erhöht die Chance auf eine Zusage.");
    if (!ackNoGos || !ackRules) return setError("Bitte die Bestätigungen setzen.");
    setBusy(true);
    try {
      const res = await fetch("/api/bookings/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: payProvider, eur: q.deposit }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? "Zahlung fehlgeschlagen");
      const r = requestBooking({
        profileId: profile.id,
        offer: sel.offer,
        unit: sel.unit,
        unitPrice: sel.eur,
        quantity: qty,
        start: startIso,
        locationType: locType,
        locationText: locText.trim(),
        message: message.trim(),
      });
      if (!r.ok) throw new Error(r.error);
      if (onDone) onDone(r.id);
      else router.push(`/buchungen?neu=${r.id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className={embedded ? "" : "mx-auto max-w-5xl"}>
      {!embedded && (<>
      <Link href={`/profil/${profile.slug}`} className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Zurück zu {profile.displayName}
      </Link>
      <h1 className="font-serif text-3xl sm:text-4xl">Treffen anfragen</h1>
      <p className="mt-1 text-sm text-muted">
        {profile.displayName} bestätigt oder lehnt innerhalb von {RESPONSE_HOURS} Std. ab. Die Anzahlung wird bis dahin nur reserviert.
      </p>
      </>)}

      <div className={cn("grid grid-cols-1 gap-6", embedded ? "gap-4" : "mt-6 lg:grid-cols-[minmax(0,1fr)_340px]")}>
        <div className="min-w-0 space-y-5">
          {/* 1 Angebot */}
          <Section n={1} title="Angebot & Dauer">
            <div className="grid gap-2 sm:grid-cols-2">
              {bookable.map((p, i) => (
                <button
                  key={`${p.offer}-${p.unit}`}
                  onClick={() => chooseOffer(i)}
                  className={cn("rounded-xl border p-3 text-left transition", i === priceIdx ? "border-magenta bg-magenta/10" : "border-line hover:border-ink/20")}
                >
                  <div className="text-xs text-muted">{OFFER_LABELS[p.offer]}</div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-semibold">{UNIT_LABELS[p.unit]}</span>
                    <span className="font-semibold text-gold">{eur(p.eur)}</span>
                  </div>
                </button>
              ))}
            </div>
            {UNIT_MAX_QTY[sel.unit] > 1 && (
              <div className="mt-4 flex items-center gap-3">
                <span className="text-sm text-muted">Anzahl ({UNIT_LABELS[sel.unit]}):</span>
                <button className="btn btn-ghost !p-2" onClick={() => setQty((x) => Math.max(1, x - 1))} aria-label="Weniger"><Minus className="h-4 w-4" /></button>
                <span className="w-6 text-center text-lg font-semibold">{qty}</span>
                <button className="btn btn-ghost !p-2" onClick={() => setQty((x) => Math.min(UNIT_MAX_QTY[sel.unit], x + 1))} aria-label="Mehr"><Plus className="h-4 w-4" /></button>
              </div>
            )}
          </Section>

          {/* 2 Datum */}
          <Section n={2} title="Datum & Uhrzeit">
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {days.map(({ i, d, state }) => (
                <button
                  key={i}
                  disabled={state === "belegt"}
                  onClick={() => setDayOffset(i)}
                  className={cn(
                    "w-14 shrink-0 rounded-xl border p-2 text-center text-xs transition",
                    dayOffset === i ? "border-magenta bg-magenta text-white" : state === "frei" ? "border-line bg-emerald-500/10 text-emerald-200 hover:border-emerald-400/60" : state === "reise" ? "border-line bg-violet/15 text-violet-200" : "border-transparent bg-ink/5 text-muted line-through opacity-50",
                  )}
                  aria-label={`${d.toLocaleDateString("de-DE")} ${state}`}
                >
                  <div className="text-[10px] uppercase">{d.toLocaleDateString("de-DE", { weekday: "short" })}</div>
                  <div className="text-lg font-semibold">{d.getDate()}</div>
                  <div className="text-[9px]">{d.toLocaleDateString("de-DE", { month: "short" })}</div>
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted" /> Beginn
                <select className="input !w-28" value={time} onChange={(e) => setTime(e.target.value)}>
                  {TIMES.map((t) => <option key={t} value={t}>{t}{dayOffset !== null && !inHoursAt(t) ? " · außerhalb" : ""}</option>)}
                </select>
              </label>
              {startIso && endIso && (
                <span className="text-sm text-muted">
                  bis {new Date(endIso).toLocaleString("de-DE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                </span>
              )}
            </div>
            {tooSoon && <Warn>Frühestens {MIN_LEAD_HOURS} Stunden ab jetzt buchbar.</Warn>}
            {startIso && !tooSoon && !withinHours(profile, new Date(startIso)) && (
              <p className="mt-2 rounded-xl bg-champagne/15 px-3 py-2 text-xs text-ink">
                Außerhalb von {profile.displayName}s Arbeitszeiten ({hoursSummary(profile)}). Du kannst trotzdem anfragen – eine Zusage ist dann weniger wahrscheinlich.
              </p>
            )}
            {spansBlocked && <Warn>Der Zeitraum überschneidet sich mit einem belegten Tag.</Warn>}
          </Section>

          {/* 3 Ort */}
          <Section n={3} title="Treffpunkt">
            <div className="flex flex-wrap gap-2">
              {locationsFor(sel.offer).map((l) => (
                <button key={l} onClick={() => setLocType(l)} className={cn("chip !px-3 !py-1.5 !text-sm", locType === l && "!border-magenta !bg-magenta/15 text-magenta")}>
                  {LOCATION_LABELS[l]}
                </button>
              ))}
            </div>
            <div className="mt-3">
              <label className="label" htmlFor="loc">{sel.offer === "travel" ? "Reiseziel" : "Stadt / Hotel / Restaurant"}</label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input id="loc" className="input !pl-9" value={locText} onChange={(e) => setLocText(e.target.value)} placeholder={sel.offer === "travel" ? "z. B. Mailand, Côte d'Azur" : "z. B. Hotel Adlon, Berlin"} maxLength={120} />
              </div>
              <p className="mt-1.5 text-[11px] text-muted">Keine genaue Privatadresse angeben – Details stimmt ihr nach der Bestätigung im Chat ab.</p>
            </div>
          </Section>

          {/* 4 Nachricht */}
          <Section n={4} title="Persönliche Nachricht">
            <textarea
              className="input min-h-28"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={1000}
              placeholder={`Stell dich ${profile.displayName} kurz vor: Wer bist du, was wünschst du dir, gibt es einen Anlass?`}
            />
            <div className="mt-1 text-right text-[11px] text-muted">{message.trim().length}/1000</div>
            <div className="mt-3 rounded-xl border border-line p-3 text-sm">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">No-Gos von {profile.displayName}</div>
              <div className="flex flex-wrap gap-1.5">
                {profile.noGos.map((n) => <span key={n} className="chip !bg-red-500/10 text-red-300">✕ {n}</span>)}
              </div>
              <label className="mt-3 flex items-start gap-2">
                <input type="checkbox" className="mt-0.5 accent-magenta" checked={ackNoGos} onChange={(e) => setAckNoGos(e.target.checked)} />
                Ich respektiere diese Grenzen. Ein „Nein“ gilt auch während des Treffens.
              </label>
            </div>
            <label className="mt-3 flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-0.5 accent-magenta" checked={ackRules} onChange={(e) => setAckRules(e.target.checked)} />
              <span>
                Ich buche für mich selbst und akzeptiere die Stornoregeln: kostenlos bis {FREE_CANCEL_HOURS} Std. vor Beginn, danach wird die Anzahlung einbehalten. Sagt {profile.displayName} ab, wird sie voll erstattet.
              </span>
            </label>
          </Section>
        </div>

        {/* Zusammenfassung */}
        <aside className={embedded ? "" : "lg:sticky lg:top-[5.5rem] lg:self-start"}>
          <div className={cn("card overflow-hidden", profile.vip && "vip-frame")}>
            <div className="flex items-center gap-3 border-b border-line p-4">
              <ProfileVisual profile={profile} className="h-14 w-14 shrink-0 rounded-full" />
              <div>
                <div className="flex items-center gap-1 font-serif text-xl">
                  {profile.displayName} {profile.verified && <BadgeCheck className="h-4 w-4 text-sky-400" />}
                </div>
                <div className="text-xs text-muted">{profile.city} · {OFFER_LABELS[sel.offer]}</div>
              </div>
            </div>
            <dl className="space-y-2 p-4 text-sm">
              <Row k={`${qty} × ${UNIT_LABELS[sel.unit]}`} v={eur(q.total)} />
              {startIso && (
                <Row k={<><CalendarDays className="mr-1 inline h-3.5 w-3.5" />Termin</>} v={new Date(startIso).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} />
              )}
              <div className="my-2 border-t border-line" />
              <Row k={<span className="font-semibold text-ink">Anzahlung jetzt ({Math.round(depositRate(sel.unit) * 100)} %)</span>} v={<span className="text-lg font-bold text-gold">{eur(q.deposit)}</span>} />
              <Row k="Rest beim Treffen" v={eur(q.rest)} />
            </dl>
            <div className="border-t border-line p-4">
              <span className="label">Anzahlung über</span>
              <div className="flex gap-1.5">
                {PAYMENT_PROVIDERS.map((p) => (
                  <button key={p.id} onClick={() => setPayProvider(p.id)} className={cn("btn flex-1 !px-1 !py-2 !text-xs", payProvider === p.id ? "btn-violet" : "btn-ghost")}>{p.name}</button>
                ))}
              </div>
              {error && (
                <p className="mt-3 flex items-start gap-1.5 text-sm text-red-400" role="alert"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" /> {error}</p>
              )}
              <button className="btn btn-primary mt-3 w-full" onClick={submit} disabled={busy}>
                <Lock className="h-4 w-4" /> {busy ? "Wird reserviert …" : `Anfrage senden · ${eur(q.deposit)} reservieren`}
              </button>
              <ul className="mt-3 space-y-1.5 text-[11px] text-muted">
                <li className="flex gap-1.5"><ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> Nur reserviert – Einzug erst bei Bestätigung</li>
                <li className="flex gap-1.5"><ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> Treuhänderisch bis nach dem Termin</li>
                <li className="flex gap-1.5"><ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" /> Diskret: „{BILLING_DESCRIPTOR}“ auf dem Kontoauszug</li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="card p-5">
      <h2 className="mb-4 flex items-center gap-2 font-serif text-xl">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-magenta/15 font-sans text-sm font-bold text-magenta">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ k, v }: { k: React.ReactNode; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right">{v}</dd>
    </div>
  );
}

function Warn({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 flex items-center gap-1.5 text-sm text-gold"><CircleAlert className="h-4 w-4" /> {children}</p>;
}
