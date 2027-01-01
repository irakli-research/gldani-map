// Trial page: loads the district and builds its shapes, their tree of boxes and the triangles to draw, away from the page.
import { loadBoard, loadStreets } from '../data.js';
import { makeScene } from '../path/scene.js';
import { pieces } from './model.js';
self.onmessage = async ({ data: { base, cells, at } }) => {
  try {
    const say = (step) => self.postMessage({ step }); say('Loading the district');
    const d = await loadBoard(base), [st, blocks] = await Promise.all([loadStreets(d, base), fetch(`${base}blocks.json`).then((r) => r.json())]); say('Building the shapes that light meets');
    const s = makeScene(d, st, blocks); say('Building the triangles to draw'); const m = pieces(s, cells), heights = at.map(([x, y]) => d.ground(x, y));
    self.postMessage({ done: { nodes: s.nodes, shapes: s.shapes, n: s.n, depth: s.depth, list: m.list, triangles: m.triangles, box: m.box, heights } }, [s.nodes.buffer, s.shapes.buffer, ...m.list.flatMap((q) => [q.p.buffer, q.n.buffer, q.c.buffer])]);
  } catch (e) { self.postMessage({ error: String(e?.stack || e) }); }
};
