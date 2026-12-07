/* Testskript: Playwright-Objekte und Store-Zustand sind hier bewusst lose typisiert */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
/** Neue Funktionen: Verfügbarkeit, Vertrauen, Geo-Blocking, Abzock-Schutz, Limit, gespeicherte Suchen, Show-Extras, Aktionen, Kampagnen */
const B = process.env.E2E_URL ?? 'http://localhost:3000'; const D = '[role=dialog]';
const b = await chromium.launch();
const results: string[] = []; const errors: string[] = [];
const step = async (name: string, fn: () => Promise<string | void>) => {
  try { const r = await fn(); results.push(`OK     ${name}${r ? ' – ' + r : ''}`); } catch (e) { results.push(`FEHLER ${name}: ${(e as Error).message.split('\n')[0].slice(0, 160)}`); }
};
const check = (c: boolean, m: string) => { if (!c) throw new Error(m); };
const newUser = async (city: string, name: string, provider = false) => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route('https://api.pwnedpasswords.com/**', (r: { fulfill: (o: object) => void }) => r.fulfill({ body: '' }));
  const p = await ctx.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', (e: Error) => errors.push(e.message)); p.on('dialog', (d: { accept: () => void }) => d.accept());
  await p.goto(B); await p.click('text=Alter jetzt verifizieren'); await p.waitForTimeout(1500);
  await p.goto(B + (provider ? '/registrieren?rolle=anbieter' : '/registrieren'));
  if (provider) await p.click('button[aria-pressed]:has-text("Entdecken")');
  await p.fill('#u', name); await p.fill('#e', `${name}@example.com`); await p.fill('#p', 'Sommer-Regen-Kaffee-42'); await p.fill('#b', '1990-01-01');
  await p.selectOption('#c', city);
  await p.locator('main input[type=checkbox]').first().check({ force: true }); await p.click('text=Konto erstellen'); await p.waitForTimeout(1500);
  await p.evaluate(() => { const k = 'harem24-demo'; const x = JSON.parse(localStorage.getItem(k)!); x.state.balance = 3000; x.state.session.remember = true; x.state.user.verification = 'approved'; localStorage.setItem(k, JSON.stringify(x)); });
  await p.goto(B); await p.waitForTimeout(500);
  return p;
};
const st = (p: any) => p.evaluate(() => JSON.parse(localStorage.getItem('harem24-demo')!).state);
const count = async (p: any) => Number(((await p.locator('main').innerText()).match(/(\d+) Profile/) ?? [])[1]);

const p = await newUser('Berlin', 'tester');
await step('Schnellfilter „Jetzt verfügbar“', async () => {
  await p.click('button[aria-pressed]:has-text("Jetzt verfügbar")'); await p.waitForTimeout(300);
  const n = await count(p); check(n === 5, `erwartet 5, gefunden ${n}`);
  check(await p.locator('main a[href^="/profil/"] >> text=Jetzt verfügbar').count() > 0, 'Kachel-Abzeichen fehlt');
  await p.click('button[aria-pressed]:has-text("Jetzt verfügbar")'); return `${n} Profile`;
});
await step('Vertrauens-Infos im Profil', async () => {
  await p.goto(B + '/profil/nadia-berlin'); await p.waitForTimeout(600);
  const t = await p.locator(`${D} [aria-label="Vertrauen & Verfügbarkeit"]`).innerText();
  check(/Fotos echt · geprüft am/.test(t) && /antwortet meist/.test(t) && /Treffen/.test(t) && /\d\d:\d\d–\d\d:\d\d/.test(t), t.slice(0, 120));
  check(await p.locator(`${D} >> text=/Jetzt verfügbar bis/`).count() === 1, 'Verfügbar-Chip fehlt');
});
await step('Merkmale-Filter & Paare', async () => {
  await p.goto(B); await p.click('main button[aria-label="Filter"]'); await p.waitForTimeout(400);
  check(await p.locator(`${D} >> text=Merkmale`).count() > 0, 'Gruppe Merkmale fehlt'); await p.keyboard.press('Escape');
  await p.goto(B); await p.click('[role=search] button >> nth=3'); await p.click(`${D} button:text-is("Paare")`); await p.locator(`${D} .btn-primary`).click(); await p.waitForTimeout(400);
  const n = await count(p); check(n === 1, `Paare: ${n}`); await p.click('text=Zurücksetzen'); return 'Lea & Tom gefunden';
});
await step('Suche speichern', async () => {
  await p.click('[role=search] button >> nth=0'); await p.fill('#search-place', 'ham'); await p.keyboard.press('Enter');
  await p.click(`${D} button:has-text("Suche speichern")`); await p.waitForTimeout(200); await p.keyboard.press('Escape');
  await p.goto(B + '/konto'); await p.waitForTimeout(400);
  check(await p.locator('#suchen li').count() === 1, 'nicht im Konto'); return (await p.locator('#suchen li b').innerText());
});
await step('Abzock-Schutz im Chat', async () => {
  await p.goto(B + '/profil/mila-hamburg'); await p.waitForTimeout(500); await p.getByRole('tab', { name: 'Chat', exact: true }).click(); await p.waitForTimeout(400);
  const box = p.locator(`${D} input[placeholder="Nachricht schreiben …"]`);
  await box.fill('Kann ich per Vorkasse über PayPal Freunde zahlen?'); await p.locator(`${D} button[aria-label="Senden"]`).click(); await p.waitForTimeout(200);
  check(await p.locator(`${D} [role=alert]:has-text("Nicht gesendet")`).count() === 1, 'Zahlung nicht blockiert');
  const n0 = (await st(p)).conversations.find((c: any) => c.profileId === 'p2')?.messages.filter((m: any) => m.from === 'me').length ?? 0;
  await box.fill('Schreib mir gern auf WhatsApp'); await p.locator(`${D} button[aria-label="Senden"]`).click(); await p.waitForTimeout(200);
  check(await p.locator(`${D} [role=alert]:has-text("Kurz prüfen")`).count() === 1, 'keine Warnung');
  await p.click(`${D} button:has-text("trotzdem senden")`); await p.locator(`${D} button[aria-label="Senden"]`).click(); await p.waitForTimeout(300);
  const n1 = (await st(p)).conversations.find((c: any) => c.profileId === 'p2')?.messages.filter((m: any) => m.from === 'me').length ?? 0;
  check(n1 === n0 + 1, `nach Bestätigung nicht gesendet (${n0}→${n1})`);
});
await step('Abo-Aktion −30 %', async () => {
  const b0 = (await st(p)).balance;
  await p.goto(B + '/profil/mila-hamburg'); await p.waitForTimeout(500); await p.locator(`${D} button:has-text("Abo")`).last().click(); await p.waitForTimeout(300);
  check(await p.locator(`${D} >> text=/−30 %/`).count() > 0, 'Aktion nicht angezeigt');
  await p.locator(`${D} button:has-text("1 Monat")`).click(); await p.locator(`${D} button:has-text("abonnieren")`).last().click(); await p.waitForTimeout(400);
  return `${b0 - (await st(p)).balance} Tokens statt ${Math.round(14.99 * 10)}`;
});
await step('Sneak Peek & Snapshot', async () => {
  await p.goto(B + '/profil/jasmin-dusseldorf'); await p.waitForTimeout(500); await p.click(`${D} [role=tab]:has-text("Videochat")`); await p.click('text=Live-Show betreten'); await p.waitForTimeout(600);
  check(await p.locator('text=/ist in einer Private Show/').count() === 1, 'Private-Hinweis fehlt');
  await p.click('button:has-text("Sneak Peek ·")'); await p.waitForTimeout(700);
  check(await p.locator('text=/Sneak Peek · noch \\d+ Sek/').count() === 1, 'Countdown fehlt');
  await p.click('button[title^="Snapshot"]'); await p.waitForTimeout(400);
  check((await st(p)).snapshots.length === 1, 'Snapshot fehlt');
  await p.waitForTimeout(10500); check(await p.locator('text=/ist in einer Private Show/').count() === 1, 'Peek endet nicht');
  return 'Peek 10 s, Snapshot gekauft';
});
await step('Ausgabenlimit', async () => {
  await p.goto(B + '/konto'); await p.fill('#ausgabenlimit input', '50'); await p.click('#ausgabenlimit button:has-text("setzen")'); await p.waitForTimeout(200);
  await p.goto(B + '/profil/valentina-berlin'); await p.waitForTimeout(500);
  const b0 = (await st(p)).balance;
  await p.locator(`${D} button[aria-label="Trinkgeld geben"]`).first().click(); await p.waitForTimeout(300); await p.locator(`${D} button:has-text("Tokens senden")`).last().click(); await p.waitForTimeout(600);
  check((await st(p)).balance === b0, 'trotz Limit abgebucht');
  check(await p.locator('[role=alert]:has-text("Monatslimit")').count() === 1, 'kein Hinweis');
  await p.goto(B + '/konto'); await p.click('#ausgabenlimit button:has-text("Aufheben")'); await p.waitForTimeout(200);
  check((await st(p)).spendLimit === 50 && !!(await st(p)).spendLimitPending, 'Aufheben wirkte sofort');
  return 'blockiert, Aufheben erst nach 24 h';
});
const pv = await newUser('München', 'muenchen', true);
await step('Geo-Blocking', async () => {
  const n = await count(pv); check(await pv.locator('main a[href="/profil/noah-berlin"]').count() === 0, 'Noah sichtbar');
  await pv.goto(B + '/profil/noah-berlin'); await pv.waitForTimeout(500);
  check(await pv.locator('text=Profil nicht verfügbar').count() === 1, 'Direktlink zeigt Profil'); return `${n} Profile, Noah ausgeblendet`;
});
await step('Anbieterin: Verfügbarkeit & Übersicht', async () => {
  await pv.goto(B + '/anbieter'); await pv.click('main button:has-text("Verfügbarkeit")'); await pv.waitForTimeout(400);
  await pv.click(`${D} button[role=switch][aria-label="Jetzt verfügbar"]`); await pv.waitForTimeout(200); await pv.keyboard.press('Escape'); await pv.waitForTimeout(300);
  check(/Verfügbar/.test(await pv.locator('section[aria-label="Auf einen Blick"]').innerText()), 'Status nicht „Verfügbar“');
});
await step('Kampagnen-Link zählt Klicks', async () => {
  await pv.goto(B + '/anbieter'); await pv.click('main button:has-text("Aktionen & Links")'); await pv.waitForTimeout(400);
  await pv.fill(`${D} input[aria-label="Name der Kampagne"]`, 'Instagram Bio'); await pv.click(`${D} button:has-text("Link")`); await pv.waitForTimeout(200);
  const url = await pv.locator(`${D} code`).first().innerText();
  const tab = await pv.context().newPage(); await tab.goto(url); await tab.waitForTimeout(1200); await tab.close();
  await pv.reload(); await pv.waitForTimeout(500);
  const c = (await st(pv)).provider.campaigns[0]; check(c.clicks === 1, `Klicks ${c.clicks}`); return url.replace(B, '');
});
await step('Statistik & Schutz-Fenster', async () => {
  for (const t of ['Statistik', 'Privatsphäre & Schutz']) { await pv.goto(B + '/anbieter'); await pv.click(`main button:has-text("${t}")`); await pv.waitForTimeout(400); check(await pv.locator(`${D} h2, ${D} h3`).count() > 0, t); }
});
await step('Stadtseite ohne & mit Altersprüfung', async () => {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const q = await ctx.newPage(); q.on('pageerror', (e: Error) => errors.push(e.message));
  await q.goto(B + '/stadt/hamburg'); await q.waitForTimeout(800);
  check(await q.locator('h1:has-text("Hamburg")').count() === 1, 'Überschrift fehlt');
  check(await q.locator('text=Alter jetzt verifizieren').count() === 0, 'Altersabfrage blockiert Stadtseite');
  check(await q.locator('main a[href^="/profil/"]').count() === 0, 'Profile vor Altersprüfung sichtbar');
  await q.click('text=/Profile in Hamburg ansehen/'); await q.waitForTimeout(500); await q.click('text=Alter jetzt verifizieren'); await q.waitForTimeout(1500);
  await q.goto(B + '/stadt/hamburg'); await q.waitForTimeout(800);
  const n = await q.locator('main a[href^="/profil/"]').count(); check(n > 0, 'keine Profile nach Altersprüfung');
  await ctx.close(); return `${n} Profile nach Altersprüfung`;
});
await step('App: Service Worker & offline', async () => {
  const ctx = await b.newContext({ viewport: { width: 400, height: 800 } }); const q = await ctx.newPage();
  await q.goto(B + '/rechtliches/impressum'); await q.waitForTimeout(1500); await q.reload(); await q.waitForTimeout(800);
  const ok = await q.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()) && !!navigator.serviceWorker.controller);
  check(ok, 'Service Worker nicht aktiv');
  const cached = await q.evaluate(async () => (await (await caches.open('h24-static-v1')).keys()).map((r) => new URL(r.url).pathname));
  check(cached.every((u) => u.startsWith('/_next/static/') || u.startsWith('/icons/')), 'Inhalte im Cache: ' + cached.filter((u) => !u.startsWith('/_next/static/')).join(','));
  await ctx.setOffline(true); await q.goto(B + '/konto').catch(() => {}); await q.waitForTimeout(500);
  const t = await q.locator('body').innerText(); await ctx.close();
  check(/Keine Verbindung/.test(t), 'keine Offline-Seite'); return `${cached.length} statische Dateien im Cache, keine Inhalte`;
});
await step('Wortfilter aus den Grenzen der Anbieterin', async () => {
  await p.goto(B + '/profil/ana-koln'); await p.waitForTimeout(500); await p.getByRole('tab', { name: 'Chat', exact: true }).click(); await p.waitForTimeout(400);
  const box = p.locator(`${D} input[placeholder="Nachricht schreiben …"]`);
  if (!(await box.isEnabled())) return 'übersprungen (Chat kostenpflichtig gesperrt)';
  await box.fill('Geht es auch ohne Gummi?'); await p.locator(`${D} button[aria-label="Senden"]`).click(); await p.waitForTimeout(200);
  check(await p.locator(`${D} [role=alert]:has-text("Nicht gesendet")`).count() === 1, 'nicht blockiert');
});
await step('Buchung: Hinweis außerhalb der Arbeitszeiten', async () => {
  await p.goto(B + '/buchen/leonie-munchen'); await p.waitForTimeout(500);
  await p.locator('button[aria-label$=" frei"]').nth(2).click();
  const opts = await p.locator('main select').filter({ hasText: '23:30' }).locator('option').allInnerTexts();
  check(opts.length === 48, `Uhrzeiten: ${opts.length}`);
  const outside = opts.find((o) => o.includes('außerhalb'))!.split(' ')[0];
  await p.locator('main select').filter({ hasText: '23:30' }).selectOption(outside); await p.waitForTimeout(200);
  check(await p.locator('text=/Außerhalb von Leonies Arbeitszeiten/').count() === 1, 'kein Hinweis'); return `z. B. ${outside} markiert`;
});
await step('Konto-Menü: Abmelden', async () => {
  await p.goto(B); await p.click('header button[aria-label="Konto-Menü"]'); await p.click('header button:has-text("Abmelden")'); await p.waitForTimeout(500);
  check((await st(p)).user === null, 'noch angemeldet');
});
await step('Selfie → Moderation → Siegel in der Profil-Vorschau', async () => {
  await pv.goto(B + '/anbieter'); await pv.click('main button:has-text("Verfügbarkeit")'); await pv.waitForTimeout(300);
  await pv.locator(`${D} input[type=file]`).setInputFiles({ name: 'selfie.png', mimeType: 'image/png', buffer: Buffer.from('89504e470d0a1a0a', 'hex') }); await pv.waitForTimeout(200);
  check(await pv.locator(`${D} >> text=/Eingereicht am/`).count() === 1, 'nicht eingereicht'); await pv.keyboard.press('Escape');
  await pv.goto(B + '/anbieter'); await pv.click('main button:has-text("Profil-Vorschau")'); await pv.waitForTimeout(300);
  check(await pv.locator(`${D} >> text=Fotos noch nicht geprüft`).count() === 1, 'Vorschau zeigt Siegel zu früh'); await pv.keyboard.press('Escape');
  await pv.evaluate(() => { const k = 'harem24-demo'; const x = JSON.parse(localStorage.getItem(k)!); x.state.session.mfa = true; localStorage.setItem(k, JSON.stringify(x)); });
  await pv.goto(B + '/admin/verifizierung'); await pv.waitForTimeout(500); await pv.click('button:has-text("Fotos bestätigen")'); await pv.waitForTimeout(200);
  await pv.goto(B + '/anbieter'); await pv.click('main button:has-text("Profil-Vorschau")'); await pv.waitForTimeout(300);
  check(await pv.locator(`${D} >> text=/Fotos echt · geprüft am/`).count() === 1, 'Siegel fehlt nach Bestätigung');
});
await step('Inhalt hochladen → Moderation gibt frei', async () => {
  await pv.evaluate(() => { const k = 'harem24-demo'; const x = JSON.parse(localStorage.getItem(k)!); x.state.myContent = [{ id: 'c1', kind: 'photo', title: 'Testbild', visibility: 'abo', status: 'in_pruefung', at: new Date().toISOString(), source: 'upload', withCoPerformer: false }]; localStorage.setItem(k, JSON.stringify(x)); });
  await pv.goto(B + '/admin/verifizierung'); await pv.waitForTimeout(500); await pv.click('button:text-is("Freigeben")'); await pv.waitForTimeout(200);
  check((await st(pv)).myContent[0].status === 'freigegeben', 'nicht freigegeben');
});
await step('Warnhinweis: Betroffene sieht Eintrag ohne Melder:in und widerspricht', async () => {
  const k2 = await newUser('Berlin', 'kunde_wh');
  await k2.evaluate(() => { const k = 'harem24-demo'; const x = JSON.parse(localStorage.getItem(k)!); x.state.blacklist = [{ id: 'w1', client: 'kunde_wh', reason: 'Nicht erschienen', details: 'Termin bestätigt und nicht erschienen.', status: 'freigegeben', at: new Date().toISOString() }]; localStorage.setItem(k, JSON.stringify(x)); });
  await k2.goto(B + '/konto'); await k2.waitForTimeout(500);
  check(await k2.locator('text=Warnhinweise über dich').count() === 1, 'Bereich fehlt');
  await k2.click('button:text-is("Widersprechen")'); await k2.fill('textarea[placeholder^="Deine Sicht"]', 'Ich war pünktlich vor Ort.'); await k2.click('button:has-text("Widerspruch absenden")'); await k2.waitForTimeout(200);
  const s2 = await st(k2);
  check(s2.blacklist[0].status === 'widersprochen', 'Status ' + s2.blacklist[0].status);
  check(Object.values(s2.securityLog).flat().some((e: any) => e.kind === 'warning_objection'), 'nicht protokolliert');
  await k2.context().close(); return 'ausgeblendet bis zur Prüfung';
});
await step('Ausweis nur mit Zweck – Zugriff im Protokoll der Anbieterin', async () => {
  await pv.evaluate(() => { const k = 'harem24-demo'; const x = JSON.parse(localStorage.getItem(k)!); x.state.submissions = [{ id: 's1', userId: x.state.user.id, username: x.state.user.username, submittedAt: new Date().toISOString(), state: 'pending', offers: [], emergencyContact: { name: 'L', phone: '1' }, idFront: 'blob:a', idBack: 'blob:b', consents: [] }]; localStorage.setItem(k, JSON.stringify(x)); });
  await pv.goto(B + '/admin/verifizierung'); await pv.waitForTimeout(500);
  check(await pv.locator('img[alt=Ausweis]').count() === 0, 'Ausweis ohne Zweck sichtbar');
  await pv.fill('input[placeholder^="Zweck"]', 'Erstprüfung Ausweis'); await pv.click('button:has-text("Unterlagen ansehen")'); await pv.waitForTimeout(200);
  check(await pv.locator('img[alt=Ausweis]').count() === 2, 'Ausweis nach Freigabe nicht sichtbar');
  const s = await st(pv);
  check((s.securityLog[s.session.accountId] ?? []).some((e: any) => e.kind === 'kyc_viewed'), 'Zugriff nicht protokolliert');
});
console.log(results.join('\n')); console.log('JS-Fehler:', errors.length ? errors : 'keine');
await b.close();
