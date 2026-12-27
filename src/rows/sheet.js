// Sheets for the boards, posters and films on the windows of the rows of shops, one for each stretch of street. A board takes its place on its sheet when a
// building asks for it and is drawn when someone comes near. Names in one plain face, as a map would write them: no trade marks, no telephone numbers, no prices.
export const SHEET = { w: 2048, h: 2048 };
const GAP = 4;
export class Page {
  constructor() { this.at = new Map(); this.rows = []; this.foot = GAP; this.paint = (canvas, k = 1) => paint(this, canvas, k); }
  /** Room for a drawing w by h pixels; the same key gets the same room. Corners from the lower left round to the upper left */
  room(key, w, h, draw) {
    w = Math.ceil(w); h = Math.ceil(h); let o = this.at.get(key);
    if (!o) {
      const t = Math.ceil(h / 12) * 12; let r = this.rows.find((q) => q.t >= h && q.t <= t + 12 && q.x + w + GAP <= SHEET.w); if (!r) { r = { x: GAP, y: this.foot, t }; this.foot += t + GAP; this.rows.push(r); }
      o = { x: r.x, y: r.y, w, h, draw }; r.x += w + GAP; this.at.set(key, o); if (this.foot > SHEET.h) throw new Error(`no room on the sheet for ${key}`);
    }
    const a = (o.x + 0.5) / SHEET.w, b = (o.x + o.w - 0.5) / SHEET.w, c = (o.y + 0.5) / SHEET.h, d = (o.y + o.h - 0.5) / SHEET.h; return [[a, d], [b, d], [b, c], [a, c]];
  }
  /** Share of the sheet in use */
  get used() { return this.foot / SHEET.h; }
}
/** Khizanishvili street, west side opposite the malls: the white building, the row south of it, the corner with the market street and what is north of it */
export const WHITE = new Page(), WEST = new Page(), CROSSING = new Page();
/** Vekua street, east side from the market street to the metro */
export const EAST = new Page();
/** Vekua street, west side: Gldani Plaza and the white house beside it; the cafés and shops south of them */
export const PLAZA = new Page(), CAFES = new Page();
/** Vekua street, east side from the crossing by Gldani Plaza up to the footbridge */
export const NORTH = new Page();
/** Khizanishvili street, east side under the plane trees, across from the market street */
export const PLANES = new Page();
/** Sky Plaza and the office house beside it */
export const SKY = new Page();
/** The upper street of the seventh microdistrict by the White Lake */
export const UPPER = new Page();
/** Jabidze street from Vekua street to the baths */
export const JABIDZE = new Page();
/** The end of Vekua street and the street along the lake side */
export const LAKE = new Page();
/** Vekua street between the 4th and the 7th microdistrict, both sides */
export const HILLS = new Page();

/** Kurdadze, Khergiani and Moreti streets in the 4th microdistrict */
export const TEMKA = new Page();
/** The side street that climbs by the footbridge over Vekua street, and the way behind the row of shops */
export const CREST = new Page();
/** The south end of Khizanishvili street, both sides */
export const SOUTH = new Page();
/** The market street of the sixth microdistrict, east of Khizanishvili street */
export const MARKET = new Page();
/** Gldani park between the long blocks of the sixth microdistrict */
export const PARK = new Page();
/** The amusement park between Khizanishvili and Vekua streets */
export const FUN = new Page();
/** The church of the Holy Archangels, its long house and its gate */
export const ANGEL = new Page();

const FACE = '"Noto Sans Georgian", "Noto Sans", sans-serif';
/** A line of text in a box: as high as the box, pressed together when it is too long. o: weight, a (l, c, r), col, turn (written upwards), full (stretched to fill the box) */
export function write(g, text, x, y, w, h, { weight = 700, a = 'c', col = '#fff', turn = false, full = false, slant = 0 } = {}) {
  g.save(); g.fillStyle = col; if (turn) { g.translate(x, y + h); g.rotate(-Math.PI / 2); [w, h] = [h, w]; } else g.translate(x, y); if (slant) g.transform(1, 0, -slant, 1, slant * h, 0);
  g.font = `${weight} 100px ${FACE}`; g.textBaseline = 'alphabetic'; const m = g.measureText(text), up = m.actualBoundingBoxAscent, dn = m.actualBoundingBoxDescent, l = m.actualBoundingBoxLeft, W = l + m.actualBoundingBoxRight, k = h / (up + dn), s = full ? w / W : Math.min(k, w / W), free = w - W * s;
  g.translate(a === 'l' ? 0 : a === 'r' ? free : free / 2, 0); g.scale(s, full ? k : Math.min(k, s * 1.45)); g.fillText(text, l, up + (full ? 0 : (h / Math.min(k, s * 1.45) - up - dn) / 2)); g.restore();
}
/** Drawing in shares of the board: x and y from its upper left corner */
export function pen(g, w, h) {
  const X = (v) => v * w, Y = (v) => v * h, P = (L) => { g.beginPath(); for (const [x, y] of L) g.lineTo(X(x), Y(y)); g.closePath(); }; let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const o = {
    w, h, rnd,
    rect(x, y, a, b, c) { g.fillStyle = c; g.fillRect(X(x), Y(y), X(a), Y(b)); return o; },
    /** r in shares of the height */
    disc(x, y, r, c, ring = 0) { g.beginPath(); g.arc(X(x), Y(y), Y(r), 0, 6.3); if (ring) { g.strokeStyle = c; g.lineWidth = Y(ring); g.stroke(); } else { g.fillStyle = c; g.fill(); } return o; },
    poly(L, c) { P(L); g.fillStyle = c; g.fill(); return o; },
    line(L, c, t = 0.02) { g.beginPath(); for (const [x, y] of L) g.lineTo(X(x), Y(y)); g.strokeStyle = c; g.lineWidth = Y(t); g.lineJoin = 'round'; g.stroke(); return o; },
    pill(x, y, a, b, c, r = 0.5) { g.fillStyle = c; g.beginPath(); g.roundRect(X(x), Y(y), X(a), Y(b), Y(b) * r); g.fill(); return o; },
    /** SVG outline in a field of 100 by 100, s high (share of the height), its middle at x, y */
    path(d, x, y, s, c, wide = 0) { g.save(); const k = Y(s) / 100; g.translate(X(x) - 50 * k, Y(y) - 50 * k); g.scale(k, k); const p = new Path2D(d); if (wide) { g.strokeStyle = c; g.lineWidth = wide; g.lineJoin = g.lineCap = 'round'; g.stroke(p); } else { g.fillStyle = c; g.fill(p, 'evenodd'); } g.restore(); return o; },
    text(t, x, y, a, b, col = '#fff', q = {}) { write(g, t, X(x), Y(y), X(a), Y(b), { col, ...q }); return o; },
    /** Lines that stand for small print */
    print(x, y, a, b, k, c) { g.fillStyle = c; for (let i = 0; i < k; i++) g.fillRect(X(x), Y(y + (b / k) * i), X(a * (0.55 + 0.45 * rnd())), Y((b / k) * 0.42)); return o; },
    /** Letters of light dots on black */
    dots(t, x, y, a, b, col = '#ff3a22') { write(g, t, X(x), Y(y), X(a), Y(b), { col, weight: 600 }); g.fillStyle = 'rgba(14,7,8,0.62)'; const s = Math.max(3, h / 16); for (let i = 0; i < w; i += s) g.fillRect(i, 0, s * 0.3, h); for (let i = 0; i < h; i += s) g.fillRect(0, i, w, s * 0.3); return o; },
    fade(x, y, a, b, c1, c2, down = true) { const q = down ? g.createLinearGradient(0, Y(y), 0, Y(y + b)) : g.createLinearGradient(X(x), 0, X(x + a), 0); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.fillRect(X(x), Y(y), X(a), Y(b)); return o; },
  };
  return o;
}
/** Outlines that many boards share, in a field of 100 by 100 */
export const FORMS = {
  tooth: 'M20 6 Q36 0 50 9 Q66 0 82 8 Q96 20 88 46 Q82 62 80 82 Q78 98 70 96 Q62 94 60 72 Q56 58 50 58 Q44 58 41 72 Q38 95 30 96 Q22 97 20 80 Q18 60 11 46 Q3 18 20 6 Z',
  heart: 'M50 94 Q8 60 6 34 Q6 10 28 9 Q42 9 50 24 Q58 9 72 9 Q94 10 94 34 Q92 60 50 94 Z',
  cross: 'M36 4 H64 V36 H96 V64 H64 V96 H36 V64 H4 V36 H36 Z',
  lotus: 'M50 8 Q66 34 50 66 Q34 34 50 8 Z M20 24 Q44 36 47 68 Q22 58 20 24 Z M80 24 Q56 36 53 68 Q78 58 80 24 Z M4 48 Q30 48 44 74 Q16 76 4 48 Z M96 48 Q70 48 56 74 Q84 76 96 48 Z',
  plane: 'M4 60 L34 50 L56 14 L66 12 L56 44 L84 34 L92 22 L98 22 L94 44 L58 62 L44 92 L36 94 L38 68 L12 72 Z',
  fir: 'M50 6 L72 36 L62 36 L82 64 L56 64 L56 84 L44 84 L44 64 L18 64 L38 36 L28 36 Z',
  flower: 'M50 50 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M50 36 Q38 20 50 6 Q62 20 50 36 Z M64 50 Q80 38 94 50 Q80 62 64 50 Z M50 64 Q62 80 50 94 Q38 80 50 64 Z M36 50 Q20 62 6 50 Q20 38 36 50 Z',
  phone: 'M30 4 H70 Q76 4 76 10 V90 Q76 96 70 96 H30 Q24 96 24 90 V10 Q24 4 30 4 Z M30 14 V82 H70 V14 Z',
  watch: 'M36 4 H64 L68 26 Q82 36 82 50 Q82 64 68 74 L64 96 H36 L32 74 Q18 64 18 50 Q18 36 32 26 Z M50 28 A22 22 0 1 0 50.1 28 Z',
};
/** Paints a sheet; canvas(w, h) makes the surface, k is the scale */
function paint(page, canvas, k) {
  const c = canvas(SHEET.w * k, SHEET.h * k), g = c.getContext('2d'); g.scale(k, k);
  for (const { x, y, w, h, draw } of page.at.values()) { g.save(); g.beginPath(); g.rect(x - 1.5, y - 1.5, w + 3, h + 3); g.clip(); g.translate(x, y); draw(g, w, h); g.restore(); }
  return c;
}
