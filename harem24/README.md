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
npm run dev                  # Entwicklung: http://localhost:3000
```

Im **Demo-Modus** liegen alle Daten im Browser (localStorage). Altersprüfung und Zahlungen werden simuliert.
Alle Profile sind erfundene Demo-Datensätze, als „Demo“ gekennzeichnet und nutzen generierte Platzhalter-Grafiken statt Fotos.

### Betrieb (Produktions-Build)

```bash
npm run check        # Typen, Code-Regeln, Build – muss fehlerfrei durchlaufen
npm start            # eigenständiger Server (.next/standalone), Port über PORT=…
curl localhost:3000/api/health   # {"status":"ok","mode":"demo"|"production"}
```

**Docker** (jeder Server oder Cloud-Anbieter):

```bash
docker build -t harem24 \
  --build-arg NEXT_PUBLIC_DEMO_MODE=false \
  --build-arg NEXT_PUBLIC_SUPABASE_URL=https://xyz.supabase.co \
  --build-arg NEXT_PUBLIC_SUPABASE_ANON_KEY=… .
docker run -p 3000:3000 --env-file .env.production harem24
```

Das Image läuft ohne Root-Rechte und prüft sich per `HEALTHCHECK` selbst. Alternativ lässt sich das Projekt unverändert auf Vercel deployen (Region Frankfurt, `fra1`).

**Startprüfung** (`src/instrumentation.ts`, `src/lib/env.ts`): Mit `NEXT_PUBLIC_DEMO_MODE=false` startet der Server nur, wenn diese Werte gesetzt sind:
- Supabase,
- Altersprüfung (AVS),
- mindestens ein Zahlungsanbieter.

Sonst bricht er mit einer Liste der fehlenden Werte ab. So geht nie eine halb konfigurierte Plattform online.

### Tests

| Befehl | Was geprüft wird |
| --- | --- |
| `npm run test:e2e` | Browser-Tests gegen einen laufenden Server (`E2E_URL`, Standard `http://localhost:3000`), siehe Liste unten |
| `npm run test:e2e` umfasst außerdem | 14 Prüfungen der neuen Funktionen (`e2e/features.mts`) |
| `npm run test:db` | Alle Migrationen in einem lokalen PostgreSQL plus Angriffe auf die Datenbank-Regeln (`PGHOST`, `PGPORT`, `PGUSER`) |

`npm run test:e2e` umfasst:
- **Dienstleistungen** auf Desktop und Handy, jeweils 20 Schritte: Registrierung, Wallet, Suche, Favorit, Trinkgeld, Abo, Shop, Chat, Live-Raum, Buchung mit Anzahlung, Bestätigung, Bewertung, Melden, Story, Anbieter-Bereich, Abmelden.
- **Anmeldung:** Sperre, Zwei-Faktor, Wiederherstellungscodes, Open-Redirect, Inaktivität.
- **Datenschutz:** Export und Löschung.
- **Crawler** über alle Seiten, Links und Knöpfe.
- **Überlappungs-Prüfer** bei 320, 375, 768, 1024 und 1440 px: verdeckte Knöpfe, Überlauf, abgeschnittener Text.

Browser für die Tests: `npx playwright install chromium`.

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

## Funktionen, die andere Plattformen nicht haben

Ergebnis des Vergleichs mit kaufmich, LiveJasmin, OnlyFans und eurogirlsescort.

**Vertrauen statt Werbeversprechen** (`src/lib/trust.ts`):
- **Foto-Echtheit mit Datum:** „Fotos echt · geprüft am 12. Nov.“ nach Abgleich per Live-Selfie, alle 90 Tage zu erneuern. Das Prüfdatum setzt nur die Moderation (Datenbank-Trigger).
- **Antwortzeit** („antwortet meist in ~15 Min.“) und **Zuverlässigkeit** („23 Treffen · keine Absage“). Beides wird aus echten Daten berechnet, nie geschätzt.
- **Arbeitszeiten** pro Wochentag (auch über Mitternacht), mit Hinweis, ob die Person gerade arbeitet.

**Verfügbarkeit:**
- **„Jetzt verfügbar“:** ein Schalter für Anbieterinnen, schaltet sich nach 1 bis 6 Stunden automatisch ab, in der Datenbank auf höchstens 12 Stunden begrenzt.
- Dazu ein Schnellfilter „Jetzt verfügbar“, ein Abzeichen auf der Kachel und eine Benachrichtigung, wenn eine Favoritin verfügbar wird.

**Schutz:**
- **Geo-Blocking:** Anbieterinnen sperren Länder und Städte, etwa die Heimatstadt.
  - In der Datenbank wird das Land per RLS über `cf-ipcountry` durchgesetzt.
  - In der App wird das Profil auch über einen Direktlink nicht angezeigt.
- **Schutz vor Abzocke im Chat** (`src/lib/safety.ts`):
  - Zahlungen außerhalb der Plattform werden blockiert (Vorkasse, IBAN, Paysafecard, Krypto, PayPal Freunde).
  - Bei Kontaktdaten (Telefon, E-Mail, Messenger) erscheint eine Warnung mit Bestätigung.
  - Eingehende Nachrichten mit solchen Inhalten bekommen einen Warnhinweis.
- **Wortfilter** für Anbieterinnen und **Gesicht verbergen** im Live-Stream.
- **Ausgabenlimit pro Monat:** Senken wirkt sofort, Erhöhen erst nach 24 Stunden (Schutz vor Impulskäufen). Durchgesetzt wird es serverseitig in `spend_tokens()`.

**Finden:**
- **Gespeicherte Suchen** mit Benachrichtigung bei neuen Treffern.
- **Paare** und **Divers & Trans** bei der Personensuche.
- **Merkmale-Filter** (Tattoos, Piercings, Nichtraucher:in, Raucher:in).

**Umsatz für Anbieterinnen:**
- **Sneak Peek:** 10 Sekunden in eine laufende Private Show schauen.
- **Snapshot:** Bild aus der Show kaufen, landet im Konto unter Bestellungen.
- **Abo-Aktionen:** Rabatt auf den ersten Monat für Neue, Ehemalige oder alle. Die Abrechnung berechnet den Preis selbst.
- **Kampagnen-Links** mit Zählung von Klicks und Anmeldungen. Zähler lassen sich nur per `track_campaign()` erhöhen.
- **Statistik:** Einnahmen der letzten 8 Wochen, Treffen, Kampagnen, Umwandlung.
- **Live-Aufzeichnung** in die Mediathek, nur mit Zustimmungs-Schalter.

**Wachstum:**
- **Stadtseiten** `/stadt/<stadt>`:
  - Server-gerendert, für Suchmaschinen lesbar.
  - Neutraler Text mit echten Zahlen. Profile erst nach der Altersprüfung (JMStV).
  - `sitemap.xml` und `robots.txt` dazu. Indexierung nur mit `NEXT_PUBLIC_ALLOW_INDEXING=true`.
- **App für den Startbildschirm (PWA):**
  - Manifest und Service Worker, Installieren-Knopf im Konto, Anleitung für iPhone.
  - Gespeichert werden nur Programm- und Design-Dateien, nie Seiten, Profile oder Chats.

Datenbank: `supabase/migrations/0006_trust_availability_growth.sql`. Tests: `supabase/tests/30_trust_limits.sql` und `e2e/features.mts`.

## Sicherheit & Datenschutz

### Anmeldung und Konto
- **Passwörter:** mindestens 10 Zeichen, keine häufigen Passwörter, nichts aus Name oder E-Mail. Neue Passwörter werden gegen bekannte Datenlecks geprüft (Have I Been Pwned, k-Anonymität: nur 5 Hash-Zeichen verlassen das Gerät). Gespeichert wird nur ein Hash: Supabase nutzt bcrypt, der Demo-Modus PBKDF2-SHA-256 mit 310.000 Runden (`src/lib/auth/crypto.ts`).
- **Sperre:** Nach 5 Fehlversuchen ist die Anmeldung 15 Minuten gesperrt, danach jeweils doppelt so lange (max. 24 h). Gleiche Fehlermeldung und gleiche Rechenzeit für unbekannte E-Mails, damit niemand herausfinden kann, welche Konten existieren.
- **Zwei-Faktor (TOTP):** einrichtbar unter Konto → Sicherheit. Funktioniert mit Google Authenticator, Authy oder 1Password und ist gegen die Testwerte aus RFC 6238 geprüft. Dazu gibt es 10 Wiederherstellungscodes, die nur als Hash gespeichert werden und je einmal gültig sind. Für Moderator:innen ist Zwei-Faktor Pflicht (`is_staff()` verlangt `aal2`).
- **Sitzungen:**
  - Ohne „Angemeldet bleiben“ endet die Sitzung nach 30 Minuten Inaktivität und beim Schließen des Browsers.
  - Mit „Angemeldet bleiben“ muss man sich spätestens nach 30 Tagen neu anmelden.
  - Eine Abmeldung gilt für alle Tabs. „Überall abmelden“ beendet alle Sitzungen.
  - Nach einer Passwortänderung werden die anderen Geräte abgemeldet.
- **Anmelde-Verlauf:** Konto → Sicherheit zeigt Anmeldungen, Fehlversuche, Sperren und 2FA-Änderungen.
- **Getrennte Daten pro Konto:** Beim Abmelden verschwinden Favoriten, Chats, Wallet und Buchungen aus der Ansicht. Die nächste Person am Gerät sieht nichts davon.
- **Kein Open Redirect:** `?next=` akzeptiert nur interne Pfade (`safeNext`).

### Server
- **`src/middleware.ts`** (mit Supabase): private Seiten nur mit gültiger Sitzung, die beim Auth-Server geprüft wird (`getUser`). Wer Zwei-Faktor eingerichtet hat, muss den Code eingegeben haben. `/admin` sehen nur Staff-Konten, alle anderen bekommen 404.
- **Header** (`next.config.ts`): Content-Security-Policy, HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer- und Permissions-Policy. Private Seiten haben `no-store` und `noindex`.
- **API** (`src/lib/server/guard.ts`):
  - Same-Origin-Prüfung gegen CSRF.
  - Rate-Limit pro IP.
  - Größenlimit für Anfragen.
  - Mit Supabase ist eine Anmeldung Pflicht.
- **Zahlungs-Webhook:**
  - Verotel: SHA-256-Signatur.
  - CCBill: Absender-IP.
  - Segpay: HMAC.
  - Die Gutschrift erfolgt nur über `credit_order()` mit Service-Role und ist idempotent. Beträge kommen immer aus der gespeicherten Bestellung, nie aus dem Webhook.

### Datenbank (`supabase/migrations/0004_security.sql`, `0005_lock_privileged_columns.sql`)
- `handle_new_user`: Ein Konto entsteht bei der Registrierung. Rollen sind auf kunde/anbieter begrenzt, es gibt nie Staff-Rechte über die Registrierung. Unter 18 wird von der Datenbank abgelehnt.
- **Geschützte Felder per Trigger:**
  - Konto: Altersprüfung, Premium, Geburtsdatum.
  - Anbieterprofil: Verifiziert, VIP, Top-Platzierung.
  - Status von Meldungen und Warnliste.
- **Bewertungen** nur mit eigener, abgeschlossener Buchung. Das Siegel „verifizierte Buchung“ setzt die Datenbank.
- **Buchungen** nur mit einer Anzahlungs-Freigabe, die der Server nach der echten Pre-Auth einträgt. Jede Freigabe ist einmal gültig.
- **DSGVO:**
  - `export_my_data()` liefert die Auskunft nach Art. 15/20.
  - `delete_my_account()` erfüllt Art. 17: Es löscht persönliche Daten, anonymisiert das Konto und sperrt den Login. Belege bleiben anonymisiert wegen § 147 AO.
  - `security_events` ist das Sicherheitsprotokoll.
- **Vollständige Auskunft und Löschung (`0007_privacy_completeness.sql`):**
  - Auskunft und Löschung erfassen auch gespeicherte Suchen, Ausgabenlimit, Kampagnen, Abo-Aktionen, Notfallkontakt, Sicherheits-Check-ins, Anzahlungs-Freigaben, eigene Warnhinweis-Meldungen und das Sicherheitsprotokoll.
  - Warnhinweise **über** eine Person erscheinen in ihrer Auskunft ohne Melder:in.
  - `purge_expired_data()` (täglich per pg_cron): Sicherheitsprotokoll nach 12 Monaten, abgelaufene Warnhinweise, Echtheits-Selfies nach 30 Tagen.
- **Datenschutz für Anbieter:innen (`0008_provider_privacy.sql`):**
  - **Private Profilspalten** (Notfallkontakt, genauer Standort, Geo-Sperren, Sperrwörter, Selfie-Datum, Gesicht verpixeln) sind per Spaltenrecht für andere nicht lesbar. Die Anbieterin liest sie über `my_provider_private()`.
  - **Warnliste:** Andere Anbieter:innen sehen nur Inhalte (`warnings_about`), nie die Melder:in. Betroffene sehen Einträge über sich (`warnings_about_me`) und können widersprechen (`object_to_warning`). Ein Eintrag mit Widerspruch ist sofort ausgeblendet.
  - **KYC:** Der Lesezugriff auf den Bucket ist gesperrt. Dateien gibt es nur über `/api/admin/kyc-file` → `log_kyc_access` (Staff, 2FA, Zweck, Protokoll) → signierte URL mit 60 s Gültigkeit. Die Anbieterin sieht die Zugriffe in ihrer Auskunft.
  - `purge_kyc_documents(frist)`: Unterlagen gelöschter oder abgelehnter Konten. **Die Frist legt die Rechtsberatung fest.**
- **Funktionsrechte (`0009_function_privileges.sql`):**
  - Der Kampagnenzähler läuft nur serverseitig.
  - Trigger- und Auszahlungsfunktionen sind nicht als RPC aufrufbar.
- **Tests:** `supabase/tests/run.sh` spielt alle Migrationen in ein lokales PostgreSQL ein und probiert die Angriffe durch:
  - Selbst-Verifizierung, Fake-Bewertung, Buchung ohne Zahlung, fremde Daten lesen, Staff ohne 2FA, doppelter Webhook.
  - Private Anbieterdaten lesen, Melder:in herausfinden, KYC ohne Rechte und Löschfristen (`40_…`, `50_…`).

> **Befund beim Test:** In `0001_init.sql` sollte `revoke update (age_verified_at …)` verhindern, dass sich Nutzer:innen selbst als altersgeprüft oder als verifizierte Anbieter:in markieren. Das wirkt in Supabase nicht, weil `authenticated` Rechte auf ganze Tabellen hat. `0005` behebt das per Trigger. Die Tests prüfen es.

### Datenschutz in der App
- Konto → **Privatsphäre & Daten:** Online-Status und „Zuletzt gesehen“ verbergen, Anbieterprofil nicht in Suchmaschinen anzeigen.
- **Daten herunterladen** (JSON, ohne Passwort-Hash und 2FA-Schlüssel) und **Konto löschen**. Beides erfordert eine Bestätigung mit dem Passwort.
- **Warnhinweise über dich** (Kund:innen): Einträge einsehen und widersprechen, ohne dass die Melder:in angezeigt wird.
- **Moderation:** Ausweis und Selfie-Video erst nach Angabe eines Zwecks. Jeder Zugriff erscheint im Sicherheitsprotokoll der Anbieterin.
- **Kampagnen-Links** zählen ohne Cookie und ohne Speicher auf dem Gerät.
- **Fußzeile auf jeder Seite** und auf der Altersabfrage: Impressum, Datenschutz, AGB, Jugendschutz, Sicherheit, Cookies & Speicher.
- **Kein Tracking:** keine Analyse- und keine Werbe-Cookies. Schriftarten liegen auf dem eigenen Server. Darum ist kein Cookie-Banner nötig (§ 25 Abs. 2 TDDDG).

## Vor dem Livebetrieb offen (Checkliste)

**Technik:**
1. **Supabase-Projekt (Region EU) anlegen,** Migrationen 0001–0009 einspielen und `.env` setzen. Dann prüfen, dass die Middleware greift.
2. **In Supabase Auth einschalten:**
   - E-Mail-Bestätigung.
   - „Leaked password protection“.
   - TOTP-MFA.
   - „Secure password change“.
   - CAPTCHA (hCaptcha oder Turnstile) für Registrierung und Login.
   - Rate-Limits prüfen.
   - Eigener SMTP-Versand (z. B. Postmark, EU).
3. **Den Demo-Store (`src/lib/store.ts`) durch Supabase-Abfragen und Realtime ersetzen.** Das Schema ist vorbereitet. Erst danach liegen Chats, Wallet und Buchungen wirklich auf dem Server statt im Browser.
4. **Pre-Auth der Anzahlung:**
   - `api/bookings/deposit` ruft den Zahlungsanbieter auf und schreibt `deposit_authorizations`.
   - Checkout-Links in `api/payments/checkout` anlegen.
5. **AVS-Anbieter (KJM-anerkannt) anbinden:** Start-Route und Webhook setzen `age_verified_at` mit Service-Role.
6. **Rate-Limit verteilen:** Bei mehreren Server-Instanzen statt Speicher Upstash/Redis verwenden.
7. **Streaming (LiveKit) mit Token-Ausgabe pro Raum** und serverseitige Wasserzeichen für Bilder und Videos.
8. **Cron-Jobs** per pg_cron: `sweep_bookings`, `sweep_safety_checkins`, `purge_expired_data` (täglich) und `purge_kyc_documents('<Frist>')`. Dazu ein Storage-Job, der KYC-Dateien ohne Verweis löscht.
9. **Externer Penetrationstest vor dem Start,** danach regelmäßig. Dazu Dependabot/`npm audit` in CI.

**Recht & Organisation:**
1. **Rechtstexte anwaltlich erstellen lassen:** Impressum, AGB, Datenschutzerklärung. Für die Datenschutzerklärung liegt ein technischer Entwurf vor.
2. **Benennungen:** Datenschutzbeauftragte:r (Art. 37 DSGVO) und Jugendschutzbeauftragte:r (§ 7 JMStV).
3. **Datenschutz-Folgenabschätzung** (Art. 35 DSGVO, Daten zum Sexualleben), **Verzeichnis der Verarbeitungstätigkeiten** und **AV-Verträge** mit allen Dienstleistern.
4. **Verträge:** Zahlungsanbieter für Erwachseneninhalte und AVS-Vertrag.
5. **Moderation:** Prozess mit Vier-Augen-Prinzip, Notfallkette bei Verdacht auf Zwang oder Minderjährigkeit, Meldewege nach dem DSA (Digital Services Act).

## Nächste Ausbaustufen

Backend-Anbindung (Supabase-Tabellen für Shop, Abos, Uploads) → echtes Cam-Streaming (LiveKit) → Auszahlungen und bezahlte Platzierungen.
