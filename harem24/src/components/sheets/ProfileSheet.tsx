"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Ban, BadgeCheck, CalendarDays, CheckCircle2, Crown, Flag, Lock, MapPin, MessageCircle, Play, Sparkles, Star, Video } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { dayState } from "@/lib/bookings";
import { OFFER_LABELS, UNIT_LABELS } from "@/lib/config";
import { productsOf } from "@/lib/shop";
import { useStore } from "@/lib/store";
import { useUI, type ProfileTab } from "@/lib/ui";
import { cn, eur } from "@/lib/utils";
import type { Profile } from "@/lib/types";
import { Sheet } from "../sheet/Sheet";
import { ProfileVisual } from "../ProfileVisual";
import { BookingForm } from "../BookingForm";
import { ChatView } from "../ChatView";
import { ProductCard } from "../ProductCard";

const TABS: { key: ProfileTab; label: string }[] = [
  { key: "about", label: "Über mich" },
  { key: "gallery", label: "Galerie" },
  { key: "prices", label: "Preise" },
  { key: "booking", label: "Termin buchen" },
  { key: "chat", label: "Chat" },
  { key: "shop", label: "Shop" },
];

export function ProfileSheet({ id, tab = "about", depth }: { id: string; tab?: ProfileTab; depth: number }) {
  const profile = getProfile(id);
  const replace = useUI((s) => s.replace);
  const open = useUI((s) => s.open);
  const subscribed = useStore((s) => s.subscriptions.some((x) => x.profileId === id && new Date(x.until).getTime() > Date.now()));
  if (!profile) return null;

  const setTab = (t: ProfileTab) => replace({ t: "profile", id, tab: t });
  const bookable = profile.prices.some((x) => x.eur > 0);
  const isLive = profile.status === "live";

  const header = (
    <div>
      <div data-theme="dark" className={cn("relative overflow-hidden transition-[height] duration-200", tab === "chat" ? "h-32 sm:h-36" : "h-52 sm:h-72", profile.vip && "border-b-2 border-gold")}>
        <ProfileVisual profile={profile} animated={isLive} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5">
          <div className="flex flex-wrap gap-1.5">
            {isLive && <span className="chip live-pulse !border-0 !bg-magenta text-white"><span className="h-1.5 w-1.5 rounded-full bg-white" /> Live · {profile.viewers}</span>}
            {profile.verified && <span className="chip !bg-sky-400/20 text-sky-300"><BadgeCheck className="h-3.5 w-3.5" /> Verifiziert</span>}
            {profile.status === "available_today" && <span className="chip !border-0 !bg-champagne text-black">Heute frei</span>}
            {profile.vip && <span className="chip !bg-gold/20 text-gold"><Crown className="h-3.5 w-3.5" /> VIP</span>}
          </div>
          <h2 className="mt-2 font-serif text-4xl text-white sm:text-5xl">
            {profile.displayName} <span className="text-2xl text-white/60">{profile.age}</span>
          </h2>
          <p className="flex items-center gap-1 text-sm text-white/70"><MapPin className="h-4 w-4" /> {profile.city}</p>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2 scrollbar-none" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            ref={tab === t.key ? (el) => el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }) : undefined}
            onClick={() => setTab(t.key)}
            className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition", tab === t.key ? "bg-ink text-base-2" : "text-muted hover:bg-ink/5 hover:text-ink")}
          >
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );

  const footer = (
    <div className="grid grid-cols-4 gap-2">
      <Action icon={MessageCircle} label="Chat starten" onClick={() => setTab("chat")} tone="magenta" />
      <Action icon={Video} label="Private Show" onClick={() => open({ t: "live", id })} tone="violet" disabled={!isLive} hint={isLive ? undefined : "offline"} />
      <Action icon={CalendarDays} label="Buchen" onClick={() => setTab("booking")} tone="gold" disabled={!bookable} />
      <Action icon={subscribed ? CheckCircle2 : Sparkles} label={subscribed ? "Abonniert" : "Abo"} onClick={() => !subscribed && open({ t: "subscribe", id })} tone="ghost" />
    </div>
  );

  return (
    <Sheet header={header} footer={footer} size="lg" depth={depth} label={`Profil ${profile.displayName}`} bodyClassName={tab === "chat" ? "flex flex-col !overflow-hidden p-0" : "px-5 py-5"}>
      <div key={tab} className={cn("animate-[fadeUp_.2s_ease-out]", tab === "chat" && "flex min-h-[52dvh] flex-1 flex-col")}>
        {tab === "about" && <About profile={profile} />}
        {tab === "gallery" && <Gallery profile={profile} subscribed={subscribed} />}
        {tab === "prices" && <Prices profile={profile} onBook={() => setTab("booking")} />}
        {tab === "booking" && <BookingTab profile={profile} />}
        {tab === "chat" && <ChatTab profile={profile} />}
        {tab === "shop" && <ShopTab profile={profile} />}
      </div>
    </Sheet>
  );
}

function Action({
  icon: Icon,
  label,
  onClick,
  tone,
  disabled,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
  tone: "magenta" | "violet" | "gold" | "ghost";
  disabled?: boolean;
  hint?: string;
}) {
  const tones = {
    magenta: "bg-magenta text-white shadow-[0_0_24px_-6px_var(--color-magenta)]",
    violet: "bg-violet text-white",
    gold: "bg-[linear-gradient(135deg,#f6e2b5,#e8c27a_50%,#cfa159)] text-[#22140a]",
    ghost: "bg-ink/8 text-ink border border-ink/10",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn("flex flex-col items-center justify-center gap-1 rounded-2xl px-1 py-2.5 text-[11px] font-semibold leading-tight transition active:scale-95 disabled:opacity-40 sm:flex-row sm:gap-2 sm:text-sm", tones[tone])}
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span className="text-center">{label}{hint && <span className="block text-[9px] font-normal opacity-80 sm:hidden">{hint}</span>}</span>
    </button>
  );
}

function About({ profile }: { profile: Profile }) {
  const userReviews = useStore((s) => s.userReviews);
  const blocked = useStore((s) => s.blocked.includes(profile.id));
  const block = useStore((s) => s.block);
  const unblock = useStore((s) => s.unblock);
  const open = useUI((s) => s.open);
  const reviews = [...userReviews.filter((r) => r.profileId === profile.id), ...profile.reviews];
  const avg = reviews.reduce((a, r) => a + r.rating, 0) / reviews.length;
  const facts = [
    ["Größe", `${profile.looks.heightCm} cm`],
    ["Figur", profile.looks.figure],
    ["Haare", profile.looks.hair],
    ["Augen", profile.looks.eyes],
  ];
  return (
    <div className="space-y-5">
      <p className="font-serif text-xl italic">„{profile.headline}“</p>
      <p className="text-sm leading-relaxed text-ink/80">{profile.about}</p>
      <div className="flex flex-wrap gap-1.5">
        {profile.offers.map((o) => <span key={o} className="chip !border-magenta/30 !bg-magenta/10">{OFFER_LABELS[o]}</span>)}
        {profile.languages.map((l) => <span key={l} className="chip text-muted">{l}</span>)}
      </div>
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {facts.map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-ink/5 p-3">
            <dt className="text-[11px] uppercase tracking-wider text-muted">{k}</dt>
            <dd className="font-semibold">{v.charAt(0).toUpperCase() + v.slice(1)}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-1.5">
        {profile.likes.map((l) => <span key={l} className="chip !bg-emerald-500/10 text-emerald-300">✓ {l}</span>)}
        {profile.noGos.map((l) => <span key={l} className="chip !bg-red-500/10 text-red-300">✕ {l}</span>)}
      </div>
      <div>
        <h3 className="mb-2 flex items-center gap-2 font-serif text-lg">
          Bewertungen <span className="flex items-center gap-1 font-sans text-sm text-muted"><Star className="h-4 w-4 fill-gold text-gold" /> {avg.toFixed(1)} ({reviews.length})</span>
        </h3>
        <div className="space-y-2">
          {reviews.slice(0, 3).map((r) => (
            <div key={r.id} className="rounded-2xl bg-ink/5 p-3 text-sm">
              <div className="flex justify-between"><b>{r.author}</b><span className="text-gold">{"★".repeat(r.rating)}</span></div>
              <p className="mt-1 text-ink/80">{r.text}</p>
              {r.verifiedBooking && <p className="mt-1 text-[11px] text-muted">✓ Verifizierte Buchung</p>}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <button className="btn btn-ghost !py-2" onClick={() => open({ t: "report", id: profile.id })}><Flag className="h-4 w-4" /> Profil melden</button>
        <button className="btn btn-ghost !py-2" onClick={() => (blocked ? unblock(profile.id) : block(profile.id))}><Ban className="h-4 w-4" /> {blocked ? "Entsperren" : "Blockieren"}</button>
      </div>
    </div>
  );
}

function Gallery({ profile, subscribed }: { profile: Profile; subscribed: boolean }) {
  const user = useStore((s) => s.user);
  const open = useUI((s) => s.open);
  const [light, setLight] = useState<number | null>(null);
  const wm = user ? `harem24 · ${user.username}` : "harem24.com";
  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        <button className="relative overflow-hidden rounded-2xl" onClick={() => setLight(0)} aria-label="Video-Intro">
          <ProfileVisual profile={profile} variant={7} className="aspect-[3/4] w-full" watermark={wm} />
          <span className="absolute inset-0 grid place-items-center"><span className="glass grid h-11 w-11 place-items-center rounded-full"><Play className="h-5 w-5" /></span></span>
        </button>
        {Array.from({ length: profile.galleryCount - 1 }).map((_, i) => (
          <button key={i} className="overflow-hidden rounded-2xl" onClick={() => setLight(i + 1)} aria-label={`Bild ${i + 2}`}>
            <ProfileVisual profile={profile} variant={i + 1} className="aspect-[3/4] w-full transition hover:scale-105" watermark={wm} />
          </button>
        ))}
        {Array.from({ length: profile.lockedCount }).map((_, i) =>
          subscribed ? (
            <button key={`l${i}`} className="overflow-hidden rounded-2xl" onClick={() => setLight(10 + i)} aria-label={`Exklusiv ${i + 1}`}>
              <ProfileVisual profile={profile} variant={10 + i} className="aspect-[3/4] w-full" watermark={wm} />
            </button>
          ) : (
            <button key={`l${i}`} className="relative overflow-hidden rounded-2xl" onClick={() => open({ t: "subscribe", id: profile.id })} aria-label="Exklusiv – Abo nötig">
              <ProfileVisual profile={profile} variant={10 + i} blurred className="aspect-[3/4] w-full" />
              <span className="absolute inset-0 grid place-items-center bg-black/30"><Lock className="h-6 w-6 text-gold" /></span>
            </button>
          ),
        )}
      </div>
      {light !== null && (
        <div className="fixed inset-0 z-[200] grid place-items-center bg-black/90 p-4" onClick={() => setLight(null)}>
          <ProfileVisual profile={profile} variant={light === 0 ? 7 : light} animated={light === 0} className="aspect-[3/4] h-[85dvh] max-w-full rounded-3xl" watermark={wm} />
        </div>
      )}
    </div>
  );
}

function Prices({ profile, onBook }: { profile: Profile; onBook: () => void }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return { d, s: dayState(profile, i) };
  });
  return (
    <div className="space-y-5">
      <div className="divide-y divide-line rounded-2xl border border-line">
        {profile.prices.map((p, i) => (
          <div key={i} className="flex items-center justify-between px-4 py-3 text-sm">
            <span><span className="text-muted">{OFFER_LABELS[p.offer]} · </span>{UNIT_LABELS[p.unit]}</span>
            <b className="text-gold">{p.eur ? eur(p.eur) : "nach Absprache"}</b>
          </div>
        ))}
        <div className="flex items-center justify-between px-4 py-3 text-sm">
          <span><span className="text-muted">Live · </span>Private Show</span>
          <b className="text-violet-300">{profile.privateShowPerMinute} Tokens/Min</b>
        </div>
        <div className="flex items-center justify-between px-4 py-3 text-sm">
          <span><span className="text-muted">Abo · </span>Monat</span>
          <b>{eur(profile.subscriptionEur)}</b>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map(({ d, s }, i) => (
          <div key={i} className={cn("rounded-xl p-2 text-center text-xs", s === "frei" ? "bg-emerald-500/15 text-emerald-300" : s === "reise" ? "bg-violet/20 text-violet-200" : "bg-ink/5 text-muted line-through")}>
            <div className="text-[10px] uppercase">{d.toLocaleDateString("de-DE", { weekday: "short" })}</div>
            <div className="text-[1rem] font-semibold">{d.getDate()}</div>
          </div>
        ))}
      </div>
      {profile.prices.some((x) => x.eur > 0) && <button className="btn btn-gold w-full" onClick={onBook}>Termin anfragen</button>}
    </div>
  );
}

function BookingTab({ profile }: { profile: Profile }) {
  const user = useStore((s) => s.user);
  const [doneId, setDoneId] = useState<string | null>(null);
  if (!user) return <LoginHint text="Melde dich an, um ein Treffen anzufragen." />;
  if (doneId)
    return (
      <div className="py-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
        <p className="mt-3 font-serif text-2xl">Anfrage gesendet</p>
        <p className="mt-1 text-sm text-muted">{profile.displayName} antwortet innerhalb von 24 Std. Die Anzahlung ist nur reserviert.</p>
        <Link href={`/buchungen?neu=${doneId}`} className="btn btn-ghost mt-5">Meine Buchungen</Link>
      </div>
    );
  return <BookingForm profile={profile} embedded onDone={setDoneId} />;
}

function ChatTab({ profile }: { profile: Profile }) {
  const user = useStore((s) => s.user);
  const blocked = useStore((s) => s.blocked.includes(profile.id));
  const ensureConversation = useStore((s) => s.ensureConversation);
  const conv = useStore((s) => s.conversations.find((c) => c.profileId === profile.id));
  useEffect(() => {
    if (user && !blocked && !conv) ensureConversation(profile.id);
  }, [user, blocked, conv, ensureConversation, profile.id]);
  if (!user) return <div className="p-5"><LoginHint text="Melde dich an, um zu chatten." /></div>;
  if (blocked) return <p className="p-8 text-center text-muted">Du hast dieses Profil blockiert.</p>;
  if (!conv) return null;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ChatView convId={conv.id} embedded />
    </div>
  );
}

function ShopTab({ profile }: { profile: Profile }) {
  const items = productsOf(profile.id);
  if (!items.length) return <p className="py-10 text-center text-muted">{profile.displayName} hat noch keine Artikel im Shop.</p>;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((p) => <ProductCard key={p.id} product={p} hideOwner />)}
    </div>
  );
}

export function LoginHint({ text }: { text: string }) {
  return (
    <div className="py-8 text-center">
      <p className="text-muted">{text}</p>
      <div className="mt-4 flex justify-center gap-2">
        <Link href="/anmelden" className="btn btn-ghost">Anmelden</Link>
        <Link href="/registrieren" className="btn btn-primary">Registrieren</Link>
      </div>
    </div>
  );
}
