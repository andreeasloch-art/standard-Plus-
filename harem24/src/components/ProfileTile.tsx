"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, Crown, Eye, Heart, Plane } from "lucide-react";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { isSponsored } from "@/lib/boost";
import { ProfileVisual } from "./ProfileVisual";

/** Große Profilkarte: Bild, Name, Stadt, Badges. Klick öffnet das Profil-Pop-up. */
export function ProfileTile({ profile, onOpen }: { profile: Profile; onOpen?: () => void }) {
  const [hover, setHover] = useState(false);
  const fav = useStore((s) => s.favorites.includes(profile.id));
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const openSheet = useUI((s) => s.open);
  const isLive = profile.status === "live";

  return (
    <Link
      data-theme="dark"
      href={`/profil/${profile.slug}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        if (onOpen) onOpen();
        else openSheet({ t: "profile", id: profile.id });
      }}
      className={cn(
        "group relative block overflow-hidden rounded-3xl glow-hover",
        profile.vip ? "vip-frame" : "ring-1 ring-line",
      )}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <ProfileVisual profile={profile} animated={hover && isLive} className="aspect-[3/4] w-full transition-transform duration-500 group-hover:scale-[1.03]" />

      <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
        <div className="flex flex-wrap gap-1.5">
          {isLive && (
            <span className="chip live-pulse !border-0 !bg-magenta text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-white" /> Live
            </span>
          )}
          {profile.status === "available_today" && <span className="chip !border-0 !bg-champagne text-black">Heute frei</span>}
          {profile.status === "traveling" && (
            <span className="chip !bg-violet/40 text-white"><Plane className="h-3 w-3" /> {profile.travelDestination}</span>
          )}
        </div>
        <button
          aria-label={fav ? "Aus Favoriten entfernen" : "Zu Favoriten"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(profile.id);
          }}
          className="glass grid h-9 w-9 place-items-center rounded-full opacity-90 transition hover:scale-110"
        >
          <Heart className={cn("h-4 w-4", fav ? "fill-magenta text-magenta" : "text-white")} />
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-4 pt-16">
        <div className="flex items-center gap-1.5">
          <h3 className="truncate font-serif text-xl font-semibold text-white sm:text-2xl">{profile.displayName}</h3>
          {profile.verified && <BadgeCheck className="h-5 w-5 shrink-0 text-sky-400" aria-label="Verifiziert" />}
          {profile.vip && <Crown className="h-4 w-4 shrink-0 text-gold" aria-label="VIP" />}
        </div>
        <div className="flex items-center justify-between gap-2 text-sm text-white/75">
          <span className="truncate">
            {profile.city}
            {isSponsored(profile.id) && <span className="ml-2 text-[10px] uppercase tracking-wider text-white/45">Gesponsert</span>}
          </span>
          {isLive && profile.viewers ? (
            <span className="flex items-center gap-1 text-xs"><Eye className="h-3.5 w-3.5" /> {profile.viewers}</span>
          ) : (
            <span className="text-[9px] font-medium uppercase tracking-wider text-white/40">Demo</span>
          )}
        </div>
      </div>
    </Link>
  );
}
