/**
 * Altersverifikation nach JMStV.
 * Erwachseneninhalte dürfen erst nach erfolgreicher Prüfung durch ein von der KJM
 * positiv bewertetes AVS (Altersverifikationssystem) angezeigt werden.
 *
 * Produktion: einen KJM-anerkannten Anbieter anbinden (z. B. IDnow AutoIdent, POSTIDENT,
 * SCHUFA Identitäts-Check Q-Bit, Verimi, VERIFY-U). Das Ergebnis wird serverseitig per
 * Webhook bestätigt und in `age_verifications` gespeichert – nie nur im Client.
 */
export interface AgeVerificationProvider {
  id: string;
  name: string;
  /** Startet den Flow und liefert die Redirect-URL zum Anbieter. */
  start(returnUrl: string): Promise<{ redirectUrl: string; sessionId: string }>;
}

export const AVS_PROVIDERS: { id: string; name: string; description: string }[] = [
  { id: "idnow", name: "IDnow AutoIdent", description: "Ausweis + Selfie, ca. 2 Min." },
  { id: "postident", name: "POSTIDENT", description: "Online-Ausweisfunktion (eID) oder Video" },
  { id: "schufa", name: "SCHUFA Q-Bit", description: "Abgleich + Ausweis, sehr schnell" },
];

/** Nur für die lokale Demo: simuliert eine erfolgreiche Prüfung. Im Produktivbetrieb deaktiviert. */
export const DEMO_AVS_ENABLED = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";
