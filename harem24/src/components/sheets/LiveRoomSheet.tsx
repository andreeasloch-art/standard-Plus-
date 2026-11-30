"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BadgeCheck, Camera, CameraOff, Crown, Eye, Gift, Languages, Send, Ticket, Trophy, Video, Vibrate } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { hasToy, scheduleOf, SURPRISES, tipGoalOf, tipMenuOf, toyLevel, WHEEL_ACTIONS, WHEEL_TOKENS } from "@/lib/extras";
import { useStore, uid } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { useT } from "@/lib/i18n";
import { useTranslated } from "@/lib/translate";
import { cn } from "@/lib/utils";
import { Sheet } from "../sheet/Sheet";
import { ProfileVisual } from "../ProfileVisual";
import { HeartBurst, TipButton } from "../tips/Tips";

/**
 * Live-Raum: Free-Chat mit Trinkgeld, Trinkgeld-Ziel, Rangliste, Spiele, Ticket-Show,
 * Private/Exklusiv (optional Cam2Cam), Lovense-Steuerung per Trinkgeld, Chat-Übersetzung.
 * Produktion: LiveKit-Room (WebRTC), Realtime-Chat, Lovense Standard API (Toy der Anbieterin).
 * Demo: Bühne ist ein Platzhalter. Keine simulierten Zuschauer, Nachrichten oder Annahmen.
 */
const SNEAK_TOKENS = 8;
const SNAPSHOT_TOKENS = 15;

export function LiveRoomSheet({ id, depth }: { id: string; depth: number }) {
  const profile = getProfile(id);
  const user = useStore((s) => s.user);
  const allTips = useStore((s) => s.tips);
  const spend = useStore((s) => s.spend);
  const requestShow = useStore((s) => s.requestShow);
  const showRequests = useStore((s) => s.showRequests);
  const tickets = useStore((s) => s.tickets);
  const buyTicket = useStore((s) => s.buyTicket);
  const open = useUI((s) => s.open);
  const { lang } = useT();
  const [panel, setPanel] = useState<"chat" | "games" | "top">("chat");
  const [msgs, setMsgs] = useState<{ id: string; text: string; kind?: "game" | "gift"; at: number }[]>([]);
  const [text, setText] = useState("");
  const [translate, setTranslate] = useState(false);
  const [burst, setBurst] = useState(0);
  const [goalHit, setGoalHit] = useState(false);
  const [vibe, setVibe] = useState<{ level: string; until: number } | null>(null);
  const [cam2cam, setCam2cam] = useState(false);
  const buySnapshot = useStore((s) => s.buySnapshot);
  const buySneakPeek = useStore((s) => s.buySneakPeek);
  const peek = useStore((s) => s.sneakPeeks.find((x) => x.profileId === id));
  const [flash, setFlash] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const streamTips = useMemo(() => allTips.filter((t) => t.profileId === id && t.context === "stream"), [allTips, id]);
  const goal = profile ? tipGoalOf(profile) : { title: "", target: 1 };
  const raised = streamTips.reduce((a, t) => a + t.tokens, 0);
  const pending = showRequests.find((r) => r.profileId === id && (r.kind === "private" || r.kind === "exklusiv"));
  const ticketSlot = profile ? scheduleOf(profile).find((s) => s.kind === "ticket" && new Date(s.end).getTime() > Date.now()) : undefined;

  // Neues Trinkgeld → Herzen, Toy-Reaktion, Ziel prüfen
  const lastTip = streamTips[0]?.id;
  const prevTip = useRef(lastTip);
  useEffect(() => {
    if (!lastTip || lastTip === prevTip.current || !profile) return;
    prevTip.current = lastTip;
    const t = streamTips[0];
    setBurst(Date.now());
    if (hasToy(profile)) {
      const lv = toyLevel(t.tokens);
      setVibe({ level: lv.level, until: Date.now() + lv.seconds * 1000 });
    }
    if (raised >= goal.target && raised - t.tokens < goal.target) setGoalHit(true);
  }, [lastTip, streamTips, profile, raised, goal.target]);

  useEffect(() => {
    if (!vibe) return;
    const i = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(i);
  }, [vibe]);

  // Sneak-Peek-Countdown
  useEffect(() => {
    if (!peek) return;
    setNow(Date.now());
    const i = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(i);
  }, [peek]);

  if (!profile) return null;
  const live = profile.status === "live";
  const inPrivate = !!profile.inPrivateShow && live;
  const peekLeft = peek ? Math.max(0, Math.ceil((new Date(peek.until).getTime() - now) / 1000)) : 0;
  const peeking = peekLeft > 0;
  const vibrating = vibe && vibe.until > now;
  const myTotal = raised;

  const feed = [
    ...msgs.map((m) => ({ ...m, tip: 0 })),
    ...streamTips.map((t) => ({ id: t.id, text: t.menuItem ? `${t.menuItem} (${t.tokens} T)` : t.message ? `${t.tokens} T – „${t.message}“` : `${t.tokens} Tokens Trinkgeld`, at: new Date(t.at).getTime(), tip: t.tokens, kind: undefined })),
  ].sort((a, b) => a.at - b.at);

  const surprise = (s: (typeof SURPRISES)[number]) => {
    if (!user) return open({ t: "wallet" });
    if (spend(s.tokens, "tip", `Überraschung ${s.label} – ${profile.displayName}`, id).ok) {
      setMsgs((m) => [...m, { id: uid(), text: `${s.emoji} ${s.label} gesendet`, kind: "gift", at: Date.now() }]);
      setBurst(Date.now());
    }
  };

  const header = (
    <div className="flex items-center gap-3 px-4 pb-3 pt-4 pr-14">
      <ProfileVisual profile={profile} className="h-10 w-10 rounded-full" />
      <div className="min-w-0 flex-1">
        <button className="flex items-center gap-1 font-semibold" onClick={() => open({ t: "profile", id })}>
          {profile.displayName} {profile.verified && <BadgeCheck className="h-4 w-4 text-sky-400" />} {profile.vip && <Crown className="h-4 w-4 text-gold" />}
        </button>
        <div className="flex items-center gap-2 text-xs text-muted">
          {live ? <><span className="h-2 w-2 rounded-full bg-magenta live-pulse" /> Free-Chat · <Eye className="h-3.5 w-3.5" /> {profile.viewers}</> : "Gerade offline"}
        </div>
      </div>
      <button onClick={() => open({ t: "vote" })} className="btn btn-ghost hidden !py-2 sm:inline-flex"><Trophy className="h-4 w-4 text-champagne" /> Model des Monats</button>
      <TipButton profileId={id} context="stream" label="Trinkgeld" />
    </div>
  );

  return (
    <Sheet depth={depth} variant="full" header={header} bodyClassName="p-0" label={`Live: ${profile.displayName}`}>
      <div className="grid h-full min-h-0 lg:grid-cols-[1fr_380px]">
        {/* Bühne */}
        <div data-theme="dark" className={cn("relative min-h-[44dvh] overflow-hidden bg-black lg:min-h-0", vibrating && "[animation:vibrate_.15s_linear_infinite]")}>
          <ProfileVisual profile={profile} animated={live} blurred={inPrivate && !peeking} className="absolute inset-0 h-full w-full" />
          {flash && <div className="pointer-events-none absolute inset-0 z-30 animate-[fadeOut_.5s_ease-out_forwards] bg-white" aria-hidden />}
          {inPrivate && !peeking && (
            <div className="absolute inset-0 z-10 grid place-items-center p-6 text-center text-white">
              <div className="max-w-xs space-y-3 rounded-3xl bg-black/55 p-5 backdrop-blur">
                <Eye className="mx-auto h-8 w-8 text-champagne" />
                <b className="block font-serif text-2xl">{profile.displayName} ist in einer Private Show</b>
                <p className="text-sm text-white/75">Wirf einen kurzen Blick hinein – 10 Sekunden, ohne die Show zu stören.</p>
                <button className="btn btn-gold w-full" onClick={() => (user ? buySneakPeek(id, SNEAK_TOKENS, 10) : open({ t: "wallet" }))}>Sneak Peek · {SNEAK_TOKENS} Tokens</button>
              </div>
            </div>
          )}
          {peeking && (
            <span className="chip absolute bottom-24 left-3 z-10 !border-0 !bg-champagne text-black">Sneak Peek · noch {peekLeft} Sek.</span>
          )}
          <HeartBurst trigger={burst} count={18} />

          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
            <div className="flex flex-wrap gap-1.5">
              {live ? <span className="chip live-pulse !border-0 !bg-magenta text-white">● LIVE</span> : <span className="chip text-white">Offline</span>}
              {hasToy(profile) && (
                <span className={cn("chip !border-0 text-white", vibrating ? "!bg-magenta" : "!bg-black/50")}>
                  <Vibrate className="h-3.5 w-3.5" /> {vibrating ? `Lovense: ${vibe!.level}` : "Lovense verbunden"}
                </span>
              )}
            </div>
            <span className="chip !bg-black/50 text-white/70">Demo-Stream</span>
          </div>

          {/* Trinkgeld-Ziel */}
          <div className="absolute inset-x-3 top-12 mx-auto max-w-md rounded-2xl bg-black/45 p-3 text-white backdrop-blur">
            <div className="flex justify-between text-xs">
              <span className="font-semibold">🎯 {goal.title}</span>
              <span>{Math.min(raised, goal.target)} / {goal.target} T</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-magenta transition-[width] duration-700" style={{ width: `${Math.min(100, (raised / goal.target) * 100)}%` }} />
            </div>
          </div>
          {goalHit && (
            <button onClick={() => setGoalHit(false)} className="absolute inset-0 z-20 grid place-items-center bg-black/30">
              <span className="animate-[goal-pop_.6s_ease-out] rounded-3xl bg-white px-8 py-6 text-center text-ink shadow-2xl">
                <span className="block text-4xl">🎉</span>
                <span className="mt-1 block font-serif text-2xl text-magenta">Ziel erreicht!</span>
                <span className="text-sm text-muted">{goal.title}</span>
              </span>
            </button>
          )}

          {cam2cam && <Cam2CamPreview />}

          {/* Trinkgeld-Menü & Überraschungen */}
          <div className="absolute inset-x-0 bottom-0 space-y-2 bg-gradient-to-t from-black/80 to-transparent p-3 pt-10">
            <div className="flex gap-2 overflow-x-auto scrollbar-none">
              {tipMenuOf(profile).map((m) => (
                <button key={m.id} disabled={!live} onClick={() => open({ t: "tip", profileId: id, context: "stream", preset: m.id })} className="shrink-0 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur transition hover:bg-magenta disabled:opacity-40">
                  {m.label} · {m.tokens} T
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {SURPRISES.map((s) => (
                <button key={s.id} disabled={!live} onClick={() => surprise(s)} className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-sm text-white backdrop-blur transition hover:bg-white/25 disabled:opacity-40" title={`Überraschung: ${s.label}`}>
                  {s.emoji} <span className="text-xs">{s.tokens}</span>
                </button>
              ))}
              <button
                disabled={!live || (inPrivate && !peeking)}
                onClick={() => {
                  if (!user) return open({ t: "wallet" });
                  if (buySnapshot(id).ok) {
                    setFlash(true);
                    setTimeout(() => setFlash(false), 500);
                    setMsgs((m) => [{ id: uid(), text: "📸 Snapshot gespeichert – findest du im Konto unter „Bestellungen“", kind: "gift" as const, at: Date.now() }, ...m]);
                  }
                }}
                className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-sm text-white backdrop-blur transition hover:bg-white/25 disabled:opacity-40"
                title="Snapshot: Bild aus der Show kaufen"
              >
                <Camera className="h-4 w-4" /> <span className="text-xs">{SNAPSHOT_TOKENS}</span>
              </button>
              <span className="ml-auto hidden text-[11px] text-white/60 sm:block">{hasToy(profile) ? "Trinkgeld steuert das Toy: ab 1 T sanft · ab 10 T mittel · ab 50 T stark" : ""}</span>
            </div>
          </div>
        </div>

        {/* Seitenleiste */}
        <div className="flex min-h-0 flex-col border-l border-line bg-white">
          <div className="space-y-2 border-b border-line p-3">
            {ticketSlot && (
              <div className="flex items-center gap-3 rounded-2xl bg-champagne/15 p-3">
                <Ticket className="h-5 w-5 shrink-0 text-gold" />
                <span className="min-w-0 flex-1 text-sm">
                  <b className="block truncate">{ticketSlot.title}</b>
                  <span className="text-xs text-muted">{new Date(ticketSlot.start).toLocaleString("de-DE", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                </span>
                {tickets.includes(ticketSlot.id) ? (
                  <span className="chip text-emerald-300">Ticket ✓</span>
                ) : (
                  <button className="btn btn-gold !px-3 !py-1.5 !text-xs" onClick={() => (user ? buyTicket(ticketSlot.id, id, ticketSlot.ticketTokens!, ticketSlot.title) : open({ t: "wallet" }))}>
                    {ticketSlot.ticketTokens} T
                  </button>
                )}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              <ShowButton label="Private Show" perMin={profile.privateShowPerMinute + (cam2cam ? 10 : 0)} disabled={!live || !!pending} onClick={() => (user ? requestShow(id, "private") : open({ t: "wallet" }))} />
              <ShowButton label="Exklusiv-Show" perMin={profile.privateShowPerMinute * 2 + (cam2cam ? 10 : 0)} disabled={!live || !!pending} onClick={() => (user ? requestShow(id, "exklusiv") : open({ t: "wallet" }))} gold />
            </div>
            <button onClick={() => setCam2cam(!cam2cam)} className={cn("flex w-full items-center justify-center gap-2 rounded-xl border py-2 text-sm font-semibold transition", cam2cam ? "border-magenta bg-magenta/5 text-magenta" : "border-line text-muted hover:text-ink")} aria-pressed={cam2cam}>
              {cam2cam ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />} Cam2Cam {cam2cam ? "an (+10 T/Min)" : "aus"}
            </button>
            {pending && (
              <p className="rounded-xl bg-magenta/5 px-3 py-2 text-xs text-magenta">
                {pending.kind === "private" ? "Private" : "Exklusiv"}-Show angefragt{cam2cam ? " mit Cam2Cam" : ""} – {profile.displayName} entscheidet selbst. Abgerechnet wird erst ab Annahme.
              </p>
            )}
          </div>

          <div className="flex border-b border-line text-sm font-semibold">
            {([["chat", "Chat"], ["games", "Spiele"], ["top", "Top-Unterstützer"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => setPanel(k)} className={cn("flex-1 py-2.5", panel === k ? "border-b-2 border-magenta text-magenta" : "text-muted")}>{l}</button>
            ))}
          </div>

          {panel === "chat" && (
            <>
              <div className="flex items-center justify-between px-3 pt-2 text-[11px] text-muted">
                <span>Öffentlicher Free-Chat · sei respektvoll</span>
                <button onClick={() => setTranslate(!translate)} className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold", translate ? "bg-magenta text-white" : "hover:text-ink")} aria-pressed={translate}>
                  <Languages className="h-3 w-3" /> Übersetzen
                </button>
              </div>
              <div className="min-h-[18dvh] flex-1 space-y-2 overflow-y-auto p-3 text-sm">
                {feed.length === 0 && <p className="pt-6 text-center text-xs text-muted">Noch keine Nachrichten. Sag hallo oder sende ein Herz.</p>}
                {feed.map((m) => (
                  <FeedLine key={m.id} who={user?.username ?? "Du"} text={m.text} tip={m.tip} kind={m.kind} translate={translate} lang={lang} />
                ))}
              </div>
              <form
                className="flex gap-2 border-t border-line p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!text.trim() || !user || !live) return;
                  setMsgs((m) => [...m, { id: uid(), text: text.trim(), at: Date.now() }]);
                  setText("");
                }}
              >
                <input className="input !rounded-full" placeholder={user ? (live ? "Nachricht an alle …" : "Offline") : "Anmelden zum Chatten"} value={text} onChange={(e) => setText(e.target.value)} disabled={!user || !live} maxLength={300} />
                <button className="btn btn-primary !p-2.5" aria-label="Senden" disabled={!user || !live}><Send className="h-5 w-5" /></button>
              </form>
            </>
          )}

          {panel === "games" && <Games profileId={id} disabled={!live} onResult={(r) => setMsgs((m) => [...m, { id: uid(), text: `🎡 Glücksrad: ${r}`, kind: "game", at: Date.now() }])} />}

          {panel === "top" && (
            <div className="flex-1 overflow-y-auto p-3">
              <ol className="space-y-2">
                {myTotal > 0 ? (
                  <li className="flex items-center gap-3 rounded-2xl bg-champagne/15 p-3">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-champagne font-bold text-[#2b2b2b]">1</span>
                    <span className="flex-1 font-semibold">{user?.username ?? "Du"} <span className="text-xs font-normal text-muted">(du)</span></span>
                    <span className="font-bold text-magenta">{myTotal} T</span>
                  </li>
                ) : (
                  <li className="py-6 text-center text-sm text-muted">Noch keine Unterstützer:innen in diesem Stream.</li>
                )}
              </ol>
              <p className="mt-4 text-center text-[11px] text-muted">Rangliste aus echten Trinkgeldern dieses Streams. Demo: nur deine eigenen.</p>
            </div>
          )}
        </div>
      </div>
    </Sheet>
  );
}

function FeedLine({ who, text, tip, kind, translate, lang }: { who: string; text: string; tip: number; kind?: "game" | "gift"; translate: boolean; lang: string }) {
  const tr = useTranslated(tip || kind ? undefined : text, translate, lang.toUpperCase());
  return (
    <p className={cn("rounded-2xl px-3 py-1.5", tip ? "bg-magenta/10 text-magenta" : kind ? "bg-champagne/15 text-gold" : "bg-base-2")}>
      <b>{who}:</b> {tip ? "♥ " : ""}{text}
      {tr && <span className="mt-0.5 block text-xs text-muted">🌐 {tr.available ? tr.text : "Übersetzung nicht verfügbar (DeepL-Schlüssel fehlt)"}</span>}
    </p>
  );
}

/** Eigene Kamera für Cam2Cam (lokale Vorschau – Übertragung folgt mit LiveKit) */
function Cam2CamPreview() {
  const ref = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (ref.current) {
          ref.current.srcObject = s;
          ref.current.play().catch(() => {});
        }
      })
      .catch(() => setErr(true));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  return (
    <div className="absolute bottom-28 right-3 z-10 aspect-[3/4] w-28 overflow-hidden rounded-2xl border-2 border-white/80 bg-black shadow-xl sm:w-36">
      <video ref={ref} muted playsInline className="h-full w-full -scale-x-100 object-cover" />
      <span className="absolute left-1.5 top-1.5 rounded bg-black/60 px-1.5 text-[10px] text-white">{err ? "Keine Kamera" : "Du"}</span>
    </div>
  );
}

function Games({ profileId, disabled, onResult }: { profileId: string; disabled: boolean; onResult: (r: string) => void }) {
  const user = useStore((s) => s.user);
  const spend = useStore((s) => s.spend);
  const open = useUI((s) => s.open);
  const [rot, setRot] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const seg = 360 / WHEEL_ACTIONS.length;
  const colors = ["#a846a8", "#b6a05a", "#c05ac0", "#7e3282"];

  const spin = () => {
    if (!user) return open({ t: "wallet" });
    if (spinning || disabled) return;
    if (!spend(WHEEL_TOKENS, "game", `Glücksrad – ${getProfile(profileId)?.displayName}`, profileId).ok) return;
    const idx = Math.floor(Math.random() * WHEEL_ACTIONS.length);
    const target = rot + 1440 + (360 - (idx * seg + seg / 2)) - (rot % 360);
    setSpinning(true);
    setResult(null);
    setRot(target);
    setTimeout(() => {
      setSpinning(false);
      setResult(WHEEL_ACTIONS[idx]);
      onResult(WHEEL_ACTIONS[idx]);
    }, 3200);
  };

  return (
    <div className="flex flex-1 flex-col items-center gap-4 overflow-y-auto p-4">
      <div className="relative h-56 w-56">
        <div className="absolute left-1/2 top-[-6px] z-10 h-0 w-0 -translate-x-1/2 border-x-[10px] border-t-[16px] border-x-transparent border-t-ink" />
        <svg viewBox="-100 -100 200 200" className="h-full w-full drop-shadow-lg" style={{ transform: `rotate(${rot}deg)`, transition: spinning ? "transform 3.1s cubic-bezier(.17,.67,.21,1)" : "none" }}>
          {WHEEL_ACTIONS.map((a, i) => {
            const a0 = ((i * seg - 90) * Math.PI) / 180;
            const a1 = (((i + 1) * seg - 90) * Math.PI) / 180;
            const mid = (((i + 0.5) * seg - 90) * Math.PI) / 180;
            return (
              <g key={a}>
                <path d={`M0 0 L${95 * Math.cos(a0)} ${95 * Math.sin(a0)} A95 95 0 0 1 ${95 * Math.cos(a1)} ${95 * Math.sin(a1)} Z`} fill={colors[i % colors.length]} stroke="#fff" strokeWidth="1.5" />
                <text x={60 * Math.cos(mid)} y={60 * Math.sin(mid)} fill="#fff" fontSize="7" fontWeight="700" textAnchor="middle" dominantBaseline="middle" transform={`rotate(${(i + 0.5) * seg} ${60 * Math.cos(mid)} ${60 * Math.sin(mid)})`}>
                  {a.length > 14 ? a.slice(0, 13) + "…" : a}
                </text>
              </g>
            );
          })}
          <circle r="14" fill="#fff" />
        </svg>
      </div>
      <button className="btn btn-primary" onClick={spin} disabled={spinning || disabled}>
        <Gift className="h-4 w-4" /> {spinning ? "Dreht …" : `Glücksrad drehen · ${WHEEL_TOKENS} T`}
      </button>
      {result && <p className="animate-[goal-pop_.5s_ease-out] rounded-2xl bg-magenta/10 px-4 py-2 text-center text-sm font-semibold text-magenta">🎉 {result}</p>}
      <p className="text-center text-[11px] text-muted">Die Aktion führt {getProfile(profileId)?.displayName} live aus. Überraschungen (🌹 🍾 💎) findest du unten auf der Bühne.</p>
    </div>
  );
}

function ShowButton({ label, perMin, disabled, onClick, gold }: { label: string; perMin: number; disabled: boolean; onClick: () => void; gold?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className={cn("btn flex-col !gap-0 !rounded-2xl !py-2", gold ? "btn-gold" : "btn-violet")}>
      <span className="flex items-center gap-1.5"><Video className="h-4 w-4" /> {label}</span>
      <span className="text-[11px] font-normal opacity-80">{perMin} Tokens/Min</span>
    </button>
  );
}
