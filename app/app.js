/* POM-1 browser app: Web Serial link, baseline + sniff control, in-browser nearest-centroid model.
   Serial protocol (115200 baud, one line per message):
     device -> app   "#POM1,<version>"                     hello
                     "S,<STATE>,<ms_left>"                 state: IDLE | BASELINE | PULSE | HOLD | FLUSH
                     "R,<ms>,<g1..g10>,<rs3>,<rs135>,<T>,<RH>"  raw reading once per heater cycle (ohms, ohms, ohms, degC, %RH)
     app -> device   "B<ms>"  baseline (fan on)   "N<pulse_ms>,<hold_ms>"  sniff   "F<ms>"  flush (fan on)   "X"  stop
*/
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NCH = 12, NF = 14;
const CH = [...Array(10)].map((_, i) => 'BME step ' + (i + 1)).concat(['MQ-3', 'MQ-135']);
const FEAT = CH.map((c) => 'ln(R/R0) ' + c).concat(['temperature', 'humidity']);
const LABELS = ['blank', 'coffee', 'orange', 'vanilla', 'mint'];
const T_REAL = {base: 60000, pulse: 1000, hold: 60000, flush: 120000};

/* ---------- storage that survives a missing localStorage ---------- */
const mem = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('pom1.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return k in mem ? mem[k] : d; } },
  set(k, v) { try { localStorage.setItem('pom1.' + k, JSON.stringify(v)); } catch (e) { mem[k] = v; } },
};
let sniffs = store.get('sniffs', []);
let model = store.get('model', null);
const DEFAULT_WORDS = 'blank: clean air\ncoffee: roasted, nutty, bitter\norange: citrus, fresh, sweet\nvanilla: sweet, creamy, balsamic\nmint: minty, cool, herbal';
$('#words').value = store.get('words', DEFAULT_WORDS);
$('#words').addEventListener('input', () => store.set('words', $('#words').value));
const wordsFor = (lab) => { const m = $('#words').value.split('\n').map((l) => l.split(':')).find(([k]) => k.trim().toLowerCase() === lab); return m ? m.slice(1).join(':').trim() : ''; };

/* ---------- hand-drawn card borders ---------- */
const NS = 'http://www.w3.org/2000/svg'; let seed = 1;
function sketch(el) {
  if (!window.rough) return;
  let bd = el.querySelector(':scope > svg.bd');
  if (!bd) { bd = document.createElementNS(NS, 'svg'); bd.setAttribute('class', 'bd'); bd.setAttribute('aria-hidden', 'true'); el.insertBefore(bd, el.firstChild); el._seed = seed++; }
  const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h || el._sz === w + 'x' + h) return; el._sz = w + 'x' + h;
  bd.setAttribute('viewBox', `0 0 ${w} ${h}`); bd.innerHTML = '';
  const fill = el.classList.contains('card') ? 'rgba(251,251,252,.95)' : undefined;
  bd.appendChild(rough.svg(bd).rectangle(2, 2, w - 4, h - 4, {stroke: '#121214', strokeWidth: 1.15, roughness: 1.05, bowing: 1.3, seed: el._seed, fill, fillStyle: 'solid'}));
}
const ro = new ResizeObserver((es) => es.forEach((e) => sketch(e.target)));
document.querySelectorAll('[data-sk]').forEach((el) => ro.observe(el));

/* ---------- state ---------- */
let link = null;               // {send(cmd)}
let speed = 1;                 // demo runs faster
let dev = {state: 'IDLE', until: 0, total: 1};
let raws = [];                 // [{t, r:[12], T, RH}]
let baseRaws = [], holdRaws = [], baseline = null, lastX = null, lastState = 'IDLE';

function setConn(kind, text) { const p = $('#conn'); p.className = 'pill ' + (kind || ''); p.querySelector('span').textContent = text; }
function enable(on) { ['#bBase', '#bSniff', '#bFlush'].forEach((s) => { $(s).disabled = !on; }); }
function hint(t) { $('#hint').textContent = t; }

/* ---------- incoming lines ---------- */
function onLine(line) {
  line = line.trim(); if (!line) return;
  const p = line.split(',');
  if (p[0] === '#POM1') { hint('Connected. Record a clean-air baseline first.'); return; }
  if (p[0] === 'S') {
    const st = p[1], left = +p[2] || 0;
    dev = {state: st, until: performance.now() + left / speed, total: Math.max(1, left / speed)};
    if (st === 'BASELINE' && lastState !== 'BASELINE') baseRaws = [];
    if (st === 'HOLD' && lastState !== 'HOLD') holdRaws = [];
    if (st === 'IDLE' && lastState === 'BASELINE') finishBaseline();
    if (st === 'IDLE' && lastState === 'HOLD') finishSniff();
    lastState = st; $('#st').textContent = st; return;
  }
  if (p[0] === 'R' && p.length >= 16) {
    const v = p.slice(2).map(Number); if (v.some((x) => !isFinite(x))) return;
    const rec = {t: performance.now(), r: v.slice(0, NCH), T: v[12], RH: v[13]};
    raws.push(rec); if (raws.length > 400) raws.shift();
    if (dev.state === 'BASELINE') baseRaws.push(rec);
    if (dev.state === 'HOLD') holdRaws.push(rec);
    $('#env').textContent = `Temperature ${rec.T.toFixed(1)} °C, humidity ${rec.RH.toFixed(0)} % (inside the case: reads high)`;
  }
}
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function finishBaseline() {
  if (baseRaws.length < 3) { hint('Baseline too short: try again.'); return; }
  baseline = [...Array(NCH)].map((_, i) => median(baseRaws.map((r) => r.r[i])));
  hint('Baseline saved. Put a jar under POM-1 and press Sniff.');
}
function finishSniff() {
  if (!baseline) { hint('No baseline yet: press Baseline with no jar first.'); return; }
  const last = holdRaws.slice(-3); if (!last.length) { hint('No readings during the hold.'); return; }
  const mean = (f) => last.reduce((s, r) => s + f(r), 0) / last.length;
  lastX = [...Array(NCH)].map((_, i) => Math.log(mean((r) => r.r[i]) / baseline[i])).concat([mean((r) => r.T), mean((r) => r.RH)]);
  $('#bSave').disabled = false; drawFP(); showResult(classify(lastX));
  hint('Sniff done. Save it with the right label to teach, then Flush.');
}

/* ---------- model: standardise, nearest centroid, reject ---------- */
function classify(x) {
  if (!model) return null;
  const z = x.map((v, j) => (v - model.mu[j]) / model.sd[j]);
  const d = model.labels.map((_, k) => Math.sqrt(model.c[k].reduce((s, c, j) => s + (z[j] - c) ** 2, 0)));
  const k = d.indexOf(Math.min(...d));
  const w = d.map((di) => Math.exp(-(di * di - d[k] * d[k]) / 2)), p = w[k] / w.reduce((a, b) => a + b, 0);
  return {label: model.labels[k], d: d[k], p, unsure: model.tau != null && isFinite(model.tau) && d[k] > model.tau};
}
function fit(rows) {
  const labs = [...new Set(rows.map((r) => r.label))].sort();
  const mu = [...Array(NF)].map((_, j) => rows.reduce((s, r) => s + r.x[j], 0) / rows.length);
  const sd = mu.map((m, j) => Math.sqrt(rows.reduce((s, r) => s + (r.x[j] - m) ** 2, 0) / Math.max(1, rows.length - 1)) || 1);
  const zs = rows.map((r) => r.x.map((v, j) => (v - mu[j]) / sd[j]));
  const c = labs.map((l) => { const zz = zs.filter((_, i) => rows[i].label === l); return [...Array(NF)].map((_, j) => zz.reduce((s, z) => s + z[j], 0) / zz.length); });
  // leave-one-out distance of each sniff to its own scent's centroid (needs >= 2 sniffs of that scent)
  const own = [];
  zs.forEach((z, i) => { const l = rows[i].label, idx = zs.map((_, q) => q).filter((q) => q !== i && rows[q].label === l); if (!idx.length) return;
    const cl = [...Array(NF)].map((_, j) => idx.reduce((s, q) => s + zs[q][j], 0) / idx.length); own.push(Math.sqrt(cl.reduce((s, cc, j) => s + (z[j] - cc) ** 2, 0))); });
  own.sort((a, b) => a - b);
  const tau = own.length >= 3 ? own[Math.min(own.length - 1, Math.floor(own.length * .95))] : Infinity;
  return {labels: labs, mu, sd, c, tau, n: rows.length, trained: new Date().toISOString()};
}
function train() {
  const labs = new Set(sniffs.map((s) => s.label));
  if (labs.size < 2) { $('#trainMsg').textContent = 'Save sniffs of at least two different jars first.'; return; }
  model = fit(sniffs); store.set('model', model);
  const sessions = [...new Set(sniffs.map((s) => s.session))];
  let msg = `Trained on ${sniffs.length} sniffs, ${labs.size} scents. ` + (isFinite(model.tau) ? `Not-sure threshold τ = ${model.tau.toFixed(2)}.` : 'Save at least 2 sniffs per scent to switch on “not sure”.');
  if (sessions.length >= 2) {
    let ok = 0, n = 0; const cm = {};
    sessions.forEach((g) => {
      const tr = sniffs.filter((s) => s.session !== g), te = sniffs.filter((s) => s.session === g);
      if (new Set(tr.map((s) => s.label)).size < 2) return;
      const m = fit(tr), keep = model; model = m;
      te.forEach((s) => { const r = classify(s.x); const pred = r.unsure ? 'not sure' : r.label; cm[s.label + '|' + pred] = (cm[s.label + '|' + pred] || 0) + 1; n++; if (pred === s.label) ok++; });
      model = keep;
    });
    if (n) {
      const p = ok / n, z = 1.96, den = 1 + z * z / n, ctr = (p + z * z / (2 * n)) / den, half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den;
      msg += ` Tested on unseen sessions: ${(p * 100).toFixed(0)} % correct (95 % CI ${(Math.max(0, ctr - half) * 100).toFixed(0)}–${(Math.min(1, ctr + half) * 100).toFixed(0)} %, n = ${n}; chance ≈ ${(100 / labs.size).toFixed(0)} %).`;
      const L = [...labs].sort(), P = L.concat(['not sure']);
      $('#cm').innerHTML = `<p class="small" style="margin:0 0 4px">Rows: true jar · columns: answer</p><table class="cm"><tr><th></th>${P.map((x) => `<th>${esc(x)}</th>`).join('')}</tr>${L.map((t) => `<tr><th>${esc(t)}</th>${P.map((q) => `<td class="${t === q ? 'hit' : ''}">${cm[t + '|' + q] || ''}</td>`).join('')}</tr>`).join('')}</table>`;
    }
  } else { msg += ' Record a second session (another day) to measure real accuracy.'; $('#cm').innerHTML = ''; }
  $('#trainMsg').textContent = msg;
  if (lastX) showResult(classify(lastX));
}

/* ---------- UI: result, counts ---------- */
function showResult(r) {
  if (!r) { $('#rName').textContent = '—'; $('#rWords').textContent = ''; $('#rBar').style.width = '0'; $('#rMeta').textContent = 'No model yet: save a few labelled sniffs and press Train.'; return; }
  $('#rK').textContent = 'result';
  $('#rName').textContent = r.unsure ? 'Not sure' : r.label[0].toUpperCase() + r.label.slice(1);
  $('#rWords').textContent = r.unsure ? 'not close to anything it was taught' : wordsFor(r.label) + ($('#words').value === DEFAULT_WORDS && wordsFor(r.label) ? ' (example words)' : '');
  $('#rBar').style.width = (r.unsure ? 0 : r.p * 100).toFixed(0) + '%';
  $('#rMeta').textContent = `distance ${r.d.toFixed(2)}` + (isFinite(model.tau) ? ` (threshold ${model.tau.toFixed(2)})` : ' (no threshold yet)') + (r.unsure ? '' : ` · score ${(r.p * 100).toFixed(0)} %`);
}
function counts() {
  const ses = [...new Set(sniffs.map((s) => s.session))].sort(), labs = [...new Set(sniffs.map((s) => s.label).concat(LABELS))];
  $('#counts').innerHTML = sniffs.length ? `<tr><th>Saved</th>${ses.map((s) => `<th class="n">${esc(s)}</th>`).join('')}<th class="n">total</th></tr>` + labs.filter((l) => sniffs.some((s) => s.label === l)).map((l) => `<tr><td>${esc(l)}</td>${ses.map((g) => `<td class="n">${sniffs.filter((s) => s.label === l && s.session === g).length}</td>`).join('')}<td class="n">${sniffs.filter((s) => s.label === l).length}</td></tr>`).join('') : '<tr><td class="small">No saved sniffs yet.</td></tr>';
  $('#bTrain').disabled = sniffs.length < 4;
}
$('#label').innerHTML = LABELS.map((l) => `<option>${l}</option>`).join('') + '<option value="__new">other…</option>';
$('#label').addEventListener('change', () => { if ($('#label').value !== '__new') return; const n = (prompt('Name of the new scent') || '').trim().toLowerCase().replace(/[^a-z0-9 -]/g, ''); if (n) { const o = new Option(n, n); $('#label').add(o, $('#label').options.length - 1); $('#label').value = n; } else $('#label').value = LABELS[0]; });
$('#bSave').addEventListener('click', () => {
  if (!lastX) return; sniffs.push({t: new Date().toISOString(), session: $('#session').value.trim() || 'S1', label: $('#label').value, x: lastX.map((v) => +v.toFixed(5))});
  store.set('sniffs', sniffs); $('#bSave').disabled = true; counts(); hint('Saved. Flush, then sniff the next jar.');
});
$('#bTrain').addEventListener('click', train);
$('#bClear').addEventListener('click', () => { if (confirm('Delete all saved sniffs on this computer?')) { sniffs = []; store.set('sniffs', sniffs); counts(); } });
const download = (name, text, type) => { const a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(new Blob([text], {type})), download: name}); document.body.appendChild(a); a.click(); a.remove(); };
$('#bCsv').addEventListener('click', () => download('pom1_sniffs.csv', ['time,session,label,' + FEAT.join(',')].concat(sniffs.map((s) => [s.t, s.session, s.label].concat(s.x).join(','))).join('\n'), 'text/csv'));
$('#bModel').addEventListener('click', () => { if (!model) { $('#trainMsg').textContent = 'Train a model first.'; return; } download('pom1_model.json', JSON.stringify(Object.assign({features: FEAT, words: $('#words').value}, model), null, 1), 'application/json'); });
$('#fModel').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; try { const m = JSON.parse(await f.text()); if (!m.mu || !m.c) throw 0; model = m; store.set('model', m); if (m.words) { $('#words').value = m.words; store.set('words', m.words); } $('#trainMsg').textContent = `Model loaded: ${m.labels.join(', ')}.`; } catch (err) { $('#trainMsg').textContent = 'That file is not a POM-1 model.'; } });

/* ---------- buttons -> device ---------- */
$('#bBase').addEventListener('click', () => { if (!link) return; link.send('B' + T_REAL.base); hint('Recording clean air: keep jars away from the intake.'); });
$('#bSniff').addEventListener('click', () => { if (!baseline) { hint('Record a clean-air baseline first (no jar).'); return; } if (!link) return; link.send(`N${T_REAL.pulse},${T_REAL.hold}`); $('#bSave').disabled = true; hint('Sniffing: a 1 s fan pulse, then a 60 s hold with the fan off.'); });
$('#bFlush').addEventListener('click', () => { if (!link) return; link.send('F' + T_REAL.flush); hint('Flushing with room air until the signals return to the baseline.'); });

/* ---------- Web Serial ---------- */
$('#bConnect').addEventListener('click', async () => {
  if (!('serial' in navigator)) { hint('This browser has no Web Serial. Use Chrome or Edge on a computer, or try Demo mode.'); return; }
  try {
    stopDemo();
    const port = await navigator.serial.requestPort();
    await port.open({baudRate: 115200});
    const enc = new TextEncoderStream(); enc.readable.pipeTo(port.writable); const writer = enc.writable.getWriter();
    const dec = new TextDecoderStream(); port.readable.pipeTo(dec.writable); const reader = dec.readable.getReader();
    link = {send: (c) => writer.write(c + '\n')}; speed = 1;
    setConn('on', 'POM-1 connected'); enable(true); hint('Connected. Record a clean-air baseline first (no jar).');
    let buf = '';
    for (;;) { const {value, done} = await reader.read(); if (done) break; buf += value; let i; while ((i = buf.indexOf('\n')) >= 0) { onLine(buf.slice(0, i)); buf = buf.slice(i + 1); } }
  } catch (e) { if (e && e.name !== 'NotFoundError') hint('Could not open the port: ' + (e.message || e)); }
  finally { if (link && !link.demo) { link = null; setConn('', 'Not connected'); enable(false); } }
});

/* ---------- demo device (simulated, labelled as such) ---------- */
const SIG = { // ln(R/R0) at full exposure, made-up signatures for the demo only
  blank: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  coffee: [-.15, -.3, -.55, -.8, -.9, -.85, -.7, -.5, -.35, -.25, -.12, -.45],
  orange: [-.9, -1.1, -1.0, -.8, -.55, -.4, -.3, -.2, -.15, -.1, -.2, -.25],
  vanilla: [-.1, -.15, -.25, -.35, -.4, -.45, -.4, -.35, -.3, -.25, -.08, -.18],
  mint: [-.2, -.3, -.4, -.55, -.7, -.85, -.95, -.9, -.8, -.7, -.3, -.2]};
let demo = null;
function rnd() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function startDemo() {
  const R0 = [...Array(10)].map((_, i) => 6e4 * Math.exp(i * .25)).concat([8e4, 3e4]);
  demo = {R0, drift: 1, exp: 0, st: 'IDLE', end: 0, timer: null, q: [], pulse: 0};
  speed = 10; link = {demo: true, send: (c) => demoCmd(c)};
  const tick = () => {
    const now = performance.now(), jar = $('#demoJar').value;
    if (demo.st !== 'IDLE' && now >= demo.end) { const n = demo.q.shift(); if (n) demoState(n[0], n[1]); else demoState('IDLE', 0); }
    const target = demo.st === 'PULSE' || demo.st === 'HOLD' ? 1 : 0;
    const rate = demo.st === 'PULSE' ? .5 : demo.st === 'HOLD' ? .004 : demo.st === 'FLUSH' || demo.st === 'BASELINE' ? .08 : .01;
    demo.exp += (target * (demo.st === 'HOLD' || demo.st === 'PULSE' ? demo.pulse : 0) - demo.exp) * rate;
    demo.drift *= 1 + rnd() * .0004;
    const sig = SIG[jar] || SIG.blank;
    const r = demo.R0.map((r0, i) => r0 * demo.drift * Math.exp(sig[i] * demo.exp + rnd() * .012));
    onLine(['R', Math.round(now), ...r.map((v) => v.toFixed(0)), (27.5 + rnd() * .1).toFixed(2), (31 + rnd() * .3).toFixed(1)].join(','));
  };
  demo.timer = setInterval(tick, 110);
  setConn('demo', 'Demo (simulated)'); enable(true); $('#demoBox').hidden = false; $('#bDemo').setAttribute('aria-pressed', 'true');
  onLine('#POM1,demo'); hint('Demo: press Baseline with “nothing” selected, then choose a jar and press Sniff.');
}
function demoState(st, ms) { demo.st = st; demo.end = performance.now() + ms / speed; onLine(`S,${st},${ms}`); if (st === 'PULSE') demo.pulse = $('#demoJar').value === 'nothing' ? 0 : .55 + Math.random() * .1; }
function demoCmd(c) {
  if (c[0] === 'B') { demo.q = []; demoState('BASELINE', +c.slice(1)); }
  if (c[0] === 'N') { const [p, h] = c.slice(1).split(',').map(Number); demo.q = [['HOLD', h]]; demoState('PULSE', p); }
  if (c[0] === 'F') { demo.q = []; demoState('FLUSH', +c.slice(1)); }
  if (c[0] === 'X') { demo.q = []; demoState('IDLE', 0); }
}
function stopDemo() { if (!demo) return; clearInterval(demo.timer); demo = null; link = null; $('#demoBox').hidden = true; $('#bDemo').setAttribute('aria-pressed', 'false'); setConn('', 'Not connected'); enable(false); }
$('#demoJar').innerHTML = ['nothing'].concat(LABELS.slice(1), ['cinnamon (never taught)']).map((l) => `<option value="${l.split(' ')[0]}">${l}</option>`).join('');
SIG.cinnamon = [-.5, -.6, -.7, -.6, -.5, -.35, -.25, -.2, -.15, -.1, -.4, -.6];
$('#bDemo').addEventListener('click', () => { if (demo) stopDemo(); else startDemo(); });

/* ---------- charts ---------- */
function prep(cv) { const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv._h; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.height = h + 'px'; } const x = cv.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); return [x, w, h]; }
const fpCv = $('#fp'); fpCv._h = 150; $('#chart')._h = 260;
function drawChart() {
  const cv = $('#chart'); const [x, w, h] = prep(cv);
  x.clearRect(0, 0, w, h);
  const ref = baseline || (raws[0] && raws[0].r);
  x.strokeStyle = 'rgba(18,18,20,.12)'; x.lineWidth = 1; x.font = '11px Inter, sans-serif'; x.fillStyle = '#8a8a93';
  const Y = (v) => h / 2 - v * (h / 2.6);
  [-1, -.5, 0, .5].forEach((v) => { x.beginPath(); x.moveTo(30, Y(v)); x.lineTo(w, Y(v)); x.stroke(); x.fillText(v.toFixed(1), 0, Y(v) + 4); });
  if (!ref || raws.length < 2) { x.fillText('waiting for data…', 36, h / 2 - 8); return; }
  const n = raws.length, X = (i) => 30 + (i / 399) * (w - 34);
  for (let c = 0; c < NCH; c++) {
    x.beginPath(); x.lineWidth = c < 10 ? 1.1 : 2;
    x.strokeStyle = c === 10 ? '#ff8a3d' : c === 11 ? '#0aa9b3' : `rgba(18,18,20,${.25 + c * .06})`;
    raws.forEach((r, i) => { const v = Math.log(r.r[c] / ref[c]); const px = X(i + 400 - n), py = Y(Math.max(-1.3, Math.min(.7, v))); i ? x.lineTo(px, py) : x.moveTo(px, py); });
    x.stroke();
  }
}
function drawFP() {
  const [x, w, h] = prep(fpCv); x.clearRect(0, 0, w, h);
  if (!lastX) { x.fillStyle = '#8a8a93'; x.font = '12px Inter, sans-serif'; x.fillText('no sniff yet', 6, h / 2); return; }
  const bw = (w - 8) / NCH, Y0 = h * .35, k = h * .5;
  x.strokeStyle = 'rgba(18,18,20,.25)'; x.beginPath(); x.moveTo(0, Y0); x.lineTo(w, Y0); x.stroke();
  for (let c = 0; c < NCH; c++) {
    const v = Math.max(-1.3, Math.min(.5, lastX[c])); x.fillStyle = c === 10 ? '#ff8a3d' : c === 11 ? '#0aa9b3' : '#121214';
    x.fillRect(4 + c * bw + 2, Math.min(Y0, Y0 - v * k), bw - 4, Math.abs(v * k));
  }
  x.fillStyle = '#8a8a93'; x.font = '10px Inter, sans-serif'; x.fillText('BME 1 … 10', 6, h - 6); x.fillText('MQ-3  MQ-135', w - 78, h - 6);
}
function loop() {
  drawChart();
  if (dev.state !== 'IDLE') { const left = Math.max(0, dev.until - performance.now()); $('#stT').textContent = (left * speed / 1000).toFixed(0) + ' s left' + (speed > 1 ? ' (demo 10×)' : ''); $('#stP').style.width = (100 * (1 - left / dev.total)).toFixed(1) + '%'; }
  else { $('#stT').textContent = ''; $('#stP').style.width = '0'; }
  requestAnimationFrame(loop);
}
counts(); drawFP(); showResult(model && lastX ? classify(lastX) : null); requestAnimationFrame(loop);
if (model) $('#trainMsg').textContent = `Model loaded from this computer: ${model.labels.join(', ')} (${model.n} sniffs).`;
