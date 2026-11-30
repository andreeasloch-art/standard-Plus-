import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const B = process.env.E2E_URL ?? 'http://localhost:3000';
const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
await ctx.route('https://api.pwnedpasswords.com/**', r => r.fulfill({ body: '' }));
const p = await ctx.newPage(); p.setDefaultTimeout(4000);
const problems: string[] = [];
let where = '';
p.on('pageerror', e => problems.push(`[JS-Fehler] ${where}: ${e.message.slice(0, 160)}`));
p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource.*(404)?$/.test(m.text())) problems.push(`[Konsole] ${where}: ${m.text().slice(0, 160)}`); });
p.on('dialog', d => d.dismiss());
await p.goto(B); await p.click('text=Alter jetzt verifizieren'); await p.waitForTimeout(1600);
// Anbieter+Kunde registrieren
await p.goto(B + '/registrieren?rolle=anbieter'); await p.click('button[aria-pressed]:has-text("Entdecken")');
await p.fill('#u', 'crawler'); await p.fill('#e', 'crawler@example.com'); await p.fill('#p', 'Sommer-Regen-Kaffee-42'); await p.fill('#b', '1990-01-01');
await p.locator('main input[type=checkbox]').first().check({ force: true }); await p.click('text=Konto erstellen'); await p.waitForTimeout(1500);
const seen = new Set<string>(); const queue = ['/', '/entdecken', '/konto', '/wallet', '/chat', '/buchungen', '/anbieter', '/anbieter/anfragen', '/verifizierung', '/admin/verifizierung', '/anmelden', '/registrieren', '/passwort-vergessen', '/passwort-neu', '/rechtliches/impressum'];
const SKIP_BTN = /abmelden|löschen|Überall|Konto endgültig|Registrieren|Anmelden|Konto erstellen|Sprache|LIVE|Live gehen|SOS/i;
let clicked = 0;
while (queue.length) {
  const path = queue.shift()!; if (seen.has(path)) continue; seen.add(path); where = path;
  const res = await p.goto(B + path, { waitUntil: 'networkidle' }).catch(() => null);
  if (!res || res.status() >= 400) { problems.push(`[HTTP ${res?.status()}] ${path}`); continue; }
  await p.waitForTimeout(300);
  const body = await p.locator('body').innerText();
  if (/404|not found|nicht gefunden/i.test(body.slice(0, 300))) problems.push(`[404-Inhalt] ${path}`);
  const hrefs: string[] = await p.$$eval('a[href^="/"]', as => as.map(a => (a as HTMLAnchorElement).getAttribute('href')!));
  for (const h of hrefs) { const clean = h.split('#')[0]; if (clean && !seen.has(clean) && !queue.includes(clean) && seen.size + queue.length < 80) queue.push(clean); }
  // jeden sichtbaren Knopf einmal klicken (Seite danach neu laden)
  const labels: string[] = await p.$$eval('main button', bs => bs.filter(b => (b as HTMLElement).offsetParent !== null).map(b => ((b as HTMLElement).innerText || b.getAttribute('aria-label') || '').trim().slice(0, 40)));
  const uniq = [...new Set(labels)].filter(l => l && !SKIP_BTN.test(l)).slice(0, 25);
  for (const label of uniq) {
    where = `${path} → Knopf „${label}“`;
    const btn = p.locator('main button:visible', { hasText: label }).first();
    const alt = p.locator(`main button[aria-label="${label.replace(/"/g, '')}"]:visible`).first();
    const target = (await btn.count().catch(() => 0)) ? btn : alt;
    await target.click({ timeout: 1500 }).catch(() => {});
    clicked++;
    await p.waitForTimeout(200);
    if (!p.url().startsWith(B)) problems.push(`[externer Sprung] ${where} → ${p.url()}`);
    if (p.url() !== B + path) { await p.goto(B + path).catch(() => {}); await p.waitForTimeout(150); }
    else { await p.keyboard.press('Escape').catch(() => {}); await p.waitForTimeout(100); await p.keyboard.press('Escape').catch(() => {}); }
  }
  where = path;
}
console.log('Seiten besucht:', seen.size, '| Knöpfe geklickt:', clicked);
console.log([...seen].join('  '));
console.log(problems.length ? problems.join('\n') : 'Keine Probleme gefunden');
await b.close();
