import{n as le,f as ue,r as fe}from"./surfaces.PsLO-mrz.js";import{i as de}from"./field.D3dXyf3a.js";const me=`#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`,ve=`#version 300 es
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
}`,pe=`#version 300 es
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
}`,he=t=>[1,3,5].map(r=>parseInt(t.slice(r,r+2),16)/255);function Ee(){const t=navigator;if(t.connection?.saveData||t.deviceMemory!==void 0&&t.deviceMemory<2)return!1;try{return!!document.createElement("canvas").getContext("webgl2")}catch{return!1}}function ge(t,r={}){const e=t.getContext("webgl2",{antialias:!1,alpha:!1,powerPreference:"high-performance",preserveDrawingBuffer:!1});if(!e)return null;const d=!!e.getExtension("EXT_color_buffer_float");e.getExtension("OES_texture_float_linear");const h=(o,a)=>{const u=e.createShader(o);if(e.shaderSource(u,a),e.compileShader(u),!e.getShaderParameter(u,e.COMPILE_STATUS))throw new Error(e.getShaderInfoLog(u)||"shader");return u},w=o=>{const a=e.createProgram();if(e.attachShader(a,h(e.VERTEX_SHADER,me)),e.attachShader(a,h(e.FRAGMENT_SHADER,o)),e.bindAttribLocation(a,0,"aPos"),e.linkProgram(a),!e.getProgramParameter(a,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(a)||"link");return a};let l,n;try{l=w(ve),n=w(pe)}catch(o){return console.warn("[paint]",o),null}const T=e.createVertexArray();e.bindVertexArray(T);const i=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,i),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);const E=e.createTexture(),y=e.createFramebuffer(),c=(o,a)=>e.getUniformLocation(o,a),S={res:c(l,"uRes"),time:c(l,"uTime"),scroll:c(l,"uScroll"),trail:c(l,"uTrail")},f={field:c(n,"uField"),texel:c(n,"uTexel"),res:c(n,"uRes"),scroll:c(n,"uScroll"),time:c(n,"uTime"),base:c(n,"uBase"),c1:c(n,"uC1"),c2:c(n,"uC2"),c3:c(n,"uC3"),c4:c(n,"uC4")},[oe,ae,ne,ie,ce]=(r.colors||["#121212","#D10F1E","#173E98","#EABF38","#F4F1EA"]).map(he);let g=Math.min(window.devicePixelRatio||1,1.5)*(window.innerWidth<768?.8:1),R=0,A=0,L=0,_=0;const M=()=>{const o=t.getBoundingClientRect();R=Math.max(2,Math.round(o.width*g)),A=Math.max(2,Math.round(o.height*g)),t.width=R,t.height=A,L=Math.max(2,Math.round(R*.42)),_=Math.max(2,Math.round(A*.42)),e.bindTexture(e.TEXTURE_2D,E),e.texImage2D(e.TEXTURE_2D,0,d?e.RGBA16F:e.RGBA8,L,_,0,e.RGBA,d?e.HALF_FLOAT:e.UNSIGNED_BYTE,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.bindFramebuffer(e.FRAMEBUFFER,y),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,E,0),e.bindFramebuffer(e.FRAMEBUFFER,null)};M();const x=new Float32Array(24).fill(-10),s={x:.5,y:.5,px:.5,py:.5,active:!1};let D=0,H=0;const G=o=>{const a=t.getBoundingClientRect();s.x=(o.clientX-a.left)/a.width,s.y=1-(o.clientY-a.top)/a.height,s.active=!0};window.addEventListener("pointermove",G,{passive:!0});let m=!window.matchMedia("(prefers-reduced-motion: reduce)").matches,U=!0,F=0,k=performance.now(),P=0,X=0,C=0,z=0,N=!0;const se=r.scrollTarget||t.parentElement,q=o=>{const a=(o-k)/1e3+12,u=se.getBoundingClientRect();X=Math.min(1,Math.max(0,-u.top/Math.max(1,u.height)));const J=s.x-s.px,Q=s.y-s.py;if(s.px+=J*.25,s.py+=Q*.25,s.active&&o-H>40){const v=D*4;x[v]=s.x,x[v+1]=s.y,x[v+2]=J*2.2,x[v+3]=Q*2.2,D=(D+1)%6,H=o}for(let v=0;v<6;v++)x[v*4+2]*=.965,x[v*4+3]*=.965;e.bindVertexArray(T),e.bindFramebuffer(e.FRAMEBUFFER,y),e.viewport(0,0,L,_),e.useProgram(l),e.uniform2f(S.res,R,A),e.uniform1f(S.time,a),e.uniform1f(S.scroll,X),e.uniform4fv(S.trail,x),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,R,A),e.useProgram(n),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,E),e.uniform1i(f.field,0),e.uniform2f(f.texel,1/L,1/_),e.uniform2f(f.res,R,A),e.uniform1f(f.scroll,X),e.uniform1f(f.time,a),e.uniform3fv(f.base,oe),e.uniform3fv(f.c1,ae),e.uniform3fv(f.c2,ne),e.uniform3fv(f.c3,ie),e.uniform3fv(f.c4,ce),e.drawArrays(e.TRIANGLES,0,3),N&&(N=!1,r.onReady?.())};let O=performance.now();const W=o=>{if(F=0,!m||!U||document.hidden)return;const a=o-O;if(O=o,z+=a,C++,C===40){const u=z/C;C=0,z=0,u>30&&g>.5?(g*=.8,M()):u<14&&g<Math.min(window.devicePixelRatio||1,1.5)&&(g=Math.min(g*1.1,1.5),M())}q(o),F=requestAnimationFrame(W)},I=()=>{!F&&m&&U&&!document.hidden&&(O=performance.now(),F=requestAnimationFrame(W))},Y=new IntersectionObserver(([o])=>{U=o.isIntersecting,I()},{threshold:0});Y.observe(t);const j=()=>{document.hidden?P=performance.now():(k+=performance.now()-(P||performance.now()),I())};document.addEventListener("visibilitychange",j);const K=new ResizeObserver(()=>{M(),m||q(performance.now())});K.observe(t);const $=()=>{!m&&U&&q(performance.now())};return window.addEventListener("scroll",$,{passive:!0}),q(performance.now()),I(),{get running(){return m},pause(){m=!1,P=performance.now()},play(){m||(m=!0,k+=performance.now()-P,I())},dispose(){m=!1,cancelAnimationFrame(F),Y.disconnect(),K.disconnect(),window.removeEventListener("pointermove",G),window.removeEventListener("scroll",$),document.removeEventListener("visibilitychange",j),e.deleteTexture(E),e.deleteFramebuffer(y),e.deleteBuffer(i),e.deleteProgram(l),e.deleteProgram(n),e.getExtension("WEBGL_lose_context")?.loseContext()}}}const V=document.querySelector("[data-paint]"),p=document.querySelector("[data-paint-toggle]"),Z=()=>{if(!V||!Ee())return;const t=document.querySelector("[data-hero]"),r=ge(V,{scrollTarget:t,onReady:()=>V.classList.add("is-ready")});!r||!p||(window.matchMedia("(prefers-reduced-motion: reduce)").matches||(p.hidden=!1),p.addEventListener("click",()=>{r.running?(r.pause(),p.setAttribute("aria-label",p.dataset.play),p.classList.add("is-paused")):(r.play(),p.setAttribute("aria-label",p.dataset.pause),p.classList.remove("is-paused"))}),window.addEventListener("pagehide",()=>r.dispose(),{once:!0}))};"requestIdleCallback"in window?window.requestIdleCallback(Z,{timeout:600}):setTimeout(Z,120);const ee=document.querySelectorAll("[data-universe-panels] .upanel");ee.forEach(t=>{const r=()=>ee.forEach(e=>e.dataset.active=e===t?"true":"");t.addEventListener("mouseenter",r),t.addEventListener("focusin",r)});const b=document.querySelector("[data-minilab]");if(b){const t=b.querySelector("[data-minilab-canvas]"),r=b.querySelector("[data-minilab-input]"),e=b.querySelector("[data-minilab-picker]"),d=b.querySelector("[data-minilab-hex]");let h="#D10F1E",w=!1,l=!1;const n=()=>{w||(w=!0,requestAnimationFrame(async()=>{w=!1,ue(t,1.5),await fe(t,{scene:"wall",color:h})}))},T=(i,E)=>{h=i,d.textContent=i,E!=="input"&&(r.value=i),E!=="picker"&&(e.value=i.toLowerCase()),b.querySelectorAll("[data-color]").forEach(y=>y.setAttribute("aria-pressed",String(y.dataset.color===i))),n()};b.querySelectorAll("[data-color]").forEach(i=>i.addEventListener("click",()=>T(i.dataset.color))),r.addEventListener("input",()=>{const i=le(r.value);r.setAttribute("aria-invalid",String(!i&&r.value.length>=4)),i&&T(i,"input")}),e.addEventListener("input",()=>T(e.value.toUpperCase(),"picker")),new IntersectionObserver(([i])=>{i.isIntersecting&&!l&&(l=!0,n())},{rootMargin:"200px"}).observe(t),new ResizeObserver(()=>l&&n()).observe(t)}const B=document.querySelector("[data-rail-track]"),re=()=>B?Math.min(B.clientWidth*.8,520):0;document.querySelector("[data-rail-prev]")?.addEventListener("click",()=>B?.scrollBy({left:-re(),behavior:"smooth"}));document.querySelector("[data-rail-next]")?.addEventListener("click",()=>B?.scrollBy({left:re(),behavior:"smooth"}));const te=document.querySelector("[data-fab-current]"),xe=document.querySelector("[data-fab-media]"),be=new IntersectionObserver(t=>t.forEach(r=>{if(!r.isIntersecting)return;const e=r.target.dataset.fabStep;document.querySelectorAll("[data-fab-step]").forEach(d=>d.classList.toggle("is-current",d===r.target)),te&&(te.textContent=e),xe?.querySelectorAll(".fab__img").forEach((d,h)=>d.classList.toggle("is-on",h===parseInt(e,10)-1))}),{rootMargin:"-45% 0px -45% 0px"});document.querySelectorAll("[data-fab-step]").forEach(t=>be.observe(t));document.querySelectorAll("[data-store-row]").forEach(t=>{const r=document.querySelector(`[data-store-pt="${t.dataset.storeRow}"]`);t.addEventListener("mouseenter",()=>r?.classList.add("is-hl")),t.addEventListener("mouseleave",()=>r?.classList.remove("is-hl"))});de();
