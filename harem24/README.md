# Harem24.com

Premium-Plattform ab 18, die einen Escort-Marktplatz, Live-Cam & bezahlten Chat sowie Abo-/PPV-Inhalte vereint.
Design: **Nur hell, Farben aus dem Harem24-Logo** – Weiß, zarte Orchidee-Flächen `#FBF4FB`, Hauptakzent Orchidee `#A846A8` (Buttons, Live, Story-Ring, Trinkgeld), helle Orchidee `#C05AC0`, Logo-Gold `#B6A05A` (VIP, Gesponsert, Boost; als Schrift `#85702F`), Grün `#22C55E` (online). Logo in der Kopfzeile (`src/assets/harem24-logo.png`), Silhouette als Browser-Icon (`src/app/icon.png`). Farben als Tokens in `src/app/globals.css`.

**Startseite** (Struktur wie ein Escort-Verzeichnis, aber aufgeräumt): Kopfzeile mit Logo, „Land & Stadt“ (Pop-up Europa/Weltweit mit Profilzahl je Stadt, Profile auf Tour zählen am Reiseziel), Login/Registrieren, Sprache (DE/EN für die Bedienelemente), Wallet. Darunter Story-Leiste, Schnellfilter-Chips (Verifiziert · Neu · Mit Video · Mit Bewertungen · Unabhängig · Auf Tour · Heute frei), Filter-Seitenleiste von links mit einklappbaren Gruppen (Alter/Preis/Größe als Doppel-Schieberegler, Haarfarbe, Figur, Service, Sprachen, Herkunft, Reisebereitschaft – jeweils mit Trefferzahl), Raster 2/3/4–5 Spalten, „Mehr laden“. Logik: `src/lib/filters.ts`, Texte: `src/lib/i18n.ts`.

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

## Bedienkonzept (Pop-ups statt Seiten)

- **Alles Weitere öffnet sich als Pop-up**: auf dem Desktop zentriert mit Fade und leichtem Hochskalieren (200 ms) oder als Slide-in-Panel von rechts (Wallet, Dashboard), mobil als Bottom-Sheet. Schließen per X, Klick daneben, Wischen nach unten, Esc oder Browser-Zurück. Pop-ups lassen sich stapeln (Kategorie → Profil → Produkt).
- **Profil-Pop-up**: Tabs Über mich | Galerie | Preise | Termin buchen | Chat | Shop, fixierte Aktionen unten: Chat starten · Private Show · Buchen · Abo. Melde-Button unter „Über mich“. Deep-Link `/profil/[slug]` öffnet das Pop-up direkt.
- **Kategorien**: Live (nach Geschlecht), Escort (Erotik/Begleitung/Travel + Filter), Sugar (Sugardaddys & -mommys / Sugarbabys), Shop (Bilder, Videos, getragene Wäsche, Fetisch mit Tragedauer, Extras, anonymem Versand).
- **Entdecken**: Swipe im Vollbild (rechts Interesse, links weiter, hoch Super-Like). Bei einem Match: Pop-up „Ihr passt zusammen“ → Chat / Treffen anfragen.
- **Live-Raum**: Free-Chat mit Trinkgeld, Anfrage für Private- und Exklusiv-Show. Abgerechnet wird erst, wenn die Anbieterin annimmt. Es gibt keine automatische Annahme.
- **Wallet** oben rechts → Aufladen-Panel. Fehlen Tokens, öffnet es sich automatisch.
- **Anbieter-Bereich** `/anbieter`: großer Schalter „Live gehen“ (Kamera-Vorschau, Modus und Preise), Kacheln Termine · Chats (Preis: kostenlos/pro Nachricht/pro Minute) · Inhalte hochladen (öffentlich/Abo/PPV, Einverständnis weiterer Personen ist Pflicht) · Shop · Einnahmen nach Bereichen. Live gehen, Uploads und Shop erst nach bestandener Ausweis- und Selfie-Verifizierung.

- **Story-Leiste** ganz oben: runde Profilbilder, seitlich wischbar. Bunter Ring = neue Story, grau = gesehen. Reihenfolge: bezahlte Story-Highlights (Gold-Ring + „Empfohlen“) → Harem24-Auswahl → eigene Favoriten. Vollbild-Viewer mit Fortschrittsbalken (5–15 s je Bild/Video). Antippen = weiter (links = zurück), wischen = nächstes Profil, halten = Pause, nach unten wischen = schließen. Unten „Profil ansehen“ und „Nachricht senden“.
- **Alle Services im Anbieter-Profil**: Escort & Termin (Buchung mit Anzahlung), Videochat (Live-Show, Private, Exklusiv, 1:1-Videochat), Chat, Shop (Produkte öffnen direkt im Profil) und Abo, dazu eine Service-Übersicht unter „Über mich“. Im Dashboard schaltet die Anbieterin unter „Mein Profil“ ihre Services an und aus.
- **Boost** (Dashboard): Story-Highlight, Profil-Boost oder Stadt-Top, je 24 h / 3 Tage / 7 Tage, mit Stadt/Region, Zielgruppe, Start sofort oder geplant, Bezahlung mit Tokens. Statistik je Boost: Aufrufe, Klicks, neue Chats, Umsatz. Gezählt werden nur echte Ereignisse, in der Demo deshalb 0. Beworbene Profile stehen im Raster und im Swipe weiter vorne und sind dezent mit „Gesponsert“ markiert. Logik: `src/lib/boost.ts`, Stories: `src/lib/stories.ts`.

### Erweiterungen (Trinkgeld, Live, Content, Escort, Dashboard, Kunden)

- **Trinkgeld überall:** pinker Herz-Button auf Profil, Beiträgen, Storys, Chat-Nachrichten und im Stream. Pop-up mit 5 / 10 / 25 / 50 € (in Tokens), eigenem Betrag, optionaler Nachricht und dem Trinkgeld-Menü der Anbieter:in; Herz-Animation. Einstellung „Trinkgeld vor erster Nachricht“ sperrt den Chat bis zum ersten Trinkgeld.
- **Live-Raum:** Trinkgeld-Ziel mit Fortschrittsbalken und Animation beim Erreichen, Rangliste (nur echte Trinkgelder), Ticket-Show, Private/Exklusiv mit Cam2Cam (eigene Kamera-Vorschau), Lovense-Anzeige (Stärke je Trinkgeld), Glücksrad und „Überraschung senden“, Chat-Übersetzung (DeepL, sobald `DEEPL_API_KEY` gesetzt ist), Abstimmung „Model des Monats“.
- **Profil:** neue Tabs Sendeplan (Erinnerung per Push, Ticket-Kauf) · Bewertungen (nur nach bezahlter Buchung) · Wunschliste (echte Geschenke, anonymer Versand). Beiträge mit Likes, Umfragen und Abo-Beiträgen, Probe-Abo und Bundles (3/6 Monate), City-Tours („Ab 12.–15.12. in München“, Tag „Auf Tour“), Duo-Profile (Tag „Duo“), Zugehörigkeit zu Agentur/Club.
- **Startseite:** Schnellfilter „Zuletzt angesehen“, Reisebereitschaft lokal / Europa / weltweit, Umschalter „Profile | Agenturen & Clubs“.
- **Dashboard:** Trinkgeld-Menü (+ Ziel, Trinkgeld vor erster Nachricht), Mediathek (Uploads, Stream-Aufnahmen, Storys wiederverwenden), Fan-Listen mit Massennachricht/PPV, City-Tours, Sicherheit (Check-in mit Alarm an Vertrauensperson), Blacklist (nur verifizierte Anbieter:innen, moderiert, 12 Monate), Empfehlungsprogramm, Auszahlung nur nach ID-Check.
- **Kundenbereich** (`/konto`): Treue-Level Bronze/Silber/Gold mit Bonus-Tokens, Plus-Mitgliedschaft (werbefrei, Inkognito, Vorabzugang), Übersicht Favoriten · Verlauf · Abos · Bestellungen · Wallet, Kundenprofil für Anfragen.
- Daten: `src/lib/extras.ts`, Schema: `supabase/migrations/0003_engagement.sql`.

**Ehrliche Demo:** Ranglisten, Fan-Listen, Boost-Statistik und Umfrageergebnisse zeigen nur echte Ereignisse aus deinem Browser – es werden keine Zuschauer, Fans oder Stimmen erfunden. Show-Anfragen nimmt nur die Anbieter:in an.

Code: `src/lib/ui.ts` (Pop-up-Stack mit History), `src/components/sheet/Sheet.tsx`, `src/components/sheets/*`.

### Suche im Airbnb-Stil
- Suchleiste oben (Desktop mit vier Feldern, mobil als eine Pille): **Wo? · Was suchst du? · Wann? · Wen?**. Jedes Feld öffnet die Suche direkt beim passenden Schritt.
- **Wo?**: Autovervollständigung für Städte und Länder, auch mit englischen oder anderen Namen (Munich, Vienna, Zurich …), Umlaute egal, Pfeiltasten und Enter, Trefferzahl je Ort.
- **Profiltyp**: Escort, Pornostar (nur mit Darsteller-Nachweis), Kreator:in (Abo/Content/Shop), Videochat. Ein Profil kann mehrere Typen haben (`Profile.kinds`). Auf der Startseite als Reiter, in der Suche unter „Was suchst du?“, auf jeder Profilkarte und im Profil sichtbar.
- **Was?**: Rubriken (Escort, Begleitung, Travel, Sugar, Live, Content & Shop, Agenturen & Clubs) mit Trefferzahl.
- **Wann?**: Jederzeit, Heute, Morgen, Wochenende oder ein Datum, geprüft gegen den Kalender der Anbieter:innen.
- **Wen?**: Geschlecht, Alter, Name oder Stichwort mit Namensvorschlägen.
- Der Knopf unten zeigt live, wie viele Profile die Auswahl ergibt. Logik: `src/lib/search.ts`, `searchMatch()` in `src/lib/filters.ts`.

## Klickbare Vorschau ohne Server

`npm run preview:build` erzeugt `preview/harem24-vorschau.html`: die komplette App als **eine** HTML-Datei (Hash-Routing, API-Aufrufe lokal beantwortet, Demo-Hinweis oben). Mit `-- <datei> --artifact` entsteht eine Variante zum Einbetten in eine bestehende Seite.

## Was Stufe 1 enthält

| Bereich | Route | Inhalt |
|---|---|---|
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

Backend-Anbindung (Supabase-Tabellen für Shop, Abos, Uploads) → echtes Cam-Streaming (LiveKit) → Auszahlungen und bezahlte Platzierungen.
