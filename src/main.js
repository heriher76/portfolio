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
const useAss = params.has('desktop') || !coarse;
const UPWORK = 'https://www.upwork.com/freelancers/~01338b5ad2bf361beb';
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
const narrow = () => innerWidth < 820;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ───────────────────────── tahap perjalanan: ukur posisi tiap section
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

// ───────────────────────── Three.js
let glOK = true, renderer;
const canvas = document.getElementById('gl');
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) { glOK = false; document.body.classList.add('nogl'); }

const COL = { cyan: '#27e0ff', violet: '#7c5cff', blue: '#4d8bff', lime: '#b6ff3c', pink: '#ff4fd8', green: '#4dff9a' };
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 120);
scene.add(camera);
const world = new THREE.Group(); scene.add(world);
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1; });

let path, tubeMat, nodes = [], packet, trail, trailPos, trailCol, cfg, cfgU, cfgS = { v: 0 };
const NODE_U = i => 0.04 + 0.92 * (i / 6);
const TRAIL_N = 70; let pathLen = 50;

if (glOK) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);
  scene.fog = new THREE.FogExp2(0x07070b, 0.02);
  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const dl = new THREE.DirectionalLight(0xffffff, 1.4); dl.position.set(3, 5, 4); scene.add(dl);

  const rnd = (() => { let s = 20261207; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();

  // jalur request
  path = new THREE.CatmullRomCurve3([
    [-3, -0.6, 9], [0, 0.2, 3], [3, 0.6, -2], [0.5, -0.3, -8], [-3, 0.8, -14], [1, -0.2, -20], [4, 0.7, -26], [1, 0, -32], [0, 0.2, -38],
  ].map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);
  tubeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uP: { value: 0 }, uT: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform float uP, uT; varying vec2 vUv;
      void main(){
        float tr = step(vUv.x, uP);
        float dash = 0.5 + 0.5*sin(vUv.x*900.0 - uT*5.0);
        vec3 c = mix(vec3(0.15,0.88,1.0), vec3(0.49,0.36,1.0), vUv.x);
        float a = mix(0.16 + 0.12*dash, 0.95, tr);
        gl_FragColor = vec4(c*(tr > 0.5 ? 1.05 : 0.85), a * (tr > 0.5 ? 0.8 : 1.0));
      }`,
  });
  pathLen = path.getLength();
  world.add(new THREE.Mesh(new THREE.TubeGeometry(path, 500, 0.024, 8, false), tubeMat));

  // glow
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d');
  const gg = gx.createRadialGradient(64, 64, 0, 64, 64, 64); gg.addColorStop(0, 'rgba(255,255,255,1)'); gg.addColorStop(0.25, 'rgba(255,255,255,.35)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
  gx.fillStyle = gg; gx.fillRect(0, 0, 128, 128);
  const GLOW = new THREE.CanvasTexture(gc);
  // debu di sepanjang jalur
  const DN = coarse ? 1400 : 2600, dpos = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) {
    const p = path.getPointAt(rnd()); const a = rnd() * Math.PI * 2, r = 1.5 + rnd() * 7, y = (rnd() - 0.5) * 7;
    dpos.set([p.x + Math.cos(a) * r, p.y + y, p.z + Math.sin(a) * r], i * 3);
  }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  world.add(new THREE.Points(dg, new THREE.PointsMaterial({ map: GLOW, color: 0x9fb4ff, size: 0.12, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })));

  const halo = (color, s, op = 0.5) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op })); m.scale.setScalar(s); return m; };
  const fillMat = tint => new THREE.MeshStandardMaterial({ color: '#10101c', roughness: 0.45, metalness: 0.35, emissive: tint, emissiveIntensity: 0.12, transparent: true, opacity: 0.78 });
  const edged = (geo, tint) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geo, fillMat(tint))); g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), new THREE.LineBasicMaterial({ color: tint }))); return g; };
  const basic = (geo, color, op = 1) => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: op < 1, opacity: op }));

  // node 1: jendela browser
  const mkBrowser = () => {
    const g = new THREE.Group(), t = COL.cyan;
    g.add(edged(new THREE.BoxGeometry(3, 2, 0.16), t));
    const bar = edged(new THREE.BoxGeometry(3, 0.28, 0.18), t); bar.position.y = 0.86; g.add(bar);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { const d = basic(new THREE.SphereGeometry(0.05, 10, 8), c); d.position.set(-1.2 + i * 0.2, 0.86, 0.12); g.add(d); });
    const rows = [];
    for (let i = 0; i < 4; i++) { const m = basic(new THREE.BoxGeometry(2.2 - i * 0.35, 0.12, 0.04), t, 0.7); m.position.set(-0.4 - i * 0.17, 0.4 - i * 0.3, 0.1); g.add(m); rows.push(m); }
    const cur = basic(new THREE.BoxGeometry(0.12, 0.12, 0.04), COL.lime); cur.position.set(0.9, -0.7, 0.1); g.add(cur);
    g.add(halo(t, 5.5, 0.22));
    g.userData.update = tm => { cur.visible = Math.sin(tm * 6) > 0; rows.forEach((r, i) => { r.material.opacity = 0.45 + 0.35 * Math.sin(tm * 1.5 + i); }); };
    return g;
  };
  // node 2: gerbang API (cincin berlapis)
  const mkAPI = () => {
    const g = new THREE.Group(), rings = [];
    [COL.violet, COL.blue, COL.cyan].forEach((c, i) => { const r = basic(new THREE.TorusGeometry(1.1, 0.07, 12, 48), c); r.position.z = -0.5 + i * 0.5; g.add(r); rings.push(r); });
    const hex = basic(new THREE.TorusGeometry(1.75, 0.04, 6, 6), COL.violet, 0.9); g.add(hex);
    g.add(halo(COL.violet, 5.5, 0.25));
    g.userData.update = tm => { rings.forEach((r, i) => { r.rotation.z = tm * (0.5 + i * 0.3) * (i % 2 ? -1 : 1); r.scale.setScalar(1 + 0.05 * Math.sin(tm * 2 + i)); }); hex.rotation.z = tm * 0.2; };
    return g;
  };
  // node 3: database (tumpukan disk)
  const mkData = () => {
    const g = new THREE.Group(), leds = [];
    for (let i = 0; i < 3; i++) {
      const d = edged(new THREE.CylinderGeometry(1.15, 1.15, 0.5, 40), COL.blue); d.position.y = (i - 1) * 0.72; g.add(d);
      const led = basic(new THREE.SphereGeometry(0.06, 8, 8), COL.lime); led.position.set(0.95, (i - 1) * 0.72, 0.62); g.add(led); leds.push(led);
    }
    g.add(halo(COL.blue, 5.5, 0.25));
    g.userData.update = tm => { leds.forEach((l, i) => { l.visible = Math.sin(tm * 5 + i * 2) > -0.2; }); g.rotation.y = Math.sin(tm * 0.5) * 0.3; };
    return g;
  };
  // node 4: roda gigi otomasi
  const gear = (r, teeth, h, tint) => {
    const w = new THREE.Group(), g = new THREE.Group();
    g.add(edged(new THREE.CylinderGeometry(r, r, h, teeth * 2), tint));
    for (let i = 0; i < teeth; i++) { const a = (i / teeth) * Math.PI * 2, t = basic(new THREE.BoxGeometry(0.3, h, 0.36), tint); t.position.set(Math.cos(a) * (r + 0.1), 0, Math.sin(a) * (r + 0.1)); t.rotation.y = -a; g.add(t); }
    g.rotation.x = Math.PI / 2; w.add(g); return w;
  };
  const mkAuto = () => {
    const g = new THREE.Group(), g1 = gear(1.0, 10, 0.3, COL.lime), g2 = gear(0.7, 7, 0.3, COL.cyan), g3 = gear(0.45, 5, 0.3, COL.pink);
    g1.position.set(-0.55, -0.1, 0); g2.position.set(1.0, 0.55, 0); g3.position.set(0.7, -0.9, 0); g.add(g1, g2, g3); g.add(halo(COL.lime, 5.5, 0.2));
    g.userData.update = tm => { g1.rotation.z = tm * 0.6; g2.rotation.z = -tm * 0.86 + 0.3; g3.rotation.z = tm * 1.3; };
    return g;
  };
  // node 5: otak AI (icosahedron + inti + satelit)
  const mkAI = () => {
    const g = new THREE.Group();
    const ico = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), new THREE.MeshBasicMaterial({ color: COL.pink, wireframe: true, transparent: true, opacity: 0.8 })); g.add(ico);
    const core = basic(new THREE.SphereGeometry(0.5, 24, 18), COL.pink); g.add(core);
    const orb = []; for (let i = 0; i < 8; i++) { const o = basic(new THREE.SphereGeometry(0.07, 8, 8), COL.cyan); g.add(o); orb.push(o); }
    g.add(halo(COL.pink, 5.4, 0.3));
    g.userData.update = tm => { ico.rotation.y = tm * 0.3; ico.rotation.x = tm * 0.2; core.scale.setScalar(1 + 0.12 * Math.sin(tm * 3)); orb.forEach((o, i) => { const a = tm * 0.9 + i * 0.785, r = 1.75 + 0.12 * Math.sin(tm + i); o.position.set(Math.cos(a) * r, Math.sin(a * 1.3) * 0.9, Math.sin(a) * r * 0.6); }); };
    return g;
  };
  // node 6: respons 200 OK (kristal hijau + gelombang)
  const mkResp = () => {
    const g = new THREE.Group(), oct = edged(new THREE.OctahedronGeometry(1.25), COL.green), waves = [];
    g.add(oct);
    for (let i = 0; i < 3; i++) { const w = basic(new THREE.TorusGeometry(1, 0.02, 8, 64), COL.green, 0.6); g.add(w); waves.push(w); }
    g.add(halo(COL.green, 6, 0.3));
    g.userData.update = tm => { oct.rotation.y = tm * 0.5; oct.rotation.x = Math.sin(tm * 0.4) * 0.3; waves.forEach((w, i) => { const f = (tm * 0.35 + i / 3) % 1; w.scale.setScalar(1.3 + f * 2.6); w.material.opacity = 0.6 * (1 - f); }); };
    return g;
  };
  [mkBrowser, mkAPI, mkData, mkAuto, mkAI, mkResp].forEach((mk, k) => {
    const i = k + 1, u = NODE_U(i), p = path.getPointAt(u), T = path.getTangentAt(u);
    const holder = new THREE.Group(), g = mk();
    holder.position.copy(p); holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), T.clone().negate());
    holder.add(g); world.add(holder); nodes.push({ i, holder, g });
  });

  // paket request + ekor
  packet = new THREE.Group(); packet.add(basic(new THREE.SphereGeometry(0.1, 16, 12), '#ffffff')); packet.add(halo(COL.lime, 1.3, 0.85)); world.add(packet);
  trailPos = new Float32Array(TRAIL_N * 3); trailCol = new Float32Array(TRAIL_N * 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(trailPos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
  trail = new THREE.Points(tg, new THREE.PointsMaterial({ map: GLOW, size: 0.12, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); trail.frustumCulled = false; world.add(trail);

  // bentuk konfigurator (menempel di kamera)
  const CN = coarse ? 5000 : 9000, cA = [new Float32Array(CN * 3), new Float32Array(CN * 3), new Float32Array(CN * 3), new Float32Array(CN * 3)], cR = new Float32Array(CN);
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < CN; i++) {
    cR[i] = rnd();
    const y = 1 - (i / (CN - 1)) * 2, rr = Math.sqrt(1 - y * y), th = golden * i;
    cA[0].set([Math.cos(th) * rr * 1.7, y * 1.7, Math.sin(th) * rr * 1.7], i * 3);                      // 3D site: bola
    const t = rnd() * Math.PI * 2, rk = 1 + 0.45 * Math.cos(3 * t), a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.2;
    cA[1].set([(rk * Math.cos(2 * t) + Math.cos(a) * d) * 1.45, (rk * Math.sin(2 * t) + Math.sin(a) * d) * 1.45, (0.45 * Math.sin(3 * t) + Math.cos(a * 1.7) * d) * 1.45], i * 3);   // automation: torus knot
    const f = Math.floor(rnd() * 6), u = rnd() * 2 - 1, v = rnd() * 2 - 1, s = 1.2;
    cA[2].set([[s, u * s, v * s], [-s, u * s, v * s], [u * s, s, v * s], [u * s, -s, v * s], [u * s, v * s, s], [u * s, v * s, -s]][f], i * 3);                                   // SaaS: kubus
    const ex = -Math.log(rnd() + 1e-6), ey = -Math.log(rnd() + 1e-6), ez = -Math.log(rnd() + 1e-6), sm = ex + ey + ez, sg = () => (rnd() < 0.5 ? -1 : 1);
    cA[3].set([sg() * ex / sm * 2.1, sg() * ey / sm * 2.1, sg() * ez / sm * 2.1], i * 3);                                                                                       // AI: oktahedron
  }
  const cgeo = new THREE.BufferGeometry();
  cgeo.setAttribute('position', new THREE.BufferAttribute(cA[0], 3)); cgeo.setAttribute('a1', new THREE.BufferAttribute(cA[1], 3));
  cgeo.setAttribute('a2', new THREE.BufferAttribute(cA[2], 3)); cgeo.setAttribute('a3', new THREE.BufferAttribute(cA[3], 3)); cgeo.setAttribute('aR', new THREE.BufferAttribute(cR, 1));
  cfgU = { uTime: { value: 0 }, uA: { value: 0 }, uB: { value: 0 }, uMix: { value: 1 }, uPix: { value: renderer.getPixelRatio() }, uC1: { value: new THREE.Color(COL.cyan) }, uC2: { value: new THREE.Color(COL.violet) } };
  const cmat = new THREE.ShaderMaterial({
    uniforms: cfgU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 a1; attribute vec3 a2; attribute vec3 a3; attribute float aR;
      uniform float uTime, uA, uB, uMix, uPix; varying float vR;
      vec3 pk(float i){ return i < 0.5 ? position : (i < 1.5 ? a1 : (i < 2.5 ? a2 : a3)); }
      void main(){
        vec3 q = mix(pk(uA), pk(uB), smoothstep(0.0,1.0,uMix));
        q += 0.06*vec3(sin(uTime*0.8+aR*20.0+q.y*3.0), cos(uTime*0.7+aR*17.0+q.x*3.0), sin(uTime*0.6+aR*13.0+q.z*3.0));
        vec4 mv = modelViewMatrix*vec4(q,1.0); gl_Position = projectionMatrix*mv;
        gl_PointSize = 3.6*uPix*(0.6+aR*1.4)*(7.0/-mv.z); vR = aR; }`,
    fragmentShader: `uniform vec3 uC1, uC2; varying float vR;
      void main(){ vec2 c = gl_PointCoord-0.5; float d = length(c); if(d>0.5) discard; float a = pow(smoothstep(0.5,0.0,d),1.6);
        gl_FragColor = vec4(mix(uC1,uC2,vR)*1.25, a*(0.35+0.65*vR)); }`,
  });
  cfg = new THREE.Group(); cfg.add(new THREE.Points(cgeo, cmat)); cfg.visible = false; camera.add(cfg);
  cfg.renderOrder = 5;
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
const LAT = [-2.6, 1.7, -1.7, 1.7, -1.7, 1.7, -1.7];
const hudStage = document.getElementById('hudStage'), dots = [...document.querySelectorAll('.dots li')], hud = document.querySelector('.hud'), dotsWrap = document.querySelector('.dots');
let fs = 0, lastStage = -1, t0 = performance.now(), tPrev = 0, mxs = 0;
const UP = new THREE.Vector3(0, 1, 0), tmpV = new THREE.Vector3(), tmpR = new THREE.Vector3(), tmpL = new THREE.Vector3();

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
  const back = 0.085 + 0.032 * Math.max(0, 1 - fs);

  // kamera mengikuti jalur
  const T = path.getTangentAt(u);
  tmpR.crossVectors(T, UP).normalize();
  const base = path.getPointAt(clamp(u - back, 0, 1));
  if (u - back < 0) base.addScaledVector(T, (u - back) * pathLen);
  camera.position.copy(base).addScaledVector(tmpR, lat + mouse.x * 0.45).addScaledVector(UP, (narrow() ? 1.5 : 0.55) - mouse.y * 0.3);
  tmpL.copy(path.getPointAt(clamp(u + 0.02, 0, 1)));
  if (!narrow()) tmpL.addScaledVector(tmpR, lat * 0.62);
  if (narrow()) tmpL.y -= 1.3;
  camera.lookAt(tmpL);

  // paket request
  const pp = path.getPointAt(u); packet.position.copy(pp);
  packet.scale.setScalar(1 + 0.15 * Math.sin(t * 8));
  for (let i = 0; i < TRAIL_N; i++) {
    const uu = clamp(u - i * 0.0022, 0, 1), q = path.getPointAt(uu), k = (1 - i / TRAIL_N) ** 2;
    trailPos[i * 3] = q.x + Math.sin(t * 3 + i) * 0.03; trailPos[i * 3 + 1] = q.y + Math.cos(t * 3 + i) * 0.03; trailPos[i * 3 + 2] = q.z;
    trailCol[i * 3] = 0.45 * k; trailCol[i * 3 + 1] = 1.0 * k; trailCol[i * 3 + 2] = 0.2 * k;
  }
  trail.geometry.attributes.position.needsUpdate = true; trail.geometry.attributes.color.needsUpdate = true;
  tubeMat.uniforms.uP.value = u; tubeMat.uniforms.uT.value = t;

  // node: denyut saat aktif
  nodes.forEach(n => {
    const d = Math.abs(fs - n.i); let s = 0.04 + 1.1 * (1 - smooth(0.2, 1.7, d));
    if (n.i === 1) s *= 1 + 1.1 * (1 - clamp(fs));
    n.g.scale.setScalar(Math.max(0.001, s)); n.holder.visible = s > 0.05; n.g.userData.update(t);
  });

  // bentuk konfigurator
  const cs = cfgS.v;
  const cm = smooth(0.4, 1, cs);
  cfg.visible = cm > 0.01; world.visible = cs < 0.55;
  if (cfg.visible) {
    cfg.position.set(narrow() ? 0 : 1.9, narrow() ? 1.4 : 0, -6.6);
    cfg.scale.setScalar(cm * (narrow() ? 0.62 : 1));
    cfg.rotation.y = t * 0.15 + mouse.x * 0.5; cfg.rotation.x = mouse.y * 0.25 + Math.sin(t * 0.3) * 0.08;
    cfgU.uTime.value = t;
  }
  renderer.domElement.style.opacity = (narrow() ? 0.55 : 1) * (1 - 0.9 * Math.sin(Math.PI * clamp((cs - 0.25) / 0.4)));

  // HUD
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
  .from('.mega .split', { yPercent: 115, rotate: 4, duration: 1.5, stagger: 0.12 })
  .from('[data-fade]', { y: 30, opacity: 0, duration: 1.1, stagger: 0.12 }, 0.5)
  .from('.nav', { y: -40, opacity: 0, duration: 1 }, 0.2);
gsap.to('.scroll-hint', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: '25% top', scrub: true } });

document.querySelectorAll('[data-count]').forEach(el => {
  const to = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10), suf = el.dataset.suffix || '', o = { v: 0 };
  el.textContent = (0).toFixed(dec) + suf;
  ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(o, { v: to, duration: 1.8, ease: 'power3.out', onUpdate: () => (el.textContent = o.v.toFixed(dec) + suf) }) });
});

gsap.utils.toArray('.reveal').forEach(el => {
  gsap.from(el, { y: 60, opacity: 0, duration: 1.0, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', toggleActions: 'play none none none' } });
});

// bentuk konfigurator muncul saat mendekati form
ScrollTrigger.create({ trigger: '#start', start: 'top 85%', end: 'top 30%', scrub: 0.6, onUpdate: s => { cfgS.v = s.progress; } });

// ───────────────────────── konfigurator brief
const state = { k: 0, name: 'an interactive 3D website' };
const COLS = [[COL.cyan, COL.violet], [COL.pink, COL.violet], [COL.blue, COL.cyan], [COL.lime, COL.cyan]];
const detailsEl = document.getElementById('details'), tlEl = document.getElementById('tl'), briefEl = document.getElementById('brief'), toast = document.getElementById('toast');
const buildBrief = () => {
  const d = detailsEl.value.trim();
  return `Hi Heri, I found your portfolio.\n\nI'd like to build ${state.name}.\nTimeline: ${tlEl.value}.${d ? `\nDetails: ${d}` : ''}\n\nCould we talk about scope and next steps?`;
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

// ───────────────────────── interaksi: kursor dan tombol magnetik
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

// navigasi anchor
document.querySelectorAll('[data-scroll]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  const el = document.querySelector(a.dataset.scroll); if (!el) return;
  const target = el.classList.contains('stage') ? el.getBoundingClientRect().top + el.offsetHeight / 2 - innerHeight / 2 : el.getBoundingClientRect().top - 70;
  const y = Math.max(0, target + scrollPos());
  if (asscroll) asscroll.scrollTo(y); else window.scrollTo({ top: y, behavior: 'smooth' });
}));

const doMeasure = () => { measure(); };
ScrollTrigger.addEventListener('refresh', doMeasure);
addEventListener('load', () => { measure(); ScrollTrigger.refresh(); });
document.fonts && document.fonts.ready.then(() => { measure(); ScrollTrigger.refresh(); });
measure();
window.__ready = true;
