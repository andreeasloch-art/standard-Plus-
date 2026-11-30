import type { MetadataRoute } from "next";
import { COUNTRIES } from "@/lib/filters";
import { PAGES } from "@/lib/legal";
import { citySlug, SITE_URL } from "@/lib/utils";

/** Nur öffentliche, nicht explizite Seiten: Startseite, Stadtseiten, Rechtliches */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    ...COUNTRIES.flatMap((c) => c.cities).map((city) => ({ url: `${SITE_URL}/stadt/${citySlug(city)}`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 })),
    ...Object.keys(PAGES).map((p) => ({ url: `${SITE_URL}/rechtliches/${p}`, lastModified: now, changeFrequency: "yearly" as const, priority: 0.2 })),
  ];
}
