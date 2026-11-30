"use client";

import { useState } from "react";
import { Coins, Lock, X } from "lucide-react";
import { TOKEN_PACKAGES } from "@/lib/config";
import { BILLING_DESCRIPTOR, PAYMENT_PROVIDERS, createCheckout, type PaymentProviderId } from "@/lib/payments";
import { useStore } from "@/lib/store";
import { cn, eur } from "@/lib/utils";

export function TopUpModal() {
  const open = useStore((s) => s.topUpOpen);
  const setOpen = useStore((s) => s.setTopUpOpen);
  const topUp = useStore((s) => s.topUp);
  const balance = useStore((s) => s.balance);
  const [pkg, setPkg] = useState(1);
  const [provider, setProvider] = useState<PaymentProviderId>("ccbill");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;
  const sel = TOKEN_PACKAGES[pkg];

  const buy = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await createCheckout({ provider, tokens: sel.tokens, eur: sel.eur });
      if (res.url) {
        window.location.href = res.url;
        return;
      }
      if (res.demoCredited) {
        topUp(sel.tokens, `${sel.tokens} Tokens (Demo-Zahlung via ${provider.toUpperCase()})`);
        setOpen(false);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 sm:items-center" onClick={() => setOpen(false)}>
      <div
        className="glass w-full max-w-md rounded-t-3xl p-6 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal
        aria-label="Tokens kaufen"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl">Tokens aufladen</h2>
          <button onClick={() => setOpen(false)} aria-label="Schließen" className="btn-ghost grid h-9 w-9 place-items-center rounded-full">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1 text-sm text-muted">
          Aktueller Stand: <span className="font-semibold text-gold">{balance} Tokens</span>
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {TOKEN_PACKAGES.map((p, i) => (
            <button
              key={p.tokens}
              onClick={() => setPkg(i)}
              className={cn(
                "relative rounded-2xl border p-4 text-left transition",
                pkg === i ? "border-gold bg-gold/10" : "border-line hover:border-ink/20",
              )}
            >
              <div className="flex items-center gap-1.5 text-lg font-bold">
                <Coins className="h-4 w-4 text-gold" /> {p.tokens}
              </div>
              <div className="text-sm text-muted">{eur(p.eur)}</div>
              {p.bonus && (
                <span className="absolute right-2 top-2 rounded-full bg-magenta px-1.5 text-[10px] font-bold text-white">{p.bonus}</span>
              )}
            </button>
          ))}
        </div>

        <label className="label mt-5">Zahlungsanbieter</label>
        <div className="flex gap-2">
          {PAYMENT_PROVIDERS.map((p) => (
            <button
              key={p.id}
              onClick={() => setProvider(p.id)}
              className={cn("btn flex-1 !px-2", provider === p.id ? "btn-violet" : "btn-ghost")}
            >
              {p.name}
            </button>
          ))}
        </div>

        <button className="btn btn-gold mt-5 w-full" onClick={buy} disabled={busy}>
          <Lock className="h-4 w-4" /> {busy ? "Weiterleitung …" : `${sel.tokens} Tokens für ${eur(sel.eur)} kaufen`}
        </button>
        {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
        <p className="mt-3 text-center text-[11px] text-muted">
          Diskrete Abrechnung – auf deinem Kontoauszug erscheint „{BILLING_DESCRIPTOR}“.
        </p>
      </div>
    </div>
  );
}
