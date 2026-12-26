// Bare page for looking at the 3D view without the interface (npm run dev, then /dev.html)
import { loadBoard, loadStreets, loadContext } from './data.js';
import { World } from './world/world.js';
import { Transit } from './live/transit.js';
import { makeGeo } from './data.js';
const q = new URLSearchParams(location.search), d = await loadBoard(), J = (n) => fetch(`./data/${n}.json`).then((r) => r.json()), [st, ctx, blocks, transport, objects, places, sport] = await Promise.all([loadStreets(d), loadContext(), ...['blocks', 'transport', 'objects', 'places', 'sport'].map(J)]);
const w = (window.w = new World(document.querySelector('#gl'), { d, st, ctx, blocks, transport, objects, places, sport }, { quality: +(q.get('q') ?? 2) })); const t0 = performance.now(); await w.build(); w.buildMs = performance.now() - t0; w.setTime(new Date('2026-07-10T07:00:00Z'), { cloud: 15 }); const tr = (w.tr = new Transit(d, makeGeo(d.meta), '')); { const n = performance.now(); let k = 0; for (const r of tr.list) for (const q of r.dirs) for (const p of q.paths) if (p.len > 320) { const c = p.at(p.len * 0.4); tr.fix(`t${k++}`, r, c.x, c.y, { dir: 0 }, n); } } /* stand-ins on this test page only */ w.fleetFor(tr.list); w.e.before.push((t) => w.fleet.update(tr.now(performance.now(), d.ground), t)); window.ready = true;
if (q.get('live')) { const f = (t) => { w.frame(t); requestAnimationFrame(f); }; requestAnimationFrame(f); }
