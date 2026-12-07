"use client";

import { useRef, useState } from "react";
import { BarChart3, Camera, Copy, EyeOff, Globe2, Link2, MapPin, Megaphone, Percent, Plus, ShieldCheck, Timer, Trash2, X } from "lucide-react";
import { bookingEarningsNet } from "@/lib/bookings";
import { COUNTRIES } from "@/lib/filters";
import { uid, useStore, type Campaign } from "@/lib/store";
import { isAvailableNow, PHOTO_CHECK_DAYS, WEEKDAYS } from "@/lib/trust";
import type { SubPromo } from "@/lib/types";
import { cn, eur } from "@/lib/utils";
import { buildMyProfile } from "@/lib/myprofile";
import { ProfileTile } from "../ProfileTile";
import { TrustPanel } from "./ProfileSheet";

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

/* ───────────── Verfügbarkeit ───────────── */
export function AvailabilityPanel() {
  const provider = useStore((s) => s.provider);
  const setProvider = useStore((s) => s.setProvider);
  const now = isAvailableNow(provider);
  const fileRef = useRef<HTMLInputElement>(null);
  const setNow = (h: number | null) => setProvider({ availableNowUntil: h ? new Date(Date.now() + h * 36e5).toISOString() : undefined });
  const dayOf = (d: number) => provider.hours.find((h) => h.day === d);
  const setDay = (d: number, patch: Partial<{ from: string; to: string }> | null) => {
    const rest = provider.hours.filter((h) => h.day !== d);
    if (patch === null) return setProvider({ hours: rest });
    const cur = dayOf(d) ?? { day: d, from: "18:00", to: "23:00" };
    setProvider({ hours: [...rest, { ...cur, ...patch }] });
  };
  const verifiedAt = provider.photosVerifiedAt ? new Date(provider.photosVerifiedAt) : null;
  const due = !verifiedAt || Date.now() - verifiedAt.getTime() > PHOTO_CHECK_DAYS * 864e5;

  return (
    <div className="space-y-6">
      <section className={cn("rounded-3xl p-5", now ? "bg-online/10 ring-1 ring-online/40" : "bg-base-2")}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-2xl">Jetzt verfügbar</h3>
            <p className="text-sm text-muted">
              {now ? `Du erscheinst bis ${new Date(provider.availableNowUntil!).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} oben unter „Jetzt verfügbar“.` : "Kund:innen sehen sofort, dass du spontan Zeit hast."}
            </p>
          </div>
          <button role="switch" aria-checked={now} aria-label="Jetzt verfügbar" onClick={() => setNow(now ? null : 3)} className={cn("relative h-9 w-16 shrink-0 rounded-full transition", now ? "bg-online" : "bg-ink/20")}>
            <span className={cn("absolute top-1 h-7 w-7 rounded-full bg-white shadow transition-all", now ? "left-8" : "left-1")} />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[1, 2, 3, 6].map((h) => (
            <button key={h} onClick={() => setNow(h)} className="chip !py-1.5"><Timer className="h-3.5 w-3.5" /> {h} Std</button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted">Schaltet sich automatisch ab – niemand steht vor deiner Tür, wenn du nicht mehr kannst.</p>
      </section>

      <section>
        <h3 className="mb-2 font-serif text-xl">Arbeitszeiten</h3>
        <ul className="divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
          {DAY_ORDER.map((d) => {
            const h = dayOf(d);
            return (
              <li key={d} className="flex flex-wrap items-center gap-3 px-3 py-2">
                <label className="flex w-20 items-center gap-2 text-sm font-semibold">
                  <input type="checkbox" className="accent-magenta" checked={!!h} onChange={(e) => setDay(d, e.target.checked ? {} : null)} /> {WEEKDAYS[d]}
                </label>
                {h ? (
                  <span className="flex items-center gap-2 text-sm">
                    <input type="time" aria-label={`${WEEKDAYS[d]} von`} className="input !w-28 !py-1.5" value={h.from} onChange={(e) => setDay(d, { from: e.target.value })} />–
                    <input type="time" aria-label={`${WEEKDAYS[d]} bis`} className="input !w-28 !py-1.5" value={h.to} onChange={(e) => setDay(d, { to: e.target.value })} />
                  </span>
                ) : (
                  <span className="text-sm text-muted">frei</span>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-1.5 text-[11px] text-muted">Endzeit vor Startzeit (z. B. 20:00–04:00) bedeutet: über Mitternacht.</p>
      </section>

      <section className="rounded-3xl bg-base-2 p-5">
        <div className="flex items-start gap-3">
          <Camera className="mt-1 h-6 w-6 shrink-0 text-magenta" />
          <div className="flex-1">
            <h3 className="font-serif text-xl">Foto-Echtheit</h3>
            <p className="text-sm text-muted">
              Mit einem kurzen Live-Selfie bestätigst du, dass deine Fotos aktuell sind. Dein Profil zeigt dann „Fotos echt · geprüft am …“ – alle {PHOTO_CHECK_DAYS} Tage erneuern.
            </p>
            <p className={cn("mt-2 text-sm font-semibold", due ? "text-gold" : "text-emerald-700")}>
              {provider.photoCheckSubmittedAt && (!verifiedAt || new Date(provider.photoCheckSubmittedAt) > verifiedAt)
                ? `Eingereicht am ${new Date(provider.photoCheckSubmittedAt).toLocaleDateString("de-DE")} – die Moderation prüft (meist innerhalb von 24 Std).`
                : verifiedAt
                  ? `Geprüft am ${verifiedAt.toLocaleDateString("de-DE")}${due ? " – bitte erneuern" : ""}`
                  : "Noch nicht geprüft"}
            </p>
            <input ref={fileRef} type="file" accept="image/*" capture="user" className="hidden" onChange={(e) => e.target.files?.[0] && setProvider({ photoCheckSubmittedAt: new Date().toISOString() })} />
            <button className="btn btn-primary mt-3" onClick={() => fileRef.current?.click()}><Camera className="h-4 w-4" /> Echtheits-Selfie aufnehmen</button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ───────────── Privatsphäre & Schutz ───────────── */
export function ProtectionPanel() {
  const provider = useStore((s) => s.provider);
  const setProvider = useStore((s) => s.setProvider);
  const [word, setWord] = useState("");
  const gb = provider.geoBlock;
  const toggle = (k: "cities" | "countries", v: string) =>
    setProvider({ geoBlock: { ...gb, [k]: gb[k].includes(v) ? gb[k].filter((x) => x !== v) : [...gb[k], v] } });
  const addWord = () => {
    const w = word.trim().toLowerCase();
    if (w.length >= 2 && !provider.bannedWords.includes(w)) setProvider({ bannedWords: [...provider.bannedWords, w].slice(0, 50) });
    setWord("");
  };

  return (
    <div className="space-y-6">
      <section>
        <h3 className="flex items-center gap-2 font-serif text-2xl"><Globe2 className="h-5 w-5 text-magenta" /> Geo-Blocking</h3>
        <p className="mb-3 text-sm text-muted">Für Besucher:innen aus diesen Ländern oder Städten bist du komplett unsichtbar – z. B. deine Heimatstadt. Erkennung über den Standort der Verbindung, nicht über Angaben im Profil.</p>
        <span className="label">Länder</span>
        <div className="flex flex-wrap gap-1.5">
          {COUNTRIES.map((c) => (
            <button key={c.code} onClick={() => toggle("countries", c.name)} aria-pressed={gb.countries.includes(c.name)} className={cn("chip !py-1.5", gb.countries.includes(c.name) && "!border-red-400 !bg-red-50 text-red-700")}>{c.name}</button>
          ))}
        </div>
        <span className="label mt-3">Städte</span>
        <div className="flex flex-wrap gap-1.5">
          {COUNTRIES.flatMap((c) => c.cities).map((c) => (
            <button key={c} onClick={() => toggle("cities", c)} aria-pressed={gb.cities.includes(c)} className={cn("chip !py-1.5", gb.cities.includes(c) && "!border-red-400 !bg-red-50 text-red-700")}><MapPin className="h-3 w-3" /> {c}</button>
          ))}
        </div>
        {(gb.cities.length > 0 || gb.countries.length > 0) && (
          <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">Unsichtbar für: {[...gb.countries, ...gb.cities].join(", ")}</p>
        )}
      </section>

      <section>
        <h3 className="flex items-center gap-2 font-serif text-xl"><ShieldCheck className="h-5 w-5 text-magenta" /> Wortfilter für Chats</h3>
        <p className="mb-2 text-sm text-muted">Nachrichten mit diesen Wörtern kommen gar nicht erst bei dir an. Telefonnummern, IBAN und „Vorkasse“ filtert Harem24 zusätzlich immer.</p>
        <div className="flex gap-2">
          <input className="input" placeholder="z. B. ohne Gummi" value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addWord()} maxLength={40} aria-label="Wort hinzufügen" />
          <button className="btn btn-primary" onClick={addWord}><Plus className="h-4 w-4" /></button>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {provider.bannedWords.map((w) => (
            <button key={w} onClick={() => setProvider({ bannedWords: provider.bannedWords.filter((x) => x !== w) })} className="chip !py-1">{w} <X className="h-3 w-3" /></button>
          ))}
        </div>
      </section>

      <section className="flex items-start justify-between gap-3 rounded-2xl bg-base-2 p-4">
        <span>
          <b className="flex items-center gap-2"><EyeOff className="h-4 w-4 text-violet" /> Gesicht im Live-Stream verbergen</b>
          <span className="text-sm text-muted">Der obere Bildbereich wird für Zuschauer:innen unscharf.</span>
        </span>
        <input type="checkbox" role="switch" className="mt-1 h-5 w-5 accent-magenta" checked={provider.blurFace} onChange={(e) => setProvider({ blurFace: e.target.checked })} />
      </section>
    </div>
  );
}

/* ───────────── Aktionen & Kampagnen-Links ───────────── */
export function PromotionsPanel() {
  const provider = useStore((s) => s.provider);
  const setProvider = useStore((s) => s.setProvider);
  const [audience, setAudience] = useState<SubPromo["audience"]>("neu");
  const [percent, setPercent] = useState(30);
  const [days, setDays] = useState(7);
  const [name, setName] = useState("");
  const [copied, setCopied] = useState("");
  const origin = typeof window !== "undefined" ? window.location.origin : "https://harem24.com";
  const now = Date.now();

  const addPromo = () =>
    setProvider({ promos: [{ id: uid(), audience, percent, until: new Date(now + days * 864e5).toISOString(), used: 0 }, ...provider.promos].slice(0, 5) });
  const addCampaign = () => {
    const n = name.trim();
    if (!n) return;
    const code = n.toLowerCase().normalize("NFD").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 16) + "-" + uid().slice(0, 4);
    const c: Campaign = { id: uid(), name: n.slice(0, 40), code, createdAt: new Date().toISOString(), clicks: 0, signups: 0 };
    setProvider({ campaigns: [c, ...provider.campaigns].slice(0, 20) });
    setName("");
  };
  const copy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      /* Zwischenablage nicht erlaubt */
    }
  };
  const AUD: Record<SubPromo["audience"], string> = { neu: "Neue Abonnent:innen", rueckkehr: "Ehemalige (Rückkehr)", alle: "Alle" };

  return (
    <div className="space-y-6">
      <section>
        <h3 className="flex items-center gap-2 font-serif text-2xl"><Percent className="h-5 w-5 text-magenta" /> Abo-Aktion</h3>
        <p className="mb-3 text-sm text-muted">Rabatt auf den ersten Monat – erscheint als Preis-Hinweis in deinem Profil und auf deiner Kachel.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block"><span className="label">Für</span>
            <select className="input" value={audience} onChange={(e) => setAudience(e.target.value as SubPromo["audience"])}>
              {(Object.keys(AUD) as SubPromo["audience"][]).map((k) => <option key={k} value={k}>{AUD[k]}</option>)}
            </select>
          </label>
          <label className="block"><span className="label">Rabatt</span>
            <select className="input" value={percent} onChange={(e) => setPercent(Number(e.target.value))}>{[10, 20, 30, 40, 50, 75].map((p) => <option key={p} value={p}>{p} %</option>)}</select>
          </label>
          <label className="block"><span className="label">Laufzeit</span>
            <select className="input" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[3, 7, 14, 30].map((d) => <option key={d} value={d}>{d} Tage</option>)}</select>
          </label>
        </div>
        <p className="mt-2 text-sm">Abo statt {eur(provider.subscriptionEur)} nur <b className="text-magenta">{eur(provider.subscriptionEur * (1 - percent / 100))}</b> im ersten Monat.</p>
        <button className="btn btn-primary mt-2" onClick={addPromo}>Aktion starten</button>
        {provider.promos.length > 0 && (
          <ul className="mt-3 space-y-1.5">
            {provider.promos.map((p) => {
              const active = new Date(p.until).getTime() > now;
              return (
                <li key={p.id} className="flex items-center justify-between gap-2 rounded-xl bg-base-2 px-3 py-2 text-sm">
                  <span><b>−{p.percent} %</b> · {AUD[p.audience]} · {active ? `bis ${new Date(p.until).toLocaleDateString("de-DE")}` : "abgelaufen"} · {p.used ?? 0}× genutzt</span>
                  <button aria-label="Aktion löschen" onClick={() => setProvider({ promos: provider.promos.filter((x) => x.id !== p.id) })} className="text-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h3 className="flex items-center gap-2 font-serif text-2xl"><Link2 className="h-5 w-5 text-magenta" /> Kampagnen-Links</h3>
        <p className="mb-3 text-sm text-muted">Ein eigener Link pro Kanal (Instagram, X, Reddit …). Du siehst, woher deine Besucher:innen und Anmeldungen kommen.</p>
        <div className="flex gap-2">
          <input className="input" placeholder="z. B. Instagram Bio" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addCampaign()} maxLength={40} aria-label="Name der Kampagne" />
          <button className="btn btn-primary" onClick={addCampaign}><Plus className="h-4 w-4" /> Link</button>
        </div>
        <ul className="mt-3 space-y-2">
          {provider.campaigns.map((c) => {
            const url = `${origin}/?c=${c.code}`;
            return (
              <li key={c.id} className="rounded-2xl bg-white p-3 ring-1 ring-line">
                <div className="flex items-center justify-between gap-2">
                  <b className="text-sm">{c.name}</b>
                  <span className="text-xs text-muted">{c.clicks} Klicks · {c.signups} Anmeldungen</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <code className="min-w-0 flex-1 truncate rounded-lg bg-base-2 px-2 py-1 text-xs">{url}</code>
                  <button className="btn btn-ghost !px-2.5 !py-1.5 text-xs" onClick={() => copy(url, c.id)}><Copy className="h-3.5 w-3.5" /> {copied === c.id ? "Kopiert" : "Kopieren"}</button>
                </div>
              </li>
            );
          })}
          {!provider.campaigns.length && <li className="rounded-2xl bg-base-2 p-4 text-center text-sm text-muted">Noch keine Links.</li>}
        </ul>
      </section>
    </div>
  );
}

/* ───────────── Statistik ───────────── */
export function StatsPanel() {
  const bookings = useStore((s) => s.bookings);
  const content = useStore((s) => s.myContent);
  const products = useStore((s) => s.myProducts);
  const boosts = useStore((s) => s.myBoosts);
  const campaigns = useStore((s) => s.provider.campaigns);

  // Einnahmen der letzten 8 Wochen (aus abgeschlossenen/einbehaltenen Anzahlungen)
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const end = Date.now() - i * 7 * 864e5;
    const start = end - 7 * 864e5;
    const inWeek = bookings.filter((b) => {
      const t = new Date(b.decidedAt ?? b.end).getTime();
      return t >= start && t < end;
    });
    return { label: i === 0 ? "diese" : `−${i}`, value: bookingEarningsNet(inWeek) };
  }).reverse();
  const max = Math.max(1, ...weeks.map((w) => w.value));
  const boostViews = boosts.reduce((a, b) => a + b.stats.views, 0);
  const boostClicks = boosts.reduce((a, b) => a + b.stats.clicks, 0);
  const clicks = campaigns.reduce((a, c) => a + c.clicks, 0);
  const signups = campaigns.reduce((a, c) => a + c.signups, 0);
  const total = bookings.filter((b) => b.status === "completed").length;
  const declined = bookings.filter((b) => b.status === "declined" || b.status === "cancelled_provider").length;

  const tiles = [
    { k: "Abgeschlossene Treffen", v: String(total) },
    { k: "Abgelehnt / abgesagt", v: String(declined) },
    { k: "Inhalte & Artikel", v: String(content.length + products.length) },
    { k: "Boost-Aufrufe", v: String(boostViews), sub: `${boostClicks} Klicks` },
    { k: "Kampagnen-Klicks", v: String(clicks), sub: `${signups} Anmeldungen` },
    { k: "Umwandlung", v: clicks ? `${Math.round((signups / clicks) * 100)} %` : "–", sub: "Klick → Anmeldung" },
  ];

  return (
    <div className="space-y-6">
      <section>
        <h3 className="flex items-center gap-2 font-serif text-2xl"><BarChart3 className="h-5 w-5 text-magenta" /> Einnahmen pro Woche</h3>
        <div className="mt-3 flex h-40 items-end gap-2 rounded-2xl bg-base-2 p-3" role="img" aria-label="Einnahmen der letzten 8 Wochen">
          {weeks.map((w) => (
            <div key={w.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[10px] text-muted">{w.value ? eur(w.value) : ""}</span>
              <div className="w-full rounded-t-lg bg-gradient-to-t from-magenta to-champagne" style={{ height: `${Math.max(2, (w.value / max) * 100)}%`, opacity: w.value ? 1 : 0.25 }} />
              <span className="text-[10px] text-muted">{w.label}</span>
            </div>
          ))}
        </div>
        {weeks.every((w) => !w.value) && <p className="mt-2 text-xs text-muted">Noch keine ausgezahlten Einnahmen – die Kurve füllt sich mit deinen ersten abgeschlossenen Treffen, Abos und Verkäufen.</p>}
      </section>
      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.k} className="rounded-2xl bg-white p-3 ring-1 ring-line">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">{t.k}</span>
            <span className="block font-serif text-2xl">{t.v}</span>
            {t.sub && <span className="text-xs text-muted">{t.sub}</span>}
          </div>
        ))}
      </section>
      <p className="flex items-start gap-2 text-xs text-muted"><Megaphone className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Alle Zahlen stammen aus deinem Konto. Profilaufrufe kommen hinzu, sobald der Server angebunden ist – geschätzte Zahlen zeigen wir nie.</p>
    </div>
  );
}

/* ───────────── Profil-Vorschau: So sehen Kund:innen dich ───────────── */
export function ProfilePreviewPanel() {
  const user = useStore((s) => s.user);
  const provider = useStore((s) => s.provider);
  const content = useStore((s) => s.myContent);
  const products = useStore((s) => s.myProducts);
  if (!user) return null;
  const me = buildMyProfile(user, provider, content, products);
  const privacy = user.privacy ?? { hideOnline: false, hideFromSearchEngines: true, hideLastSeen: true };
  const gb = provider.geoBlock;
  const rows: [string, string, boolean][] = [
    ["Verifizierung", user.verification === "approved" ? "abgeschlossen – Abzeichen „Verifiziert“" : "noch offen – ohne sie bist du nicht öffentlich", user.verification === "approved"],
    ["Unsichtbar für", gb.countries.length || gb.cities.length ? [...gb.countries, ...gb.cities].join(", ") : "niemanden (kein Geo-Blocking)", true],
    ["Online-Status", privacy.hideOnline ? "verborgen" : "sichtbar", true],
    ["„Zuletzt gesehen“", privacy.hideLastSeen ? "verborgen" : "sichtbar", true],
    ["Suchmaschinen", privacy.hideFromSearchEngines ? "nicht auffindbar" : "auffindbar über Stadtseiten", true],
  ];
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">So erscheinst du in der Übersicht und oben in deinem Profil. Alles kommt aus deinen Einstellungen – ändere sie, und die Vorschau ändert sich mit.</p>
      <div className="grid gap-4 sm:grid-cols-[220px_1fr]">
        <div className="pointer-events-none" aria-label="Kachel-Vorschau">
          <ProfileTile profile={me} onOpen={() => {}} />
        </div>
        <TrustPanel profile={me} preview />
      </div>
      <ul className="divide-y divide-line rounded-2xl bg-base-2 px-4 text-sm">
        {rows.map(([k, v, ok]) => (
          <li key={k} className="flex flex-wrap justify-between gap-2 py-2.5">
            <span className="text-muted">{k}</span>
            <b className={ok ? "" : "text-gold"}>{v}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
