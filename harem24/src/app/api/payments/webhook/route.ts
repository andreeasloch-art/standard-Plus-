import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { clientIp, hmacSha256, ipInCidr, rateLimit, safeEqualHex, verotelSignature } from "@/lib/server/guard";

/**
 * Webhook der Zahlungsanbieter – der EINZIGE Ort, an dem Tokens produktiv gutgeschrieben werden.
 * 1. Echtheit prüfen (Verotel: SHA-256-Signatur · CCBill: Absender-IP · Segpay: HMAC mit Shared Secret)
 * 2. Bestellung idempotent auf `paid` setzen und Tokens gutschreiben (Postgres-Funktion `credit_order`,
 *    nur mit Service-Role-Key; doppelte Zustellungen werden ignoriert)
 * Nie Beträge aus dem Webhook übernehmen: Tokens kommen aus der gespeicherten Bestellung.
 */
const CCBILL_NETS = ["64.38.212.0/24", "64.38.215.0/24", "64.38.240.0/24", "64.38.241.0/24"];

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!rateLimit(`webhook:${ip}`, 120, 60_000)) return NextResponse.json({ error: "rate" }, { status: 429 });
  const provider = new URL(req.url).searchParams.get("provider");
  const raw = await req.text();
  if (raw.length > 32_768) return NextResponse.json({ error: "zu groß" }, { status: 413 });

  let orderId: string | null = null;
  let externalId: string | null = null;
  let paid = false;

  if (provider === "verotel") {
    const key = process.env.VEROTEL_SIGNATURE_KEY;
    const params = new URLSearchParams(raw || new URL(req.url).search);
    const sig = params.get("signature") ?? "";
    if (!key || !sig || !safeEqualHex(verotelSignature(params, key), sig)) return NextResponse.json({ error: "Signatur ungültig" }, { status: 401 });
    orderId = params.get("referenceID");
    externalId = params.get("saleID") ?? params.get("transactionID");
    paid = ["purchase", "initial", "rebill"].includes(params.get("event") ?? params.get("type") ?? "purchase");
  } else if (provider === "ccbill") {
    if (!CCBILL_NETS.some((n) => ipInCidr(ip, n))) return NextResponse.json({ error: "Absender unbekannt" }, { status: 401 });
    const ev = new URL(req.url).searchParams.get("eventType");
    const data = JSON.parse(raw || "{}") as Record<string, string>;
    orderId = data["X-orderId"] ?? data.orderId ?? null;
    externalId = data.transactionId ?? data.subscriptionId ?? null;
    paid = ev === "NewSaleSuccess" || ev === "RenewalSuccess";
  } else if (provider === "segpay") {
    const secret = process.env.SEGPAY_WEBHOOK_SECRET;
    const sig = req.headers.get("x-signature") ?? "";
    if (!secret || !sig || !safeEqualHex(hmacSha256(raw, secret), sig)) return NextResponse.json({ error: "Signatur ungültig" }, { status: 401 });
    const data = JSON.parse(raw || "{}") as Record<string, string>;
    orderId = data.orderId ?? null;
    externalId = data.transId ?? null;
    paid = data.action === "Auth" && data.approved === "Yes";
  } else {
    return NextResponse.json({ error: "Unbekannter Anbieter" }, { status: 400 });
  }

  if (!orderId || !externalId) return NextResponse.json({ error: "Unvollständig" }, { status: 400 });
  if (!paid) return NextResponse.json({ ok: true, ignored: true });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return NextResponse.json({ error: "Datenbank nicht konfiguriert" }, { status: 503 });
  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { error } = await admin.rpc("credit_order", { p_order: orderId, p_external_id: externalId, p_provider: provider });
  if (error) return NextResponse.json({ error: "Gutschrift fehlgeschlagen" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
