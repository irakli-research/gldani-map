// Where ways run in the picture, so that no mark hides them. While distances are looked at, the crossing where the ways of a place meet lies right beside that place:
// its open mark would stand on it. The picture is divided into cells, every way counts in the cells it runs through, and what lies under any rectangle is then known from four sums.

const CELL = 10, MOST = 4; /* pixels; and how much one cell counts at most: a street that ten ways share is no more than an important place */
/** What one pixel of distance from its place costs a plate, against one cell of a way under it: rather 250 pixels aside than across a way for 100 */
const FAR = 0.04, AIR = 7;
/** How much better another spot must be before a plate moves there: while the view turns, and at rest */
export const STAY = [6, 1];

export class Ways {
  constructor() { this.on = false; this.n = this.m = 0; this.c = this.s = new Float32Array(0); }
  /** Takes the ways of a picture of W by H in, see Marks.lines(). Many thin ones count little */
  lay(e, rays, W, H) {
    const n = Math.ceil(W / CELL), m = Math.ceil(H / CELL), M = e.vp.elements; this.on = true; if (n !== this.n || m !== this.m) { this.n = n; this.m = m; this.c = new Float32Array(n * m); this.s = new Float32Array((n + 1) * (m + 1)); } else this.c.fill(0);
    for (const r of rays) {
      const P = r.path, w = r.thin ? 0.3 : 1; let x = 0, y = 0, pen = false, last = -1; for (let a = 0; a < P.length; a += 3) {
        const q = M[3] * P[a] + M[7] * P[a + 1] + M[11] * P[a + 2] + M[15]; if (q < 0.1) { pen = false; continue; } const u = (((M[0] * P[a] + M[4] * P[a + 1] + M[8] * P[a + 2] + M[12]) / q + 1) * W) / 2 / CELL, v = ((1 - (M[1] * P[a] + M[5] * P[a + 1] + M[9] * P[a + 2] + M[13]) / q) * H) / 2 / CELL;
        const k = pen ? Math.min(Math.ceil(Math.max(Math.abs(u - x), Math.abs(v - y)) * 1.5), 400) : 1; for (let i = 1; i <= k; i++) { const cx = Math.floor(pen ? x + ((u - x) * i) / k : u), cy = Math.floor(pen ? y + ((v - y) * i) / k : v), at = cy * n + cx; if (cx < 0 || cy < 0 || cx >= n || cy >= m || at === last) continue; last = at; this.c[at] += w; } x = u; y = v; pen = true;
      }
    } this.sum();
  }
  /** Something else that a plate should rather not hide */
  mind(x0, y0, x1, y1, w) { const { n, m } = this; for (let j = Math.max(Math.floor(y0 / CELL), 0); j <= Math.min(Math.floor(y1 / CELL), m - 1); j++) for (let i = Math.max(Math.floor(x0 / CELL), 0); i <= Math.min(Math.floor(x1 / CELL), n - 1); i++) this.c[j * n + i] += w; }
  sum() { const { n, m, c, s } = this; for (let j = 0; j < m; j++) { let r = 0; for (let i = 0; i < n; i++) { r += Math.min(c[j * n + i], MOST); s[(j + 1) * (n + 1) + i + 1] = s[j * (n + 1) + i + 1] + r; } } }
  /** How much of the ways lies under a rectangle */
  under(x0, y0, x1, y1) { const { n, m, s } = this, N = n + 1, a = Math.min(Math.max(Math.floor(x0 / CELL), 0), n), b = Math.min(Math.max(Math.floor(y0 / CELL), 0), m), c = Math.min(Math.max(Math.floor(x1 / CELL) + 1, a), n), d = Math.min(Math.max(Math.floor(y1 / CELL) + 1, b), m); return s[d * N + c] - s[b * N + c] - s[d * N + a] + s[b * N + a]; }

  /** Where a plate of w by h hides as little as possible and still lies near its place. box: the place, or the icon that stays on it; home: where the plate would be otherwise; was: where it is now, kept
      until another spot is clearly better, so that it does not wander while the view turns (stay); room: the part of the picture without panels; free: whether nothing else is there; hand: where the pointer is, not to be covered. A plate that hides nothing at home stays there. Returns its left top corner */
  aside(w, h, box, home, was, room, free, hand, stay = STAY[1]) {
    const cost = (x, y) => this.under(x - AIR, y - AIR, x + w + AIR, y + h + AIR) + (hand && x < hand[0] + 16 && x + w > hand[0] - 16 && y < hand[1] + 16 && y + h > hand[1] - 16 ? 25 : 0) + Math.hypot(Math.max(x - box[2], box[0] - x - w, 0), Math.max(y - box[3], box[1] - y - h, 0)) * FAR, fits = (x, y) => x >= room[0] + 8 && y >= room[1] + 8 && x + w <= room[2] - 8 && y + h <= room[3] - 8 && free([x - 4, y - 4, x + w + 4, y + h + 4]);
    let best = Infinity, at = home; if (!this.under(home[0], home[1], home[0] + w, home[1] + h) && fits(home[0], home[1])) return home; if (was && fits(was[0], was[1])) { best = cost(was[0], was[1]) - stay; at = was; }
    for (let y = room[1] + 8; y + h <= room[3] - 8; y += CELL) for (let x = room[0] + 8; x + w <= room[2] - 8; x += CELL) { const c = cost(x, y); if (c < best && fits(x, y)) { best = c; at = [x, y]; } } return at;
  }
}
