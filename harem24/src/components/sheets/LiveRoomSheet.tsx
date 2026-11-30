"use client";

import { useState } from "react";
import { BadgeCheck, Crown, Eye, Gift, Send, Video } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { useStore, uid } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { Sheet } from "../sheet/Sheet";
import { ProfileVisual } from "../ProfileVisual";

const TIPS = [5, 10, 25, 50, 100];

/**
 * Live-Raum: Free-Chat (öffentlich, Trinkgeld) → Private Show → Exklusiv-Show.
 * Produktion: LiveKit-Room (WebRTC), Chat via Realtime-Channel, Show-Anfragen an die Anbieterin,
 * Minutenabrechnung erst nach ihrer Annahme. Demo: Bühne ist ein Platzhalter – es gibt keine
 * simulierten Zuschauer-Nachrichten und keine automatische Annahme.
 */
export function LiveRoomSheet({ id, depth }: { id: string; depth: number }) {
  const profile = getProfile(id);
  const user = useStore((s) => s.user);
  const spend = useStore((s) => s.spend);
  const requestShow = useStore((s) => s.requestShow);
  const pending = useStore((s) => s.showRequests.find((r) => r.profileId === id));
  const open = useUI((s) => s.open);
  const [msgs, setMsgs] = useState<{ id: string; text: string; tip?: number }[]>([]);
  const [text, setText] = useState("");
  if (!profile) return null;
  const live = profile.status === "live";

  const tip = (n: number) => {
    if (!user) return open({ t: "wallet" });
    if (spend(n, "tip", `Trinkgeld Live – ${profile.displayName}`, id).ok) setMsgs((m) => [...m, { id: uid(), text: `${n} Tokens Trinkgeld`, tip: n }]);
  };

  const header = (
    <div className="flex items-center gap-3 px-4 pb-3 pt-4 pr-14">
      <ProfileVisual profile={profile} className="h-10 w-10 rounded-full" />
      <div className="min-w-0">
        <button className="flex items-center gap-1 font-semibold" onClick={() => open({ t: "profile", id })}>
          {profile.displayName} {profile.verified && <BadgeCheck className="h-4 w-4 text-sky-400" />} {profile.vip && <Crown className="h-4 w-4 text-gold" />}
        </button>
        <div className="flex items-center gap-2 text-xs text-muted">
          {live ? <><span className="h-2 w-2 rounded-full bg-magenta live-pulse" /> Free-Chat · <Eye className="h-3.5 w-3.5" /> {profile.viewers}</> : "Gerade offline"}
        </div>
      </div>
    </div>
  );

  return (
    <Sheet depth={depth} variant="full" header={header} bodyClassName="p-0" label={`Live: ${profile.displayName}`}>
      <div className="grid h-full min-h-0 lg:grid-cols-[1fr_360px]">
        {/* Bühne */}
        <div data-theme="dark" className="relative min-h-[42dvh] overflow-hidden bg-black lg:min-h-0">
          <ProfileVisual profile={profile} animated={live} className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-x-0 top-0 flex justify-between p-3">
            {live ? <span className="chip live-pulse !border-0 !bg-magenta text-white">● LIVE</span> : <span className="chip text-white">Offline</span>}
            <span className="chip !bg-black/50 text-white/70">Demo-Stream</span>
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-4">
            <div className="flex flex-wrap gap-2">
              {TIPS.map((n) => (
                <button key={n} onClick={() => tip(n)} disabled={!live} className="chip !border-0 !bg-champagne !px-3 !py-1.5 !text-sm font-bold text-black transition active:scale-95 disabled:opacity-40">
                  <Gift className="h-3.5 w-3.5" /> {n}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chat & Shows */}
        <div className="flex min-h-0 flex-col border-l border-line">
          <div className="grid grid-cols-2 gap-2 border-b border-line p-3">
            <ShowButton label="Private Show" perMin={profile.privateShowPerMinute} disabled={!live || !!pending} onClick={() => (user ? requestShow(id, "private") : open({ t: "wallet" }))} />
            <ShowButton label="Exklusiv-Show" perMin={profile.privateShowPerMinute * 2} disabled={!live || !!pending} onClick={() => (user ? requestShow(id, "exklusiv") : open({ t: "wallet" }))} gold />
          </div>
          {pending && (
            <p className="border-b border-line bg-violet/10 px-4 py-2 text-xs text-violet-200">
              {pending.kind === "private" ? "Private" : "Exklusiv"}-Show angefragt – {profile.displayName} entscheidet selbst. Abgerechnet wird erst ab Annahme ({pending.perMin} T/Min).
            </p>
          )}
          <div className="min-h-[18dvh] flex-1 space-y-2 overflow-y-auto p-3 text-sm">
            <p className="text-center text-[11px] text-muted">Öffentlicher Free-Chat · sei respektvoll</p>
            {msgs.map((m) => (
              <p key={m.id} className={cn("rounded-2xl px-3 py-1.5", m.tip ? "bg-gold/15 text-gold" : "bg-ink/5")}>
                <b>{user?.username ?? "Du"}:</b> {m.text}
              </p>
            ))}
          </div>
          <form
            className="flex gap-2 border-t border-line p-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim() || !user || !live) return;
              setMsgs((m) => [...m, { id: uid(), text: text.trim() }]);
              setText("");
            }}
          >
            <input className="input !rounded-full" placeholder={user ? (live ? "Nachricht an alle …" : "Offline") : "Anmelden zum Chatten"} value={text} onChange={(e) => setText(e.target.value)} disabled={!user || !live} maxLength={300} />
            <button className="btn btn-primary !p-2.5" aria-label="Senden" disabled={!user || !live}><Send className="h-5 w-5" /></button>
          </form>
        </div>
      </div>
    </Sheet>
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
