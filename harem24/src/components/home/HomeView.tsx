"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, SlidersHorizontal, X } from "lucide-react";
import { AGENCIES } from "@/lib/extras";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { activeFilterCount, activeSearchCount, COUNTRIES, matches, QUICK_KEYS, type QuickKey } from "@/lib/filters";
import { useT, type I18nKey } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useHiddenIds } from "@/lib/visible";
import { useUI } from "@/lib/ui";
import { PROFILE_KINDS, type ProfileKind } from "@/lib/types";
import { cn, rank } from "@/lib/utils";
import { ProfileTile } from "../ProfileTile";
import { StoryBar } from "../stories/StoryBar";

const PAGE = 12;
const TABS: ("" | ProfileKind | "agencies")[] = ["", ...PROFILE_KINDS, "agencies"];

export function HomeView() {
  const { t } = useT();
  const open = useUI((s) => s.open);
  const blocked = useHiddenIds(); // blockiert + Geo-Blocking
  const f = useStore((s) => s.homeFilters);
  const recent = useStore((s) => s.recentlyViewed);
  const set = useStore((s) => s.setHomeFilters);
  const reset = useStore((s) => s.resetHomeFilters);
  const [limit, setLimit] = useState(PAGE);
  // Agenturen-Ansicht ergibt sich aus der Rubrik der Suche
  const view: "profiles" | "agencies" = f.category === "agenturen" ? "agencies" : "profiles";
  const setView = (k: typeof view) => set({ category: k === "agencies" ? "agenturen" : f.category === "agenturen" ? "" : f.category });
  const countryCities = COUNTRIES.find((c) => c.name === f.country)?.cities;
  const agencies = AGENCIES.filter((a) => (f.city ? a.city === f.city : !countryCities || countryCities.includes(a.city)));

  const results = useMemo(
    () => {
      const list = rank(DEMO_PROFILES.filter((p) => !blocked.includes(p.id) && matches(p, f, undefined, { recent })), f.city || undefined);
      // „Zuletzt angesehen“: in Reihenfolge des Besuchs
      return f.quick.includes("recent") ? [...list].sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id)) : list;
    },
    [blocked, f, recent],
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
                {k === "now" && <span className={cn("mr-1.5 inline-block h-2 w-2 rounded-full live-pulse", on ? "bg-white" : "bg-online")} />}
                {t(`q_${k}` as I18nKey)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <div className="-mx-4 w-[calc(100%+2rem)] overflow-x-auto px-4 scrollbar-none sm:mx-0 sm:w-auto sm:px-0">
          <div className="flex w-max rounded-full bg-base-2 p-1 text-sm font-semibold" role="tablist" aria-label={t("s_type")}>
            {TABS.map((k) => {
              const on = k === "agencies" ? view === "agencies" : view === "profiles" && f.kind === k;
              return (
                <button
                  key={k || "all"}
                  role="tab"
                  aria-selected={on}
                  onClick={() => (k === "agencies" ? setView("agencies") : set({ kind: k, category: f.category === "agenturen" ? "" : f.category }))}
                  className={cn("flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 transition", on ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink")}
                >
                  {k === "pornostar" && <span className="h-1.5 w-1.5 rounded-full bg-champagne" />}
                  {k === "videochat" && <span className="h-1.5 w-1.5 rounded-full bg-online" />}
                  {k === "agencies" ? t("agencies") : k ? t(`kp_${k}` as I18nKey) : t("k_all")}
                </button>
              );
            })}
          </div>
        </div>
        <span className="mr-auto">
          {view === "profiles" ? t("profiles", { n: results.length }) : `${agencies.length}`}
          {f.city || f.country ? <> · <button className="text-ink underline-offset-2 hover:underline" onClick={() => open({ t: "location" })}>{locationLabel}</button></> : null}
          <span className="ml-2 text-[11px] uppercase tracking-wider">Demo</span>
        </span>
        {activeFilterCount(f) + activeSearchCount(f) > 0 && (
          <button onClick={reset} className="flex items-center gap-1 text-magenta"><X className="h-3.5 w-3.5" /> {t("reset")}</button>
        )}
      </div>

      {view === "agencies" ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {agencies.map((a) => (
            <button key={a.id} onClick={() => open({ t: "agency", id: a.id })} className="flex items-center gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-line transition duration-200 hover:-translate-y-1 hover:ring-2 hover:ring-magenta">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white" style={{ background: `linear-gradient(135deg, hsl(${a.hue} 70% 62%), hsl(${a.hue + 30} 60% 46%))` }}>
                <Building2 className="h-7 w-7" />
              </span>
              <span className="min-w-0">
                <b className="block truncate font-serif text-lg">{a.name}</b>
                <span className="text-sm text-muted">{a.city} · {a.kind === "club" ? "Club" : "Agentur"} · {a.profileIds.length} Profile</span>
              </span>
            </button>
          ))}
          {!agencies.length && <p className="col-span-full rounded-2xl bg-base-2 py-12 text-center text-muted">{t("noResults")}</p>}
        </div>
      ) : results.length ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
          {results.slice(0, limit).map((p) => <ProfileTile key={p.id} profile={p} />)}
        </div>
      ) : (
        <div className="rounded-2xl bg-base-2 py-16 text-center text-muted">
          {t("noResults")}
          <div><button onClick={reset} className="btn btn-primary mt-4">{t("reset")}</button></div>
        </div>
      )}

      {view === "profiles" && results.length > limit && (
        <div className="flex flex-col items-center gap-2 pt-4">
          <button className="btn btn-ghost !px-8" onClick={() => setLimit((l) => l + PAGE)}>{t("loadMore")}</button>
          <span className="text-xs text-muted">{t("shownOf", { shown: Math.min(limit, results.length), total: results.length })}</span>
        </div>
      )}
    </div>
  );
}
