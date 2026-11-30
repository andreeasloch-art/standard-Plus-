"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarDays, Coins, Lock, MessageCircle, Search, Sparkles } from "lucide-react";
import { DEMO_PROFILES, getProfile } from "@/lib/demo-data";
import { OFFER_LABELS, TOKEN_PACKAGES } from "@/lib/config";
import { BILLING_DESCRIPTOR, PAYMENT_PROVIDERS, createCheckout, type PaymentProviderId } from "@/lib/payments";
import { DEMO_PRODUCTS, subscriptionTokens } from "@/lib/shop";
import { hasTrial, loyaltyOf, SUB_PLANS } from "@/lib/extras";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";
import { cn, eur, tokensToEur } from "@/lib/utils";
import { Sheet } from "../sheet/Sheet";
import { ProfileVisual } from "../ProfileVisual";
import { SwipeDeck } from "../SwipeDeck";
import { ReportDialog } from "../ReportDialog";

/* ───────────── Suche ───────────── */
export function SearchSheet({ depth }: { depth: number }) {
  const [q, setQ] = useState("");
  const open = useUI((s) => s.open);
  const blocked = useStore((s) => s.blocked);
  const term = q.trim().toLowerCase();
  const results = useMemo(() => {
    if (!term) return { profiles: [], products: [] };
    const profiles = DEMO_PROFILES.filter(
      (p) =>
        !blocked.includes(p.id) &&
        [p.displayName, p.city, p.region, ...p.languages, ...p.offers.map((o) => OFFER_LABELS[o])].some((x) => x.toLowerCase().includes(term)),
    ).slice(0, 12);
    const products = DEMO_PRODUCTS.filter((p) => p.title.toLowerCase().includes(term)).slice(0, 6);
    return { profiles, products };
  }, [term, blocked]);

  const header = (
    <div className="px-4 pb-3 pt-4 pr-14">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
        <input autoFocus className="input !rounded-full !py-3 !pl-12 text-base" placeholder="Name, Stadt, Sprache, Angebot …" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Suche" />
      </div>
    </div>
  );

  return (
    <Sheet header={header} size="md" depth={depth} label="Suche">
      {!term && <p className="py-10 text-center text-sm text-muted">z. B. „Berlin“, „Begleitung“, „Französisch“</p>}
      {term && !results.profiles.length && !results.products.length && <p className="py-10 text-center text-muted">Keine Treffer</p>}
      <ul className="space-y-1">
        {results.profiles.map((p) => (
          <li key={p.id}>
            <button onClick={() => open({ t: "profile", id: p.id })} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-ink/5">
              <ProfileVisual profile={p} className="h-12 w-12 shrink-0 rounded-full" />
              <span className="min-w-0 flex-1">
                <b>{p.displayName}</b>
                <span className="block truncate text-xs text-muted">{p.city} · {p.offers.map((o) => OFFER_LABELS[o]).join(", ")}</span>
              </span>
              {p.status === "live" && <span className="chip !border-0 !bg-magenta text-white">Live</span>}
            </button>
          </li>
        ))}
        {results.products.map((p) => (
          <li key={p.id}>
            <button onClick={() => open({ t: "profile", id: p.profileId, tab: "shop", productId: p.id })} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-ink/5">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold/15 text-gold"><Coins className="h-5 w-5" /></span>
              <span><b>{p.title}</b><span className="block text-xs text-muted">{getProfile(p.profileId)?.displayName} · {p.tokens} Tokens</span></span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

/* ───────────── Wallet / Aufladen ───────────── */
export function WalletSheet({ depth }: { depth: number }) {
  const user = useStore((s) => s.user);
  const balance = useStore((s) => s.balance);
  const tx = useStore((s) => s.transactions);
  const topUp = useStore((s) => s.topUp);
  const [pkg, setPkg] = useState(1);
  const [provider, setProvider] = useState<PaymentProviderId>("ccbill");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sel = TOKEN_PACKAGES[pkg];
  const spent = tx.filter((t) => t.tokens < 0).reduce((a, t) => a - t.tokens, 0);
  const level = loyaltyOf(spent);
  const bonus = Math.floor(sel.tokens * level.bonus);

  const buy = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await createCheckout({ provider, tokens: sel.tokens, eur: sel.eur });
      if (res.url) window.location.href = res.url;
      else if (res.demoCredited) {
        topUp(sel.tokens, `${sel.tokens} Tokens (Demo-Zahlung via ${provider.toUpperCase()})`);
        if (bonus > 0) topUp(bonus, `Treue-Bonus ${level.label} (+${Math.round(level.bonus * 100)} %)`);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (!user)
    return (
      <Sheet depth={depth} size="sm" title="Wallet">
        <p className="text-muted">Melde dich an, um Tokens zu kaufen.</p>
        <div className="mt-4 flex gap-2"><Link href="/anmelden" className="btn btn-ghost flex-1">Anmelden</Link><Link href="/registrieren" className="btn btn-primary flex-1">Registrieren</Link></div>
      </Sheet>
    );

  return (
    <Sheet
      depth={depth}
      size="sm"
      variant="panel"
      title="Wallet"
      footer={
        <button className="btn btn-gold w-full" onClick={buy} disabled={busy}>
          <Lock className="h-4 w-4" /> {busy ? "Weiterleitung …" : `${sel.tokens} Tokens für ${eur(sel.eur)}`}
        </button>
      }
    >
      <div className="rounded-3xl bg-gradient-to-br from-gold/25 via-magenta/10 to-violet/20 p-5">
        <div className="text-xs uppercase tracking-wider text-muted">Guthaben</div>
        <div className="mt-1 flex items-baseline gap-2"><span className="font-serif text-5xl text-gold">{balance}</span><span className="text-muted">≈ {tokensToEur(balance)}</span></div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        {TOKEN_PACKAGES.map((p, i) => (
          <button key={p.tokens} onClick={() => setPkg(i)} className={cn("relative rounded-2xl border p-4 text-left transition", pkg === i ? "border-gold bg-gold/10" : "border-line hover:border-ink/20")}>
            <div className="flex items-center gap-1.5 text-lg font-bold"><Coins className="h-4 w-4 text-gold" /> {p.tokens}</div>
            <div className="text-sm text-muted">{eur(p.eur)}</div>
            {p.bonus && <span className="absolute right-2 top-2 rounded-full bg-magenta px-1.5 text-[10px] font-bold text-white">{p.bonus}</span>}
          </button>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        {PAYMENT_PROVIDERS.map((p) => (
          <button key={p.id} onClick={() => setProvider(p.id)} className={cn("btn flex-1 !px-2 !py-2", provider === p.id ? "btn-violet" : "btn-ghost")}>{p.name}</button>
        ))}
      </div>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
      {bonus > 0 && <p className="mt-3 rounded-xl bg-champagne/15 px-3 py-2 text-center text-xs text-gold">Treue-Level {level.label}: +{bonus} Bonus-Tokens</p>}
      <p className="mt-3 text-center text-[11px] text-muted">Diskret: „{BILLING_DESCRIPTOR}“ auf dem Kontoauszug</p>
      {tx.length > 0 && (
        <div className="mt-5">
          <div className="mb-2 flex justify-between text-xs uppercase tracking-wider text-muted"><span>Zuletzt</span><Link href="/wallet" className="normal-case text-magenta">Alle →</Link></div>
          <ul className="space-y-1.5 text-sm">
            {tx.slice(0, 5).map((t) => (
              <li key={t.id} className="flex justify-between gap-3"><span className="truncate text-ink/80">{t.label}</span><span className={t.tokens > 0 ? "text-emerald-400" : "text-muted"}>{t.tokens > 0 ? "+" : ""}{t.tokens}</span></li>
            ))}
          </ul>
        </div>
      )}
    </Sheet>
  );
}

/* ───────────── Match ───────────── */
export function MatchSheet({ id, depth }: { id: string; depth: number }) {
  const profile = getProfile(id);
  const user = useStore((s) => s.user);
  const replace = useUI((s) => s.replace);
  if (!profile) return null;
  return (
    <Sheet depth={depth} size="sm" header={<div className="h-6" />} label="Ihr passt zusammen">
      <div className="pb-2 text-center">
        <p className="font-serif text-4xl italic text-magenta drop-shadow-[0_0_24px_#c05ac066]">Ihr passt zusammen</p>
        <div className="mt-6 flex items-center justify-center">
          <div className="grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-violet to-magenta font-serif text-4xl text-white ring-4 ring-base-2">{user?.username[0]?.toUpperCase()}</div>
          <ProfileVisual profile={profile} className="-ml-5 h-24 w-24 rounded-full ring-4 ring-magenta" />
        </div>
        <div className="mt-7 grid grid-cols-2 gap-2">
          <button className="btn btn-primary" onClick={() => replace({ t: "profile", id, tab: "chat" })}><MessageCircle className="h-4 w-4" /> Chat</button>
          <button className="btn btn-gold" onClick={() => replace({ t: "profile", id, tab: "escort" })}><CalendarDays className="h-4 w-4" /> Treffen anfragen</button>
        </div>
      </div>
    </Sheet>
  );
}

/* ───────────── Abo ───────────── */
export function SubscribeSheet({ id, depth }: { id: string; depth: number }) {
  const profile = getProfile(id);
  const user = useStore((s) => s.user);
  const subscribePlan = useStore((s) => s.subscribePlan);
  const usedTrial = useStore((s) => s.subscriptions.some((x) => x.profileId === id));
  const close = useUI((s) => s.close);
  const [plan, setPlan] = useState<number>(profile && hasTrial(profile) && !usedTrial ? 0 : 1);
  if (!profile) return null;
  const monthly = subscriptionTokens(profile.subscriptionEur);
  const trial = hasTrial(profile) && !usedTrial;
  const options = [
    ...(trial ? [{ months: 0, label: "7 Tage gratis testen", price: "0 €", tokens: 0, note: "Probe-Abo · endet automatisch" }] : []),
    ...SUB_PLANS.map((p) => ({
      months: p.months,
      label: p.months === 1 ? "1 Monat" : `${p.months} Monate (Bundle)`,
      price: eur(profile.subscriptionEur * p.months * (1 - p.discount)),
      tokens: Math.round(monthly * p.months * (1 - p.discount)),
      note: p.discount ? `−${p.discount * 100} % gegenüber Monatsabo` : `${monthly} Tokens`,
    })),
  ];
  const sel = options.find((o) => o.months === plan) ?? options[0];
  return (
    <Sheet depth={depth} size="sm" title={`${profile.displayName} abonnieren`}>
      <div className="flex items-center gap-4">
        <ProfileVisual profile={profile} className="h-16 w-16 rounded-2xl" />
        <ul className="space-y-1 text-sm">
          <li>✦ {profile.lockedCount} exklusive Bilder & Videos + Abo-Beiträge</li>
          <li>✦ Neue Beiträge zuerst</li>
          <li>✦ Keine automatische Verlängerung in der Demo</li>
        </ul>
      </div>
      <div className="mt-5 space-y-2">
        {options.map((o) => (
          <button key={o.months} onClick={() => setPlan(o.months)} className={cn("flex w-full items-center justify-between rounded-2xl border p-3.5 text-left transition", plan === o.months ? "border-magenta bg-magenta/5" : "border-line hover:border-magenta/50")}>
            <span><b className="block">{o.label}</b><span className="text-xs text-muted">{o.note}</span></span>
            <b className={o.months === 0 ? "text-magenta" : "text-gold"}>{o.price}</b>
          </button>
        ))}
      </div>
      {user ? (
        <button className="btn btn-primary mt-5 w-full" onClick={() => { if (subscribePlan(id, Math.max(1, sel.months), sel.months === 0).ok) close(); }}>
          <Sparkles className="h-4 w-4" /> {sel.months === 0 ? "Probe-Abo starten" : `Für ${sel.tokens} Tokens abonnieren`}
        </button>
      ) : (
        <Link href="/registrieren" className="btn btn-primary mt-5 w-full">Registrieren</Link>
      )}
    </Sheet>
  );
}

/* ───────────── Swipe (Vollbild) ───────────── */
export function SwipeSheet({ depth }: { depth: number }) {
  return (
    <Sheet depth={depth} variant="full" header={<div className="px-5 pb-1 pt-4 font-serif text-2xl">Entdecken</div>} bodyClassName="p-0" label="Entdecken">
      <SwipeDeck inSheet />
    </Sheet>
  );
}

/* ───────────── Melden (aus dem Stack) ───────────── */
export function ReportSheet({ id }: { id: string }) {
  const close = useUI((s) => s.close);
  const p = getProfile(id);
  if (!p) return null;
  return <ReportDialog profileId={id} name={p.displayName} onClose={close} />;
}
