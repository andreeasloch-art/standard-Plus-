import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/AppShell";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const playfair = Playfair_Display({ variable: "--font-playfair", subsets: ["latin"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: { default: "Harem24 – Escort, Live-Cam & exklusive Inhalte", template: "%s · Harem24" },
  description:
    "Premium-Plattform ab 18: verifizierte Escorts, Begleitung, Travel & Sugar, Live-Cam-Chat und exklusive Inhalte.",
  // Standard: nicht indexieren. Öffentliche Seiten (Stadtseiten) schalten das per NEXT_PUBLIC_ALLOW_INDEXING frei.
  robots: { index: false, follow: false },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://harem24.com"),
  applicationName: "Harem24",
  appleWebApp: { capable: true, title: "Harem24", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de" data-theme="light" suppressHydrationWarning className={`${inter.variable} ${playfair.variable}`}>
      <body className="antialiased min-h-dvh" suppressHydrationWarning>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
