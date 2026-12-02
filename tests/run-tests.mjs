/**
 * Tests de recette automatisés (Playwright).
 *   BASE=http://localhost:4321 node tests/run-tests.mjs            (après `npm run build && npm run preview`)
 *   FORM_BASE=http://127.0.0.1:8090 → teste aussi les formulaires PHP (php -S 127.0.0.1:8090 -t dist)
 * Vérifie : statut HTTP de chaque URL du sitemap, erreurs JavaScript et réseau, débordement horizontal
 * aux 9 largeurs du cahier des charges (+ paysage), liens internes, présence des balises SEO,
 * bascule de langue, recherche, comportement des formulaires en mode démonstration.
 * Rapport JSON écrit dans tests/report.json.
 */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const { chromium } = pw;

const BASE = process.env.BASE || 'http://localhost:4321';
const FORM_BASE = process.env.FORM_BASE || '';
const WIDTHS = [[320, 640], [375, 812], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [2560, 1440], [844, 390], [1024, 1366]];
const report = { base: BASE, date: new Date().toISOString(), pages: [], overflow: [], links: [], seo: [], features: [], failures: 0 };
const fail = (where, msg) => { report.failures++; console.log('✗', where, msg); };

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const sm = await (await fetch(BASE + '/sitemap.xml')).text();
const paths = [...sm.matchAll(/<loc>[^<]*?(\/[^<]*)<\/loc>/g)].map((m) => new URL(m[1], BASE).pathname);
paths.push('/404.html');
console.log(`${paths.length} URL à tester`);

const internal = new Set();
for (const path of paths) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push('js: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/404.html')) errs.push(r.status() + ' ' + r.url()); });
  const res = await page.goto(BASE + path, { waitUntil: 'networkidle' });
  const st = res?.status() ?? 0;
  const seo = await page.evaluate(() => ({
    title: document.title, desc: document.querySelector('meta[name=description]')?.content || '',
    canonical: document.querySelector('link[rel=canonical]')?.href || '', h1: document.querySelectorAll('h1').length,
    hreflang: document.querySelectorAll('link[rel=alternate][hreflang]').length, robots: document.querySelector('meta[name=robots]')?.content || '',
    lang: document.documentElement.lang, imgNoAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
    emptyLinks: [...document.querySelectorAll('a')].filter((a) => !a.getAttribute('href') || a.getAttribute('href') === '#').length,
    links: [...document.querySelectorAll('a[href^="/"]')].map((a) => a.getAttribute('href')),
  }));
  seo.links.forEach((l) => internal.add(l.split('#')[0].split('?')[0]));
  const okStatus = path === '/404.html' ? st === 200 || st === 404 : st === 200;
  if (!okStatus) fail(path, 'HTTP ' + st);
  if (errs.length) fail(path, errs.join(' | '));
  if (path !== '/404.html' && (!seo.desc || !seo.canonical || seo.hreflang < 3)) fail(path, 'SEO incomplet');
  if (seo.h1 !== 1) fail(path, `${seo.h1} h1`);
  if (seo.imgNoAlt || seo.emptyLinks) fail(path, `img sans alt: ${seo.imgNoAlt}, liens vides: ${seo.emptyLinks}`);
  delete seo.links; report.pages.push({ path, status: st, errors: errs, ...seo });
  await ctx.close();
}

// débordement horizontal (pages représentatives × toutes les largeurs)
const sample = paths.filter((p, i) => i % 2 === 0 || /color-lab|produits\/$|magasins\/$|contact|univers\/carrosserie/.test(p));
for (const [w, h] of WIDTHS) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } }); const page = await ctx.newPage();
  for (const path of sample) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(150);
    const ow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (ow > 0) { fail(`${path} @${w}`, `débordement ${ow}px`); report.overflow.push({ path, w, ow }); }
  }
  await ctx.close();
}

// liens internes
for (const l of internal) {
  const r = await fetch(BASE + l, { redirect: 'manual' });
  if (r.status >= 400) { fail('lien', `${l} → ${r.status}`); report.links.push({ l, status: r.status }); }
}

// fonctionnalités
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }); const p = await ctx.newPage();
  // bascule de langue vers la page équivalente
  await p.goto(BASE + '/magasins/bulle/'); const de = await p.getAttribute('a[hreflang="de"], a[lang="de"]', 'href');
  report.features.push({ test: 'langue', ok: de === '/de/filialen/bulle/', got: de }); if (de !== '/de/filialen/bulle/') fail('langue', de);
  // recherche
  await p.goto(BASE + '/'); await p.click('[data-search-open]').catch(() => {}); await p.keyboard.type('fillsport', { delay: 20 });
  await p.waitForTimeout(400); const n = await p.locator('[data-search-results] li').count().catch(() => 0);
  report.features.push({ test: 'recherche', ok: n > 0, results: n }); if (!n) fail('recherche', '0 résultat');
  // filtres catalogue
  await p.goto(BASE + '/produits/?u=sport'); const vis = await p.locator('.prow:visible').count();
  report.features.push({ test: 'filtre catalogue sport', ok: vis === 3, visible: vis }); if (vis !== 3) fail('catalogue', vis);
  // sélection → contact
  await p.goto(BASE + '/produits/fillsport-gold/'); await p.click('[data-select-toggle]'); await p.goto(BASE + '/contact/');
  const sel = await p.locator('[data-sel-list] li').count(); report.features.push({ test: 'sélection transmise', ok: sel === 1 }); if (sel !== 1) fail('sélection', sel);
  await ctx.close();
}
if (FORM_BASE) {
  const ctx = await browser.newContext(); const p = await ctx.newPage();
  await p.goto(FORM_BASE + '/contact/');
  await p.click('button[type=submit]'); const inv = await p.locator('[aria-invalid=true]').count();
  report.features.push({ test: 'validation client', ok: inv >= 4, invalid: inv }); if (inv < 4) fail('validation', inv);
  await p.fill('#c-fn', 'Test'); await p.fill('#c-ln', 'Relief'); await p.fill('#c-em', 'test@example.com'); await p.fill('#c-msg', 'Test automatique');
  await p.check('input[name=consent]'); await p.waitForTimeout(2600); await p.click('button[type=submit]');
  await p.waitForSelector('[data-form-status]:not([hidden])'); const txt = await p.textContent('[data-form-status]');
  const ok = /démonstration|Demoversion|transmise/.test(txt || ''); report.features.push({ test: 'envoi formulaire (serveur PHP)', ok, message: txt }); if (!ok) fail('formulaire', txt);
  await ctx.close();
}
await browser.close();
writeFileSync(new URL('./report.json', import.meta.url), JSON.stringify(report, null, 2));
console.log(report.failures ? `\n${report.failures} problème(s) — voir tests/report.json` : '\nTous les tests sont passés.');
process.exit(report.failures ? 1 : 0);
