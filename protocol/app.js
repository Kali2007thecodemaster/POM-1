const $ = (s) => document.querySelector(s);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/*MESH*/

/* ================= hand-drawn borders ================= */
const NS = 'http://www.w3.org/2000/svg';
let seed = 1;
function sketch(el) {
  if (!window.rough) return;
  let bd = el.querySelector(':scope > svg.bd');
  el.classList.add('sk');
  if (!bd) { bd = document.createElementNS(NS, 'svg'); bd.setAttribute('class', 'bd'); bd.setAttribute('aria-hidden', 'true'); el.insertBefore(bd, el.firstChild); el._seed = seed++; }
  const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || el._sz === w + 'x' + h) return; el._sz = w + 'x' + h;
  bd.setAttribute('viewBox', `0 0 ${w} ${h}`); bd.innerHTML = '';
  bd.appendChild(rough.svg(bd).rectangle(2, 2, w - 4, h - 4, {stroke: '#121214', strokeWidth: 1.2, roughness: 1.1, bowing: 1.3, seed: el._seed, fill: el.classList.contains('view') ? undefined : 'rgba(251,251,252,.92)', fillStyle: 'solid'}));
}
const skRO = new ResizeObserver((es) => es.forEach((e) => sketch(e.target)));
function sketchAll() { document.querySelectorAll('[data-sk], .box').forEach((el) => { if (!el._ob) { el._ob = 1; skRO.observe(el); } el._sz = ''; sketch(el); }); }

/* ================= scene ================= */
const viewer = $('#viewer');
if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewer.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new THREE.RoomEnvironment(), .04).texture;
const camera = new THREE.PerspectiveCamera(30, 1, 5, 8000);
const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 180; controls.maxDistance = 1600; controls.maxPolarAngle = Math.PI * .49;
scene.add(new THREE.HemisphereLight(0xffffff, 0xd6d6dc, .55));
const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(260, 620, 380); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, {left: -380, right: 380, top: 380, bottom: -380, near: 50, far: 1800}); key.shadow.bias = -.0004; scene.add(key);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({opacity: .13}));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const bench = new THREE.Mesh(new THREE.PlaneGeometry(900, 560), new THREE.MeshStandardMaterial({color: 0xe9e6df, roughness: .9}));
bench.rotation.x = -Math.PI / 2; bench.position.set(20, -.2, -10); bench.receiveShadow = true; scene.add(bench);
const grid = new THREE.GridHelper(900, 45, 0xd8d4cb, 0xdcd8cf); grid.position.set(20, 0, -10); grid.scale.z = 560 / 900; scene.add(grid);

const std = (c, r, m, o) => new THREE.MeshStandardMaterial(Object.assign({color: c, roughness: r, metalness: m || 0}, o || {}));
const MAT = {petg: std(0x2b2d32, .5, .05), petgD: std(0x1d1e21, .55, .04), rig: std(0xd7d8dc, .6, .02), coupler: std(0xe7e8eb, .55, .02),
  foam: std(0x222326, .95), rubber: std(0x18191b, .9), band: std(0xb9bdc4, .35, .85), lid: std(0xc8a95e, .35, .8),
  glass: new THREE.MeshPhysicalMaterial({color: 0xffffff, roughness: .04, transmission: .96, thickness: 2.5, ior: 1.5, transparent: true}),
  paper: std(0xf6f3ea, .85), cotton: std(0xf8f8f6, 1)};
function geoFrom(d, dx) {
  const dec = (b64, T) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
  const q = dec(d.p, Int16Array), p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i += 3) { p[i] = q[i] / MS - (dx || 0); p[i + 1] = q[i + 1] / MS; p[i + 2] = q[i + 2] / MS; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setIndex(new THREE.BufferAttribute(dec(d.i, d.w === 32 ? Uint32Array : Uint16Array), 1)); g.computeVertexNormals(); return g;
}
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };

/* stand and device */
const stand = mesh(geoFrom(MESH.stand), MAT.rig); scene.add(stand);
const dev = new THREE.Group(); scene.add(dev);
[['base', MAT.petgD], ['chamber', MAT.petg], ['housing', MAT.petg], ['lid', MAT.petgD]].forEach(([k, m]) => dev.add(mesh(geoFrom(MESH[k]), m)));
[[-46, -46], [46, -46], [-46, 46], [46, 46]].forEach(([x, z]) => { const f = mesh(new THREE.CylinderGeometry(6.35, 6.35, 5.1, 28), MAT.rubber); f.position.set(x, -2.55, z); dev.add(f); });
/* laptop running the POM-1 app, linked by a USB-C cable */
const oc = document.createElement('canvas'); oc.width = 640; oc.height = 400; const ox = oc.getContext('2d');
const oTex = new THREE.CanvasTexture(oc); oTex.encoding = THREE.sRGBEncoding;
const laptop = new THREE.Group(); laptop.position.set(300, 0, -120); laptop.rotation.y = .1; scene.add(laptop);
const lb = mesh(new THREE.BoxGeometry(300, 10, 210), std(0xc9cbd0, .45, .6)); lb.position.y = 5; laptop.add(lb);
const kb = mesh(new THREE.BoxGeometry(270, 1, 110), std(0x2a2b2f, .7)); kb.position.set(0, 10.4, -20); laptop.add(kb);
const hinge = new THREE.Group(); hinge.position.set(0, 10, -105); hinge.rotation.x = -.26; laptop.add(hinge);
const lid = mesh(new THREE.BoxGeometry(300, 200, 6), std(0xc9cbd0, .45, .6)); lid.position.set(0, 100, -3); hinge.add(lid);
const scr = new THREE.Mesh(new THREE.PlaneGeometry(282, 176), new THREE.MeshBasicMaterial({map: oTex, toneMapped: false})); scr.position.set(0, 102, .2); hinge.add(scr);
const cableMat = std(0x1b1c1f, .6);
let cable = null, cableY = null;
function updateCable() {
  const d = dev.position.y; if (cableY !== null && Math.abs(d - cableY) < .05) return; cableY = d;
  laptop.updateMatrixWorld(true); const port = laptop.localToWorld(V(-150, 6, 40));
  const c = new THREE.CatmullRomCurve3([V(60, d + 52.3, 6.2), V(80, d + 52.3, 6.2), V(110, Math.max(8, d - 30), 20), V(port.x - 30, 3, port.z + 10), V(port.x - 4, 6, port.z)]);
  if (cable) { scene.remove(cable); cable.geometry.dispose(); }
  cable = mesh(new THREE.TubeGeometry(c, 60, 2, 8), cableMat); scene.add(cable);
}
function drawOLED(a, b, bar) {
  const x = ox; x.fillStyle = '#f2f2f4'; x.fillRect(0, 0, 640, 400);
  x.fillStyle = '#121214'; x.font = '600 26px Outfit, Inter, sans-serif'; x.fillText('pom-1. app', 28, 46);
  x.fillStyle = '#22c55e'; x.beginPath(); x.arc(470, 38, 7, 0, 7); x.fill(); x.fillStyle = '#45454d'; x.font = '500 18px Inter, sans-serif'; x.fillText('connected', 486, 44);
  x.fillStyle = '#ffffff'; x.fillRect(28, 76, 584, 290); x.strokeStyle = '#121214'; x.lineWidth = 2; x.strokeRect(28, 76, 584, 290);
  x.fillStyle = '#121214'; x.textAlign = 'center'; x.font = '600 64px Outfit, Inter, sans-serif'; x.fillText(a, 320, 200);
  x.fillStyle = '#0aa9b3'; x.font = '600 30px Caveat, "Segoe Print", cursive'; x.fillText(b || '', 320, 250); x.textAlign = 'left';
  if (bar != null) { x.fillStyle = '#e3e3e8'; x.fillRect(150, 290, 340, 12); x.fillStyle = '#121214'; x.fillRect(150, 290, 340 * bar, 12); }
  oTex.needsUpdate = true;
}
drawOLED('Ready', 'place a jar');

/* jars */
const SAMPLES = [
  {id: 'blank', name: 'Blank', note: 'cotton pad only', mass: '—', c: '#9aa0a6'},
  {id: 'coffee', name: 'Coffee', note: '5.0 g ground', mass: '5.0 g', c: '#6b4226'},
  {id: 'orange', name: 'Orange', note: '3.0 g fresh zest', mass: '3.0 g', c: '#ff8a3d'},
  {id: 'vanilla', name: 'Vanilla', note: '1.0 g bean pieces', mass: '1.0 g', c: '#3b2a1e'},
  {id: 'mint', name: 'Mint', note: '3.0 g torn leaves', mass: '3.0 g', c: '#3aa860'}];
const J = RIG.JAR, LIDY = RIG.Y_DISC0;
const jarGeo = new THREE.LatheGeometry([[0, 0], [33, 0], [36, 2.5], [36, 82], [34, 88], [33.2, 91], [33.2, J.h], [31.4, J.h], [31.4, 91.6], [32.2, 88.6], [34.1, 82.6], [34.1, 3.6], [31, 2.2], [0, 2.2]].map(([r, y]) => new THREE.Vector2(r, y)), 64);
function label(text, sub) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = '#f6f3ea'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#121214'; x.textAlign = 'center';
  x.font = '600 62px Caveat, "Segoe Print", cursive'; x.fillText(text, 256, 72); x.font = '500 40px Caveat, "Segoe Print", cursive'; x.fillStyle = '#45454d'; x.fillText(sub, 256, 128);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
function contents(g, s) {
  const rnd = (() => { let k = 7 + s.id.length * 13; return () => ((k = (k * 16807) % 2147483647) / 2147483647); })();
  if (s.id === 'blank') { const p = mesh(new THREE.CylinderGeometry(24, 24, 5, 32), MAT.cotton); p.position.y = 5; g.add(p); }
  if (s.id === 'coffee') {
    const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.5, 0), std(0x5a3620, .8), 360), m4 = new THREE.Matrix4();
    for (let i = 0; i < 360; i++) { const r = Math.sqrt(rnd()) * 31, a = rnd() * 6.283, y = 3 + rnd() * (12 - r * .25); m4.makeTranslation(Math.cos(a) * r, Math.max(3, y), Math.sin(a) * r); im.setMatrixAt(i, m4); }
    im.castShadow = true; g.add(im);
  }
  if (s.id === 'orange') for (let i = 0; i < 18; i++) { const b = mesh(new THREE.BoxGeometry(10, 1.2, 4), std(0xff8a3d, .6)); b.position.set((rnd() - .5) * 46, 3.5 + rnd() * 6, (rnd() - .5) * 46); b.rotation.set(rnd() * .6, rnd() * 6, rnd() * .6); g.add(b); }
  if (s.id === 'vanilla') for (let i = 0; i < 5; i++) { const b = mesh(new THREE.CylinderGeometry(1.6, 1.6, 34, 12), std(0x2d2017, .7)); b.rotation.z = Math.PI / 2; b.rotation.y = rnd() * 3; b.position.set((rnd() - .5) * 16, 4.5 + i * 2.2, (rnd() - .5) * 16); g.add(b); }
  if (s.id === 'mint') for (let i = 0; i < 16; i++) { const b = mesh(new THREE.SphereGeometry(7, 14, 8), std(0x3aa860, .7)); b.scale.set(1, .12, .55); b.position.set((rnd() - .5) * 44, 4 + rnd() * 8, (rnd() - .5) * 44); b.rotation.set(rnd() * .5, rnd() * 6, rnd() * .5); g.add(b); }
}
const SHELF = [-180, -90, 0, 90, 180].map((z) => new THREE.Vector3(-245, 0, z));
const jars = SAMPLES.map((s, i) => {
  const g = new THREE.Group(); g.position.copy(SHELF[i]); g.rotation.y = Math.PI / 4; scene.add(g);
  const gl = new THREE.Mesh(jarGeo, MAT.glass); gl.renderOrder = 2; g.add(gl);
  contents(g, s);
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(36.3, 36.3, 30, 48, 1, true, -.62, 1.24), new THREE.MeshStandardMaterial({map: label(s.name, s.note), roughness: .9, side: THREE.DoubleSide}));
  lb.position.y = 46; g.add(lb);
  const band = new THREE.Group();
  const bc = mesh(new THREE.CylinderGeometry(35.4, 35.4, 11, 56, 1, true), MAT.band); bc.position.y = 96.2; band.add(bc);
  const br = mesh(new THREE.RingGeometry(29, 35.4, 56), MAT.band); br.rotation.x = -Math.PI / 2; br.position.y = LIDY + 3; band.add(br);
  g.add(band);
  const lid = mesh(new THREE.CylinderGeometry(34.7, 34.7, 2, 48), MAT.lid); lid.position.y = LIDY + 1; g.add(lid);
  return {s, g, band, lid, home: SHELF[i].clone()};
});
const coupler = new THREE.Group();
coupler.add(mesh(geoFrom(MESH.coupler, RIG.GX), MAT.coupler));
const collarTop = RIG.Y_DEVICE - 1.5 - LIDY;
const foam = mesh(new THREE.LatheGeometry([[15.5, 0], [18.5, 0], [18.5, 3], [15.5, 3], [15.5, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 40), MAT.foam);
foam.position.y = collarTop; coupler.add(foam);
coupler.visible = false; scene.add(coupler);

/* ================= airflow particles ================= */
const N = 420, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
const pts = new THREE.Points(pg, new THREE.PointsMaterial({size: 3.6, vertexColors: true, transparent: true, opacity: .95, depthTest: false, depthWrite: false}));
pts.renderOrder = 9; pts.frustumCulled = false; scene.add(pts);
let r0 = 11; const rnd = () => ((r0 = (r0 * 16807) % 2147483647) / 2147483647);
const P = Array.from({length: N}, () => ({t: rnd(), j: [rnd() - .5, rnd() - .5, rnd() - .5], v: .16 + rnd() * .1, mk: rnd() < .14}));
const AIR = new THREE.Color('#0aa9b3'), SAMP = new THREE.Color('#ff8a3d');
let flow = 'none', flowGain = 0;
function along(path, t, out) {
  const n = path.length - 1, f = Math.min(n - 1e-6, t * n), i = Math.floor(f), k = f - i;
  return out.copy(path[i]).lerp(path[i + 1], k);
}
const V = (x, y, z) => new THREE.Vector3(x, y, z), tmp = V(0, 0, 0);
function devicePath(startPts) {
  const d = dev.position.y, gx = RIG.GX;
  return startPts.concat([V(gx, d - 2, 0), V(gx, d + 18, 0), V(10, d + 26, 0), V(-40, d + 26, 0), V(-51, d + 27, 0), V(-57, d + 30, 0), V(-70, d + 30, 0), V(-130, d + 34, 0)]);
}
function updateFlow(dt) {
  flowGain += ((flow === 'none' ? 0 : 1) - flowGain) * Math.min(1, dt * 4);
  pts.visible = flowGain > .02; if (!pts.visible) return;
  const gx = RIG.GX, d = dev.position.y;
  const pathA = flow === 'pulse' ? devicePath([V(gx, 30, 0), V(gx, 80, 0), V(gx, LIDY + 4, 0)]) : devicePath([V(150, 60, 0), V(100, 80, 0), V(gx, d - 14, 0)]);
  const pathM = [V(gx + 70, LIDY + 8, 30), V(gx + 22, LIDY + 6, 18), V(gx + 16, LIDY - 6, 16), V(gx + 8, 60, 6)];
  for (let i = 0; i < N; i++) {
    const p = P[i]; p.t = (p.t + dt * p.v * (RM ? 0 : 1)) % 1;
    const useM = flow === 'pulse' && p.mk;
    along(useM ? pathM : pathA, p.t, tmp);
    const spread = useM ? 4 : (tmp.y > d + 14 && tmp.y < d + 40 && tmp.x < 30 ? 22 : 9);
    tmp.x += p.j[0] * 6; tmp.y += p.j[1] * 5; tmp.z += p.j[2] * spread * 2;
    pos[i * 3] = tmp.x; pos[i * 3 + 1] = tmp.y; pos[i * 3 + 2] = tmp.z;
    const c = flow === 'pulse' && !useM ? SAMP : AIR; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  pts.material.opacity = .95 * flowGain;
  pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
}

/* ================= tweens ================= */
let token = 0;
const tweens = new Set();
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function tween(ms, fn, tk) {
  return new Promise((res, rej) => {
    if (tk !== token) return rej('x');
    if (RM) ms = 1;
    const tw = {t0: performance.now(), ms, fn, res, rej, tk}; tweens.add(tw);
  });
}
function stepTweens(now) {
  tweens.forEach((tw) => {
    if (tw.tk !== token) { tweens.delete(tw); tw.rej('x'); return; }
    const k = Math.min(1, (now - tw.t0) / tw.ms); tw.fn(ease(k), k);
    if (k >= 1) { tweens.delete(tw); tw.res(); }
  });
}
const wait = (ms, tk) => tween(ms, () => {}, tk);
const moveTo = (obj, to, ms, tk, arc) => { const from = obj.position.clone(); return tween(ms, (e) => { obj.position.lerpVectors(from, to, e); if (arc) obj.position.y += Math.sin(e * Math.PI) * arc; }, tk); };
const camTo = (p, t, ms, tk) => { const fp = camera.position.clone(), ft = controls.target.clone(); return tween(ms, (e) => { camera.position.lerpVectors(fp, p, e); controls.target.lerpVectors(ft, t, e); }, tk); };
function countdown(label, secs, ms, tk, oledA) {
  return tween(ms, (e, k) => { const left = Math.ceil(secs * (1 - k)); const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, '0');
    $('#hudC').textContent = `${label} ${mm}:${ss}  ·  shown ${Math.round(secs * 1000 / ms)}× faster`; if (oledA) drawOLED(oledA, `${mm}:${ss}`, k); }, tk);
}

/* ================= poses (where everything is at the end of each step) ================= */
const DEV_ON = RIG.Y_DEVICE, DEV_UP = RIG.Y_DEVICE + 70, ACT = 1;
const RIGPOS = V(RIG.GX, 0, 0);
const CAM = {
  over: [V(520, 460, 700), V(-10, 60, -20)], prep: [V(60, 300, 420), V(-245, 40, 0)],
  rig: [V(360, 250, 380), V(10, 100, 0)], laptop: [V(380, 300, 420), V(180, 90, -60)], jar: [V(-30, 230, 160), V(-245, 80, -90)], pulse: [V(300, 170, 300), V(0, 120, 0)],
};
function setLid(j, mode) {
  if (mode === 'coupler') { j.lid.visible = false; coupler.visible = true; j.g.add(coupler); coupler.position.set(0, LIDY, 0); }
  else { j.lid.visible = true; j.lid.position.set(0, LIDY + 1, 0); if (coupler.parent === j.g) { coupler.visible = false; scene.add(coupler); } }
  j.band.position.set(0, mode === 'coupler' ? 0 : 0, 0);
}
function applyPose(p) {
  dev.position.set(0, p.dev === 'up' ? DEV_UP : DEV_ON, 0);
  jars.forEach((j, i) => { j.g.position.copy(i === ACT && p.at === 'rig' ? RIGPOS : j.home); j.band.position.set(0, 0, 0); j.g.attach(j.lid); setLid(j, i === ACT ? p.lid : 'plain'); });
  flow = p.flow || 'none'; drawOLED(...(p.oled || ['READY', 'place a jar']));
  camera.position.copy(CAM[p.cam][0]); controls.target.copy(CAM[p.cam][1]);
}

/* ================= the protocol, step by step ================= */
const STEPS = [
  {t: 'Set up the bench', time: 'once per session', cam: 'over', pose: {at: 'shelf', lid: 'plain', cam: 'over'},
    p: 'POM-1 sits on its printed stand. Five identical jars wait beside it: one blank and four scents. Work in the same room each session, doors closed, nobody cooking or wearing perfume.',
    li: ['Room 20–25 °C. Log temperature and humidity from a separate thermometer, not the BME688.', 'Wear nitrile gloves: skin and hand cream have a smell.'],
    why: 'Same room, same jars, same timing: the device can only learn what stays constant.',
    run: async (tk) => { await camTo(...CAM.over, 1400, tk); }},
  {t: 'Weigh, seal, wait 15 minutes', time: '15 min', cam: 'prep', pose: {at: 'shelf', lid: 'plain', cam: 'prep'},
    p: 'Weigh each sample into its own jar, close it with a plain lid and band, and let the air inside settle at room temperature.',
    li: ['Coffee 5.0 g, orange zest 3.0 g, vanilla bean 1.0 g, mint 3.0 g, blank: a cotton pad.', 'One jar per scent, always the same jar. Gaskets keep smells.', 'Use vanilla bean, not extract: extract is mostly alcohol and the MQ-3 would learn “alcohol”.'],
    why: 'A sealed jar reaches a steady headspace, so every sniff starts from the same concentration.',
    run: async (tk) => { await camTo(...CAM.prep, 1300, tk); for (const j of jars) { await moveTo(j.g, j.home.clone().add(V(0, 0, 0)), 260, tk, 14); } await countdown('Equilibrate', 900, 3000, tk); }},
  {t: 'Warm up, then a clean-air baseline', time: '30 min warm-up · 60 s baseline', cam: 'rig', pose: {at: 'shelf', lid: 'plain', flow: 'flush', oled: ['Baseline', 'clean air'], cam: 'rig'},
    p: 'Plug POM-1 into the laptop and open the POM-1 app. With no jar under it, let the heaters settle, then press Baseline: the fan pulls room air through and the app stores the clean-air readings.',
    li: ['Very first use: run the heaters 24–48 h before collecting any data (burn-in).', 'Every session: 30 min warm-up, then 60 s of clean air.'],
    why: 'Every sniff is measured against this baseline, so a drifting sensor does not look like a new smell.',
    run: async (tk) => { await camTo(...CAM.rig, 1300, tk); flow = 'flush'; await countdown('Baseline', 60, 3000, tk, 'Baseline'); drawOLED('Baseline', 'clean air saved', 1); }},
  {t: 'Swap the lid for the coupler', time: '≤ 5 s, same every time', cam: 'jar', pose: {at: 'shelf', lid: 'coupler', oled: ['Baseline', 'clean air saved', 1], cam: 'jar'},
    p: 'Unscrew the band, lift off the plain lid, drop the printed coupler on and screw the band back. Do it quickly and the same way every time.',
    li: ['The collar lines up with POM-1’s intake grille.', 'Four Ø 6 mm vents let clean room air in while the fan pulls the jar’s air out.'],
    why: 'Some headspace escapes during the swap. Keeping it short and identical makes that loss the same for every sniff.',
    run: async (tk) => { flow = 'none'; const j = jars[ACT]; await camTo(...CAM.jar, 1200, tk);
      await moveTo(j.band, V(0, 46, 0), 500, tk); scene.attach(j.lid); const aside = j.g.position.clone().add(V(62, 1, 30));
      await moveTo(j.lid, j.g.position.clone().add(V(0, 160, 0)), 350, tk); await moveTo(j.lid, aside, 500, tk, 30);
      j.g.add(coupler); coupler.visible = true; coupler.position.set(0, LIDY + 90, 0); await moveTo(coupler, V(0, LIDY, 0), 600, tk);
      await moveTo(j.band, V(0, 0, 0), 500, tk); }},
  {t: 'Slide the jar under POM-1', time: '≈ 5 s', cam: 'rig', pose: {at: 'rig', lid: 'coupler', oled: ['Ready', 'jar placed'], cam: 'rig'},
    p: 'Lift POM-1 a little, slide the jar in from the open side of the stand so the collar passes through the slot, then set POM-1 back on its feet.',
    li: ['The foam ring on the collar seals against the base around the intake.', 'Don’t press down: the foam is sized to seal under the device’s own weight.'],
    why: 'Now the only way for air to reach the sensors is from inside the jar.',
    run: async (tk) => { const j = jars[ACT]; await camTo(...CAM.rig, 1000, tk); await moveTo(dev, V(0, DEV_UP, 0), 700, tk);
      await moveTo(j.g, j.home.clone().add(V(0, 40, 0)), 400, tk); await moveTo(j.g, V(j.home.x, 40, 190), 700, tk); await moveTo(j.g, V(210, 40, 190), 1000, tk); await moveTo(j.g, V(210, 0, 0), 800, tk); await moveTo(j.g, RIGPOS, 1000, tk);
      await moveTo(dev, V(0, DEV_ON, 0), 800, tk); drawOLED('Ready', 'jar placed'); }},
  {t: 'Pulse the fan for 1 second', time: '1 s (tune 0.8–1.4 s)', cam: 'pulse', pose: {at: 'rig', lid: 'coupler', flow: 'pulse', oled: ['Sniff', 'fan pulse'], cam: 'pulse'},
    p: 'A short fan pulse pulls about 0.4 L from the jar: three times the chamber’s volume. The jar’s air (orange) fills the chamber while clean room air (blue) enters through the coupler vents.',
    li: ['The chamber ends up at roughly half the jar’s concentration. That is fine as long as the pulse is identical every time.', 'Pulse length depends on how hard the fan can pull through the vents: measure it once in the pilot.'],
    why: 'One fixed pulse gives every sniff the same dose.',
    run: async (tk) => { await camTo(...CAM.pulse, 1100, tk); drawOLED('Sniff', 'fan pulse'); flow = 'pulse'; $('#hudC').textContent = 'Fan on · 1 s (shown slower)'; await wait(4200, tk); }},
  {t: 'Hold and read for 60 seconds', time: '60 s, fan off', cam: 'pulse', pose: {at: 'rig', lid: 'coupler', oled: ['Reading', '1:00', 1], cam: 'pulse'},
    p: 'Fan off. The air sits still in the chamber while the BME688 steps through its 10 heater temperatures and the MQ sensors settle.',
    li: ['Record at least 3 full heater cycles.', 'Use the last cycles, not the first seconds: the readings rise, then level off.'],
    why: 'Still air gives a steady reading; moving air would add noise.',
    run: async (tk) => { flow = 'none'; await countdown('Hold', 60, 6000, tk, 'Reading'); }},
  {t: 'Read the result on the laptop', time: '≈ 10 s', cam: 'laptop', pose: {at: 'rig', lid: 'coupler', oled: ['Coffee', 'roasted, nutty, bitter', .88], cam: 'laptop'},
    p: 'The app shows the best match, its smell words and how sure it is. Pick what was really in the jar and press Save sniff, then note room temperature and humidity on the log sheet.',
    li: ['Example result only: nothing has been measured yet.', 'Save every sniff, including wrong and “not sure” ones: the app exports them all as CSV.'],
    why: 'The log is the experiment. Without the true label next to each guess there is nothing to score.',
    run: async (tk) => { await camTo(...CAM.laptop, 1200, tk); drawOLED('Coffee', 'roasted, nutty, bitter', .88); $('#hudC').textContent = 'Example result, not real data'; await wait(1500, tk); }},
  {t: 'Remove the jar and flush', time: '≥ 120 s', cam: 'rig', pose: {at: 'shelf', lid: 'plain', flow: 'flush', oled: ['Flush', '0:00', 1], cam: 'rig'},
    p: 'Lift POM-1, slide the jar out, put the plain lid back. Set POM-1 down and run the fan until the readings return to the baseline.',
    li: ['Flush at least 120 s, and longer if the readings are more than 5 % from baseline.', 'Reseal the jar and let it rest 10 min before the next sniff from it, or prepare a fresh one.'],
    why: 'Leftover smell in the chamber would leak into the next sniff.',
    run: async (tk) => { const j = jars[ACT]; await camTo(...CAM.rig, 900, tk); await moveTo(dev, V(0, DEV_UP, 0), 700, tk);
      await moveTo(j.g, V(210, 0, 0), 900, tk); await moveTo(j.g, V(210, 40, 190), 700, tk); await moveTo(j.g, V(j.home.x, 40, 190), 1000, tk); await moveTo(j.g, j.home, 600, tk); await moveTo(dev, V(0, DEV_ON, 0), 700, tk);
      setLid(j, 'plain'); j.g.attach(j.lid); j.lid.position.set(0, LIDY + 1, 0); flow = 'flush'; await countdown('Flush', 120, 4000, tk, 'Flush'); }},
  {t: 'Repeat in a shuffled order', time: '30 sniffs per scent · ≥ 3 sessions', cam: 'prep', pose: {at: 'shelf', lid: 'plain', oled: ['Ready', 'next jar'], cam: 'prep'},
    p: 'Test the five jars in blocks. Inside each block the order is shuffled, so time of day and sensor drift can’t line up with one scent.',
    li: ['30 sniffs per scent and 30 blanks: 150 sniffs, about 4 min each.', 'Spread them over at least 3 sessions on different days.', 'Hold one scent back (for example cinnamon) to test “not sure”.'],
    why: 'Shuffling and several days are what make the final accuracy honest.',
    run: async (tk) => { flow = 'none'; await camTo(...CAM.prep, 1100, tk);
      const order = [3, 0, 4, 1, 2]; $('#hudC').textContent = 'Block 4: ' + order.map((i) => SAMPLES[i].name.toLowerCase()).join(' · ');
      for (const i of order) await moveTo(jars[i].g, jars[i].home.clone(), 420, tk, 26); }},
];

/* ================= step UI ================= */
let cur = 0, playing = false;
$('#dots').innerHTML = STEPS.map((s, i) => `<button type="button" aria-label="Step ${i + 1}: ${esc(s.t)}"><i></i></button>`).join('');
function renderCard(i) {
  const s = STEPS[i];
  $('#card').innerHTML = `<span class="n">step ${i + 1} of ${STEPS.length} · ${esc(s.time)}</span><h2>${esc(s.t)}</h2><p>${esc(s.p)}</p><ul>${s.li.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><span class="why">${esc(s.why)}</span>`;
  [...$('#dots').children].forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
  $('#hudT').textContent = s.t; $('#hudC').textContent = s.time;
  const c = $('#card'); c._sz = ''; sketch(c);
}
async function go(i, animate) {
  i = Math.max(0, Math.min(STEPS.length - 1, i)); const tk = ++token; cur = i; renderCard(i);
  applyPose(i > 0 ? STEPS[i - 1].pose : STEPS[0].pose);
  if (i === 0) applyPose(STEPS[0].pose);
  try { await STEPS[i].run(tk); } catch (e) { return; }
  if (tk !== token) return;
  if (playing) { if (i < STEPS.length - 1) { await wait(1800, tk).catch(() => {}); if (tk === token && playing) go(i + 1); } else setPlay(false); }
}
function setPlay(on) { playing = on; $('#play').setAttribute('aria-pressed', String(on)); $('#play').textContent = on ? 'Pause' : 'Play all'; }
$('#next').addEventListener('click', () => { setPlay(false); go(cur + 1); });
$('#prev').addEventListener('click', () => { setPlay(false); go(cur - 1); });
$('#play').addEventListener('click', () => { if (playing) { setPlay(false); token++; } else { setPlay(true); go(cur >= STEPS.length - 1 ? 0 : cur); } });
$('#dots').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { setPlay(false); go([...b.parentNode.children].indexOf(b)); } });
document.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { setPlay(false); go(cur + 1); } if (e.key === 'ArrowLeft') { setPlay(false); go(cur - 1); } });

function resize() { const w = viewer.clientWidth, h = viewer.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(viewer); resize();
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  stepTweens(now); updateFlow(dt); updateCable(); controls.update(); renderer.render(scene, camera); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ================= written protocol ================= */
const T = (rows, head) => `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
$('#protocol').innerHTML = `
<span class="kicker">lab protocol · version 0.1 · not yet run</span>
<h2 style="margin-top:6px">Teaching and testing POM-1 with sample jars</h2>
<p><b>Goal:</b> collect labelled sniffs of four scents and a blank, train the nearest-match model on some sessions, and measure how often it names the scents in a session it has never seen.</p>
<div class="box"><p class="note">Every number here is a starting value. Run a short pilot (5 sniffs per scent) first and adjust the pulse, hold and flush times before collecting real data.</p></div>

<h2>What you need</h2>
${T([
  ['POM-1, assembled', '1', 'see the cad folder for the build'],
  ['Laptop with Chrome or Edge + USB-C cable', '1', 'runs the POM-1 app: live signals, results, saving and training'],
  ['Printed test stand', '1', 'cad/out/stl/pom1_rig_stand.stl · plate down, no supports · about 156 g'],
  ['Printed jar coupler + foam ring (Ø 37/31, 3 mm)', '1', 'cad/out/stl/pom1_rig_coupler.stl · 12 g'],
  ['250 mL regular-mouth jars with bands and flat lids', '6', 'one per scent + blank, one spare. Measure yours: the rig assumes 98 mm to the rim'],
  ['Scale, 0.1 g', '1', ''], ['Thermometer + hygrometer', '1', 'the BME688 reads high inside the case'],
  ['Nitrile gloves, unscented detergent, labels, timer', '', ''],
  ['Samples', '', 'ground coffee (one bag), 1 orange, vanilla bean, fresh mint, cotton pads; cinnamon stick as the unknown'],
], ['Item', 'Qty', 'Notes'])}

<h2>Samples</h2>
${T([
  ['Blank', 'cotton pad', '—', 'measures the jar, the pad and the room'],
  ['Coffee', 'ground beans', '5.0 g', 'from one sealed bag; grind the same day'],
  ['Orange', 'fresh zest', '3.0 g', 'zest just before sealing'],
  ['Vanilla', 'bean pieces', '1.0 g', 'not extract: extract is mostly alcohol'],
  ['Mint', 'torn fresh leaves', '3.0 g', 'prepare fresh each session, leaves wilt'],
  ['Unknown (held out)', 'cinnamon stick', '2.0 g', 'never used for teaching; tests “not sure”'],
], ['Jar', 'Sample', 'Mass', 'Why / care'])}

<h2>Before each session</h2>
<ol>
<li>Same room, doors and windows closed, 20–25 °C. No cooking, perfume or cleaning products.</li>
<li>Wash jars, lids and the coupler with unscented detergent and let them air-dry. Keep one jar per scent.</li>
<li>Weigh samples into their jars, seal with a plain lid and band, wait <b>15 min</b>.</li>
<li>Plug POM-1 into the laptop and open the POM-1 app (Chrome or Edge). Warm up <b>30 min</b> with no jar (first ever use: 24–48 h burn-in).</li>
<li>Press <b>Baseline</b> in the app: 60 s of clean air. Log room temperature and humidity.</li>
</ol>

<h2>One sniff</h2>
${T([
  ['1', 'Swap the plain lid for the coupler', '≤ 5 s', 'same movement every time'],
  ['2', 'Lift POM-1, slide the jar in, set POM-1 down', '≈ 5 s', 'collar through the slot, foam seals the intake'],
  ['3', 'Press Sniff in the app: fan pulse', '1 s', 'pulls ≈ 0.4 L, three chamber volumes'],
  ['4', 'Fan off, hold and record', '60 s', '≥ 3 heater cycles; use the last ones'],
  ['5', 'Choose the true label in the app and press Save sniff', '≈ 10 s', 'the app keeps its guess next to the truth'],
  ['6', 'Remove the jar, lid back on, press Flush', '≥ 120 s', 'until the traces are back within 5 % of baseline'],
  ['7', 'Rest that jar 10 min before sniffing it again', '', 'or prepare a fresh one'],
], ['#', 'Action', 'Time', 'Check'])}

<h2>Study design</h2>
<ul>
<li><b>Blocks:</b> each block tests all five jars once, in a freshly shuffled order (write the order down before starting).</li>
<li><b>Size:</b> 30 sniffs per scent and 30 blanks = 150 sniffs, about 4 min each: roughly 10 hours, split into at least <b>3 sessions on different days</b>.</li>
<li><b>Unknown:</b> 10 cinnamon sniffs, spread over the sessions, never used for teaching.</li>
<li><b>Drift check:</b> if the blank’s baseline moves more than 5 % within a session, re-record the clean-air baseline.</li>
</ul>

<h2>Analysis</h2>
<ul>
<li><b>Split by session, not by sniff:</b> teach on two sessions, test on the third, and rotate (leave-one-session-out). Random splits within a session overstate accuracy.</li>
<li>Report overall accuracy with a 95 % confidence interval, per-scent recall and a confusion matrix. Chance is 20 % with five classes.</li>
<li>Report how many cinnamon sniffs come out as “not sure”, and how many get a confident wrong name.</li>
<li>Plot the blank over time to show drift.</li>
</ul>

<h2>Log sheet</h2>
<p>The app saves each sniff with its label and session and exports them as CSV. This sheet records what the app cannot know: room conditions, sample batch, anything unusual.</p>
<p><button class="btn" id="csv" type="button">Download the log template (.csv)</button></p>

<h2>Safety and limits</h2>
<ul>
<li>The MQ sensor heaters get hot. Don’t touch them while powered.</li>
<li>Test food-grade samples only. Never solvents, fuels, gas or smoke: POM-1 is not a safety device.</li>
<li>Don’t eat samples that have been tested; throw them away after the session.</li>
<li>Results from this protocol describe this device, these jars and this room. They are not a general claim about smell recognition.</li>
</ul>
<p class="note" style="margin-top:28px">Print files for the stand and coupler, and the physics notes behind the pulse time: github.com/Kali2007thecodemaster/POM-1, cad folder.</p>`;
$('#csv').addEventListener('click', () => {
  const head = 'session_id,date,time,operator,room_temp_C,room_RH_pct,block,order_in_block,jar_id,sample,mass_g,equilibration_min,lid_swap_s,pulse_s,hold_s,flush_s,baseline_within_5pct,device_file,device_label,device_confidence,notes';
  const ex = 'S1,2026-12-01,14:05,JM,22.4,38,1,1,J2,coffee,5.0,15,4,1.0,60,120,yes,s1_0001.csv,,,';
  const url = URL.createObjectURL(new Blob([head + '\n' + ex + '\n'], {type: 'text/csv'}));
  const a = Object.assign(document.createElement('a'), {href: url, download: 'pom1_sniff_log.csv'}); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
});
sketchAll();
if (document.fonts) document.fonts.ready.then(() => { sketchAll(); jars.forEach((j) => {}); });
go(0);
