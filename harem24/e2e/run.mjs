#!/usr/bin/env node
/**
 * Alle Browser-Tests nacheinander gegen einen laufenden Server.
 *   npm run build && npm start            (Port 3000)
 *   npm run test:e2e                      (oder E2E_URL=https://… npm run test:e2e)
 * Braucht Playwright mit Chromium (npx playwright install chromium).
 */
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
mkdirSync("e2e/out", { recursive: true });
const suites = [
  ["Dienstleistungen (Desktop)", ["e2e/services.mts"], (o) => !/FEHLER/.test(o) && /JS-Fehler: keine/.test(o)],
  ["Dienstleistungen (Handy)", ["e2e/services.mts", "mobil"], (o) => !/FEHLER/.test(o) && /JS-Fehler: keine/.test(o)],
  ["Neue Funktionen (Verfügbarkeit, Schutz, Extras, Stadtseiten, App)", ["e2e/features.mts"], (o) => !/FEHLER/.test(o) && /JS-Fehler: keine/.test(o)],
  ["Anmeldung, Sperre, Zwei-Faktor", ["e2e/auth.mts"], (o) => /errors \[\]/.test(o) && /idle → .*abgemeldet=inaktiv/.test(o)],
  ["Datenschutz: Export & Löschung", ["e2e/privacy.mts"], (o) => /errors \[\]/.test(o) && /Passwort-Hash\? false/.test(o)],
  ["Alle Seiten, Links & Knöpfe", ["e2e/crawl.mts"], (o) => /Keine Probleme gefunden/.test(o)],
  ["Überlappungen 320–1440 px", ["e2e/overlap.mts"], (o) => /^0 Befunde/m.test(o) && /Fehler: keine/.test(o)],
];
let failed = 0;
for (const [name, args, ok] of suites) {
  const t = Date.now();
  const r = spawnSync(process.execPath, ["--no-warnings", ...args], { encoding: "utf8", env: process.env, timeout: 20 * 60_000 });
  const out = (r.stdout ?? "") + (r.stderr ?? "");
  const pass = r.status === 0 && ok(out);
  if (!pass) failed++;
  console.log(`${pass ? "✓" : "✖"} ${name} (${Math.round((Date.now() - t) / 1000)} s)`);
  if (!pass) console.log(out.split("\n").filter((l) => l.trim()).slice(-25).map((l) => "    " + l).join("\n"));
}
console.log(failed ? `\n${failed} Testreihe(n) fehlgeschlagen` : "\nAlle Testreihen bestanden");
process.exit(failed ? 1 : 0);
