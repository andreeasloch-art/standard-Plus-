"use client";

import { useState } from "react";
import { CheckCircle2, Coins, PackageCheck, ShieldCheck } from "lucide-react";
import { getProfile } from "@/lib/demo-data";
import { getProduct, PRODUCT_KIND_LABELS } from "@/lib/shop";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { cn, tokensToEur } from "@/lib/utils";
import { Sheet } from "../sheet/Sheet";
import { ProfileVisual } from "../ProfileVisual";
import { LoginHint } from "./ProfileSheet";

export function ProductSheet({ id, depth }: { id: string; depth: number }) {
  const product = getProduct(id);
  const owner = product ? getProfile(product.profileId) : undefined;
  const user = useStore((s) => s.user);
  const buy = useStore((s) => s.buyProduct);
  const owned = useStore((s) => s.orders.some((o) => o.productId === id && !product?.physical));
  const open = useUI((s) => s.open);
  const [variant, setVariant] = useState(product?.variants[0]?.id);
  const [extras, setExtras] = useState<string[]>([]);
  const [addr, setAddr] = useState({ name: "", street: "", zip: "", city: "" });
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  if (!product || !owner) return null;

  const v = product.variants.find((x) => x.id === variant);
  const total = product.tokens + (v?.extraTokens ?? 0) + product.extras.filter((x) => extras.includes(x.id)).reduce((a, x) => a + x.extraTokens, 0) + product.shippingTokens;
  const wm = user ? `harem24 · ${user.username}` : "harem24.com";

  const submit = () => {
    setError("");
    if (product.physical && (!addr.name || !addr.street || !/^\d{4,5}$/.test(addr.zip) || !addr.city)) return setError("Bitte Lieferadresse vollständig angeben.");
    const r = buy(product.id, variant, extras);
    if (r.ok) setDone(true);
  };

  const footer = !user ? null : owned || done ? (
    <div className="flex items-center justify-center gap-2 py-1 text-sm text-emerald-300">
      <CheckCircle2 className="h-5 w-5" /> {product.physical ? "Bestellt – Versand anonym über Harem24" : "Freigeschaltet"}
    </div>
  ) : (
    <button className="btn btn-gold w-full" onClick={submit}>
      <Coins className="h-4 w-4" /> Für {total} Tokens kaufen <span className="font-normal opacity-70">({tokensToEur(total)})</span>
    </button>
  );

  return (
    <Sheet depth={depth} size="md" title={product.title} footer={footer}>
      <div className="space-y-4">
        <div data-theme="dark" className="relative overflow-hidden rounded-3xl">
          <ProfileVisual profile={owner} variant={product.variant} blurred={!product.physical && !owned && !done} className="aspect-[4/3] w-full" watermark={wm} />
          <span className="chip absolute left-3 top-3 !bg-black/50 text-white">{PRODUCT_KIND_LABELS[product.kind]}{product.count ? ` · ${product.count} ${product.kind === "video" ? "Min" : "Bilder"}` : ""}</span>
        </div>
        <button className="flex items-center gap-3" onClick={() => open({ t: "profile", id: owner.id, tab: "shop" })}>
          <ProfileVisual profile={owner} className="h-10 w-10 rounded-full" />
          <span className="text-left"><b>{owner.displayName}</b><span className="block text-xs text-muted">Zum Profil →</span></span>
        </button>
        <p className="text-sm text-ink/80">{product.description}</p>

        {product.variants.length > 0 && (
          <div>
            <span className="label">{product.physical ? "Tragedauer" : "Qualität"}</span>
            <div className="flex flex-wrap gap-2">
              {product.variants.map((x) => (
                <button key={x.id} onClick={() => setVariant(x.id)} className={cn("chip !px-3 !py-1.5 !text-sm", variant === x.id && "!border-magenta !bg-magenta/15 text-magenta")}>
                  {x.label}{x.extraTokens ? ` +${x.extraTokens}` : ""}
                </button>
              ))}
            </div>
          </div>
        )}
        {product.extras.length > 0 && (
          <div>
            <span className="label">Extras</span>
            <div className="space-y-1.5">
              {product.extras.map((x) => (
                <label key={x.id} className="flex items-center justify-between rounded-xl bg-ink/5 px-3 py-2 text-sm">
                  <span className="flex items-center gap-2">
                    <input type="checkbox" className="accent-magenta" checked={extras.includes(x.id)} onChange={() => setExtras((c) => (c.includes(x.id) ? c.filter((y) => y !== x.id) : [...c, x.id]))} />
                    {x.label}
                  </span>
                  <span className="text-gold">+{x.extraTokens}</span>
                </label>
              ))}
            </div>
          </div>
        )}
        {product.physical && !done && user && (
          <div>
            <span className="label">Lieferadresse (nur für den Versanddienst)</span>
            <div className="grid grid-cols-2 gap-2">
              <input className="input col-span-2" placeholder="Name" value={addr.name} onChange={(e) => setAddr({ ...addr, name: e.target.value })} autoComplete="name" />
              <input className="input col-span-2" placeholder="Straße & Nr." value={addr.street} onChange={(e) => setAddr({ ...addr, street: e.target.value })} autoComplete="street-address" />
              <input className="input" placeholder="PLZ" inputMode="numeric" value={addr.zip} onChange={(e) => setAddr({ ...addr, zip: e.target.value })} autoComplete="postal-code" />
              <input className="input" placeholder="Ort" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} autoComplete="address-level2" />
            </div>
          </div>
        )}
        {product.physical && (
          <p className="flex gap-2 rounded-2xl bg-violet/10 p-3 text-xs text-muted">
            <PackageCheck className="h-4 w-4 shrink-0 text-violet-300" />
            Anonymer Versand: {owner.displayName} schickt an den Harem24-Versandservice, wir senden neutral verpackt weiter. Sie sieht weder deinen Namen noch deine Adresse. Versand {product.shippingTokens} Tokens.
          </p>
        )}
        {!product.physical && (
          <p className="flex gap-2 text-xs text-muted"><ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" /> Persönliches Wasserzeichen, kein Download – Weitergabe ist untersagt.</p>
        )}
        {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
        {!user && <LoginHint text="Melde dich an, um zu kaufen." />}
      </div>
    </Sheet>
  );
}
