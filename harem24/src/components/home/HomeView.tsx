"use client";

import { useEffect, useMemo, useState } from "react";
import { MapPin, SlidersHorizontal, X } from "lucide-react";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { activeFilterCount, matches, QUICK_KEYS, type QuickKey } from "@/lib/filters";
import { useT, type I18nKey } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { cn, rank } from "@/lib/utils";
import { ProfileTile } from "../ProfileTile";
import { StoryBar } from "../stories/StoryBar";

const PAGE = 12;

export function HomeView() {
  const { t } = useT();
  const open = useUI((s) => s.open);
  const blocked = useStore((s) => s.blocked);
  const f = useStore((s) => s.homeFilters);
  const set = useStore((s) => s.setHomeFilters);
  const reset = useStore((s) => s.resetHomeFilters);
  const [limit, setLimit] = useState(PAGE);

  const results = useMemo(
    () => rank(DEMO_PROFILES.filter((p) => !blocked.includes(p.id) && matches(p, f)), f.city || undefined),
    [blocked, f],
  );
  useEffect(() => setLimit(PAGE), [f]);
  const filterCount = activeFilterCount(f) - f.quick.length;

  const toggleQuick = (k: QuickKey) => set({ quick: f.quick.includes(k) ? f.quick.filter((x) => x !== k) : [...f.quick, k] });
  const locationLabel = f.city ? f.city : f.country || t("allLocations");

  return (
    <div className="space-y-5 pt-4">
      <StoryBar />

      {/* Filterzeile */}
      <div className="flex items-center gap-2">
        <button onClick={() => open({ t: "filters" })} className="btn btn-ghost relative shrink-0 !rounded-xl !px-3.5" aria-label={t("filter")}>
          <SlidersHorizontal className="h-4 w-4" /> <span className="hidden sm:inline">{t("filter")}</span>
          {filterCount > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-magenta px-1 text-[11px] font-bold text-white">{filterCount}</span>}
        </button>
        <button onClick={() => open({ t: "location" })} className="btn btn-ghost shrink-0 !rounded-xl !px-3 md:hidden" aria-label={t("location")}>
          <MapPin className="h-4 w-4 text-magenta" /> <span className="max-w-24 truncate">{locationLabel}</span>
        </button>
        <div className="-mr-4 flex gap-2 overflow-x-auto pr-4 scrollbar-none sm:mr-0 sm:pr-0" role="group" aria-label="Schnellfilter">
          {QUICK_KEYS.map((k) => {
            const on = f.quick.includes(k);
            return (
              <button
                key={k}
                onClick={() => toggleQuick(k)}
                aria-pressed={on}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-2 text-sm font-medium transition",
                  on ? "border-magenta bg-magenta text-white" : "border-line bg-white text-ink hover:border-magenta/60",
                )}
              >
                {k === "today" && <span className={cn("mr-1.5 inline-block h-2 w-2 rounded-full", on ? "bg-white" : "bg-online")} />}
                {t(`q_${k}` as I18nKey)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-muted">
        <span>
          {t("profiles", { n: results.length })}
          {f.city || f.country ? <> · <button className="text-ink underline-offset-2 hover:underline" onClick={() => open({ t: "location" })}>{locationLabel}</button></> : null}
          <span className="ml-2 text-[11px] uppercase tracking-wider">Demo</span>
        </span>
        {activeFilterCount(f) > 0 && (
          <button onClick={reset} className="flex items-center gap-1 text-magenta"><X className="h-3.5 w-3.5" /> {t("reset")}</button>
        )}
      </div>

      {results.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {results.slice(0, limit).map((p) => <ProfileTile key={p.id} profile={p} />)}
        </div>
      ) : (
        <div className="rounded-2xl bg-base-2 py-16 text-center text-muted">
          {t("noResults")}
          <div><button onClick={reset} className="btn btn-primary mt-4">{t("reset")}</button></div>
        </div>
      )}

      {results.length > limit && (
        <div className="flex flex-col items-center gap-2 pt-4">
          <button className="btn btn-ghost !px-8" onClick={() => setLimit((l) => l + PAGE)}>{t("loadMore")}</button>
          <span className="text-xs text-muted">{t("shownOf", { shown: Math.min(limit, results.length), total: results.length })}</span>
        </div>
      )}
    </div>
  );
}
