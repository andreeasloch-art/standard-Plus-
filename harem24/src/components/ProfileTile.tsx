"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, Crown, Eye, Heart } from "lucide-react";
import type { Profile } from "@/lib/types";
import { OFFER_LABELS } from "@/lib/config";
import { cn, eur, minPrice } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { ProfileVisual } from "./ProfileVisual";
import { StatusBadge } from "./StatusBadge";

export function ProfileTile({ profile, size = "md" }: { profile: Profile; size?: "md" | "lg" }) {
  const [hover, setHover] = useState(false);
  const fav = useStore((s) => s.favorites.includes(profile.id));
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const isLive = profile.status === "live";

  return (
    <Link
      data-theme="dark"
      href={`/profil/${profile.slug}`}
      className={cn(
        "group relative block overflow-hidden rounded-2xl glow-hover",
        profile.vip ? "vip-frame" : "ring-1 ring-line",
      )}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      <ProfileVisual profile={profile} animated={hover && isLive} className="aspect-[3/4] w-full" />

      {/* Hover = Live-Vorschau (in Produktion: stummgeschaltetes Low-Res-Preview des LiveKit-Streams) */}
      {hover && isLive && (
        <div className="absolute inset-x-0 top-10 flex justify-center">
          <span className="glass rounded-full px-3 py-1 text-[11px] font-semibold text-white/90">▶ Live-Vorschau</span>
        </div>
      )}

      <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
        <StatusBadge profile={profile} className="text-[10px]" />
        <button
          aria-label={fav ? "Aus Favoriten entfernen" : "Zu Favoriten"}
          onClick={(e) => {
            e.preventDefault();
            toggleFavorite(profile.id);
          }}
          className="glass grid h-8 w-8 place-items-center rounded-full"
        >
          <Heart className={cn("h-4 w-4", fav ? "fill-magenta text-magenta" : "text-white")} />
        </button>
      </div>

      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-3 pt-12">
        <div className="flex items-center gap-1.5">
          <h3 className={cn("font-serif font-semibold text-white", size === "lg" ? "text-2xl" : "text-lg")}>
            {profile.displayName}, {profile.age}
          </h3>
          {profile.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-sky-400" aria-label="Verifiziert" />}
          {profile.vip && <Crown className="h-4 w-4 shrink-0 text-gold" aria-label="VIP" />}
        </div>
        <p className="truncate text-xs text-white/70">
          {profile.city} · {profile.offers.map((o) => OFFER_LABELS[o]).join(" · ")}
        </p>
        <div className="mt-1.5 flex items-center justify-between text-xs">
          {minPrice(profile) > 0 ? (
            <span className="font-semibold text-gold">ab {eur(minPrice(profile))}</span>
          ) : (
            <span className="text-gold">Sugar</span>
          )}
          {isLive && profile.viewers && (
            <span className="flex items-center gap-1 text-white/80">
              <Eye className="h-3.5 w-3.5" /> {profile.viewers}
            </span>
          )}
        </div>
      </div>
      {profile.topListing && (
        <span className="absolute right-2.5 top-12 rounded-md bg-champagne px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-black">
          Top
        </span>
      )}
      <span className="absolute bottom-[4.6rem] right-2.5 rounded bg-black/50 px-1 text-[9px] font-medium uppercase tracking-wider text-white/60">
        Demo
      </span>
    </Link>
  );
}
