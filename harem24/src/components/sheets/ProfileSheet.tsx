"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Ban, BadgeCheck, Building2, CalendarDays, Plane, Users, CheckCircle2, Crown, Flag, Lock, MapPin, MessageCircle, Play, ShoppingBag, Sparkles, Star, Video, Bookmark, Camera, Clock, ShieldCheck, CalendarClock } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { dayState } from "@/lib/bookings";
import { OFFER_LABELS, UNIT_LABELS } from "@/lib/config";
import { productsOf } from "@/lib/shop";
import { activeTourOf, agencyOf, duoPartnerOf, nextTourOf, tourLabel } from "@/lib/extras";
import { useStore } from "@/lib/store";
import { useViewer } from "@/lib/visible";
import { geoBlocked, hoursSummary, isAvailableNow, photoCheck, reliabilityLabel, responseLabel, withinHours } from "@/lib/trust";
import { useUI, type ProfileTab } from "@/lib/ui";
import { cn, eur } from "@/lib/utils";
import type { Profile, ProfileKind } from "@/lib/types";
import { Sheet } from "../sheet/Sheet";
import { ProfileVisual } from "../ProfileVisual";
import { BookingForm } from "../BookingForm";
import { ChatView } from "../ChatView";
import { ProductCard } from "../ProductCard";
import { ProductDetail } from "./ProductDetail";
import { TipButton } from "../tips/Tips";
import { PostsFeed, ReviewsTab, ScheduleTab, ToursAndDuo, WishlistTab } from "./ProfileExtras";
import { LoginHint } from "../LoginHint";

const TAB_LABELS: Record<ProfileTab, string> = {
  about: "Über mich",
  gallery: "Galerie",
  escort: "Escort & Termin",
  video: "Videochat",
  chat: "Chat",
  shop: "Shop",
  schedule: "Sendeplan",
  reviews: "Bewertungen",
  wishlist: "Wunschliste",
};

/** Welche Services bietet das Profil an? Daraus ergeben sich Tabs & Buttons. */
const KIND_LABEL: Record<ProfileKind, string> = { escort: "Escort", pornostar: "★ Pornostar", creator: "Kreator:in", videochat: "Videochat" };

function servicesOf(profile: Profile) {
  return {
    escort: profile.prices.some((x) => x.eur > 0),
    video: true,
    chat: true,
    shop: productsOf(profile.id).length > 0,
  };
}

export function ProfileSheet({ id, tab = "about", productId, depth }: { id: string; tab?: ProfileTab; productId?: string; depth: number }) {
  const profile = getProfile(id);
  const replace = useUI((s) => s.replace);
  const open = useUI((s) => s.open);
  const subscribed = useStore((s) => s.subscriptions.some((x) => x.profileId === id && new Date(x.until).getTime() > Date.now()));
  const markViewed = useStore((s) => s.markViewed);
  const viewer = useViewer();
  const hidden = !!profile && geoBlocked(profile, viewer);
  useEffect(() => {
    if (getProfile(id) && !hidden) markViewed(id);
  }, [id, markViewed, hidden]);
  if (!profile) return null;
  // Geo-Blocking: die Anbieterin hat Besucher:innen aus dieser Region ausgeschlossen
  if (hidden)
    return (
      <Sheet depth={depth} size="sm" label="Profil nicht verfügbar">
        <div className="space-y-2 p-2 text-center">
          <h2 className="font-serif text-2xl">Profil nicht verfügbar</h2>
          <p className="text-sm text-muted">Dieses Profil ist in deiner Region nicht sichtbar.</p>
        </div>
      </Sheet>
    );

  const setTab = (t: ProfileTab, pid?: string) => replace({ t: "profile", id, tab: t, productId: pid });
  const svc = servicesOf(profile);
  const bookable = svc.escort;
  const isLive = profile.status === "live";
  const tabs = (Object.keys(TAB_LABELS) as ProfileTab[]).filter((k) => !(k in svc) || svc[k as keyof typeof svc]);
  const tour = activeTourOf(id) ?? nextTourOf(id);
  const duo = duoPartnerOf(id);
  const agency = agencyOf(id);

  const header = (
    <div>
      <div data-theme="dark" className={cn("relative overflow-hidden transition-[height] duration-200", tab === "chat" ? "h-32 sm:h-36" : "h-52 sm:h-72", profile.vip && "border-b-2 border-gold")}>
        <ProfileVisual profile={profile} animated={isLive} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-5">
          <div className="flex flex-wrap gap-1.5">
            {isLive && <span className="chip live-pulse !border-0 !bg-magenta text-white"><span className="h-1.5 w-1.5 rounded-full bg-white" /> Live · {profile.viewers}</span>}
            {profile.verified && <span className="chip !bg-sky-400/20 text-sky-300"><BadgeCheck className="h-3.5 w-3.5" /> Verifiziert</span>}
            {isAvailableNow(profile) ? (
              <span className="chip !border-0 !bg-online text-white"><span className="h-1.5 w-1.5 rounded-full bg-white live-pulse" /> Jetzt verfügbar bis {new Date(profile.availableNowUntil!).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}</span>
            ) : profile.status === "available_today" && <span className="chip !border-0 !bg-champagne text-black">Heute frei</span>}
            {profile.inPrivateShow && <span className="chip !border-0 !bg-violet text-white">In Private Show</span>}
            {profile.vip && <span className="chip !bg-gold/20 text-gold"><Crown className="h-3.5 w-3.5" /> VIP</span>}
            {tour && <span className="chip !border-0 !bg-white/90 text-[#2b2b2b]"><Plane className="h-3.5 w-3.5" /> {tourLabel(tour)}</span>}
            {duo && <button onClick={() => open({ t: "profile", id: duo.id })} className="chip !border-0 !bg-white/90 text-[#2b2b2b]"><Users className="h-3.5 w-3.5" /> Duo mit {duo.displayName}</button>}
          </div>
          <div className="mt-2 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-serif text-4xl text-white sm:text-5xl">
                {profile.displayName} <span className="text-2xl text-white/60">{profile.age}</span>
              </h2>
              <p className="flex items-center gap-1 text-sm text-white/70">
                <MapPin className="h-4 w-4" /> {profile.city}
                {agency && <> · <button onClick={() => open({ t: "agency", id: agency.id })} className="underline-offset-2 hover:underline"><Building2 className="mr-0.5 inline h-3.5 w-3.5" />{agency.name}</button></>}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <FavoriteButton id={id} />
              <TipButton profileId={id} context="profil" size="lg" />
            </div>
          </div>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2 scrollbar-none" role="tablist">
        {tabs.map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            ref={tab === k ? (el) => el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }) : undefined}
            onClick={() => setTab(k)}
            className={cn("shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition", tab === k ? "bg-ink text-base-2" : "text-muted hover:bg-ink/5 hover:text-ink")}
          >
            {TAB_LABELS[k]}
            {k === "video" && isLive && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full bg-magenta align-middle live-pulse" />}
          </button>
        ))}
      </nav>
    </div>
  );

  const footer = (
    <div className="grid grid-cols-4 gap-2">
      <Action icon={MessageCircle} label="Chat starten" onClick={() => setTab("chat")} tone="magenta" />
      <Action icon={Video} label="Videochat" onClick={() => setTab("video")} tone="violet" hint={isLive ? "live" : undefined} />
      <Action icon={CalendarDays} label="Buchen" onClick={() => setTab("escort")} tone="gold" disabled={!bookable} />
      <Action icon={subscribed ? CheckCircle2 : Sparkles} label={subscribed ? "Abonniert" : "Abo"} onClick={() => !subscribed && open({ t: "subscribe", id })} tone="ghost" />
    </div>
  );

  return (
    <Sheet header={header} footer={footer} size="lg" depth={depth} label={`Profil ${profile.displayName}`} bodyClassName={tab === "chat" ? "flex flex-col !overflow-hidden p-0" : "px-5 py-5"}>
      <div key={tab} className={cn("animate-[fadeUp_.2s_ease-out]", tab === "chat" && "flex min-h-[52dvh] flex-1 flex-col")}>
        {tab === "about" && <About profile={profile} onService={setTab} subscribed={subscribed} />}
        {tab === "gallery" && <Gallery profile={profile} subscribed={subscribed} />}
        {tab === "escort" && <EscortTab profile={profile} />}
        {tab === "video" && <VideoTab profile={profile} />}
        {tab === "chat" && <ChatTab profile={profile} />}
        {tab === "shop" && <ShopTab profile={profile} productId={productId} onSelect={(pid) => setTab("shop", pid)} />}
        {tab === "schedule" && <ScheduleTab profile={profile} />}
        {tab === "reviews" && <ReviewsTab profile={profile} />}
        {tab === "wishlist" && <WishlistTab profile={profile} />}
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
    gold: "bg-[linear-gradient(135deg,#d6c78f,#b6a05a_50%,#9c8644)] text-[#2b2b2b]",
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

function ServiceOverview({ profile, onService, subscribed }: { profile: Profile; onService: (t: ProfileTab) => void; subscribed: boolean }) {
  const open = useUI((s) => s.open);
  const products = productsOf(profile.id);
  const minEscort = Math.min(...profile.prices.filter((p) => p.eur > 0).map((p) => p.eur));
  const cards: { label: string; sub: string; icon: React.ComponentType<{ className?: string }>; onClick: () => void; tone: string; show: boolean }[] = [
    { label: profile.offers.filter((o) => o !== "sugar").length ? "Escort & Begleitung" : "Sugar-Arrangement", sub: Number.isFinite(minEscort) ? `ab ${eur(minEscort)}` : "", icon: CalendarDays, onClick: () => onService("escort"), tone: "text-gold", show: Number.isFinite(minEscort) },
    { label: "Videochat", sub: profile.status === "live" ? "Jetzt live" : `${profile.privateShowPerMinute} T/Min`, icon: Video, onClick: () => onService("video"), tone: "text-violet-300", show: true },
    { label: "Chat", sub: profile.chatPricing.mode === "free" ? "kostenlos" : `${profile.chatPricing.tokens} T/${profile.chatPricing.mode === "per_message" ? "Nachricht" : "Min"}`, icon: MessageCircle, onClick: () => onService("chat"), tone: "text-magenta", show: true },
    { label: "Shop", sub: `${products.length} Artikel`, icon: ShoppingBag, onClick: () => onService("shop"), tone: "text-emerald-300", show: products.length > 0 },
    { label: "Abo", sub: subscribed ? "abonniert ✓" : `${eur(profile.subscriptionEur)}/Monat`, icon: Sparkles, onClick: () => !subscribed && open({ t: "subscribe", id: profile.id }), tone: "text-sky-300", show: true },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {cards.filter((c) => c.show).map((c) => (
        <button key={c.label} onClick={c.onClick} className="flex items-center gap-3 rounded-2xl bg-ink/5 p-3 text-left transition hover:bg-ink/10 active:scale-[.98]">
          <c.icon className={cn("h-6 w-6 shrink-0", c.tone)} />
          <span className="min-w-0"><b className="block truncate text-sm">{c.label}</b><span className="text-xs text-muted">{c.sub}</span></span>
        </button>
      ))}
    </div>
  );
}

function About({ profile, onService, subscribed }: { profile: Profile; onService: (t: ProfileTab) => void; subscribed: boolean }) {
  const userReviews = useStore((s) => s.userReviews);
  const blocked = useStore((s) => s.blocked.includes(profile.id));
  const block = useStore((s) => s.block);
  const unblock = useStore((s) => s.unblock);
  const open = useUI((s) => s.open);
  const reviews = [...userReviews.filter((r) => r.profileId === profile.id), ...profile.reviews];
  const avg = reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
  const facts = [
    ["Größe", `${profile.looks.heightCm} cm`],
    ["Figur", profile.looks.figure],
    ["Haare", profile.looks.hair],
    ["Augen", profile.looks.eyes],
  ];
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5" aria-label="Profiltyp">
        {profile.kinds.map((k) => (
          <span key={k} className={k === "pornostar" ? "chip !border-champagne/50 !bg-champagne/15 font-semibold text-gold" : "chip font-semibold"}>
            {KIND_LABEL[k]}
          </span>
        ))}
        {profile.kinds.includes("pornostar") && <span className="self-center text-[11px] text-muted">Darsteller-Nachweis geprüft (Demo)</span>}
      </div>
      <TrustPanel profile={profile} />
      <ServiceOverview profile={profile} onService={onService} subscribed={subscribed} />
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
      <button onClick={() => onService("reviews")} className="flex w-full items-center justify-between rounded-2xl bg-ink/5 p-3 text-left text-sm hover:bg-ink/10">
        <span className="flex items-center gap-2 font-semibold"><Star className="h-4 w-4 fill-gold text-gold" /> {reviews.length ? `${avg.toFixed(1)} · ${reviews.length} Bewertungen` : "Noch keine Bewertungen"}</span>
        <span className="text-muted">Ansehen →</span>
      </button>
      <ToursAndDuo profile={profile} />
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
      <PostsFeed profile={profile} subscribed={subscribed} />
      <h3 className="mb-2 mt-6 font-serif text-lg">Galerie</h3>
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

function Prices({ profile }: { profile: Profile }) {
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
    </div>
  );
}

function EscortTab({ profile }: { profile: Profile }) {
  const user = useStore((s) => s.user);
  const [doneId, setDoneId] = useState<string | null>(null);
  if (!user)
    return (
      <div className="space-y-4">
        <Prices profile={profile} />
        <LoginHint text="Melde dich an, um ein Treffen anzufragen." />
      </div>
    );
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

function ShopTab({ profile, productId, onSelect }: { profile: Profile; productId?: string; onSelect: (pid?: string) => void }) {
  const items = productsOf(profile.id);
  if (productId && items.some((p) => p.id === productId)) return <ProductDetail id={productId} onBack={() => onSelect(undefined)} />;
  if (!items.length) return <p className="py-10 text-center text-muted">{profile.displayName} hat noch keine Artikel im Shop.</p>;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((p) => <ProductCard key={p.id} product={p} hideOwner onOpen={() => onSelect(p.id)} />)}
    </div>
  );
}

/** Videochat-Service: Live-Show betreten, Private/Exklusiv anfragen oder 1:1-Videochat (auch wenn nicht live) */
function VideoTab({ profile }: { profile: Profile }) {
  const user = useStore((s) => s.user);
  const requestShow = useStore((s) => s.requestShow);
  const allRequests = useStore((s) => s.showRequests);
  const pending = allRequests.filter((r) => r.profileId === profile.id);
  const open = useUI((s) => s.open);
  const live = profile.status === "live";
  const options = [
    { kind: "private" as const, title: "Private Show", desc: "Nur ihr beide, während sie live ist", perMin: profile.privateShowPerMinute, needsLive: true },
    { kind: "exklusiv" as const, title: "Exklusiv-Show", desc: "Privat, ohne Spy-Zuschauer, mit Wünschen", perMin: profile.privateShowPerMinute * 2, needsLive: true },
    { kind: "videochat" as const, title: "1:1-Videochat", desc: "Persönlicher Videocall – auch zu einem Wunschtermin", perMin: profile.privateShowPerMinute, needsLive: false },
  ];
  return (
    <div className="space-y-4">
      <button
        onClick={() => open({ t: "live", id: profile.id })}
        disabled={!live}
        data-theme="dark"
        className="relative block w-full overflow-hidden rounded-3xl text-left disabled:cursor-not-allowed"
      >
        <ProfileVisual profile={profile} variant={3} animated={live} className="aspect-video w-full" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
        <span className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
          <span>
            <span className="block font-serif text-2xl">{live ? "Jetzt live" : "Gerade offline"}</span>
            <span className="text-sm text-white/70">{live ? `${profile.viewers} Zuschauer · Free-Chat mit Trinkgeld` : "Favorisieren, um benachrichtigt zu werden"}</span>
          </span>
          {live && <span className="btn btn-violet !py-2"><Video className="h-4 w-4" /> Live-Show betreten</span>}
        </span>
        {live && <span className="chip live-pulse absolute left-3 top-3 !border-0 !bg-magenta text-white">● LIVE</span>}
      </button>
      <div className="space-y-2">
        {options.map((o) => {
          const req = pending.find((r) => r.kind === o.kind);
          const disabled = (o.needsLive && !live) || !!req;
          return (
            <div key={o.kind} className="flex items-center gap-3 rounded-2xl bg-ink/5 p-3">
              <Video className="h-6 w-6 shrink-0 text-violet-300" />
              <span className="min-w-0 flex-1">
                <b className="block text-sm">{o.title}</b>
                <span className="text-xs text-muted">{req ? "Angefragt – sie entscheidet selbst, abgerechnet wird erst ab Annahme" : o.desc}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block text-sm font-semibold text-gold">{o.perMin} T/Min</span>
                <button className="mt-1 text-xs font-semibold text-magenta disabled:text-muted" disabled={disabled} onClick={() => (user ? requestShow(profile.id, o.kind) : open({ t: "wallet" }))}>
                  {req ? "angefragt" : o.needsLive && !live ? "nur live" : "anfragen"}
                </button>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export { LoginHint } from "../LoginHint";

/** Merken (Favorit) direkt im Profil */
function FavoriteButton({ id }: { id: string }) {
  const fav = useStore((s) => s.favorites.includes(id));
  const toggle = useStore((s) => s.toggleFavorite);
  return (
    <button
      onClick={() => toggle(id)}
      aria-pressed={fav}
      aria-label={fav ? "Aus Favoriten entfernen" : "Zu Favoriten"}
      className="grid h-12 w-12 place-items-center rounded-full bg-white/90 shadow-lg transition active:scale-90"
    >
      <Bookmark className={cn("h-5 w-5", fav ? "fill-magenta text-magenta" : "text-[#2b2b2b]")} />
    </button>
  );
}

/** Echtheit, Antwortzeit, Zuverlässigkeit, Arbeitszeiten – aus echten Daten, nie geschätzt */
export function TrustPanel({ profile, preview = false }: { profile: Profile; preview?: boolean }) {
  const photo = photoCheck(profile);
  const working = withinHours(profile);
  const noPhotoCheck = !profile.photosVerifiedAt || new Date(profile.photosVerifiedAt).getTime() <= 0;
  const rows: { icon: React.ComponentType<{ className?: string }>; title: string; sub: string; ok?: boolean }[] = [
    noPhotoCheck
      ? { icon: Camera, title: "Fotos noch nicht geprüft", sub: "Echtheits-Selfie unter „Verfügbarkeit“ aufnehmen", ok: false }
      : { icon: Camera, title: photo.fresh ? `Fotos echt · geprüft am ${photo.label}` : "Foto-Prüfung fällig", sub: photo.fresh ? "Live-Selfie mit den Profilfotos abgeglichen" : `letzte Prüfung vor ${photo.days} Tagen`, ok: photo.fresh },
    preview && profile.responseMinutes <= 0
      ? { icon: Clock, title: "Antwortzeit folgt", sub: "wird aus deinen ersten Chats berechnet" }
      : { icon: Clock, title: responseLabel(profile.responseMinutes), sub: "Median der ersten Antwort, letzte 30 Tage" },
    { icon: ShieldCheck, title: reliabilityLabel(profile.reliability), sub: "Zuverlässigkeit der letzten 90 Tage", ok: profile.reliability.providerCancels === 0 },
    { icon: CalendarClock, title: hoursSummary(profile), sub: working ? "gerade in den Arbeitszeiten" : "gerade außerhalb der Arbeitszeiten", ok: working },
  ];
  return (
    <ul className="grid gap-2 sm:grid-cols-2" aria-label="Vertrauen & Verfügbarkeit">
      {rows.map((r) => (
        <li key={r.title} className="flex items-start gap-3 rounded-2xl bg-base-2 p-3">
          <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-xl", r.ok === false ? "bg-champagne/20 text-gold" : r.ok ? "bg-online/15 text-emerald-700" : "bg-white text-magenta")}>
            <r.icon className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <b className="block text-sm leading-snug">{r.title}</b>
            <span className="text-xs text-muted">{r.sub}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
