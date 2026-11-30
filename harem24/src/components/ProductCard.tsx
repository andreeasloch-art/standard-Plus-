"use client";

import { Coins, Film, Images, Package } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { PRODUCT_KIND_LABELS, type Product } from "@/lib/shop";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { ProfileVisual } from "./ProfileVisual";

export function ProductCard({ product, hideOwner, onOpen }: { product: Product; hideOwner?: boolean; onOpen?: () => void }) {
  const open = useUI((s) => s.open);
  const owned = useStore((s) => s.orders.some((o) => o.productId === product.id && !product.physical));
  const owner = getProfile(product.profileId);
  if (!owner) return null;
  const Icon = product.kind === "video" ? Film : product.kind === "bilder" ? Images : Package;
  return (
    <button onClick={() => (onOpen ? onOpen() : open({ t: "profile", id: product.profileId, tab: "shop", productId: product.id }))} className="group text-left">
      <div data-theme="dark" className="relative overflow-hidden rounded-3xl ring-1 ring-line">
        <ProfileVisual profile={owner} variant={product.variant} blurred={!owned && !product.physical} className="aspect-square w-full transition-transform duration-500 group-hover:scale-105" />
        <span className="chip absolute left-2.5 top-2.5 !bg-black/50 text-white"><Icon className="h-3.5 w-3.5" /> {PRODUCT_KIND_LABELS[product.kind]}</span>
        <span className="chip absolute bottom-2.5 right-2.5 !border-0 !bg-champagne font-bold text-black"><Coins className="h-3.5 w-3.5" /> {product.tokens}</span>
      </div>
      <div className="mt-2 px-1">
        <div className="truncate text-sm font-semibold">{product.title}</div>
        {!hideOwner && <div className="text-xs text-muted">{owner.displayName} · {owner.city}</div>}
      </div>
    </button>
  );
}
