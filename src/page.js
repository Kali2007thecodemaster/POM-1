document.documentElement.classList.add('js');
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = (v) => v == null ? '—' : '$' + v.toFixed(2);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
/*DATA*/

/* ---------- smooth scrolling ---------- */
let lenis = null;
if (!RM && window.Lenis) {
  lenis = new Lenis({lerp: .09, smoothWheel: true});
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const el = document.querySelector(a.getAttribute('href')); if (!el) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(el.id === 'top' ? 0 : el, {offset: -$('#nav').offsetHeight + 1, duration: 1.4});
  else el.scrollIntoView({behavior: RM ? 'auto' : 'smooth'});
});
addEventListener('scroll', () => $('#nav').classList.toggle('scrolled', scrollY > 8), {passive: true});

/* ---------- content ---------- */
$('#tiles').innerHTML = [
 ['BME688', 'Bosch gas sensor'], ['ESP32-S3', 'Espressif chip'], ['OpenPOM', 'Smell model'],
 ['MQ-3 · MQ-135', 'Extra gas sensors'], ['ADS1115', 'Analog reader'], ['Web Serial', 'Browser app, no install'],
 ['scikit-learn', 'Deeper analysis'], ['Colab', 'Free GPU, used once'], ['Three.js', 'This 3D model']]
  .map(([b, s], i) => `<div class="tile rv" style="--d:${(i % 3) * .06}s"><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('');

const STEPS = [
 ['Sniff', 'The fan pulls air from the sample jar across the sensors. Clean air first, then the sample.'],
 ['Read', 'Each sensor reacts a little differently. Their readings become 14 numbers, the scent’s fingerprint.'],
 ['Recognise', 'Your computer finds the learned fingerprint closest to this one. If none is close, it says so.'],
 ['Show', 'Your computer shows the scent’s name, its smell words, and how sure it is.']];
const NOTES = ['clean air, then sample', '14 numbers', 'closest match wins', 'name + smell words'];
$('#steps').innerHTML = STEPS.map(([t, d], i) => `<article class="st rv" style="--d:${i * .07}s"><svg class="ic" viewBox="0 0 64 56" aria-hidden="true"></svg><span class="note">${String(i + 1).padStart(2, '0')} · ${NOTES[i]}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></article>`).join('');

const USES = [
 ['Food freshness', 'Fish, meat and fruit give off different gases as they age. E-noses are studied for spotting spoilage and ripeness.', 'could try: <b>fresh vs. day-old banana</b>'],
 ['Coffee, tea and wine', 'Producers use aroma checks to catch off-batches and keep a blend consistent.', 'could try: <b>two coffee roasts</b>'],
 ['Perfume and flavour', 'Fragrance labs compare samples against a reference, the same match-the-fingerprint idea.', 'could try: <b>matching essential oils</b>'],
 ['Farming', 'Researchers test e-noses for crop disease, stored-grain quality and harvest timing.', 'could try: <b>herbs: basil, mint, rosemary</b>'],
 ['Air quality', 'Indoor and factory monitors track odours and volatile chemicals over time.', 'could try: <b>logging a room over a day</b>'],
 ['Health research', 'Breath analysis is an active research area, still far from routine use.', 'POM-1: <b>out of scope</b>, not a medical tool']];
const UICONS = [
 (rc, o) => [rc.ellipse(26, 34, 44, 22, o({fill: 'rgba(255,211,110,.5)', fillStyle: 'hachure', hachureGap: 4})), rc.curve([[50, 26], [58, 14], [62, 4]], o({stroke: AIR})), rc.curve([[58, 30], [66, 20], [70, 12]], o({stroke: AIR}))],
 (rc, o) => [rc.rectangle(10, 18, 34, 30, o()), rc.arc(46, 32, 16, 14, -Math.PI / 2, Math.PI / 2, false, o()), rc.curve([[20, 14], [16, 8], [22, 2]], o({stroke: AIR})), rc.curve([[32, 14], [28, 8], [34, 2]], o({stroke: AIR}))],
 (rc, o) => [rc.rectangle(18, 22, 30, 30, o({fill: 'rgba(231,166,255,.4)', fillStyle: 'hachure', hachureGap: 4})), rc.rectangle(26, 10, 14, 12, o()), rc.line(33, 4, 33, 10, o())],
 (rc, o) => [rc.line(36, 54, 36, 14, o()), rc.ellipse(26, 24, 22, 10, o({fill: 'rgba(159,220,124,.6)', fillStyle: 'solid'})), rc.ellipse(46, 34, 22, 10, o({fill: 'rgba(159,220,124,.6)', fillStyle: 'solid'})), rc.line(8, 54, 64, 54, o())],
 (rc, o) => [rc.curve([[4, 20], [20, 12], [36, 22], [56, 14]], o({stroke: AIR})), rc.curve([[4, 34], [22, 26], [38, 36], [62, 28]], o({stroke: AIR})), rc.curve([[4, 48], [20, 40], [36, 50], [56, 42]], o({stroke: AIR}))],
 (rc, o) => [rc.circle(30, 30, 40, o()), rc.line(22, 30, 38, 30, o({strokeWidth: 2})), rc.line(30, 22, 30, 38, o({strokeWidth: 2})), rc.line(6, 54, 56, 6, o({stroke: '#d9534f', strokeWidth: 1.6}))]];
$('#usegrid').innerHTML = USES.map(([t, d, tr], i) => `<article class="use rv" style="--d:${(i % 3) * .07}s"><svg class="ic" viewBox="0 0 72 56" aria-hidden="true"></svg><h3>${esc(t)}</h3><p>${esc(d)}</p><span class="try">${tr}</span></article>`).join('');

const FAQ = [
 ['What is OpenPOM?', 'An open-source version of the "Principal Odor Map", a model that learned from thousands of molecules how people describe their smell. POM-1 uses it to put words on the scents it learns.'],
 ['Does it work yet?', 'Not yet. This page is the concept and the build plan. The next step is to build it and measure how often it gets each scent right.'],
 ['What does it cost?', `About ${money(TOTAL)} for the seven bought parts, at single-unit prices before shipping. The case is 3D-printed and the lid is a piece of acrylic.`],
 ['What can it recognise?', 'Only the scents you teach it, such as orange, coffee, vanilla or mint. It is a learning project, not a safety device: never use it to detect gas leaks, smoke or spoiled food.'],
 ['Does it need a computer?', 'Yes. POM-1 has no screen: plug it in over USB-C and open the POM-1 app in Chrome or Edge. The app shows the live signals and the result, and learns new scents. Its demo mode works without the device.'],
 ['What do I need to build it?', 'A soldering iron, a 3D printer or a print service, a computer with Chrome or Edge, and a free Google Colab account for the one heavy step.'],
 ['Can I print the case?', 'Yes. Four PETG parts, no supports, about 160 g of filament on a 220 mm bed. The STL and STEP files, a drill template for the carrier and the strength, airflow and heat checks are in the GitHub repo, in the cad folder.'],
 ['Why three sensors?', 'One sensor alone confuses many smells. Three sensors that react differently give a richer fingerprint, so similar scents are easier to tell apart.']];
$('#qa').innerHTML = FAQ.map(([q, a], i) => `<div class="qi rv" style="--d:${i * .04}s"><details${i === 0 ? ' open' : ''}><summary>${esc(q)}<i aria-hidden="true"><svg width="12" height="12" viewBox="0 0 12 12"><path d="M6 1v10M1 6h10" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></i></summary><div class="ans">${esc(a)}</div></details></div>`).join('');

const bought = PARTS.filter((p) => p.price != null).sort((a, b) => b.price - a.price);
$('#bom').innerHTML = bought.map((p) => `<li><span>${esc(p.name)}</span><span>${money(p.price)}</span></li>`).join('') + `<li class="t"><span>Total, bought parts</span><span>${money(TOTAL)}</span></li>`;
const clock = () => { $('#clock').textContent = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}); };
clock(); setInterval(clock, 30000);

/* word-by-word headings */
document.querySelectorAll('h2.rv:not(.ht)').forEach((h) => {
  h.classList.add('wsplit'); let k = 0;
  const nodes = []; h.childNodes.forEach((n) => { if (n.nodeType === 3) nodes.push(n); else if (n.className && /mark-/.test(n.className)) n.childNodes.forEach((m) => { if (m.nodeType === 3) nodes.push(m); }); });
  nodes.forEach((n) => {
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach((t) => {
      if (!t) return;
      if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
      const w = document.createElement('span'); w.className = 'w';
      w.innerHTML = `<span style="--wd:${(k++ * .045).toFixed(3)}s">${esc(t)}</span>`; frag.appendChild(w);
    });
    n.replaceWith(frag);
  });
});

/* smell-word marquee */
const WORDS = [['citrus','#ffb36b'],['fruity','#ff8f8f'],['floral','#e7a6ff'],['woody','#c9a27a'],['mint','#7fd1a4'],['sweet','#ffd36e'],['vanilla','#eadcb2'],['smoky','#9aa0a6'],['earthy','#b8a07a'],['green','#9fdc7c'],['herbal','#86c99a'],['spicy','#ff9a6e'],['nutty','#d2a679'],['coffee','#a47551'],['roasted','#b5835a'],['musk','#c7b6d6'],['fresh','#1fe6f0'],['creamy','#f3e3c3'],['waxy','#e6dcc0'],['garlic','#d9d4a8']];
const chip = ([w, c]) => `<span><i style="--c:${c}"></i>${w}</span>`;
const half = Math.ceil(WORDS.length / 2);
$('#mq1').innerHTML = (WORDS.slice(0, half).map(chip).join('')).repeat(4);
$('#mq2').innerHTML = (WORDS.slice(half).map(chip).join('')).repeat(4);

const rvIO = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rvIO.unobserve(e.target); } }), {threshold: .12, rootMargin: '0px 0px -6% 0px'});
document.querySelectorAll('.rv').forEach((el) => rvIO.observe(el));

/* ---------- selection card ---------- */
let selected = null, selCable = null, api = null;
const root = document.documentElement;
const CAB = {'c-ads-bme':['Data cable','ADC → gas sensor'],'c-mq3':['Sensor cable','MQ-3 → board'],'c-mq135':['Sensor cable','MQ-135 → board'],'c-fan':['Fan cable','fan → board']};
function renderCard() {
  const c = $('#card');
  if (!selected && !selCable) { c.classList.remove('show'); c.innerHTML = ''; return; }
  let h;
  if (selCable) {
    const cb = CBYID[selCable]; const len = api && api.len ? api.len(selCable) : null;
    h = `<h3>${esc(CAB[cb.id][0])}</h3><div class="sub">${esc(cb.name)}${len ? ' · about ' + Math.round(len) + ' mm' : ''}</div><p>From ${esc(cb.from)} to ${esc(cb.to)}.</p><p class="soft">${cb.cores.length} wires: ${cb.cores.map(([n]) => esc(n)).join(', ')}</p>`;
  } else {
    const p = BYID[selected];
    h = `<h3>${esc(p.name)}</h3><div class="sub">${p.price == null ? (p.kind === 'printed' ? 'Printed' : 'Parts bin') : money(p.price)} · ${esc(p.mpn)}</div><p>${esc(p.role)}</p>${p.src ? `<p class="soft"><a href="${esc(p.src)}">See the listing on ${esc(p.srcName)}</a></p>` : ''}`;
  }
  c.innerHTML = h + `<button type="button" class="x" aria-label="Close part details"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg></button>`;
  c.classList.add('show');
  c.querySelector('.x').addEventListener('click', () => select(null));
}
function syncUI() { renderCard(); if (api) api.refresh(); }
function select(id) { if (id && !root.classList.contains('explore')) setExplore(true); selected = id; selCable = null; syncUI(); }
function selectCable(id) { selCable = id; selected = null; syncUI(); }

/* ---------- explore mode ---------- */
let lastFocus = null;
function setExplore(on) {
  if (on === root.classList.contains('explore')) return;
  root.classList.toggle('explore', on);
  if (on) { lastFocus = document.activeElement; if (lenis) lenis.stop(); $('#xclose').focus({preventScroll: true}); }
  else { selected = null; selCable = null; renderCard(); if (lenis) lenis.start(); if (lastFocus) lastFocus.focus({preventScroll: true}); }
  if (api) { api.setExplore(on); api.refresh(); }
}
document.querySelectorAll('[data-explore]').forEach((b) => b.addEventListener('click', () => setExplore(true)));
$('#xclose').addEventListener('click', () => setExplore(false));
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (selected || selCable) select(null); else setExplore(false); });

/* ---------- hand-drawn sketches (rough.js) ---------- */
const INK = '#121214', SOFT = '#8a8a93', AIR = '#0aa9b3';
const hasRough = !!window.rough;
const NS = 'http://www.w3.org/2000/svg';
function txt(svg, x, y, s, o = {}) {
  const t = document.createElementNS(NS, 'text'); t.setAttribute('x', x); t.setAttribute('y', y);
  t.setAttribute('font-family', 'Caveat, "Segoe Print", cursive'); t.setAttribute('font-size', o.size || 21); t.setAttribute('font-weight', o.w || 500);
  t.setAttribute('fill', o.c || INK); if (o.rot) t.setAttribute('transform', `rotate(${o.rot} ${x} ${y})`); if (o.anchor) t.setAttribute('text-anchor', o.anchor);
  t.textContent = s; t.dataset.step = curStep; t.classList.add('sk-t'); svg.appendChild(t); return t;
}
let skParts = [], curStep = 0;
function buildSketch() {
  const svg = $('#sk'); if (!hasRough || !svg) return;
  svg.innerHTML = ''; const rc = rough.svg(svg);
  const o = (x) => Object.assign({stroke: INK, strokeWidth: 1.4, roughness: 1.3, bowing: 1.2}, x || {});
  const add = (node, step) => { curStep = step; node.dataset.step = step; svg.appendChild(node); return node; };
  // 1 jar + scent
  add(rc.rectangle(34, 262, 92, 112, o({fill: 'rgba(31,230,240,.18)', fillStyle: 'hachure', hachureGap: 7, hachureAngle: -40})), 0);
  add(rc.rectangle(28, 246, 104, 18, o()), 0);
  [56, 80, 104].forEach((x, k) => add(rc.curve([[x, 238], [x - 8, 220], [x + 6, 204], [x - 4, 186]], o({stroke: AIR, strokeWidth: 1.6, roughness: 1.6})), 0));
  txt(svg, 36, 404, 'sample jar', {rot: -3});
  // 2 arrow to fan + fan
  add(rc.curve([[112, 180], [150, 150], [184, 168]], o({stroke: AIR, strokeWidth: 1.8})), 1);
  add(rc.linearPath([[172, 158], [186, 169], [170, 176]], o({stroke: AIR, strokeWidth: 1.8})), 1);
  add(rc.rectangle(192, 140, 70, 70, o()), 1);
  add(rc.circle(227, 175, 48, o()), 1);
  [[227, 175, 227, 154], [227, 175, 246, 186], [227, 175, 208, 186]].forEach(([a, b, c, d]) => add(rc.line(a, b, c, d, o({strokeWidth: 1.2})), 1));
  txt(svg, 188, 124, 'fan pulls air', {rot: -4});
  // 3 sensors
  add(rc.curve([[266, 175], [292, 182], [310, 200]], o({stroke: AIR, strokeWidth: 1.8})), 2);
  [[350, 120, 'BME688'], [362, 214, 'MQ-3'], [346, 304, 'MQ-135']].forEach(([x, y, n]) => {
    add(rc.circle(x, y, 44, o({fill: INK, fillStyle: 'cross-hatch', hachureGap: 6, fillWeight: .6})), 2);
    if (n === 'BME688') txt(svg, x, y - 30, n, {size: 19, c: SOFT, anchor: 'middle'}); else txt(svg, x - 28, y + 6, n, {size: 19, c: SOFT, anchor: 'end'});
  });
  txt(svg, 262, 372, '3 gas sensors', {rot: 2});
  // 4 fingerprint dots -> chip
  for (let i = 0; i < 14; i++) add(rc.circle(420 + (i % 7) * 14, 196 + Math.floor(i / 7) * 16 + Math.sin(i) * 3, 6, o({fill: i % 3 ? SOFT : AIR, fillStyle: 'solid', roughness: .6, strokeWidth: .8})), 3);
  txt(svg, 418, 182, '14 numbers', {size: 19, c: SOFT, rot: -3});
  add(rc.rectangle(424, 248, 84, 70, o()), 3);
  for (let k = 0; k < 4; k++) { add(rc.line(438 + k * 18, 240, 438 + k * 18, 248, o({strokeWidth: 1})), 3); add(rc.line(438 + k * 18, 318, 438 + k * 18, 326, o({strokeWidth: 1})), 3); }
  txt(svg, 466, 290, 'ESP32', {size: 20, anchor: 'middle'});
  txt(svg, 470, 352, 'reads + streams', {size: 19, c: SOFT, anchor: 'middle', rot: 2});
  // 5 laptop over USB
  add(rc.curve([[508, 284], [552, 250], [548, 176], [528, 132]], o({stroke: INK, strokeWidth: 2.2, roughness: 1.6})), 4);
  txt(svg, 540, 206, 'USB', {size: 18, c: SOFT, anchor: 'end'});
  add(rc.rectangle(392, 12, 156, 94, o({fill: 'rgba(18,18,20,.06)', fillStyle: 'solid'})), 4);
  add(rc.polygon([[382, 108], [558, 108], [572, 124], [368, 124]], o({fill: 'rgba(18,18,20,.04)', fillStyle: 'solid'})), 4);
  txt(svg, 470, 38, 'closest match:', {size: 16, c: SOFT, anchor: 'middle'});
  txt(svg, 470, 70, 'MINT', {size: 34, w: 600, anchor: 'middle'});
  txt(svg, 470, 94, 'minty · cool · fresh', {size: 17, c: SOFT, anchor: 'middle'});
  txt(svg, 470, 146, 'your computer (made-up example)', {size: 17, c: SOFT, anchor: 'middle', rot: -1});
  skParts = [...svg.querySelectorAll('path')].map((p) => { const L = p.getTotalLength ? p.getTotalLength() : 200; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; return {p, L, s: +p.closest('[data-step]').dataset.step}; });
  svg.querySelectorAll('.sk-t').forEach((t) => { t.style.opacity = 0; t.style.transition = 'opacity .6s'; });
}
let skDone = -1;
function drawSketch(H) {
  const svg = $('#sk'); if (!skParts.length) return;
  const r = svg.getBoundingClientRect(); if (r.top > H || r.bottom < 0) return;
  const prog = RM ? 1 : Math.max(0, Math.min(1, (H * .92 - r.top) / (r.height * .9)));
  if (Math.abs(prog - skDone) < .002) return; skDone = prog;
  skParts.forEach(({p, L, s}) => { const loc = Math.max(0, Math.min(1, prog * 5 - s)); p.style.strokeDashoffset = (L * (1 - loc)).toFixed(1); });
  svg.querySelectorAll('.sk-t').forEach((t) => { t.style.opacity = prog * 5 > +t.dataset.step + .6 ? 1 : 0; });
}
const ICONS = [
 (rc, o) => [rc.rectangle(8, 22, 22, 26, o({fill: 'rgba(31,230,240,.25)', fillStyle: 'hachure', hachureGap: 5})), rc.curve([[14, 18], [10, 10], [18, 4]], o({stroke: AIR})), rc.curve([[24, 18], [20, 10], [28, 4]], o({stroke: AIR})), rc.circle(48, 34, 22, o())],
 (rc, o) => [rc.linearPath([[4, 44], [16, 26], [28, 34], [40, 12], [58, 30]], o()), ...[16, 28, 40].map((x, k) => rc.circle(x, [26, 34, 12][k], 6, o({fill: AIR, fillStyle: 'solid', roughness: .5})))],
 (rc, o) => [rc.circle(14, 14, 10, o()), rc.circle(50, 16, 10, o()), rc.circle(30, 42, 12, o({fill: INK, fillStyle: 'solid'})), rc.line(30, 42, 50, 16, o({strokeWidth: 1})), rc.circle(30, 42, 30, o({stroke: AIR}))],
 (rc, o) => [rc.rectangle(4, 8, 54, 36, o()), rc.line(12, 20, 40, 20, o({strokeWidth: 2})), rc.line(12, 30, 30, 30, o({strokeWidth: 1}))]];
const SK = [
 ['.st, .once', {r: 1.1, fill: 'rgba(251,251,252,.9)'}],
 ['.tile', {r: 1.2, fill: 'rgba(251,251,252,.9)'}],
 ['.qa .qi', {r: 1, fill: 'rgba(251,251,252,.92)'}],
 ['.cta', {r: 1, fill: 'rgba(251,251,252,.92)', sw: 1.4}],
 ['.bom', {r: .8, fill: 'rgba(242,242,244,.9)', sw: 1}],
 ['.marq .ln span', {r: 1.4, fill: 'rgba(251,251,252,.92)', sw: 1.1}],
 ['.btn.ghost', {r: 1.2, sw: 1.2}],
 ['.chip', {r: 1.3, sw: .9}],
 ['.use', {r: 1.15, fill: 'rgba(251,251,252,.9)'}],
 ['.qa summary i', {shape: 'circle'}]];
let skSeed = 1;
function sketchOne(el, o) {
  let bd = el.querySelector(':scope > svg.bd');
  if (!bd) { bd = document.createElementNS(NS, 'svg'); bd.setAttribute('class', 'bd'); bd.setAttribute('aria-hidden', 'true'); el.insertBefore(bd, el.firstChild); el.classList.add('sk'); el._seed = skSeed++; }
  const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
  const op = el.closest('details') && el.closest('details').open ? 'o' : ''; if (el._sz === w + 'x' + h + op) return; el._sz = w + 'x' + h + op;
  bd.setAttribute('viewBox', `0 0 ${w} ${h}`); bd.innerHTML = '';
  const rc = rough.svg(bd), base = {stroke: INK, strokeWidth: o.sw || 1.2, roughness: o.r || 1.1, bowing: 1.4, seed: el._seed};
  if (o.shape === 'circle') {
    const open = el.closest('details') && el.closest('details').open;
    bd.appendChild(rc.circle(w / 2, h / 2, Math.min(w, h) - 2, Object.assign(base, {strokeWidth: 1.1, fill: open ? AIR : undefined, fillStyle: 'hachure', hachureGap: 3.5})));
  } else {
    bd.appendChild(rc.rectangle(2, 2, w - 4, h - 4, Object.assign(base, o.fill ? {fill: o.fill, fillStyle: 'solid'} : {})));
  }
}
const skRO = window.ResizeObserver ? new ResizeObserver((ents) => ents.forEach((e) => { const el = e.target; if (el._skO) sketchOne(el, el._skO); })) : null;
function buildCards() {
  if (!hasRough) return;
  SK.forEach(([sel, o]) => document.querySelectorAll(sel).forEach((el) => { if (!el._skO) { el._skO = o; if (skRO) skRO.observe(el); } el._sz = ''; sketchOne(el, o); }));
  document.querySelectorAll('.use').forEach((el, i) => {
    const ic = el.querySelector('svg.ic');
    if (ic && !ic.childNodes.length) { const rc2 = rough.svg(ic); const o = (x) => Object.assign({stroke: INK, strokeWidth: 1.3, roughness: 1.2, seed: 20 + i}, x || {}); UICONS[i](rc2, o).forEach((n) => ic.appendChild(n)); }
  });
  document.querySelectorAll('.st').forEach((el, i) => {
    const ic = el.querySelector('svg.ic');
    if (ic && !ic.childNodes.length) { const rc2 = rough.svg(ic); const o = (x) => Object.assign({stroke: INK, strokeWidth: 1.3, roughness: 1.2, seed: 3 + i}, x || {}); ICONS[i](rc2, o).forEach((n) => ic.appendChild(n)); }
  });
}
document.addEventListener('toggle', (e) => { const i = e.target.querySelector && e.target.querySelector('summary i'); if (i && i._skO) { i._sz = ''; sketchOne(i, i._skO); } }, true);
function notate() {
  if (!window.RoughNotation) return;
  const u = $('.mark-u'), c = $('.mark-c');
  const go = (el, type, color) => { const a = RoughNotation.annotate(el, {type, color, strokeWidth: 2, padding: type === 'circle' ? 8 : 2, animationDuration: RM ? 0 : 900, iterations: 1, multiline: true});
    new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { setTimeout(() => a.show(), 700); ob.disconnect(); } }, {threshold: 1}).observe(el); };
  if (u) go(u, 'underline', AIR); if (c) go(c, 'circle', AIR);
}
buildSketch(); buildCards(); notate();
let rbT; addEventListener('resize', () => { clearTimeout(rbT); rbT = setTimeout(buildCards, 150); });
if (document.fonts) document.fonts.ready.then(buildCards);

/* ---------- scroll choreography ---------- */
const KEYS = [
 ['#top',     {e: .6, yaw: 0,   shift: 0,    dim: 1,   tags: 1, down: .2}],
 ['#built',   {e: 0,  yaw: 1.1, shift: .3,   dim: .85, tags: 0, down: 0}],
 ['.marq-wrap',{e: .5, yaw: 1.9, shift: .3,  dim: .5,  tags: 0, down: 0}],
 ['#how',     {e: 1,  yaw: 2.6, shift: .32,  dim: .4,  tags: 0, down: 0}],
 ['.case',    {e: .35,yaw: 3.3, shift: -.3,  dim: .14, tags: 0, down: 0}],
 ['.steps',   {e: 0,  yaw: 4.0, shift: .28,  dim: .25,  tags: 0, down: 0}],
 ['#uses',    {e: .5, yaw: 4.5, shift: -.3,  dim: .3,  tags: 0, down: 0}],
 ['#faq',     {e: .85,yaw: 4.9, shift: .34,  dim: .6,  tags: 0, down: 0}],
 ['#build',   {e: 0,  yaw: 5.9, shift: -.32, dim: .55, tags: 0, down: 0}],
 ['footer',   {e: 1,  yaw: 6.8, shift: .3,   dim: .35,  tags: 0, down: 0}]];
let anchors = [];
const docTop = (el) => { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; };
function measure() { anchors = KEYS.map(([sel, v], i) => ({y: i === 0 ? 0 : Math.max(0, docTop($(sel)) - innerHeight * .55), v})); }
measure(); addEventListener('resize', measure); addEventListener('load', measure);
const sm = (t) => t * t * (3 - 2 * t);
function stateAt(y) {
  if (y <= anchors[0].y) return anchors[0].v;
  for (let i = 0; i < anchors.length - 1; i++) {
    const A = anchors[i], B = anchors[i + 1];
    if (y < B.y) { const t = sm((y - A.y) / Math.max(1, B.y - A.y)); const o = {}; for (const k in A.v) o[k] = A.v[k] + (B.v[k] - A.v[k]) * t; return o; }
  }
  return anchors[anchors.length - 1].v;
}
const heroT = $('#heroT'), HTS = [...document.querySelectorAll('.ht:not(#heroT)')], prog = $('#prog'), mq1 = $('#mq1'), mq2 = $('#mq2'), bg = $('#viewer');
let mx = 0, lastY = scrollY, vel = 0;
const narrow = () => innerWidth < 900;
function fx(now) {
  const y = lenis ? lenis.scroll : scrollY, H = innerHeight;
  const dy = y - lastY; lastY = y; vel += (dy - vel) * .1;
  if (!root.classList.contains('explore')) {
    const s = stateAt(y);
    if (api) api.scrub({e: s.e, yaw: s.yaw, shift: narrow() ? 0 : s.shift, down: s.down, tags: s.tags > .5 ? 1 : 0});
    bg.style.opacity = (narrow() ? Math.min(1, s.dim * .8 + (y < 50 ? .2 : 0)) : s.dim).toFixed(3);
  }
  if (!RM) {
    const hp = Math.min(1, y / (H * .9));
    heroT.style.transform = `translateY(${(y * .28).toFixed(1)}px) scale(${(1 - hp * .12).toFixed(4)})`;
    heroT.style.opacity = (1 - hp * 1.1).toFixed(3);
    heroT.style.backgroundPosition = `0 ${(y * .06).toFixed(1)}px`;
    HTS.forEach((el) => {
      const r = el.getBoundingClientRect(); if (r.bottom < -100 || r.top > H + 100) return;
      const c = (r.top + r.height / 2 - H / 2) / H;
      el.style.transform = `translateY(${(c * 70).toFixed(1)}px) scale(${(1 - Math.min(.12, Math.abs(c) * .14)).toFixed(4)})`;
      el.style.backgroundPosition = `0 ${(c * 40).toFixed(1)}px`;
    });
    drawSketch(H);
    mx += .35 + Math.min(14, Math.abs(vel) * .5);
    const w1 = mq1.scrollWidth / 4;
    mq1.style.transform = `translateX(${-(mx % w1).toFixed(1)}px)`;
    mq2.style.transform = `translateX(${(-w1 + (mx % w1)).toFixed(1)}px)`;
  }
  const max = document.documentElement.scrollHeight - H;
  prog.style.transform = `scaleX(${max > 0 ? (y / max).toFixed(4) : 0})`;
  requestAnimationFrame(fx);
}

/* ---------- 3D ---------- */
const viewer = $('#viewer');
if (!window.THREE || !THREE.OrbitControls || !THREE.RoundedBoxGeometry) {
  document.querySelectorAll('[data-explore]').forEach((b) => { b.hidden = true; });
} else {
  api = build3D();
  api.story({e: .6});
}
requestAnimationFrame(fx);
