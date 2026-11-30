import { NextResponse } from "next/server";

/**
 * Anzahlung autorisieren (Reservierung, noch kein Einzug).
 * Produktion: Pre-Auth beim Zahlungsanbieter (CCBill/Segpay/Verotel) mit `capture=false`,
 * Datensatz in `booking_payments` (state=authorized). Capture bei Bestätigung, Void bei Ablehnung/Ablauf.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { provider?: string; eur?: number } | null;
  if (!body || !["ccbill", "segpay", "verotel"].includes(body.provider ?? "") || !(Number(body.eur) > 0) || Number(body.eur) > 20000) {
    return NextResponse.json({ error: "Ungültige Anzahlung" }, { status: 400 });
  }
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "false") {
    return NextResponse.json({ error: "Zahlungsanbieter nicht konfiguriert" }, { status: 503 });
  }
  return NextResponse.json({ demoAuthorized: true, authorizationId: `demo_${Date.now().toString(36)}` });
}
