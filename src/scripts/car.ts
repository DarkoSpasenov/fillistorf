/**
 * Configurateur carrosserie — Three.js (chargé à la demande).
 * Véhicule générique modélisé procéduralement par Relief (aucune marque, aucun modèle sous droits).
 * Matériaux PBR : brillant (vernis), mat, métallisé (paillettes), nacré (iridescence).
 * Comparaison : rendu en écran partagé A | B via le scissor test (une seule scène, deux passes).
 */
import {
  ACESFilmicToneMapping, BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, ExtrudeGeometry,
  Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator, RepeatWrapping,
  Scene, Shape, SRGBColorSpace, TorusGeometry, Vector2, WebGLRenderer, type BufferGeometry, type Material,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type CarFinish = 'gloss' | 'matte' | 'metallic' | 'pearl';
export interface CarState { color: string; finish: CarFinish }

function flakeTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!;
  const d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 128 + (Math.random() - .5) * 90; d.data[i + 1] = 128 + (Math.random() - .5) * 90; d.data[i + 2] = 255; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new CanvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(30, 30); return t;
}
const flakes = typeof document !== 'undefined' ? flakeTexture() : null;

function paintMaterial(s: CarState): MeshPhysicalMaterial {
  const m = new MeshPhysicalMaterial({ color: new Color(s.color) });
  switch (s.finish) {
    case 'gloss': Object.assign(m, { roughness: .32, metalness: 0, clearcoat: 1, clearcoatRoughness: .04 }); break;
    case 'matte': Object.assign(m, { roughness: .72, metalness: .05, clearcoat: 0, sheen: .2 }); break;
    case 'metallic': Object.assign(m, { roughness: .38, metalness: .7, clearcoat: 1, clearcoatRoughness: .05, normalMap: flakes, normalScale: new Vector2(.12, .12) }); break;
    case 'pearl': Object.assign(m, { roughness: .3, metalness: .25, clearcoat: 1, clearcoatRoughness: .04, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [180, 520] }); break;
  }
  m.envMapIntensity = 1.1; m.needsUpdate = true; return m;
}

/** Silhouette latérale d'un coupé générique (mètres), roues découpées. */
function bodyShape() {
  const s = new Shape();
  const wf = 1.32, wr = -1.42, rr = .4; // centres de roues (x) et rayon de passage
  s.moveTo(-2.18, .32);
  s.lineTo(wr - rr - .06, .32); s.absarc(wr, .3, rr + .04, Math.PI, 0, true);
  s.lineTo(wf - rr - .04, .32); s.absarc(wf, .3, rr + .04, Math.PI, 0, true);
  s.lineTo(2.2, .32);
  s.bezierCurveTo(2.32, .36, 2.33, .56, 2.26, .66);  // bouclier avant
  s.bezierCurveTo(1.9, .78, 1.2, .84, .62, .86);      // capot
  s.lineTo(-1.6, .86);                                // ligne de ceinture
  s.bezierCurveTo(-1.95, .86, -2.2, .82, -2.26, .7);  // coffre
  s.bezierCurveTo(-2.3, .55, -2.28, .4, -2.18, .32);
  return s;
}
function cabinShape() {
  const s = new Shape();
  s.moveTo(.66, .84);
  s.bezierCurveTo(.25, 1.02, .05, 1.22, -.2, 1.28);   // pare-brise
  s.bezierCurveTo(-.7, 1.32, -1.05, 1.28, -1.3, 1.16); // toit
  s.bezierCurveTo(-1.55, 1.04, -1.75, .92, -1.88, .84); // lunette
  s.closePath(); return s;
}

/** Rétrécissement vers le haut (tumblehome) et galbe latéral. */
function taper(g: BufferGeometry, depth: number, belt: number, k: number) {
  const p = g.attributes.position; const half = depth / 2;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i); let z = p.getZ(i) - half; const x = p.getX(i);
    const top = Math.max(0, y - belt) * k;
    const ends = 1 - Math.pow(Math.abs(x) / 2.4, 6) * .18;
    z *= (1 - top) * ends; p.setZ(i, z);
  }
  g.computeVertexNormals(); return g;
}

function wheel(mat: { tire: Material; rim: Material; disc: Material }) {
  const g = new Group();
  const tire = new Mesh(new TorusGeometry(.3, .1, 18, 48), mat.tire); g.add(tire);
  const rim = new Mesh(new CylinderGeometry(.27, .27, .16, 40), mat.rim); rim.rotation.x = Math.PI / 2; g.add(rim);
  for (let i = 0; i < 5; i++) { const sp = new Mesh(new BoxGeometry(.05, .24, .03), mat.disc); sp.rotation.z = (i / 5) * Math.PI * 2; sp.position.z = .085; sp.translateY(.1); g.add(sp); }
  const hub = new Mesh(new CylinderGeometry(.05, .05, .2, 20), mat.disc); hub.rotation.x = Math.PI / 2; g.add(hub);
  return g;
}

export function createCar(canvas: HTMLCanvasElement, initial: CarState) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace; renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environment = env;

  const camera = new PerspectiveCamera(30, 1, .1, 100); camera.position.set(5.6, 2.1, 6.4);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 5.5; controls.maxDistance = 12;
  controls.minPolarAngle = .5; controls.maxPolarAngle = 1.48; controls.target.set(0, .65, 0);
  controls.autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches; controls.autoRotateSpeed = .6;
  controls.addEventListener('start', () => { controls.autoRotate = false; });

  const key = new DirectionalLight(0xffffff, 1.6); key.position.set(3, 6, 4); scene.add(key);

  const car = new Group(); scene.add(car);
  let paintA = paintMaterial(initial); let paintB: MeshPhysicalMaterial | null = null;
  const bodyGeo = taper(new ExtrudeGeometry(bodyShape(), { depth: 1.62, bevelEnabled: true, bevelThickness: .12, bevelSize: .1, bevelSegments: 8, curveSegments: 48 }), 1.62, .6, .25);
  const body = new Mesh(bodyGeo, paintA); car.add(body);
  const glass = new MeshPhysicalMaterial({ color: 0x0b0d10, roughness: .05, metalness: .2, clearcoat: 1, transmission: 0, envMapIntensity: 1.4 });
  const cabGeo = taper(new ExtrudeGeometry(cabinShape(), { depth: 1.5, bevelEnabled: true, bevelThickness: .08, bevelSize: .06, bevelSegments: 6, curveSegments: 40 }), 1.5, .84, .55);
  const cabin = new Mesh(cabGeo, glass); car.add(cabin);

  const trim = new MeshStandardMaterial({ color: 0x111111, roughness: .6 });
  const lightF = new Mesh(new BoxGeometry(.04, .06, 1.3), new MeshBasicMaterial({ color: 0xf5f5f5 })); lightF.position.set(2.27, .64, 0); car.add(lightF);
  const lightR = new Mesh(new BoxGeometry(.04, .05, 1.36), new MeshBasicMaterial({ color: 0xd10f1e })); lightR.position.set(-2.33, .7, 0); car.add(lightR);
  const sill = new Mesh(new BoxGeometry(2.1, .08, 1.84), trim); sill.position.set(-.05, .34, 0); car.add(sill);

  const wm = { tire: new MeshStandardMaterial({ color: 0x141414, roughness: .9 }), rim: new MeshStandardMaterial({ color: 0x2a2a2a, metalness: .9, roughness: .3 }), disc: new MeshStandardMaterial({ color: 0x9a9a9a, metalness: 1, roughness: .25 }) };
  for (const [x, z] of [[1.32, .86], [1.32, -.86], [-1.42, .86], [-1.42, -.86]]) { const w = wheel(wm); w.position.set(x, .3, z); if (z < 0) w.rotation.y = Math.PI; car.add(w); }

  // ombre de contact
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; const sx = sc.getContext('2d')!;
  const gr = sx.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 256, 256);
  const shadow = new Mesh(new CircleGeometry(1, 48), new MeshBasicMaterial({ map: new CanvasTexture(sc), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.scale.set(3, 1.6, 1); shadow.position.y = .005; scene.add(shadow);

  let split = false; let w = 0, h = 0; let running = true, visible = true, raf = 0;
  const resize = () => {
    const r = canvas.getBoundingClientRect(); w = Math.max(2, r.width); h = Math.max(2, r.height);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < 600 ? 38 : 30; camera.updateProjectionMatrix();
  };
  resize();
  const render = () => {
    controls.update();
    if (split && paintB) {
      renderer.setScissorTest(true);
      body.material = paintB; renderer.setScissor(0, 0, w / 2, h); renderer.setViewport(0, 0, w, h); renderer.render(scene, camera);
      body.material = paintA; renderer.setScissor(w / 2, 0, w / 2, h); renderer.render(scene, camera);
      renderer.setScissorTest(false); body.material = paintA;
    } else { renderer.setViewport(0, 0, w, h); renderer.render(scene, camera); }
  };
  const loop = () => { raf = 0; if (!running || !visible || document.hidden) return; render(); raf = requestAnimationFrame(loop); };
  const kick = () => { if (!raf && running && visible) raf = requestAnimationFrame(loop); };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }); io.observe(canvas);
  const ro = new ResizeObserver(() => { resize(); render(); }); ro.observe(canvas);
  const onVis = () => kick(); document.addEventListener('visibilitychange', onVis);
  kick();

  return {
    set(s: CarState) { const old = paintA; paintA = paintMaterial(s); body.material = paintA; if (old !== paintB) old.dispose(); render(); },
    compare(a: CarState | null) {
      if (paintB) { paintB.dispose(); paintB = null; }
      split = !!a; if (a) paintB = paintMaterial(a); render();
    },
    reset() { camera.position.set(5.6, 2.1, 6.4); controls.target.set(0, .65, 0); controls.update(); render(); },
    dispose() {
      running = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); document.removeEventListener('visibilitychange', onVis);
      controls.dispose(); scene.traverse((o) => { const m = o as Mesh; if (m.geometry) m.geometry.dispose(); const mat = m.material as Material | Material[]; if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose?.(); });
      env.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
