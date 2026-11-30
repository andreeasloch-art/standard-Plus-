"use client";

import Link from "next/link";
import { Bell, BellRing, CalendarDays, Gift, Heart, Lock, PackageCheck, Plane, ShieldCheck, Star, Ticket, Users } from "lucide-react";
import { DEMO_TOURS, duoPartnerOf, postsOf, scheduleOf, tourLabel, wishlistOf } from "@/lib/extras";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { cn, eur } from "@/lib/utils";
import type { Profile } from "@/lib/types";
import { ProfileVisual } from "../ProfileVisual";
import { TipButton } from "../tips/Tips";
import { LoginHint } from "../LoginHint";

const ago = (iso: string) => {
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 3.6e6);
  return h < 24 ? `vor ${Math.max(1, h)} Std.` : `vor ${Math.round(h / 24)} Tg.`;
};

/* ───────────── Beiträge (mit Umfragen) ───────────── */
export function PostsFeed({ profile, subscribed }: { profile: Profile; subscribed: boolean }) {
  const user = useStore((s) => s.user);
  const liked = useStore((s) => s.likedPosts);
  const toggleLike = useStore((s) => s.toggleLikePost);
  const pollVotes = useStore((s) => s.pollVotes);
  const votePoll = useStore((s) => s.votePoll);
  const open = useUI((s) => s.open);
  const wm = user ? `harem24 · ${user.username}` : "harem24.com";

  return (
    <div className="space-y-4">
      <h3 className="font-serif text-lg">Beiträge</h3>
      {postsOf(profile).map((p) => {
        const locked = p.locked && !subscribed;
        const myVote = pollVotes[p.id];
        return (
          <article key={p.id} className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="flex items-center gap-2.5 px-4 pt-3">
              <ProfileVisual profile={profile} className="h-8 w-8 rounded-full" />
              <span className="text-sm font-semibold">{profile.displayName}</span>
              <span className="text-xs text-muted">· {ago(p.at)}</span>
            </div>
            <p className="px-4 py-2 text-sm">{p.text}</p>
            {!p.poll && (
              <div className="relative">
                <ProfileVisual profile={profile} variant={p.variant} blurred={locked} className="aspect-[4/3] w-full" watermark={locked ? undefined : wm} />
                {locked && (
                  <button onClick={() => open({ t: "subscribe", id: profile.id })} className="absolute inset-0 grid place-items-center bg-white/20">
                    <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold shadow"><Lock className="h-4 w-4 text-gold" /> Mit Abo freischalten</span>
                  </button>
                )}
              </div>
            )}
            {p.poll && (
              <div className="space-y-2 px-4 pb-2">
                <div className="text-sm font-semibold">📊 {p.poll.question}</div>
                {p.poll.options.map((o, i) => (
                  <button
                    key={o}
                    disabled={myVote !== undefined || !user}
                    onClick={() => votePoll(p.id, i)}
                    className={cn("flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition", myVote === i ? "border-magenta bg-magenta/5 text-magenta" : "border-line enabled:hover:border-magenta/60")}
                  >
                    {o} {myVote === i && <span className="text-xs">✓ deine Stimme</span>}
                  </button>
                ))}
                <p className="text-[11px] text-muted">{myVote !== undefined ? "Ergebnis wird angezeigt, sobald die Umfrage endet." : user ? "Eine Stimme pro Person." : "Anmelden zum Abstimmen."}</p>
              </div>
            )}
            <div className="flex items-center gap-2 px-4 py-2.5">
              <button onClick={() => user && toggleLike(p.id)} className={cn("flex items-center gap-1 text-sm", liked.includes(p.id) ? "text-magenta" : "text-muted hover:text-ink")} aria-pressed={liked.includes(p.id)}>
                <Heart className={cn("h-4 w-4", liked.includes(p.id) && "fill-magenta")} /> Gefällt mir
              </button>
              <span className="flex-1" />
              <TipButton profileId={profile.id} context="beitrag" label="Trinkgeld" className="!px-3 !py-1.5 !text-xs" />
            </div>
          </article>
        );
      })}
    </div>
  );
}

/* ───────────── Sendeplan ───────────── */
export function ScheduleTab({ profile }: { profile: Profile }) {
  const user = useStore((s) => s.user);
  const reminders = useStore((s) => s.reminders);
  const toggleReminder = useStore((s) => s.toggleReminder);
  const tickets = useStore((s) => s.tickets);
  const buyTicket = useStore((s) => s.buyTicket);
  const fav = useStore((s) => s.favorites.includes(profile.id));
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const open = useUI((s) => s.open);
  const slots = scheduleOf(profile);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-2xl bg-base-2 p-3 text-sm">
        <span>{fav ? "Du wirst benachrichtigt, sobald sie live geht." : "Favorisieren und Push erhalten, wenn sie live geht."}</span>
        <button onClick={() => toggleFavorite(profile.id)} className={cn("btn !py-1.5", fav ? "btn-ghost" : "btn-primary")}>
          <Heart className={cn("h-4 w-4", fav && "fill-magenta text-magenta")} /> {fav ? "Favorit" : "Favorisieren"}
        </button>
      </div>
      {slots.map((s) => {
        const start = new Date(s.start);
        const reminded = reminders.includes(s.id);
        const hasTicket = tickets.includes(s.id);
        return (
          <div key={s.id} className={cn("flex items-center gap-3 rounded-2xl border p-3", s.kind === "ticket" ? "border-champagne/60 bg-champagne/5" : "border-line")}>
            <div className="w-14 shrink-0 rounded-xl bg-white p-1.5 text-center ring-1 ring-line">
              <div className="text-[10px] uppercase text-muted">{start.toLocaleDateString("de-DE", { weekday: "short" })}</div>
              <div className="text-lg font-bold leading-none">{start.getDate()}</div>
              <div className="text-[10px] text-muted">{start.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</div>
            </div>
            <div className="min-w-0 flex-1">
              <b className="flex items-center gap-1.5 text-sm">{s.kind === "ticket" && <Ticket className="h-4 w-4 text-gold" />} {s.title}</b>
              <span className="text-xs text-muted">{s.kind === "ticket" ? `Ticket-Show · Eintritt ${s.ticketTokens} Tokens` : "Free-Chat · Trinkgeld willkommen"}</span>
            </div>
            {s.kind === "ticket" &&
              (hasTicket ? (
                <span className="chip text-emerald-300">Ticket ✓</span>
              ) : (
                <button className="btn btn-gold !px-3 !py-1.5 !text-xs" onClick={() => (user ? buyTicket(s.id, profile.id, s.ticketTokens!, s.title) : open({ t: "wallet" }))}>
                  Ticket {s.ticketTokens} T
                </button>
              ))}
            <button onClick={() => toggleReminder(s.id)} aria-pressed={reminded} aria-label="Erinnern" className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full", reminded ? "bg-magenta text-white" : "bg-ink/5 text-muted hover:text-ink")}>
              {reminded ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
            </button>
          </div>
        );
      })}
    </div>
  );
}

/* ───────────── Bewertungen ───────────── */
export function ReviewsTab({ profile }: { profile: Profile }) {
  const userReviews = useStore((s) => s.userReviews);
  const bookings = useStore((s) => s.bookings);
  const reviews = [...userReviews.filter((r) => r.profileId === profile.id), ...profile.reviews];
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  const canReview = bookings.some((b) => b.profileId === profile.id && b.status === "completed" && !b.reviewed);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 rounded-2xl bg-base-2 p-4">
        <div className="text-center">
          <div className="font-serif text-4xl">{reviews.length ? avg.toFixed(1) : "–"}</div>
          <div className="text-gold">{"★".repeat(Math.round(avg))}<span className="text-line">{"★".repeat(5 - Math.round(avg))}</span></div>
        </div>
        <p className="flex-1 text-sm text-muted">
          <ShieldCheck className="mr-1 inline h-4 w-4 text-emerald-400" />
          Bewerten kann nur, wer einen Termin über Harem24 gebucht und bezahlt hat. So sind alle Bewertungen echt.
        </p>
      </div>
      {canReview && (
        <Link href="/buchungen" className="btn btn-primary w-full"><Star className="h-4 w-4" /> Deinen Termin bewerten</Link>
      )}
      {reviews.length === 0 && <p className="py-8 text-center text-muted">Noch keine Bewertungen.</p>}
      {reviews.map((r) => (
        <div key={r.id} className="rounded-2xl border border-line p-4 text-sm">
          <div className="flex justify-between"><b>{r.author}</b><span className="text-gold">{"★".repeat(r.rating)}</span></div>
          <p className="mt-1 text-ink/80">{r.text}</p>
          <p className="mt-1.5 text-[11px] text-muted">{new Date(r.date).toLocaleDateString("de-DE")} · {r.verifiedBooking ? "✓ Bezahlte Buchung über Harem24" : "Bestandsbewertung (Demo)"}</p>
        </div>
      ))}
    </div>
  );
}

/* ───────────── Wunschliste ───────────── */
export function WishlistTab({ profile }: { profile: Profile }) {
  const user = useStore((s) => s.user);
  const gifts = useStore((s) => s.gifts);
  const giftWish = useStore((s) => s.giftWish);
  if (!user) return <LoginHint text="Melde dich an, um etwas von der Wunschliste zu schenken." />;
  return (
    <div className="space-y-3">
      {wishlistOf(profile).map((w) => {
        const given = gifts.some((g) => g.wishId === w.id);
        return (
          <div key={w.id} className="flex items-center gap-3 rounded-2xl border border-line p-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-base-2 text-2xl">{w.emoji}</span>
            <span className="min-w-0 flex-1">
              <b className="block text-sm">{w.title}</b>
              <span className="text-xs text-muted">{eur(w.eur)} · {Math.round(w.eur * 10)} Tokens</span>
            </span>
            {given ? (
              <span className="chip text-emerald-300">Geschenkt ♥</span>
            ) : (
              <button className="btn btn-primary !px-3 !py-1.5 !text-xs" onClick={() => giftWish(profile.id, w.id, w.eur, w.title)}>
                <Gift className="h-4 w-4" /> Schenken
              </button>
            )}
          </div>
        );
      })}
      <p className="flex gap-2 rounded-2xl bg-base-2 p-3 text-xs text-muted">
        <PackageCheck className="h-4 w-4 shrink-0 text-magenta" />
        Geschenke kauft Harem24 und versendet sie anonym. {profile.displayName} gibt ihre Adresse nur an uns – du siehst sie nie, sie sieht deine nie.
      </p>
    </div>
  );
}

/* ───────────── City-Tours & Duo (unter „Über mich“) ───────────── */
export function ToursAndDuo({ profile }: { profile: Profile }) {
  const open = useUI((s) => s.open);
  const tours = DEMO_TOURS.filter((t) => t.profileId === profile.id && new Date(t.to).getTime() >= Date.now() - 864e5);
  const duo = duoPartnerOf(profile.id);
  if (!tours.length && !duo) return null;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {tours.map((t) => (
        <div key={t.id} className="flex items-center gap-3 rounded-2xl bg-violet/5 p-3 text-sm">
          <Plane className="h-5 w-5 text-violet" />
          <span><b className="block">Auf Tour</b>{tourLabel(t)}</span>
        </div>
      ))}
      {duo && (
        <button onClick={() => open({ t: "profile", id: duo.id })} className="flex items-center gap-3 rounded-2xl bg-magenta/5 p-3 text-left text-sm hover:bg-magenta/10">
          <ProfileVisual profile={duo} className="h-10 w-10 rounded-full" />
          <span className="flex-1"><b className="flex items-center gap-1"><Users className="h-4 w-4 text-magenta" /> Duo mit {duo.displayName}</b><span className="text-xs text-muted">Gemeinsam buchbar – Anfrage über „Escort & Termin“</span></span>
          <CalendarDays className="h-4 w-4 text-muted" />
        </button>
      )}
    </div>
  );
}
