function build3D() {
  let explore = false, active = true, drift = 0, lastSx = -9, lastDn = -9;
  const S = {e: .6, yaw: 0, shift: 0, down: 0, tags: 1}, Cs = {e: .6, yaw: 0, shift: 0, down: 0};
  const ACC = 0xffffff;
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewer.prepend(renderer.domElement);
  const labelR = new THREE.CSS2DRenderer({element: $('#labels')});
  const ANISO = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(32, 1, 5, 6000);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 90; controls.maxDistance = 1800;
  controls.autoRotateSpeed = 0.7; controls.maxPolarAngle = Math.PI * 0.62;

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d0c2, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.7);
  key.position.set(180, 460, 260); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {left:-170, right:170, top:170, bottom:-170, near:50, far:1400});
  key.shadow.bias = -0.0003; key.shadow.normalBias = 0.4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd6deff, 0.55); rim.position.set(-300, 220, -260); scene.add(rim);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.ShadowMaterial({opacity:0.12}));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -5.1; ground.receiveShadow = true; scene.add(ground);

  /* ---- procedural textures, drawn in millimetres ---- */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function ctex(wmm, hmm, draw, ppm) {
    ppm = ppm || 16;
    const c = document.createElement('canvas');
    c.width = Math.min(2048, Math.round(wmm * ppm)); c.height = Math.min(2048, Math.round(hmm * ppm));
    const x = c.getContext('2d'); x.scale(c.width / wmm, c.height / hmm); draw(x, wmm, hmm);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = ANISO; return t;
  }
  const font = (x, px, w, fam) => { x.font = `${w || 600} ${px}px ${fam || 'Inter, Arial, sans-serif'}`; };
  function traces(x, w, h, col, n, avoid) {
    x.strokeStyle = col; x.lineWidth = .2; x.lineCap = 'round'; x.lineJoin = 'round';
    for (let i = 0; i < n; i++) {
      let px = 1 + rnd() * (w - 2), py = 1 + rnd() * (h - 2); x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 3 + rnd() * 3; k++) {
        const a = Math.floor(rnd() * 8) * Math.PI / 4, L = 1.5 + rnd() * 7;
        px = Math.max(.6, Math.min(w - .6, px + Math.cos(a) * L)); py = Math.max(.6, Math.min(h - .6, py + Math.sin(a) * L)); x.lineTo(px, py);
      }
      x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(px, py, .32, 0, 7); x.fill(); x.fillStyle = '#0b0b0c'; x.beginPath(); x.arc(px, py, .14, 0, 7); x.fill();
    }
  }
  function pad(x, cx, cy, r, sq) { x.fillStyle = '#d6b36a'; if (sq) x.fillRect(cx - r, cy - r, 2 * r, 2 * r); else { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); } x.fillStyle = '#121212'; x.beginPath(); x.arc(cx, cy, r * .5, 0, 7); x.fill(); }
  function silk(x, s, cx, cy, px, align, col) { font(x, px, 600); x.fillStyle = col || '#f1f1ee'; x.textAlign = align || 'center'; x.textBaseline = 'middle'; x.fillText(s, cx, cy); }
  function hole(x, cx, cy) { x.fillStyle = '#d6b36a'; x.beginPath(); x.arc(cx, cy, 1.5, 0, 7); x.fill(); x.fillStyle = '#0d0d0e'; x.beginPath(); x.arc(cx, cy, 1.05, 0, 7); x.fill(); }

  const T = {};
  T.esp = ctex(62.74, 25.4, (x, w, h) => {
    x.fillStyle = '#121417'; x.fillRect(0, 0, w, h); traces(x, w, h, '#1d2126', 38);
    const J1 = ['3V3','3V3','RST','4','5','6','7','15','16','17','18','8','3','46','9','10','11','12','13','14','5V','G'];
    const J3 = ['G','TX','RX','1','2','42','41','40','39','38','37','36','35','0','45','48','47','21','20','19','G','G'];
    for (let k = 0; k < 22; k++) { const px = 4.7 + k * 2.54; pad(x, px, 24.1, .8, k === 0); pad(x, px, 1.3, .8, k === 0);
      silk(x, J1[k], px, 21.9, .78); silk(x, J3[k], px, 3.5, .78); }
    silk(x, 'ESP32-S3-DevKitC-1', 42, 9.2, 1.5); silk(x, 'v1.1', 42, 11.4, 1.0);
    silk(x, 'BOOT', 26.2, 7.0, .8); silk(x, 'RST', 26.2, 18.4, .8); silk(x, 'RGB', 18.4, 12.7, .8);
    silk(x, 'UART', 57.5, 16.4, .8); silk(x, 'USB', 57.5, 9, .8); silk(x, 'J1', 2, 24.1, .9); silk(x, 'J3', 2, 1.3, .9);
  });
  T.wroomPcb = ctex(25.5, 18, (x, w, h) => {
    x.fillStyle = '#141619'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#b88a42'; x.lineWidth = .45; x.beginPath(); x.moveTo(1, 2);
    for (let i = 0; i < 6; i++) { x.lineTo(1 + i * .9, i % 2 ? 2 : 15.5); x.lineTo(1.45 + i * .9, i % 2 ? 2 : 15.5); }
    x.stroke(); for (let i = 0; i < 14; i++) { x.fillStyle = '#d6b36a'; x.fillRect(7.5 + i * 1.27, 17.2, .7, .8); x.fillRect(7.5 + i * 1.27, 0, .7, .8); }
  });
  T.can = ctex(17.7, 15.4, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#d9dce0'); g.addColorStop(1, '#b9bdc2'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.fillStyle = '#7c8085'; font(x, 1.35, 700); x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText('ESPRESSIF', 1.6, 3); font(x, 1.15, 600); x.fillText('ESP32-S3-WROOM-1', 1.6, 6.2); x.fillText('N8R8', 1.6, 8.4);
    x.strokeStyle = '#8d9196'; x.lineWidth = .12; x.strokeRect(1.2, 10.4, 6, 3.6); font(x, .7, 600); x.fillText('Wi-Fi · BLE 5', 1.6, 12.2);
  });
  T.ads = ctex(17.8, 25.4, (x, w, h) => {
    x.fillStyle = '#121417'; x.fillRect(0, 0, w, h); traces(x, w, h, '#1e2227', 14);
    const L = ['VDD','GND','SCL','SDA','ADDR','ALRT','A0','A1','A2','A3'];
    for (let k = 0; k < 10; k++) { const py = 1.27 + k * 2.54; pad(x, 16.5, py, .75, k === 0); silk(x, L[k], 13.4, py, .8, 'right'); }
    silk(x, 'ADS1115', 7.5, 12.7, 1.4); silk(x, '16-Bit ADC', 7.5, 14.6, .8); silk(x, 'I2C 0x48', 7.5, 16.2, .7); hole(x, 2.5, 2.5); hole(x, 2.5, 22.9);
  });
  T.bme = ctex(17.8, 25.4, (x, w, h) => {
    x.fillStyle = '#121417'; x.fillRect(0, 0, w, h); traces(x, w, h, '#1e2227', 12);
    const L = ['VIN','3Vo','GND','SCK','SDO','SDI','CS'];
    for (let k = 0; k < 7; k++) { const py = 5.08 + k * 2.54; pad(x, 1.3, py, .75, k === 0); silk(x, L[k], 3.6, py, .75, 'left'); }
    silk(x, 'BME688', 11.5, 17.4, 1.3); silk(x, 'Gas · T · RH · P', 11.5, 19.2, .7); hole(x, 15.3, 2.5); hole(x, 15.3, 22.9);
  });
  function mqTex(name) {
    return ctex(21, 40, (x, w, h) => {
      x.fillStyle = '#1d4f93'; x.fillRect(0, 0, w, h); traces(x, w, h, '#2a5fa8', 10);
      ['VCC','GND','AOUT','DOUT'].forEach((s, k) => { const px = 6.69 + k * 2.54; pad(x, px, 2.5, .75, k === 0); silk(x, s, px, 4.6, .62); });
      silk(x, name, 10.5, 33.8, 1.6); silk(x, 'PWR', 16.7, 9.2, .7); silk(x, 'DOUT', 16.7, 12.2, .7);
      hole(x, 2.2, 2.2); hole(x, 18.8, 2.2); hole(x, 2.2, 37.8); hole(x, 18.8, 37.8);
      x.strokeStyle = '#f1f1ee'; x.lineWidth = .15; x.beginPath(); x.arc(10.5, 26, 9.6, 0, 7); x.stroke();
    });
  }
  T.mq3 = mqTex('MQ-3'); T.mq135 = mqTex('MQ-135');
  T.oledPcb = ctex(35.4, 33.5, (x, w, h) => {
    x.fillStyle = '#1b3f7a'; x.fillRect(0, 0, w, h); traces(x, w, h, '#25508f', 10);
    ['GND','VCC','SCL','SDA'].forEach((s, k) => { const px = 13.89 + k * 2.54; pad(x, px, 31.5, .75, k === 0); silk(x, s, px, 29.3, .6); });
    hole(x, 1.9, 1.9); hole(x, 33.5, 1.9); hole(x, 1.9, 31.6); hole(x, 33.5, 31.6);
  });
  T.perf = ctex(104, 88, (x, w, h) => {
    x.fillStyle = '#2d6a45'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) for (let j = 0; j < 34; j++) { const cx = 2.27 + i * 2.54, cy = 1.68 + j * 2.54;
      x.fillStyle = '#c9cdd1'; x.beginPath(); x.arc(cx, cy, .82, 0, 7); x.fill(); x.fillStyle = '#16301f'; x.beginPath(); x.arc(cx, cy, .42, 0, 7); x.fill(); }
    font(x, 2.4, 600, '"Segoe Print", "Comic Sans MS", cursive'); x.fillStyle = '#f4f2ea'; x.textAlign = 'center';
    x.fillText('J2 MQ-3', 28, 82.5); x.fillText('J3 MQ-135', 76, 82.5); x.fillText('J4 FAN', 96, 82.5);
  }, 12);
  T.perfBot = ctex(104, 88, (x, w, h) => {
    x.fillStyle = '#2d6a45'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) for (let j = 0; j < 34; j++) { x.fillStyle = '#c9cdd1'; x.beginPath(); x.arc(2.27 + i * 2.54, 1.68 + j * 2.54, .82, 0, 7); x.fill(); }
    x.translate(0, 18);
    x.strokeStyle = '#d8dbde'; x.lineWidth = 1.1; x.lineCap = 'round';
    [[20,24,20,45],[60,24,60,45],[20,45,60,45],[12,58,48,58],[56,58,92,58],[12,58,12,40],[92,58,92,30],[30,10,30,24],[78,10,78,24],[30,10,78,10]].forEach(([a, b, c2, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c2, d); x.stroke(); });
  }, 12);
  T.fanLabel = ctex(16, 16, (x, w, h) => {
    x.fillStyle = '#e9e7e0'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b1c1f'; x.textAlign = 'center'; x.textBaseline = 'middle';
    font(x, 2.6, 800); x.fillText('NMB', 8, 4.6); font(x, .95, 600); x.fillText('03010SS-05M-AA-00', 8, 7.6); x.fillText('DC 5V  0.14A', 8, 9.4); x.fillText('MADE IN THAILAND', 8, 11.2);
  }, 48);
  function dotTex(bg, dot, n, rad, square) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, 128, 128); x.fillStyle = dot; const s = 128 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { if (square) x.fillRect(s * i + s / 2 - rad, s * j + s / 2 - rad, rad * 2, rad * 2); else { x.beginPath(); x.arc(s * i + s / 2, s * j + s / 2, rad, 0, 7); x.fill(); } }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; return t;
  }
  const grilleTex = dotTex('#2c2e33', '#0a0b0c', 4, 9.5); grilleTex.encoding = THREE.sRGBEncoding; grilleTex.repeat.set(21, 5.5);
  const meshAlpha = dotTex('#ffffff', '#000000', 4, 10.5); meshAlpha.repeat.set(16, 4); meshAlpha.generateMipmaps = false; meshAlpha.minFilter = THREE.LinearFilter;
  const meshAlpha2 = meshAlpha.clone(); meshAlpha2.repeat.set(9, 9); meshAlpha2.generateMipmaps = false; meshAlpha2.minFilter = THREE.LinearFilter; meshAlpha2.needsUpdate = true;
  const fhTex = dotTex('#121314', '#030303', 1, 22, true); fhTex.encoding = THREE.sRGBEncoding;
  const layers = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 64; const x = c.getContext('2d');
    for (let i = 0; i < 64; i++) { const v = 128 + 70 * Math.sin(i / 64 * Math.PI * 16); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, i, 8, 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 34); return t; })();
  const foam = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    for (let i = 0; i < 1400; i++) { const v = 20 + rnd() * 40; x.fillStyle = `rgb(${v},${v},${v + 4})`; x.fillRect(rnd() * 64, rnd() * 64, 1.5, 1.5); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(30, 1); return t; })();
  const lidMask = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#000'; const m = 256 * 12 / 120;
    x.beginPath(); x.roundRect ? x.roundRect(m, m, 256 - 2 * m, 256 - 2 * m, 10) : x.rect(m, m, 256 - 2 * m, 256 - 2 * m); x.fill();
    return new THREE.CanvasTexture(c); })();
  const oc = document.createElement('canvas'); oc.width = 512; oc.height = 272; const ox = oc.getContext('2d');
  const oledTex = new THREE.CanvasTexture(oc); oledTex.encoding = THREE.sRGBEncoding; oledTex.anisotropy = ANISO;
  function drawOLED(s) {
    ox.fillStyle = '#000'; ox.fillRect(0, 0, 512, 272); ox.fillStyle = '#f4f6f8'; ox.textBaseline = 'top';
    ox.font = '500 22px "JetBrains Mono", monospace'; ox.textAlign = 'left'; ox.fillText('DETECTED', 26, 20);
    ox.textAlign = 'right'; ox.fillText('p = ' + s.p.toFixed(2), 486, 20); ox.textAlign = 'left';
    ox.font = '700 74px Archivo, sans-serif'; ox.fillText(s.label, 24, 56);
    ox.font = '500 26px "JetBrains Mono", monospace'; ox.fillText(s.mol, 26, 146);
    ox.font = '500 24px Inter, sans-serif'; ox.fillText(s.desc, 26, 186);
    ox.fillRect(26, 236, 460 * s.p, 10); ox.strokeStyle = '#f4f6f8'; ox.lineWidth = 2; ox.strokeRect(26, 235, 460, 12);
    oledTex.needsUpdate = true;
  }
  drawOLED(SAMPLES[0]);
  if (document.fonts) document.fonts.ready.then(() => drawOLED(SAMPLES[0]));

  /* ---- materials ---- */
  const std = (color, rough, metal, extra) => new THREE.MeshStandardMaterial(Object.assign({color, roughness:rough, metalness:metal}, extra || {}));
  const M = {
    petg: std(0x2b2d32, .5, .05, {bumpMap: layers, bumpScale: .25}), petgD: std(0x1d1e21, .55, .04, {bumpMap: layers, bumpScale: .25}),
    hole: std(0x050506, .95, 0), fr4: std(0xcfc18f, .7, 0), maskK: std(0x121417, .45, .1), maskB: std(0x1d4f93, .45, .1), maskG: std(0x2d6a45, .5, .05),
    gold: std(0xd8b468, .28, 1), tin: std(0xc9cdd1, .3, .9), steel: std(0xb9bcc1, .38, .9), steelD: std(0x7d8186, .45, .85),
    bake: std(0x5e3a20, .62, 0), rubber: std(0x0f1011, .92, 0), plastic: std(0x111214, .6, 0), nylon: std(0xece7da, .55, 0),
    blueTrim: std(0x2a63c9, .45, 0), brass: std(0xc9a24f, .32, 1), foam: std(0xffffff, .95, 0, {map: foam}), white: std(0xece9e2, .55, 0),
    grille: std(0xffffff, .6, .05, {map: grilleTex}), fh: std(0xffffff, .6, 0, {map: fhTex}),
    meshOuter: std(0xc6c9ce, .4, .9, {alphaMap: meshAlpha, alphaTest: .5, side: THREE.DoubleSide}),
    meshTop: std(0xa3a7ad, .42, .9, {alphaMap: meshAlpha2, alphaTest: .5, side: THREE.DoubleSide}),
    meshInner: std(0x50545a, .55, .7),
    glass: new THREE.MeshPhysicalMaterial({color:0x7d838c, roughness:.04, metalness:0, transmission:.94, thickness:3, ior:1.49, clearcoat:1, clearcoatRoughness:.03, attenuationColor:new THREE.Color(0x5a6068), attenuationDistance:14}),
    lidMask: new THREE.MeshStandardMaterial({color:0x0b0c0d, roughness:.6, alphaMap: lidMask, transparent:true}),
    screen: new THREE.MeshBasicMaterial({map: oledTex, toneMapped:false}),
    ledR: std(0xff3b30, .3, 0, {emissive: new THREE.Color(0xff2a1a), emissiveIntensity: 1.6}),
    ledW: std(0xf4f4f4, .2, 0, {emissive: new THREE.Color(0x77aaff), emissiveIntensity: .6})
  };
  M.ledR.userData.keepEm = true; M.ledW.userData.keepEm = true;
  const topMat = (map, rough) => new THREE.MeshStandardMaterial({map, roughness: rough || .42, metalness: .12});

  /* ---- scene graph helpers ---- */
  const root = new THREE.Group(); scene.add(root);
  const G = {};
  PARTS.forEach((p) => { const g = new THREE.Group(); g.userData.id = p.id; G[p.id] = g; root.add(g); });
  function prep(m) { const mats = Array.isArray(m.material) ? m.material : [m.material]; m.material = Array.isArray(m.material) ? mats.map((x) => x.clone()) : mats[0].clone();
    (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { x.userData.bo = x.opacity; x.userData.bt = x.transparent; x.userData.keepEm = !!x.userData.keepEm; });
    m.castShadow = true; m.receiveShadow = true; return m; }
  function add(g, geo, mat, x, y, z) { const m = prep(new THREE.Mesh(geo, mat)); m.position.set(x, y, z); g.add(m); return m; }
  function box(g, w, h, d, mat, x, y, z, r) { r = r == null ? .4 : r; const rr = Math.min(r, w / 2 - .01, h / 2 - .01, d / 2 - .01);
    return add(g, rr > .05 ? new THREE.RoundedBoxGeometry(w, h, d, 2, rr) : new THREE.BoxGeometry(w, h, d), mat, x, y, z); }
  function cyl(g, r, h, mat, x, y, z, seg, r2) { return add(g, new THREE.CylinderGeometry(r2 == null ? r : r2, r, h, seg || 36), mat, x, y, z); }
  function board(g, w, t, d, x, y, z, map, mask, edge, bottomMap) {
    const mats = [edge, edge, topMat(map), bottomMap ? topMat(bottomMap, .5) : mask, edge, edge];
    return add(g, new THREE.BoxGeometry(w, t, d), mats, x, y, z);
  }
  function inst(g, geo, mat, list) {
    const im = prep(new THREE.InstancedMesh(geo, mat, list.length)); const o = new THREE.Object3D();
    list.forEach((p, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(0, p[3] || 0, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    g.add(im); return im;
  }
  /* SMD passives: 0603 resistors (black) and capacitors (tan) scattered in free areas */
  function smd(g, areas, y, n) {
    const res = [], cap = [], ends = [];
    for (let i = 0; i < n; i++) {
      const a = areas[Math.floor(rnd() * areas.length)]; const x = a[0] + rnd() * (a[1] - a[0]), z = a[2] + rnd() * (a[3] - a[2]);
      const rot = rnd() < .5 ? 0 : Math.PI / 2; (rnd() < .55 ? res : cap).push([x, y + .23, z, rot]);
      const dx = Math.cos(rot) * .65, dz = -Math.sin(rot) * .65; ends.push([x + dx, y + .24, z + dz, rot], [x - dx, y + .24, z - dz, rot]);
    }
    if (res.length) inst(g, new THREE.BoxGeometry(1, .45, .8), M.plastic, res);
    if (cap.length) inst(g, new THREE.BoxGeometry(1, .5, .8), std(0xb79a6c, .6, 0), cap);
    inst(g, new THREE.BoxGeometry(.32, .48, .82), M.tin, ends);
  }
  function femaleHeader(g, n, x, y, z, alongX) {
    const L = n * 2.54; const w = alongX ? L : 2.5, d = alongX ? 2.5 : L;
    const t = fhTex.clone(); t.needsUpdate = true; t.repeat.set(alongX ? n : 1, alongX ? 1 : n);
    const top = new THREE.MeshStandardMaterial({map: t, roughness: .6});
    return add(g, new THREE.BoxGeometry(w, 8.5, d), [M.plastic, M.plastic, top, M.plastic, M.plastic, M.plastic], x, y + 4.25, z);
  }
  function pinsUp(g, list, y0, len) { inst(g, new THREE.BoxGeometry(.64, len, .64), M.gold, list.map(([x, z]) => [x, y0 + len / 2, z])); }
  function dupont(g, list, y0) { inst(g, new THREE.BoxGeometry(2.5, 12.5, 2.5), M.plastic, list.map(([x, z]) => [x, y0 + 6.25, z])); }
  function stemma(g, x, y, z, rotY, plug) {
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = rotY || 0; g.add(grp);
    const sh = prep(new THREE.Mesh(new THREE.BoxGeometry(6, 3, 4.25), M.plastic)); grp.add(sh);
    if (plug) { const p = prep(new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.4, 3.2), M.nylon)); p.position.set(0, 0, 3.2); grp.add(p); }
    return grp;
  }
  function screw(g, x, y, z) { cyl(g, 2.25, 1.5, M.steel, x, y + .75, z, 24, 2.0);
    box(g, 2.6, .35, .5, M.hole, x, y + 1.45, z, 0); box(g, .5, .35, 2.6, M.hole, x, y + 1.45, z, 0); }
  function resistor(g, x, y, z, bands) {
    const r = add(g, new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(1.15, 4.2, 6, 16) : new THREE.CylinderGeometry(1.15, 1.15, 6.3, 16), std(0xd9c49a, .55, 0), x, y + 1.6, z); r.rotation.z = Math.PI / 2;
    bands.forEach((c, i) => { const b = cyl(g, 1.2, .45, std(c, .5, 0), x - 2 + i * 1.05 + (i === 3 ? .6 : 0), y + 1.6, z, 20); b.rotation.z = Math.PI / 2; });
    [-1, 1].forEach((s) => { const l = cyl(g, .3, 2.2, M.tin, x + s * 4.2, y + 1.6, z, 8); l.rotation.z = Math.PI / 2; cyl(g, .3, 1.6, M.tin, x + s * 5.2, y + .8, z, 8); });
  }
  const BAND = {brown:0x6b3a1e, black:0x111111, orange:0xe0661f, red:0xc22020, yellow:0xe3c120, gold:0xc9a24f};

  /* ===== Base ===== */
  { const g = G.base; box(g, 120, 4, 120, M.petgD, 0, 2, 0, 3.5);
    const holes = [[0,0]]; for (let k = 0; k < 6; k++) holes.push([Math.cos(k*Math.PI/3)*6, Math.sin(k*Math.PI/3)*6]);
    for (let k = 0; k < 12; k++) holes.push([Math.cos(k*Math.PI/6)*11.5, Math.sin(k*Math.PI/6)*11.5]);
    holes.forEach(([hx, hz]) => cyl(g, 1.9, 4.15, M.hole, 40 + hx, 2, hz, 16));
    [[-46,-46],[46,-46],[-46,46],[46,46]].forEach(([fx, fz]) => { cyl(g, 6, 1.6, M.rubber, fx, -.8, fz, 32, 5.6); });
    [[-54,-54],[54,-54],[-54,54],[54,54]].forEach(([sx, sz]) => cyl(g, 2.3, 4.2, M.hole, sx, 2, sz, 20)); }

  /* ===== Fan: NMB 03010SS-05M-AA-00 at x=36 ===== */
  let rotor;
  { const g = G.fan, y = 9, x = 36;
    box(g, 30, 10, 3, M.plastic, x, y, 13.5, .8); box(g, 30, 10, 3, M.plastic, x, y, -13.5, .8);
    box(g, 3, 10, 24, M.plastic, x + 13.5, y, 0, .8); box(g, 3, 10, 24, M.plastic, x - 13.5, y, 0, .8);
    [[12,12],[-12,12],[12,-12],[-12,-12]].forEach(([a, b]) => { box(g, 6, 10, 6, M.plastic, x + a, y, b, 1); cyl(g, 1.6, 10.1, M.hole, x + a, y, b, 16); });
    [0, 1, 2].forEach((k) => { const s = box(g, 13, 1.2, 1.4, M.plastic, x, y - 4.4, 0, .2); s.position.x = x + Math.cos(k * 2.094) * 6.5; s.position.z = Math.sin(k * 2.094) * 6.5; s.rotation.y = -k * 2.094; });
    rotor = new THREE.Group(); rotor.position.set(x, y, 0); g.add(rotor);
    const hub = prep(new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 8, 40), [M.plastic, topMat(T.fanLabel, .5), M.plastic])); rotor.add(hub);
    for (let k = 0; k < 7; k++) { const b = prep(new THREE.Mesh(new THREE.BoxGeometry(6.2, .8, 7), M.plastic)); const piv = new THREE.Group();
      piv.rotation.y = k * Math.PI * 2 / 7; b.position.x = 9.8; b.rotation.x = .6; b.rotation.y = .25; piv.add(b); rotor.add(piv); }
    cyl(g, 1.2, 2.4, M.plastic, x + 15.2, 10, -12, 12).rotation.z = Math.PI / 2; }

  /* ===== Sensor chamber ===== */
  { const g = G.chamber, wy = 16.6 + 10.2;
    box(g, 104, 1.6, 68, M.petg, 0, 15.8, 0, .6);
    box(g, 104, 20.4, 2, M.petg, 0, wy, 33, .6); box(g, 104, 20.4, 2, M.petg, 0, wy, -33, .6);
    box(g, 2, 20.4, 64, M.petg, 51, wy, 0, .6); box(g, 2, 20.4, 64, M.petg, -51, wy, 0, .6);
    cyl(g, 13, 1.7, M.hole, 40, 15.8, 0, 48);
    [-14, 0, 14].forEach((z) => box(g, 2.2, 10, 7, M.hole, -51, 27, z, .5));
    [[-49,-31],[49,-31],[-49,31],[49,31]].forEach(([a, b]) => cyl(g, 2.4, 20, M.petg, a, 26.8, b, 20));
    box(g, 104, 1.3, 2.6, M.foam, 0, 37.65, 33, .4); box(g, 104, 1.3, 2.6, M.foam, 0, 37.65, -33, .4);
    box(g, 2.6, 1.3, 64, M.foam, 51, 37.65, 0, .4); box(g, 2.6, 1.3, 64, M.foam, -51, 37.65, 0, .4); }

  /* ===== MQ modules: Waveshare, 21 × 40, on 2 mm standoffs ===== */
  function mq(g, x, tex, rad, baseH, capH) {
    const py = 19.4;
    [[-8.3,-17.8],[8.3,-17.8],[-8.3,17.8],[8.3,17.8]].forEach(([a, b]) => cyl(g, 1.6, 2, M.nylon, x + a, 17.6, b, 16));
    board(g, 21, 1.6, 40, x, py, 0, tex, M.maskB, M.fr4);
    const sy = py + .8;
    cyl(g, rad, baseH, M.bake, x, sy + baseH / 2, 6, 48);
    cyl(g, rad - .4, capH - .6, M.meshInner, x, sy + baseH + (capH - .6) / 2, 6, 48);
    const outer = add(g, new THREE.CylinderGeometry(rad, rad, capH, 64, 1, true), M.meshOuter, x, sy + baseH + capH / 2, 6);
    add(g, new THREE.TorusGeometry(rad - .1, .45, 10, 64), M.steelD, x, sy + baseH + capH, 6).rotation.x = Math.PI / 2;
    add(g, new THREE.TorusGeometry(rad - .1, .45, 10, 64), M.steelD, x, sy + baseH + .2, 6).rotation.x = Math.PI / 2;
    const top = add(g, new THREE.CircleGeometry(rad - .3, 48), M.meshTop, x, sy + baseH + capH - .05, 6); top.rotation.x = -Math.PI / 2;
    outer.castShadow = true;
    /* 3296-style trimpot, LEDs, LM393 comparator */
    box(g, 6.6, 4.6, 6.6, M.blueTrim, x - 5, sy + 2.3, -8.5, .5);
    cyl(g, 1.4, .6, M.brass, x - 5, sy + 4.9, -8.5, 20); box(g, 2.2, .4, .35, M.hole, x - 5, sy + 5.25, -8.5, 0);
    box(g, 2, .8, 1.25, M.ledR, x + 6.2, sy + .4, -10.8, .2); box(g, 2, .8, 1.25, M.ledR, x + 6.2, sy + .4, -7.8, .2);
    box(g, 4.9, 1.5, 3.9, M.plastic, x + 4.5, sy + .75, 9, .2);
    inst(g, new THREE.BoxGeometry(.4, .4, 1), M.tin, [0,1,2,3].flatMap((k) => [[x + 2.6 + k * 1.27, sy + .2, 6.9], [x + 2.6 + k * 1.27, sy + .2, 11.1]]));
    smd(g, [[x - 9, x - 1, 13, 18], [x + 1, x + 9, -2, 4]], sy, 6);
    /* straight header pins up + Dupont sockets on VCC, GND, AOUT */
    const px = [0, 1, 2, 3].map((k) => x - 3.81 + k * 2.54);
    box(g, 10.2, 2.5, 2.5, M.plastic, x, sy + 1.25, -17.5, .2);
    pinsUp(g, px.map((p) => [p, -17.5]), sy, 8.6);
    dupont(g, px.slice(0, 3).map((p) => [p, -17.5]), sy + 2.5);
  }
  mq(G.mq3, -24, T.mq3, 8.4, 2, 7.3);
  mq(G.mq135, 24, T.mq135, 9, 4, 13);

  /* ===== BME688 breakout ===== */
  { const g = G.bme, py = 19.4, sy = py + .8;
    [[-6.4,-10.5],[-6.4,10.5]].forEach(([a, b]) => cyl(g, 1.6, 2, M.nylon, a, 17.6, b, 16));
    board(g, 17.8, 1.6, 25.4, 0, py, 0, T.bme, M.maskK, M.fr4);
    const lid = box(g, 3, .93, 3, M.steel, 1.4, sy + .465, -1, .15);
    cyl(g, .25, .05, M.hole, 2.3, sy + .95, -1.9, 10);
    stemma(g, 0, sy + 1.5, 9.6, 0, true); stemma(g, 0, sy + 1.5, -9.6, Math.PI, true);
    box(g, 2.9, 1.1, 1.6, M.plastic, 4.6, sy + .55, 4, .1);
    smd(g, [[2.5, 6.5, -6, 2], [-4, -1, -6, 4]], sy, 7);
    box(g, 1.6, .5, .8, M.ledW, 5.5, sy + .25, -6.5, .1); }

  /* ===== Carrier board (perfboard) with headers, dividers and fan switch ===== */
  { const g = G.deck, top = 40.6;
    board(g, 104, 1.6, 88, 0, 39.8, 9, T.perf, M.maskG, M.fr4, T.perfBot);
    femaleHeader(g, 22, 24, top, 11.4, true); femaleHeader(g, 22, 24, top, -11.4, true);
    femaleHeader(g, 10, -34.4, top, 10, false);
    cyl(g, 1.6, 8.5, M.nylon, -49.5, top + 4.25, 10, 16);
    resistor(g, -8, top, -19, [BAND.brown, BAND.black, BAND.orange, BAND.gold]);
    resistor(g, -8, top, -23.4, [BAND.red, BAND.black, BAND.orange, BAND.gold]);
    resistor(g, 8, top, -19, [BAND.brown, BAND.black, BAND.orange, BAND.gold]);
    resistor(g, 8, top, -23.4, [BAND.red, BAND.black, BAND.orange, BAND.gold]);
    resistor(g, -8, top, -29.5, [BAND.brown, BAND.black, BAND.brown, BAND.gold]);
    resistor(g, 8, top, -29.5, [BAND.brown, BAND.black, BAND.yellow, BAND.gold]);
    box(g, 6, 1, 7, M.maskG, 0, top + 1.4, -29.5, .2); box(g, 2.9, 1.1, 1.3, M.plastic, 0, top + 2.4, -29.5, .1);
    pinsUp(g, [[-2.54,-32],[0,-32],[2.54,-32]], top, 2);
    const dio = cyl(g, 1.35, 5.2, M.plastic, 34, top + 1.5, -33, 20); dio.rotation.z = Math.PI / 2;
    const band = cyl(g, 1.4, .8, std(0xb9bcc1, .4, .2), 35.9, top + 1.5, -33, 20); band.rotation.z = Math.PI / 2;
    [-1, 1].forEach((s) => { const l = cyl(g, .35, 2, M.tin, 34 + s * 3.6, top + 1.5, -33, 8); l.rotation.z = Math.PI / 2; });
    /* JST-XH side-entry headers (J2, J3, J4) with mated plugs */
    [[-24, 3], [24, 3], [44, 2]].forEach(([x, n]) => {
      const w = n * 2.5 + 2.4;
      box(g, w, 6, 5.75, M.nylon, x, top + 3, -22.5, .25);
      box(g, w - .6, 4.6, 5, M.nylon, x, top + 3.3, -27.9, .3);
      pinsUp(g, Array.from({length: n}, (_, k) => [x - (n - 1) * 1.25 + k * 2.5, -22.5]), top - 1.6, 1.6);
    });
    [[-47,-29],[47,-29],[-47,29],[47,29]].forEach(([a, b]) => screw(g, a, top, b));
    [[-42,30,3.4],[-28.5,-6,3.4],[-33,-27,2.4],[33,-27,2.4]].forEach(([a, b, r]) => { cyl(g, r, 1.9, M.rubber, a, 39.8, b, 20); cyl(g, r - 1, 1.95, M.hole, a, 39.8, b, 16); }); }

  /* ===== ESP32-S3-DevKitC-1 on the female headers ===== */
  { const g = G.esp32, x = 24, L = 62.74, py = 49.9, sy = 50.7;
    board(g, L, 1.6, 25.4, x, py, 0, T.esp, M.maskK, M.fr4);
    const mx = x - L / 2 + 12.75;
    board(g, 25.5, .8, 18, mx, sy + .4, 0, T.wroomPcb, M.maskK, M.fr4);
    add(g, new THREE.BoxGeometry(17.7, 2.3, 15.4), [M.steel, M.steel, topMat(T.can, .3), M.steel, M.steel, M.steel], mx + 3.4, sy + .8 + 1.15, 0);
    [6.2, -6.2].forEach((z) => { box(g, 7.4, 3.2, 9, M.steel, x + L / 2 - 3.2, sy + 1.6, z, 1.2); box(g, .3, 2.2, 8, M.hole, x + L / 2 + .45, sy + 1.6, z, .1); });
    [9, -9].forEach((z) => { box(g, 4, 1.6, 3.4, M.steel, x + 18.2, sy + .8, z, .2); cyl(g, .9, .7, M.plastic, x + 18.2, sy + 1.9, z, 16); });
    box(g, 1.6, .9, 1.6, M.ledW, x + 10.6, sy + .45, 0, .2);
    box(g, 5, 1.2, 5, M.plastic, x + 22, sy + .6, 0, .2);
    box(g, 2.9, 1.1, 1.6, M.plastic, x + 14, sy + .55, 7.5, .1); box(g, 2.9, 1.1, 1.6, M.plastic, x + 14, sy + .55, -7.5, .1);
    smd(g, [[x + 5, x + 16, -7, 7], [x + 24, x + 27, -9, 9]], sy, 26); }

  /* ===== ADS1115 on its 1×10 header ===== */
  { const g = G.ads, x = -42, z = 10, py = 49.9, sy = 50.7;
    board(g, 17.8, 1.6, 25.4, x, py, z, T.ads, M.maskK, M.fr4);
    box(g, 3, .9, 3, M.plastic, x - 1, sy + .45, z, .1);
    stemma(g, x - 1, sy + 1.5, z + 9.6, 0, true); stemma(g, x - 1, sy + 1.5, z - 9.6, Math.PI, false);
    box(g, 1.6, .5, .8, std(0x22c55e, .3, 0, {emissive: new THREE.Color(0x22c55e), emissiveIntensity: 1.2}), x - 6, sy + .25, z - 6, .1);
    smd(g, [[x - 6.5, x + 4, z - 4, z + 5]], sy, 8); }

  /* ===== Housing ===== */
  { const g = G.housing, y = 31, h = 54, t = 2.5;
    box(g, 120, h, t, M.petg, 0, y, 60 - t / 2, 1.1); box(g, 120, h, t, M.petg, 0, y, -60 + t / 2, 1.1);
    box(g, t, h, 115, M.petg, 60 - t / 2, y, 0, 1.1); box(g, t, h, 115, M.petg, -60 + t / 2, y, 0, 1.1);
    const gr = add(g, new THREE.PlaneGeometry(84, 22), M.grille, 0, 29, 60.06); gr.castShadow = false;
    for (let k = 0; k < 5; k++) box(g, .8, 26, 5, M.hole, -60.1, 30, -24 + k * 12, 1.6);
    box(g, .8, 4.2, 10, M.hole, 60.1, 52.3, 6.2, 1.6);
    box(g, 120, 1.2, 1.2, M.blueTrim, 0, 57.4, 59.6, .3);
    [[-57,-57],[57,-57],[-57,57],[57,57]].forEach(([a, b]) => box(g, 5, h, 5, M.petg, a + (a > 0 ? -.5 : .5), y, b + (b > 0 ? -.5 : .5), 1)); }

  /* ===== OLED on brass standoffs ===== */
  { const g = G.oled, z = 30;
    [[-15.6,15.2],[15.6,15.2],[-15.6,44.8],[15.6,44.8]].forEach(([a, b]) => { cyl(g, 1.75, 13.6, M.brass, a, 47.4, b, 6); screw(g, a, 55.4, b); });
    board(g, 35.4, 1.2, 33.5, 0, 54.8, z, T.oledPcb, M.maskB, M.fr4);
    box(g, 34.5, 1.4, 23, M.plastic, 0, 56.1, z - 2.5, .3);
    const s = add(g, new THREE.PlaneGeometry(30, 16), M.screen, 0, 56.83, z - 2.5); s.rotation.x = -Math.PI / 2; s.castShadow = false;
    box(g, 12, .25, 4, std(0xc9a24f, .4, .6), 0, 55.4, z + 9.5, .1);
    pinsUp(g, [0, 1, 2, 3].map((k) => [-3.81 + k * 2.54, 44.8]), 48.2, 6);
    box(g, 10.2, 2.5, 2.5, M.plastic, 0, 53, 44.8, .2);
    dupont(g, [0, 1, 2, 3].map((k) => [-3.81 + k * 2.54, 44.8]), 41.7); }

  /* ===== Lid: transmissive smoked acrylic + printed black mask ===== */
  { const g = G.lid; const m = box(g, 120, 3, 120, M.glass, 0, 59.5, 0, 2.5); m.castShadow = false;
    const mk = add(g, new THREE.PlaneGeometry(119, 119), M.lidMask, 0, 57.95, 0); mk.rotation.x = -Math.PI / 2; mk.castShadow = false; }

  /* ===== Printed parts: meshes from the CadQuery model (cad/pom1_cad.py) ===== */
  if (typeof CAD !== 'undefined') {
    const dec = (b64, T) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
    const cadGeo = (d) => { const qv = dec(d.p, Int16Array), p = new Float32Array(qv.length); for (let i = 0; i < qv.length; i++) p[i] = qv[i] / CAD_S;
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setIndex(new THREE.BufferAttribute(dec(d.i, d.w === 32 ? Uint32Array : Uint16Array), 1));
      const uv = new Float32Array(p.length / 3 * 2); for (let i = 0, j = 0; i < p.length; i += 3, j += 2) { uv[j] = (p[i] + p[i + 2]) / 120; uv[j + 1] = p[i + 1] / 54; }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
    [['base', M.petgD], ['chamber', M.petg], ['housing', M.petg], ['lid', M.petgD]].forEach(([id, mat]) => {
      const g = G[id]; for (let i = g.children.length - 1; i >= 0; i--) g.remove(g.children[i]);
      const m = add(g, cadGeo(CAD[id]), mat, 0, 0, 0); m.castShadow = true; m.receiveShadow = true; });
    [[-46,-46],[46,-46],[-46,46],[46,46]].forEach(([fx, fz]) => cyl(G.base, 6.35, 5.1, M.rubber, fx, -2.55, fz, 32));
    box(G.chamber, 104, 1.3, 2.6, M.foam, 0, 37.65, 33, .4); box(G.chamber, 104, 1.3, 2.6, M.foam, 0, 37.65, -33, .4);
    box(G.chamber, 2.6, 1.3, 64, M.foam, 51, 37.65, 0, .4); box(G.chamber, 2.6, 1.3, 64, M.foam, -51, 37.65, 0, .4);
    const win = box(G.lid, 40, 2, 26, M.glass, 0, 59, 27.5, .3); win.castShadow = false;
  }

  /* ---- labels ---- */
  /* ---- line-art mode: white edges drawn over black occluders ---- */
  const LINE = 0x1a1a1a, EDGE_T = 28;
  const occBlack = () => new THREE.MeshBasicMaterial({color: 0xf7f5f1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, toneMapped: false});
  function occFor(mt) {
    let o;
    if (mt.isMeshBasicMaterial && mt.map === oledTex) { o = mt.clone(); }
    else if (mt.alphaMap && mt.alphaTest) o = new THREE.MeshBasicMaterial({color: 0xb9b5ae, alphaMap: mt.alphaMap, alphaTest: .5, side: THREE.DoubleSide, toneMapped: false});
    else if (mt.userData.bt || mt.transmission) { o = occBlack(); o.colorWrite = false; o.depthWrite = false; o.transparent = true; o.userData.bt = true; }
    else if (mt.map) o = new THREE.MeshBasicMaterial({map: mt.map, color: 0xd2cdc3, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, toneMapped: false});
    else o = occBlack();
    o.userData.bo = 1; o.userData.keepEm = true; o.userData.bt = !!o.userData.bt; return o;
  }
  const allMeshes = []; root.traverse((o) => { if (o.isMesh) allMeshes.push(o); });
  const v3 = new THREE.Vector3(), m4 = new THREE.Matrix4();
  allMeshes.forEach((m) => {
    const lm = new THREE.LineBasicMaterial({color: LINE, transparent: true, opacity: .82, toneMapped: false}); lm.userData.base = .82;
    let ls;
    if (m.isInstancedMesh) {
      const src = new THREE.EdgesGeometry(m.geometry, EDGE_T).attributes.position, n = m.count, arr = new Float32Array(src.count * 3 * n);
      for (let i = 0; i < n; i++) { m.getMatrixAt(i, m4); for (let j = 0; j < src.count; j++) { v3.fromBufferAttribute(src, j).applyMatrix4(m4); arr[(i * src.count + j) * 3] = v3.x; arr[(i * src.count + j) * 3 + 1] = v3.y; arr[(i * src.count + j) * 3 + 2] = v3.z; } }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      lm.opacity = lm.userData.base = .5; ls = new THREE.LineSegments(g2, lm); m.parent.add(ls);
    } else {
      let eg = new THREE.EdgesGeometry(m.geometry, EDGE_T);
      const pr = m.geometry.parameters;
      if (eg.attributes.position.count === 0) { m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, sz = bb.getSize(new THREE.Vector3()), ce = bb.getCenter(new THREE.Vector3()); const bx = new THREE.BoxGeometry(sz.x, sz.y, sz.z); bx.translate(ce.x, ce.y, ce.z); eg = new THREE.EdgesGeometry(bx); }
      ls = new THREE.LineSegments(eg, lm); m.add(ls);
    }
    ls.raycast = () => {};
    m.userData.lines = ls; m.userData.solid = m.material;
    m.userData.occ = Array.isArray(m.material) ? m.material.map(occFor) : occFor(m.material);
  });
  let mode = 'line';

  const tags = {};
  PARTS.forEach((p) => {
    const bb = new THREE.Box3().setFromObject(G[p.id]); const c = bb.getCenter(new THREE.Vector3());
    const el = document.createElement('button'); el.type = 'button'; el.className = 'tag'; el.innerHTML = `<span class="ln"></span><span class="tx">${esc(p.name)}</span>`; el.setAttribute('aria-label', p.name);
    el.addEventListener('click', (e) => { e.stopPropagation(); select(selected === p.id ? null : p.id); });
    const side = {mq3:'l', bme:'d', mq135:'r', ads:'l', esp32:'r', housing:'l'}[p.id] || 'r';
    const anchor = document.createElement('div'); anchor.className = 'anchor ' + side; anchor.appendChild(el);
    const o = new THREE.CSS2DObject(anchor);
    if (side === 'u') o.position.set(c.x, bb.max.y + 2, c.z);
    else if (side === 'd') o.position.set(c.x, bb.min.y - 2, bb.max.z + 6);
    else o.position.set(side === 'l' ? bb.min.x - 4 : bb.max.x + 4, c.y, c.z);
    G[p.id].add(o); tags[p.id] = el;
  });

  /* ---- cables: centre curve through anchors, cores twisted around it ---- */
  const pe = {}; PARTS.forEach((p) => { pe[p.id] = 1; });
  const cableGroup = new THREE.Group(); scene.add(cableGroup);
  const V = (a) => new THREE.Vector3(a[1], a[2] + pe[a[0]] * BYID[a[0]].off, a[3]);
  CABLES.forEach((cb) => { cb.meshes = cb.cores.map(([, col]) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial({color: col, roughness: .38, clearcoat: .35, clearcoatRoughness: .4}));
    m.castShadow = true; m.material.userData.bo = 1; m.userData.cable = cb.id; cableGroup.add(m); return m; });
    cb.lines = cb.cores.map(() => { const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({color: LINE, transparent: true, opacity: .9, toneMapped: false})); l.userData.cable = cb.id; cableGroup.add(l); return l; }); });
  const tv = new THREE.Vector3(), tn = new THREE.Vector3();
  function buildCable(cb) {
    const pts = cb.path.map(V); const n = pts.length;
    const d0 = new THREE.Vector3().fromArray(cb.d0), d1 = new THREE.Vector3().fromArray(cb.d1);
    const ctrl = [pts[0], pts[0].clone().addScaledVector(d0, 3.5), ...pts.slice(1, n - 1), pts[n - 1].clone().addScaledVector(d1, 3.5), pts[n - 1]];
    const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal', .5);
    const S = Math.max(40, Math.min(160, Math.round(curve.getLength() / 2)));
    const fr = curve.computeFrenetFrames(S, false);
    const nc = cb.cores.length, R = cb.sp * (nc > 2 ? 1.12 : 1);
    const s0 = cb.split0 && cb.split0.map(V), s1 = cb.split1 && cb.split1.map(V);
    cb.cores.forEach((core, k) => {
      const cp = [];
      for (let i = 0; i <= S; i++) {
        const t = i / S; const c = curve.getPointAt(t);
        const env = Math.min(1, t / .05, (1 - t) / .05);
        const ang = t * cb.turns * Math.PI * 2 + k * Math.PI * 2 / nc;
        const N = fr.normals[i], B = fr.binormals[i];
        c.addScaledVector(N, Math.cos(ang) * R * env).addScaledVector(B, Math.sin(ang) * R * env);
        if (s0 && t < .14) { const w = Math.pow(1 - t / .14, 2); c.addScaledVector(tv.copy(s0[k]).sub(pts[0]), w); }
        if (s1 && t > .86) { const w = Math.pow((t - .86) / .14, 2); c.addScaledVector(tn.copy(s1[k]).sub(pts[n - 1]), w); }
        cp.push(c);
      }
      const m = cb.meshes[k]; m.geometry.dispose();
      m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cp), S, cb.r, 7, false);
      const ln = cb.lines[k]; ln.geometry.dispose(); ln.geometry = new THREE.BufferGeometry().setFromPoints(cp);
    });
    return curve.getLength();
  }
  const LEN = {};
  PARTS.forEach((p) => { pe[p.id] = 0; }); CABLES.forEach((cb) => { LEN[cb.id] = buildCable(cb); }); PARTS.forEach((p) => { pe[p.id] = 1; });
  let lastKey = '';
  function updateCables() {
    const k = ORDER.map((id) => pe[id].toFixed(2)).join();
    if (k === lastKey) return; lastKey = k; CABLES.forEach(buildCable);
  }

  /* ---- airflow particles ---- */
  const N = 380, pos = new Float32Array(N * 3), seeds = [];
  for (let i = 0; i < N; i++) seeds.push({s: rnd(), a: rnd() * 6.283, r: rnd(), z: rnd() - .5, v: .08 + rnd() * .06});
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({color: 0x00b8c4, size: 3.4, transparent: true, opacity: .95, depthWrite: false, depthTest: false}));
  pts.visible = false; pts.renderOrder = 5; scene.add(pts);
  function flowPoint(q, sd, out) {
    const rr = sd.r * 11, ax = Math.cos(sd.a) * rr, az = Math.sin(sd.a) * rr;
    if (q < .22) { const k = q / .22; out.set(36 + ax * (1 - .5 * k), -34 + 50 * k, az * (1 - .5 * k)); }
    else if (q < .32) { const k = (q - .22) / .1; out.set(36 + ax * .5 - 4 * k, 16 + 8 * k, az * .5 * (1 - k) + sd.z * 40 * k); }
    else if (q < .84) { const k = (q - .32) / .52; out.set(36 - 88 * k, 24 + 5 * Math.sin(k * 9 + sd.a), sd.z * 40 * (1 - .4 * k)); }
    else { const k = (q - .84) / .16; out.set(-52 - 50 * k, 27 + 3 * k + sd.z * 6, sd.z * 24); }
  }

  /* ---- state ---- */
  let anim = null, hover = null, hoverCable = null, airflow = false, showLabels = true, showWires = true, wireFocus = false;
  const tgt = new THREE.Vector3(0, 260, 0);
  const DIRS = {hero: new THREE.Vector3(.82, .62, 1).normalize(), top: new THREE.Vector3(.001, 1, .06).normalize(), front: new THREE.Vector3(0, .2, 1).normalize(), side: new THREE.Vector3(1, .2, 0).normalize()};
  let viewAnim = {dir: DIRS.hero, t: 0};
  const meanE = () => ORDER.reduce((s, id) => s + pe[id], 0) / ORDER.length;
  const fbox = new THREE.Box3(), fsize = new THREE.Vector3();
  function focusBox() {
    fbox.makeEmpty();
    if (selected) fbox.setFromObject(G[selected]);
    else if (selCable) CBYID[selCable].meshes.forEach((m) => { m.geometry.computeBoundingBox(); fbox.union(m.geometry.boundingBox); });
    return !fbox.isEmpty();
  }
  const dist = () => (selected || selCable) && !fbox.isEmpty() ? Math.min(460, Math.max(120, fbox.getSize(fsize).length() * 2.4)) : (480 + meanE() * 900) * (explore ? 1 : .85) * Math.min(1.9, Math.max(1, .9 / (viewer.clientWidth / Math.max(1, viewer.clientHeight))));
  camera.position.copy(tgt).addScaledVector(DIRS.hero, dist());

  function setOp(m, o, em) {
    (Array.isArray(m.material) ? m.material : [m.material]).forEach((mt) => {
      if (mt.isShadowMaterial) return;
      const bo = mt.userData.bo == null ? 1 : mt.userData.bo;
      const tr = o < 1 || !!mt.userData.bt; if (mt.transparent !== tr) { mt.transparent = tr; mt.needsUpdate = true; }
      mt.opacity = bo * o; mt.depthWrite = o > .99 && !mt.userData.bt;
      if (mt.emissive && !mt.userData.keepEm) { mt.emissive.setHex(ACC); mt.emissiveIntensity = em; }
      if (mt.colorWrite === false) mt.depthWrite = false;
    });
    m.castShadow = o > .5 && mode === 'solid';
    const ls = m.userData.lines; if (ls) { ls.visible = mode === 'line' && o > .02; ls.material.opacity = Math.min(1, ls.material.userData.base * (o < 1 ? Math.max(.18, o * 1.4) : 1) + (em > .055 ? .18 : em > 0 ? .1 : 0)); }
  }
  function applyLook() {
    const cbSel = selCable && CBYID[selCable];
    PARTS.forEach((p) => {
      let o = 1;
      if (selected && selected !== p.id) o = .14;
      if (cbSel && !cbSel.parts.includes(p.id)) o = .14;
      if (airflow && (p.id === 'housing' || p.id === 'lid')) o = Math.min(o, .1);
      if (airflow && p.id === 'chamber') o = Math.min(o, .4);
      if (airflow && ['deck', 'esp32', 'ads', 'oled'].includes(p.id)) o = Math.min(o, .22);
      if (cbSel && (p.id === 'housing' || p.id === 'lid')) o = Math.min(o, .06);
      if (wireFocus && !selected) o = Math.min(o, p.id === 'housing' || p.id === 'lid' ? .08 : .3);
      const em = p.id === selected ? .06 : p.id === hover ? .05 : 0;
      G[p.id].traverse((m) => { if (m.isMesh) { const want = mode === 'line' ? m.userData.occ : m.userData.solid; if (want && m.material !== want) m.material = want; setOp(m, o, em); } });
      tags[p.id].classList.toggle('on', p.id === selected);
    });
    CABLES.forEach((cb) => {
      let o = showWires ? 1 : 0;
      if (selected && !cb.parts.includes(selected)) o = Math.min(o, .12);
      if (cbSel && cb !== cbSel) o = Math.min(o, .1);
      if (airflow) o = Math.min(o, .3);
      const em = cb === cbSel ? .12 : cb.id === hoverCable ? .08 : 0;
      cb.meshes.forEach((m) => { m.visible = o > 0 && mode === 'solid'; setOp(m, o, 0); m.material.emissive.setHex(ACC); m.material.emissiveIntensity = em; });
      cb.lines.forEach((l) => { l.visible = o > 0 && mode === 'line'; l.material.opacity = Math.min(1, .78 * o + (em > .1 ? .22 : em > 0 ? .12 : 0)); });
    });
  }
  function setExplodeAll(v) { PARTS.forEach((p) => { pe[p.id] = v; }); }
  function updateTags() {
    const e = meanE();
    const shown = !explore ? (S.tags && Cs.e > .3 ? HERO_TAGS : []) : e > .35 ? null : airflow ? ['fan', 'mq3', 'bme', 'mq135'] : ['lid', 'housing', 'base'];
    PARTS.forEach((p) => {
      const hide = !showLabels || wireFocus || (shown && !shown.includes(p.id)) || (selected && selected !== p.id) || (selCable && !CBYID[selCable].parts.includes(p.id));
      tags[p.id].classList.toggle('hide', !!hide);
    });
  }
  function startAnim(to) {
    const from = {}; PARTS.forEach((p) => { from[p.id] = pe[p.id]; });
    anim = {to, from, down: to < meanE(), t0: performance.now(), dur: RM ? 1 : 2600};
    $('#play').textContent = to < .5 ? 'Explode' : 'Assemble';
  }
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ---- interaction ---- */
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(); let downAt = null;
  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera); ray.params.Line.threshold = 1.6;
    const hits = ray.intersectObjects([root, cableGroup], true);
    for (const h of hits) {
      let o = h.object; const mt = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!o.visible || (mt && mt.opacity < .3)) continue;
      if (o.userData.cable) return {cable: o.userData.cable};
      while (o && !o.userData.id) o = o.parent; if (o) return {part: o.userData.id};
    }
    return {};
  }
  renderer.domElement.addEventListener('pointermove', (ev) => { const h = pick(ev);
    if (h.part !== hover || h.cable !== hoverCable) { hover = h.part || null; hoverCable = h.cable || null; renderer.domElement.style.cursor = (hover || hoverCable) ? 'pointer' : 'grab'; applyLook(); } });
  renderer.domElement.addEventListener('pointerdown', (ev) => { downAt = [ev.clientX, ev.clientY]; });
  renderer.domElement.addEventListener('pointerup', (ev) => {
    if (!downAt || Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 5) return;
    const h = pick(ev);
    if (h.cable) selectCable(h.cable === selCable ? null : h.cable);
    else select(h.part === selected ? null : (h.part || null));
  });
  function setView(v) { document.querySelectorAll('#tools [data-v]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === v))); viewAnim = {dir: DIRS[v], t: 0}; }
  document.querySelectorAll('#tools [data-v]').forEach((b) => b.addEventListener('click', () => setView(b.dataset.v)));
  const keepDir = () => { viewAnim = {dir: camera.position.clone().sub(controls.target).normalize(), t: 0}; };
  $('#explode').addEventListener('input', (e) => { anim = null; setExplodeAll(e.target.value / 100); $('#play').textContent = e.target.value > 50 ? 'Assemble' : 'Explode'; keepDir(); });
  $('#play').addEventListener('click', () => startAnim(meanE() > .5 ? 0 : 1));
  function setAir(v) { airflow = v; $('#air').setAttribute('aria-pressed', String(v)); if (v && meanE() > .02) startAnim(0); applyLook(); }
  function setWires(v) { showWires = v; $('#wir').setAttribute('aria-pressed', String(v)); applyLook(); }
  function setLabels(v) { showLabels = v; $('#lab').setAttribute('aria-pressed', String(v)); }
  function setRot(v) { controls.autoRotate = v && !RM; $('#rot').setAttribute('aria-pressed', String(controls.autoRotate)); }
  function setMode(md) { mode = md; $('#mode').setAttribute('aria-pressed', String(md === 'line')); ground.visible = md === 'solid'; applyLook(); }
  $('#air').addEventListener('click', () => setAir(!airflow));
  $('#wir').addEventListener('click', () => { wireFocus = false; setWires(!showWires); });
  $('#lab').addEventListener('click', () => setLabels(!showLabels));
  $('#rot').addEventListener('click', () => setRot(!controls.autoRotate));
  $('#mode').addEventListener('click', () => setMode(mode === 'line' ? 'solid' : 'line'));
  const HERO_TAGS = ['lid', 'oled', 'bme', 'fan'];
  function story(s) {
    wireFocus = false; setAir(false); setWires(true); setLabels(true); setRot(!!s.rot && !explore);
    if (s.e != null && Math.abs(meanE() - s.e) > .02) startAnim(s.e);
    setView(s.view || 'hero'); applyLook();
  }
  function setExplore(on) {
    explore = on; controls.enabled = on; controls.enableZoom = on;
    setRot(false); setLabels(true);
    if (on) { $('#explode').value = Math.round(meanE() * 100); $('#play').textContent = meanE() > .5 ? 'Assemble' : 'Explode'; keepDir(); }
    else { Cs.e = meanE(); anim = null; viewAnim = null; select(null); setAir(false); setMode('solid'); }
    requestAnimationFrame(resize); applyLook();
  }
  controls.enabled = false;
  function resize() { const w = viewer.clientWidth, h = viewer.clientHeight, sx = explore || w < 900 ? 0 : Cs.shift * w, a = Math.abs(sx), dn = explore ? 0 : Cs.down * h, tb = explore ? $('#tools').offsetHeight + 14 : 0;
    renderer.setSize(w, h); labelR.setSize(w, h); camera.aspect = (w + a) / (h + tb + dn); camera.setViewOffset(w + a, h + tb + dn, sx < 0 ? a : 0, tb, w, h); camera.updateProjectionMatrix(); lastSx = explore ? -9 : Cs.shift; lastDn = explore ? -9 : Cs.down; }
  const viewRO = new ResizeObserver(resize); viewRO.observe(viewer); resize();

  const tmp = new THREE.Vector3(); let last = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!active && !explore) { requestAnimationFrame(frame); return; }
    const scrub = !explore;
    if (scrub) {
      const k = RM ? 1 : 1 - Math.pow(.004, dt);
      Cs.e += (S.e - Cs.e) * k; Cs.yaw += (S.yaw - Cs.yaw) * k; Cs.shift += (S.shift - Cs.shift) * k; Cs.down += (S.down - Cs.down) * k;
      anim = null; viewAnim = null; if (!RM) drift += dt * .05;
      const n = ORDER.length; ORDER.forEach((id, i) => { pe[id] = Math.max(0, Math.min(1, Cs.e * 1.35 - (i / (n - 1)) * .35)); });
      if (Math.abs(Cs.shift - lastSx) + Math.abs(Cs.down - lastDn) > .0004) resize();
    }
    if (anim) {
      const Tt = Math.min(1, (now - anim.t0) / anim.dur), n = ORDER.length, st = .055, span = 1 - st * (n - 1);
      ORDER.forEach((id, i) => { const k = anim.down ? i : n - 1 - i; const q = Math.max(0, Math.min(1, (Tt - k * st) / span)); pe[id] = anim.from[id] + (anim.to - anim.from[id]) * ease(q); });
      $('#explode').value = Math.round(meanE() * 100); keepDir();
      if (Tt >= 1) anim = null;
    }
    PARTS.forEach((p) => { G[p.id].position.y = pe[p.id] * p.off; });
    updateCables();
    const e = meanE();
    if ((selected || selCable) && focusBox()) fbox.getCenter(tgt); else tgt.set(0, 32 + e * 270, 0);
    controls.target.lerp(tgt, .12);
    if (scrub) {
      const hd = DIRS.hero, yw = Math.atan2(hd.x, hd.z) + Cs.yaw + drift, rr = Math.sqrt(1 - hd.y * hd.y);
      tmp.set(Math.sin(yw) * rr, hd.y, Math.cos(yw) * rr);
      camera.position.copy(controls.target).addScaledVector(tmp, dist());
    } else if (viewAnim) { viewAnim.t += dt; camera.position.lerp(tmp.copy(controls.target).addScaledVector(viewAnim.dir, dist()), RM ? 1 : .09); if (viewAnim.t > 1.4) viewAnim = null; }
    if (airflow || anim) rotor.rotation.y += dt * (airflow ? 22 : 8);
    pts.visible = airflow && e < .03;
    if (pts.visible) { for (let i = 0; i < N; i++) { const sd = seeds[i]; sd.s = (sd.s + dt * sd.v * (RM ? 0 : 1)) % 1; flowPoint(sd.s, sd, tmp); pos[i * 3] = tmp.x; pos[i * 3 + 1] = tmp.y; pos[i * 3 + 2] = tmp.z; } pg.attributes.position.needsUpdate = true; }
    updateTags(); controls.update();
    renderer.render(scene, camera); labelR.render(scene, camera);
    requestAnimationFrame(frame);
  }
  applyLook();
  requestAnimationFrame(frame);
  setMode('solid');
  return {refresh: () => { applyLook(); keepDir(); }, len: (id) => LEN[id], story, setExplore, setActive: (v) => { active = v; }, scrub: (o) => { Object.assign(S, o); }};
}