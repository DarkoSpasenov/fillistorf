/**
 * FILLISTORF — Peinture liquide (hero)
 * WebGL2 natif, deux passes, sans bibliothèque :
 *  1. Champ de matière (domain warping fbm) rendu en basse résolution dans une texture flottante :
 *     hauteur de la peinture + deux champs de mélange des pigments.
 *  2. Ombrage à pleine résolution : normales lissées à partir de la texture, lumière clé,
 *     softbox de studio en réflexion, Fresnel, spéculaire très serré = aspect de peinture fraîche.
 * Interaction : sillage du curseur (6 points) qui étire la matière. Défilement : la peinture
 * zoome et s'éclaircit vers le blanc minéral de la section suivante.
 * Économie : résolution adaptative, pause hors écran / onglet inactif, arrêt si prefers-reduced-motion,
 * libération des ressources (dispose) et repli sur l'image statique en l'absence de WebGL2.
 */

const VERT = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`;

const FIELD = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec2 uRes; uniform float uTime; uniform float uScroll;
uniform vec4 uTrail[6]; // xy = position (uv), zw = vitesse
vec2 hash(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return -1. + 2. * fract(sin(p) * 43758.5453123); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(dot(hash(i), f), dot(hash(i + vec2(1, 0)), f - vec2(1, 0)), u.x),
             mix(dot(hash(i + vec2(0, 1)), f - vec2(0, 1)), dot(hash(i + vec2(1, 1)), f - vec2(1, 1)), u.x), u.y);
}
const mat2 M = mat2(1.6, 1.2, -1.2, 1.6);
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = M * p; a *= .5; } return s; }
float fbm4(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 3; i++) { s += a * noise(p); p = M * p; a *= .5; } return s; }
void main(){
  float asp = uRes.x / uRes.y;
  vec2 uv = vUv;
  // Sillage du curseur : la matière est tirée dans la direction du mouvement
  vec2 pull = vec2(0.);
  for (int i = 0; i < 6; i++) {
    vec2 d = (uv - uTrail[i].xy) * vec2(asp, 1.);
    float w = exp(-dot(d, d) * 26.);
    pull += uTrail[i].zw * w;
  }
  float zoom = 1.15 - uScroll * .35;
  vec2 p = (uv - .5) * vec2(asp, 1.) * zoom * 1.6 - pull * 1.4;
  p.y += uScroll * .9;
  float t = uTime * .06;
  vec2 q = vec2(fbm(p + vec2(0., t)), fbm(p + vec2(5.2, 1.3) - t * .8));
  vec2 r = vec2(fbm(p + 3.2 * q + vec2(1.7, 9.2) + t * 1.2), fbm(p + 3.2 * q + vec2(8.3, 2.8) - t));
  float h = r.x * .55 + fbm4(p + 3.2 * r + t * .3) * .6;
  o = vec4(h, r.x, r.y, q.x);
}`;

const SHADE = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uField; uniform vec2 uTexel; uniform vec2 uRes; uniform float uScroll; uniform float uTime;
uniform vec3 uBase, uC1, uC2, uC3, uC4;
float hgt(vec2 uv){ vec4 f = texture(uField, uv); return f.x + f.y * .22; }
void main(){
  vec4 f = texture(uField, vUv);
  float h = f.x; vec2 r = f.yz;
  // Normales lissées (différences centrales sur 2 texels)
  vec2 e = uTexel * 1.5;
  float hx = hgt(vUv + vec2(e.x, 0.)) - hgt(vUv - vec2(e.x, 0.));
  float hy = hgt(vUv + vec2(0., e.y)) - hgt(vUv - vec2(0., e.y));
  vec3 n = normalize(vec3(-hx * 5.5, -hy * 5.5, 1.));
  // Pigments : rouge Fillistorf, bleu cobalt, jaune pigment, veines de blanc minéral
  float a = smoothstep(.06, .12, r.x);
  float b = smoothstep(.12, .2, r.y);
  float c = smoothstep(.17, .24, r.y + f.w * .25) * (1. - b) * .9;
  float w = smoothstep(.29, .34, h + f.w * .3);
  vec3 col = uBase;
  col = mix(col, uC1, a);
  col = mix(col, uC2, b * (1. - a * .55));
  col = mix(col, uC3, c);
  col = mix(col, uC4, w * .85);
  // Éclairage de studio
  vec3 V = vec3(0., 0., 1.);
  vec3 L1 = normalize(vec3(-.55, .65, .75));
  vec3 L2 = normalize(vec3(.7, -.2, .6));
  float diff = max(dot(n, L1), 0.) * .8 + max(dot(n, L2), 0.) * .25;
  vec3 H1 = normalize(L1 + V), H2 = normalize(L2 + V);
  float spec = pow(max(dot(n, H1), 0.), 140.) * 1.6 + pow(max(dot(n, H2), 0.), 60.) * .35;
  vec3 R = reflect(-V, n);
  float softbox = smoothstep(.25, .55, R.y) * smoothstep(.95, .6, R.y) * smoothstep(-.6, .1, R.x);
  float fres = pow(1. - max(n.z, 0.), 3.) ;
  vec3 lit = col * (.32 + .8 * diff) + vec3(1.) * spec + vec3(.92, .94, 1.) * softbox * (.18 + fres * 1.4);
  // Vers le blanc minéral au défilement (transition vers la section suivante)
  float s = smoothstep(.35, 1., uScroll);
  lit = mix(lit, mix(vec3(.957, .945, .918), lit, .12), s);
  // Vignette + grain fin (évite le banding)
  vec2 vv = vUv - .5; lit *= 1. - dot(vv, vv) * .55 * (1. - s);
  float g = fract(sin(dot(gl_FragCoord.xy + uTime, vec2(12.9898, 78.233))) * 43758.5453);
  lit += (g - .5) * .018;
  lit = lit / (1. + lit * .18) * 1.12; // tone mapping doux
  o = vec4(pow(clamp(lit, 0., 1.), vec3(1. / 1.04)), 1.);
}`;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export interface PaintOptions { colors?: string[]; onReady?: () => void; scrollTarget?: HTMLElement }

export function canRunPaint(): boolean {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return false;
  if (nav.deviceMemory !== undefined && nav.deviceMemory < 2) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

export function startPaint(canvas: HTMLCanvasElement, opts: PaintOptions = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  if (!gl) return null;
  const floatOk = !!gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('OES_texture_float_linear');

  const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
  const program = (fs: string) => { const p = gl.createProgram()!; gl.attachShader(p, compile(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link'); return p; };
  let pField: WebGLProgram, pShade: WebGLProgram;
  try { pField = program(FIELD); pShade = program(SHADE); } catch (e) { console.warn('[paint]', e); return null; }

  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture()!; const fbo = gl.createFramebuffer()!;
  const U = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
  const uF = { res: U(pField, 'uRes'), time: U(pField, 'uTime'), scroll: U(pField, 'uScroll'), trail: U(pField, 'uTrail') };
  const uS = { field: U(pShade, 'uField'), texel: U(pShade, 'uTexel'), res: U(pShade, 'uRes'), scroll: U(pShade, 'uScroll'), time: U(pShade, 'uTime'), base: U(pShade, 'uBase'), c1: U(pShade, 'uC1'), c2: U(pShade, 'uC2'), c3: U(pShade, 'uC3'), c4: U(pShade, 'uC4') };
  const [base, c1, c2, c3, c4] = (opts.colors || ['#121212', '#D10F1E', '#173E98', '#EABF38', '#F4F1EA']).map(hex);

  let quality = Math.min(window.devicePixelRatio || 1, 1.5) * (window.innerWidth < 768 ? .8 : 1);
  let W = 0, H = 0, FW = 0, FH = 0;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(2, Math.round(rect.width * quality)); H = Math.max(2, Math.round(rect.height * quality));
    canvas.width = W; canvas.height = H;
    FW = Math.max(2, Math.round(W * .42)); FH = Math.max(2, Math.round(H * .42));
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, floatOk ? gl.RGBA16F : gl.RGBA8, FW, FH, 0, gl.RGBA, floatOk ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };
  resize();

  // Sillage du curseur
  const trail = new Float32Array(24).fill(-10);
  const mouse = { x: .5, y: .5, px: .5, py: .5, active: false };
  let trailIdx = 0, lastPush = 0;
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width; mouse.y = 1 - (e.clientY - r.top) / r.height; mouse.active = true;
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let running = !reduced.matches, visible = true, raf = 0, t0 = performance.now(), tPaused = 0, scroll = 0;
  let frames = 0, acc = 0, firstFrame = true;
  const target = opts.scrollTarget || canvas.parentElement!;

  const draw = (now: number) => {
    const t = (now - t0) / 1000 + 12;
    const rect = target.getBoundingClientRect();
    scroll = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
    // mise à jour du sillage (vitesse amortie)
    const vx = (mouse.x - mouse.px), vy = (mouse.y - mouse.py);
    mouse.px += vx * .25; mouse.py += vy * .25;
    if (mouse.active && now - lastPush > 40) {
      const i = trailIdx * 4; trail[i] = mouse.x; trail[i + 1] = mouse.y; trail[i + 2] = vx * 2.2; trail[i + 3] = vy * 2.2;
      trailIdx = (trailIdx + 1) % 6; lastPush = now;
    }
    for (let i = 0; i < 6; i++) { trail[i * 4 + 2] *= .965; trail[i * 4 + 3] *= .965; }

    gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, FW, FH);
    gl.useProgram(pField);
    gl.uniform2f(uF.res, W, H); gl.uniform1f(uF.time, t); gl.uniform1f(uF.scroll, scroll); gl.uniform4fv(uF.trail, trail);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    gl.useProgram(pShade);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(uS.field, 0);
    gl.uniform2f(uS.texel, 1 / FW, 1 / FH); gl.uniform2f(uS.res, W, H); gl.uniform1f(uS.scroll, scroll); gl.uniform1f(uS.time, t);
    gl.uniform3fv(uS.base, base); gl.uniform3fv(uS.c1, c1); gl.uniform3fv(uS.c2, c2); gl.uniform3fv(uS.c3, c3); gl.uniform3fv(uS.c4, c4);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (firstFrame) { firstFrame = false; opts.onReady?.(); }
  };

  let last = performance.now();
  const loop = (now: number) => {
    raf = 0;
    if (!running || !visible || document.hidden) return;
    const dt = now - last; last = now;
    // résolution adaptative : si la moyenne dépasse ~30 ms, on réduit la qualité
    acc += dt; frames++;
    if (frames === 40) {
      const avg = acc / frames; frames = 0; acc = 0;
      if (avg > 30 && quality > .5) { quality *= .8; resize(); }
      else if (avg < 14 && quality < Math.min(window.devicePixelRatio || 1, 1.5)) { quality = Math.min(quality * 1.1, 1.5); resize(); }
    }
    draw(now);
    raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf && running && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }, { threshold: 0 });
  io.observe(canvas);
  const onVis = () => { if (document.hidden) { tPaused = performance.now(); } else { t0 += performance.now() - (tPaused || performance.now()); kick(); } };
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => { resize(); if (!running) draw(performance.now()); });
  ro.observe(canvas);
  const onScroll = () => { if (!running && visible) draw(performance.now()); };
  window.addEventListener('scroll', onScroll, { passive: true });

  draw(performance.now());
  kick();

  return {
    get running() { return running; },
    pause() { running = false; tPaused = performance.now(); },
    play() { if (!running) { running = true; t0 += performance.now() - tPaused; kick(); } },
    dispose() {
      running = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      window.removeEventListener('pointermove', onMove); window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVis);
      gl.deleteTexture(tex); gl.deleteFramebuffer(fbo); gl.deleteBuffer(buf); gl.deleteProgram(pField); gl.deleteProgram(pShade);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
