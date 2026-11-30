"use client";

import Link from "next/link";
import { Coins, Plus } from "lucide-react";
import { COMMISSION } from "@/lib/config";
import { useStore } from "@/lib/store";
import { cn, tokensToEur } from "@/lib/utils";

const KIND_LABEL: Record<string, string> = {
  topup: "Aufladung",
  chat_message: "Chat",
  chat_minute: "Minutenchat",
  tip: "Trinkgeld",
  ppv_unlock: "PPV",
  super_like: "Super-Like",
  private_show: "Private Show",
  subscription: "Abo",
  shop_order: "Shop",
  boost: "Boost",
  ticket: "Ticket-Show",
  gift: "Geschenk",
  game: "Spiel",
  plus: "Plus",
};

export default function WalletPage() {
  const user = useStore((s) => s.user);
  const balance = useStore((s) => s.balance);
  const tx = useStore((s) => s.transactions);
  const setTopUpOpen = useStore((s) => s.setTopUpOpen);

  if (!user)
    return (
      <div className="card mx-auto mt-6 max-w-md p-6 text-center">
        <Link href="/anmelden?next=/wallet" className="btn btn-primary">Anmelden</Link>
      </div>
    );

  const spent = tx.filter((t) => t.tokens < 0).reduce((a, t) => a - t.tokens, 0);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <h1 className="font-serif text-3xl">Wallet</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="card p-5 sm:col-span-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Guthaben</div>
          <div className="mt-1 flex items-baseline gap-2">
            <Coins className="h-6 w-6 self-center text-gold" />
            <span className="font-serif text-5xl text-gold">{balance}</span>
            <span className="text-muted">≈ {tokensToEur(balance)}</span>
          </div>
          <button className="btn btn-gold mt-4" onClick={() => setTopUpOpen(true)}><Plus className="h-4 w-4" /> Tokens kaufen</button>
        </div>
        <div className="card p-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted">Ausgegeben</div>
          <div className="mt-1 font-serif text-3xl">{spent} T</div>
          <p className="mt-2 text-xs text-muted">Davon gehen {Math.round((1 - COMMISSION.chat) * 100)} % direkt an die Anbieter:innen.</p>
        </div>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-base-3 text-left text-xs uppercase tracking-wider text-muted">
            <tr><th className="p-3">Datum</th><th className="p-3">Art</th><th className="p-3">Beschreibung</th><th className="p-3 text-right">Tokens</th></tr>
          </thead>
          <tbody>
            {tx.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-muted">Noch keine Transaktionen</td></tr>}
            {tx.map((t) => (
              <tr key={t.id} className="border-t border-line">
                <td className="p-3 text-muted">{new Date(t.at).toLocaleString("de-DE", { dateStyle: "short", timeStyle: "short" })}</td>
                <td className="p-3">{KIND_LABEL[t.kind]}</td>
                <td className="p-3">{t.label}</td>
                <td className={cn("p-3 text-right font-semibold", t.tokens > 0 ? "text-emerald-400" : "")}>{t.tokens > 0 ? "+" : ""}{t.tokens}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
