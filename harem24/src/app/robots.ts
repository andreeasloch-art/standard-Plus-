import type { MetadataRoute } from "next";
import { ALLOW_INDEXING, SITE_URL } from "@/lib/utils";

export default function robots(): MetadataRoute.Robots {
  if (!ALLOW_INDEXING) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: ["/", "/stadt/", "/rechtliches/"], disallow: ["/konto", "/wallet", "/chat", "/buchungen", "/anbieter", "/verifizierung", "/admin", "/api/", "/anmelden", "/registrieren", "/profil/", "/buchen/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
