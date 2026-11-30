import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const livekit = process.env.LIVEKIT_URL ?? "";

/**
 * Content-Security-Policy: Skripte, Verbindungen und Einbettungen nur von bekannten Quellen.
 * 'unsafe-inline' bei script-src ist für die Next.js-Hydration nötig, solange keine Nonces
 * (middleware) eingesetzt werden; frame-ancestors 'none' verhindert Clickjacking.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  ["connect-src 'self' https://api.pwnedpasswords.com", supabase, supabase.replace(/^https/, "wss"), livekit].filter(Boolean).join(" "),
  "frame-src 'none'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Kamera/Mikrofon nur für die eigene Seite (Cam2Cam, Selfie-Video bei der Verifizierung)
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Eigenständiges Server-Paket für Docker/eigene Server (node .next/standalone/server.js)
  output: "standalone",
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Private Bereiche nie zwischenspeichern und nie in Suchmaschinen
      {
        source: "/:path(konto|wallet|chat|buchungen|anbieter|verifizierung|admin|anmelden|registrieren|passwort-vergessen|passwort-neu)/:rest*",
        headers: [
          { key: "Cache-Control", value: "no-store, max-age=0" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex" }] },
      // Service Worker immer frisch laden, damit Updates sofort ankommen
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Service-Worker-Allowed", value: "/" }] },
    ];
  },
};

export default nextConfig;
