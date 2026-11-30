"use client";

import { useMemo } from "react";
import { getProfile } from "@/lib/demo-data";
import { storiesOf, storyOrder } from "@/lib/stories";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { ProfileVisual } from "../ProfileVisual";

const RAINBOW = "conic-gradient(from 210deg, #e91e63, #ff7aa8, #f06292, #e91e63)";
const GOLD = "conic-gradient(from 210deg, #f0d48f, #d4a64a, #b8872f, #f0d48f)";

/** Instagram-artige Story-Leiste: Highlights → Harem24-Auswahl → Favoriten */
export function StoryBar() {
  const favorites = useStore((s) => s.favorites);
  const blocked = useStore((s) => s.blocked);
  const seen = useStore((s) => s.seenStories);
  const open = useUI((s) => s.open);
  const order = useMemo(() => storyOrder(favorites, blocked), [favorites, blocked]);
  if (!order.length) return null;

  return (
    <div className="-mx-4 overflow-x-auto px-4 scrollbar-none sm:-mx-6 sm:px-6" role="list" aria-label="Stories">
      <div className="flex gap-3.5 py-1 sm:gap-5">
        {order.map(({ profileId, ring }, i) => {
          const p = getProfile(profileId);
          if (!p) return null;
          const unseen = storiesOf(profileId).some((s) => !seen.includes(s.id));
          const bg = ring === "highlight" ? GOLD : unseen ? RAINBOW : undefined;
          return (
            <button
              key={profileId}
              role="listitem"
              onClick={() => open({ t: "story", order: order.map((o) => o.profileId), index: i })}
              className="group flex w-[4.5rem] shrink-0 flex-col items-center gap-1.5 sm:w-20"
              aria-label={`Story von ${p.displayName}${ring === "highlight" ? " (Empfohlen)" : ""}${unseen ? ", neu" : ""}`}
            >
              <span
                className={cn("relative grid h-[4.25rem] w-[4.25rem] place-items-center rounded-full p-[3px] transition duration-200 group-hover:scale-105 sm:h-[4.75rem] sm:w-[4.75rem]", !bg && "bg-[#e3d5dc]", ring === "highlight" && !unseen && "opacity-60")}
                style={bg ? { background: bg } : undefined}
              >
                <span className="block h-full w-full rounded-full bg-base p-[2.5px]">
                  <span className="block h-full w-full overflow-hidden rounded-full">
                    <ProfileVisual profile={p} className="h-full w-full" />
                  </span>
                </span>
                {ring === "highlight" && (
                  <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-champagne px-1.5 py-px text-[8px] font-bold uppercase tracking-wider text-[#2b2b2b] shadow-sm">Empfohlen</span>
                )}
                {p.status === "live" && ring !== "highlight" && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-md bg-magenta px-1.5 text-[8px] font-bold uppercase text-white">Live</span>
                )}
              </span>
              <span className={cn("w-full truncate text-center text-[11px]", unseen ? "text-ink" : "text-muted")}>{p.displayName}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
