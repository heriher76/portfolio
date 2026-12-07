import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import ASScroll from '@ashthornton/asscroll';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/inter';
import './style.css';

gsap.registerPlugin(ScrollTrigger);

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;   // sentuh: scroll native (ASScroll tidak dipakai di perangkat sentuh)
const params = new URLSearchParams(location.search);
const FORCE_DESKTOP = params.has('desktop');
const useAss = FORCE_DESKTOP || !coarse;
document.getElementById('yr').textContent = new Date().getFullYear();

// ───────────────────────── smooth scroll (ASScroll) + ScrollTrigger
let asscroll = null;
if (useAss) {
  asscroll = new ASScroll({ disableRaf: true, ease: 0.085 });
  gsap.ticker.add(asscroll.update);
  ScrollTrigger.defaults({ scroller: asscroll.containerElement });
  ScrollTrigger.scrollerProxy(asscroll.containerElement, {
    scrollTop(value) { if (arguments.length) { asscroll.currentPos = value; return; } return asscroll.currentPos; },
    getBoundingClientRect() { return { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight }; },
    fixedMarginRight: 0,
  });
  asscroll.on('update', ScrollTrigger.update);
  ScrollTrigger.addEventListener('refresh', asscroll.resize);
  requestAnimationFrame(() => asscroll.enable({ newScrollElements: document.querySelectorAll('.gsap-marker-start, .gsap-marker-end, [asscroll]') }));
}
const scrollPos = () => (asscroll ? asscroll.currentPos : window.scrollY);
const maxScroll = () => (asscroll ? asscroll.maxScroll : document.documentElement.scrollHeight - innerHeight);

// ───────────────────────── Three.js: titik-titik yang berubah bentuk mengikuti scroll
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
camera.position.z = 6.2;

const N = coarse ? 7000 : 14000;
const A = new Float32Array(N * 3), B = new Float32Array(N * 3), C = new Float32Array(N * 3), R = new Float32Array(N);
const rnd = (() => { let s = 1234567; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
const golden = Math.PI * (3 - Math.sqrt(5));
for (let i = 0; i < N; i++) {
  R[i] = rnd();
  // A: bola (fibonacci)
  const y = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - y * y), th = golden * i;
  A.set([Math.cos(th) * rr * 1.75, y * 1.75, Math.sin(th) * rr * 1.75], i * 3);
  // B: torus knot (2,3) dengan ketebalan acak
  const t = rnd() * Math.PI * 2, p = 2, q = 3, rk = 1.0 + 0.45 * Math.cos(q * t);
  const cx = rk * Math.cos(p * t), cy = rk * Math.sin(p * t), cz = 0.45 * Math.sin(q * t);
  const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.2;
  B.set([(cx + Math.cos(a) * d) * 1.5, (cy + Math.sin(a) * d) * 1.5, (cz + Math.cos(a * 1.7) * d) * 1.5], i * 3);
  // C: permukaan kubus membulat
  const f = Math.floor(rnd() * 6), u = rnd() * 2 - 1, v = rnd() * 2 - 1, s = 1.25;
  const P = [[s, u * s, v * s], [-s, u * s, v * s], [u * s, s, v * s], [u * s, -s, v * s], [u * s, v * s, s], [u * s, v * s, -s]][f];
  const len = Math.hypot(...P), k = 1 + (1.55 - len) * 0.0; const mix = 0.28;
  C.set([P[0] * (1 - mix) + (P[0] / len) * 1.75 * mix, P[1] * (1 - mix) + (P[1] / len) * 1.75 * mix, P[2] * (1 - mix) + (P[2] / len) * 1.75 * mix].map(x => x * k), i * 3);
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(A, 3));
geo.setAttribute('aB', new THREE.BufferAttribute(B, 3));
geo.setAttribute('aC', new THREE.BufferAttribute(C, 3));
geo.setAttribute('aR', new THREE.BufferAttribute(R, 1));
const uniforms = {
  uTime: { value: 0 }, uMorph: { value: 0 }, uSize: { value: coarse ? 3.6 : 3.5 }, uPixel: { value: renderer.getPixelRatio() },
  uC1: { value: new THREE.Color('#b6ff3c') }, uC2: { value: new THREE.Color('#27e0ff') }, uAlpha: { value: 1.0 }, uPulse: { value: 0 },
};
const mat = new THREE.ShaderMaterial({
  uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `
    attribute vec3 aB; attribute vec3 aC; attribute float aR;
    uniform float uTime, uMorph, uSize, uPixel, uPulse; varying float vA; varying float vR;
    void main(){
      float m = uMorph;
      vec3 q = m < 1.0 ? mix(position, aB, smoothstep(0.0,1.0,m)) : mix(aB, aC, smoothstep(0.0,1.0,m-1.0));
      float w = 0.07 + 0.05*uPulse;
      q += w*vec3(sin(uTime*0.8+aR*20.0+q.y*3.0), cos(uTime*0.7+aR*17.0+q.x*3.0), sin(uTime*0.6+aR*13.0+q.z*3.0));
      vec4 mv = modelViewMatrix*vec4(q,1.0);
      gl_Position = projectionMatrix*mv;
      gl_PointSize = uSize*uPixel*(0.6+aR*1.4)*(7.0/-mv.z);
      vA = 0.35+0.65*aR; vR = aR;
    }`,
  fragmentShader: `
    uniform vec3 uC1, uC2; uniform float uAlpha; varying float vA; varying float vR;
    void main(){
      vec2 c = gl_PointCoord-0.5; float d = length(c);
      if(d>0.5) discard;
      float a = smoothstep(0.5,0.0,d);
      vec3 col = mix(uC1,uC2,vR);
      gl_FragColor = vec4(col*1.25, pow(a,1.6)*vA*uAlpha);
    }`,
});
const points = new THREE.Points(geo, mat);
const group = new THREE.Group();
group.add(points);
const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(2.45, 1), new THREE.MeshBasicMaterial({ color: 0x7c5cff, wireframe: true, transparent: true, opacity: 0.16 }));
group.add(wire);
scene.add(group);

const layout = { x: 1.7, scale: 1 };
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1; });
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  uniforms.uPixel.value = renderer.getPixelRatio();
}
addEventListener('resize', resize); resize();
const narrow = () => innerWidth < 820;

let scrollVel = 0, lastPos = 0;
const t0 = performance.now();
function frame() {
  const t = (performance.now() - t0) / 1000;
  uniforms.uTime.value = t;
  mouse.x += (mouse.tx - mouse.x) * 0.05; mouse.y += (mouse.ty - mouse.y) * 0.05;
  const pos = scrollPos(); scrollVel += ((pos - lastPos) - scrollVel) * 0.12; lastPos = pos;
  const sp = Math.min(Math.abs(scrollVel) / 40, 1);
  uniforms.uPulse.value += (sp - uniforms.uPulse.value) * 0.1;
  const pr = pos / Math.max(1, maxScroll());
  group.rotation.y = t * 0.12 + mouse.x * 0.5 + pr * 5.0;
  group.rotation.x = mouse.y * 0.3 + Math.sin(t * 0.2) * 0.1 + pr * 1.2;
  wire.rotation.y = -t * 0.08; wire.rotation.z = t * 0.05;
  const nx = narrow() ? 0 : layout.x;
  group.position.x += (nx - group.position.x) * 0.12;
  const sc = layout.scale * (narrow() ? 0.72 : 1);
  group.scale.setScalar(group.scale.x + (sc - group.scale.x) * 0.12);
  mat.opacity = 1; uniforms.uAlpha.value = uniforms.uAlpha.value; renderer.domElement.style.opacity = narrow() ? 0.5 : 1;
  renderer.render(scene, camera);
}
gsap.ticker.add(frame);

// ───────────────────────── GSAP: timeline 3D terikat scroll
const colorTo = (c1, c2, at, tl) => {
  const a = new THREE.Color(c1), b = new THREE.Color(c2);
  tl.to(uniforms.uC1.value, { r: a.r, g: a.g, b: a.b, duration: 0.14, ease: 'none' }, at);
  tl.to(uniforms.uC2.value, { r: b.r, g: b.g, b: b.b, duration: 0.14, ease: 'none' }, at);
};
const master = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.page', start: 'top top', end: 'bottom bottom', scrub: 1.1 } });
master
  .to(uniforms.uMorph, { value: 1, duration: 0.2 }, 0.12)
  .to(layout, { x: -1.9, duration: 0.2 }, 0.12)
  .to(uniforms.uMorph, { value: 2, duration: 0.2 }, 0.38)
  .to(layout, { x: 2.0, scale: 0.9, duration: 0.2 }, 0.38)
  .to(uniforms.uMorph, { value: 0, duration: 0.25 }, 0.72)
  .to(layout, { x: 0, scale: 1.25, duration: 0.25 }, 0.72)
  .to(uniforms.uAlpha, { value: 0.6, duration: 0.2 }, 0.38)
  .to(uniforms.uAlpha, { value: 0.5, duration: 0.2 }, 0.78);
colorTo('#27e0ff', '#7c5cff', 0.12, master);
colorTo('#7c5cff', '#ff4fd8', 0.38, master);
colorTo('#b6ff3c', '#27e0ff', 0.74, master);

// progress bar
const bar = document.querySelector('.progress i');
gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.page', start: 'top top', end: 'bottom bottom', scrub: 0.2 } });

// hero intro
const intro = gsap.timeline({ delay: 0.15, defaults: { ease: 'expo.out' } });
intro
  .from('.mega .split', { yPercent: 115, rotate: 4, duration: 1.5, stagger: 0.12 })
  .from('[data-fade]', { y: 30, opacity: 0, duration: 1.1, stagger: 0.12 }, 0.5)
  .from('.nav', { y: -40, opacity: 0, duration: 1 }, 0.2);

// counters
document.querySelectorAll('[data-count]').forEach(el => {
  const to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10), suf = el.dataset.suffix || '';
  const o = { v: 0 };
  ScrollTrigger.create({
    trigger: el, start: 'top 88%', once: true,
    onEnter: () => gsap.to(o, { v: to, duration: 1.8, ease: 'power3.out', onUpdate: () => (el.textContent = o.v.toFixed(dec) + suf) }),
  });
  el.textContent = (0).toFixed(dec) + suf;
});

// marquee
gsap.utils.toArray('.track').forEach((tr, i) => {
  const dir = tr.classList.contains('rev') ? 1 : -1;
  gsap.fromTo(tr, { xPercent: dir === -1 ? 0 : -50 }, { xPercent: dir === -1 ? -50 : 0, duration: 36, ease: 'none', repeat: -1 });
  gsap.to(tr, { x: dir * 220, ease: 'none', scrollTrigger: { trigger: '.marquee', start: 'top bottom', end: 'bottom top', scrub: true } });
});

// reveal on scroll
gsap.utils.toArray('.reveal').forEach(el => {
  gsap.from(el, { y: 70, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' } });
});
gsap.utils.toArray('.chips span').forEach((c, i) => {
  gsap.from(c, { y: 30, opacity: 0, scale: 0.9, duration: 0.7, delay: (i % 9) * 0.04, ease: 'back.out(1.7)', scrollTrigger: { trigger: '.chips', start: 'top 88%' } });
});
gsap.to('.scroll-hint', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '25% top', scrub: true } });
// headline mengecil perlahan saat scroll
gsap.to('.hero-inner', { yPercent: -12, opacity: 0.25, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
// parallax angka besar proyek
gsap.utils.toArray('.p-num').forEach(n => gsap.fromTo(n, { y: 30 }, { y: -30, ease: 'none', scrollTrigger: { trigger: n, start: 'top bottom', end: 'bottom top', scrub: true } }));

// ───────────────────────── interaksi: kursor, tombol magnetik, tilt kartu, glow proyek
if (!coarse && !reduce) {
  const cur = document.querySelector('.cursor');
  const cx = gsap.quickTo(cur, 'x', { duration: 0.25, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: 0.25, ease: 'power3' });
  addEventListener('pointermove', e => { cx(e.clientX); cy(e.clientY); });
  document.querySelectorAll('a, .chips span, .card').forEach(el => {
    el.addEventListener('pointerenter', () => cur.classList.add('hot'));
    el.addEventListener('pointerleave', () => cur.classList.remove('hot'));
  });
  document.querySelectorAll('.magnetic').forEach(el => {
    const qx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1,0.5)' }), qy = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1,0.5)' });
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); qx((e.clientX - (r.left + r.width / 2)) * 0.3); qy((e.clientY - (r.top + r.height / 2)) * 0.3); });
    el.addEventListener('pointerleave', () => { qx(0); qy(0); });
  });
  document.querySelectorAll('.tilt').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      gsap.to(el, { rotateY: (px - 0.5) * 7, rotateX: (0.5 - py) * 7, transformPerspective: 900, duration: 0.5, ease: 'power2.out' });
      el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
    });
    el.addEventListener('pointerleave', () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'elastic.out(1,0.6)' }));
  });
}

// ───────────────────────── navigasi anchor
document.querySelectorAll('[data-scroll]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  const el = document.querySelector(a.dataset.scroll); if (!el) return;
  const y = Math.max(0, el.getBoundingClientRect().top + scrollPos() - (a.dataset.scroll === '#top' ? 0 : 70));
  if (asscroll) asscroll.scrollTo(y); else window.scrollTo({ top: y, behavior: 'smooth' });
}));

window.__ready = true;
addEventListener('load', () => ScrollTrigger.refresh());
