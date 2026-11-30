"use client";

import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BadgeCheck,
  CalendarDays,
  Crown,
  Flag,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  Play,
  Radio,
  Ban,
  Star,
  Video,
} from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { dayState } from "@/lib/bookings";
import { OFFER_LABELS, UNIT_LABELS } from "@/lib/config";
import { useStore } from "@/lib/store";
import { cn, eur } from "@/lib/utils";
import { ProfileVisual } from "@/components/ProfileVisual";
import { StatusBadge } from "@/components/StatusBadge";
import { ReportDialog } from "@/components/ReportDialog";

export default function ProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const profile = getProfile(slug);
  const router = useRouter();
  const user = useStore((s) => s.user);
  const fav = useStore((s) => (profile ? s.favorites.includes(profile.id) : false));
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const ensureConversation = useStore((s) => s.ensureConversation);
  const blocked = useStore((s) => (profile ? s.blocked.includes(profile.id) : false));
  const block = useStore((s) => s.block);
  const unblock = useStore((s) => s.unblock);
  const userReviews = useStore((s) => s.userReviews);
  const [reportOpen, setReportOpen] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);

  if (!profile) notFound();
  const watermark = user ? `harem24 · ${user.username}` : "harem24.com";
  const reviews = [...userReviews.filter((r) => r.profileId === profile.id), ...profile.reviews];
  const avg = reviews.reduce((a, r) => a + r.rating, 0) / reviews.length;

  const startChat = () => {
    if (!user) return router.push(`/anmelden?next=/profil/${profile.slug}`);
    const id = ensureConversation(profile.id);
    router.push(`/chat/${id}`);
  };

  return (
    <div className="space-y-6">
      {/* Kopfbereich */}
      <section className="grid gap-5 md:grid-cols-[minmax(0,380px)_1fr]">
        <div data-theme="dark" className={cn("relative self-start overflow-hidden rounded-3xl", profile.vip ? "vip-frame" : "ring-1 ring-line")}>
          <ProfileVisual profile={profile} className="aspect-[3/4] w-full" watermark={watermark} animated={profile.status === "live"} />
          <div className="absolute left-3 top-3">
            <StatusBadge profile={profile} />
          </div>
          {profile.status === "live" && (
            <div className="absolute inset-x-3 bottom-3 glass flex items-center justify-between rounded-2xl p-3">
              <span className="text-sm">
                <Radio className="mr-1 inline h-4 w-4 text-magenta" />
                {profile.viewers} Zuschauer
              </span>
              <button className="btn btn-violet !py-2" disabled title="Cam-Streaming folgt in Ausbaustufe 2">
                <Play className="h-4 w-4" /> Zuschauen
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-4xl sm:text-5xl">{profile.displayName}</h1>
              <span className="text-2xl text-muted">{profile.age}</span>
              {profile.verified && (
                <span className="chip !border-sky-400/40 !bg-sky-400/15 text-sky-300">
                  <BadgeCheck className="h-3.5 w-3.5" /> Verifiziert
                </span>
              )}
              {profile.vip && (
                <span className="chip !border-gold/50 !bg-gold/15 text-gold">
                  <Crown className="h-3.5 w-3.5" /> VIP
                </span>
              )}
              <span className="chip text-muted">Demo-Profil</span>
            </div>
            <p className="mt-1 flex items-center gap-1 text-muted">
              <MapPin className="h-4 w-4" /> {profile.city}, {profile.region}
              <span className="mx-2">·</span>
              <Star className="h-4 w-4 fill-gold text-gold" /> {avg.toFixed(1)} ({reviews.length})
            </p>
            <p className="mt-3 font-serif text-xl italic text-ink/90">„{profile.headline}“</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {profile.offers.map((o) => (
              <span key={o} className="chip !border-magenta/30 !bg-magenta/10">{OFFER_LABELS[o]}</span>
            ))}
            {profile.languages.map((l) => (
              <span key={l} className="chip text-muted">{l}</span>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <button className="btn btn-primary" onClick={startChat} disabled={blocked}>
              <MessageCircle className="h-4 w-4" /> Chat
              <span className="text-xs font-normal opacity-80">
                {profile.chatPricing.mode === "free"
                  ? "kostenlos"
                  : profile.chatPricing.mode === "per_message"
                    ? `${profile.chatPricing.tokens} T/Nachricht`
                    : `${profile.chatPricing.tokens} T/Min`}
              </span>
            </button>
            {profile.prices.some((x) => x.eur > 0) && (
              <Link href={`/buchen/${profile.slug}`} className={cn("btn btn-gold", blocked && "pointer-events-none opacity-45")}>
                <CalendarDays className="h-4 w-4" /> Treffen anfragen
              </Link>
            )}
            <button className="btn btn-violet" disabled title="Private Shows folgen mit Cam-Streaming">
              <Video className="h-4 w-4" /> Private Show · {profile.privateShowPerMinute} T/Min
            </button>
            <button className="btn btn-ghost" onClick={() => toggleFavorite(profile.id)}>
              <Heart className={cn("h-4 w-4", fav && "fill-magenta text-magenta")} /> {fav ? "Favorit" : "Merken"}
            </button>
          </div>

          <div className="card p-4">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Über mich</h2>
            <p className="text-sm leading-relaxed text-ink/85">{profile.about}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Facts profile={profile} />
            <div className="card p-4 text-sm">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Vorlieben</h2>
              <div className="flex flex-wrap gap-1.5">
                {profile.likes.map((l) => (
                  <span key={l} className="chip !bg-emerald-500/10 text-emerald-300">✓ {l}</span>
                ))}
              </div>
              <h2 className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wider text-muted">No-Gos</h2>
              <div className="flex flex-wrap gap-1.5">
                {profile.noGos.map((l) => (
                  <span key={l} className="chip !bg-red-500/10 text-red-300">✕ {l}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Galerie */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <h2 className="font-serif text-2xl">Galerie</h2>
          <span className="text-sm text-muted">
            {profile.galleryCount} frei · {profile.lockedCount} exklusiv im Abo ({eur(profile.subscriptionEur)}/Monat)
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          <button className="relative col-span-1 overflow-hidden rounded-xl" onClick={() => setLightbox(0)} aria-label="Video-Intro abspielen">
            <ProfileVisual profile={profile} variant={7} className="aspect-[3/4] w-full" watermark={watermark} />
            <span className="absolute inset-0 grid place-items-center">
              <span className="glass grid h-12 w-12 place-items-center rounded-full"><Play className="h-5 w-5" /></span>
            </span>
            <span className="absolute bottom-1.5 left-1.5 chip !bg-black/60 text-[10px] text-white">Video-Intro</span>
          </button>
          {Array.from({ length: profile.galleryCount - 1 }).map((_, i) => (
            <button key={i} className="overflow-hidden rounded-xl" onClick={() => setLightbox(i + 1)} aria-label={`Bild ${i + 2}`}>
              <ProfileVisual profile={profile} variant={i + 1} className="aspect-[3/4] w-full transition hover:scale-105" watermark={watermark} />
            </button>
          ))}
          {Array.from({ length: profile.lockedCount }).map((_, i) => (
            <div key={`l${i}`} className="relative overflow-hidden rounded-xl">
              <ProfileVisual profile={profile} variant={i + 10} blurred className="aspect-[3/4] w-full" />
              <div className="absolute inset-0 grid place-items-center bg-black/30">
                <Lock className="h-6 w-6 text-gold" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Prices profile={profile} />
        <Availability profile={profile} />
      </section>

      {/* Bewertungen */}
      <section>
        <h2 className="mb-3 font-serif text-2xl">Bewertungen</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {reviews.map((r) => (
            <article key={r.id} className="card p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold">{r.author}</span>
                <span className="text-gold">{"★".repeat(r.rating)}<span className="text-ink/20">{"★".repeat(5 - r.rating)}</span></span>
              </div>
              <p className="mt-2 text-sm text-ink/80">{r.text}</p>
              <p className="mt-2 text-[11px] text-muted">
                {new Date(r.date).toLocaleDateString("de-DE")} {r.verifiedBooking && "· ✓ Verifizierte Buchung"}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap gap-2 border-t border-line pt-4 text-sm">
        <button className="btn btn-ghost" onClick={() => setReportOpen(true)}>
          <Flag className="h-4 w-4" /> Profil melden
        </button>
        <button className="btn btn-ghost" onClick={() => (blocked ? unblock(profile.id) : block(profile.id))}>
          <Ban className="h-4 w-4" /> {blocked ? "Blockierung aufheben" : "Blockieren"}
        </button>
        <Link href="/" className="btn btn-ghost ml-auto">← Zurück</Link>
      </section>

      {reportOpen && <ReportDialog profileId={profile.id} name={profile.displayName} onClose={() => setReportOpen(false)} />}
      {lightbox !== null && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-black/90 p-4" onClick={() => setLightbox(null)}>
          <ProfileVisual profile={profile} variant={lightbox === 0 ? 7 : lightbox} animated={lightbox === 0} className="aspect-[3/4] h-[85dvh] max-w-full rounded-2xl" watermark={watermark} />
        </div>
      )}
    </div>
  );
}

function Facts({ profile }: { profile: NonNullable<ReturnType<typeof getProfile>> }) {
  const rows = [
    ["Größe", `${profile.looks.heightCm} cm`],
    ["Figur", profile.looks.figure],
    ["Haare", profile.looks.hair],
    ["Augen", profile.looks.eyes],
    ["Geschlecht", profile.gender === "frau" ? "Frau" : profile.gender === "mann" ? "Mann" : "Divers"],
  ];
  return (
    <div className="card p-4 text-sm">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Optik & Maße</h2>
      <dl className="grid grid-cols-2 gap-y-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd>{v.charAt(0).toUpperCase() + v.slice(1)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Prices({ profile }: { profile: NonNullable<ReturnType<typeof getProfile>> }) {
  return (
    <div className="card p-5">
      <h2 className="mb-3 font-serif text-xl">Preise</h2>
      <table className="w-full text-sm">
        <tbody>
          {profile.prices.map((p, i) => (
            <tr key={i} className="border-b border-line/60 last:border-0">
              <td className="py-2 text-muted">{OFFER_LABELS[p.offer]}</td>
              <td className="py-2">{UNIT_LABELS[p.unit]}</td>
              <td className="py-2 text-right font-semibold text-gold">{p.eur ? eur(p.eur) : "nach Absprache"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[11px] text-muted">
        Preise legt die Anbieterin selbst fest. Anzahlung erfolgt bei Buchung sicher über die Plattform.
      </p>
      {profile.prices.some((x) => x.eur > 0) && (
        <Link href={`/buchen/${profile.slug}`} className="btn btn-gold mt-4 w-full">Jetzt Termin anfragen</Link>
      )}
    </div>
  );
}

function Availability({ profile }: { profile: NonNullable<ReturnType<typeof getProfile>> }) {
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return { d, state: dayState(profile, i) };
  });
  return (
    <div className="card p-5">
      <h2 className="mb-3 font-serif text-xl">Verfügbarkeit</h2>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map(({ d, state }, i) => (
          <div
            key={i}
            className={cn(
              "rounded-lg p-2 text-center text-xs",
              state === "frei" && "bg-emerald-500/15 text-emerald-300",
              state === "belegt" && "bg-ink/5 text-muted line-through",
              state === "reise" && "bg-violet/20 text-violet-200",
            )}
          >
            <div className="text-[10px] uppercase">{d.toLocaleDateString("de-DE", { weekday: "short" })}</div>
            <div className="text-[1rem] font-semibold">{d.getDate()}</div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-3 text-[11px] text-muted">
        <span><span className="text-emerald-300">■</span> frei</span>
        <span>■ belegt</span>
        <span><span className="text-violet-300">■</span> auf Reisen</span>
      </div>
    </div>
  );
}
