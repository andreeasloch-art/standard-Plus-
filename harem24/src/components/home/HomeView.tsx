"use client";

import { useMemo } from "react";
import { Compass, Gem, Radio, Search, ShoppingBag, Sparkles } from "lucide-react";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { DEMO_PRODUCTS } from "@/lib/shop";
import { useStore } from "@/lib/store";
import { useUI, type SheetSpec } from "@/lib/ui";
import { cn, rank } from "@/lib/utils";
import { ProfileTile } from "../ProfileTile";
import { StoryBar } from "../stories/StoryBar";

const TILES: { spec: SheetSpec; label: string; icon: React.ComponentType<{ className?: string }>; bg: string; count: () => string; wide?: boolean; light?: boolean }[] = [
  {
    spec: { t: "category", key: "live" },
    label: "Live",
    icon: Radio,
    bg: "from-violet via-[#6d28d9] to-magenta",
    count: () => `${DEMO_PROFILES.filter((p) => p.status === "live").length} jetzt live`,
    wide: true,
  },
  { spec: { t: "category", key: "escort" }, label: "Escort", icon: Sparkles, bg: "from-magenta via-[#c2185b] to-[#5b0f33]", count: () => `${DEMO_PROFILES.filter((p) => p.offers.some((o) => o !== "sugar")).length} Profile` },
  { spec: { t: "category", key: "sugar" }, label: "Sugar", icon: Gem, bg: "from-[#f6e2b5] via-[#e8c27a] to-[#8a5a1c]", count: () => `${DEMO_PROFILES.filter((p) => p.offers.includes("sugar")).length} Profile`, light: true },
  { spec: { t: "category", key: "shop" }, label: "Shop", icon: ShoppingBag, bg: "from-[#3b1d4a] via-[#7a2a5f] to-[#e8c27a]", count: () => `${DEMO_PRODUCTS.length} Artikel` },
  { spec: { t: "swipe" }, label: "Entdecken", icon: Compass, bg: "from-[#1e1026] via-magenta to-violet", count: () => "Swipen & matchen" },
];

export function HomeView() {
  const open = useUI((s) => s.open);
  const blocked = useStore((s) => s.blocked);
  const profiles = useMemo(() => rank(DEMO_PROFILES.filter((p) => !blocked.includes(p.id))), [blocked]);

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="pt-3">
        <StoryBar />
      </div>
      <button
        onClick={() => open({ t: "search" })}
        className="glass mx-auto flex w-full max-w-2xl items-center gap-3 rounded-full px-5 py-3.5 text-left text-muted transition hover:scale-[1.01]"
        aria-label="Suche öffnen"
      >
        <Search className="h-5 w-5 text-magenta" />
        <span className="flex-1">Name, Stadt, Angebot …</span>
      </button>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {TILES.map((t) => (
          <button
            key={t.label}
            onClick={() => open(t.spec)}
            className={cn(
              "group relative flex h-28 flex-col justify-end overflow-hidden rounded-3xl bg-gradient-to-br p-4 text-left shadow-lg transition duration-200 hover:-translate-y-1 hover:shadow-[0_20px_40px_-16px_var(--color-magenta)] sm:h-40 lg:h-44",
              t.bg,
              t.wide && "col-span-2 lg:col-span-1",
              t.light ? "text-[#2a1606]" : "text-white",
            )}
          >
            <t.icon className="absolute right-3 top-3 h-16 w-16 opacity-20 transition-transform duration-300 group-hover:scale-110 sm:h-20 sm:w-20" />
            {t.label === "Live" && <span className="absolute left-4 top-4 h-3 w-3 rounded-full bg-white live-pulse" />}
            <span className={cn("font-serif text-2xl font-semibold sm:text-3xl", !t.light && "drop-shadow")}>{t.label}</span>
            <span className={cn("text-xs", t.light ? "text-[#2a1606]/75" : "text-white/80")}>{t.count()}</span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
        {profiles.map((p) => <ProfileTile key={p.id} profile={p} />)}
      </div>
    </div>
  );
}
