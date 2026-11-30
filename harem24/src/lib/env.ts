/**
 * Prüft die Konfiguration beim Serverstart (src/instrumentation.ts).
 * Demo-Modus: läuft ohne Backend. Produktion (NEXT_PUBLIC_DEMO_MODE=false): fehlende Pflichtwerte
 * führen zum Abbruch, damit nie versehentlich eine halb konfigurierte Plattform online geht.
 */
export type ConfigReport = { mode: "demo" | "production"; missing: string[]; warnings: string[] };

const has = (k: string) => !!process.env[k]?.trim();

export function checkConfig(): ConfigReport {
  const production = process.env.NEXT_PUBLIC_DEMO_MODE === "false";
  const missing: string[] = [];
  const warnings: string[] = [];
  if (production) {
    for (const k of ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "AVS_API_KEY", "AVS_WEBHOOK_SECRET"]) if (!has(k)) missing.push(k);
    const payment = (has("CCBILL_FLEXFORM_ID") && has("CCBILL_SALT")) || has("SEGPAY_PACKAGE_ID") || (has("VEROTEL_SHOP_ID") && has("VEROTEL_SIGNATURE_KEY"));
    if (!payment) missing.push("Zahlungsanbieter (CCBILL_* oder SEGPAY_* oder VEROTEL_*)");
    if (has("SEGPAY_PACKAGE_ID") && !has("SEGPAY_WEBHOOK_SECRET")) missing.push("SEGPAY_WEBHOOK_SECRET");
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && !process.env.NEXT_PUBLIC_SUPABASE_URL.startsWith("https://")) missing.push("NEXT_PUBLIC_SUPABASE_URL muss https sein");
  } else {
    warnings.push("Demo-Modus: Konten und Daten liegen nur im Browser, Zahlungen und Altersprüfung sind simuliert.");
  }
  if (!has("DEEPL_API_KEY")) warnings.push("DEEPL_API_KEY fehlt – Chat-Übersetzung ist ausgeschaltet.");
  if (!has("LIVEKIT_URL")) warnings.push("LIVEKIT_URL fehlt – Live-Cam läuft als Vorschau ohne echtes Streaming.");
  return { mode: production ? "production" : "demo", missing, warnings };
}
