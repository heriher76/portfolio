import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import ASScroll from '@ashthornton/asscroll';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/inter';
import './style.css';

gsap.registerPlugin(ScrollTrigger);

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const params = new URLSearchParams(location.search);
const useAss = params.has('desktop') || !coarse;
const UPWORK = 'https://www.upwork.com/freelancers/~01338b5ad2bf361beb';
document.getElementById('yr').textContent = new Date().getFullYear();

/* Screenshot proyek asli: taruh file di public/shots/ lalu isi daftar ini.
   Index 0..5 = kartu browser, API, data, otomasi, AI, respons. Kosong = pakai placeholder gambar sendiri. */
const SHOTS = {
  // 0: '/shots/sakka-landing.jpg',
  // 4: '/shots/jadi-gini.jpg',
};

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
const narrow = () => innerWidth < 820;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ───────────────────────── ukur posisi tahap
const stages = [...document.querySelectorAll('.stage')];
const journey = document.querySelector('.journey');
const STAGE_NAMES = ['start', 'browser', 'api', 'data & cloud', 'automation', 'ai', '200 ok'];
let wTop = 0, wTotal = 1, Pc = [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1];
function measure() {
  const pos = scrollPos(), vh = innerHeight;
  wTop = journey.getBoundingClientRect().top + pos;
  wTotal = Math.max(1, journey.offsetHeight - vh);
  Pc = stages.map(s => { const r = s.getBoundingClientRect(); return clamp((r.top + pos + r.height / 2 - vh / 2 - wTop) / wTotal); });
  for (let i = 1; i < Pc.length; i++) Pc[i] = Math.max(Pc[i], Pc[i - 1] + 0.001);
}
const stageF = P => {
  if (P <= Pc[0]) return 0;
  for (let i = 0; i < Pc.length - 1; i++) if (P <= Pc[i + 1]) return i + (P - Pc[i]) / (Pc[i + 1] - Pc[i]);
  return Pc.length - 1;
};

// ───────────────────────── placeholder kartu (digambar di canvas)
const CW = 1400, CH = 980, PADX = 140, PADY = 120, BW = CW - PADX * 2, BH = CH - PADY * 2;
const PAL = [
  { bg: '#eef3ff', ac: '#3b6cf6', t: 'sakka-landing.vercel.app' },
  { bg: '#f3eefe', ac: '#7a4cf0', t: 'api.example.com / v1 / orders' },
  { bg: '#e9f6ef', ac: '#17a862', t: 'database / orders' },
  { bg: '#fff3e4', ac: '#f08a1c', t: 'workflow / daily-brief' },
  { bg: '#ffeaf1', ac: '#e8457c', t: 'agent / rag-answer' },
  { bg: '#e8f6e8', ac: '#17a862', t: '200 OK / 142 ms' },
];
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function drawCard(idx) {
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c = cv.getContext('2d');
  const p = PAL[idx], X = PADX, Y = PADY;
  c.save(); c.shadowColor = 'rgba(17,17,19,.28)'; c.shadowBlur = 70; c.shadowOffsetY = 36; c.fillStyle = '#fff'; rr(c, X, Y, BW, BH, 26); c.fill(); c.restore();
  c.save(); rr(c, X, Y, BW, BH, 26); c.clip();
  c.fillStyle = '#fff'; c.fillRect(X, Y, BW, BH);
  // chrome
  c.fillStyle = '#f2f2ef'; c.fillRect(X, Y, BW, 64);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(X + 36 + i * 28, Y + 32, 8, 0, 7); c.fill(); });
  c.fillStyle = '#e4e4df'; rr(c, X + 150, Y + 14, BW - 300, 36, 18); c.fill();
  c.fillStyle = '#7a7a82'; c.font = '500 22px Inter, Arial, sans-serif'; c.textAlign = 'center'; c.fillText(p.t, X + BW / 2, Y + 39); c.textAlign = 'left';
  const bx = X + 48, by = Y + 64 + 40, bw = BW - 96, bh = BH - 64 - 80;
  const bar = (x, y, w, h, col, r = h / 2) => { c.fillStyle = col; rr(c, x, y, w, h, r); c.fill(); };
  if (idx === 0) {            // landing page
    c.fillStyle = p.bg; c.fillRect(X, Y + 64, BW, BH - 64);
    bar(bx, by + 6, 120, 18, '#111', 9); bar(bx + bw - 330, by + 6, 70, 14, '#9aa0b4'); bar(bx + bw - 240, by + 6, 70, 14, '#9aa0b4'); bar(bx + bw - 150, by - 2, 150, 34, '#111', 10);
    bar(bx, by + 100, bw * 0.62, 54, '#111', 14); bar(bx, by + 172, bw * 0.46, 54, p.ac, 14);
    bar(bx, by + 262, bw * 0.5, 16, '#9aa0b4'); bar(bx, by + 292, bw * 0.4, 16, '#9aa0b4');
    bar(bx, by + 350, 190, 54, '#111', 14); bar(bx + 210, by + 350, 190, 54, '#fff', 14);
    c.fillStyle = '#fff'; rr(c, bx + bw * 0.66, by + 90, bw * 0.34, 330, 22); c.fill(); bar(bx + bw * 0.66 + 24, by + 114, bw * 0.34 - 48, 150, p.ac + '55', 14); bar(bx + bw * 0.66 + 24, by + 290, bw * 0.2, 16, '#111'); bar(bx + bw * 0.66 + 24, by + 322, bw * 0.28, 12, '#c3c6d2');
  } else if (idx === 1) {     // kode API
    c.fillStyle = '#14141b'; c.fillRect(X, Y + 64, BW, BH - 64);
    const L = [[0, 1, 150, '#7a4cf0'], [0, 1, 260, '#cdd1e6'], [1, 1, 340, '#8fd0ff'], [1, 1, 210, '#cdd1e6'], [2, 1, 300, '#ffb86b'], [2, 1, 180, '#cdd1e6'], [2, 1, 380, '#8fd0ff'], [1, 1, 120, '#7a4cf0'], [1, 1, 330, '#cdd1e6'], [0, 1, 90, '#7a4cf0'], [0, 1, 250, '#cdd1e6'], [1, 1, 300, '#9be29b']];
    L.forEach((l, i) => { c.fillStyle = '#4b4f66'; c.font = '20px monospace'; c.fillText(String(i + 1).padStart(2, ' '), bx, by + 40 + i * 50); bar(bx + 60 + l[0] * 44, by + 26 + i * 50, l[2], 16, l[3]); });
    c.fillStyle = '#1e1e29'; rr(c, bx + bw * 0.6, by + 40, bw * 0.4, 230, 18); c.fill(); bar(bx + bw * 0.6 + 26, by + 70, 120, 18, '#9be29b'); bar(bx + bw * 0.6 + 26, by + 112, bw * 0.4 - 52, 12, '#4b4f66'); bar(bx + bw * 0.6 + 26, by + 140, bw * 0.28, 12, '#4b4f66'); bar(bx + bw * 0.6 + 26, by + 168, bw * 0.33, 12, '#4b4f66');
  } else if (idx === 2) {     // tabel data
    c.fillStyle = p.bg; c.fillRect(X, Y + 64, BW, BH - 64);
    c.fillStyle = '#fff'; rr(c, bx, by, bw, bh, 18); c.fill();
    bar(bx + 30, by + 28, 200, 22, '#111'); for (let k = 0; k < 4; k++) bar(bx + 30 + k * ((bw - 60) / 4), by + 86, 100, 12, '#9aa0b4');
    for (let r = 0; r < 7; r++) { c.fillStyle = r % 2 ? '#fafaf7' : '#fff'; c.fillRect(bx + 14, by + 116 + r * 56, bw - 28, 56); for (let k = 0; k < 4; k++) bar(bx + 30 + k * ((bw - 60) / 4), by + 136 + r * 56, k === 3 ? 90 : 60 + ((r * 37 + k * 53) % 70), 14, k === 3 ? (r % 3 ? p.ac + 'cc' : '#f2c14e') : '#c3c6d2'); }
  } else if (idx === 3) {     // alur otomasi
    c.fillStyle = p.bg; c.fillRect(X, Y + 64, BW, BH - 64);
    c.strokeStyle = '#c9ae86'; c.lineWidth = 5; c.beginPath(); c.moveTo(bx + 150, by + 120); c.bezierCurveTo(bx + 330, by + 120, bx + 300, by + 280, bx + 480, by + 280); c.bezierCurveTo(bx + 660, by + 280, bx + 640, by + 120, bx + 820, by + 120); c.stroke();
    c.beginPath(); c.moveTo(bx + 480, by + 280); c.lineTo(bx + 480, by + 400); c.stroke();
    [[bx, by + 70, 'a'], [bx + 400, by + 230, 'b'], [bx + 740, by + 70, 'c'], [bx + 400, by + 380, 'd']].forEach((n, i) => { c.save(); c.shadowColor = 'rgba(0,0,0,.12)'; c.shadowBlur = 20; c.shadowOffsetY = 8; c.fillStyle = '#fff'; rr(c, n[0], n[1], 200, 100, 20); c.fill(); c.restore(); bar(n[0] + 22, n[1] + 24, 44, 44, i % 2 ? p.ac : '#111', 12); bar(n[0] + 84, n[1] + 30, 90, 14, '#111'); bar(n[0] + 84, n[1] + 56, 70, 10, '#c3c6d2'); });
  } else if (idx === 4) {     // chat agen
    c.fillStyle = p.bg; c.fillRect(X, Y + 64, BW, BH - 64);
    const msgs = [[0, 360, 64], [1, 470, 100], [0, 300, 64], [1, 520, 140]];
    let yy = by + 6; msgs.forEach(m => { const w = m[1], x = m[0] ? bx + bw - w : bx; c.fillStyle = m[0] ? p.ac : '#fff'; rr(c, x, yy, w, m[2], 26); c.fill(); bar(x + 28, yy + 24, w - 90, 12, m[0] ? '#ffffffcc' : '#c3c6d2'); if (m[2] > 80) bar(x + 28, yy + 52, w - 150, 12, m[0] ? '#ffffffaa' : '#c3c6d2'); if (m[2] > 120) bar(x + 28, yy + 80, w - 200, 12, m[0] ? '#ffffff88' : '#c3c6d2'); yy += m[2] + 26; });
    c.fillStyle = '#fff'; rr(c, bx, by + bh - 70, bw, 64, 32); c.fill(); bar(bx + 30, by + bh - 46, 240, 14, '#c3c6d2');
  } else {                    // respons 200
    c.fillStyle = p.bg; c.fillRect(X, Y + 64, BW, BH - 64);
    c.fillStyle = '#111'; c.font = '700 250px Inter, Arial, sans-serif'; c.fillText('200', bx + 10, by + 250);
    c.fillStyle = p.ac; c.font = '600 56px Inter, Arial, sans-serif'; c.fillText('OK', bx + 520, by + 250);
    [0, 1, 2].forEach(i => { c.fillStyle = '#fff'; rr(c, bx, by + 310 + i * 78, bw, 62, 16); c.fill(); c.fillStyle = p.ac; c.beginPath(); c.arc(bx + 40, by + 341 + i * 78, 15, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(bx + 32, by + 341 + i * 78); c.lineTo(bx + 38, by + 348 + i * 78); c.lineTo(bx + 50, by + 333 + i * 78); c.stroke(); bar(bx + 80, by + 331 + i * 78, 160 + i * 70, 14, '#111'); bar(bx + bw - 150, by + 332 + i * 78, 110, 12, '#c3c6d2'); });
  }
  c.restore();
  c.fillStyle = 'rgba(17,17,19,.38)'; c.font = '600 20px Inter, Arial, sans-serif'; c.textAlign = 'right'; c.fillText('DUMMY SCREENSHOT', X + BW - 22, Y + BH - 20); c.textAlign = 'left';
  return cv;
}

// ───────────────────────── Three.js
let glOK = true, renderer;
const canvas = document.getElementById('gl');
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) { glOK = false; document.body.classList.add('nogl'); }

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 120);
scene.add(camera);
const world = new THREE.Group(); scene.add(world);
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1; });

let path, tubeMat, nodes = [], packet, cfg, cfgU, cfgS = { v: 0 }, pathLen = 50;
const NODE_U = i => 0.04 + 0.92 * (i / 6);
const PW = 5.6, PH = PW * CH / CW;

if (glOK) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  const rnd = (() => { let s = 20261207; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();

  path = new THREE.CatmullRomCurve3([
    [-3, -0.6, 9], [0, 0.2, 3], [3, 0.6, -2], [0.5, -0.3, -8], [-3, 0.8, -14], [1, -0.2, -20], [4, 0.7, -26], [1, 0, -32], [0, 0.2, -38],
  ].map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);
  pathLen = path.getLength();
  tubeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uP: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float uP, uT; varying vec2 vUv;
      void main(){
        float tr = step(vUv.x, uP);
        float dash = 0.5 + 0.5*sin(vUv.x*700.0 - uT*4.0);
        vec3 c = mix(vec3(0.66,0.66,0.68), vec3(0.07,0.07,0.075), tr);
        float a = mix(0.35 + 0.25*dash, 0.95, tr);
        gl_FragColor = vec4(c, a);
      }`,
  });
  const tubeMesh = new THREE.Mesh(new THREE.TubeGeometry(path, 700, 0.007, 6, false), tubeMat); tubeMesh.renderOrder = -1; world.add(tubeMesh);

  // tekstur kartu
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const texOf = idx => {
    if (SHOTS[idx]) {
      const t = new THREE.TextureLoader().load(SHOTS[idx], () => {}, undefined, () => {}); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t;
    }
    const t = new THREE.CanvasTexture(drawCard(idx)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  };
  const mkCard = (idx, scale = 1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshBasicMaterial({ map: texOf(idx), transparent: true, depthWrite: false, toneMapped: false }));
    m.scale.setScalar(scale); return m;
  };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();

  // 6 kartu di sepanjang jalur; kartu 1 diberi tumpukan kartu di belakang
  for (let k = 0; k < 6; k++) {
    const i = k + 1, u = NODE_U(i), p = path.getPointAt(u), T = path.getTangentAt(u);
    const holder = new THREE.Group(), g = new THREE.Group();
    holder.position.copy(p); holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), T.clone().negate());
    const side = i % 2 ? 1 : -1;           // ganjil: kartu di kiri layar → menghadap ke kanan
    const face = new THREE.Group(); face.add(mkCard(k));
    g.add(face); g.userData.face = face; g.userData.yaw = side * 0.34;
    if (i === 1) {
      [[1, 0.62, 1.7, 0.7, -1.2], [2, 0.5, 3.1, 1.3, -2.4], [3, 0.4, 4.3, 1.8, -3.6]].forEach(([ci, sc, ox, oy, oz]) => { const c = mkCard(ci, sc); c.position.set(ox, oy, oz); face.add(c); });
    }
    holder.add(g); world.add(holder); nodes.push({ i, holder, g });
  }

  // paket request
  packet = new THREE.Group();
  packet.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 14), new THREE.MeshBasicMaterial({ color: '#111113', depthTest: false })));
  packet.children[0].renderOrder = 7;
  const ring = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#17a862', transparent: true, opacity: 0.3, depthWrite: false })); ring.scale.setScalar(0.55); ring.renderOrder = 6; packet.add(ring);
  world.add(packet);

  // bentuk konfigurator (titik gelap di latar terang)
  const CN = coarse ? 5000 : 9000, cA = [new Float32Array(CN * 3), new Float32Array(CN * 3), new Float32Array(CN * 3), new Float32Array(CN * 3)], cR = new Float32Array(CN);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < CN; i++) {
    cR[i] = rnd();
    const y = 1 - (i / (CN - 1)) * 2, rr2 = Math.sqrt(1 - y * y), th = golden * i;
    cA[0].set([Math.cos(th) * rr2 * 1.7, y * 1.7, Math.sin(th) * rr2 * 1.7], i * 3);
    const t = rnd() * Math.PI * 2, rk = 1 + 0.45 * Math.cos(3 * t), a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.2;
    cA[1].set([(rk * Math.cos(2 * t) + Math.cos(a) * d) * 1.45, (rk * Math.sin(2 * t) + Math.sin(a) * d) * 1.45, (0.45 * Math.sin(3 * t) + Math.cos(a * 1.7) * d) * 1.45], i * 3);
    const f = Math.floor(rnd() * 6), u = rnd() * 2 - 1, v = rnd() * 2 - 1, s = 1.2;
    cA[2].set([[s, u * s, v * s], [-s, u * s, v * s], [u * s, s, v * s], [u * s, -s, v * s], [u * s, v * s, s], [u * s, v * s, -s]][f], i * 3);
    const ex = -Math.log(rnd() + 1e-6), ey = -Math.log(rnd() + 1e-6), ez = -Math.log(rnd() + 1e-6), sm = ex + ey + ez, sg = () => (rnd() < 0.5 ? -1 : 1);
    cA[3].set([sg() * ex / sm * 2.1, sg() * ey / sm * 2.1, sg() * ez / sm * 2.1], i * 3);
  }
  const cgeo = new THREE.BufferGeometry();
  cgeo.setAttribute('position', new THREE.BufferAttribute(cA[0], 3)); cgeo.setAttribute('a1', new THREE.BufferAttribute(cA[1], 3));
  cgeo.setAttribute('a2', new THREE.BufferAttribute(cA[2], 3)); cgeo.setAttribute('a3', new THREE.BufferAttribute(cA[3], 3)); cgeo.setAttribute('aR', new THREE.BufferAttribute(cR, 1));
  cfgU = { uTime: { value: 0 }, uA: { value: 0 }, uB: { value: 0 }, uMix: { value: 1 }, uPix: { value: renderer.getPixelRatio() }, uC1: { value: new THREE.Color('#111113') }, uC2: { value: new THREE.Color('#6b6b72') } };
  const cmat = new THREE.ShaderMaterial({
    uniforms: cfgU, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: `attribute vec3 a1; attribute vec3 a2; attribute vec3 a3; attribute float aR;
      uniform float uTime, uA, uB, uMix, uPix; varying float vR;
      vec3 pk(float i){ return i < 0.5 ? position : (i < 1.5 ? a1 : (i < 2.5 ? a2 : a3)); }
      void main(){
        vec3 q = mix(pk(uA), pk(uB), smoothstep(0.0,1.0,uMix));
        q += 0.06*vec3(sin(uTime*0.8+aR*20.0+q.y*3.0), cos(uTime*0.7+aR*17.0+q.x*3.0), sin(uTime*0.6+aR*13.0+q.z*3.0));
        vec4 mv = modelViewMatrix*vec4(q,1.0); gl_Position = projectionMatrix*mv;
        gl_PointSize = 2.6*uPix*(0.6+aR*1.2)*(7.0/-mv.z); vR = aR; }`,
    fragmentShader: `uniform vec3 uC1, uC2; varying float vR;
      void main(){ vec2 c = gl_PointCoord-0.5; float d = length(c); if(d>0.5) discard; float a = smoothstep(0.5,0.25,d);
        gl_FragColor = vec4(mix(uC1,uC2,vR), a*(0.45+0.5*vR)); }`,
  });
  cfg = new THREE.Group(); cfg.add(new THREE.Points(cgeo, cmat)); cfg.visible = false; camera.add(cfg);
}

function resize() {
  if (!glOK) return;
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  cfgU && (cfgU.uPix.value = renderer.getPixelRatio());
}
addEventListener('resize', () => { resize(); measure(); });
resize();

// ───────────────────────── loop utama
const LAT = [-3.0, 2.0, -2.0, 2.0, -2.0, 2.0, -2.0];
const hudStage = document.getElementById('hudStage'), dots = [...document.querySelectorAll('.dots li')], hud = document.querySelector('.hud'), dotsWrap = document.querySelector('.dots');
let fs = 0, lastStage = -1, t0 = performance.now(), tPrev = 0;
const UP = new THREE.Vector3(0, 1, 0), tmpR = new THREE.Vector3(), tmpL = new THREE.Vector3();

function frame() {
  if (!glOK) return;
  const t = (performance.now() - t0) / 1000;
  const dt = Math.min(0.1, Math.max(0.001, t - tPrev)); tPrev = t; const kk = 1 - Math.exp(-dt * 5);
  mouse.x += (mouse.tx - mouse.x) * (1 - Math.exp(-dt * 3)); mouse.y += (mouse.ty - mouse.y) * (1 - Math.exp(-dt * 3));
  const pos = scrollPos(), P = clamp((pos - wTop) / wTotal), f = stageF(P);
  fs += (f - fs) * kk;
  const fi = Math.min(5, Math.max(0, Math.floor(fs))), fr = smooth(0, 1, fs - fi);
  const u = clamp(NODE_U(0) + 0.92 * (Math.min(fs, 6) / 6), 0, 0.97);
  const lat = narrow() ? 0 : (LAT[fi] * (1 - fr) + LAT[Math.min(6, fi + 1)] * fr);
  const back = 0.1 + 0.02 * Math.max(0, 1 - fs);

  const T = path.getTangentAt(u);
  tmpR.crossVectors(T, UP).normalize();
  const base = path.getPointAt(clamp(u - back, 0, 1));
  if (u - back < 0) base.addScaledVector(T, (u - back) * pathLen);
  camera.position.copy(base).addScaledVector(tmpR, lat + mouse.x * 0.4).addScaledVector(UP, (narrow() ? 1.4 : 0.35) - mouse.y * 0.25);
  tmpL.copy(path.getPointAt(clamp(u + 0.02, 0, 1)));
  if (!narrow()) tmpL.addScaledVector(tmpR, lat * 0.62);
  if (narrow()) tmpL.y -= 1.2;
  camera.lookAt(tmpL);

  packet.position.copy(path.getPointAt(u));
  packet.scale.setScalar(1 + 0.12 * Math.sin(t * 7));
  tubeMat.uniforms.uP.value = u; tubeMat.uniforms.uT.value = t;

  nodes.forEach(n => {
    const d = Math.abs(fs - n.i); let s = 0.03 + 0.55 * (1 - smooth(0.2, 1.7, d));
    if (n.i === 1) s = Math.max(s, 0.55 * 0.9) * (1 + 1.8 * (1 - clamp(fs)));
    n.g.scale.setScalar(Math.max(0.001, s)); n.holder.visible = s > 0.05;
    const face = n.g.userData.face;
    face.rotation.y = n.g.userData.yaw + mouse.x * 0.12 * (n.i % 2 ? 1 : -1) * 0 + mouse.x * 0.1;
    face.rotation.x = -0.05 + mouse.y * 0.06;
    face.position.y = Math.sin(t * 0.8 + n.i) * 0.06;
  });

  const cs = cfgS.v, cm = smooth(0.4, 1, cs);
  cfg.visible = cm > 0.01; world.visible = cs < 0.55;
  if (cfg.visible) {
    cfg.position.set(narrow() ? 0 : 1.9, narrow() ? 1.4 : 0, -6.6);
    cfg.scale.setScalar(cm * (narrow() ? 0.62 : 1));
    cfg.rotation.y = t * 0.15 + mouse.x * 0.5; cfg.rotation.x = mouse.y * 0.25 + Math.sin(t * 0.3) * 0.08;
    cfgU.uTime.value = t;
  }
  renderer.domElement.style.opacity = (narrow() ? 0.7 : 1) * (1 - 0.95 * Math.sin(Math.PI * clamp((cs - 0.25) / 0.4)));

  const act = Math.round(fs), inJ = pos < wTop + wTotal + innerHeight * 0.4;
  if (act !== lastStage) { lastStage = act; hudStage.textContent = '→ ' + STAGE_NAMES[act]; dots.forEach((d, i) => d.classList.toggle('on', i === act - 1)); }
  hud.style.opacity = inJ ? 1 : 0; dotsWrap.style.opacity = inJ ? 1 : 0;
  renderer.render(scene, camera);
}
gsap.ticker.add(frame);
window.__dbg = () => ({ fs, Pc, wTotal });

// ───────────────────────── GSAP
const bar = document.querySelector('.progress i');
gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.page', start: 'top top', end: 'bottom bottom', scrub: 0.2 } });

const intro = gsap.timeline({ delay: 0.15, defaults: { ease: 'expo.out' } });
intro
  .from('.mega .split', { yPercent: 115, rotate: 3, duration: 1.5, stagger: 0.12 })
  .from('[data-fade]', { y: 30, opacity: 0, duration: 1.1, stagger: 0.12 }, 0.5)
  .from('.nav', { y: -40, opacity: 0, duration: 1 }, 0.2);
if (glOK) gsap.from(renderer.domElement, { opacity: 0, duration: 1.6, ease: 'power2.out', delay: 0.3, clearProps: 'opacity' });
gsap.to('.scroll-hint', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '25% top', scrub: true } });

document.querySelectorAll('[data-count]').forEach(el => {
  const to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10), suf = el.dataset.suffix || '', o = { v: 0 };
  el.textContent = (0).toFixed(dec) + suf;
  ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(o, { v: to, duration: 1.8, ease: 'power3.out', onUpdate: () => (el.textContent = o.v.toFixed(dec) + suf) }) });
});
gsap.utils.toArray('.reveal').forEach(el => {
  gsap.from(el, { y: 60, opacity: 0, duration: 1.0, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' } });
});
ScrollTrigger.create({ trigger: '#start', start: 'top 85%', end: 'top 30%', scrub: 0.6, onUpdate: s => { cfgS.v = s.progress; } });

// ───────────────────────── konfigurator brief
const state = { k: 0, name: 'an interactive 3D website' };
const COLS = [['#111113', '#6b6b72'], ['#111113', '#17a862'], ['#3b3b44', '#111113'], ['#17a862', '#111113']];
const detailsEl = document.getElementById('details'), tlEl = document.getElementById('tl'), briefEl = document.getElementById('brief'), toast = document.getElementById('toast');
const buildBrief = () => {
  const d = detailsEl.value.trim();
  return `Hi Heri, I found your portfolio. I'd like to build ${state.name}.\nTimeline: ${tlEl.value}.${d ? `\nDetails: ${d}` : ''}\nCould we talk about scope and next steps?`;
};
const refreshBrief = () => { briefEl.textContent = buildBrief(); };
document.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.opt').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
  state.k = +b.dataset.k; state.name = b.dataset.name; refreshBrief();
  if (glOK) {
    if (cfgU.uMix.value < 1) cfgU.uA.value = cfgU.uMix.value > 0.5 ? cfgU.uB.value : cfgU.uA.value; else cfgU.uA.value = cfgU.uB.value;
    cfgU.uB.value = state.k; cfgU.uMix.value = 0;
    gsap.to(cfgU.uMix, { value: 1, duration: 1.2, ease: 'power2.inOut' });
    const [c1, c2] = COLS[state.k].map(c => new THREE.Color(c));
    gsap.to(cfgU.uC1.value, { r: c1.r, g: c1.g, b: c1.b, duration: 1 }); gsap.to(cfgU.uC2.value, { r: c2.r, g: c2.g, b: c2.b, duration: 1 });
  }
}));
detailsEl.addEventListener('input', refreshBrief); tlEl.addEventListener('change', refreshBrief); refreshBrief();
document.getElementById('copyBtn').addEventListener('click', async () => {
  const txt = buildBrief();
  try { await navigator.clipboard.writeText(txt); } catch (e) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e2) {} ta.remove(); }
  toast.textContent = 'Brief copied. Paste it into your Upwork message.';
  window.open(UPWORK, '_blank', 'noopener');
});

// ───────────────────────── kursor + tombol magnetik
if (!coarse && !reduce) {
  const cur = document.querySelector('.cursor');
  const cx = gsap.quickTo(cur, 'x', { duration: 0.25, ease: 'power3' }), cy = gsap.quickTo(cur, 'y', { duration: 0.25, ease: 'power3' });
  addEventListener('pointermove', e => { cx(e.clientX); cy(e.clientY); });
  document.querySelectorAll('a, button').forEach(el => { el.addEventListener('pointerenter', () => cur.classList.add('hot')); el.addEventListener('pointerleave', () => cur.classList.remove('hot')); });
  document.querySelectorAll('.magnetic').forEach(el => {
    const qx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1,0.5)' }), qy = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1,0.5)' });
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); qx((e.clientX - (r.left + r.width / 2)) * 0.3); qy((e.clientY - (r.top + r.height / 2)) * 0.3); });
    el.addEventListener('pointerleave', () => { qx(0); qy(0); });
  });
}

document.querySelectorAll('[data-scroll]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  const el = document.querySelector(a.dataset.scroll); if (!el) return;
  const target = el.classList.contains('stage') ? el.getBoundingClientRect().top + el.offsetHeight / 2 - innerHeight / 2 : el.getBoundingClientRect().top - 70;
  const y = Math.max(0, target + scrollPos());
  if (asscroll) asscroll.scrollTo(y); else window.scrollTo({ top: y, behavior: 'smooth' });
}));

ScrollTrigger.addEventListener('refresh', measure);
addEventListener('load', () => { measure(); ScrollTrigger.refresh(); });
document.fonts && document.fonts.ready.then(() => { measure(); ScrollTrigger.refresh(); });
measure();
window.__ready = true;
