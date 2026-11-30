import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const B = process.env.E2E_URL ?? 'http://localhost:3000';
const VIEWPORTS = [[320, 640], [375, 812], [768, 1024], [1024, 768], [1440, 900]] as const;
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route('https://api.pwnedpasswords.com/**', r => r.fulfill({ body: '' }));
const p = await ctx.newPage(); p.setDefaultTimeout(5000);
const errs: string[] = []; p.on('pageerror', e => errs.push(e.message));
await p.goto(B); await p.click('text=Alter jetzt verifizieren'); await p.waitForTimeout(1600);
await p.goto(B + '/registrieren?rolle=anbieter'); await p.click('button[aria-pressed]:has-text("Entdecken")');
await p.fill('#u', 'layout'); await p.fill('#e', 'layout@example.com'); await p.fill('#p', 'Sommer-Regen-Kaffee-42'); await p.fill('#b', '1990-01-01');
await p.locator('main input[type=checkbox]').first().check({ force: true }); await p.click('text=Konto erstellen'); await p.waitForTimeout(1500);
// Sitzung „Angemeldet bleiben“, damit der Test nicht abläuft
await p.evaluate(() => { const k = 'harem24-demo'; const x = JSON.parse(localStorage.getItem(k)!); x.state.session.remember = true; x.state.balance = 5000; localStorage.setItem(k, JSON.stringify(x)); });

/** Im Browser: verdeckte Bedienelemente, Überlauf, abgeschnittener Text */
const audit = () => {
  const out: string[] = [];
  const desc = (el: Element | null) => {
    if (!el) return 'nichts';
    const e = el as HTMLElement;
    const t = (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 28);
    return `<${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${t ? ` „${t}“` : ''}>`;
  };
  const W = innerWidth, H = innerHeight;
  const sw = document.scrollingElement!.scrollWidth;
  if (sw > W + 1) {
    const wide = [...document.querySelectorAll<HTMLElement>('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.right > W + 1 && r.width > 0 && getComputedStyle(e).position !== 'fixed'; })
      .filter(e => ![...e.children].some(c => (c as HTMLElement).getBoundingClientRect().right > W + 1)).slice(0, 3).map(desc);
    out.push(`Seite breiter als Bildschirm (${sw}px > ${W}px): ${wide.join(', ')}`);
  }
  const visibleIn = (el: Element, x: number, y: number) => {
    // innerhalb aller scrollenden/abschneidenden Vorfahren sichtbar?
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (/(auto|scroll|hidden|clip)/.test(cs.overflowX + cs.overflowY)) {
        const r = a.getBoundingClientRect();
        if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
      }
    }
    return true;
  };
  const inter = document.querySelectorAll<HTMLElement>('a[href], button, input:not([type=hidden]), select, textarea, [role=tab], [role=switch]');
  for (const el of inter) {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || Number(cs.opacity) === 0 || cs.pointerEvents === 'none') continue;
    const x = Math.min(Math.max(r.left + r.width / 2, 1), W - 1), y = Math.min(Math.max(r.top + r.height / 2, 1), H - 1);
    if (r.right < 0 || r.left > W || r.bottom < 0 || r.top > H) continue; // außerhalb des Bildschirms
    if (!visibleIn(el, x, y)) continue;
    const top = document.elementFromPoint(x, y);
    if (!top || top === el || el.contains(top) || top.contains(el)) continue;
    const lbl = el.closest('label'); if (lbl && (lbl === top || lbl.contains(top))) continue;
    // Element liegt unter einem modalen Hintergrund → gewollt
    if ((top as HTMLElement).closest('[role=presentation], [aria-modal]') && !el.closest('[role=presentation], [aria-modal]')) continue;
    // Elemente einer tieferen Pop-up-Ebene, die von einer höheren überdeckt werden → gewollt
    const layer = (n: Element) => Number((n.closest('[role=presentation]') as HTMLElement | null)?.style.zIndex || 0);
    if (layer(top) > layer(el)) continue;
    // Erst prüfen, ob es nach Scrollen in die Mitte frei ist (z. B. unter fester Navigation)
    const covered = (top as HTMLElement).closest('nav, header, [role=presentation]');
    if (covered && getComputedStyle(covered).position.match(/fixed|sticky/) && !covered.contains(el)) {
      const free = () => { const r2 = el.getBoundingClientRect(); const t2 = document.elementFromPoint(r2.left + r2.width / 2, r2.top + r2.height / 2); return !!t2 && (t2 === el || el.contains(t2) || t2.contains(el)); };
      el.scrollIntoView({ block: 'center' }); let ok = free();
      if (!ok) { window.scrollTo(0, document.scrollingElement!.scrollHeight); ok = free(); } // Seitenende (z. B. Fußzeile)
      window.scrollTo(0, 0);
      if (ok) continue;
    }
    out.push(`verdeckt: ${desc(el)} unter ${desc(top)}`);
  }
  // abgeschnittener Text ohne „…“
  for (const el of document.querySelectorAll<HTMLElement>('main *, [role=dialog] *, header *, nav *')) {
    if (!el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())) continue;
    const cs = getComputedStyle(el);
    if (cs.textOverflow === 'ellipsis' || !/(hidden|clip)/.test(cs.overflowX)) continue;
    if (el.scrollWidth > el.clientWidth + 2) { const r = el.getBoundingClientRect(); if (r.width > 0 && r.top < H) out.push(`Text abgeschnitten: ${desc(el)}`); }
  }
  const logo = document.querySelector('header a[aria-label^="Harem24"]')?.getBoundingClientRect();
  if (logo && logo.width < 60) out.push(`Logo zu schmal (${Math.round(logo.width)}px)`);
  const hdr = document.querySelector('header')?.getBoundingClientRect();
  if (hdr) for (const e of document.querySelectorAll<HTMLElement>('header *')) { const r = e.getBoundingClientRect(); if (r.width && (r.bottom > hdr.bottom + 1 || r.right > W + 1) && getComputedStyle(e).position !== 'absolute' && !e.closest('[role=menu], [role=dialog]')) { out.push(`ragt aus Kopfzeile: ${desc(e)}`); break; } }
  return [...new Set(out)];
};

const findings = new Map<string, string[]>();
const record = async (name: string, vp: readonly [number, number]) => {
  await p.waitForTimeout(350);
  for (const f of await p.evaluate(audit)) { const k = f; const v = findings.get(k) ?? []; v.push(`${name}@${vp[0]}`); findings.set(k, v); }
};
const pages = ['/', '/entdecken', '/konto', '/wallet', '/chat', '/buchungen', '/anbieter', '/verifizierung', '/admin/verifizierung', '/anmelden', '/registrieren', '/passwort-vergessen', '/rechtliches/datenschutz', '/buchen/valentina-berlin', '/profil/valentina-berlin'];
const dlg = '[role=dialog]';
for (const vp of VIEWPORTS) {
  await p.setViewportSize({ width: vp[0], height: vp[1] });
  for (const path of pages) { await p.goto(B + path, { waitUntil: 'networkidle' }); await record(path, vp); }
  // Pop-ups von der Startseite
  const home = async () => { await p.goto(B + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(300); };
  await home(); await p.locator('main a[href^="/profil"]').first().click(); await p.waitForTimeout(600); await record('Profil-Popup', vp);
  const tabs = await p.locator(`${dlg} [role=tab]`).allInnerTexts();
  for (let i = 0; i < tabs.length; i++) { await p.locator(`${dlg} [role=tab]`).nth(i).click(); await p.waitForTimeout(400); await record(`Profil-Tab ${tabs[i].trim()}`, vp); }
  await home(); await p.click(vp[0] < 1024 ? 'nav[aria-label=Navigation] button:has-text("Suche")' : '[role=search] button >> nth=1'); await record('Suche', vp);
  await p.keyboard.press('Escape'); await home(); await p.click('main button[aria-label="Filter"]'); await record('Filter', vp);
  await p.keyboard.press('Escape'); await home(); await p.click('header button[aria-label^="Wallet"]'); await record('Wallet-Popup', vp);
  await p.keyboard.press('Escape'); await home();
  const story = p.locator('main button:has(img), main [aria-label*="Story"]').first();
  if (await story.count()) { await story.click().catch(() => {}); await record('Story', vp); await p.keyboard.press('Escape'); }
}
console.log('Fehler:', errs.length ? errs : 'keine');
const sorted = [...findings.entries()].sort((a, b) => b[1].length - a[1].length);
console.log(`${sorted.length} Befunde`);
for (const [k, v] of sorted) console.log(`• ${k}\n    bei: ${[...new Set(v)].slice(0, 8).join(', ')}${v.length > 8 ? ` (+${v.length - 8})` : ''}`);
await b.close();
