"use client";

import { BadgeCheck, Building2, Check, MapPin, Trophy } from "lucide-react";
import { DEMO_PROFILES, getProfile } from "@/lib/demo-data";
import { AGENCIES } from "@/lib/extras";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Sheet } from "../sheet/Sheet";
import { ProfileVisual } from "../ProfileVisual";
import { ProfileTile } from "../ProfileTile";
import { LoginHint } from "../LoginHint";

/** Abstimmung „Model des Monats“ – eine Stimme pro Monat, Ergebnis zum Monatsende */
export function VoteSheet({ depth }: { depth: number }) {
  const user = useStore((s) => s.user);
  const vote = useStore((s) => s.modelVote);
  const voteModel = useStore((s) => s.voteModel);
  const month = new Date().toISOString().slice(0, 7);
  const voted = vote?.month === month ? vote.profileId : undefined;
  const monthName = new Date().toLocaleDateString("de-DE", { month: "long", year: "numeric" });
  const candidates = DEMO_PROFILES.filter((p) => p.verified);

  return (
    <Sheet depth={depth} size="lg" title={<span className="flex items-center gap-2"><Trophy className="h-6 w-6 text-champagne" /> Model des Monats · {monthName}</span>}>
      {!user ? (
        <LoginHint text="Melde dich an, um abzustimmen." />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">
            {voted ? `Deine Stimme: ${getProfile(voted)?.displayName}. ` : "Eine Stimme pro Monat. "}
            Das Ergebnis wird am Monatsende bekanntgegeben – die Gewinnerin erhält einen kostenlosen Story-Highlight-Boost.
          </p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {candidates.map((p) => (
              <button
                key={p.id}
                disabled={!!voted}
                onClick={() => voteModel(p.id)}
                className={cn("relative overflow-hidden rounded-2xl p-1 text-left ring-1 transition", voted === p.id ? "ring-2 ring-champagne" : "ring-line enabled:hover:ring-magenta", voted && voted !== p.id && "opacity-50")}
              >
                <ProfileVisual profile={p} className="aspect-[3/4] w-full rounded-xl" />
                <div className="px-1 py-1.5 text-sm font-semibold">{p.displayName}</div>
                {voted === p.id && <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-champagne text-[#2b2b2b]"><Check className="h-4 w-4" /></span>}
              </button>
            ))}
          </div>
        </>
      )}
    </Sheet>
  );
}

/** Agentur- / Club-Profil mit allen gelisteten Anbieter:innen */
export function AgencySheet({ id, depth }: { id: string; depth: number }) {
  const a = AGENCIES.find((x) => x.id === id);
  if (!a) return null;
  const profiles = a.profileIds.map(getProfile).filter(Boolean) as NonNullable<ReturnType<typeof getProfile>>[];
  return (
    <Sheet
      depth={depth}
      size="xl"
      header={
        <div className="flex items-center gap-4 px-5 pb-3 pt-5 pr-14">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-white" style={{ background: `linear-gradient(135deg, hsl(${a.hue} 70% 60%), hsl(${a.hue + 30} 60% 45%))` }}>
            <Building2 className="h-8 w-8" />
          </span>
          <div>
            <div className="flex items-center gap-2 font-serif text-2xl">
              {a.name} {a.verifiedBusiness && <BadgeCheck className="h-5 w-5 text-sky-500" aria-label="Gewerbe geprüft" />}
            </div>
            <div className="flex items-center gap-1 text-sm text-muted"><MapPin className="h-4 w-4" /> {a.city} · {a.kind === "club" ? "Club" : "Agentur"} · {profiles.length} Profile</div>
          </div>
        </div>
      }
    >
      <p className="mb-4 text-sm text-ink/80">{a.about}</p>
      {profiles.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {profiles.map((p) => <ProfileTile key={p.id} profile={p} />)}
        </div>
      ) : (
        <p className="py-10 text-center text-muted">Noch keine Profile gelistet.</p>
      )}
      <p className="mt-4 text-[11px] text-muted">Agenturen & Clubs werden als Gewerbe geprüft. Jede gelistete Person ist zusätzlich selbst KYC-verifiziert und kann ihr Profil jederzeit lösen.</p>
    </Sheet>
  );
}
