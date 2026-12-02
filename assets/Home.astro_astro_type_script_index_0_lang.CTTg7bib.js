import{f as le,r as ue}from"./surfaces.PsLO-mrz.js";const fe=`#version 300 es
in vec2 aPos; out vec2 vUv;
void main(){ vUv = aPos * .5 + .5; gl_Position = vec4(aPos, 0., 1.); }`,de=`#version 300 es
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
}`,me=`#version 300 es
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
}`,ve=t=>[1,3,5].map(r=>parseInt(t.slice(r,r+2),16)/255);function pe(){const t=navigator;if(t.connection?.saveData||t.deviceMemory!==void 0&&t.deviceMemory<2)return!1;try{return!!document.createElement("canvas").getContext("webgl2")}catch{return!1}}function he(t,r={}){const e=t.getContext("webgl2",{antialias:!1,alpha:!1,powerPreference:"high-performance",preserveDrawingBuffer:!1});if(!e)return null;const v=!!e.getExtension("EXT_color_buffer_float");e.getExtension("OES_texture_float_linear");const E=(o,n)=>{const l=e.createShader(o);if(e.shaderSource(l,n),e.compileShader(l),!e.getShaderParameter(l,e.COMPILE_STATUS))throw new Error(e.getShaderInfoLog(l)||"shader");return l},x=o=>{const n=e.createProgram();if(e.attachShader(n,E(e.VERTEX_SHADER,fe)),e.attachShader(n,E(e.FRAGMENT_SHADER,o)),e.bindAttribLocation(n,0,"aPos"),e.linkProgram(n),!e.getProgramParameter(n,e.LINK_STATUS))throw new Error(e.getProgramInfoLog(n)||"link");return n};let c,a;try{c=x(de),a=x(me)}catch(o){return console.warn("[paint]",o),null}const V=e.createVertexArray();e.bindVertexArray(V);const G=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,G),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);const R=e.createTexture(),C=e.createFramebuffer(),i=(o,n)=>e.getUniformLocation(o,n),y={res:i(c,"uRes"),time:i(c,"uTime"),scroll:i(c,"uScroll"),trail:i(c,"uTrail")},u={field:i(a,"uField"),texel:i(a,"uTexel"),res:i(a,"uRes"),scroll:i(a,"uScroll"),time:i(a,"uTime"),base:i(a,"uBase"),c1:i(a,"uC1"),c2:i(a,"uC2"),c3:i(a,"uC3"),c4:i(a,"uC4")},[oe,ne,ae,ie,ce]=(r.colors||["#121212","#D10F1E","#173E98","#EABF38","#F4F1EA"]).map(ve);let p=Math.min(window.devicePixelRatio||1,1.5)*(window.innerWidth<768?.8:1),g=0,b=0,A=0,F=0;const S=()=>{const o=t.getBoundingClientRect();g=Math.max(2,Math.round(o.width*p)),b=Math.max(2,Math.round(o.height*p)),t.width=g,t.height=b,A=Math.max(2,Math.round(g*.42)),F=Math.max(2,Math.round(b*.42)),e.bindTexture(e.TEXTURE_2D,R),e.texImage2D(e.TEXTURE_2D,0,v?e.RGBA16F:e.RGBA8,A,F,0,e.RGBA,v?e.HALF_FLOAT:e.UNSIGNED_BYTE,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.bindFramebuffer(e.FRAMEBUFFER,C),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,R,0),e.bindFramebuffer(e.FRAMEBUFFER,null)};S();const h=new Float32Array(24).fill(-10),s={x:.5,y:.5,px:.5,py:.5,active:!1};let I=0,H=0;const N=o=>{const n=t.getBoundingClientRect();s.x=(o.clientX-n.left)/n.width,s.y=1-(o.clientY-n.top)/n.height,s.active=!0};window.addEventListener("pointermove",N,{passive:!0});let f=!window.matchMedia("(prefers-reduced-motion: reduce)").matches,L=!0,w=0,D=performance.now(),_=0,B=0,M=0,q=0,k=!0;const se=r.scrollTarget||t.parentElement,U=o=>{const n=(o-D)/1e3+12,l=se.getBoundingClientRect();B=Math.min(1,Math.max(0,-l.top/Math.max(1,l.height)));const Q=s.x-s.px,Z=s.y-s.py;if(s.px+=Q*.25,s.py+=Z*.25,s.active&&o-H>40){const d=I*4;h[d]=s.x,h[d+1]=s.y,h[d+2]=Q*2.2,h[d+3]=Z*2.2,I=(I+1)%6,H=o}for(let d=0;d<6;d++)h[d*4+2]*=.965,h[d*4+3]*=.965;e.bindVertexArray(V),e.bindFramebuffer(e.FRAMEBUFFER,C),e.viewport(0,0,A,F),e.useProgram(c),e.uniform2f(y.res,g,b),e.uniform1f(y.time,n),e.uniform1f(y.scroll,B),e.uniform4fv(y.trail,h),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,g,b),e.useProgram(a),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,R),e.uniform1i(u.field,0),e.uniform2f(u.texel,1/A,1/F),e.uniform2f(u.res,g,b),e.uniform1f(u.scroll,B),e.uniform1f(u.time,n),e.uniform3fv(u.base,oe),e.uniform3fv(u.c1,ne),e.uniform3fv(u.c2,ae),e.uniform3fv(u.c3,ie),e.uniform3fv(u.c4,ce),e.drawArrays(e.TRIANGLES,0,3),k&&(k=!1,r.onReady?.())};let X=performance.now();const W=o=>{if(w=0,!f||!L||document.hidden)return;const n=o-X;if(X=o,q+=n,M++,M===40){const l=q/M;M=0,q=0,l>30&&p>.5?(p*=.8,S()):l<14&&p<Math.min(window.devicePixelRatio||1,1.5)&&(p=Math.min(p*1.1,1.5),S())}U(o),w=requestAnimationFrame(W)},P=()=>{!w&&f&&L&&!document.hidden&&(X=performance.now(),w=requestAnimationFrame(W))},Y=new IntersectionObserver(([o])=>{L=o.isIntersecting,P()},{threshold:0});Y.observe(t);const j=()=>{document.hidden?_=performance.now():(D+=performance.now()-(_||performance.now()),P())};document.addEventListener("visibilitychange",j);const K=new ResizeObserver(()=>{S(),f||U(performance.now())});K.observe(t);const J=()=>{!f&&L&&U(performance.now())};return window.addEventListener("scroll",J,{passive:!0}),U(performance.now()),P(),{get running(){return f},pause(){f=!1,_=performance.now()},play(){f||(f=!0,D+=performance.now()-_,P())},dispose(){f=!1,cancelAnimationFrame(w),Y.disconnect(),K.disconnect(),window.removeEventListener("pointermove",N),window.removeEventListener("scroll",J),document.removeEventListener("visibilitychange",j),e.deleteTexture(R),e.deleteFramebuffer(C),e.deleteBuffer(G),e.deleteProgram(c),e.deleteProgram(a),e.getExtension("WEBGL_lose_context")?.loseContext()}}}const te=window.matchMedia("(prefers-reduced-motion: reduce)").matches,O=document.querySelector("[data-paint]"),m=document.querySelector("[data-paint-toggle]"),$=()=>{if(!O||!pe())return;const t=document.querySelector("[data-hero]"),r=he(O,{scrollTarget:t,onReady:()=>O.classList.add("is-ready")});!r||!m||(te||(m.hidden=!1),m.addEventListener("click",()=>{r.running?(r.pause(),m.setAttribute("aria-label",m.dataset.play),m.classList.add("is-paused")):(r.play(),m.setAttribute("aria-label",m.dataset.pause),m.classList.remove("is-paused"))}),window.addEventListener("pagehide",()=>r.dispose(),{once:!0}))};"requestIdleCallback"in window?window.requestIdleCallback($,{timeout:600}):setTimeout($,120);const re=new IntersectionObserver(t=>t.forEach(r=>{r.isIntersecting&&(r.target.classList.add("is-in"),re.unobserve(r.target))}),{rootMargin:"0px 0px -15% 0px"});document.querySelectorAll(".pdrip").forEach(t=>re.observe(t));const ee=document.querySelectorAll("[data-universe-panels] .upanel");ee.forEach(t=>{const r=()=>ee.forEach(e=>e.dataset.active=e===t?"true":"");t.addEventListener("mouseenter",r),t.addEventListener("focusin",r)});const z=document.querySelector("[data-craft]");if(z&&!te){const t=[...z.querySelectorAll(".craft__img")];let r=0,e=0;new IntersectionObserver(([v])=>{clearInterval(e),v.isIntersecting&&(e=window.setInterval(()=>{t[r].classList.remove("is-on"),r=(r+1)%t.length,t[r].classList.add("is-on")},3200))}).observe(z)}const T=document.querySelector("[data-minilab]");if(T){const t=T.querySelector("[data-minilab-canvas]"),r=T.querySelector("[data-minilab-hex]");let e="#D10F1E",v=!1,E=!1;const x=()=>{v||(v=!0,requestAnimationFrame(async()=>{v=!1,le(t,1.5),await ue(t,{scene:"wall",color:e})}))};T.querySelectorAll("[data-color]").forEach(c=>c.addEventListener("click",()=>{e=c.dataset.color,r.textContent=e,T.querySelectorAll("[data-color]").forEach(a=>a.setAttribute("aria-pressed",String(a===c))),x()})),new IntersectionObserver(([c])=>{c.isIntersecting&&!E&&(E=!0,x())},{rootMargin:"200px"}).observe(t),new ResizeObserver(()=>E&&x()).observe(t)}
