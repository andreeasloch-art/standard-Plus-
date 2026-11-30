# Harem24.com – Ausbaustufen 1 & 2

Premium-Plattform ab 18, die einen Escort-Marktplatz, Live-Cam & bezahlten Chat sowie Abo-/PPV-Inhalte vereint.
Design: helles Schema als Standard (Champagner-Weiß, Aubergine, Magenta-/Gold-Akzente), Dark Mode per Umschalter in der Kopfleiste. Farben als Tokens in `src/app/globals.css`.

Stack: **Next.js 15 (App Router) + Tailwind v4 + TypeScript**, Backend **Supabase/Postgres** (Schema in `supabase/migrations`).

## Starten

```bash
cd harem24
npm install
cp .env.example .env.local   # optional – ohne Supabase-Werte läuft der Demo-Modus
npm run dev                  # http://localhost:3000
```

Im **Demo-Modus** liegen alle Daten im Browser (localStorage). Altersprüfung und Zahlungen werden simuliert.
Alle Profile sind erfundene Demo-Datensätze, als „Demo“ gekennzeichnet und nutzen generierte Platzhalter-Grafiken statt Fotos.

## Was Stufe 1 enthält

| Bereich | Route | Inhalt |
|---|---|---|
| Startseite | `/` | Live-Raster (Hover = Live-Vorschau), Tabs Live · Escort · Begleitung · Travel · Sugar · Shop · Entdecken, Filter links, Wallet rechts |
| Altersprüfung | global | JMStV-Gate vor allen Erwachseneninhalten, Auswahl eines KJM-anerkannten AVS (Adapter in `src/lib/age-verification.ts`) |
| Registrierung | `/registrieren`, `/anmelden` | Kund:in und/oder Anbieter:in in einem Account, 18+-Prüfung, Supabase Auth, sobald konfiguriert |
| Verifizierung | `/verifizierung` | Tätigkeit → Ausweis → Selfie-Video mit Liveness-Geste (Kamera) → ProstSchG-Bescheinigung (bei Erotik/Travel) → Einverständnis & Notfallkontakt → Prüfung |
| Admin | `/admin/verifizierung` | Prüf-Warteschlange (Freigeben/Ablehnen mit Notiz), Meldungen mit Priorität bei Zwang/Minderjährigkeit |
| Profil | `/profil/[slug]` | Galerie mit Wasserzeichen & Download-Schutz, Video-Intro, Abo-gesperrte Inhalte, Maße, Vorlieben/No-Gos, Preise, 14-Tage-Kalender, Bewertungen, Melden, Blockieren |
| Entdecken | `/entdecken` | Swipe-Karten (rechts = Interesse, links = weiter, hoch = Super-Like für 15 Tokens), persönlicher Feed, Match-Moment mit Chat-Freischaltung |
| Chat | `/chat`, `/chat/[id]` | Preis legt die Anbieterin fest: kostenlos / pro Nachricht / pro Minute; Trinkgeld, Bild, Sprachnachricht, PPV-Nachrichten zum Freischalten |
| Wallet | `/wallet`, Top-up-Modal | Token-Pakete, CCBill/Segpay/Verotel-Adapter, diskreter Abrechnungstext, Transaktionsliste |
| Konto | `/konto` | Inkognito, Blockliste, Abmelden, Datenlöschung (DSGVO) |

## Stufe 2: Escort-Buchung mit Anzahlung

| Route | Inhalt |
|---|---|
| `/buchen/[slug]` | Angebot & Dauer → Datum (Kalender, belegte Tage gesperrt) & Uhrzeit → Treffpunkt → persönliche Nachricht, No-Gos bestätigen, Stornoregeln → Anzahlung reservieren |
| `/buchungen` | Meine Buchungen (aktiv/vergangen), Antwortfrist-Countdown, Zurückziehen, Stornieren mit Erstattungsvorschau, „Treffen hat stattgefunden“, verifizierte Bewertung |
| `/anbieter/anfragen` | Anbieter-Posteingang: bestätigen/ablehnen (Überschneidungsprüfung), Absage, Kund:in sperren, Sicherheits-Check-in/-out, stiller Notruf |

**Ablauf (Treuhand):** Die Anfrage *reserviert* die Anzahlung (30 %, bei Reise/Wochenende 50 %, beim Monatsarrangement 25 %). Mit der Bestätigung wird sie *eingezogen*. Bei Ablehnung, Ablauf (24 h) oder Rückzug wird die Reservierung *aufgehoben*. Storno durch die Kund:in bis 48 h vor Beginn → volle Erstattung, danach wird die Anzahlung einbehalten. Absage durch die Anbieterin → volle Erstattung. Nach dem Termin wird die Anzahlung abzüglich 20 % Provision *ausgezahlt*. Den Rest zahlt die Kund:in beim Treffen.
Logik in `src/lib/bookings.ts`, Datenbank in `supabase/migrations/0002_bookings.sql` (Zustandswechsel nur über `booking_transition()`, keine überlappenden bestätigten Termine per Exclusion-Constraint, `sweep_bookings()` für pg_cron, Sicherheitsalarme bei verpasstem Check-out).

> Demo: Hinter den Demo-Profilen stehen keine Personen. Im Anbieter-Posteingang entscheidest du stellvertretend. Nichts wird automatisch bestätigt.

## Grundsätze im Code

- **Keine Bots, keine Fake-Profile:** Es gibt keine automatischen Antworten im Namen von Personen. Vorab hinterlegte Begrüßungen der Anbieterin sind im Chat als „Automatische Begrüßung“ gekennzeichnet.
- **Matches** entstehen nur bei gegenseitigem Like (`likes` → View `matches`). In der Demo steht die Gegenseite fest (`DEMO_MUTUAL_INTEREST`).
- **„Hat dein Profil angesehen“** nur aus echten `profile_views`. Bei Inkognito wird kein Besuch erfasst (RLS).
- **Tokens** werden produktiv nur per Zahlungs-Webhook gutgeschrieben. Ausgaben laufen atomar über `spend_tokens()` mit Provision.
- **KYC-Dateien** liegen im privaten Bucket `kyc`, den nur das Staff-Team lesen kann. Medien werden nur über signierte URLs ausgeliefert.

## Vor dem Livebetrieb offen

1. AVS-Vertrag mit einem KJM-anerkannten Anbieter abschließen und Start- und Webhook-Routen implementieren.
2. Zahlungsanbieter-Verträge abschließen, Checkout-Links und Webhook-Signaturprüfung umsetzen (`src/app/api/payments/*`).
3. Den Demo-Store (`src/lib/store.ts`) durch Supabase-Queries und Realtime ersetzen. Das Schema ist vorbereitet.
4. AGB, Datenschutz und Impressum anwaltlich erstellen lassen. Moderationsprozesse und das Vier-Augen-Prinzip festlegen.
5. Serverseitige Wasserzeichen (z. B. Bild-Pipeline per Edge Function) ergänzen. CSS-Overlays schützen nur clientseitig.

## Nächste Ausbaustufen

Content-Shop (Abo, PPV, Bundles, Wunschvideos, getragene Artikel mit anonymem Versand) → Cam-Streaming (LiveKit: Free → Private → Exklusiv) → Auszahlungs-Dashboard und bezahlte Platzierungen.
