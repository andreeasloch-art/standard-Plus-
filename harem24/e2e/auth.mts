import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
import { totp } from '../src/lib/auth/crypto.ts';
const b = await chromium.launch(); const errors = []; const B = process.env.E2E_URL ?? 'http://localhost:3000';
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage();
p.on('pageerror', e => errors.push(e.message));
await ctx.route('https://api.pwnedpasswords.com/**', r => r.fulfill({ body: '' })); // offline im Test
await p.goto(B); await p.waitForTimeout(500); await p.click('text=Alter jetzt verifizieren'); await p.waitForTimeout(1700);
const PW = 'Sommer-Regen-Kaffee-42';
const register = async (u, e) => {
  await p.goto(B + '/registrieren'); await p.fill('#u', u); await p.fill('#e', e); await p.fill('#p', PW); await p.fill('#b', '1990-01-01');
  await p.locator('main input[type=checkbox]').first().check({ force: true }); await p.click('text=Konto erstellen'); await p.waitForURL('**/entdecken');
};
// schwaches Passwort wird abgelehnt
await p.goto(B + '/registrieren'); await p.fill('#u', 'anna'); await p.fill('#e', 'anna@example.com'); await p.fill('#p', 'geheim12345'); await p.fill('#b', '1990-01-01');
await p.locator('main input[type=checkbox]').first().check({ force: true }); await p.click('text=Konto erstellen'); await p.waitForTimeout(300);
console.log('weak pw error:', await p.locator('main').getByText(/Passwort:/).first().innerText().catch(() => 'none'));
await register('anna', 'anna@example.com');
const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('harem24-demo')).state);
let s = await st(); console.log('hash stored, no plaintext:', !!s.accounts[0].pw.hash, !JSON.stringify(s).includes(PW), 'balance', s.balance);
// Anna merkt sich einen Favoriten
await p.evaluate(() => { const k = 'harem24-demo'; const x = JSON.parse(localStorage.getItem(k)); x.state.favorites = ['p1', 'p2']; localStorage.setItem(k, JSON.stringify(x)); });
await p.reload(); await p.waitForTimeout(500);
// Abmelden → Daten weg vom Gerät
await p.goto(B + '/konto'); await p.click('main button:text-is("Abmelden")'); await p.waitForTimeout(400);
s = await st(); console.log('after logout user', s.user, 'favorites', s.favorites, 'vault kept', !!s.vaults[s.accounts[0].id]);
// Zweite Person auf dem Gerät
await register('ben', 'ben@example.com'); s = await st(); console.log('ben sees favorites:', s.favorites, 'balance', s.balance);
await p.goto(B + '/konto'); await p.click('main button:text-is("Abmelden")'); await p.waitForTimeout(300);
// Falsches Passwort ×5 → Sperre
for (let i = 1; i <= 5; i++) {
  await p.goto(B + '/anmelden'); await p.fill('#e', 'anna@example.com'); await p.fill('#p', 'falsch-' + i); await p.click('form button.btn-primary'); await p.waitForTimeout(400);
  console.log('try', i, (await p.locator('p[role=alert]').innerText()).slice(0, 90));
}
// richtiges Passwort während Sperre → trotzdem gesperrt
await p.fill('#p', PW); await p.click('form button.btn-primary'); await p.waitForTimeout(400);
console.log('correct pw while locked:', (await p.locator('p[role=alert]').innerText()).slice(0, 60), 'url', p.url());
// unbekannte E-Mail: gleiche Meldung
await p.fill('#e', 'gibtsnicht@example.com'); await p.fill('#p', 'irgendwas'); await p.click('form button.btn-primary'); await p.waitForTimeout(400);
console.log('unknown email:', await p.locator('p[role=alert]').innerText());
// Sperre im Test aufheben, Anmeldung → Daten zurück
await p.evaluate(() => { const k = 'harem24-demo'; const x = JSON.parse(localStorage.getItem(k)); x.state.authFails = {}; localStorage.setItem(k, JSON.stringify(x)); });
await p.goto(B + '/anmelden'); await p.fill('#e', 'anna@example.com'); await p.fill('#p', PW); await p.click('form button.btn-primary'); await p.waitForURL(B + '/');
s = await st(); console.log('anna back, favorites restored:', s.favorites, 'balance', s.balance);
// Admin ohne 2FA
await p.goto(B + '/admin/verifizierung'); await p.waitForTimeout(400); console.log('admin w/o 2fa:', await p.locator('h1').first().innerText());
// 2FA einrichten
await p.goto(B + '/konto'); await p.click('text=Jetzt einrichten'); await p.waitForTimeout(400);
const secret = await p.locator('[data-testid=totp-secret]').innerText();
await p.screenshot({ path: 'e2e/out/A1-2fa.png', fullPage: false });
await p.fill('#mfa-code', await totp(secret)); await p.click('button:has-text("Bestätigen")'); await p.waitForTimeout(400);
const codes = await p.locator('[data-testid=recovery-codes] li').allInnerTexts(); console.log('recovery codes', codes.length);
await p.click('text=Habe ich gespeichert');
await p.goto(B + '/admin/verifizierung'); await p.waitForTimeout(400); console.log('admin with 2fa:', await p.locator('h1').first().innerText());
// Abmelden, Login braucht jetzt Code
await signout(); 
async function signout() { await p.goto(B + '/konto'); await p.click('main button:text-is("Abmelden")'); await p.waitForTimeout(300); }
await p.goto(B + '/anmelden'); await p.fill('#e', 'anna@example.com'); await p.fill('#p', PW); await p.click('form button.btn-primary'); await p.waitForTimeout(500);
console.log('mfa step:', await p.locator('h1').innerText());
await p.fill('#code', '123456'); await p.click('form button.btn-primary'); await p.waitForTimeout(300); console.log('wrong code:', await p.locator('p[role=alert]').innerText());
await p.fill('#code', await totp(secret)); await p.click('form button.btn-primary'); await p.waitForURL(B + '/'); console.log('logged in with totp');
await signout();
await p.goto(B + '/anmelden'); await p.fill('#e', 'anna@example.com'); await p.fill('#p', PW); await p.click('form button.btn-primary'); await p.waitForTimeout(500);
await p.fill('#code', codes[0]); await p.click('form button.btn-primary'); await p.waitForURL(B + '/'); console.log('logged in with recovery code');
await signout();
await p.goto(B + '/anmelden'); await p.fill('#e', 'anna@example.com'); await p.fill('#p', PW); await p.click('form button.btn-primary'); await p.waitForTimeout(500);
await p.fill('#code', codes[0]); await p.click('form button.btn-primary'); await p.waitForTimeout(400); console.log('reused recovery code:', await p.locator('p[role=alert]').innerText());
await p.fill('#code', await totp(secret)); await p.click('form button.btn-primary'); await p.waitForURL(B + '/');
// Open redirect
await signout();
await p.goto(B + '/anmelden?next=//evil.example.com'); await p.fill('#e', 'anna@example.com'); await p.fill('#p', PW); await p.click('form button.btn-primary'); await p.waitForTimeout(400);
await p.fill('#code', await totp(secret)); await p.click('form button.btn-primary'); await p.waitForTimeout(800); console.log('open redirect blocked, url:', p.url());
// Inaktivität
await p.evaluate(() => { const k = 'harem24-demo'; const x = JSON.parse(localStorage.getItem(k)); x.state.session.lastActive = new Date(Date.now() - 31 * 60000).toISOString(); localStorage.setItem(k, JSON.stringify(x)); });
await p.goto(B + '/konto'); await p.waitForTimeout(1500); console.log('idle →', p.url());
await p.goto(B + '/konto'); await p.waitForTimeout(400); await p.screenshot({ path: 'e2e/out/A2-konto.png', fullPage: true });
console.log('errors', errors); await b.close();
