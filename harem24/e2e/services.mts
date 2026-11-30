import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium, devices } = require('playwright');
const B = process.env.E2E_URL ?? 'http://localhost:3000'; const D = '[role=dialog]';
const mobile = process.argv[2] === 'mobil';
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const ctx = await b.newContext({ ...(mobile ? devices['iPhone 13'] : { viewport: { width: 1440, height: 900 } }), permissions: ['camera', 'microphone'] });
await ctx.route('https://api.pwnedpasswords.com/**', r => r.fulfill({ body: '' }));
const p = await ctx.newPage(); p.setDefaultTimeout(6000);
const errors: string[] = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && !/translate|favicon/.test(m.text()) && errors.push(m.text().slice(0, 150)));
p.on('dialog', d => d.accept());
const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('harem24-demo')!).state);
const patch = (fn: string) => p.evaluate((f) => { const k = 'harem24-demo'; const x = JSON.parse(localStorage.getItem(k)!); new Function('s', f)(x.state); localStorage.setItem(k, JSON.stringify(x)); }, fn);
const esc = async (n = 1) => { for (let i = 0; i < n; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); } };
const results: string[] = [];
const step = async (name: string, fn: () => Promise<string | void>) => {
  try { const r = await fn(); results.push(`OK     ${name}${r ? ' – ' + r : ''}`); }
  catch (e) { results.push(`FEHLER ${name}: ${(e as Error).message.split('\n')[0].slice(0, 140)}`); await p.screenshot({ path: `e2e/out/SVC-${mobile ? 'm' : 'd'}-${name.replace(/[^a-z]/gi, '')}.png` }); await esc(3); }
};
const check = (cond: boolean, msg: string) => { if (!cond) throw new Error(msg); };

await step('Altersprüfung', async () => { await p.goto(B); await p.click('text=Alter jetzt verifizieren'); await p.waitForTimeout(1600); });
await step('Registrierung', async () => {
  await p.goto(B + '/registrieren'); await p.fill('#u', 'testkunde'); await p.fill('#e', 'kunde@example.com'); await p.fill('#p', 'Sommer-Regen-Kaffee-42'); await p.fill('#b', '1988-04-04');
  await p.locator('main input[type=checkbox]').first().check({ force: true }); await p.click('text=Konto erstellen'); await p.waitForURL('**/entdecken');
  check((await st()).balance === 50, 'Startguthaben fehlt');
});
await step('Wallet aufladen', async () => {
  await p.goto(B); await p.click('header button[aria-label^="Wallet"]'); await p.waitForTimeout(400);
  await p.locator(`${D} button:has-text("575")`).first().click(); await p.waitForTimeout(200);
  await p.locator(`${D} button:has-text("Tokens für")`).click(); await p.waitForTimeout(1500);
  const s = await st(); check(s.balance > 50, `Kontostand unverändert (${s.balance})`); await esc(2); return `${s.balance} Tokens`;
});
await patch('s.balance = 5000');
await p.reload(); await p.waitForTimeout(500);
await step('Suche → Profil', async () => {
  await p.goto(B); await p.click(mobile ? 'nav[aria-label=Navigation] button:has-text("Suche")' : '[role=search] button >> nth=0'); await p.fill('#search-place', 'ber'); await p.keyboard.press('Enter');
  await p.locator(`${D} .btn-primary`).click(); await p.waitForTimeout(500);
  const n = await p.locator('main a[href^="/profil/"]').count(); check(n > 0, 'keine Treffer'); return `${n} Profile in Berlin`;
});
await step('Profil öffnen', async () => { await p.locator('main a[href="/profil/valentina-berlin"]').click(); await p.waitForTimeout(600); check(await p.locator(`${D} [role=tab]`).count() > 4, 'Tabs fehlen'); });
await step('Favorit', async () => { await p.locator(`${D} button[aria-label="Zu Favoriten"]`).first().click(); await p.waitForTimeout(200); check((await st()).favorites.includes('p1'), 'nicht gespeichert'); });
await step('Trinkgeld', async () => {
  const b0 = (await st()).balance; await p.locator(`${D} button[aria-label="Trinkgeld geben"]`).first().click(); await p.waitForTimeout(400);
  await p.locator(`${D} button:has-text("Tokens senden")`).last().click(); await p.waitForTimeout(1500);
  const b1 = (await st()).balance; check(b1 < b0, 'nichts abgebucht'); await esc(); return `${b0 - b1} Tokens`;
});
await step('Abo', async () => {
  await p.goto(B + '/profil/valentina-berlin'); await p.waitForTimeout(500);
  await p.locator(`${D} button:has-text("Abo")`).last().click(); await p.waitForTimeout(400);
  await p.locator(`${D} button:has-text("abonnieren"), ${D} button:has-text("Abo starten"), ${D} button:has-text("Probe-Abo starten")`).last().click(); await p.waitForTimeout(500);
  check((await st()).subscriptions.some((x: { profileId: string }) => x.profileId === 'p1'), 'Abo fehlt'); await esc(2);
});
await step('Shop-Kauf', async () => {
  await p.goto(B + '/profil/valentina-berlin'); await p.waitForTimeout(500); await p.click(`${D} [role=tab]:has-text("Shop")`); await p.waitForTimeout(300);
  await p.locator(`${D} button.group`).first().click(); await p.waitForTimeout(400);
  const o0 = (await st()).orders.length; await p.locator(`${D} button:has-text("Tokens kaufen")`).last().click(); await p.waitForTimeout(600);
  check((await st()).orders.length === o0 + 1, 'keine Bestellung'); await esc(2);
});
await step('Chat-Nachricht', async () => {
  await p.goto(B + '/profil/mila-hamburg'); await p.waitForTimeout(500); await p.getByRole('tab', { name: 'Chat', exact: true }).click(); await p.waitForTimeout(500);
  const box = p.locator(`${D} textarea, ${D} input[placeholder="Nachricht schreiben …"]`).first(); await box.fill('Hallo Mila, schöner Tag heute!'); await p.locator(`${D} button[aria-label="Senden"]`).click(); await p.waitForTimeout(500);
  const conv = (await st()).conversations.find((c: { profileId: string }) => c.profileId === 'p2'); check(!!conv && conv.messages.some((m: { text?: string }) => m.text?.includes('schöner Tag')), 'Nachricht nicht gespeichert'); await esc();
});
await step('Chatliste & Chatseite', async () => {
  await p.goto(B + '/chat'); await p.waitForTimeout(400); const n = await p.locator('main a[href^="/chat/"]').count(); check(n > 0, 'keine Chats');
  await p.locator('main a[href^="/chat/"]').first().click(); await p.waitForTimeout(600); check(/\/chat\//.test(p.url()), 'Chat öffnet nicht');
});
await step('Live-Raum & Private Show', async () => {
  await p.goto(B + '/profil/valentina-berlin'); await p.waitForTimeout(500); await p.click(`${D} [role=tab]:has-text("Videochat")`); await p.click('text=Live-Show betreten'); await p.waitForTimeout(800);
  const r0 = (await st()).showRequests.length; await p.locator(`${D} button:has-text("Private Show")`).last().click(); await p.waitForTimeout(600);
  check((await st()).showRequests.length === r0 + 1, 'Anfrage fehlt'); await esc(3);
});
await step('Buchung mit Anzahlung', async () => {
  await p.goto(B + '/buchen/valentina-berlin'); await p.waitForTimeout(600);
  await p.locator('button[aria-label$=" frei"]').nth(3).click(); await p.fill('#loc', 'Hotel Adlon, Berlin');
  await p.fill('textarea', 'Hallo Valentina, ich würde dich sehr gern zum Dinner treffen. Viele Grüße');
  const boxes = p.locator('main input[type=checkbox]'); for (let i = 0; i < await boxes.count(); i++) await boxes.nth(i).check({ force: true });
  await p.click('text=/Anfrage senden/'); await p.waitForURL('**/buchungen**', { timeout: 8000 });
  const bk = (await st()).bookings; check(bk.length === 1 && bk[0].status === 'requested', 'Buchung fehlt'); return `Anzahlung ${bk[0].deposit ?? bk[0].depositEur ?? '?'} €`;
});
await step('Anbieter bestätigt', async () => {
  await p.goto(B + '/anbieter/anfragen'); await p.waitForTimeout(500); await p.locator('main button:has-text("Bestätigen")').first().click(); await p.waitForTimeout(500);
  check((await st()).bookings[0].status === 'accepted', `Status ${(await st()).bookings[0].status}`);
});
await step('Abschluss & Bewertung', async () => {
  await patch(`const b = s.bookings[0]; const past = new Date(Date.now() - 2 * 864e5).toISOString(); b.start = past; b.startsAt = past; b.end = past; b.endsAt = past;`);
  await p.goto(B + '/buchungen'); await p.waitForTimeout(2500);
  const st1 = (await st()).bookings[0].status; check(st1 === 'completed', `Status ${st1}`);
  await p.click('main button:text-is("vergangen")'); await p.waitForTimeout(300);
  await p.fill('main textarea', 'Sehr pünktlich, herzlich und genau wie beschrieben.'); await p.click('text=Bewertung veröffentlichen'); await p.waitForTimeout(400);
  check((await st()).userReviews.length === 1, 'Bewertung fehlt');
});
await step('Melden', async () => {
  await p.goto(B + '/profil/kim-leipzig'); await p.waitForTimeout(500); await p.locator(`${D} button:has-text("Profil melden")`).click(); await p.waitForTimeout(400);
  await p.locator(`${D} textarea`).last().fill('Testmeldung: Profilbild wirkt nicht echt.').catch(() => {});
  await p.locator("button:text-is(\"Meldung senden\")").click(); await p.waitForTimeout(400);
  check((await st()).reports.length >= 1, 'Meldung fehlt'); await esc(3);
});
await step('Swipe/Entdecken', async () => { await p.goto(B + '/entdecken'); await p.waitForTimeout(800); check(await p.locator(`${D}, main`).count() > 0, 'leer'); });
await step('Story ansehen', async () => {
  await p.goto(B); await p.waitForTimeout(400); await p.locator('main button[aria-label*="Story"]').first().click(); await p.waitForTimeout(700);
  check(await p.locator('[role=dialog][aria-label^="Story von"]').count() === 1, 'Story-Viewer fehlt'); await esc();
});
await step('Anbieter: Live gehen & Inhalte', async () => {
  await p.goto(B + '/anbieter'); await p.waitForTimeout(500); const tiles = await p.locator('main button').count(); check(tiles > 5, 'Dashboard leer'); return `${tiles} Bedienelemente`;
});
await step('Abmelden', async () => { await p.goto(B + '/konto'); await p.click('main button:text-is("Abmelden")'); await p.waitForTimeout(500); check((await st()).user === null, 'noch angemeldet'); });
console.log(`== ${mobile ? 'Handy (iPhone 13)' : 'Desktop 1440'}`); console.log(results.join('\n')); console.log('JS-Fehler:', errors.length ? errors : 'keine');
await b.close();
