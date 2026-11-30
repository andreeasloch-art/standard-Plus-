import type { MetadataRoute } from "next";

/** Installierbare Web-App (Startbildschirm), ohne App-Store */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Harem24",
    short_name: "Harem24",
    description: "Verifizierte Escorts, Live-Cams und exklusive Inhalte – ab 18.",
    start_url: "/?quelle=app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#a846a8",
    lang: "de",
    categories: ["lifestyle", "entertainment"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
