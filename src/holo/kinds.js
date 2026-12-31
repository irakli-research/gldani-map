// Which things on the map open a hologram over their mark, and what stands in it.
// HOLO[kind] = (app, sel) => null, or { id, at: [x, y, z], icon, title, sub, body: [nodes], mark?, foot?, color?, wide? }.
// at is the spot under the mark on the map, mark the mark's id in src/ui/labels.js: the light rises from its plate.
import { fresco, FRESCO } from './fresco.js';
const SHOPS = { [FRESCO]: fresco };
export const HOLO = {
  flat: (app, sel) => app.flats.parts(sel.id),
  place: (app, sel) => { const make = SHOPS[sel.id], p = make && app.places.find((q) => q.id === sel.id); return p ? { id: p.id, at: [p.x, p.y, p.z], mark: `q${p.id}`, ...make(app, p) } : null; },
};
