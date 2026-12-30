// How much a moving view costs: node tests/smooth.mjs [url] [WxH] [quality]
// Start the app first (npx vite --port 5199 --strictPort). The script lets three places rest, then turns, slides and zooms there, and counts for every
// picture what went to the graphics card. It fails when a picture needs more draw calls than the budget below, when a moving picture redraws more
// than one shadow map, or when one picture takes many times as long as its neighbours (a shader built or a model made in the middle of a movement).
// WX=rain or WX=snow does the same on a winter day with wet or snowy streets, and once more low over a street, where the mirror of the wet asphalt is drawn too.
// PLACE=street,avenue measures only these places.
// Run it after adding anything that is drawn: if the calls have grown, join the new things into fewer meshes (src/gfx/batch.js, instancing) instead of raising the budget.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), { chromium } = require(process.env.PLAYWRIGHT || 'playwright'), [url = 'http://localhost:5199', size = '960x600', q = '2'] = process.argv.slice(2), [W, H] = size.split('x').map(Number);
/** Draw calls of one picture with everything in it (shadow maps, water mirror, the picture, what follows it): the most that a moving view may need */
const CALLS = +(process.env.CALLS || 1300); // measured on 2026-12-27: 460 at the start, 1031 over the blocks, 802 on the avenue (before the batches: 1634, 2850, 1841)
const PLACES = [{ name: 'start', x: 60, y: 120, dist: 2600, az: 20, el: 38 }, { name: 'blocks', x: 180, y: -420, dist: 420, az: 35, el: 32 }, { name: 'avenue', x: 250, y: 300, dist: 120, az: 300, el: 18 }, { name: 'park', x: -420, y: 940, dist: 150, az: 200, el: 24 }], WX = process.env.WX; if (WX) PLACES.push({ name: 'street', x: 187, y: 600, dist: 40, az: 0, el: 10 });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, reducedMotion: 'reduce', timezoneId: 'Asia/Tbilisi' }), p = await c.newPage();
p.on('pageerror', (e) => console.log('pageerror', e.message)); await c.route(/open-meteo\.com/, (r) => r.abort());
// the app's own loop is held back, so that every picture is one that the script asks for
await p.addInitScript((q) => { localStorage.setItem('gldani-quality', q); const raf = window.requestAnimationFrame.bind(window); window.__run = true; window.requestAnimationFrame = (f) => raf((t) => (window.__run || f.name !== 'loop' ? f(t) : 0)); }, q);
await p.goto(`${url}/`); await p.waitForFunction('window.ready', null, { timeout: 900000 }); await p.evaluate(() => { window.__run = false; });
const only = process.env.PLACE; if (only) PLACES.splice(0, PLACES.length, ...PLACES.filter((p) => only.split(',').includes(p.name)));
let bad = 0;
for (const v of PLACES) {
  const r = await p.evaluate(async ([v, wx]) => {
    const app = window.app, e = app.e, info = e.r.info, sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let T = performance.now() + 1e5; info.autoReset = false;
    const frame = (dt = 16.7) => { T += dt; info.reset(); const maps = e.sh.drawn, t = performance.now(); app.rig.tick(T); app.draw(T, dt); return { ms: performance.now() - t, calls: info.render.calls, maps: e.sh.drawn - maps }; };
    if (wx) app.s.wx = wx; app.setTime(+new Date(wx ? '2026-12-28T10:00:00Z' : '2026-07-10T07:00:00Z'), false); app.rig.set(v, true); e.settle = () => false; e.scale = 0.2; /* small pictures: the script's own time is what is looked for */
    for (let i = 0; i < 60; i++) { e.quiet = true; frame(50); await sleep(15); } // what is built or fetched at rest gets its time
    const runs = {}, run = (name, n, f) => { const L = []; for (let i = 0; i < n; i++) { f(i); L.push(frame()); } const ms = L.map((x) => x.ms).sort((a, b) => a - b); runs[name] = { calls: Math.max(...L.map((x) => x.calls)), maps: Math.max(...L.slice(1).map((x) => x.maps)), mid: ms[n >> 1], worst: ms[n - 1] }; };
    run('turn', 40, () => app.rig.set({ az: app.w.view.az + 1.2 })); run('slide', 40, () => app.rig.pan(14, 6)); run('zoom', 40, (i) => app.rig.set({ dist: app.w.view.dist * (i < 20 ? 0.94 : 1.064) })); return runs;
  }, [v, WX]);
  for (const [k, o] of Object.entries(r)) {
    const why = []; if (o.calls > CALLS) why.push(`${o.calls} draw calls, the budget is ${CALLS}`); if (o.maps > 1) why.push(`${o.maps} shadow maps redrawn in one picture`); if (o.worst > o.mid * 6 && o.worst > o.mid + 120) why.push(`one picture took ${o.worst.toFixed(0)} ms, the usual is ${o.mid.toFixed(0)} ms`);
    console.log(`${why.length ? 'FAIL' : 'ok  '} ${v.name} ${k}: ${o.calls} draw calls at most, ${o.maps} shadow map(s) per picture, ${o.mid.toFixed(0)} ms usual, ${o.worst.toFixed(0)} ms worst${why.length ? ' <- ' + why.join('; ') : ''}`); bad += why.length;
  }
}
await b.close(); if (bad) { console.log(`${bad} over the budget`); process.exit(1); }
