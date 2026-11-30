"use client";

import { useState } from "react";
import { Gauge, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { cn, tokensToEur } from "@/lib/utils";

/** Selbst gesetztes Monatslimit – Senken wirkt sofort, Erhöhen erst nach 24 Stunden */
export function SpendLimitCard() {
  const limit = useStore((s) => s.spendLimit);
  const pending = useStore((s) => s.spendLimitPending);
  const setLimit = useStore((s) => s.setSpendLimit);
  const tx = useStore((s) => s.transactions);
  const [draft, setDraft] = useState(String(limit ?? 500));
  const month = new Date().toISOString().slice(0, 7);
  const spent = tx.filter((t) => t.tokens < 0 && t.at.slice(0, 7) === month).reduce((a, t) => a - t.tokens, 0);
  const pct = limit ? Math.min(100, Math.round((spent / limit) * 100)) : 0;

  return (
    <div className="card space-y-3 p-5" id="ausgabenlimit">
      <h2 className="flex items-center gap-2 font-serif text-2xl"><Gauge className="h-5 w-5 text-magenta" /> Ausgaben im Griff</h2>
      <p className="text-sm text-muted">Lege fest, wie viel du pro Monat höchstens ausgibst. Senken wirkt sofort, Erhöhen oder Aufheben erst nach 24 Stunden – so schützt du dich vor spontanen Entscheidungen.</p>
      <div className="rounded-2xl bg-base-2 p-4">
        <div className="flex items-baseline justify-between text-sm">
          <span>Diesen Monat ausgegeben</span>
          <b>{spent} Tokens <span className="font-normal text-muted">≈ {tokensToEur(spent)}</span></b>
        </div>
        {limit && (
          <>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Anteil am Monatslimit">
              <div className={cn("h-full rounded-full", pct >= 90 ? "bg-red-500" : pct >= 70 ? "bg-amber-400" : "bg-online")} style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1 text-xs text-muted">Limit: {limit} Tokens ({tokensToEur(limit)}) · noch {Math.max(0, limit - spent)} frei</p>
          </>
        )}
      </div>
      {pending && (
        <p className="rounded-xl bg-champagne/15 p-3 text-sm">
          Änderung auf <b>{pending.value === null ? "kein Limit" : `${pending.value} Tokens`}</b> gilt ab {new Date(pending.effectiveAt).toLocaleString("de-DE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.
        </p>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <label className="block">
          <span className="label">Monatslimit (Tokens)</span>
          <input type="number" min={50} step={50} className="input !w-36" value={draft} onChange={(e) => setDraft(e.target.value)} />
        </label>
        <button className="btn btn-primary" onClick={() => setLimit(Number(draft))}>{limit ? "Ändern" : "Limit setzen"}</button>
        {limit && <button className="btn btn-ghost" onClick={() => setLimit(null)}>Aufheben</button>}
      </div>
    </div>
  );
}

/** Hinweis, wenn eine Zahlung am Limit scheitert (überall sichtbar) */
export function SpendNoticeToast() {
  const notice = useStore((s) => s.spendNotice);
  const clear = useStore((s) => s.clearSpendNotice);
  if (!notice) return null;
  return (
    <div role="alert" className="fixed inset-x-3 bottom-24 z-[300] mx-auto flex max-w-md items-start gap-3 rounded-2xl bg-ink p-4 text-sm text-white shadow-2xl lg:bottom-6">
      <Gauge className="mt-0.5 h-5 w-5 shrink-0 text-champagne" />
      <p className="flex-1">{notice}</p>
      <button onClick={clear} aria-label="Schließen" className="text-white/70 hover:text-white"><X className="h-4 w-4" /></button>
    </div>
  );
}
