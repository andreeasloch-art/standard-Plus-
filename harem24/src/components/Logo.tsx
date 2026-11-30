import Link from "next/link";
import logo from "@/assets/harem24-logo.png";
import { cn } from "@/lib/utils";

// Next liefert ein Bildobjekt, der Vorschau-Build eine Data-URL
const src = typeof logo === "string" ? (logo as string) : logo.src;

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("inline-flex shrink-0 items-center", className)} aria-label="Harem24 – Startseite">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="harem24.com" className="h-full w-auto" draggable={false} />
    </Link>
  );
}
