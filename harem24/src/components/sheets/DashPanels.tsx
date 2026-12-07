"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BarChart3, CalendarClock, CheckCircle2, Coins, ImagePlus, MapPin, Radio, Rocket, ShieldCheck, Star, Trash2, Upload, Users } from "lucide-react";
import { CITIES, COMMISSION } from "@/lib/config";
import { BLACKLIST_REASONS, tourLabel } from "@/lib/extras";
import { bookingEarningsNet } from "@/lib/bookings";
import { TRAIT_OPTIONS } from "@/lib/trust";
import { COUNTRIES } from "@/lib/filters";
import { useUI } from "@/lib/ui";
import { AUDIENCE_LABELS, BOOST_DURATIONS, BOOST_PACKAGES, isActiveBoost, type BoostAudience, type BoostKind } from "@/lib/boost";
import type { ServiceKey } from "@/lib/store";
import { PRODUCT_KIND_LABELS, type ProductKind } from "@/lib/shop";
import { useStore } from "@/lib/store";
import type { DashPanel } from "@/lib/ui";
import { cn, eur, tokensToEur } from "@/lib/utils";
import type { ChatPricing } from "@/lib/types";
import { Sheet } from "../sheet/Sheet";
import { ProviderBookings } from "../ProviderBookings";
import { AvailabilityPanel, ProfilePreviewPanel, PromotionsPanel, ProtectionPanel, StatsPanel } from "./GrowthPanels";

const TITLES: Record<DashPanel, string> = {
  live: "Live gehen",
  termine: "Termine",
  chats: "Chats",
  upload: "Inhalte hochladen",
  shop: "Mein Shop",
  einnahmen: "Einnahmen",
  boost: "Boost",
  profil: "Mein Profil",
  tipmenu: "Trinkgeld-Menü",
  vault: "Mediathek",
  fans: "Fan-Listen",
  blacklist: "Blacklist",
  safety: "Sicherheit",
  referral: "Empfehlungsprogramm",
  tours: "City-Tours",
  verfuegbar: "Verfügbarkeit",
  schutz: "Privatsphäre & Schutz",
  aktionen: "Aktionen & Links",
  statistik: "Statistik",
  vorschau: "So sehen Kund:innen dich",
};

export function DashPanelSheet({ panel, depth }: { panel: DashPanel; depth: number }) {
  return (
    <Sheet depth={depth} variant="panel" size="lg" title={TITLES[panel]}>
      {panel === "live" && <Verified><LivePanel /></Verified>}
      {panel === "termine" && <ProviderBookings embedded />}
      {panel === "chats" && <ChatsPanel />}
      {panel === "upload" && <Verified><UploadPanel /></Verified>}
      {panel === "shop" && <Verified><ShopPanel /></Verified>}
      {panel === "einnahmen" && <EarningsPanel />}
      {panel === "boost" && <Verified><BoostPanel /></Verified>}
      {panel === "profil" && <ServicesPanel />}
      {panel === "tipmenu" && <TipMenuPanel />}
      {panel === "vault" && <VaultPanel />}
      {panel === "fans" && <FansPanel />}
      {panel === "blacklist" && <Verified><BlacklistPanel /></Verified>}
      {panel === "safety" && <SafetyPanel />}
      {panel === "referral" && <ReferralPanel />}
      {panel === "tours" && <ToursPanel />}
      {panel === "verfuegbar" && <AvailabilityPanel />}
      {panel === "schutz" && <ProtectionPanel />}
      {panel === "aktionen" && <PromotionsPanel />}
      {panel === "statistik" && <StatsPanel />}
      {panel === "vorschau" && <ProfilePreviewPanel />}
    </Sheet>
  );
}

/** Live, Uploads und Shop erst nach bestandener Ausweis- & Selfie-Verifizierung */
function Verified({ children }: { children: React.ReactNode }) {
  const state = useStore((s) => s.user?.verification ?? "none");
  if (state === "approved") return <>{children}</>;
  return (
    <div className="py-8 text-center">
      <ShieldCheck className="mx-auto h-12 w-12 text-gold" />
      <p className="mt-3 font-serif text-2xl">{state === "pending" ? "Verifizierung läuft" : "Erst verifizieren"}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
        {state === "pending" ? "Sobald dein Ausweis & Selfie-Video geprüft sind, kannst du live gehen und Inhalte veröffentlichen." : "Ausweis + Selfie-Video sind Pflicht, bevor du live gehst oder Inhalte verkaufst."}
      </p>
      <Link href="/verifizierung" className="btn btn-gold mt-5">{state === "pending" ? "Status ansehen" : "Jetzt verifizieren"}</Link>
    </div>
  );
}

/* ───────────── Live ───────────── */
function LivePanel() {
  const provider = useStore((s) => s.provider);
  const setProvider = useStore((s) => s.setProvider);
  const addContent = useStore((s) => s.addContent);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camError, setCamError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "user" }, audio: true })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        streamRef.current = s;
        if (videoRef.current) {
          videoRef.current.srcObject = s;
          videoRef.current.play().catch(() => {});
        }
      })
      .catch(() => setCamError(true));
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="space-y-4">
      <div className="relative aspect-video overflow-hidden rounded-3xl bg-black">
        <video ref={videoRef} muted playsInline className="h-full w-full -scale-x-100 object-cover" />
        {provider.blurFace && <div className="pointer-events-none absolute inset-x-0 top-0 h-[45%] backdrop-blur-xl" aria-hidden />}
        {camError && <p className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-white/70">Kein Kamerazugriff – bitte Berechtigung erteilen.</p>}
        <span className={cn("chip absolute left-3 top-3 !border-0", provider.live ? "live-pulse !bg-magenta text-white" : "!bg-black/50 text-white")}>
          {provider.live ? "● LIVE" : "Vorschau"}
        </span>
        {provider.live && <span className="chip absolute right-3 top-3 !bg-black/50 text-white"><Users className="h-3.5 w-3.5" /> 0</span>}
      </div>

      <div>
        <span className="label">Modus</span>
        <div className="grid grid-cols-3 gap-2">
          {([["free", "Free-Chat", "Trinkgeld"], ["private", "Private", `${provider.privatePerMin} T/Min`], ["exklusiv", "Exklusiv", `${provider.exclusivePerMin} T/Min`]] as const).map(([k, l, d]) => (
            <button key={k} onClick={() => setProvider({ liveMode: k })} className={cn("rounded-2xl border p-3 text-left", provider.liveMode === k ? "border-violet bg-violet/15" : "border-line")}>
              <div className="text-sm font-semibold">{l}</div>
              <div className="text-xs text-muted">{d}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Private (Tokens/Min)" value={provider.privatePerMin} min={10} max={500} onChange={(v) => setProvider({ privatePerMin: v })} />
        <NumberField label="Exklusiv (Tokens/Min)" value={provider.exclusivePerMin} min={20} max={1000} onChange={(v) => setProvider({ exclusivePerMin: v })} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="flex items-center justify-between gap-3 rounded-2xl bg-base-2 p-3 text-sm">
          <span><b className="block">Gesicht verbergen</b><span className="text-xs text-muted">oberer Bildbereich unscharf</span></span>
          <input type="checkbox" role="switch" className="h-5 w-5 accent-magenta" checked={provider.blurFace} onChange={(e) => setProvider({ blurFace: e.target.checked })} />
        </label>
        <label className="flex items-center justify-between gap-3 rounded-2xl bg-base-2 p-3 text-sm">
          <span><b className="block">Aufzeichnung speichern</b><span className="text-xs text-muted">landet in der Mediathek – nur mit Zustimmung aller im Bild</span></span>
          <input type="checkbox" role="switch" className="h-5 w-5 accent-magenta" checked={provider.recordLive} onChange={(e) => setProvider({ recordLive: e.target.checked })} />
        </label>
      </div>
      <button
        onClick={() => {
          if (provider.live && provider.recordLive) addContent({ kind: "video", source: "aufnahme", title: `Stream-Aufnahme ${new Date().toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}`, visibility: "abo", withCoPerformer: false });
          setProvider({ live: !provider.live });
        }}
        className={cn("btn w-full !py-3.5 text-base", provider.live ? "bg-red-600 text-white" : "btn-violet")}>
        <Radio className="h-5 w-5" /> {provider.live ? "Stream beenden" : "Jetzt live gehen"}
      </button>
      <p className="text-center text-[11px] text-muted">Demo: Die Kamera bleibt lokal. Übertragung an Zuschauer:innen folgt mit dem Streaming-Server (LiveKit).</p>
    </div>
  );
}

/* ───────────── Chats & Preise ───────────── */
function ChatsPanel() {
  const pricing = useStore((s) => s.provider.chatPricing);
  const setProvider = useStore((s) => s.setProvider);
  const set = (p: ChatPricing) => setProvider({ chatPricing: p });
  const tokens = pricing.mode === "free" ? 3 : pricing.tokens;
  return (
    <div className="space-y-5">
      <div>
        <span className="label">Dein Chat ist …</span>
        <div className="grid grid-cols-3 gap-2">
          {([["free", "Kostenlos"], ["per_message", "Pro Nachricht"], ["per_minute", "Pro Minute"]] as const).map(([m, l]) => (
            <button key={m} onClick={() => set(m === "free" ? { mode: "free" } : { mode: m, tokens })} className={cn("rounded-2xl border p-3 text-sm font-semibold", pricing.mode === m ? "border-magenta bg-magenta/10 text-magenta" : "border-line")}>
              {l}
            </button>
          ))}
        </div>
      </div>
      {pricing.mode !== "free" && (
        <NumberField
          label={pricing.mode === "per_message" ? "Tokens pro Nachricht" : "Tokens pro Minute"}
          value={pricing.tokens}
          min={1}
          max={100}
          onChange={(v) => set({ mode: pricing.mode, tokens: v })}
          hint={`= ${tokensToEur(pricing.tokens)} · du erhältst ${Math.round((1 - COMMISSION.chat) * 100)} %`}
        />
      )}
      <div className="rounded-3xl bg-ink/5 p-8 text-center text-sm text-muted">
        Hier erscheinen Chats mit Kund:innen, sobald dein Profil verifiziert und veröffentlicht ist.
        <br />
        Nachrichten schreibst du immer selbst – automatische Antworten in deinem Namen gibt es nicht.
      </div>
    </div>
  );
}

/* ───────────── Upload ───────────── */
function UploadPanel() {
  const addContent = useStore((s) => s.addContent);
  const items = useStore((s) => s.myContent);
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ url: string; kind: "image" | "video" } | null>(null);
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<"public" | "abo" | "ppv">("abo");
  const [ppv, setPpv] = useState(40);
  const [co, setCo] = useState(false);
  const [coOk, setCoOk] = useState(false);
  const [done, setDone] = useState(false);
  const ready = file && title.trim().length >= 2 && (!co || coOk);

  const submit = () => {
    if (!ready || !file) return;
    // Produktion: Upload in privaten Bucket `media` via signierter URL, serverseitiges Wasserzeichen, Moderation.
    addContent({ kind: file.kind, title: title.trim(), visibility, ppvTokens: visibility === "ppv" ? ppv : undefined, withCoPerformer: co, previewUrl: file.url });
    setFile(null);
    setTitle("");
    setCo(false);
    setCoOk(false);
    setDone(true);
  };

  return (
    <div className="space-y-4">
      <button onClick={() => fileRef.current?.click()} className={cn("relative grid aspect-video w-full place-items-center overflow-hidden rounded-3xl border-2 border-dashed", file ? "border-emerald-500/50" : "border-line hover:border-magenta/60")}>
        {file?.kind === "image" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={file.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}
        {file?.kind === "video" && <video src={file.url} className="absolute inset-0 h-full w-full object-cover" muted />}
        {!file && <span className="flex flex-col items-center gap-2 text-muted"><ImagePlus className="h-8 w-8" /> Bild oder Video wählen</span>}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setFile({ url: URL.createObjectURL(f), kind: f.type.startsWith("video") ? "video" : "image" });
          setDone(false);
        }}
      />
      <input className="input" placeholder="Titel" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
      <div className="grid grid-cols-3 gap-2">
        {([["public", "Öffentlich"], ["abo", "Nur Abo"], ["ppv", "Pay-per-View"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setVisibility(k)} className={cn("rounded-2xl border p-2.5 text-sm font-semibold", visibility === k ? "border-gold bg-gold/10 text-gold" : "border-line")}>{l}</button>
        ))}
      </div>
      {visibility === "ppv" && <NumberField label="PPV-Preis (Tokens)" value={ppv} min={5} max={2000} onChange={setPpv} />}
      <label className="flex items-center justify-between rounded-2xl bg-ink/5 p-3 text-sm">
        Weitere Person(en) zu sehen
        <input type="checkbox" className="h-5 w-5 accent-magenta" checked={co} onChange={(e) => setCo(e.target.checked)} />
      </label>
      {co && (
        <label className="flex items-start gap-2 rounded-2xl border border-gold/40 p-3 text-xs">
          <input type="checkbox" className="mt-0.5 accent-magenta" checked={coOk} onChange={(e) => setCoOk(e.target.checked)} />
          Jede weitere Person ist auf Harem24 ausweis-verifiziert, volljährig und hat der Veröffentlichung genau dieses Inhalts zugestimmt. Ohne Nachweis wird der Inhalt nicht freigegeben.
        </label>
      )}
      <button className="btn btn-primary w-full" disabled={!ready} onClick={submit}><Upload className="h-4 w-4" /> Zur Prüfung hochladen</button>
      {done && <p className="flex items-center justify-center gap-1.5 text-sm text-emerald-300"><CheckCircle2 className="h-4 w-4" /> Hochgeladen – wird moderiert, dann veröffentlicht.</p>}
      {items.length > 0 && (
        <ul className="space-y-2 border-t border-line pt-4 text-sm">
          {items.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2">
              <span className="truncate">{c.kind === "video" ? "🎬" : "🖼"} {c.title}</span>
              <span className="shrink-0 text-xs text-muted">{c.visibility === "ppv" ? `PPV ${c.ppvTokens} T` : c.visibility === "abo" ? "Abo" : "Öffentlich"} · {c.status === "in_pruefung" ? "in Prüfung" : "live"}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ───────────── Shop ───────────── */
function ShopPanel() {
  const products = useStore((s) => s.myProducts);
  const add = useStore((s) => s.addMyProduct);
  const remove = useStore((s) => s.removeMyProduct);
  const [kind, setKind] = useState<ProductKind>("waesche");
  const [title, setTitle] = useState("");
  const [tokens, setTokens] = useState(300);
  const physical = kind === "waesche" || kind === "fetisch";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(Object.entries(PRODUCT_KIND_LABELS) as [ProductKind, string][]).map(([k, l]) => (
          <button key={k} onClick={() => setKind(k)} className={cn("rounded-2xl border p-2.5 text-sm font-semibold", kind === k ? "border-magenta bg-magenta/10 text-magenta" : "border-line")}>{l}</button>
        ))}
      </div>
      <input className="input" placeholder="Titel, z. B. „Spitzenslip, schwarz“" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
      <NumberField label="Preis (Tokens)" value={tokens} min={10} max={5000} onChange={setTokens} hint={`= ${tokensToEur(tokens)} · du erhältst ${Math.round((1 - COMMISSION.shop) * 100)} %`} />
      {physical && (
        <p className="rounded-2xl bg-violet/10 p-3 text-xs text-muted">
          Varianten „1/2/3 Tage getragen“ und Extras (Foto, Karte, Vakuum) werden automatisch angeboten. Versand anonym: Du schickst an den Harem24-Versandservice und siehst nie Name oder Adresse der Käufer:in.
        </p>
      )}
      <button
        className="btn btn-primary w-full"
        disabled={title.trim().length < 3}
        onClick={() => {
          add({ kind, title: title.trim(), tokens, wearOptions: physical, anonymousShipping: physical });
          setTitle("");
        }}
      >
        Artikel anlegen
      </button>
      <ul className="space-y-2">
        {products.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl bg-ink/5 p-3 text-sm">
            <span className="min-w-0"><b className="block truncate">{p.title}</b><span className="text-xs text-muted">{PRODUCT_KIND_LABELS[p.kind]} · in Prüfung</span></span>
            <span className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-gold"><Coins className="h-4 w-4" /> {p.tokens}</span>
              <button onClick={() => remove(p.id)} aria-label="Löschen" className="text-muted hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────── Einnahmen ───────────── */
function EarningsPanel() {
  const bookings = useStore((s) => s.bookings);
  const verified = useStore((s) => s.user?.verification === "approved");
  // Demo: Buchungserlöse aus dem (stellvertretend bedienten) Posteingang; übrige Bereiche starten bei 0.
  const bookingNet = bookingEarningsNet(bookings);
  const rows = [
    { k: "Buchungen (Anzahlungen)", v: bookingNet, c: COMMISSION.booking, color: "bg-gold" },
    { k: "Live-Shows", v: 0, c: COMMISSION.show, color: "bg-violet" },
    { k: "Abos", v: 0, c: COMMISSION.subscription, color: "bg-magenta" },
    { k: "Shop", v: 0, c: COMMISSION.shop, color: "bg-emerald-500" },
    { k: "Chat & Trinkgeld", v: 0, c: COMMISSION.chat, color: "bg-sky-500" },
  ];
  const total = rows.reduce((a, r) => a + r.v, 0);
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-gradient-to-br from-gold/25 via-magenta/10 to-violet/20 p-5">
        <div className="text-xs uppercase tracking-wider text-muted">Auszahlbar (netto)</div>
        <div className="font-serif text-5xl text-gold">{eur(total)}</div>
      </div>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.k}>
            <div className="flex justify-between text-sm"><span>{r.k}</span><b>{eur(r.v)}</b></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-ink/10"><div className={cn("h-full rounded-full", r.color)} style={{ width: `${(r.v / max) * 100}%` }} /></div>
            <div className="mt-0.5 text-[11px] text-muted">Plattform-Provision {Math.round(r.c * 100)} %</div>
          </li>
        ))}
      </ul>
      <ul className="space-y-1.5 rounded-2xl bg-base-2 p-4 text-sm">
        <li className={verified ? "text-emerald-300" : "text-muted"}>{verified ? "✓" : "○"} ID-Check abgeschlossen (Ausweis + Selfie-Video)</li>
        <li className={total >= 50 ? "text-emerald-300" : "text-muted"}>{total >= 50 ? "✓" : "○"} Mindestbetrag 50 € erreicht</li>
        <li className="text-muted">○ Auszahlungskonto auf deinen Namen (SEPA)</li>
      </ul>
      <button className="btn btn-gold w-full" disabled={!verified || total < 50}>Auszahlung anfordern</button>
      {!verified && <p className="text-center text-xs text-red-300">Auszahlungen sind erst nach abgeschlossenem ID-Check möglich.</p>}
    </div>
  );
}

function NumberField({ label, value, min, max, onChange, hint }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input type="number" className="input" value={value} min={min} max={max} onChange={(e) => onChange(Math.min(max, Math.max(min, Number(e.target.value) || min)))} />
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

/* ───────────── Boost ───────────── */
const BOOST_ICONS: Record<BoostKind, React.ComponentType<{ className?: string }>> = { story_highlight: Star, profile_boost: Rocket, city_top: MapPin };

function BoostPanel() {
  const user = useStore((s) => s.user);
  const balance = useStore((s) => s.balance);
  const buyBoost = useStore((s) => s.buyBoost);
  const boosts = useStore((s) => s.myBoosts);
  const [kind, setKind] = useState<BoostKind>("story_highlight");
  const [hours, setHours] = useState<number>(24);
  const [city, setCity] = useState(user?.city ?? "Berlin");
  const [audience, setAudience] = useState<BoostAudience>("alle");
  const [planned, setPlanned] = useState(false);
  const [startAt, setStartAt] = useState("");
  const [done, setDone] = useState(false);
  const tokens = BOOST_PACKAGES[kind].tokens[hours];
  const plannedInvalid = planned && (!startAt || new Date(startAt).getTime() <= Date.now());

  const buy = () => {
    if (plannedInvalid) return;
    const r = buyBoost({ kind, hours, city: kind === "story_highlight" ? undefined : city, audience, startsAt: planned ? new Date(startAt).toISOString() : undefined });
    if (r.ok) setDone(true);
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-2">
        {(Object.keys(BOOST_PACKAGES) as BoostKind[]).map((k) => {
          const Icon = BOOST_ICONS[k];
          return (
            <button key={k} onClick={() => { setKind(k); setDone(false); }} className={cn("flex items-center gap-4 rounded-3xl border p-4 text-left transition", kind === k ? "border-gold bg-gold/10" : "border-line hover:border-ink/20")}>
              <span className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-2xl", kind === k ? "bg-champagne text-black" : "bg-ink/5 text-gold")}><Icon className="h-6 w-6" /></span>
              <span className="min-w-0 flex-1">
                <b className="block">{BOOST_PACKAGES[k].title}</b>
                <span className="text-xs text-muted">{BOOST_PACKAGES[k].desc}</span>
              </span>
              <span className="shrink-0 text-sm text-gold">ab {BOOST_PACKAGES[k].tokens[24]} T</span>
            </button>
          );
        })}
      </div>

      <div>
        <span className="label">Laufzeit</span>
        <div className="grid grid-cols-3 gap-2">
          {BOOST_DURATIONS.map((d) => (
            <button key={d.hours} onClick={() => setHours(d.hours)} className={cn("rounded-2xl border p-3 text-center", hours === d.hours ? "border-magenta bg-magenta/10" : "border-line")}>
              <div className="font-semibold">{d.label}</div>
              <div className="text-xs text-gold">{BOOST_PACKAGES[kind].tokens[d.hours]} T</div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {kind !== "story_highlight" && (
          <label className="block">
            <span className="label">Stadt / Region</span>
            <select className="input" value={city} onChange={(e) => setCity(e.target.value)}>
              {CITIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
        )}
        <label className="block">
          <span className="label">Zielgruppe</span>
          <select className="input" value={audience} onChange={(e) => setAudience(e.target.value as BoostAudience)}>
            {(Object.keys(AUDIENCE_LABELS) as BoostAudience[]).map((a) => <option key={a} value={a}>{AUDIENCE_LABELS[a]}</option>)}
          </select>
        </label>
      </div>

      <div>
        <span className="label">Start</span>
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setPlanned(false)} className={cn("rounded-2xl border p-3 text-sm font-semibold", !planned ? "border-violet bg-violet/15" : "border-line")}>Sofort</button>
          <button onClick={() => setPlanned(true)} className={cn("flex items-center justify-center gap-1.5 rounded-2xl border p-3 text-sm font-semibold", planned ? "border-violet bg-violet/15" : "border-line")}><CalendarClock className="h-4 w-4" /> Geplant</button>
        </div>
        {planned && <input type="datetime-local" className="input mt-2" value={startAt} onChange={(e) => setStartAt(e.target.value)} aria-label="Startzeitpunkt" />}
        {planned && plannedInvalid && startAt && <p className="mt-1 text-xs text-red-300">Der Start muss in der Zukunft liegen.</p>}
      </div>

      <button className="btn btn-gold w-full !py-3" onClick={buy} disabled={plannedInvalid}>
        <Coins className="h-4 w-4" /> {BOOST_PACKAGES[kind].title} für {tokens} Tokens buchen
      </button>
      <p className="-mt-3 text-center text-[11px] text-muted">Guthaben: {balance} Tokens · gesponserte Profile werden dezent als „Gesponsert“ bzw. „Empfohlen“ gekennzeichnet</p>
      {done && <p className="flex items-center justify-center gap-1.5 text-sm text-emerald-300"><CheckCircle2 className="h-4 w-4" /> Gebucht!</p>}

      {boosts.length > 0 && (
        <div className="space-y-3 border-t border-line pt-5">
          <h3 className="flex items-center gap-2 font-serif text-xl"><BarChart3 className="h-5 w-5 text-gold" /> Deine Boosts</h3>
          {boosts.map((b) => {
            const active = isActiveBoost(b);
            const upcoming = new Date(b.startsAt).getTime() > Date.now();
            return (
              <div key={b.id} className="rounded-3xl bg-ink/5 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <b>{BOOST_PACKAGES[b.kind].title}{b.city ? ` · ${b.city}` : ""}</b>
                  <span className={cn("chip", active ? "text-emerald-300" : upcoming ? "text-violet-200" : "text-muted")}>
                    {active ? `läuft bis ${new Date(b.endsAt).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : upcoming ? `startet ${new Date(b.startsAt).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : "beendet"}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  {([["Aufrufe", b.stats.views], ["Klicks", b.stats.clicks], ["Neue Chats", b.stats.chats], ["Umsatz", `${b.stats.revenueTokens} T`]] as const).map(([k, v]) => (
                    <div key={k} className="rounded-2xl bg-base-2 p-2">
                      <div className="font-serif text-xl">{v}</div>
                      <div className="text-[10px] uppercase tracking-wider text-muted">{k}</div>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-muted">{AUDIENCE_LABELS[b.audience]} · {b.tokens} Tokens · Demo: Statistik zählt nur echte Besuche – lokal gibt es keine.</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ───────────── Mein Profil: Services ───────────── */
const SERVICE_LABELS: Record<ServiceKey, [string, string]> = {
  erotik: ["Erotik-Treffen", "Buchung mit Anzahlung"],
  begleitung: ["Begleitung", "Dinner, Events, Business"],
  travel: ["Travel-Escort", "Mehrtägige Reisen"],
  sugar: ["Sugar-Arrangement", "Monatsarrangement"],
  videochat: ["Videochat & Live", "Private & Exklusiv-Shows, 1:1-Videochat"],
  chat: ["Chat", "Kostenlos oder bezahlt"],
  shop: ["Shop", "Bilder, Videos, getragene Artikel"],
  abo: ["Abo", "Exklusive Inhalte im Monatsabo"],
};

function ServicesPanel() {
  const provider = useStore((s) => s.provider);
  const setProvider = useStore((s) => s.setProvider);
  const toggle = (k: ServiceKey) => setProvider({ services: { ...provider.services, [k]: !provider.services[k] } });
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted">Alles, was du anbietest, erscheint direkt in deinem Profil – als eigener Tab und als Button. Kund:innen buchen, chatten, schauen und kaufen, ohne dein Profil zu verlassen.</p>
      <ul className="divide-y divide-line rounded-3xl border border-line">
        {(Object.keys(SERVICE_LABELS) as ServiceKey[]).map((k) => (
          <li key={k}>
            <label className="flex cursor-pointer items-center justify-between gap-3 p-4">
              <span><b className="block text-sm">{SERVICE_LABELS[k][0]}</b><span className="text-xs text-muted">{SERVICE_LABELS[k][1]}</span></span>
              <input type="checkbox" role="switch" className="h-5 w-5 accent-magenta" checked={provider.services[k]} onChange={() => toggle(k)} />
            </label>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="Stundenpreis (€)" value={provider.hourly} min={50} max={5000} onChange={(v) => setProvider({ hourly: v })} />
        <NumberField label="Abo (€ / Monat)" value={Math.round(provider.subscriptionEur)} min={3} max={100} onChange={(v) => setProvider({ subscriptionEur: v })} />
      </div>
      <div>
        <span className="label">Merkmale (für die Suche)</span>
        <div className="flex flex-wrap gap-1.5">
          {TRAIT_OPTIONS.map((t) => {
            const on = (provider.traits ?? []).includes(t);
            return (
              <button key={t} onClick={() => setProvider({ traits: on ? provider.traits.filter((x) => x !== t) : [...(provider.traits ?? []), t] })} aria-pressed={on} className={cn("chip !py-1.5", on && "!border-magenta !bg-magenta/10 text-magenta")}>{t}</button>
            );
          })}
        </div>
      </div>
      <p className="text-[11px] text-muted">Videochat-Minutenpreise stellst du unter „Live gehen“ ein, Chat-Preise unter „Chats“.</p>
    </div>
  );
}

/* ───────────── Trinkgeld-Menü & -Ziel ───────────── */
function TipMenuPanel() {
  const menu = useStore((s) => s.myTipMenu);
  const setMenu = useStore((s) => s.setTipMenu);
  const goal = useStore((s) => s.myTipGoal);
  const setGoal = useStore((s) => s.setTipGoal);
  const tipFirst = useStore((s) => s.myTipFirst);
  const setTipFirst = useStore((s) => s.setTipFirst);
  const [label, setLabel] = useState("");
  const [tokens, setTokens] = useState(25);
  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h3 className="font-serif text-lg">Menü</h3>
        {menu.map((m) => (
          <div key={m.id} className="flex items-center gap-2 rounded-2xl bg-base-2 p-2 pl-4 text-sm">
            <span className="flex-1">{m.label}</span>
            <input type="number" className="input !w-24 !py-1.5" value={m.tokens} min={1} max={5000} aria-label={`Preis ${m.label}`} onChange={(e) => setMenu(menu.map((x) => (x.id === m.id ? { ...x, tokens: Math.max(1, Number(e.target.value) || 1) } : x)))} />
            <span className="text-xs text-muted">T</span>
            <button onClick={() => setMenu(menu.filter((x) => x.id !== m.id))} aria-label="Entfernen" className="p-2 text-muted hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <div className="flex gap-2">
          <input className="input" placeholder="z. B. Wunschfoto" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={60} />
          <input type="number" className="input !w-24" value={tokens} min={1} onChange={(e) => setTokens(Math.max(1, Number(e.target.value) || 1))} aria-label="Tokens" />
          <button className="btn btn-primary" disabled={label.trim().length < 2} onClick={() => { setMenu([...menu, { id: Math.random().toString(36).slice(2), label: label.trim(), tokens }]); setLabel(""); }}>+</button>
        </div>
      </section>
      <section className="space-y-2">
        <h3 className="font-serif text-lg">Trinkgeld-Ziel im Stream</h3>
        <input className="input" value={goal.title} onChange={(e) => setGoal({ ...goal, title: e.target.value })} maxLength={60} aria-label="Ziel" />
        <NumberField label="Zielbetrag (Tokens)" value={goal.target} min={50} max={100000} onChange={(v) => setGoal({ ...goal, target: v })} />
        <p className="text-[11px] text-muted">Zuschauer:innen sehen einen Fortschrittsbalken – beim Erreichen gibt es eine Herz-Animation.</p>
      </section>
      <section className="space-y-2">
        <h3 className="font-serif text-lg">Trinkgeld vor erster Nachricht</h3>
        <label className="flex items-center justify-between rounded-2xl bg-base-2 p-3 text-sm">
          Neue Kund:innen müssen zuerst ein Trinkgeld senden
          <input type="checkbox" role="switch" className="h-5 w-5 accent-magenta" checked={tipFirst > 0} onChange={(e) => setTipFirst(e.target.checked ? 20 : 0)} />
        </label>
        {tipFirst > 0 && <NumberField label="Mindestbetrag (Tokens)" value={tipFirst} min={5} max={1000} onChange={setTipFirst} />}
      </section>
    </div>
  );
}

/* ───────────── Mediathek (Vault) ───────────── */
function VaultPanel() {
  const items = useStore((s) => s.myContent);
  const stories = useStore((s) => s.vaultStories);
  const toStory = useStore((s) => s.vaultToStory);
  const addProduct = useStore((s) => s.addMyProduct);
  const open = useUI((s) => s.open);
  const [tab, setTab] = useState<"upload" | "aufnahme" | "story">("upload");
  const list = items.filter((c) => (tab === "story" ? stories.includes(c.id) : (c.source ?? "upload") === tab));
  const [done, setDone] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex rounded-full bg-base-2 p-1 text-sm font-semibold">
        {([["upload", "Uploads"], ["aufnahme", "Stream-Aufnahmen"], ["story", "Storys"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("flex-1 rounded-full py-1.5", tab === k ? "bg-white shadow-sm" : "text-muted")}>{l}</button>
        ))}
      </div>
      {list.length === 0 ? (
        <div className="rounded-2xl bg-base-2 p-8 text-center text-sm text-muted">
          {tab === "upload" ? "Noch keine Uploads." : tab === "aufnahme" ? "Aufnahmen erscheinen hier automatisch, wenn du einen Stream beendest." : "Noch keine Storys – teile ein Upload als Story."}
          {tab === "upload" && <div><button className="btn btn-primary mt-3" onClick={() => open({ t: "dash", panel: "upload" })}>Inhalte hochladen</button></div>}
        </div>
      ) : (
        <ul className="space-y-2">
          {list.map((c) => (
            <li key={c.id} className="rounded-2xl border border-line p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <b className="truncate">{c.kind === "video" ? "🎬" : "🖼"} {c.title}</b>
                <span className="shrink-0 text-xs text-muted">{new Date(c.at).toLocaleDateString("de-DE")}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button className="chip !py-1 hover:!border-magenta" disabled={stories.includes(c.id)} onClick={() => { toStory(c.id); setDone(c.id + "s"); }}>{stories.includes(c.id) ? "✓ Story" : "Als Story teilen"}</button>
                <button className="chip !py-1 hover:!border-magenta" onClick={() => { addProduct({ kind: c.kind === "video" ? "video" : "bilder", title: c.title, tokens: 100, wearOptions: false, anonymousShipping: false }); setDone(c.id + "p"); }}>Im Shop anbieten</button>
                <button className="chip !py-1 hover:!border-magenta" onClick={() => open({ t: "dash", panel: "fans" })}>Als PPV-Nachricht</button>
              </div>
              {done?.startsWith(c.id) && <p className="mt-1.5 text-xs text-emerald-300">✓ {done.endsWith("s") ? "Als Story geteilt (nach Moderation sichtbar)" : "Shop-Artikel angelegt"}</p>}
            </li>
          ))}
        </ul>
      )}
      <p className="text-[11px] text-muted">Alle Medien liegen verschlüsselt in deiner Mediathek und lassen sich ohne erneuten Upload wiederverwenden.</p>
    </div>
  );
}

/* ───────────── Fan-Listen & Massennachrichten ───────────── */
function FansPanel() {
  const items = useStore((s) => s.myContent);
  const [list, setList] = useState<"top" | "stamm" | "neu">("top");
  const [text, setText] = useState("");
  const [ppv, setPpv] = useState("");
  const [price, setPrice] = useState(30);
  // Produktion: aus Umsätzen, Buchungen und Abos berechnet. Demo: dein Profil hat noch keine Fans.
  const recipients = 0;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {([["top", "Top-Fans", "höchste Ausgaben 30 Tage"], ["stamm", "Stammkunden", "≥ 3 Buchungen oder Abo > 3 Mon."], ["neu", "Neu", "erste Interaktion < 14 Tage"]] as const).map(([k, l, d]) => (
          <button key={k} onClick={() => setList(k)} className={cn("rounded-2xl border p-3 text-left", list === k ? "border-magenta bg-magenta/5" : "border-line")}>
            <b className="block text-sm">{l}</b>
            <span className="text-[11px] text-muted">{d}</span>
            <span className="mt-1 block font-serif text-2xl">0</span>
          </button>
        ))}
      </div>
      <div className="space-y-2 rounded-2xl bg-base-2 p-4">
        <h3 className="font-serif text-lg">Massennachricht</h3>
        <textarea className="input min-h-24 bg-white" placeholder="Hallo ihr Lieben, heute Abend bin ich live …" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <select className="input bg-white" value={ppv} onChange={(e) => setPpv(e.target.value)} aria-label="Medium aus der Mediathek">
            <option value="">Ohne Medium</option>
            {items.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          {ppv && <input type="number" className="input !w-28 bg-white" value={price} min={5} onChange={(e) => setPrice(Math.max(5, Number(e.target.value) || 5))} aria-label="PPV-Preis" />}
        </div>
        <button className="btn btn-primary w-full" disabled={!text.trim() || recipients === 0}>An {recipients} Empfänger:innen senden</button>
        <p className="text-[11px] text-muted">Listen entstehen aus echten Käufen, Abos und Buchungen. Blockierte Kund:innen und Personen mit deaktivierten Werbenachrichten werden automatisch ausgeschlossen.</p>
      </div>
    </div>
  );
}

/* ───────────── Blacklist ───────────── */
function BlacklistPanel() {
  const entries = useStore((s) => s.blacklist);
  const add = useStore((s) => s.addBlacklist);
  const [client, setClient] = useState("");
  const [reason, setReason] = useState(BLACKLIST_REASONS[0]);
  const [details, setDetails] = useState("");
  const [truth, setTruth] = useState(false);
  const [q, setQ] = useState("");
  const visible = entries.filter((e) => !q || e.client.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-5">
      <p className="rounded-2xl bg-magenta/5 p-3 text-xs text-ink/80">
        Nur für verifizierte Anbieter:innen sichtbar. Einträge werden moderiert, enthalten ausschließlich den Plattform-Nutzernamen und werden nach 12 Monaten gelöscht. Deine Meldung bleibt anonym: Andere Anbieter:innen und die betroffene Person sehen nicht, wer gemeldet hat. Betroffene sehen den Inhalt und können widersprechen (DSGVO) – der Eintrag ist dann bis zur erneuten Prüfung ausgeblendet.
      </p>
      <input className="input" placeholder="Kund:in suchen (Nutzername)" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="space-y-2">
        {visible.map((e) => (
          <li key={e.id} className="rounded-2xl border border-line p-3 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b>@{e.client}</b>
              <span className="flex gap-1">
                <span className="chip !bg-red-500/10 text-red-300">{e.reason}</span>
                {e.example && <span className="chip text-muted">Beispiel</span>}
                {e.status === "in_pruefung" && <span className="chip text-gold">in Prüfung</span>}
                {e.status === "abgelehnt" && <span className="chip text-muted">abgelehnt</span>}
                {e.status === "widersprochen" && <span className="chip text-muted">widersprochen – ausgeblendet</span>}
              </span>
            </div>
            <p className="mt-1 text-ink/80">{e.details}</p>
            <p className="mt-1 text-[11px] text-muted">{new Date(e.at).toLocaleDateString("de-DE")}</p>
          </li>
        ))}
      </ul>
      <div className="space-y-2 rounded-2xl bg-base-2 p-4">
        <h3 className="font-serif text-lg">Warnhinweis melden</h3>
        <input className="input bg-white" placeholder="Nutzername auf Harem24" value={client} onChange={(e) => setClient(e.target.value.replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 20))} />
        <select className="input bg-white" value={reason} onChange={(e) => setReason(e.target.value)}>
          {BLACKLIST_REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
        <textarea className="input min-h-20 bg-white" placeholder="Was ist passiert? Sachlich, ohne Beleidigungen oder private Daten." value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} />
        <label className="flex items-start gap-2 text-xs"><input type="checkbox" className="mt-0.5 accent-magenta" checked={truth} onChange={(e) => setTruth(e.target.checked)} /> Meine Angaben sind wahr und beziehen sich auf eine Begegnung über Harem24.</label>
        <button className="btn btn-primary w-full" disabled={client.length < 3 || details.trim().length < 20 || !truth} onClick={() => { add({ client, reason, details: details.trim() }); setClient(""); setDetails(""); setTruth(false); }}>
          Zur Prüfung einreichen
        </button>
      </div>
    </div>
  );
}

/* ───────────── Sicherheit: Check-in vor Terminen ───────────── */
function SafetyPanel() {
  const contact = useStore((s) => s.trustedContact);
  const setContact = useStore((s) => s.setTrustedContact);
  const checkins = useStore((s) => s.checkins);
  const start = useStore((s) => s.startCheckin);
  const confirm = useStore((s) => s.confirmSafe);
  const sweep = useStore((s) => s.sweepCheckins);
  const [place, setPlace] = useState("");
  const [until, setUntil] = useState("");
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => {
      sweep();
      tick((n) => n + 1);
    }, 15000);
    return () => clearInterval(t);
  }, [sweep]);
  const untilValid = until && new Date(until).getTime() > Date.now();
  return (
    <div className="space-y-5">
      <section className="space-y-2">
        <h3 className="font-serif text-lg">Vertrauensperson</h3>
        <div className="grid grid-cols-2 gap-2">
          <input className="input" placeholder="Name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
          <input className="input" placeholder="Telefon" type="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
        </div>
      </section>
      <section className="space-y-2 rounded-2xl bg-base-2 p-4">
        <h3 className="font-serif text-lg">Check-in vor dem Termin</h3>
        <input className="input bg-white" placeholder="Ort, z. B. Hotel Adlon, Zimmer 412" value={place} onChange={(e) => setPlace(e.target.value)} maxLength={120} />
        <label className="block"><span className="label">Ich melde mich spätestens bis</span><input type="datetime-local" className="input bg-white" value={until} onChange={(e) => setUntil(e.target.value)} /></label>
        <button className="btn btn-primary w-full" disabled={!place.trim() || !untilValid || !contact.phone} onClick={() => { start(place.trim(), new Date(until).toISOString()); setPlace(""); setUntil(""); }}>
          <ShieldCheck className="h-4 w-4" /> Check-in starten
        </button>
        {!contact.phone && <p className="text-xs text-muted">Bitte zuerst eine Vertrauensperson mit Telefonnummer hinterlegen.</p>}
        <p className="text-[11px] text-muted">Ohne Rückmeldung 15 Min. nach der angegebenen Zeit geht automatisch ein Alarm mit Ort und Termin an deine Vertrauensperson und unser Safety-Team.</p>
      </section>
      <ul className="space-y-2">
        {checkins.map((c) => (
          <li key={c.id} className={cn("flex items-center gap-3 rounded-2xl border p-3 text-sm", c.status === "alarm" ? "border-red-400 bg-red-500/5" : c.status === "sicher" ? "border-line" : "border-magenta/40")}>
            <span className="min-w-0 flex-1">
              <b className="block truncate">{c.place}</b>
              <span className="text-xs text-muted">bis {new Date(c.until).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {c.status === "aktiv" ? "aktiv" : c.status === "sicher" ? "✓ sicher zurück" : "⚠️ Alarm ausgelöst"}</span>
            </span>
            {c.status === "aktiv" && <button className="btn btn-primary !py-1.5" onClick={() => confirm(c.id)}>Ich bin sicher</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────── Empfehlungsprogramm ───────────── */
function ReferralPanel() {
  const user = useStore((s) => s.user);
  const [copied, setCopied] = useState(false);
  const code = `H24-${(user?.username ?? "").toUpperCase()}`;
  const link = typeof window !== "undefined" ? `${window.location.origin}/registrieren?rolle=anbieter&ref=${code}` : "";
  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-br from-champagne/25 to-magenta/10 p-5">
        <div className="text-xs uppercase tracking-wider text-muted">Dein Code</div>
        <div className="font-serif text-3xl">{code}</div>
        <div className="mt-3 flex gap-2">
          <input className="input bg-white text-xs" readOnly value={link} aria-label="Empfehlungslink" />
          <button className="btn btn-primary" onClick={() => { navigator.clipboard?.writeText(link).then(() => setCopied(true)).catch(() => {}); }}>{copied ? "Kopiert ✓" : "Kopieren"}</button>
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        <li>✦ <b>5 % Provision</b> auf die Plattform-Einnahmen aus jeder geworbenen Anbieter:in – 12 Monate lang</li>
        <li>✦ Wird aus der Plattform-Provision gezahlt, nie vom Verdienst der Geworbenen</li>
        <li>✦ Gilt erst, wenn die Geworbene ihren ID-Check bestanden hat</li>
      </ul>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[["Geworben", "0"], ["Verifiziert", "0"], ["Provision", "0 €"]].map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-base-2 p-3"><div className="font-serif text-2xl">{v}</div><div className="text-[11px] uppercase tracking-wider text-muted">{k}</div></div>
        ))}
      </div>
    </div>
  );
}

/* ───────────── City-Tours ───────────── */
function ToursPanel() {
  const tours = useStore((s) => s.myTours);
  const add = useStore((s) => s.addTour);
  const remove = useStore((s) => s.removeTour);
  const [city, setCity] = useState("München");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const valid = from && to && from <= to && new Date(to).getTime() >= Date.now() - 864e5;
  return (
    <div className="space-y-4">
      <div className="space-y-2 rounded-2xl bg-base-2 p-4">
        <label className="block"><span className="label">Stadt</span>
          <select className="input bg-white" value={city} onChange={(e) => setCity(e.target.value)}>
            {COUNTRIES.map((c) => (
              <optgroup key={c.code} label={c.name}>{c.cities.map((x) => <option key={x}>{x}</option>)}</optgroup>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block"><span className="label">Von</span><input type="date" className="input bg-white" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="block"><span className="label">Bis</span><input type="date" className="input bg-white" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        {valid && <p className="text-sm">Vorschau: <span className="chip !bg-violet/10 text-violet">Auf Tour</span> <b>{tourLabel({ id: "x", city, from: new Date(from).toISOString(), to: new Date(to).toISOString() })}</b></p>}
        <button className="btn btn-primary w-full" disabled={!valid} onClick={() => { add({ city, from: new Date(from).toISOString(), to: new Date(to).toISOString() }); setFrom(""); setTo(""); }}>Tour eintragen</button>
      </div>
      <ul className="space-y-2">
        {tours.map((t) => (
          <li key={t.id} className="flex items-center justify-between rounded-2xl border border-line p-3 text-sm">
            <span>✈ {tourLabel({ ...t })}</span>
            <button onClick={() => remove(t.id)} aria-label="Entfernen" className="text-muted hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      <p className="text-[11px] text-muted">Während der Tour erscheinst du zusätzlich in der Zielstadt (Land & Stadt) mit dem Tag „Auf Tour“.</p>
    </div>
  );
}
