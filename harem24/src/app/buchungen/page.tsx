"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, Clock, MapPin, MessageCircle, Star } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { OFFER_LABELS, UNIT_LABELS } from "@/lib/config";
import {
  clientCancelRefund,
  DEPOSIT_LABELS,
  FREE_CANCEL_HOURS,
  isActive,
  LOCATION_LABELS,
  STATUS_LABELS,
  type Booking,
} from "@/lib/bookings";
import { useStore } from "@/lib/store";
import { cn, eur, timeUntil } from "@/lib/utils";
import { ProfileVisual } from "@/components/ProfileVisual";

export default function Page() {
  return (
    <Suspense>
      <Bookings />
    </Suspense>
  );
}

function Bookings() {
  const fresh = useSearchParams().get("neu");
  const user = useStore((s) => s.user);
  const bookings = useStore((s) => s.bookings);
  const payments = useStore((s) => s.payments);
  const sweep = useStore((s) => s.sweepBookings);
  const [tab, setTab] = useState<"aktiv" | "vergangen">("aktiv");

  useEffect(() => {
    sweep();
    const t = setInterval(sweep, 30_000);
    return () => clearInterval(t);
  }, [sweep]);

  if (!user)
    return (
      <div className="card mx-auto mt-6 max-w-md p-6 text-center">
        <Link href="/anmelden?next=/buchungen" className="btn btn-primary">Anmelden</Link>
      </div>
    );

  const mine = bookings.filter((b) => b.clientId === user.id);
  const list = mine
    .filter((b) => (tab === "aktiv" ? isActive(b) : !isActive(b)))
    .sort((a, b) => (tab === "aktiv" ? +new Date(a.start) - +new Date(b.start) : +new Date(b.start) - +new Date(a.start)));
  const held = mine.filter((b) => b.depositState === "authorized" || b.depositState === "captured").reduce((a, b) => a + b.depositEur, 0);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl">Meine Buchungen</h1>
          <p className="text-sm text-muted">Anzahlungen aktuell reserviert/hinterlegt: <b className="text-gold">{eur(held)}</b></p>
        </div>
        <div className="flex rounded-full bg-ink/5 p-1">
          {(["aktiv", "vergangen"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cn("rounded-full px-4 py-1.5 text-sm font-semibold capitalize", tab === t ? "bg-ink text-base-2" : "text-muted")}>
              {t}
            </button>
          ))}
        </div>
      </div>

      {fresh && mine.some((b) => b.id === fresh && b.status === "requested") && (
        <div className="card flex items-center gap-3 border-emerald-500/40 bg-emerald-500/10 p-4 text-sm">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
          Anfrage gesendet! Du wirst benachrichtigt, sobald die Anbieterin antwortet. Bis dahin ist deine Anzahlung nur reserviert.
        </div>
      )}

      {tab === "aktiv" && mine.some((b) => b.status === "completed" && !b.reviewed) && (
        <button onClick={() => setTab("vergangen")} className="card flex w-full items-center gap-3 border-champagne/60 bg-champagne/10 p-4 text-left text-sm">
          <Star className="h-5 w-5 shrink-0 text-gold" />
          <span className="flex-1">Dein Treffen ist abgeschlossen. Magst du eine Bewertung schreiben? Sie wird als „Verifizierte Buchung“ markiert.</span>
          <span className="font-semibold text-magenta">Bewerten →</span>
        </button>
      )}

      {list.length === 0 ? (
        <div className="card p-10 text-center text-muted">
          {tab === "aktiv" ? "Keine offenen Buchungen." : "Noch keine vergangenen Buchungen."}
          <div><Link href="/" onClick={() => useStore.getState().setHomeFilters({ kind: "escort", category: "" })} className="btn btn-primary mt-4">Escorts entdecken</Link></div>
        </div>
      ) : (
        <div className="space-y-3">
          {list.map((b) => <BookingCard key={b.id} b={b} highlight={b.id === fresh} />)}
        </div>
      )}

      {payments.length > 0 && (
        <details className="card p-4 text-sm">
          <summary className="cursor-pointer font-semibold">Zahlungsverlauf (Anzahlungen)</summary>
          <ul className="mt-3 space-y-1.5">
            {payments.map((p) => (
              <li key={p.id} className="flex justify-between gap-3">
                <span className="text-muted">{new Date(p.at).toLocaleDateString("de-DE")} · {p.label}</span>
                <span className={p.eur > 0 ? "text-emerald-400" : ""}>{p.eur > 0 ? "+" : ""}{eur(p.eur)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function BookingCard({ b, highlight }: { b: Booking; highlight?: boolean }) {
  const router = useRouter();
  const p = getProfile(b.profileId);
  const withdraw = useStore((s) => s.withdrawBooking);
  const cancel = useStore((s) => s.cancelBookingByClient);
  const complete = useStore((s) => s.completeBooking);
  const ensureConversation = useStore((s) => s.ensureConversation);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!p) return null;

  const started = new Date(b.start).getTime() <= Date.now();
  const refund = clientCancelRefund(b);
  const statusColor: Record<string, string> = {
    requested: "text-gold !bg-gold/15",
    accepted: "text-emerald-300 !bg-emerald-500/15",
    completed: "text-sky-300 !bg-sky-400/15",
  };

  return (
    <article className={cn("card overflow-hidden", highlight && "ring-2 ring-magenta")}>
      <div className="flex gap-4 p-4">
        <Link href={`/profil/${p.slug}`} className="shrink-0">
          <ProfileVisual profile={p} className="h-20 w-16 rounded-xl sm:h-24 sm:w-20" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-serif text-xl">{p.displayName}</h2>
            <span className={cn("chip", statusColor[b.status] ?? "text-muted")}>{STATUS_LABELS[b.status]}</span>
          </div>
          <p className="text-sm text-muted">
            {OFFER_LABELS[b.offer]} · {b.quantity} × {UNIT_LABELS[b.unit]}
          </p>
          <div className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
            <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-muted" />{new Date(b.start).toLocaleString("de-DE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            <span className="flex items-center gap-1.5 truncate"><MapPin className="h-4 w-4 shrink-0 text-muted" />{LOCATION_LABELS[b.locationType]} · {b.locationText}</span>
          </div>
          {b.status === "requested" && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-gold"><Clock className="h-3.5 w-3.5" /> Antwort spätestens in {timeUntil(b.respondBy)}</p>
          )}
          {b.status === "accepted" && !started && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-300"><Clock className="h-3.5 w-3.5" /> Noch {timeUntil(b.start)}</p>
          )}
          {b.declineReason && <p className="mt-2 text-xs text-muted">„{b.declineReason}“</p>}
          {b.cancelReason && <p className="mt-2 text-xs text-muted">Grund: „{b.cancelReason}“</p>}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-base-3/40 px-4 py-3 text-sm">
        <span>
          <span className="text-muted">Gesamt</span> <b>{eur(b.priceEur)}</b>
          <span className="mx-2 text-muted">·</span>
          <span className="text-muted">Anzahlung</span> <b className="text-gold">{eur(b.depositEur)}</b>{" "}
          <span className="text-xs text-muted">({DEPOSIT_LABELS[b.depositState]})</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {(b.status === "accepted" || b.status === "requested") && (
            <button className="btn btn-ghost !py-1.5" onClick={() => router.push(`/chat/${ensureConversation(b.profileId)}`)}>
              <MessageCircle className="h-4 w-4" /> Chat
            </button>
          )}
          {b.status === "requested" && <button className="btn btn-ghost !py-1.5" onClick={() => withdraw(b.id)}>Zurückziehen</button>}
          {b.status === "accepted" && !started && <button className="btn btn-ghost !py-1.5 text-red-300" onClick={() => setCancelOpen(!cancelOpen)}>Stornieren</button>}
          {b.status === "accepted" && started && <button className="btn btn-primary !py-1.5" onClick={() => complete(b.id)}>Treffen hat stattgefunden</button>}
        </div>
      </div>

      {cancelOpen && (
        <div className="space-y-2 border-t border-line p-4 text-sm">
          <p className={refund.free ? "text-emerald-300" : "text-gold"}>
            {refund.free
              ? `Kostenlose Stornierung – du erhältst ${eur(refund.refund)} zurück.`
              : `Weniger als ${FREE_CANCEL_HOURS} Std. vor Beginn: Die Anzahlung von ${eur(b.depositEur)} wird als Ausfallentschädigung einbehalten.`}
          </p>
          <input className="input" placeholder="Grund (wird der Anbieterin angezeigt)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button className="btn btn-primary" disabled={reason.trim().length < 3} onClick={() => cancel(b.id, reason.trim())}>Stornierung bestätigen</button>
        </div>
      )}

      {b.status === "completed" && !b.reviewed && <ReviewForm bookingId={b.id} name={p.displayName} />}
      {b.status === "completed" && b.reviewed && <p className="border-t border-line px-4 py-3 text-xs text-muted">✓ Danke für deine Bewertung (als „Verifizierte Buchung“ markiert).</p>}
    </article>
  );
}

function ReviewForm({ bookingId, name }: { bookingId: string; name: string }) {
  const addReview = useStore((s) => s.addReview);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState("");
  return (
    <div className="space-y-2 border-t border-line p-4">
      <p className="text-sm font-semibold">Wie war dein Treffen mit {name}?</p>
      <div className="flex gap-1" role="radiogroup" aria-label="Sterne">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => setRating(n)} aria-label={`${n} Sterne`} aria-checked={rating === n} role="radio">
            <Star className={cn("h-6 w-6", n <= rating ? "fill-gold text-gold" : "text-ink/20")} />
          </button>
        ))}
      </div>
      <textarea className="input min-h-20" placeholder="Respektvoll & ohne intime Details – Bewertungen sind öffentlich." value={text} onChange={(e) => setText(e.target.value)} maxLength={600} />
      <button className="btn btn-gold" disabled={text.trim().length < 10} onClick={() => addReview(bookingId, rating, text.trim())}>Bewertung veröffentlichen</button>
    </div>
  );
}
