// Which things on the map open a hologram over their mark, and what stands in it.
// HOLO[kind] = (app, sel) => null, or { id, at: [x, y, z], icon, title, sub, body: [nodes], mark?, foot?, color?, wide?, top?, bare?, tool? }.
// at is the spot under the mark on the map, mark the mark's id in src/ui/labels.js: the light rises from its plate. top: a node that stays over the scrolling body; bare: no head, top brings its own; tool: a node in the head, between the name and the cross.
import { fresco, FRESCO } from './fresco.js';
import { stylist, STYLIST, SIGN } from './stylist.js';
const SHOPS = { [FRESCO]: fresco, [STYLIST]: stylist };
/** What the mark of a place says where the map has no name for it */
export const PLATES = { [STYLIST]: SIGN };
export const HOLO = {
  flat: (app, sel) => app.flats.parts(sel.id),
  place: (app, sel) => { const make = SHOPS[sel.id], p = make && app.places.find((q) => q.id === sel.id); return p ? { id: p.id, at: [p.x, p.y, p.z], mark: `q${p.id}`, ...make(app, p) } : null; },
};
