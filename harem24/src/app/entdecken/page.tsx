"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { BadgeCheck, CalendarDays, Crown, Heart, Info, MapPin, MessageCircle, RotateCcw, Star, Video, X } from "lucide-react";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { OFFER_LABELS, SUPER_LIKE_TOKENS } from "@/lib/config";
import { useStore } from "@/lib/store";
import { applyFilters, CITY_COORDS, distanceKm, eur, minPrice, rank } from "@/lib/utils";
import type { Profile } from "@/lib/types";
import { ProfileVisual } from "@/components/ProfileVisual";
import { StatusBadge } from "@/components/StatusBadge";

type Dir = "left" | "right" | "up";

export default function DiscoverPage() {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const filters = useStore((s) => s.filters);
  const passed = useStore((s) => s.passed);
  const favorites = useStore((s) => s.favorites);
  const blocked = useStore((s) => s.blocked);
  const swipe = useStore((s) => s.swipe);
  const resetSwipes = useStore((s) => s.resetSwipes);
  const ensureConversation = useStore((s) => s.ensureConversation);
  const [match, setMatch] = useState<Profile | null>(null);
  const [fly, setFly] = useState<Dir | null>(null);

  /** Persönlicher Feed: Filter + Stadt-Nähe + Angebotsarten der bisherigen Favoriten */
  const deck = useMemo(() => {
    const favOffers = new Set(DEMO_PROFILES.filter((p) => favorites.includes(p.id)).flatMap((p) => p.offers));
    const home = CITY_COORDS[user?.city ?? ""];
    const pool = applyFilters(DEMO_PROFILES, { ...filters, city: "" }, blocked).filter(
      (p) => !passed.includes(p.id) && !favorites.includes(p.id),
    );
    return rank(pool).sort((a, b) => {
      const score = (p: Profile) =>
        (p.topListing ? 3 : 0) +
        p.offers.filter((o) => favOffers.has(o)).length +
        (home ? Math.max(0, 3 - distanceKm(home, p) / 100) : 0) +
        (p.status === "live" || p.status === "available_today" ? 1.5 : 0);
      return score(b) - score(a);
    });
  }, [filters, passed, favorites, blocked, user?.city]);

  const top = deck[0];

  const act = (dir: Dir) => {
    if (!top || fly) return;
    if (dir !== "left" && !user) {
      router.push("/registrieren");
      return;
    }
    if (dir === "up" && useStore.getState().balance < SUPER_LIKE_TOKENS) {
      useStore.getState().setTopUpOpen(true);
      return;
    }
    setFly(dir);
    setTimeout(() => {
      const r = swipe(top.id, dir);
      setFly(null);
      if (r.match) setMatch(top);
    }, 260);
  };

  return (
    <div className="relative mx-auto flex h-[calc(100dvh-7.25rem)] max-w-md flex-col px-3 pb-[calc(4.5rem+env(safe-area-inset-bottom))] pt-3 lg:pb-4">
      <div className="relative flex-1">
        {deck.length === 0 ? (
          <div className="card absolute inset-0 grid place-items-center p-8 text-center">
            <div>
              <p className="font-serif text-2xl">Das war&apos;s fürs Erste</p>
              <p className="mt-2 text-sm text-muted">Lockere die Filter oder schau dir übersprungene Profile erneut an.</p>
              <button className="btn btn-ghost mt-4" onClick={resetSwipes}>
                <RotateCcw className="h-4 w-4" /> Übersprungene erneut zeigen
              </button>
            </div>
          </div>
        ) : (
          deck
            .slice(0, 3)
            .reverse()
            .map((p, i, arr) => {
              const isTop = i === arr.length - 1;
              return (
                <SwipeCard
                  key={p.id}
                  profile={p}
                  isTop={isTop}
                  depth={arr.length - 1 - i}
                  fly={isTop ? fly : null}
                  onSwipe={act}
                />
              );
            })
        )}
      </div>

      {/* Aktionen */}
      <div className="mt-4 flex items-center justify-center gap-4">
        <button onClick={() => act("left")} className="glass grid h-14 w-14 place-items-center rounded-full text-white/80 transition active:scale-90" aria-label="Weiter">
          <X className="h-7 w-7" />
        </button>
        <button onClick={() => act("up")} className="glass relative grid h-12 w-12 place-items-center rounded-full text-gold transition active:scale-90" aria-label={`Super-Like (${SUPER_LIKE_TOKENS} Tokens)`}>
          <Star className="h-6 w-6 fill-gold" />
          <span className="absolute -bottom-5 text-[10px] text-muted">{SUPER_LIKE_TOKENS} T</span>
        </button>
        <button onClick={() => act("right")} className="grid h-16 w-16 place-items-center rounded-full bg-magenta text-white shadow-[0_0_30px_-4px_#ff2e88] transition active:scale-90" aria-label="Interesse / Favorit">
          <Heart className="h-8 w-8 fill-white" />
        </button>
        {top && (
          <Link href={`/profil/${top.slug}`} className="glass grid h-12 w-12 place-items-center rounded-full text-white/80" aria-label="Profil ansehen">
            <Info className="h-5 w-5" />
          </Link>
        )}
      </div>

      {match && (
        <MatchOverlay
          profile={match}
          onClose={() => setMatch(null)}
          onChat={() => {
            const id = ensureConversation(match.id, true);
            router.push(`/chat/${id}`);
          }}
        />
      )}
    </div>
  );
}

function SwipeCard({
  profile,
  isTop,
  depth,
  fly,
  onSwipe,
}: {
  profile: Profile;
  isTop: boolean;
  depth: number;
  fly: Dir | null;
  onSwipe: (d: Dir) => void;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const user = useStore((s) => s.user);

  const onDown = (e: React.PointerEvent) => {
    if (!isTop) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    start.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y });
  };
  const onUp = () => {
    if (!start.current) return;
    start.current = null;
    setDragging(false);
    const { x, y } = drag;
    if (y < -110 && Math.abs(x) < 90) onSwipe("up");
    else if (x > 110) onSwipe("right");
    else if (x < -110) onSwipe("left");
    setDrag({ x: 0, y: 0 });
  };

  let tx = drag.x;
  let ty = drag.y;
  if (fly === "left") tx = -700;
  if (fly === "right") tx = 700;
  if (fly === "up") ty = -900;
  const rot = tx / 18;
  const intent = fly ?? (drag.y < -60 && Math.abs(drag.x) < 90 ? "up" : drag.x > 50 ? "right" : drag.x < -50 ? "left" : null);
  const home = CITY_COORDS[user?.city ?? ""];
  const km = home ? Math.round(distanceKm(home, profile)) : null;

  return (
    <div
      data-theme="dark"
      className={`absolute inset-0 touch-none select-none overflow-hidden rounded-3xl ${profile.vip ? "vip-frame" : "ring-1 ring-line"}`}
      style={{
        transform: isTop
          ? `translate(${tx}px, ${ty}px) rotate(${rot}deg)`
          : `translateY(${depth * 10}px) scale(${1 - depth * 0.04})`,
        transition: dragging ? "none" : "transform .28s cubic-bezier(.2,.8,.2,1)",
        zIndex: 10 - depth,
      }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <ProfileVisual profile={profile} animated={profile.status === "live"} className="absolute inset-0 h-full w-full" />

      {/* Story-Clips-Leiste (in Produktion: 24h-Stories der Anbieterin) */}
      <div className="absolute inset-x-3 top-3 flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i === 0 ? "bg-white" : "bg-white/30"}`} />
        ))}
      </div>
      <div className="absolute left-3 top-7 flex flex-wrap gap-1.5">
        <StatusBadge profile={profile} />
        {profile.topListing && <span className="chip !bg-champagne text-black">Highlight</span>}
      </div>

      {intent === "right" && <Stamp className="left-6 top-24 -rotate-12 border-emerald-400 text-emerald-400">Interesse</Stamp>}
      {intent === "left" && <Stamp className="right-6 top-24 rotate-12 border-white/70 text-white/70">Weiter</Stamp>}
      {intent === "up" && <Stamp className="bottom-48 left-1/2 -translate-x-1/2 border-gold text-gold">Super-Like</Stamp>}

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent p-5 pt-24">
        <div className="flex items-center gap-2">
          <h2 className="font-serif text-3xl">{profile.displayName}, {profile.age}</h2>
          {profile.verified && <BadgeCheck className="h-5 w-5 text-sky-400" />}
          {profile.vip && <Crown className="h-5 w-5 text-gold" />}
        </div>
        <p className="mt-0.5 flex items-center gap-1 text-sm text-white/75">
          <MapPin className="h-3.5 w-3.5" /> {profile.city}
          {km !== null && ` · ${km} km entfernt`}
        </p>
        <p className="mt-2 text-sm italic text-white/85">„{profile.headline}“</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {profile.offers.map((o) => (
            <span key={o} className="chip">{OFFER_LABELS[o]}</span>
          ))}
          {minPrice(profile) > 0 && <span className="chip text-gold">ab {eur(minPrice(profile))}</span>}
          <span className="chip text-white/50">Demo</span>
        </div>
      </div>
    </div>
  );
}

function Stamp({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <span className={`pointer-events-none absolute rounded-xl border-4 px-3 py-1 font-serif text-3xl font-bold uppercase tracking-wider ${className}`}>
      {children}
    </span>
  );
}

function MatchOverlay({ profile, onClose, onChat }: { profile: Profile; onClose: () => void; onChat: () => void }) {
  const user = useStore((s) => s.user);
  return (
    <div data-theme="dark" className="fixed inset-0 z-[80] grid place-items-center bg-black/80 p-6 backdrop-blur" onClick={onClose}>
      <div className="w-full max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
        <p className="font-serif text-5xl italic text-magenta drop-shadow-[0_0_24px_#ff2e88]">It&apos;s a Match!</p>
        <p className="mt-2 text-muted">Du und {profile.displayName} habt beide Interesse gezeigt.</p>
        <div className="mt-6 flex items-center justify-center">
          <div className="grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-violet to-magenta font-serif text-4xl ring-4 ring-base">
            {user?.username[0]?.toUpperCase()}
          </div>
          <ProfileVisual profile={profile} className="-ml-6 h-28 w-28 rounded-full ring-4 ring-magenta" />
        </div>
        <div className="mt-8 space-y-2">
          <button className="btn btn-primary w-full" onClick={onChat}>
            <MessageCircle className="h-4 w-4" /> Chat öffnen
          </button>
          <div className="grid grid-cols-2 gap-2">
            <Link href={`/buchen/${profile.slug}`} className="btn btn-gold">
              <CalendarDays className="h-4 w-4" /> Treffen
            </Link>
            <button className="btn btn-violet" disabled title="Folgt mit Cam-Streaming">
              <Video className="h-4 w-4" /> Private Show
            </button>
          </div>
          <button className="btn w-full text-muted" onClick={onClose}>Weiter swipen</button>
        </div>
      </div>
    </div>
  );
}
