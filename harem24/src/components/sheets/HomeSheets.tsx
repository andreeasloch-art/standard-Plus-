"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, MapPin } from "lucide-react";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { BOUNDS, COUNTRIES, countByCity, facet, matches, SERVICE_KEYS, type GroupKey } from "@/lib/filters";
import { useT, type I18nKey } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { useHiddenIds } from "@/lib/visible";
import { useUI } from "@/lib/ui";
import { cn } from "@/lib/utils";
import { Sheet } from "../sheet/Sheet";
import { RangeSlider } from "../RangeSlider";

/* ───────────── Land & Stadt ───────────── */
export function LocationSheet({ depth }: { depth: number }) {
  const { t } = useT();
  const close = useUI((s) => s.close);
  const blocked = useHiddenIds(); // blockiert + Geo-Blocking
  const f = useStore((s) => s.homeFilters);
  const set = useStore((s) => s.setHomeFilters);
  const [region, setRegion] = useState<"europa" | "welt">(COUNTRIES.find((c) => c.name === f.country)?.region ?? "europa");
  const counts = useMemo(() => countByCity(DEMO_PROFILES.filter((p) => !blocked.includes(p.id))), [blocked]);
  const pick = (country: string, city: string) => {
    set({ country, city });
    close();
  };
  const countries = region === "europa" ? COUNTRIES.filter((c) => c.region === "europa") : COUNTRIES;

  return (
    <Sheet depth={depth} size="lg" title={t("location")}>
      <div className="mb-4 flex items-center gap-2">
        <div className="flex rounded-full bg-base-2 p-1">
          {(["europa", "welt"] as const).map((r) => (
            <button key={r} onClick={() => setRegion(r)} className={cn("rounded-full px-4 py-1.5 text-sm font-semibold transition", region === r ? "bg-magenta text-white" : "text-muted hover:text-ink")}>
              {r === "europa" ? t("europe") : t("world")}
            </button>
          ))}
        </div>
        <button onClick={() => pick("", "")} className={cn("ml-auto rounded-full border px-4 py-1.5 text-sm font-semibold", !f.country ? "border-magenta text-magenta" : "border-line")}>
          {t("allLocations")} <span className="text-muted">· {DEMO_PROFILES.length - blocked.length}</span>
        </button>
      </div>
      <div className="space-y-5">
        {countries.map((c) => {
          const total = c.cities.reduce((a, city) => a + (counts.get(city) ?? 0), 0);
          return (
            <section key={c.code}>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-serif text-lg">{c.name}</h3>
                <button disabled={!total} onClick={() => pick(c.name, "")} className={cn("text-sm disabled:text-muted", f.country === c.name && !f.city ? "font-semibold text-magenta" : "text-ink hover:text-magenta")}>
                  {t("allIn", { country: c.name })} · {total}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {c.cities.map((city) => {
                  const n = counts.get(city) ?? 0;
                  const active = f.city === city;
                  return (
                    <button
                      key={city}
                      disabled={!n}
                      onClick={() => pick(c.name, city)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm transition",
                        active ? "border-magenta bg-magenta/5 text-magenta" : "border-line hover:border-magenta/50",
                        !n && "cursor-default opacity-45 hover:border-line",
                      )}
                    >
                      <MapPin className="h-3.5 w-3.5" /> {city} <span className="text-xs text-muted">{n || t("soon")}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </Sheet>
  );
}

/* ───────────── Filter-Seitenleiste ───────────── */
const GROUPS: { key: GroupKey; label: I18nKey }[] = [
  { key: "hair", label: "g_hair" },
  { key: "figure", label: "g_figure" },
  { key: "service", label: "g_service" },
  { key: "language", label: "g_language" },
  { key: "origin", label: "g_origin" },
  { key: "travel", label: "g_travel" },
  { key: "traits", label: "g_traits" },
];

function Group({ title, children, defaultOpen = false, count = 0 }: { title: string; children: React.ReactNode; defaultOpen?: boolean; count?: number }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-line">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between py-3.5 text-left font-semibold" aria-expanded={open}>
        <span className="flex items-center gap-2">
          {title}
          {count > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-magenta px-1.5 text-[11px] text-white">{count}</span>}
        </span>
        <ChevronDown className={cn("h-4 w-4 text-muted transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && <div className="animate-[fadeUp_.2s_ease-out] pb-4">{children}</div>}
    </div>
  );
}

export function FilterSheet({ depth }: { depth: number }) {
  const { t, v } = useT();
  const close = useUI((s) => s.close);
  const f = useStore((s) => s.homeFilters);
  const set = useStore((s) => s.setHomeFilters);
  const reset = useStore((s) => s.resetHomeFilters);
  const blocked = useHiddenIds(); // blockiert + Geo-Blocking
  const recent = useStore((s) => s.recentlyViewed);
  const all = useMemo(() => DEMO_PROFILES.filter((p) => !blocked.includes(p.id)), [blocked]);
  const total = useMemo(() => all.filter((p) => matches(p, f, undefined, { recent })).length, [all, f, recent]);

  const label = (g: GroupKey, val: string) => {
    if (g === "service") return t(`s_${val}` as I18nKey);
    if (g === "travel") return t(`t_${val}` as I18nKey);
    return v(val);
  };

  const toggle = (g: GroupKey, val: string) => {
    const cur = f[g] as string[];
    set({ [g]: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val] } as never);
  };

  return (
    <Sheet
      depth={depth}
      variant="panel-left"
      title={t("filter")}
      footer={
        <div className="flex gap-2">
          <button className="btn btn-ghost" onClick={reset}>{t("reset")}</button>
          <button className="btn btn-primary flex-1" onClick={close}>{t("showResults", { n: total })}</button>
        </div>
      }
    >
      <Group title={t("g_age")} defaultOpen>
        <RangeSlider label={t("g_age")} min={BOUNDS.age[0]} max={BOUNDS.age[1]} value={f.age} onChange={(age) => set({ age })} format={(x, e) => (e === "max" && x >= BOUNDS.age[1] ? `${x}+` : String(x))} />
      </Group>
      <Group title={t("g_price")} defaultOpen>
        <RangeSlider label={t("g_price")} min={BOUNDS.price[0]} max={BOUNDS.price[1]} step={25} value={f.price} onChange={(price) => set({ price })} format={(x, e) => (e === "max" && x >= BOUNDS.price[1] ? `${x} €+` : `${x} €`)} />
      </Group>
      <Group title={t("g_height")}>
        <RangeSlider label={t("g_height")} min={BOUNDS.height[0]} max={BOUNDS.height[1]} value={f.height} onChange={(height) => set({ height })} format={(x) => `${x} cm`} />
      </Group>
      {GROUPS.map(({ key, label: lk }) => {
        const opts = facet(all, f, key, { recent });
        const ordered = key === "service" ? SERVICE_KEYS.map((s) => opts.find(([o]) => o === s) ?? ([s, 0] as [string, number])) : opts;
        const selected = f[key] as string[];
        return (
          <Group key={key} title={t(lk)} count={selected.length}>
            <ul className="space-y-0.5">
              {ordered.map(([val, n]) => {
                const on = selected.includes(val);
                return (
                  <li key={val}>
                    <button
                      onClick={() => toggle(key, val)}
                      disabled={!n && !on}
                      className={cn("flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm transition hover:bg-base-2 disabled:opacity-40 disabled:hover:bg-transparent")}
                      aria-pressed={on}
                    >
                      <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-md border", on ? "border-magenta bg-magenta text-white" : "border-line bg-white")}>
                        {on && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span className="flex-1">{label(key, val)}</span>
                      <span className="text-xs text-muted">{n}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Group>
        );
      })}
    </Sheet>
  );
}
