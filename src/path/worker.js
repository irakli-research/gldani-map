// Builds the shapes and their tree away from the page, so that the map stays smooth meanwhile.
import { loadBoard, loadStreets } from '../data.js';
import { makeScene } from './scene.js';
self.onmessage = async ({ data: { base } }) => {
  try { const d = await loadBoard(base), [st, blocks] = await Promise.all([loadStreets(d, base), fetch(`${base}blocks.json`).then((r) => r.json())]), s = makeScene(d, st, blocks); self.postMessage(s, [s.shapes.buffer, s.nodes.buffer, s.walls.buffer]); } catch (e) { self.postMessage({ error: String(e?.message || e) }); }
};
