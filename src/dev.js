// Bare page for looking at the 3D view without the interface (npm run dev, then /dev.html)
import { loadBoard, loadStreets, loadContext } from './data.js';
import { World } from './world/world.js';
const q = new URLSearchParams(location.search), d = await loadBoard(), [st, ctx, blocks] = await Promise.all([loadStreets(d), loadContext(), fetch('./data/blocks.json').then((r) => r.json())]);
const w = (window.w = new World(document.querySelector('#gl'), { d, st, ctx, blocks }, { quality: +(q.get('q') ?? 2) })); const t0 = performance.now(); await w.build(); w.buildMs = performance.now() - t0; w.setTime(new Date('2026-07-10T07:00:00Z'), { cloud: 15 }); window.ready = true;
if (q.get('live')) { const f = (t) => { w.frame(t); requestAnimationFrame(f); }; requestAnimationFrame(f); }
