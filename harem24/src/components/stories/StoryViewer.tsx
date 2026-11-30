"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, ChevronLeft, ChevronRight, MessageCircle, Pause, UserRound, X } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { activeBoostsFor } from "@/lib/boost";
import { storiesOf } from "@/lib/stories";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { ProfileVisual } from "../ProfileVisual";
import { TipButton } from "../tips/Tips";

function ago(iso: string) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 6e4));
  return m < 60 ? `${m} Min.` : `${Math.round(m / 60)} Std.`;
}

/**
 * Vollbild-Story: Antippen = weiter (links = zurück), wischen links/rechts = nächstes/voriges Profil,
 * gedrückt halten = Pause, nach unten wischen / X / Esc / Zurück = schließen.
 */
export function StoryViewer({ order, index, depth, sid }: { order: string[]; index: number; depth: number; sid: number }) {
  const close = useUI((s) => s.close);
  const open = useUI((s) => s.open);
  const isTop = useUI((s) => s.stack.at(-1)?.sid === sid);
  const seen = useStore((s) => s.seenStories);
  const markSeen = useStore((s) => s.markStorySeen);
  const user = useStore((s) => s.user);

  const [pIdx, setPIdx] = useState(index);
  const profileId = order[pIdx];
  const profile = getProfile(profileId);
  const items = useMemo(() => storiesOf(profileId), [profileId]);
  const [iIdx, setIIdx] = useState(() => Math.max(0, storiesOf(order[index]).findIndex((s) => !seen.includes(s.id))));
  const [progress, setProgress] = useState(0);
  const [held, setHeld] = useState(false);
  const [shown, setShown] = useState(false);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const item = items[Math.min(iIdx, items.length - 1)];
  const paused = held || !isTop;
  const highlight = activeBoostsFor(profileId, "story_highlight").length > 0;

  useEffect(() => {
    const r = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(r);
  }, []);

  const goProfile = useCallback(
    (dir: 1 | -1) => {
      const next = pIdx + dir;
      if (next < 0) return setIIdx(0);
      if (next >= order.length) return close();
      setPIdx(next);
      const firstUnseen = storiesOf(order[next]).findIndex((s) => !useStore.getState().seenStories.includes(s.id));
      setIIdx(dir === 1 ? Math.max(0, firstUnseen) : 0);
      setProgress(0);
    },
    [pIdx, order, close],
  );

  const goItem = useCallback(
    (dir: 1 | -1) => {
      const next = iIdx + dir;
      if (next >= items.length) return goProfile(1);
      if (next < 0) return goProfile(-1);
      setIIdx(next);
      setProgress(0);
    },
    [iIdx, items.length, goProfile],
  );

  // Als gesehen markieren
  useEffect(() => {
    if (item) markSeen(item.id);
  }, [item, markSeen]);

  // Timer
  useEffect(() => {
    if (!item || paused) return;
    const step = 50;
    const t = setInterval(() => {
      setProgress((p) => {
        const n = p + step / (item.durationS * 1000);
        return n >= 1 ? 1 : n;
      });
    }, step);
    return () => clearInterval(t);
  }, [item, paused]);

  useEffect(() => {
    if (progress >= 1) goItem(1);
  }, [progress, goItem]);

  // Tastatur
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isTop) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") goItem(1);
      if (e.key === "ArrowLeft") goItem(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isTop, close, goItem]);

  if (!profile || !item) return null;

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button,a")) return;
    start.current = { x: e.clientX, y: e.clientY, t: Date.now() };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    holdTimer.current = setTimeout(() => setHeld(true), 180);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    setDrag({ x: e.clientX - start.current.x, y: Math.max(0, e.clientY - start.current.y) });
  };
  const onUp = (e: React.PointerEvent) => {
    if (!start.current) return;
    if (holdTimer.current) clearTimeout(holdTimer.current);
    const { x, y } = { x: e.clientX - start.current.x, y: e.clientY - start.current.y };
    const quick = Date.now() - start.current.t < 250;
    start.current = null;
    setHeld(false);
    setDrag({ x: 0, y: 0 });
    if (y > 110 && Math.abs(x) < 80) return close();
    if (x < -60) return goProfile(1);
    if (x > 60) return goProfile(-1);
    if (quick && Math.abs(x) < 10 && Math.abs(y) < 10) {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      goItem(e.clientX - rect.left < rect.width * 0.3 ? -1 : 1);
    }
  };

  return (
    <div className="fixed inset-0 bg-black" style={{ zIndex: 70 + depth * 2 }} role="dialog" aria-modal aria-label={`Story von ${profile.displayName}`} data-theme="dark">
      <div className={cn("absolute inset-0 transition-opacity duration-200", shown ? "opacity-100" : "opacity-0")} />
      {/* Desktop-Pfeile */}
      <button onClick={() => goProfile(-1)} aria-label="Vorheriges Profil" className="glass absolute left-6 top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full text-white md:grid"><ChevronLeft className="h-6 w-6" /></button>
      <button onClick={() => goProfile(1)} aria-label="Nächstes Profil" className="glass absolute right-6 top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 place-items-center rounded-full text-white md:grid"><ChevronRight className="h-6 w-6" /></button>

      <div
        className={cn("absolute inset-0 mx-auto flex max-w-[min(100vw,calc(100dvh*9/16))] touch-none select-none flex-col overflow-hidden transition duration-200 md:inset-y-4 md:rounded-3xl", shown ? "scale-100 opacity-100" : "scale-95 opacity-0")}
        style={{ transform: drag.x || drag.y ? `translate(${drag.x * 0.4}px, ${drag.y}px) scale(${1 - drag.y / 2000})` : undefined }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div key={item.id} className="absolute inset-0 animate-[fadeUp_.2s_ease-out]">
          <ProfileVisual profile={profile} variant={item.variant} animated={item.kind === "video" && !paused} className="absolute inset-0 h-full w-full" watermark={user ? `harem24 · ${user.username}` : undefined} />
        </div>
        <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/70 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/80 to-transparent" />

        {/* Fortschritt */}
        <div className="relative z-10 flex gap-1 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          {items.map((s, k) => (
            <span key={s.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
              <span className="block h-full bg-white" style={{ width: `${k < iIdx ? 100 : k === iIdx ? progress * 100 : 0}%` }} />
            </span>
          ))}
        </div>

        {/* Kopf */}
        <div className="relative z-10 flex items-center gap-2.5 px-3 pt-3 text-white">
          <span className={cn("rounded-full p-[2px]", highlight ? "bg-champagne" : "bg-white/30")}>
            <ProfileVisual profile={profile} className="h-9 w-9 rounded-full" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 text-sm font-semibold">
              {profile.displayName} {profile.verified && <BadgeCheck className="h-4 w-4 text-sky-400" />}
              {highlight && <span className="ml-1 rounded-full bg-champagne px-1.5 text-[9px] font-bold uppercase text-black">Empfohlen</span>}
            </span>
            <span className="text-xs text-white/70">{ago(item.createdAt)} · {item.kind === "video" ? `Video · ${item.durationS} s` : "Foto"}</span>
          </span>
          {paused && isTop && <Pause className="h-5 w-5 text-white/80" />}
          <button onClick={close} aria-label="Schließen" className="grid h-10 w-10 place-items-center rounded-full text-white hover:bg-white/10"><X className="h-6 w-6" /></button>
        </div>

        <div className="flex-1" />

        {item.caption && <p className="relative z-10 px-5 pb-4 text-center font-serif text-2xl text-white drop-shadow">{item.caption}</p>}

        {/* Aktionen */}
        <div className="relative z-10 grid grid-cols-[1fr_1fr_auto] gap-2 px-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button onClick={() => open({ t: "profile", id: profileId })} className="btn glass !rounded-2xl !py-3 text-white"><UserRound className="h-4 w-4" /> Profil ansehen</button>
          <button onClick={() => open({ t: "profile", id: profileId, tab: "chat" })} className="btn btn-primary !rounded-2xl !py-3"><MessageCircle className="h-4 w-4" /> Nachricht senden</button>
          <TipButton profileId={profileId} context="story" size="lg" className="!h-[46px] !w-[46px]" />
        </div>
      </div>
    </div>
  );
}
