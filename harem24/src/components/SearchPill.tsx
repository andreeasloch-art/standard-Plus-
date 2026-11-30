"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { activeSearchCount } from "@/lib/filters";
import { useT, type I18nKey } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { cn } from "@/lib/utils";
import type { SearchStep } from "./sheets/SearchSheet";

function useSummary() {
  const { t } = useT();
  const f = useStore((s) => s.homeFilters);
  const where = f.city || f.country || t("s_anywhere");
  const what = [f.kind ? t(`kp_${f.kind}` as I18nKey) : "", f.category ? t(`c_${f.category}` as I18nKey) : ""].filter(Boolean).join(" · ") || t("s_all_cat");
  const when = !f.when
    ? t("s_anytime")
    : f.when === "today"
      ? t("s_today")
      : f.when === "tomorrow"
        ? t("s_tomorrow")
        : f.when === "weekend"
          ? t("s_weekend")
          : new Date(f.when + "T00:00:00").toLocaleDateString("de-DE", { day: "numeric", month: "short" });
  const who = [f.gender ? t(f.gender === "frau" ? "s_women" : f.gender === "mann" ? "s_men" : f.gender === "paar" ? "s_couples" : "s_diverse") : "", f.q ? `„${f.q}“` : ""].filter(Boolean).join(" · ") || t("s_anyone");
  return { f, t, where, what, when, who };
}

/** Airbnb-artige Suchleiste: Desktop mit vier Feldern, mobil als eine Pille */
export function SearchPill({ variant }: { variant: "desktop" | "mobile" }) {
  const open = useUI((s) => s.open);
  const { f, t, where, what, when, who } = useSummary();
  const go = (step: SearchStep) => open({ t: "search", step });

  if (variant === "mobile") {
    return (
      <button onClick={() => go("wo")} className="flex w-full items-center gap-3 rounded-full border border-line bg-white py-2 pl-4 pr-2 text-left shadow-[0_6px_20px_-10px_rgb(43_43_43_/_0.35)]" aria-label={t("s_search")}>
        <Search className="h-5 w-5 shrink-0 text-magenta" />
        <span className="min-w-0 flex-1">
          <b className="block truncate text-sm">{f.city || f.country ? where : t("s_where_q")}</b>
          <span className="block truncate text-xs text-muted">{what} · {when} · {who}</span>
        </span>
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full border", activeSearchCount(f) ? "border-magenta bg-magenta/5 text-magenta" : "border-line text-ink")}>
          <SlidersHorizontal className="h-4 w-4" />
        </span>
      </button>
    );
  }

  const seg = (step: SearchStep, label: string, value: string, active: boolean) => (
    <button onClick={() => go(step)} className="group min-w-0 flex-1 rounded-full px-4 py-1.5 text-left transition hover:bg-base-2">
      <span className="block truncate whitespace-nowrap text-[11px] font-semibold uppercase tracking-wider text-ink">{label}</span>
      <span className={cn("block truncate text-sm", active ? "font-semibold text-ink" : "text-muted")}>{value}</span>
    </button>
  );
  return (
    <div className="hidden w-full max-w-2xl items-center rounded-full border border-line bg-white p-1 shadow-[0_6px_20px_-10px_rgb(43_43_43_/_0.35)] lg:flex" role="search">
      {seg("wo", t("s_where"), where, !!(f.city || f.country))}
      <span className="h-7 w-px bg-line" />
      {seg("was", t("s_what"), what, !!(f.kind || f.category))}
      <span className="h-7 w-px bg-line" />
      {seg("wann", t("s_when"), when, !!f.when)}
      <span className="h-7 w-px bg-line" />
      {seg("wer", t("s_who"), who, !!(f.gender || f.q))}
      <button onClick={() => go("wo")} className="ml-1 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-magenta text-white shadow-sm transition hover:bg-violet" aria-label={t("s_search")}>
        <Search className="h-5 w-5" />
      </button>
    </div>
  );
}
