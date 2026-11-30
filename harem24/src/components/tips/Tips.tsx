"use client";

import { useEffect, useState } from "react";
import { Heart, Send } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { QUICK_TIPS_EUR, TOKENS_PER_EUR, tipMenuOf } from "@/lib/extras";
import { useStore } from "@/lib/store";
import { useUI, type SheetSpec } from "@/lib/ui";
import { cn, eur } from "@/lib/utils";
import { Sheet } from "../sheet/Sheet";
import { ProfileVisual } from "../ProfileVisual";
import { LoginHint } from "../LoginHint";

type TipCtx = Extract<SheetSpec, { t: "tip" }>["context"];

/** Pinker Herz-Button – öffnet das Trinkgeld-Pop-up */
export function TipButton({
  profileId,
  context,
  convId,
  label,
  className,
  size = "md",
}: {
  profileId: string;
  context: TipCtx;
  convId?: string;
  label?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const open = useUI((s) => s.open);
  const dims = size === "sm" ? "h-7 w-7" : size === "lg" ? "h-12 w-12" : "h-9 w-9";
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        open({ t: "tip", profileId, context, convId });
      }}
      aria-label={label ?? "Trinkgeld geben"}
      title={label ?? "Trinkgeld geben"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-magenta font-semibold text-white shadow-[0_6px_16px_-6px_var(--color-magenta)] transition hover:scale-105 active:scale-95",
        label ? "px-3.5 py-2 text-sm" : dims,
        className,
      )}
    >
      <Heart className={cn("fill-white", size === "lg" ? "h-6 w-6" : size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4")} />
      {label}
    </button>
  );
}

/** Aufsteigende Herzen – bei Trinkgeld und erreichten Zielen */
export function HeartBurst({ trigger, count = 14 }: { trigger: number; count?: number }) {
  const [bursts, setBursts] = useState<number[]>([]);
  useEffect(() => {
    if (!trigger) return;
    setBursts((b) => [...b, trigger]);
    const t = setTimeout(() => setBursts((b) => b.filter((x) => x !== trigger)), 1600);
    return () => clearTimeout(t);
  }, [trigger]);
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 h-0" aria-hidden>
      {bursts.map((b) => (
        <div key={b} className="heart-burst">
          {Array.from({ length: count }).map((_, i) => (
            <span
              key={i}
              style={{
                ["--dx" as string]: `${(i - count / 2) * 18}px`,
                ["--rot" as string]: `${(i % 2 ? 1 : -1) * (10 + i * 3)}deg`,
                animationDelay: `${(i % 5) * 70}ms`,
                fontSize: `${14 + (i % 4) * 6}px`,
              }}
            >
              ♥
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

const CONTEXT_LABEL: Record<TipCtx, string> = {
  profil: "für das Profil",
  beitrag: "für den Beitrag",
  story: "für die Story",
  nachricht: "im Chat",
  stream: "im Live-Stream",
};

export function TipSheet({ profileId, context, convId, preset, depth }: { profileId: string; context: TipCtx; convId?: string; preset?: string; depth: number }) {
  const profile = getProfile(profileId);
  const user = useStore((s) => s.user);
  const balance = useStore((s) => s.balance);
  const sendTip = useStore((s) => s.sendTip);
  const close = useUI((s) => s.close);
  const menu = profile ? tipMenuOf(profile) : [];
  const presetItem = menu.find((m) => m.id === preset);
  const [tokens, setTokens] = useState(presetItem?.tokens ?? QUICK_TIPS_EUR[1] * TOKENS_PER_EUR);
  const [custom, setCustom] = useState("");
  const [menuItem, setMenuItem] = useState<string | undefined>(presetItem?.label);
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(0);
  if (!profile) return null;

  const amount = custom ? Math.max(1, Math.floor(Number(custom) || 0)) : tokens;

  const send = () => {
    if (!amount) return;
    const r = sendTip({ profileId, tokens: amount, context, message: message.trim() || undefined, menuItem }, convId);
    if (r.ok) {
      setSent(Date.now());
      setTimeout(close, 1300);
    }
  };

  return (
    <Sheet
      depth={depth}
      size="sm"
      header={
        <div className="flex items-center gap-3 px-5 pb-2 pt-5 pr-14">
          <ProfileVisual profile={profile} className="h-12 w-12 rounded-full" />
          <div>
            <div className="font-serif text-xl">Trinkgeld für {profile.displayName}</div>
            <div className="text-xs text-muted">{CONTEXT_LABEL[context]} · Guthaben {balance} Tokens</div>
          </div>
        </div>
      }
      footer={
        user ? (
          <button onClick={send} disabled={!amount || !!sent} className="btn btn-primary w-full !py-3">
            <Heart className="h-4 w-4 fill-white" /> {sent ? "Gesendet ♥" : `${amount} Tokens senden (${eur(amount / TOKENS_PER_EUR)})`}
          </button>
        ) : undefined
      }
    >
      <div className="relative space-y-4">
        <HeartBurst trigger={sent} />
        {!user ? (
          <LoginHint text="Melde dich an, um Trinkgeld zu geben." />
        ) : (
          <>
            <div className="grid grid-cols-4 gap-2">
              {QUICK_TIPS_EUR.map((e) => {
                const t = e * TOKENS_PER_EUR;
                const on = !custom && tokens === t && !menuItem;
                return (
                  <button
                    key={e}
                    onClick={() => {
                      setTokens(t);
                      setCustom("");
                      setMenuItem(undefined);
                    }}
                    className={cn("rounded-2xl border p-3 text-center transition", on ? "border-magenta bg-magenta text-white" : "border-line hover:border-magenta/60")}
                  >
                    <div className="text-lg font-bold">{e} €</div>
                    <div className={cn("text-[11px]", on ? "text-white/80" : "text-muted")}>{t} T</div>
                  </button>
                );
              })}
            </div>
            <label className="block">
              <span className="label">Eigener Betrag (Tokens)</span>
              <input
                className="input"
                inputMode="numeric"
                placeholder="z. B. 75"
                value={custom}
                onChange={(e) => {
                  setCustom(e.target.value.replace(/\D/g, "").slice(0, 5));
                  setMenuItem(undefined);
                }}
              />
            </label>
            {menu.length > 0 && (
              <div>
                <span className="label">Trinkgeld-Menü von {profile.displayName}</span>
                <div className="space-y-1.5">
                  {menu.map((m) => {
                    const on = menuItem === m.label && !custom;
                    return (
                      <button
                        key={m.id}
                        onClick={() => {
                          setMenuItem(m.label);
                          setTokens(m.tokens);
                          setCustom("");
                        }}
                        className={cn("flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm transition", on ? "border-magenta bg-magenta/5 text-magenta" : "border-line hover:border-magenta/50")}
                      >
                        <span>{m.label}</span>
                        <b>{m.tokens} T</b>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            <label className="block">
              <span className="label">Nachricht (optional)</span>
              <div className="relative">
                <input className="input pr-10" maxLength={140} placeholder="Ein paar liebe Worte …" value={message} onChange={(e) => setMessage(e.target.value)} />
                <Send className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              </div>
            </label>
          </>
        )}
      </div>
    </Sheet>
  );
}
