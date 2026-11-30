import { NextResponse } from "next/server";
import { TOKEN_PACKAGES } from "@/lib/config";

/**
 * Erstellt einen gehosteten Checkout beim Zahlungsanbieter (CCBill FlexForms / Segpay / Verotel FlexPay).
 * Ohne konfigurierte Zugangsdaten läuft der Demo-Modus: der Client schreibt die Tokens lokal gut.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { provider?: string; tokens?: number; eur?: number } | null;
  const pkg = TOKEN_PACKAGES.find((p) => p.tokens === body?.tokens && p.eur === body?.eur);
  if (!body || !pkg || !["ccbill", "segpay", "verotel"].includes(body.provider ?? "")) {
    return NextResponse.json({ error: "Ungültiges Paket" }, { status: 400 });
  }

  const configured =
    (body.provider === "ccbill" && process.env.CCBILL_FLEXFORM_ID) ||
    (body.provider === "segpay" && process.env.SEGPAY_PACKAGE_ID) ||
    (body.provider === "verotel" && process.env.VEROTEL_SHOP_ID);

  if (!configured) {
    if (process.env.NEXT_PUBLIC_DEMO_MODE === "false") {
      return NextResponse.json({ error: "Zahlungsanbieter nicht konfiguriert" }, { status: 503 });
    }
    return NextResponse.json({ demoCredited: true });
  }

  // TODO(Produktion): signierten Checkout-Link erzeugen, Bestellung in `token_orders` (status=pending) anlegen.
  return NextResponse.json({ error: "Checkout-Integration noch nicht implementiert" }, { status: 501 });
}
