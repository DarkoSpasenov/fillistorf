/**
 * Générateur de textures matière — Fillistorf / Relief
 * ----------------------------------------------------
 * Produit des visuels "matière" 100 % originaux (aucune photographie, aucune source externe)
 * utilisés comme fonds graphiques en attendant les photographies Relief.
 * Ils sont signalés comme visuels graphiques générés (voir MEDIA-LICENSES.md).
 *
 * Usage : npm run textures   (les fichiers sont versionnés dans public/media/matieres/,
 *                             il n'est pas nécessaire de relancer ce script pour compiler)
 */
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(process.cwd(), 'public', 'media', 'matieres');
mkdirSync(OUT, { recursive: true });

// ---------- Bruit de gradient 2D (permutation déterministe)
function makeNoise(seed = 1) {
  const p = new Uint8Array(512);
  const perm = [...Array(256).keys()];
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const grad = (h, x, y) => { const a = (h & 7) * Math.PI / 4; return Math.cos(a) * x + Math.sin(a) * y; };
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const lerp = (a, b, t) => a + (b - a) * t;
  const n2 = (x, y) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x), yf = y - Math.floor(y);
    const u = fade(xf), v = fade(yf);
    const aa = p[p[X] + Y], ab = p[p[X] + Y + 1], ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
    return lerp(lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u), lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u), v);
  };
  const fbm = (x, y, oct = 5, lac = 2.0, gain = 0.5) => {
    let a = 0.5, f = 1, sum = 0;
    for (let i = 0; i < oct; i++) { sum += a * n2(x * f, y * f); f *= lac; a *= gain; }
    return sum;
  };
  return { n2, fbm, rnd };
}

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

async function save(name, w, h, buf, sizes = [w]) {
  for (const size of sizes) {
    const img = sharp(Buffer.from(buf), { raw: { width: w, height: h, channels: 3 } }).resize(size);
    const suffix = size === w ? '' : `-${size}`;
    await img.clone().webp({ quality: 80 }).toFile(join(OUT, `${name}${suffix}.webp`));
    await img.clone().avif({ quality: 52 }).toFile(join(OUT, `${name}${suffix}.avif`));
    if (size === sizes[sizes.length - 1]) await img.clone().jpeg({ quality: 78, mozjpeg: true }).toFile(join(OUT, `${name}${suffix}.jpg`));
  }
  console.log('✓', name);
}

/** Rendu générique : champ de hauteur + couleur -> éclairage (diffus + spéculaire) */
function render(w, h, fn, { light = [-0.45, 0.6, 0.66], spec = 0.6, shin = 60, bump = 2.2, amb = 0.38 } = {}) {
  const H = new Float32Array(w * h);
  const C = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const r = fn(x / w, y / h, x, y);
    H[y * w + x] = r.h;
    C.set(r.c, (y * w + x) * 3);
  }
  const L = (() => { const l = Math.hypot(...light); return light.map((v) => v / l); })();
  const Hv = [L[0], L[1], L[2] + 1]; const hl = Math.hypot(...Hv); const Hn = Hv.map((v) => v / hl);
  const out = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const hx = H[y * w + Math.min(w - 1, x + 1)] - H[y * w + Math.max(0, x - 1)];
    const hy = H[Math.min(h - 1, y + 1) * w + x] - H[Math.max(0, y - 1) * w + x];
    let nx = -hx * bump * w / 400, ny = -hy * bump * w / 400, nz = 1;
    const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    const diff = clamp(nx * L[0] + ny * L[1] + nz * L[2]);
    const sp = Math.pow(clamp(nx * Hn[0] + ny * Hn[1] + nz * Hn[2]), shin) * spec;
    for (let k = 0; k < 3; k++) {
      const v = C[i * 3 + k] * (amb + diff * (1 - amb)) + sp;
      out[i * 3 + k] = Math.round(clamp(Math.pow(v, 1 / 1.05)) * 255);
    }
  }
  return out;
}

// ---------- 1. Peinture liquide (fallback statique du hero)
async function paint() {
  const w = 1920, h = 1080; const N = makeNoise(7);
  const red = hex('#C71928'), cob = hex('#173E98'), och = hex('#EABF38'), car = hex('#141414'), min = hex('#F4F1EA');
  const buf = render(w, h, (u, v) => {
    const x = u * 3.2 * (w / h), y = v * 3.2;
    const qx = N.fbm(x, y, 4), qy = N.fbm(x + 5.2, y + 1.3, 4);
    const rx = N.fbm(x + 3.5 * qx + 1.7, y + 3.5 * qy + 9.2, 4), ry = N.fbm(x + 3.5 * qx + 8.3, y + 3.5 * qy + 2.8, 4);
    const f = N.fbm(x + 3.8 * rx, y + 3.8 * ry, 5);
    let c = car.slice();
    const a = smooth(0.02, 0.09, f), b = smooth(0.12, 0.2, rx + 0.1), d = smooth(0.16, 0.24, ry), e = smooth(0.28, 0.34, f + qx * 0.3);
    c = c.map((cv, k) => mix(cv, red[k], a));
    c = c.map((cv, k) => mix(cv, cob[k], b * (1 - a * 0.6)));
    c = c.map((cv, k) => mix(cv, och[k], d * 0.85));
    c = c.map((cv, k) => mix(cv, min[k], e * 0.9));
    return { h: f * 1.0 + rx * 0.25, c };
  }, { spec: 0.75, shin: 90, bump: 3.2, amb: 0.42 });
  await save('peinture-liquide', w, h, buf, [1920, 960]);
}

// ---------- 2. Béton / enduit minéral (Bâtiment)
async function concrete() {
  const w = 1600, h = 1000; const N = makeNoise(11);
  const base = hex('#CFC9BE');
  const buf = render(w, h, (u, v, px, py) => {
    const x = u * 8 * (w / h), y = v * 8;
    const n = N.fbm(x, y, 6) * 0.6 + N.fbm(x * 6, y * 6, 3) * 0.25;
    const pores = N.n2(px * 0.35, py * 0.35) > 0.42 ? -0.25 : 0;
    const t = 0.92 + n * 0.25;
    return { h: n * 0.5 + pores * 0.2 + N.n2(px * 0.9, py * 0.9) * 0.04, c: base.map((c) => c * t) };
  }, { spec: 0.05, shin: 8, bump: 1.4, light: [-0.7, -0.35, 0.6], amb: 0.5 });
  await save('beton-mineral', w, h, buf, [1600, 800]);
}

// ---------- 3. Acier brossé (Industrie)
async function steel() {
  const w = 1600, h = 1000; const N = makeNoise(23);
  const buf = render(w, h, (u, v, px, py) => {
    const streak = N.n2(px * 0.008, py * 2.2) * 0.5 + N.n2(px * 0.02, py * 0.9) * 0.3 + N.n2(px * 0.004, py * 6) * 0.2;
    const broad = N.fbm(u * 3, v * 3, 3);
    const t = 0.62 + streak * 0.12 + broad * 0.1 + (1 - Math.abs(v - 0.38) * 1.8) * 0.18;
    return { h: streak * 0.4, c: [t * 0.93, t * 0.95, t * 0.98] };
  }, { spec: 0.45, shin: 30, bump: 0.8, light: [0.2, -0.8, 0.55], amb: 0.7 });
  await save('acier-brosse', w, h, buf, [1600, 800]);
}

// ---------- 4. Chêne brut (Bois) — base du comparateur de finitions
async function oak(name, tone, seed) {
  const w = 1600, h = 1000; const N = makeNoise(seed);
  const [l, d] = tone.map(hex);
  const buf = render(w, h, (u, v, px, py) => {
    const warp = N.fbm(u * 2, v * 0.6, 4) * 1.6;
    const ring = (v * 26 + warp * 6 + N.fbm(u * 0.8, v * 4, 3) * 3);
    const r = Math.abs(Math.sin(ring * Math.PI));
    const late = Math.pow(r, 6);
    const fiber = N.n2(px * 0.012, py * 0.9) * 0.5 + 0.5;
    const ray = N.n2(px * 0.05, py * 0.25) > 0.55 ? 0.08 : 0;
    const t = clamp(late * 0.75 + fiber * 0.22 - ray);
    return { h: -late * 0.3 + fiber * 0.15, c: l.map((lc, k) => mix(lc, d[k], t)) };
  }, { spec: 0.08, shin: 12, bump: 1.2, light: [-0.4, -0.5, 0.75], amb: 0.55 });
  await save(name, w, h, buf, [1600, 800]);
}

// ---------- 5. Pigments en poudre (Beaux-arts)
async function pigments() {
  const w = 1600, h = 1000; const N = makeNoise(41);
  const cols = ['#C71928', '#173E98', '#EABF38', '#2F6B3A', '#D9601F', '#F4F1EA'].map(hex);
  const centers = [[0.18, 0.35], [0.45, 0.62], [0.7, 0.3], [0.88, 0.72], [0.3, 0.85], [0.58, 0.12]];
  const buf = render(w, h, (u, v, px, py) => {
    const ar = w / h;
    let best = 1e9, second = 1e9, bi = 0;
    for (let i = 0; i < centers.length; i++) {
      const dx = (u - centers[i][0]) * ar, dy = v - centers[i][1];
      const d = Math.hypot(dx, dy) + N.fbm(u * 5 + i, v * 5, 4) * 0.12;
      if (d < best) { second = best; best = d; bi = i; } else if (d < second) second = d;
    }
    const heap = Math.max(0, 0.32 - best) * 3;
    const grain = N.n2(px * 0.6, py * 0.6) * 0.5 + N.n2(px * 1.7, py * 1.7) * 0.3;
    const edge = smooth(0.0, 0.05, second - best);
    const c = cols[bi].map((cv) => cv * (0.82 + grain * 0.18) * (0.75 + 0.25 * edge));
    return { h: heap + grain * 0.06, c };
  }, { spec: 0.04, shin: 6, bump: 2.6, light: [-0.5, -0.5, 0.7], amb: 0.45 });
  await save('pigments-poudre', w, h, buf, [1600, 800]);
}

// ---------- 6. Gazon tondu vu du ciel (Sport)
async function turf() {
  const w = 1600, h = 1000; const N = makeNoise(53);
  const a = hex('#2E6A36'), b = hex('#3C7F43');
  const buf = render(w, h, (u, v, px, py) => {
    const stripe = Math.floor(u * 12) % 2;
    const blade = N.n2(px * 0.9, py * 0.9) * 0.5 + N.n2(px * 0.3, py * 0.3) * 0.3;
    const patch = N.fbm(u * 4, v * 4, 3) * 0.15;
    const c = (stripe ? a : b).map((cv) => cv * (0.85 + blade * 0.15 + patch));
    return { h: blade * 0.2, c };
  }, { spec: 0.03, shin: 6, bump: 1.0, light: [0.3, -0.6, 0.7], amb: 0.6 });
  await save('gazon', w, h, buf, [1600, 800]);
}

// ---------- 7. Carrosserie métallisée (Carrosserie)
async function carpaint() {
  const w = 1600, h = 1000; const N = makeNoise(61);
  const base = hex('#8E0F1B');
  const buf = render(w, h, (u, v, px, py) => {
    const curve = Math.sin(u * 2.2 + 0.4) * 0.18 + v;
    const band = Math.exp(-Math.pow((curve - 0.42) * 7, 2));
    const band2 = Math.exp(-Math.pow((curve - 0.78) * 14, 2)) * 0.5;
    const flake = N.n2(px * 1.4, py * 1.4) > 0.38 ? 0.25 : 0;
    const t = 0.35 + band * 1.1 + band2 + flake * (0.3 + band);
    return { h: curve * 0.2, c: base.map((c) => clamp(c * t + band * 0.35 + band2 * 0.2)) };
  }, { spec: 0.2, shin: 40, bump: 0.3, amb: 0.85 });
  await save('carrosserie-metal', w, h, buf, [1600, 800]);
}

// ---------- 8. Toile de lin (Beaux-arts / encadrement)
async function canvasTex() {
  const w = 1200, h = 900; const N = makeNoise(71);
  const base = hex('#E8E1D2');
  const buf = render(w, h, (u, v, px, py) => {
    const wx = Math.sin(px * 0.9) * 0.5 + 0.5, wy = Math.sin(py * 0.9) * 0.5 + 0.5;
    const weave = ((Math.floor(px / 3.5) + Math.floor(py / 3.5)) % 2 ? wx : wy);
    const n = N.fbm(u * 6, v * 6, 4) * 0.1;
    return { h: weave * 0.25 + n, c: base.map((c) => c * (0.9 + weave * 0.08 + n)) };
  }, { spec: 0.02, shin: 4, bump: 1.6, light: [-0.6, -0.4, 0.7], amb: 0.55 });
  await save('toile-lin', w, h, buf, [1200, 600]);
}

const jobs = { paint, concrete, steel, pigments, turf, carpaint, canvasTex,
  oak: () => oak('bois-chene', ['#D9B98E', '#9C6A3C'], 31),
  walnut: () => oak('bois-noyer', ['#8A5E3E', '#3E2617'], 37) };
const only = process.argv.slice(2);
for (const [k, fn] of Object.entries(jobs)) if (!only.length || only.includes(k)) await fn();
