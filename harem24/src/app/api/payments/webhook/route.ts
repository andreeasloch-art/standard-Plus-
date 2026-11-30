import { NextResponse } from "next/server";

/**
 * Webhook des Zahlungsanbieters. Einziger Ort, an dem Tokens produktiv gutgeschrieben werden:
 * 1. Signatur/IP-Whitelist prüfen  2. Bestellung idempotent auf `paid` setzen
 * 3. `wallet_ledger`-Eintrag per Service-Role (Postgres-Funktion `credit_tokens`) schreiben.
 */
export async function POST() {
  return NextResponse.json({ error: "Nicht konfiguriert" }, { status: 501 });
}
