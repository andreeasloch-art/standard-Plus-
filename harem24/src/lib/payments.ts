/**
 * Zahlungen über Zahlungsdienstleister mit Freigabe für Erwachseneninhalte
 * (CCBill, Segpay, Verotel). Token-Käufe laufen über einen gehosteten Checkout;
 * die Gutschrift erfolgt ausschließlich nach serverseitig verifiziertem Webhook
 * (`/api/payments/webhook`) – Rechnungstext diskret, z. B. "H24 Services".
 */
export type PaymentProviderId = "ccbill" | "segpay" | "verotel";

export const PAYMENT_PROVIDERS: { id: PaymentProviderId; name: string }[] = [
  { id: "ccbill", name: "CCBill" },
  { id: "segpay", name: "Segpay" },
  { id: "verotel", name: "Verotel" },
];

export const BILLING_DESCRIPTOR = "H24 Services";

export interface CheckoutRequest {
  provider: PaymentProviderId;
  tokens: number;
  eur: number;
}

export async function createCheckout(req: CheckoutRequest): Promise<{ url?: string; demoCredited?: boolean }> {
  const res = await fetch("/api/payments/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) throw new Error("Checkout fehlgeschlagen");
  return res.json();
}
