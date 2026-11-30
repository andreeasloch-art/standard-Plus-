"use client";

import { useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Building2, Camera, CalendarDays, Clapperboard, Heart, ChevronRight, Gem, Globe2, MapPin, Plane, Search, ShoppingBag, Sparkles, UserRound, Video, Wine, X, Bookmark } from "lucide-react";
import { DEMO_PROFILES } from "@/lib/demo-data";
import { AGENCIES } from "@/lib/extras";
import { BOUNDS, CATEGORY_KEYS, COUNTRIES, countByCity, matches, type CategoryKey, type HomeFilters } from "@/lib/filters";
import { useT, type I18nKey } from "@/lib/i18n";
import { normalize, suggestNames, suggestPlaces } from "@/lib/search";
import { useStore } from "@/lib/store";
import { useHiddenIds } from "@/lib/visible";
import { useUI } from "@/lib/ui";
import { PROFILE_KINDS, type ProfileKind } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Sheet } from "../sheet/Sheet";
import { RangeSlider } from "../RangeSlider";

export type SearchStep = "wo" | "was" | "wann" | "wer";
type Draft = Pick<HomeFilters, "country" | "city" | "kind" | "category" | "when" | "gender" | "q" | "age">;

const KIND_ICONS: Record<ProfileKind, React.ComponentType<{ className?: string }>> = {
  escort: Heart,
  pornostar: Clapperboard,
  creator: Camera,
  videochat: Video,
};

const CAT_ICONS: Record<Exclude<CategoryKey, "">, React.ComponentType<{ className?: string }>> = {
  erotik: Sparkles,
  begleitung: Wine,
  travel: Plane,
  sugar: Gem,
  live: Video,
  shop: ShoppingBag,
  agenturen: Building2,
};

function Highlight({ text, query }: { text: string; query: string }) {
  const q = normalize(query);
  const n = normalize(text);
  const i = q ? n.indexOf(q) : -1;
  // normalize() kann die Länge ändern (ß→ss); dann ohne Hervorhebung
  if (i < 0 || n.length !== text.toLowerCase().length) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <b className="text-magenta">{text.slice(i, i + q.length)}</b>
      {text.slice(i + q.length)}
    </>
  );
}

/** Suche im Airbnb-Stil: Wo? · Was? · Wann? · Wen? – mit Autovervollständigung */
export function SearchSheet({ depth, step: initialStep = "wo" }: { depth: number; step?: SearchStep }) {
  const { t } = useT();
  const close = useUI((s) => s.close);
  const open = useUI((s) => s.open);
  const router = useRouter();
  const pathname = usePathname();
  const f = useStore((s) => s.homeFilters);
  const setFilters = useStore((s) => s.setHomeFilters);
  const blocked = useHiddenIds(); // blockiert + Geo-Blocking
  const recent = useStore((s) => s.recentlyViewed);
  const [step, setStep] = useState<SearchStep>(initialStep);
  const user = useStore((s) => s.user);
  const saveSearch = useStore((s) => s.saveSearch);
  const [saved, setSaved] = useState(false);
  const [draft, setDraft] = useState<Draft>({ country: f.country, city: f.city, kind: f.kind, category: f.category, when: f.when, gender: f.gender, q: f.q, age: f.age });
  const [placeQ, setPlaceQ] = useState("");
  const [active, setActive] = useState(0);
  const placeInput = useRef<HTMLInputElement>(null);

  const all = useMemo(() => DEMO_PROFILES.filter((p) => !blocked.includes(p.id)), [blocked]);
  const counts = useMemo(() => countByCity(all), [all]);
  const places = useMemo(() => suggestPlaces(placeQ, COUNTRIES, counts, placeQ ? 8 : 6).filter((p) => placeQ || p.count > 0), [placeQ, counts]);
  const names = useMemo(() => suggestNames(draft.q), [draft.q]);

  const merged: HomeFilters = { ...f, ...draft };
  const total = all.filter((p) => matches(p, merged, undefined, { recent })).length;
  const agencyTotal = AGENCIES.filter((a) => (!draft.city || a.city === draft.city) && (!draft.country || COUNTRIES.find((c) => c.name === draft.country)?.cities.includes(a.city))).length;
  const kindCount = (k: "" | ProfileKind) => all.filter((p) => matches(p, { ...merged, kind: k }, undefined, { recent })).length;
  const catCount = (c: CategoryKey) => all.filter((p) => matches(p, { ...merged, category: c }, undefined, { recent })).length;

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const pickPlace = (kind: "city" | "country" | "all", name = "", country = "") => {
    set(kind === "all" ? { country: "", city: "" } : kind === "country" ? { country: name, city: "" } : { country, city: name });
    setPlaceQ("");
    setStep("was");
  };

  const whenLabel = (w: string) =>
    !w ? t("s_anytime") : w === "today" ? t("s_today") : w === "tomorrow" ? t("s_tomorrow") : w === "weekend" ? t("s_weekend") : new Date(w + "T00:00:00").toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" });
  const whoLabel = [draft.gender ? t(draft.gender === "frau" ? "s_women" : draft.gender === "mann" ? "s_men" : draft.gender === "paar" ? "s_couples" : "s_diverse") : "", draft.age[0] > BOUNDS.age[0] || draft.age[1] < BOUNDS.age[1] ? `${draft.age[0]}–${draft.age[1]}` : "", draft.q ? `„${draft.q}“` : ""].filter(Boolean).join(" · ") || t("s_anyone");
  const summaries: Record<SearchStep, string> = {
    wo: draft.city ? `${draft.city}, ${draft.country}` : draft.country || t("s_anywhere"),
    was: [draft.kind ? t(`kp_${draft.kind}` as I18nKey) : "", draft.category ? t(`c_${draft.category}` as I18nKey) : ""].filter(Boolean).join(" · ") || t("s_all_cat"),
    wann: whenLabel(draft.when),
    wer: whoLabel,
  };
  const titles: Record<SearchStep, I18nKey> = { wo: "s_where", was: "s_what", wann: "s_when", wer: "s_who" };

  const submit = () => {
    setFilters(draft);
    if (pathname !== "/") router.push("/");
    else close();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearAll = () => {
    setDraft({ country: "", city: "", kind: "", category: "", when: "", gender: "", q: "", age: BOUNDS.age });
    setPlaceQ("");
    setStep("wo");
  };

  const today = new Date();
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const isDate = /^\d{4}-\d{2}-\d{2}$/.test(draft.when);

  return (
    <Sheet
      depth={depth}
      size="lg"
      label={t("s_search")}
      header={<div className="px-5 pb-2 pt-5 pr-14 font-serif text-2xl">{t("s_search")}</div>}
      bodyClassName="px-4 pb-4 sm:px-5"
      footer={
        <div className="flex items-center gap-3">
          <button onClick={clearAll} className="text-sm font-semibold text-ink underline-offset-4 hover:underline">{t("s_clear")}</button>
          {user && (
            <button
              onClick={() => {
                saveSearch([summaries.wo, draft.kind || draft.category ? summaries.was : "", draft.when ? summaries.wann : ""].filter(Boolean).join(" · "), true, { ...f, ...draft });
                setSaved(true);
              }}
              disabled={saved}
              className="flex items-center gap-1 text-sm font-semibold text-magenta disabled:text-emerald-700"
            >
              <Bookmark className={cn("h-4 w-4", saved && "fill-current")} /> {saved ? "Gespeichert" : "Suche speichern"}
            </button>
          )}
          <button onClick={submit} className="btn btn-primary ml-auto !px-6 !py-3">
            <Search className="h-4 w-4" />
            {draft.category === "agenturen" ? t("s_agencies_results", { n: agencyTotal }) : t("s_results", { n: total })}
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        {(["wo", "was", "wann", "wer"] as SearchStep[]).map((s) =>
          step !== s ? (
            <button key={s} onClick={() => setStep(s)} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-4 text-left shadow-sm transition hover:border-magenta/40">
              <span className="text-sm text-muted">{t(titles[s])}</span>
              <span className="flex min-w-0 items-center gap-1 text-sm font-semibold">
                <span className="truncate">{summaries[s]}</span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted" />
              </span>
            </button>
          ) : (
            <section key={s} className="animate-[fadeUp_.2s_ease-out] rounded-2xl border border-line bg-white p-5 shadow-[0_12px_30px_-18px_rgb(43_43_43_/_0.35)]">
              <h3 className="mb-4 font-serif text-2xl">{t(titles[s])}</h3>

              {s === "wo" && (
                <div>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-magenta" />
                    <input
                      ref={placeInput}
                      autoFocus
                      id="search-place"
                      role="combobox"
                      aria-expanded
                      aria-controls="search-place-list"
                      aria-activedescendant={places[active] ? `place-${active}` : undefined}
                      className="input !rounded-xl !py-3.5 !pl-12 !pr-10 text-[1rem]"
                      placeholder={t("s_where_ph")}
                      value={placeQ}
                      onChange={(e) => {
                        setPlaceQ(e.target.value);
                        setActive(0);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown") {
                          e.preventDefault();
                          setActive((a) => Math.min(a + 1, places.length - 1));
                        } else if (e.key === "ArrowUp") {
                          e.preventDefault();
                          setActive((a) => Math.max(a - 1, 0));
                        } else if (e.key === "Enter" && places[active]) {
                          e.preventDefault();
                          const p = places[active];
                          pickPlace(p.kind, p.name, p.country);
                        }
                      }}
                      autoComplete="off"
                    />
                    {placeQ && (
                      <button onClick={() => { setPlaceQ(""); placeInput.current?.focus(); }} aria-label="Eingabe löschen" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-base-2">
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {!placeQ && <p className="mb-1 mt-4 text-xs font-semibold uppercase tracking-wider text-muted">{t("s_popular")}</p>}
                  <ul id="search-place-list" role="listbox" className="mt-2 space-y-0.5">
                    {!placeQ && (
                      <li>
                        <button onClick={() => pickPlace("all")} className={cn("flex w-full items-center gap-3 rounded-xl p-2.5 text-left hover:bg-base-2", !draft.country && "bg-base-2")}>
                          <span className="grid h-11 w-11 place-items-center rounded-xl bg-base-3"><Globe2 className="h-5 w-5 text-magenta" /></span>
                          <span className="flex-1 font-semibold">{t("s_anywhere")}</span>
                          <span className="text-xs text-muted">{t("s_profiles_n", { n: all.length })}</span>
                        </button>
                      </li>
                    )}
                    {places.map((p, i) => (
                      <li key={`${p.kind}-${p.name}`} id={`place-${i}`} role="option" aria-selected={i === active}>
                        <button
                          onMouseEnter={() => setActive(i)}
                          onClick={() => pickPlace(p.kind, p.name, p.country)}
                          disabled={p.count === 0}
                          className={cn("flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition disabled:opacity-45", i === active && placeQ ? "bg-base-2" : "hover:bg-base-2")}
                        >
                          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-base-3">
                            {p.kind === "country" ? <Globe2 className="h-5 w-5 text-gold" /> : <MapPin className="h-5 w-5 text-magenta" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold"><Highlight text={p.name} query={placeQ} />{p.matched !== p.name && <span className="font-normal text-muted"> · {p.matched}</span>}</span>
                            <span className="text-xs text-muted">{p.kind === "country" ? t("s_country") : `${t("s_city")} · ${p.country}`}</span>
                          </span>
                          <span className="shrink-0 text-xs text-muted">{p.count ? t("s_profiles_n", { n: p.count }) : t("soon")}</span>
                        </button>
                      </li>
                    ))}
                    {placeQ && places.length === 0 && <li className="px-2 py-6 text-center text-sm text-muted">{t("s_noplace")}</li>}
                  </ul>
                  {!placeQ && (
                    <button onClick={() => open({ t: "location" })} className="mt-3 text-sm font-semibold text-magenta">Alle Länder & Städte →</button>
                  )}
                </div>
              )}

              {s === "was" && (
                <div className="space-y-5">
                <div>
                  <span className="label">{t("s_type")}</span>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {(["", ...PROFILE_KINDS] as ("" | ProfileKind)[]).map((k) => {
                      const Icon = k ? KIND_ICONS[k] : Search;
                      const on = draft.kind === k;
                      return (
                        <button
                          key={k || "all"}
                          onClick={() => set({ kind: k })}
                          aria-pressed={on}
                          className={cn("flex flex-col items-start gap-2 rounded-2xl border p-3 text-left transition", on ? "border-magenta bg-magenta/5" : "border-line hover:border-magenta/50", !k && "col-span-2 flex-row items-center sm:col-span-1 sm:flex-col sm:items-start")}
                        >
                          <span className={cn("grid h-9 w-9 place-items-center rounded-xl", on ? "bg-magenta text-white" : k === "pornostar" ? "bg-champagne/15 text-gold" : "bg-base-2 text-magenta")}><Icon className="h-4.5 w-4.5" /></span>
                          <span className="min-w-0">
                            <b className="block text-sm leading-tight">{k ? t(`kp_${k}` as I18nKey) : t("k_all")}</b>
                            <span className="block text-[11px] leading-snug text-muted">{k ? t(`kd_${k}` as I18nKey) : t("s_profiles_n", { n: kindCount("") })}</span>
                          </span>
                          {k && <span className="text-[11px] font-semibold text-muted">{t("s_profiles_n", { n: kindCount(k) })}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                <span className="label">{t("s_rubric")}</span>
                <div className="grid gap-2 sm:grid-cols-2">
                  <CatButton active={!draft.category} onClick={() => { set({ category: "" }); setStep("wann"); }} icon={Search} title={t("s_all_cat")} desc="" count={all.filter((p) => matches(p, { ...merged, category: "" }, undefined, { recent })).length} />
                  {CATEGORY_KEYS.map((c) => (
                    <CatButton
                      key={c}
                      active={draft.category === c}
                      onClick={() => { set({ category: c }); setStep("wann"); }}
                      icon={CAT_ICONS[c]}
                      title={t(`c_${c}` as I18nKey)}
                      desc={t(`cd_${c}` as I18nKey)}
                      count={c === "agenturen" ? agencyTotal : catCount(c)}
                    />
                  ))}
                </div>
                </div>
                </div>
              )}

              {s === "wann" && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(["", "today", "tomorrow", "weekend"] as const).map((w) => (
                      <button key={w || "any"} onClick={() => { set({ when: w }); setStep("wer"); }} className={cn("rounded-full border px-4 py-2 text-sm font-semibold transition", draft.when === w ? "border-magenta bg-magenta text-white" : "border-line hover:border-magenta/60")}>
                        {whenLabel(w)}
                      </button>
                    ))}
                  </div>
                  <label className="block">
                    <span className="label flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> {t("s_pick_date")}</span>
                    <input type="date" id="search-date" className="input !rounded-xl" min={iso(today)} value={isDate ? draft.when : ""} onChange={(e) => set({ when: e.target.value })} />
                  </label>
                  <p className="text-xs text-muted">Zeigt nur Profile, die an diesem Tag laut Kalender frei sind.</p>
                </div>
              )}

              {s === "wer" && (
                <div className="space-y-5">
                  <div>
                    <span className="label">{t("s_gender")}</span>
                    <div className="grid grid-cols-3 gap-1 rounded-xl bg-base-2 p-1 sm:grid-cols-5">
                      {(["", "frau", "mann", "divers", "paar"] as const).map((g) => (
                        <button key={g || "all"} onClick={() => set({ gender: g })} className={cn("rounded-lg py-2 text-sm font-semibold transition", draft.gender === g ? "bg-white shadow-sm" : "text-muted hover:text-ink")}>
                          {g ? t(g === "frau" ? "s_women" : g === "mann" ? "s_men" : g === "paar" ? "s_couples" : "s_diverse") : t("s_anyone")}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <span className="label">{t("g_age")}</span>
                    <RangeSlider label={t("g_age")} min={BOUNDS.age[0]} max={BOUNDS.age[1]} value={draft.age} onChange={(age) => set({ age })} format={(x, e) => (e === "max" && x >= BOUNDS.age[1] ? `${x}+` : String(x))} />
                  </div>
                  <div>
                    <label className="label" htmlFor="search-q">{t("s_keyword")}</label>
                    <div className="relative">
                      <UserRound className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                      <input id="search-q" className="input !rounded-xl !pl-11" placeholder={t("s_keyword_ph")} value={draft.q} onChange={(e) => set({ q: e.target.value.slice(0, 60) })} autoComplete="off" />
                    </div>
                    {names.length > 0 && normalize(names[0].name) !== normalize(draft.q) && (
                      <ul className="mt-2 space-y-0.5">
                        {names.map((n) => (
                          <li key={n.id} className="flex items-center gap-2">
                            <button onClick={() => set({ q: n.name })} className="flex flex-1 items-center gap-3 rounded-xl p-2 text-left text-sm hover:bg-base-2">
                              <UserRound className="h-4 w-4 text-magenta" />
                              <span className="min-w-0 flex-1"><b><Highlight text={n.name} query={draft.q} /></b> <span className="text-muted">· {n.city}</span></span>
                            </button>
                            <button onClick={() => open({ t: "profile", id: n.id })} className="shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold text-magenta hover:bg-base-2">Profil →</button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </section>
          ),
        )}
      </div>
    </Sheet>
  );
}

function CatButton({ active, onClick, icon: Icon, title, desc, count }: { active: boolean; onClick: () => void; icon: React.ComponentType<{ className?: string }>; title: string; desc: string; count: number }) {
  return (
    <button onClick={onClick} className={cn("flex items-center gap-3 rounded-2xl border p-3 text-left transition", active ? "border-magenta bg-magenta/5" : "border-line hover:border-magenta/50")} aria-pressed={active}>
      <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", active ? "bg-magenta text-white" : "bg-base-2 text-magenta")}><Icon className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <b className="block text-sm">{title}</b>
        {desc && <span className="block truncate text-xs text-muted">{desc}</span>}
      </span>
      <span className="shrink-0 text-xs text-muted">{count}</span>
    </button>
  );
}
