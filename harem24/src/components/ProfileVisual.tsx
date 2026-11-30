"use client";

import { cn } from "@/lib/utils";
import type { Profile } from "@/lib/types";

/**
 * Generiertes Platzhalter-Visual (keine Fotos realer Personen in der Demo).
 * In Produktion: signierte Storage-URL des Profilbilds + serverseitiges Wasserzeichen.
 */
export function ProfileVisual({
  profile,
  variant = 0,
  animated = false,
  blurred = false,
  className,
  watermark,
}: {
  profile: Pick<Profile, "displayName" | "hue">;
  variant?: number;
  animated?: boolean;
  blurred?: boolean;
  className?: string;
  watermark?: string;
}) {
  // Logo-Palette: Orchidee (Hue ~300) mit Gold-Akzent (Hue ~45), je Profil/Bild leicht variiert
  const seed = (profile.hue + variant * 37) % 360;
  const h = 288 + (seed % 26); // 288–313: Violett bis Orchidee
  const l = 74 + (seed % 9); // Helligkeit des Hauptlichts
  const goldFirst = (seed >> 3) % 3 === 0; // jedes dritte Bild mit stärkerem Gold
  const accent = goldFirst ? "hsl(45 50% 56% / .95)" : "hsl(45 45% 62% / .75)";
  return (
    <div
      className={cn("protected relative overflow-hidden bg-base-3", className)}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <div
        className={cn("absolute inset-[-10%]", animated && "preview-anim", blurred && "blur-2xl scale-110")}
        style={{
          background: `radial-gradient(60% 50% at ${30 + variant * 9}% ${25 + (variant % 3) * 12}%, hsl(${h} 58% ${l}% / .95), transparent 70%),
            radial-gradient(55% 60% at ${goldFirst ? 25 : 78}% 82%, ${accent}, transparent 70%),
            linear-gradient(160deg, hsl(${h} 50% 92%), hsl(${h} 38% 60%) 92%)`,
        }}
      />
      {/* stilisierte Silhouette */}
      <svg
        viewBox="0 0 100 133"
        className={cn("absolute inset-x-0 bottom-0 h-[82%] w-full opacity-70 mix-blend-soft-light", blurred && "blur-xl")}
        preserveAspectRatio="xMidYMax meet"
        aria-hidden
      >
        <ellipse cx="50" cy="40" rx="15" ry="18" fill="white" />
        <path d="M18 133 C20 92 32 70 50 68 C68 70 80 92 82 133 Z" fill="white" />
      </svg>
      <span
        className={cn(
          "absolute left-3 top-2 font-serif text-5xl italic text-white/30 select-none",
          blurred && "blur-md",
        )}
      >
        {profile.displayName[0]}
      </span>
      {watermark && (
        <div className="pointer-events-none absolute inset-0 flex flex-wrap content-center justify-center gap-x-8 gap-y-10 rotate-[-24deg] opacity-[0.13]">
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="text-[10px] font-semibold tracking-widest text-white">
              {watermark}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
