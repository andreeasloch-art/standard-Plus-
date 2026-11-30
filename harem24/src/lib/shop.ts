/**
 * Content-Shop: digitale Inhalte (Bilder, Videos, Bundles) und physische Artikel
 * (getragene Wäsche, Fetisch-Artikel) mit Varianten und anonymem Versand über die Plattform.
 * Demo-Datensätze – in Produktion Tabelle `products` je Anbieter:in (nur moderierte Artikel sichtbar).
 */
import { DEMO_PROFILES } from "./demo-data";

export type ProductKind = "bilder" | "video" | "waesche" | "fetisch";

export const PRODUCT_KIND_LABELS: Record<ProductKind, string> = {
  bilder: "Bilder",
  video: "Videos",
  waesche: "Getragene Wäsche",
  fetisch: "Fetisch",
};

export interface ProductVariant {
  id: string;
  label: string;
  extraTokens: number;
}

export interface Product {
  id: string;
  profileId: string;
  kind: ProductKind;
  title: string;
  description: string;
  tokens: number;
  /** Physische Artikel: Varianten wie Tragedauer; digitale: Auflösung/Länge */
  variants: ProductVariant[];
  extras: ProductVariant[];
  physical: boolean;
  shippingTokens: number;
  count?: number; // Anzahl Bilder / Minuten
  variant: number; // Visual-Variante
  isDemo: true;
}

const WEAR: ProductVariant[] = [
  { id: "1d", label: "1 Tag getragen", extraTokens: 0 },
  { id: "2d", label: "2 Tage getragen", extraTokens: 60 },
  { id: "3d", label: "3 Tage getragen", extraTokens: 110 },
];
const WEAR_EXTRAS: ProductVariant[] = [
  { id: "foto", label: "Foto beim Tragen", extraTokens: 50 },
  { id: "note", label: "Handgeschriebene Karte", extraTokens: 30 },
  { id: "vakuum", label: "Vakuumverpackt", extraTokens: 20 },
];

const templates: { kind: ProductKind; title: string; desc: string; tokens: number; count?: number }[] = [
  { kind: "bilder", title: "Boudoir-Set", desc: "Exklusives Foto-Set in Spitze, hochauflösend.", tokens: 120, count: 24 },
  { kind: "video", title: "Behind the Scenes", desc: "Ein persönlicher Clip vom letzten Shooting.", tokens: 180, count: 8 },
  { kind: "waesche", title: "Spitzenslip, getragen", desc: "Schwarzer Spitzenslip – Tragedauer wählbar.", tokens: 350 },
  { kind: "fetisch", title: "Nylons, getragen", desc: "Hauchdünne Nylons, nach Wunsch getragen.", tokens: 280 },
  { kind: "bilder", title: "Golden Hour", desc: "Sinnliche Aufnahmen im Abendlicht.", tokens: 90, count: 15 },
  { kind: "video", title: "Wunschvideo", desc: "Dein persönliches Video nach Absprache – Lieferzeit 3–5 Tage.", tokens: 600, count: 10 },
  { kind: "waesche", title: "Sportsocken, getragen", desc: "Nach dem Training – Tragedauer wählbar.", tokens: 220 },
  { kind: "fetisch", title: "High Heels, getragen", desc: "Lack-Pumps Gr. 38, viele Abende getragen.", tokens: 900 },
];

export const DEMO_PRODUCTS: Product[] = DEMO_PROFILES.filter((p) => p.offers.includes("erotik") || p.offers.includes("sugar")).flatMap((p, i) =>
  [0, 1, 2].map((k) => {
    const t = templates[(i + k * 3) % templates.length];
    const physical = t.kind === "waesche" || t.kind === "fetisch";
    return {
      id: `${p.id}-pr${k}`,
      profileId: p.id,
      kind: t.kind,
      title: t.title,
      description: t.desc,
      tokens: t.tokens + (i % 3) * 10,
      variants: physical ? WEAR : t.kind === "video" ? [{ id: "hd", label: "HD 1080p", extraTokens: 0 }, { id: "4k", label: "4K", extraTokens: 40 }] : [],
      extras: physical ? WEAR_EXTRAS : [],
      physical,
      shippingTokens: physical ? 60 : 0,
      count: t.count,
      variant: 30 + i + k,
      isDemo: true as const,
    };
  }),
);

export const getProduct = (id: string) => DEMO_PRODUCTS.find((p) => p.id === id);
export const productsOf = (profileId: string) => DEMO_PRODUCTS.filter((p) => p.profileId === profileId);

/** Abo-Preis in Tokens (1 Token = 0,10 €) */
export const subscriptionTokens = (eur: number) => Math.round(eur * 10);
