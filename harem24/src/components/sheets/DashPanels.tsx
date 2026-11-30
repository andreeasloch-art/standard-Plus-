"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BarChart3, CalendarClock, CheckCircle2, Coins, ImagePlus, MapPin, Radio, Rocket, ShieldCheck, Star, Trash2, Upload, Users } from "lucide-react";
import { CITIES, COMMISSION } from "@/lib/config";
import { AUDIENCE_LABELS, BOOST_DURATIONS, BOOST_PACKAGES, isActiveBoost, type BoostAudience, type BoostKind } from "@/lib/boost";
import type { ServiceKey } from "@/lib/store";
import { PRODUCT_KIND_LABELS, type ProductKind } from "@/lib/shop";
import { useStore } from "@/lib/store";
import type { DashPanel } from "@/lib/ui";
import { cn, eur, tokensToEur } from "@/lib/utils";
import type { ChatPricing } from "@/lib/types";
import { Sheet } from "../sheet/Sheet";
import { ProviderBookings } from "../ProviderBookings";

const TITLES: Record<DashPanel, string> = {
  live: "Live gehen",
  termine: "Termine",
  chats: "Chats",
  upload: "Inhalte hochladen",
  shop: "Mein Shop",
  einnahmen: "Einnahmen",
  boost: "Boost",
  profil: "Mein Profil",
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
      <button onClick={() => setProvider({ live: !provider.live })} className={cn("btn w-full !py-3.5 text-base", provider.live ? "bg-red-600 text-white" : "btn-violet")}>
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
  const bookingNet = bookings.filter((b) => b.depositState === "paid_out" || b.depositState === "forfeited").reduce((a, b) => a + b.depositEur * (1 - COMMISSION.booking), 0);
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
      <button className="btn btn-gold w-full" disabled={!verified || total < 50}>Auszahlung anfordern</button>
      <p className="text-center text-[11px] text-muted">Ab 50 € · nur nach Verifizierung · Auszahlung per SEPA an ein auf dich lautendes Konto</p>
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
      <p className="text-[11px] text-muted">Videochat-Minutenpreise stellst du unter „Live gehen“ ein, Chat-Preise unter „Chats“.</p>
    </div>
  );
}
