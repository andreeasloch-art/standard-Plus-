import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
import { readFileSync } from 'fs';
const B = process.env.E2E_URL ?? 'http://localhost:3000'; const PW = 'Sommer-Regen-Kaffee-42';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
await ctx.route('https://api.pwnedpasswords.com/**', r => r.fulfill({ body: '' }));
const p = await ctx.newPage(); const errors: string[] = []; p.on('pageerror', e => errors.push(e.message));
await p.goto(B); await p.click('text=Alter jetzt verifizieren'); await p.waitForTimeout(1600);
await p.goto(B + '/registrieren'); await p.fill('#u', 'dora'); await p.fill('#e', 'dora@example.com'); await p.fill('#p', PW); await p.fill('#b', '1990-01-01');
await p.locator('main input[type=checkbox]').first().check({ force: true }); await p.click('text=Konto erstellen'); await p.waitForURL('**/entdecken');
await p.goto(B + '/konto'); await p.waitForTimeout(400);
// Privatsphäre-Schalter
await p.locator('label:has-text("Online-Status verbergen") input').check(); await p.waitForTimeout(200);
const priv = await p.evaluate(() => JSON.parse(localStorage.getItem('harem24-demo')!).state.user.privacy);
console.log('privacy saved:', JSON.stringify(priv));
// Export mit falschem Passwort
await p.click('text=Meine Daten herunterladen'); await p.fill('#confirm-pw', 'falsch'); await p.click('button:text-is("Herunterladen")'); await p.waitForTimeout(400);
console.log('export wrong pw:', await p.locator('#datenschutz p[role=alert]').innerText());
await p.fill('#confirm-pw', PW);
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button:text-is("Herunterladen")')]);
const file = await dl.path(); const data = JSON.parse(readFileSync(file!, 'utf8'));
console.log('export file:', dl.suggestedFilename(), 'keys:', Object.keys(data).join(','), '| enthält Passwort-Hash?', JSON.stringify(data).includes('"hash"'), '| 2FA-Schlüssel?', JSON.stringify(data).includes('"secret"'));
// Löschen
await p.click('text=Konto löschen'); await p.fill('#confirm-pw', PW); await p.fill('#del-word', 'löschen'); await p.click('text=Konto endgültig löschen'); await p.waitForTimeout(300);
console.log('delete wrong word:', await p.locator('#datenschutz p[role=alert]').innerText());
await p.fill('#del-word', 'LÖSCHEN'); await p.click('text=Konto endgültig löschen'); await p.waitForTimeout(800);
const st = await p.evaluate(() => JSON.parse(localStorage.getItem('harem24-demo')!).state);
console.log('after delete: url', p.url(), '| user', st.user, '| accounts', st.accounts.length, '| vaults', Object.keys(st.vaults).length, '| log', Object.keys(st.securityLog).length);
await p.goto(B + '/anmelden'); await p.fill('#e', 'dora@example.com'); await p.fill('#p', PW); await p.click('form button.btn-primary'); await p.waitForTimeout(400);
console.log('login after delete:', await p.locator('p[role=alert]').innerText());
await p.goto(B + '/rechtliches/datenschutz'); console.log('footer links:', (await p.locator('footer a').allInnerTexts()).join(' | '));
console.log('errors', errors); await b.close();
