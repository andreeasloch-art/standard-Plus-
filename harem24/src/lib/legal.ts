/** Rechtstexte (Platzhalter bis zur anwaltlichen Erstellung) */
export const PAGES: Record<string, { title: string; body: string[] }> = {
  sicherheit: {
    title: "Sicherheit & Schutz",
    body: [
      "Jede Anbieterin und jeder Anbieter wird vor Freischaltung per Ausweis, Selfie-Video (Liveness) und – bei sexuellen Dienstleistungen – Anmeldebescheinigung nach ProstSchG geprüft.",
      "Jede Person, die in Inhalten auftaucht, muss selbst verifiziert sein und eine Einverständniserklärung abgeben.",
      "Es gibt keine Fake-Profile und keine Bots oder Moderator:innen, die sich als echte Personen ausgeben.",
      "Auf jedem Profil und in jedem Chat gibt es einen Melde-Button. Hinweise auf Zwang, Menschenhandel oder Minderjährigkeit werden mit höchster Priorität bearbeitet.",
      "Hilfe: Polizei 110 · Hilfetelefon Gewalt gegen Frauen 116 016 (24/7, anonym) · KOK e.V. – Bundesweiter Koordinierungskreis gegen Menschenhandel.",
    ],
  },
  agb: { title: "AGB", body: ["Platzhalter – die AGB werden vor dem Launch anwaltlich erstellt."] },
  datenschutz: {
    title: "Datenschutz",
    body: [
      "Entwurf – die endgültige Datenschutzerklärung wird vor dem Launch anwaltlich geprüft. Diese Übersicht beschreibt, was die Plattform technisch tatsächlich tut.",
      "Verantwortlich: siehe Impressum. Datenschutzbeauftragte:r: wird vor dem Launch benannt (Pflicht bei umfangreicher Verarbeitung von Daten zum Sexualleben, Art. 37 DSGVO).",
      "Konto & Anmeldung: E-Mail, Benutzername, Geburtsdatum, Stadt. Passwörter speichern wir nie im Klartext (bcrypt bzw. PBKDF2). Zwei-Faktor-Anmeldung per Authenticator-App ist möglich und für Moderator:innen Pflicht.",
      "Besondere Kategorien (Art. 9 DSGVO): Angaben zu Vorlieben, Buchungen und Chats betreffen das Sexualleben. Wir verarbeiten sie nur mit deiner ausdrücklichen Einwilligung bei der Registrierung, nur zur Vertragserfüllung und nie für Werbung.",
      "Verifizierung (nur Anbieter:innen): Ausweis, Selfie-Video und ProstSchG-Nachweis liegen getrennt in einem privaten, verschlüsselten Speicher. Zugriff haben nur Moderator:innen mit Zwei-Faktor; jeder Zugriff wird protokolliert. Löschung nach Ablauf der gesetzlichen Aufbewahrungsfrist.",
      "Kein Tracking: keine Werbe-Cookies, keine Analyse-Tools, keine Social-Media-Plugins, keine Weitergabe an Werbenetzwerke. Schriftarten werden von unserem eigenen Server geladen.",
      "Dienstleister (Auftragsverarbeitung, Art. 28 DSGVO): Hosting & Datenbank (Supabase, Region EU), Zahlungsanbieter (CCBill, Segpay oder Verotel – nur die Zahlungsdaten, die Abrechnung erscheint diskret), Altersprüfung (KJM-anerkanntes AVS), Übersetzung von Chatnachrichten (DeepL, nur wenn du sie anforderst), E-Mail-Versand.",
      "Passwort-Prüfung gegen Datenlecks: Beim Festlegen eines Passworts senden wir nur die ersten 5 Zeichen seines SHA-1-Hashes an „Have I Been Pwned“ (k-Anonymität). Das Passwort selbst verlässt dein Gerät nicht.",
      "Deine Rechte: Auskunft und Datenkopie (Konto → „Meine Daten herunterladen“), Berichtigung, Löschung (Konto → „Konto löschen“), Einschränkung, Widerspruch, Widerruf von Einwilligungen und Beschwerde bei einer Datenschutz-Aufsichtsbehörde.",
      "Speicherdauer: Kontodaten bis zur Löschung. Rechnungs- und Zahlungsbelege 10 Jahre (§ 147 AO, § 257 HGB) – nach einer Kontolöschung nur noch anonymisiert. Sicherheitsprotokolle 12 Monate.",
    ],
  },
  cookies: {
    title: "Cookies & Speicher",
    body: [
      "Wir verwenden nur technisch notwendige Speicher (§ 25 Abs. 2 TDDDG). Deshalb gibt es kein Cookie-Banner.",
      "Anmelde-Cookies (sb-…): halten deine Sitzung, sind „httpOnly“, „Secure“ und „SameSite“ – Skripte können sie nicht auslesen.",
      "h24_alive: Sitzungs-Cookie ohne Ablaufdatum. Der Browser löscht ihn beim Schließen; ohne „Angemeldet bleiben“ wirst du dann abgemeldet.",
      "Lokaler Speicher (harem24-demo): Altersbestätigung, Sprache, Suchfilter und – im Demo-Modus – die Demo-Konten. Beim Abmelden werden deine persönlichen Daten aus der Ansicht entfernt und erst nach erneuter Anmeldung mit Passwort wieder geladen. In Produktion liegen sie nur auf dem Server, nicht auf dem Gerät.",
      "Keine Werbe-, Analyse- oder Tracking-Cookies, auch nicht von Dritten.",
    ],
  },
  jugendschutz: {
    title: "Jugendschutz",
    body: [
      "Harem24 ist ausschließlich für Erwachsene. Erwachseneninhalte sind nach dem Jugendmedienschutz-Staatsvertrag (JMStV) durch ein von der KJM positiv bewertetes Altersverifikationssystem geschützt.",
      "Jugendschutzbeauftragte:r (§ 7 JMStV): wird vor dem Launch benannt – Kontakt: jugendschutz@harem24.com (Platzhalter).",
      "Eltern: Mit Jugendschutzprogrammen wie JusProg lassen sich Angebote wie dieses zusätzlich sperren.",
      "Hinweise auf Minderjährige auf der Plattform melden Sie bitte sofort über den Melde-Button oder an jugendschutz.net.",
    ],
  },
  impressum: { title: "Impressum", body: ["Platzhalter – Anbieterkennzeichnung nach § 5 DDG."] },
};
