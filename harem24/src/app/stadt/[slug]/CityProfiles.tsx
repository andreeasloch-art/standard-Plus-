"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useStore } from "@/lib/store";
import { HomeView } from "@/components/home/HomeView";

/** Profile der Stadt – erst nach der Altersprüfung, vorher nur ein neutraler Hinweis */
export function CityProfiles({ city, country }: { city: string; country: string }) {
  const ageVerified = useStore((s) => s.ageVerified);
  const hydrated = useStore((s) => s.hydrated);
  const setFilters = useStore((s) => s.setHomeFilters);
  useEffect(() => {
    if (ageVerified) setFilters({ city, country });
  }, [ageVerified, city, country, setFilters]);

  if (hydrated && ageVerified) return <HomeView />;
  return (
    <div className="card flex flex-col items-center gap-3 p-8 text-center">
      <Lock className="h-8 w-8 text-magenta" />
      <p className="max-w-md text-sm text-muted">Profile, Fotos und Live-Cams sind nur für Erwachsene. Nach einer kurzen Altersprüfung siehst du alle verifizierten Profile in {city}.</p>
      <Link href="/" onClick={() => setFilters({ city, country })} className="btn btn-primary">Profile in {city} ansehen (ab 18)</Link>
    </div>
  );
}
