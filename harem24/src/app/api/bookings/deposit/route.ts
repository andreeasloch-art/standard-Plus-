import { NextResponse } from "next/server";
import { guardPost, readJson } from "@/lib/server/guard";

/**
 * Anzahlung autorisieren (Reservierung, noch kein Einzug).
 * Produktion: Pre-Auth beim Zahlungsanbieter (CCBill/Segpay/Verotel) mit `capture=false`,
 * Datensatz in `booking_payments` (state=authorized). Capture bei Bestätigung, Void bei Ablehnung/Ablauf.
 */
export async function POST(req: Request) {
  const g = await guardPost(req, "deposit", 10);
  if (!g.ok) return g.res;
  const body = await readJson<{ provider?: string; eur?: number }>(req);
  if (!body || !["ccbill", "segpay", "verotel"].includes(body.provider ?? "") || !(Number(body.eur) > 0) || Number(body.eur) > 20000) {
    return NextResponse.json({ error: "Ungültige Anzahlung" }, { status: 400 });
  }
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "false") {
    return NextResponse.json({ error: "Zahlungsanbieter nicht konfiguriert" }, { status: 503 });
  }
  return NextResponse.json({ demoAuthorized: true, authorizationId: `demo_${Date.now().toString(36)}` });
}
