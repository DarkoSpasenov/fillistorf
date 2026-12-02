/**
 * Mesure de laboratoire (Chromium headless, émulation mobile) : LCP, CLS, poids transféré, nombre de requêtes.
 * Conditions : 4× ralentissement CPU, réseau ~ « 4G lente » (9 Mbit/s, 170 ms RTT). Ne remplace pas les
 * données terrain (CrUX) ni Lighthouse ; à refaire sur le serveur Infomaniak réel.
 *   BASE=http://localhost:4321 node tests/perf.mjs
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require(execSync('npm root -g').toString().trim() + '/playwright'); }
const BASE = process.env.BASE || 'http://localhost:4321';
const PAGES = ['/', '/univers/carrosserie/', '/color-lab/', '/produits/', '/magasins/', '/de/kontakt/'];
const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const rows = [];
for (const path of PAGES) {
  const ctx = await b.newContext({ ...pw.devices['Pixel 7'] }); const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 170, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.addInitScript(() => {
    window.__lcp = 0; window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  let bytes = 0, reqs = 0; p.on('response', async (r) => { reqs++; try { bytes += Number((await r.headerValue('content-length')) || (await r.body()).length); } catch { /* */ } });
  await p.goto(BASE + path, { waitUntil: 'load' }); await p.waitForTimeout(3000);
  // interaction : mesure du délai de traitement d'un clic (approximation de l'INP)
  const inp = await p.evaluate(() => new Promise((res) => {
    const el = document.querySelector('.hdr__burger, button'); if (!el) return res(null);
    const t0 = performance.now(); el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    requestAnimationFrame(() => requestAnimationFrame(() => res(Math.round(performance.now() - t0))));
  }));
  const m = await p.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(3), fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0) }));
  rows.push({ path, ...m, clickToPaint: inp, kB: Math.round(bytes / 1024), reqs });
  await ctx.close();
}
await b.close();
console.table(rows);
console.log(JSON.stringify(rows));
