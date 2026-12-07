"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, BadgeCheck, Coins, Heart, ImagePlus, Languages, Lock, Mic, MoreVertical, Send, Square, Timer, Video, ShieldAlert } from "lucide-react";
import { tipBeforeFirstMessage } from "@/lib/extras";
import { useUI } from "@/lib/ui";
import { useT } from "@/lib/i18n";
import { useTranslated } from "@/lib/translate";
import { TipButton } from "./tips/Tips";
import { bannedWordsFor, hitsBannedWord, scanMessage } from "@/lib/safety";
import { getProfile } from "@/lib/demo-data";
import { useStore } from "@/lib/store";
import { cn, tokensToEur } from "@/lib/utils";
import type { ChatMessage } from "@/lib/types";
import { ProfileVisual } from "@/components/ProfileVisual";
import { StatusBadge } from "@/components/StatusBadge";
import { ReportDialog } from "@/components/ReportDialog";


export function ChatView({ convId: id, embedded = false }: { convId: string; embedded?: boolean }) {
  const router = useRouter();
  const user = useStore((s) => s.user);
  const conv = useStore((s) => s.conversations.find((c) => c.id === id));
  const balance = useStore((s) => s.balance);
  const spend = useStore((s) => s.spend);
  const sendMessage = useStore((s) => s.sendMessage);
  const unlockMessage = useStore((s) => s.unlockMessage);
  const block = useStore((s) => s.block);
  const [text, setText] = useState("");
  /** Warnung vor dem Senden (Kontaktdaten) bzw. Sperre (Zahlung außerhalb) */
  const [risk, setRisk] = useState<{ block: boolean; reasons: string[]; confirmedFor?: string } | null>(null);
  const [autoTranslate, setAutoTranslate] = useState(false);
  const openSheet = useUI((s) => s.open);
  const { lang } = useT();
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [minuteSession, setMinuteSession] = useState<{ startedAt: number; charged: number } | null>(null);
  const [, tick] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<MediaRecorder | null>(null);

  const profile = conv ? getProfile(conv.profileId) : undefined;
  const pricing = profile?.chatPricing;

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [conv?.messages.length]);

  // Minutenabrechnung: jede angefangene Minute wird vorab belastet; Session endet bei leerem Wallet.
  useEffect(() => {
    if (!minuteSession || pricing?.mode !== "per_minute" || !profile) return;
    const t = setInterval(() => {
      tick((n) => n + 1);
      const elapsedMin = Math.floor((Date.now() - minuteSession.startedAt) / 60000) + 1;
      if (elapsedMin > minuteSession.charged) {
        const r = spend(pricing.tokens, "chat_minute", `Chat-Minute mit ${profile.displayName}`, profile.id);
        if (r.ok) setMinuteSession((s) => (s ? { ...s, charged: s.charged + 1 } : s));
        else setMinuteSession(null);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [minuteSession, pricing, profile, spend]);

  if (!user)
    return (
      <div className="p-6 text-center">
        <Link href={`/anmelden?next=/chat/${id}`} className="btn btn-primary">Anmelden</Link>
      </div>
    );
  if (!conv || !profile || !pricing)
    return (
      <div className="p-6 text-center text-muted">
        Chat nicht gefunden. <Link href="/chat" className="text-magenta">Zur Übersicht</Link>
      </div>
    );

  const tipFirst = tipBeforeFirstMessage(profile);
  const gated = tipFirst > 0 && !conv.messages.some((m) => m.from === "me");
  const canSend = !gated && (pricing.mode !== "per_minute" || !!minuteSession);

  /** Kosten pro Nachricht abbuchen (falls eingestellt) und Nachricht senden */
  const deliver = (msg: Omit<ChatMessage, "id" | "at" | "from">) => {
    if (pricing.mode === "per_message") {
      const r = spend(pricing.tokens, "chat_message", `Nachricht an ${profile.displayName}`, profile.id);
      if (!r.ok) return false;
      msg = { ...msg, tokens: pricing.tokens };
    }
    sendMessage(conv.id, msg);
    return true;
  };

  const onSend = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || !canSend) return;
    const blockedWord = hitsBannedWord(t, bannedWordsFor(profile));
    if (blockedWord) return setRisk({ block: true, reasons: [`„${blockedWord}“ – ${profile.displayName} möchte solche Nachrichten nicht erhalten (ihre Grenzen)`] });
    const scan = scanMessage(t);
    if (scan.block) return setRisk({ block: true, reasons: scan.reasons });
    if (scan.warn && risk?.confirmedFor !== t) return setRisk({ block: false, reasons: scan.reasons });
    if (deliver({ kind: "text", text: t })) {
      setText("");
      setRisk(null);
    }
  };


  const toggleVoice = async () => {
    if (recording) {
      recRef.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const rec = new MediaRecorder(stream);
      recRef.current = rec;
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        deliver({ kind: "voice", mediaUrl: URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })) });
      };
      rec.start();
      setRecording(true);
    } catch {
      alert("Kein Mikrofonzugriff.");
    }
  };

  const elapsed = minuteSession ? Math.floor((Date.now() - minuteSession.startedAt) / 1000) : 0;

  return (
    <div className={embedded ? "flex min-h-0 flex-1 flex-col" : "mx-auto flex h-dvh max-w-3xl flex-col lg:h-[calc(100dvh-5rem)]"}>
      {/* Header */}
      <header className={embedded ? "hidden" : undefined}>
      <div className="glass flex items-center gap-3 border-x-0 border-t-0 px-3 py-2.5 lg:mt-3 lg:rounded-t-2xl lg:border">
        <button onClick={() => router.push("/chat")} className="btn btn-ghost !p-2" aria-label="Zurück">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Link href={`/profil/${profile.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
          <ProfileVisual profile={profile} className="h-10 w-10 shrink-0 rounded-full" />
          <div className="min-w-0">
            <div className="flex items-center gap-1 font-semibold">
              {profile.displayName} {profile.verified && <BadgeCheck className="h-4 w-4 text-sky-400" />}
            </div>
            <StatusBadge profile={profile} className="!px-1.5 !py-0 text-[10px]" />
          </div>
        </Link>
        <button
          className="btn btn-violet !px-3 !py-2"
          onClick={() => openSheet(profile.status === "live" ? { t: "live", id: profile.id } : { t: "profile", id: profile.id, tab: "video" })}
          aria-label={profile.status === "live" ? `Live-Show von ${profile.displayName} öffnen` : "Videochat anfragen"}
          title={profile.status === "live" ? "Live-Show öffnen" : "Videochat anfragen"}
        >
          <Video className="h-4 w-4" />
        </button>
        <div className="relative">
          <button className="btn btn-ghost !p-2" onClick={() => setMenuOpen(!menuOpen)} aria-label="Mehr">
            <MoreVertical className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div className="glass absolute right-0 top-11 z-20 w-48 rounded-xl p-1 text-sm">
              <button className="block w-full rounded-lg px-3 py-2 text-left hover:bg-ink/5" onClick={() => { setReportOpen(true); setMenuOpen(false); }}>Melden</button>
              <button className="block w-full rounded-lg px-3 py-2 text-left text-red-300 hover:bg-ink/5" onClick={() => { block(profile.id); router.push("/chat"); }}>Blockieren</button>
            </div>
          )}
        </div>
      </div>
      </header>

      {/* Preis-Hinweis */}
      <div className="flex items-center justify-between gap-2 border-b border-line bg-base-2 px-4 py-2 text-xs">
        <span className="text-muted">
          {pricing.mode === "free" && "Chat kostenlos – von der Anbieterin so eingestellt"}
          {pricing.mode === "per_message" && <>Jede Nachricht kostet <b className="text-gold">{pricing.tokens} Tokens</b> ({tokensToEur(pricing.tokens)})</>}
          {pricing.mode === "per_minute" && <>Minutenchat: <b className="text-gold">{pricing.tokens} Tokens/Min</b> ({tokensToEur(pricing.tokens)})</>}
        </span>
        <span className="flex items-center gap-3">
          <button onClick={() => setAutoTranslate(!autoTranslate)} className={cn("flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold", autoTranslate ? "bg-magenta text-white" : "text-muted hover:text-ink")} aria-pressed={autoTranslate} title="Automatisch übersetzen">
            <Languages className="h-3.5 w-3.5" /> Übersetzen
          </button>
          <span className="flex items-center gap-1 font-semibold text-gold">
            <Coins className="h-3.5 w-3.5" /> {balance}
          </span>
        </span>
      </div>

      {/* Nachrichten */}
      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-base px-3 py-4">
        {conv.messages.map((m) => (
          <Bubble key={m.id} m={m} onUnlock={() => unlockMessage(conv.id, m.id)} name={profile.displayName} watermark={`harem24 · ${user.username}`} profile={profile} convId={conv.id} translate={autoTranslate} lang={lang} />
        ))}
        <p className="pt-2 text-center text-[11px] text-muted">
          Antworten kommen persönlich von {profile.displayName}, sobald sie online ist – keine Bots, keine Moderator:innen.
        </p>
      </div>

      {/* Eingabe */}
      <div className={cn("border-t border-line bg-base-2 p-2", embedded ? "" : "pb-[calc(0.5rem+env(safe-area-inset-bottom))] lg:rounded-b-2xl")}>
        {pricing.mode === "per_minute" && (
          <div className="mb-2 flex items-center justify-between rounded-xl bg-base px-3 py-2 text-sm">
            {minuteSession ? (
              <>
                <span className="flex items-center gap-2"><Timer className="h-4 w-4 text-magenta" /> {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")} · {minuteSession.charged * pricing.tokens} T</span>
                <button className="btn btn-ghost !py-1.5" onClick={() => setMinuteSession(null)}>Beenden</button>
              </>
            ) : (
              <>
                <span className="text-muted">Minutenchat starten, um zu schreiben</span>
                <button
                  className="btn btn-primary !py-1.5"
                  onClick={() => {
                    const r = spend(pricing.tokens, "chat_minute", `Chat-Minute mit ${profile.displayName}`, profile.id);
                    if (r.ok) setMinuteSession({ startedAt: Date.now(), charged: 1 });
                  }}
                >
                  Starten
                </button>
              </>
            )}
          </div>
        )}
        {gated && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-magenta/10 px-3 py-2 text-sm">
            <span>{profile.displayName} freut sich über ein Trinkgeld vor der ersten Nachricht (ab {tipFirst} Tokens).</span>
            <button className="btn btn-primary !py-1.5" onClick={() => openSheet({ t: "tip", profileId: profile.id, context: "nachricht", convId: conv.id })}>
              <Heart className="h-4 w-4 fill-white" /> Trinkgeld
            </button>
          </div>
        )}
        {risk && (
          <div role="alert" className={cn("mb-2 rounded-2xl p-3 text-sm", risk.block ? "bg-red-50 text-red-800" : "bg-champagne/15 text-ink")}>
            <b className="flex items-center gap-1.5"><ShieldAlert className="h-4 w-4" /> {risk.block ? "Nicht gesendet – Schutz vor Abzocke" : "Kurz prüfen"}</b>
            <p className="mt-1 text-xs leading-snug">
              {risk.block
                ? `Deine Nachricht enthält: ${risk.reasons.join(", ")}. Zahlungen laufen bei Harem24 nur über die Plattform – dann bist du bei Problemen abgesichert und bekommst dein Geld zurück.`
                : `Deine Nachricht enthält: ${risk.reasons.join(", ")}. Außerhalb von Harem24 können wir dich nicht schützen – teile Kontaktdaten am besten erst nach einer bestätigten Buchung.`}
            </p>
            <div className="mt-2 flex gap-2">
              {!risk.block && <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => setRisk({ ...risk, confirmedFor: text.trim() })}>Verstanden, trotzdem senden</button>}
              <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => setRisk(null)}>{risk.block ? "OK" : "Ändern"}</button>
            </div>
          </div>
        )}
        <form onSubmit={onSend} className="flex items-center gap-1.5">
          <TipButton profileId={profile.id} context="nachricht" convId={conv.id} className="!h-10 !w-10" />
          <button type="button" className="btn btn-ghost !p-2.5" onClick={() => fileRef.current?.click()} aria-label="Bild senden" disabled={!canSend}>
            <ImagePlus className="h-5 w-5" />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) deliver({ kind: "image", mediaUrl: URL.createObjectURL(f) });
              e.target.value = "";
            }}
          />
          <input
            className="input !rounded-full"
            placeholder={canSend ? "Nachricht schreiben …" : gated ? "Erst Trinkgeld senden" : "Minutenchat starten"}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={!canSend}
            maxLength={2000}
          />
          {text.trim() ? (
            <button className="btn btn-primary !p-2.5" aria-label="Senden" disabled={!canSend}>
              <Send className="h-5 w-5" />
            </button>
          ) : (
            <button type="button" className={cn("btn !p-2.5", recording ? "bg-red-600 text-white" : "btn-ghost")} onClick={toggleVoice} aria-label="Sprachnachricht" disabled={!canSend}>
              {recording ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>
          )}
        </form>
      </div>
      {reportOpen && <ReportDialog profileId={profile.id} name={profile.displayName} onClose={() => setReportOpen(false)} />}
    </div>
  );
}

function Bubble({
  m,
  onUnlock,
  name,
  watermark,
  profile,
  convId,
  translate,
  lang,
}: {
  m: ChatMessage;
  onUnlock: () => void;
  name: string;
  watermark: string;
  profile: NonNullable<ReturnType<typeof getProfile>>;
  convId: string;
  translate: boolean;
  lang: string;
}) {
  const tr = useTranslated(m.from === "them" ? m.text : undefined, translate, lang.toUpperCase());
  if (m.kind === "system")
    return <p className="mx-auto max-w-xs rounded-full bg-magenta/10 px-3 py-1.5 text-center text-xs text-magenta">{m.text}</p>;

  const mine = m.from === "me";
  const time = new Date(m.at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className={cn("group flex items-end gap-1.5", mine ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[78%] rounded-2xl px-3.5 py-2 text-sm", mine ? "rounded-br-sm bg-magenta text-white" : "rounded-bl-sm bg-base-3")}>
        {m.auto && <p className="mb-1 text-[10px] uppercase tracking-wider text-muted">Automatische Begrüßung von {name}</p>}
        {m.kind === "text" && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
        {m.kind === "text" && !mine && scanMessage(m.text).reasons.length > 0 && (
          <p className="mt-1.5 flex items-start gap-1 rounded-lg bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700">
            <ShieldAlert className="mt-0.5 h-3 w-3 shrink-0" /> Achtung: Bezahle nie außerhalb von Harem24 und gib keine Gutscheincodes weiter.
          </p>
        )}
        {tr && (
          <p className="mt-1 border-t border-ink/10 pt-1 text-xs text-muted">
            {tr.available ? <>🌐 {tr.text}</> : "🌐 Übersetzung nicht verfügbar (DeepL-Schlüssel fehlt)"}
          </p>
        )}
        {m.kind === "image" && m.mediaUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.mediaUrl} alt="Gesendetes Bild" className="protected max-h-64 rounded-lg" onContextMenu={(e) => e.preventDefault()} />
        )}
        {m.kind === "voice" && m.mediaUrl && <audio src={m.mediaUrl} controls className="h-9 max-w-56" />}
        {m.kind === "tip" && (
          <p className="flex items-center gap-1.5 font-semibold">
            <Heart className="h-4 w-4 fill-current" /> Trinkgeld: {m.tokens} Tokens
          </p>
        )}
        {m.kind === "tip" && m.text && <p className="mt-0.5 text-xs opacity-90">„{m.text}“</p>}
        {m.kind === "ppv" &&
          (m.unlocked ? (
            <div>
              <ProfileVisual profile={profile} variant={21} className="aspect-[4/5] w-56 rounded-lg" watermark={watermark} />
              <p className="mt-1.5">{m.text}</p>
            </div>
          ) : (
            <div className="w-56">
              <div className="relative overflow-hidden rounded-lg">
                <ProfileVisual profile={profile} variant={21} blurred className="aspect-[4/5] w-full" />
                <div className="absolute inset-0 grid place-items-center bg-black/30">
                  <Lock className="h-7 w-7 text-gold" />
                </div>
              </div>
              <p className="mt-1.5">{m.text}</p>
              <button className="btn btn-gold mt-2 w-full !py-2" onClick={onUnlock}>
                Für {m.tokens} Tokens freischalten
              </button>
            </div>
          ))}
        <div className={cn("mt-1 flex items-center justify-end gap-1.5 text-[10px]", mine ? "text-white/70" : "text-muted")}>
          {mine && m.tokens && m.kind !== "tip" ? <span>−{m.tokens} T</span> : null}
          {time}
        </div>
      </div>
      {!mine && m.kind !== "ppv" && (
        <TipButton profileId={profile.id} context="nachricht" convId={convId} size="sm" className="opacity-70 transition group-hover:opacity-100" label={undefined} />
      )}
    </div>
  );
}
