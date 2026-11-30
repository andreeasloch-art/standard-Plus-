"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { DEMO_PROFILES, SUGAR_GIVERS } from "@/lib/demo-data";
import { DEMO_PRODUCTS, PRODUCT_KIND_LABELS, type ProductKind } from "@/lib/shop";
import { useStore } from "@/lib/store";
import { useHiddenIds } from "@/lib/visible";
import { useUI, type CategoryKey } from "@/lib/ui";
import { applyFilters, cn, rank } from "@/lib/utils";
import type { Gender, OfferType } from "@/lib/types";
import { Sheet } from "../sheet/Sheet";
import { FilterPanel } from "../FilterPanel";
import { ProfileTile } from "../ProfileTile";
import { ProductCard } from "../ProductCard";

const TITLES: Record<CategoryKey, string> = { live: "Live", escort: "Escort", sugar: "Sugar", shop: "Shop" };

function Segments<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string][] }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-full bg-ink/5 p-1 scrollbar-none">
      {items.map(([k, l]) => (
        <button key={k} onClick={() => onChange(k)} className={cn("shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition", value === k ? "bg-ink text-base-2" : "text-muted hover:text-ink")}>
          {l}
        </button>
      ))}
    </div>
  );
}

export function CategorySheet({ category, depth }: { category: CategoryKey; depth: number }) {
  const filters = useStore((s) => s.filters);
  const blocked = useHiddenIds(); // blockiert + Geo-Blocking
  const open = useUI((s) => s.open);
  const [showFilters, setShowFilters] = useState(false);
  const [gender, setGender] = useState<Gender | "">("");
  const [offer, setOffer] = useState<OfferType | "">("");
  const [sugarRole, setSugarRole] = useState<"givers" | "babies">("givers");
  const [kind, setKind] = useState<ProductKind | "">("");

  const profiles = useMemo(() => {
    let list = applyFilters(DEMO_PROFILES, { ...filters, offer: "" }, blocked);
    if (category === "live") list = list.filter((p) => p.status === "live");
    if (category === "escort") list = list.filter((p) => (offer ? p.offers.includes(offer) : p.offers.some((o) => o !== "sugar")));
    if (category === "sugar") list = list.filter((p) => p.offers.includes("sugar") && (sugarRole === "givers") === SUGAR_GIVERS.has(p.id));
    if (gender) list = list.filter((p) => p.gender === gender);
    return rank(list, filters.city || undefined);
  }, [filters, blocked, category, offer, sugarRole, gender]);

  const products = useMemo(() => DEMO_PRODUCTS.filter((p) => (!kind || p.kind === kind) && !blocked.includes(p.profileId)), [kind, blocked]);

  const header = (
    <div className="space-y-3 px-5 pb-3 pt-4">
      <h2 className="flex items-center gap-2 pr-10 font-serif text-3xl">
        {category === "live" && <span className="h-3 w-3 rounded-full bg-magenta live-pulse" />}
        {TITLES[category]}
        <span className="font-sans text-sm text-muted">{category === "shop" ? products.length : profiles.length}</span>
      </h2>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          {category === "live" && <Segments value={gender} onChange={setGender} items={[["", "Alle"], ["frau", "Frauen"], ["mann", "Männer"], ["divers", "Divers"]]} />}
          {category === "escort" && <Segments value={offer} onChange={setOffer} items={[["", "Alle"], ["erotik", "Erotik"], ["begleitung", "Begleitung"], ["travel", "Travel"]]} />}
          {category === "sugar" && <Segments value={sugarRole} onChange={setSugarRole} items={[["givers", "Sugardaddys & -mommys"], ["babies", "Sugarbabys"]]} />}
          {category === "shop" && <Segments value={kind} onChange={setKind} items={[["", "Alles"], ...(Object.entries(PRODUCT_KIND_LABELS) as [ProductKind, string][])]} />}
        </div>
        {category !== "shop" && (
          <button onClick={() => setShowFilters(!showFilters)} className={cn("btn !p-2.5", showFilters ? "btn-primary" : "btn-ghost")} aria-label="Filter" aria-expanded={showFilters}>
            <SlidersHorizontal className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <Sheet header={header} size="xl" depth={depth} label={TITLES[category]}>
      {showFilters && <div className="mb-4 animate-[fadeUp_.2s_ease-out]"><FilterPanel hideOffer /></div>}
      {category === "shop" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      ) : profiles.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {profiles.map((p) => (
            <ProfileTile key={p.id} profile={p} onOpen={category === "live" ? () => open({ t: "live", id: p.id }) : undefined} />
          ))}
        </div>
      ) : (
        <p className="py-16 text-center text-muted">Keine Treffer – Filter anpassen?</p>
      )}
    </Sheet>
  );
}
