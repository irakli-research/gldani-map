// The rim of the window bends the map behind it, as a thick pane of glass does. Chrome and its relatives can send what lies behind an element through an SVG filter;
// the others show the same window as frosted glass. The picture that says how far to bend is drawn once for each size of the window.
const NS = 'http://www.w3.org/2000/svg', RIM = 26, DEEP = 58;
const make = (n, o) => { const e = document.createElementNS(NS, n); for (const k in o) e.setAttribute(k, o[k]); return e; };
export const able = () => !!navigator.userAgentData?.brands?.some((b) => b.brand === 'Chromium') && CSS.supports('backdrop-filter', 'url(#a)');

/** How far a spot of the rim is bent: [x, y] from -1 to 1. w, h: the size, r: the round of the corners */
export function bend(x, y, w, h, r) {
  const px = x - w / 2, py = y - h / 2, qx = Math.abs(px) - w / 2 + r, qy = Math.abs(py) - h / 2 + r, out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)), d = Math.min(Math.max(qx, qy), 0) + out - r; /* negative inside */ const t = Math.min(Math.max(1 + d / RIM, 0), 1); if (!t) return [0, 0];
  const [nx, ny] = qx > 0 && qy > 0 ? [qx / out, qy / out] : qx > qy ? [1, 0] : [0, 1], k = t * t * t; return [-nx * Math.sign(px) * k, -ny * Math.sign(py) * k];
}
export class Lens {
  constructor(id) { this.map = make('feImage', { result: 'map', preserveAspectRatio: 'none', x: 0, y: 0 }); this.f = make('filter', { id, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', x: 0, y: 0, 'color-interpolation-filters': 'sRGB' }); this.f.append(this.map, make('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: 1.2, result: 'soft' }), make('feDisplacementMap', { in: 'soft', in2: 'map', scale: DEEP * 2, xChannelSelector: 'R', yChannelSelector: 'G' })); this.el = make('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' }); this.el.append(this.f); }
  size(w, h, r) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; const c = document.createElement('canvas'), W = (c.width = Math.ceil(w / 2)), H = (c.height = Math.ceil(h / 2)), g = c.getContext('2d'), o = g.createImageData(W, H);
    for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) { const [x, y] = bend(k * 2 + 1, j * 2 + 1, w, h, r); o.data[i] = 127.5 + x * 127.5; o.data[i + 1] = 127.5 + y * 127.5; o.data[i + 2] = 128; o.data[i + 3] = 255; }
    g.putImageData(o, 0, 0); for (const e of [this.f, this.map]) { e.setAttribute('width', w); e.setAttribute('height', h); } this.map.setAttribute('href', c.toDataURL());
  }
}
