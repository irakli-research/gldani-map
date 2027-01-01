// Trial page (branch webgpu-trial): one test model of the district, drawn by today's foundation and by WebGPU, with the sun's
// shadow found by rays in both. It measures what a picture costs in each, so that the choice of a new engine rests on numbers.
import { PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), stage = $('stage'), state = $('state'), say = (t) => { state.textContent = t; };
const S = { engine: q.get('e') === 'gpu' ? 'gpu' : 'gl', rt: q.get('rt') !== '0', view: null, busy: false }, sun = new Vector3();
/** Where the eye stands: what it looks at, how far, from which side, how steeply */
const VIEWS = [{ name: 'Whole district from above', at: [150, 180], dist: 2700, az: 200, el: 42 }, { name: 'One microdistrict', at: [-190, 120], dist: 430, az: 250, el: 27 }, { name: 'Between the blocks', at: [-150, 124], dist: 95, az: 270, el: 11 }];
const P = new PerspectiveCamera(42, 1, 1.5, 30000); P.up.set(0, 0, 1); const ctl = new OrbitControls(P, stage); ctl.maxPolarAngle = Math.PI * 0.497; ctl.minDistance = 8; ctl.maxDistance = 9000; ctl.zoomToCursor = true;
let M, zs = [0, 0, 0];
const pose = (i) => { const v = VIEWS[i], a = (v.az * Math.PI) / 180, e = (v.el * Math.PI) / 180, z = zs[i]; ctl.target.set(v.at[0], v.at[1], z); P.position.set(v.at[0] + Math.cos(a) * Math.cos(e) * v.dist, v.at[1] + Math.sin(a) * Math.cos(e) * v.dist, z + Math.sin(e) * v.dist); ctl.update(); };
/** The sun's way over a July day, from rising in the north-east to setting in the north-west */
const day = (t) => { const h = 5.6 + t * 14.8, w = ((h - 13) / 12) * Math.PI, lat = 0.728, dec = 0.38, el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(w)), az = Math.atan2(-Math.sin(w), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(w)); sun.set(Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el)).normalize(); return h; };
let hour = day($('sun').value / 1000);

// ---- the two foundations; only one holds graphics memory at a time
let view = null, canvas = null, calls = 0;
async function use(engine) {
  view?.dispose(); canvas?.remove(); view = null; canvas = document.createElement('canvas'); stage.append(canvas);
  const { makeGL } = engine === 'gl' ? await import('./gl.js') : {}, { makeGPU } = engine === 'gpu' ? await import('./gpu.js') : {}; view = await (engine === 'gl' ? makeGL(canvas, M) : makeGPU(canvas, M)); S.engine = engine; fit(); mark();
}
const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; P.aspect = w / h; P.updateProjectionMatrix(); view?.size(w, h, Math.min(devicePixelRatio || 1, 2)); };
addEventListener('resize', fit);
const mark = () => { $('e-gl').setAttribute('aria-pressed', S.engine === 'gl'); $('e-gpu').setAttribute('aria-pressed', S.engine === 'gpu'); $('rt-0').setAttribute('aria-pressed', !S.rt); $('rt-1').setAttribute('aria-pressed', S.rt); };
const lock = (b) => { S.busy = b; for (const id of ['e-gl', 'e-gpu', 'rt-0', 'rt-1', 'go']) $(id).disabled = b; };
const swap = async (engine) => { if (S.busy || engine === S.engine) return; lock(true); say('Starting…'); try { await use(engine); say(''); } catch (e) { say(String(e.message || e)); try { await use('gl'); } catch {} } lock(false); };
$('e-gl').onclick = () => swap('gl'); $('e-gpu').onclick = () => swap('gpu'); $('rt-0').onclick = () => { S.rt = false; mark(); }; $('rt-1').onclick = () => { S.rt = true; mark(); };
$('sun').oninput = (e) => { hour = day(e.target.value / 1000); };

// ---- drawing
let last = 0, mean = 16.7, grab = null;
const frame = (t) => {
  requestAnimationFrame(frame); if (!view || S.busy) return; const dt = t - last; last = t; ctl.update(); P.updateMatrixWorld();
  calls = view.render(P, sun, S.rt); if (grab) { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); grab(c.toDataURL('image/png')); grab = null; }
  { mean += (Math.min(dt, 500) - mean) * 0.08; const [w, h] = view.pixels(); $('read').textContent = `${view.name}  ·  ${(1000 / mean).toFixed(0)} pictures a second  ·  ${calls} draw calls  ·  ${w}×${h}  ·  ${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`; }
};
const idle = () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => ok(); c.port2.postMessage(0); });
/** Draws k pictures one after another and waits until the card has finished them all. Returns [all the time, the script's part], per picture */
async function burst(k) { const a = performance.now(); for (let i = 0; i < k; i++) calls = view.render(P, sun, S.rt); const b = performance.now(); await view.finish(); return [(performance.now() - a) / k, (b - a) / k]; }
/** What one picture costs: as many pictures in a row as fill a quarter of a second, three times, and the middle result */
async function cost() {
  P.updateMatrixWorld(); await burst(2); await idle(); let k = 1, t = (await burst(1))[0]; while (t * k < 250 && k < 2048) { k *= 2; t = (await burst(k))[0]; await idle(); }
  const runs = []; for (let i = 0; i < 3; i++) { runs.push(await burst(k)); await idle(); } runs.sort((x, y) => x[0] - y[0]); return { each: runs[1][0], cpu: runs[1][1], k };
}
async function measure() {
  if (S.busy) return; lock(true); const keep = { engine: S.engine, rt: S.rt, pos: P.position.clone(), tgt: ctl.target.clone() }, rows = [], cards = {}, note = []; let size = [0, 0]; $('out').style.display = 'none'; $('sun').value = 330; hour = day(0.33);
  for (const engine of ['gl', 'gpu']) {
    try { say(`Starting ${engine === 'gl' ? 'today’s foundation' : 'the new foundation'}…`); await use(engine); } catch (e) { note.push(`${engine === 'gl' ? 'WebGL 2' : 'WebGPU'} did not start: ${e.message || e}`); continue; }
    cards[view.name] = view.card; size = view.pixels();
    for (let i = 0; i < VIEWS.length; i++) for (const rt of [false, true]) { pose(i); S.rt = rt; mark(); say(`Measuring: ${view.name}, ${VIEWS[i].name.toLowerCase()}, ${rt ? 'ray-traced shadows' : 'no shadows'}…`); const c = await cost(); rows.push({ engine: view.name, view: VIEWS[i].name, rt, calls, ...c }); }
  }
  await use(keep.engine).catch(() => use('gl')); S.rt = keep.rt; mark(); P.position.copy(keep.pos); ctl.target.copy(keep.tgt); ctl.update(); show(rows, cards, size, note); window.result = { rows, cards, size, note }; say('Done. Please send a screenshot of the table.'); lock(false);
}
function show(rows, cards, size, note) {
  const f = (v) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)), out = $('out'); out.textContent = ''; const h = document.createElement('h2'); h.textContent = 'Cost of one picture, in thousandths of a second'; const t = document.createElement('table'), add = (cells, tag = 'td') => { const r = t.insertRow(); for (const c of cells) { const e = document.createElement(tag); e.textContent = c; r.append(e); } };
  add(['View', 'Foundation', 'No shadows', 'Ray-traced', 'Script part', 'Draw calls'], 'th');
  for (const v of VIEWS) for (const e of ['WebGL 2', 'WebGPU']) { const a = rows.find((r) => r.view === v.name && r.engine === e && !r.rt), b = rows.find((r) => r.view === v.name && r.engine === e && r.rt); if (a && b) add([v.name, e, f(a.each), f(b.each), `${f(a.cpu)} / ${f(b.cpu)}`, a.calls]); }
  const s = document.createElement('small'); s.textContent = [`Picture: ${size[0]}×${size[1]} pixels. Model: ${(M.triangles / 1e6).toFixed(1)} million triangles. A smooth map needs a picture in under 16.7 (60 a second).`, ...Object.entries(cards).map(([k, v]) => `${k} runs on: ${v}`), ...note, navigator.userAgent.replace(/^.*?(Chrome\/[\d.]+).*$/, '$1')].join('\n'); out.append(h, t, s); out.style.display = 'block';
}
$('go').onclick = measure;

// ---- start
lock(true); mark();
const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
w.onmessage = async ({ data }) => {
  if (data.step) return say(`${data.step}…`); w.terminate(); if (data.error) return say(data.error);
  M = data.done; zs = M.heights; window.M = { triangles: M.triangles, pieces: M.list.length, shapes: M.n }; say('Starting…'); pose(+(q.get('view') ?? 1));
  try { await use(S.engine); } catch (e) { say(String(e.message || e)); if (S.engine !== 'gl') await use('gl'); else return; }
  if (state.textContent === 'Starting…') say(''); lock(false); requestAnimationFrame(frame); window.ready = true; window.trial = { S, measure, pose, cost, grab: () => new Promise((ok) => { grab = ok; }), day: (t) => { hour = day(t); } }; if (q.has('run')) measure();
};
w.onerror = (e) => say(e.message || 'The district could not be built');
w.postMessage({ base: new URL('./data/', document.baseURI).href, cells: +(q.get('cells') ?? 20), at: VIEWS.map((v) => v.at) });
