"use client";

import { useMemo } from "react";
import { DEMO_PROFILES } from "./demo-data";
import { COUNTRIES } from "./filters";
import { useStore } from "./store";
import { geoBlocked } from "./trust";

/** Wo ist die Person, die gerade schaut? Produktion: Land/Stadt per IP-Geolokalisierung am Server. */
export function useViewer() {
  const city = useStore((s) => s.user?.city);
  return useMemo(() => (city ? { city, country: COUNTRIES.find((c) => c.cities.includes(city))?.name } : undefined), [city]);
}

/** Selbst blockierte Profile + Profile, die per Geo-Blocking für diese Person unsichtbar sind */
export function useHiddenIds() {
  const blocked = useStore((s) => s.blocked);
  const viewer = useViewer();
  return useMemo(() => [...blocked, ...DEMO_PROFILES.filter((p) => geoBlocked(p, viewer)).map((p) => p.id)], [blocked, viewer]);
}
