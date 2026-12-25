// Bus stops as objects: where the pole stands and which way the kerb runs, taken from the route lines that serve the stop.
/** One entry per stop: { x, y, a: direction of travel, side: +1 when the pavement is to the left of `a`, sh: has a shelter } */
export function placeStops({ stops, routes }) {
  return stops.map(([, , , x, y, refs, sh]) => {
    let b = null;
    for (const r of routes) { if (!refs.includes(r.ref)) continue; for (const l of r.line) for (let i = 1; i < l.length; i++) { const [px, py] = l[i - 1], ux = l[i][0] - px, uy = l[i][1] - py, L = Math.hypot(ux, uy) || 1, t = Math.min(Math.max(((x - px) * ux + (y - py) * uy) / (L * L), 0), 1), qx = px + ux * t, qy = py + uy * t, d = Math.hypot(x - qx, y - qy), off = (ux * (y - qy) - uy * (x - qx)) / L, c = d + (off > 0.5 ? 6 : 0); if (!b || c < b.c) b = { c, d, off, qx, qy, a: Math.atan2(uy, ux) }; } } // traffic keeps right, so a line with the stop on its right wins
    if (!b || b.d > 40) return { x, y, a: 0.57, side: -1, sh: !!sh };
    const side = b.off > 0.5 ? 1 : -1, w = Math.max(b.d, 4); // a stop mapped on the carriageway is drawn at its edge
    return { x: b.d >= 4 ? x : b.qx - Math.sin(b.a) * side * w, y: b.d >= 4 ? y : b.qy + Math.cos(b.a) * side * w, a: b.a, side, sh: !!sh };
  });
}
