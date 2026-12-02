/**
 * Moteur de visualisation de surfaces (Canvas 2D, sans dépendance).
 * Principe : chaque scène possède une « carte de lumière » en niveaux de gris (ombres, lumière
 * de fenêtre, occlusion des angles) calculée une seule fois. La couleur choisie est multipliée
 * par cette carte : la teinte change, la lumière et les ombres restent. Les éléments non peints
 * (sol, fenêtres, mobilier) sont dessinés par-dessus.
 * Les scènes sont des illustrations graphiques ; elles pourront être remplacées par des
 * photographies Relief détourées (image + masque) sans changer l'API.
 */

export type Scene = 'wall' | 'facade' | 'metal' | 'wood';
export type Finish = 'matte' | 'satin' | 'gloss' | 'brushed' | 'painted' | 'texture' | 'oil' | 'stain';
export interface RenderOpts { scene: Scene; color: string; finish?: Finish; compare?: string | null; split?: number; wood?: 'oak' | 'walnut'; rawLeft?: boolean }

const cache = new Map<string, HTMLCanvasElement>();
const images = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string) {
  if (!images.has(src)) images.set(src, new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; }));
  return images.get(src)!;
}
const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

function noiseTile(size = 128, amp = 18, seed = 1) {
  const key = `noise-${size}-${amp}-${seed}`;
  if (cache.has(key)) return cache.get(key)!;
  const c = mk(size, size); const x = c.getContext('2d')!; const d = x.createImageData(size, size);
  let s = seed * 9301;
  for (let i = 0; i < d.data.length; i += 4) { s = (s * 9301 + 49297) % 233280; const v = 128 + (s / 233280 - .5) * amp * 2; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); cache.set(key, c); return c;
}

/* ------------------------------------------------------------------ MUR INTÉRIEUR */
function wallGeometry(w: number, h: number) {
  const floorY = h * .78, ceilY = h * .06, sideX = w * .16;
  return { floorY, ceilY, sideX };
}
function wallShade(w: number, h: number) {
  const key = `wall-shade-${w}x${h}`; if (cache.has(key)) return cache.get(key)!;
  const c = mk(w, h); const x = c.getContext('2d')!; const g = wallGeometry(w, h);
  x.fillStyle = '#E6E6E6'; x.fillRect(0, 0, w, h);
  // mur latéral gauche, plus sombre (lumière rasante)
  let gr = x.createLinearGradient(0, 0, g.sideX, 0); gr.addColorStop(0, '#7A7A7A'); gr.addColorStop(1, '#9C9C9C');
  x.fillStyle = gr; x.beginPath(); x.moveTo(0, 0); x.lineTo(g.sideX, g.ceilY); x.lineTo(g.sideX, g.floorY); x.lineTo(0, h); x.closePath(); x.fill();
  // dégradé vertical du mur du fond (plafond plus sombre, lumière au centre)
  gr = x.createLinearGradient(0, g.ceilY, 0, g.floorY); gr.addColorStop(0, 'rgba(0,0,0,.22)'); gr.addColorStop(.35, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.12)');
  x.fillStyle = gr; x.fillRect(g.sideX, g.ceilY, w - g.sideX, g.floorY - g.ceilY);
  // occlusion dans l'angle
  gr = x.createLinearGradient(g.sideX, 0, g.sideX + w * .12, 0); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(g.sideX, g.ceilY, w * .12, g.floorY - g.ceilY);
  // tache de lumière de fenêtre (parallélogramme flou)
  x.save(); x.filter = `blur(${Math.round(w * .012)}px)`;
  x.fillStyle = 'rgba(255,255,255,.9)';
  x.beginPath(); x.moveTo(w * .52, h * .2); x.lineTo(w * .74, h * .2); x.lineTo(w * .86, h * .74); x.lineTo(w * .64, h * .74); x.closePath(); x.fill();
  x.fillStyle = 'rgba(0,0,0,.18)'; // meneau de la fenêtre
  x.beginPath(); x.moveTo(w * .625, h * .2); x.lineTo(w * .64, h * .2); x.lineTo(w * .76, h * .74); x.lineTo(w * .745, h * .74); x.closePath(); x.fill();
  x.restore();
  // ombre portée du banc
  x.save(); x.filter = `blur(${Math.round(w * .02)}px)`; x.fillStyle = 'rgba(0,0,0,.35)';
  x.fillRect(w * .3, h * .66, w * .3, h * .12); x.restore();
  // légère texture de peinture
  x.globalAlpha = .5; x.globalCompositeOperation = 'overlay'; x.fillStyle = x.createPattern(noiseTile(128, 10, 3), 'repeat')!; x.fillRect(0, 0, w, h);
  cache.set(key, c); return c;
}
function wallOverlay(w: number, h: number, floorImg: HTMLImageElement | null) {
  const key = `wall-over-${w}x${h}-${!!floorImg}`; if (cache.has(key)) return cache.get(key)!;
  const c = mk(w, h); const x = c.getContext('2d')!; const g = wallGeometry(w, h);
  // plafond
  const cg = x.createLinearGradient(0, 0, 0, g.ceilY); cg.addColorStop(0, '#CFCAC0'); cg.addColorStop(1, '#E2DED6'); x.fillStyle = cg; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, g.ceilY); x.lineTo(g.sideX, g.ceilY); x.closePath(); x.fill();
  // sol (chêne) en perspective
  x.save(); x.beginPath(); x.moveTo(0, h); x.lineTo(g.sideX, g.floorY); x.lineTo(w, g.floorY); x.lineTo(w, h); x.closePath(); x.clip();
  if (floorImg) { x.drawImage(floorImg, 0, g.floorY, w, h - g.floorY); }
  else { x.fillStyle = '#B48A5E'; x.fillRect(0, g.floorY, w, h - g.floorY); }
  const fg = x.createLinearGradient(0, g.floorY, 0, h); fg.addColorStop(0, 'rgba(0,0,0,.35)'); fg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = fg; x.fillRect(0, g.floorY, w, h);
  x.save(); x.filter = `blur(${Math.round(w * .015)}px)`; x.fillStyle = 'rgba(255,240,215,.35)'; x.beginPath(); x.moveTo(w * .64, g.floorY); x.lineTo(w * .86, g.floorY); x.lineTo(w * .98, h); x.lineTo(w * .7, h); x.closePath(); x.fill(); x.restore();
  x.restore();
  // plinthes
  x.fillStyle = '#F4F1EA'; x.fillRect(g.sideX, g.floorY - h * .025, w - g.sideX, h * .025);
  x.beginPath(); x.moveTo(0, h - h * .03); x.lineTo(g.sideX, g.floorY - h * .025); x.lineTo(g.sideX, g.floorY); x.lineTo(0, h); x.closePath(); x.fill();
  // banc minimaliste (noir carbone)
  x.fillStyle = '#1B1B1B'; x.fillRect(w * .32, h * .6, w * .26, h * .045);
  x.fillRect(w * .335, h * .645, w * .012, h * .13); x.fillRect(w * .553, h * .645, w * .012, h * .13);
  x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(w * .32, h * .6, w * .26, h * .006);
  // vase et branche (ligne)
  x.fillStyle = '#D4CFC4'; x.fillRect(w * .5, h * .52, w * .03, h * .08);
  x.strokeStyle = '#3A3A3A'; x.lineWidth = Math.max(1, w * .0015); x.beginPath(); x.moveTo(w * .515, h * .52); x.quadraticCurveTo(w * .5, h * .38, w * .47, h * .3); x.stroke();
  cache.set(key, c); return c;
}

/* ------------------------------------------------------------------ FAÇADE */
function facadeGeom(w: number, h: number) {
  const top = h * .1, ground = h * .86;
  const cols = 4, rows = 3; const wx = w * .1, ww = w * .1, wy = top + h * .1, wh = h * .14;
  const gapX = (w * .8 - cols * ww) / (cols - 1), gapY = (ground - wy - h * .04 - rows * wh) / rows;
  const windows: [number, number, number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) windows.push([wx + c2 * (ww + gapX), wy + r * (wh + gapY), ww, wh]);
  return { top, ground, windows };
}
function facadeShade(w: number, h: number) {
  const key = `fac-shade-${w}x${h}`; if (cache.has(key)) return cache.get(key)!;
  const c = mk(w, h); const x = c.getContext('2d')!; const g = facadeGeom(w, h);
  const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#F2F2F2'); gr.addColorStop(1, '#BDBDBD'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
  // ombre de l'avant-toit
  const eg = x.createLinearGradient(0, g.top, 0, g.top + h * .12); eg.addColorStop(0, 'rgba(0,0,0,.45)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = eg; x.fillRect(0, g.top, w, h * .12);
  // ombres portées des tablettes et embrasures (soleil en haut à gauche)
  x.save(); x.filter = `blur(${Math.max(1, Math.round(w * .004))}px)`; x.fillStyle = 'rgba(0,0,0,.32)';
  for (const [wx, wy, ww, wh] of g.windows) { x.fillRect(wx + ww, wy + h * .006, w * .012, wh); x.fillRect(wx + w * .006, wy + wh + h * .012, ww + w * .01, h * .016); }
  x.restore();
  x.globalAlpha = .7; x.globalCompositeOperation = 'overlay'; x.fillStyle = x.createPattern(noiseTile(96, 26, 7), 'repeat')!; x.fillRect(0, 0, w, h);
  cache.set(key, c); return c;
}
function facadeOverlay(w: number, h: number) {
  const key = `fac-over-${w}x${h}`; if (cache.has(key)) return cache.get(key)!;
  const c = mk(w, h); const x = c.getContext('2d')!; const g = facadeGeom(w, h);
  const sky = x.createLinearGradient(0, 0, 0, g.top); sky.addColorStop(0, '#9DB4CC'); sky.addColorStop(1, '#C9D6E2'); x.fillStyle = sky; x.fillRect(0, 0, w, g.top);
  x.fillStyle = '#2A2A2A'; x.fillRect(0, g.top - h * .025, w, h * .03); // avant-toit
  for (const [wx, wy, ww, wh] of g.windows) {
    x.fillStyle = '#F4F1EA'; x.fillRect(wx - w * .006, wy - w * .006, ww + w * .012, wh + w * .012);
    const gl = x.createLinearGradient(wx, wy, wx + ww, wy + wh); gl.addColorStop(0, '#5D7389'); gl.addColorStop(.55, '#26323F'); gl.addColorStop(1, '#3E5166'); x.fillStyle = gl; x.fillRect(wx, wy, ww, wh);
    x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(wx, wy); x.lineTo(wx + ww * .45, wy); x.lineTo(wx, wy + wh * .55); x.closePath(); x.fill();
    x.fillStyle = '#F4F1EA'; x.fillRect(wx + ww / 2 - w * .002, wy, w * .004, wh);
    x.fillStyle = '#D9D4CA'; x.fillRect(wx - w * .01, wy + wh, ww + w * .02, h * .012); // tablette
  }
  x.fillStyle = '#6F6A62'; x.fillRect(0, g.ground, w, h - g.ground);
  x.fillStyle = '#4E4A44'; x.fillRect(0, g.ground, w, h * .012);
  const door = [w * .44, g.ground - h * .2, w * .12, h * .2]; x.fillStyle = '#1B1B1B'; x.fillRect(door[0], door[1], door[2], door[3]);
  x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(door[0] + door[2] * .48, door[1], door[2] * .04, door[3]);
  cache.set(key, c); return c;
}

/* ------------------------------------------------------------------ RENDU */
function paintScene(x: CanvasRenderingContext2D, w: number, h: number, color: string, shade: HTMLCanvasElement, finish: Finish) {
  x.save();
  x.fillStyle = color; x.fillRect(0, 0, w, h);
  x.globalCompositeOperation = 'multiply'; x.drawImage(shade, 0, 0, w, h);
  // la lumière forte éclaircit légèrement la teinte (effet de saturation lumineuse)
  x.globalCompositeOperation = 'soft-light'; x.globalAlpha = .35; x.drawImage(shade, 0, 0, w, h);
  if (finish === 'satin' || finish === 'gloss') {
    x.globalCompositeOperation = 'screen'; x.globalAlpha = finish === 'gloss' ? .5 : .22;
    const s = x.createRadialGradient(w * .7, h * .42, 0, w * .7, h * .42, w * .32); s.addColorStop(0, 'rgba(255,255,255,.9)'); s.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = s; x.fillRect(0, 0, w, h);
  }
  x.restore();
}

async function renderWood(x: CanvasRenderingContext2D, w: number, h: number, o: RenderOpts) {
  const img = await loadImage(`/media/matieres/${o.wood === 'walnut' ? 'bois-noyer' : 'bois-chene'}-800.webp`);
  const drawFinished = (cx: CanvasRenderingContext2D) => {
    cx.drawImage(img, 0, 0, w, h);
    const f = o.finish || 'oil';
    cx.save();
    if (f === 'oil') { cx.globalCompositeOperation = 'multiply'; cx.fillStyle = 'rgba(196,140,70,.38)'; cx.fillRect(0, 0, w, h); cx.globalCompositeOperation = 'overlay'; cx.globalAlpha = .4; cx.drawImage(img, 0, 0, w, h); }
    if (f === 'matte') { cx.globalCompositeOperation = 'multiply'; cx.fillStyle = 'rgba(230,200,160,.25)'; cx.fillRect(0, 0, w, h); }
    if (f === 'satin' || f === 'gloss') {
      cx.globalCompositeOperation = 'multiply'; cx.fillStyle = 'rgba(210,160,100,.3)'; cx.fillRect(0, 0, w, h);
      cx.globalCompositeOperation = 'screen'; cx.globalAlpha = f === 'gloss' ? .75 : .35;
      const g = cx.createLinearGradient(0, h * .1, w, h * .9); g.addColorStop(.38, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.85)'); g.addColorStop(.62, 'rgba(255,255,255,0)'); cx.fillStyle = g; cx.fillRect(0, 0, w, h);
    }
    if (f === 'stain') { cx.globalCompositeOperation = 'multiply'; cx.globalAlpha = .72; cx.fillStyle = o.color; cx.fillRect(0, 0, w, h); cx.globalCompositeOperation = 'overlay'; cx.globalAlpha = .55; cx.drawImage(img, 0, 0, w, h); }
    cx.restore();
  };
  const split = o.split ?? .5;
  const off = mk(w, h); drawFinished(off.getContext('2d')!);
  x.drawImage(img, 0, 0, w, h);
  x.save(); x.beginPath(); x.rect(w * split, 0, w * (1 - split), h); x.clip(); x.drawImage(off, 0, 0); x.restore();
}

async function renderMetal(x: CanvasRenderingContext2D, w: number, h: number, o: RenderOpts) {
  const img = await loadImage('/media/matieres/acier-brosse-800.webp');
  const f = o.finish || 'painted';
  x.save();
  if (f === 'brushed') { x.drawImage(img, 0, 0, w, h); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .25; x.fillStyle = o.color; x.fillRect(0, 0, w, h); }
  else {
    x.fillStyle = o.color; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'multiply'; x.globalAlpha = f === 'texture' ? .9 : .35;
    if (f === 'texture') { x.fillStyle = x.createPattern(noiseTile(64, 60, 11), 'repeat')!; x.fillRect(0, 0, w, h); }
    else x.drawImage(img, 0, 0, w, h);
    const sh = x.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(255,255,255,1)'); sh.addColorStop(1, 'rgba(140,140,140,1)');
    x.globalAlpha = 1; x.fillStyle = sh; x.fillRect(0, 0, w, h);
    if (f === 'satin' || f === 'gloss' || f === 'painted') {
      x.globalCompositeOperation = 'screen'; x.globalAlpha = f === 'gloss' ? .7 : f === 'satin' ? .3 : .45;
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(.18, 'rgba(255,255,255,0)'); g.addColorStop(.28, 'rgba(255,255,255,.9)'); g.addColorStop(.4, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    }
  }
  x.restore();
  // profilé : chanfrein et rivets (lecture "pièce industrielle")
  x.save(); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = Math.max(1, w * .002); x.strokeRect(w * .04, h * .06, w * .92, h * .88);
  x.fillStyle = 'rgba(0,0,0,.35)'; for (const [px, py] of [[.07, .11], [.93, .11], [.07, .89], [.93, .89]]) { x.beginPath(); x.arc(w * px, h * py, w * .008, 0, 7); x.fill(); }
  x.restore();
}

/** Rendu complet d'une scène dans un canvas (dimensionné par l'appelant). */
export async function renderSurface(canvas: HTMLCanvasElement, o: RenderOpts) {
  const w = canvas.width, h = canvas.height; const x = canvas.getContext('2d')!;
  if (o.scene === 'wood') return renderWood(x, w, h, o);
  if (o.scene === 'metal') {
    if (o.compare) {
      const a = mk(w, h), b = mk(w, h);
      await renderMetal(a.getContext('2d')!, w, h, o); await renderMetal(b.getContext('2d')!, w, h, { ...o, color: o.compare });
      return composeSplit(x, a, b, w, h, o.split ?? .5);
    }
    return renderMetal(x, w, h, o);
  }
  let floor: HTMLImageElement | null = null;
  if (o.scene === 'wall') { try { floor = await loadImage('/media/matieres/bois-chene-800.webp'); } catch { floor = null; } }
  const shade = o.scene === 'wall' ? wallShade(w, h) : facadeShade(w, h);
  const over = o.scene === 'wall' ? wallOverlay(w, h, floor) : facadeOverlay(w, h);
  const draw = (cx: CanvasRenderingContext2D, col: string) => { cx.clearRect(0, 0, w, h); paintScene(cx, w, h, col, shade, o.finish || 'matte'); cx.drawImage(over, 0, 0); };
  if (o.compare) {
    const a = mk(w, h), b = mk(w, h); draw(a.getContext('2d')!, o.color); draw(b.getContext('2d')!, o.compare);
    return composeSplit(x, a, b, w, h, o.split ?? .5);
  }
  draw(x, o.color);
}

function composeSplit(x: CanvasRenderingContext2D, a: HTMLCanvasElement, b: HTMLCanvasElement, w: number, h: number, split: number) {
  x.drawImage(a, 0, 0); x.save(); x.beginPath(); x.rect(w * split, 0, w * (1 - split), h); x.clip(); x.drawImage(b, 0, 0); x.restore();
  x.fillStyle = '#FFFFFF'; x.fillRect(w * split - 1, 0, 2, h);
}

/** Dimensionne un canvas sur sa boîte CSS (DPR plafonné). Renvoie true si la taille a changé. */
export function fitCanvas(canvas: HTMLCanvasElement, maxDpr = 2): boolean {
  const r = canvas.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
  if (canvas.width === w && canvas.height === h) return false;
  canvas.width = w; canvas.height = h; return true;
}

/* ------------------------------------------------------------------ Couleur */
export function normHex(v: string): string | null {
  let s = v.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.split('').map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/i.test(s) ? `#${s.toUpperCase()}` : null;
}
export function hexToRgb(h: string) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
export function rgbToHex(r: number, g: number, b: number) { return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase(); }
export function hexToHsl(h: string) {
  const [r, g, b] = hexToRgb(h).map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const l = (mx + mn) / 2;
  let hh = 0, s = 0; const d = mx - mn;
  if (d) { s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; }
  return [Math.round(hh), Math.round(s * 100), Math.round(l * 100)];
}
export function luminance(h: string) { const [r, g, b] = hexToRgb(h).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }
export const inkFor = (h: string) => (luminance(h) > .32 ? '#171717' : '#FFFFFF');
