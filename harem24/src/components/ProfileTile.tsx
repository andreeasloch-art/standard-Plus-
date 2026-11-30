"use client";

import Link from "next/link";
import { useState } from "react";
import { BadgeCheck, Heart } from "lucide-react";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { isSponsored } from "@/lib/boost";
import { profileTags } from "@/lib/filters";
import { useT, type I18nKey } from "@/lib/i18n";
import { isAvailableNow } from "@/lib/trust";
import { activeTourOf, nextTourOf, tourLabel } from "@/lib/extras";
import { ProfileVisual } from "./ProfileVisual";

/** Profilkarte: großes Foto (3:4), darunter Name + Stadt und eine Zeile kleiner Tags. Klick → Profil-Pop-up. */
export function ProfileTile({ profile, onOpen }: { profile: Profile; onOpen?: () => void }) {
  const { t } = useT();
  const [hover, setHover] = useState(false);
  const fav = useStore((s) => s.favorites.includes(profile.id));
  const toggleFavorite = useStore((s) => s.toggleFavorite);
  const openSheet = useUI((s) => s.open);
  const isLive = profile.status === "live";
  const online = profile.status === "online" || isLive;
  const tags = profileTags(profile);
  const plus = useStore((s) => !!s.plusUntil && new Date(s.plusUntil).getTime() > Date.now());
  // Plus = werbefrei: keine Gesponsert-Kennzeichnung
  const sponsored = isSponsored(profile.id) && !plus;
  const tour = activeTourOf(profile.id) ?? nextTourOf(profile.id);
  const availableNow = isAvailableNow(profile);

  return (
    <Link
      href={`/profil/${profile.slug}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        if (onOpen) onOpen();
        else openSheet({ t: "profile", id: profile.id });
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="group block rounded-2xl bg-white p-1.5 ring-1 ring-line transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_36px_-18px_rgb(168_70_168_/_0.45)] hover:ring-2 hover:ring-magenta focus-visible:ring-2 focus-visible:ring-magenta"
    >
      <div className={cn("relative overflow-hidden rounded-xl", profile.vip && "ring-2 ring-champagne")}>
        <ProfileVisual profile={profile} animated={hover && isLive} className="aspect-[3/4] w-full transition-transform duration-500 group-hover:scale-[1.03]" />
        {isLive && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-magenta px-2 py-0.5 text-[11px] font-bold text-white live-pulse">
            <span className="h-1.5 w-1.5 rounded-full bg-white" /> LIVE
          </span>
        )}
        {!isLive && availableNow && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-online px-2 py-0.5 text-[11px] font-bold text-white">
            <span className="h-1.5 w-1.5 rounded-full bg-white live-pulse" /> {t("q_now")}
          </span>
        )}
        {profile.vip && !isLive && <span className="absolute left-2 top-2 rounded-full bg-champagne px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#2b2b2b]">VIP</span>}
        <button
          aria-label={fav ? "Aus Favoriten entfernen" : "Zu Favoriten"}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(profile.id);
          }}
          className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 shadow-sm transition hover:scale-110"
        >
          <Heart className={cn("h-4 w-4", fav ? "fill-magenta text-magenta" : "text-ink")} />
        </button>
      </div>

      <div className="px-1.5 pb-1.5 pt-2.5">
        <div className="flex items-center gap-1.5">
          <h3 className="truncate font-serif text-lg font-semibold leading-tight">{profile.displayName}</h3>
          <span className="text-sm text-muted">{profile.age}</span>
          {online && <span className="h-2 w-2 shrink-0 rounded-full bg-online" aria-label="online" />}
        </div>
        <p className="truncate text-sm text-muted">{profile.city}</p>
        <p className="truncate text-xs font-medium text-violet/80">{profile.kinds.filter((k) => k !== "pornostar").map((k) => t(`k_${k}` as I18nKey)).join(" · ")}</p>
        {tour && <p className="truncate text-xs font-semibold text-violet">✈ {tourLabel(tour)}</p>}
        <div className="mt-1.5 flex flex-wrap gap-1">
          {profile.kinds.includes("pornostar") && <Tag className="bg-champagne/20 text-gold">★ {t("k_pornostar")}</Tag>}
          {tags.verified && <Tag className="text-sky-700 bg-sky-50"><BadgeCheck className="h-3 w-3" /> {t("tag_verified")}</Tag>}
          {tags.new && <Tag className="bg-magenta/10 text-magenta">{t("tag_new")}</Tag>}
          {tags.video && <Tag className="bg-base-2 text-ink">{t("tag_video")}</Tag>}
          {tags.tour && <Tag className="bg-violet/10 text-violet">{t("tag_tour")}</Tag>}
          {tags.duo && <Tag className="bg-magenta/10 text-magenta">{t("tag_duo")}</Tag>}
          {sponsored && <Tag className="bg-champagne/15 text-gold">{t("sponsored")}</Tag>}
          {profile.promo && new Date(profile.promo.until).getTime() > Date.now() && <Tag className="bg-magenta text-white">−{profile.promo.percent} % Abo</Tag>}
        </div>
      </div>
    </Link>
  );
}

function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", className)}>{children}</span>;
}
