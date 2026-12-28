// The writing in the picture of the drone. As in the small chip that does this in real ones, the picture is a grid of cells, and each cell holds the number of a
// letter: a change of a figure sends a few hundred bytes to the graphics card, and the letters go through the same bad tape as the picture behind them.
import * as THREE from 'three';

/** One letter in pixels, letters in a row and rows of the sheet, most cells across and down */
export const GLYPH = [20, 36], SHEET = [16, 12], MOST = [96, 72];
/** Signs that no font has in this look, drawn by hand: [x, y] in shares of the cell */
const SIGNS = {
  '●': (g) => { g.beginPath(); g.arc(0.5, 0.54, 0.34, 0, 7, false); }, '┼': (g) => { g.beginPath(); g.rect(0.44, 0.22, 0.12, 0.56); g.rect(0.08, 0.46, 0.84, 0.08); }, '─': (g) => { g.beginPath(); g.rect(0.05, 0.46, 0.9, 0.08); }, '⌂': (g) => { g.beginPath(); for (const [x, y] of [[0.5, 0.2], [0.94, 0.5], [0.8, 0.5], [0.8, 0.8], [0.2, 0.8], [0.2, 0.5], [0.06, 0.5]]) g.lineTo(x, y); g.closePath(); },
  ...Object.fromEntries([0, 1, 2, 3].map((n) => ['▁▃▅▇'[n], (g) => { g.beginPath(); g.rect(0.2, 0.62 - n * 0.14, 0.6, 0.2 + n * 0.14); }])),
  // the battery: three cells side by side, each more or less full
  ...Object.fromEntries([0, 1, 2].flatMap((p) => Array.from({ length: 6 }, (_, n) => [String.fromCharCode(0xe200 + p * 8 + n), (g) => { const T = 0.26, B = 0.78, l = 0.1, a = p ? -0.1 : 0.12, b = p === 2 ? 0.72 : 1.1, w = (x, y, u, v) => g.rect(x, y, u, v); g.beginPath(); w(a, T, b - a, 0.07); w(a, B - 0.07, b - a, 0.07); if (!p) w(a, T, l, B - T); if (p === 2) { w(b - l, T, l, B - T); w(b, 0.42, 0.14, 0.2); } if (n) { const x0 = p ? 0 : a + 0.2, x1 = p === 2 ? b - 0.2 : 1; w(x0, T + 0.13, ((x1 - x0) * n) / 5, B - T - 0.26); } }]))),
  ...Object.fromEntries(Array.from({ length: 16 }, (_, n) => [String.fromCharCode(0xe100 + n), (g) => { const a = (n / 16) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), at = (x, y) => g.lineTo(0.5 + (x * c - y * s), 0.5 + (x * s + y * c) * 0.667); g.beginPath(); at(0, -0.46); at(0.34, 0.1); at(0.12, 0.05); at(0.12, 0.44); at(-0.12, 0.44); at(-0.12, 0.05); at(-0.34, 0.1); g.closePath(); }])),
};
/** The battery, three letters wide. v: 0 to 1 */
export const battery = (v) => [0, 1, 2].map((p) => String.fromCharCode(0xe200 + p * 8 + Math.min(Math.max(Math.ceil(v * 15 - 1e-6) - p * 5, 0), 5))).join('');
/** The arrow that points a (radians, 0 is up, growing to the right) */
export const arrow = (a) => String.fromCharCode(0xe100 + (((Math.round((a / (2 * Math.PI)) * 16) % 16) + 16) % 16));

/** The grid and what stands in it; knows nothing of the graphics card */
export class Grid {
  constructor() { this.cells = new Uint8Array(MOST[0] * MOST[1] * 2); this.size(40, 24); this.of = new Map([[' ', 0]]); this.fresh = true; this.letters = []; }
  size(cols, rows) { if (cols === this.cols && rows === this.rows) return; this.cols = Math.min(cols, MOST[0]); this.rows = Math.min(rows, MOST[1]); this.cells.fill(0); this.lines = new Map(); this.fresh = true; }
  /** The number of a letter; new ones are painted when they are first needed */
  index(ch) { let i = this.of.get(ch); if (i == null) { i = this.of.size; if (i >= SHEET[0] * SHEET[1]) return 0; this.of.set(ch, i); this.letters.push([ch, i]); } return i; }
  /** Writes a line. key: names its place, so that the next one there wipes it out; side: -1 from the left, 0 in the middle, 1 to the right end; row below zero counts from the foot; red: in colour */
  write(key, text, side, col, row, red = false) {
    const was = this.lines.get(key); if (was && was.text === text && was.red === red && was.row === row && was.col === col) return; const T = [...text].slice(0, this.cols), r = row < 0 ? this.rows + row : row, x = side < 0 ? col : side > 0 ? this.cols - col - T.length : Math.round((this.cols - T.length) / 2) + col; if (was) this.fill(was.x, was.r, was.n, null); this.lines.set(key, { text, red, row, col, x, r, n: T.length }); this.fill(x, r, T.length, T, red);
  }
  fill(x, r, n, T, red) { if (r < 0 || r >= this.rows) return; for (let i = 0; i < n; i++) { const c = x + i; if (c < 0 || c >= this.cols) continue; const k = (r * MOST[0] + c) * 2; this.cells[k] = T ? this.index(T[i]) : 0; this.cells[k + 1] = T && red ? 255 : 0; } this.fresh = true; }
  /** What stands in a row, for tests */
  row(r) { const by = new Map([...this.of].map(([c, i]) => [i, c])); if (r < 0) r += this.rows; return Array.from({ length: this.cols }, (_, c) => by.get(this.cells[(r * MOST[0] + c) * 2])).join(''); }
}

export class Osd extends Grid {
  constructor() {
    super(); const c = (this.c = document.createElement('canvas')); c.width = GLYPH[0] * SHEET[0]; c.height = GLYPH[1] * SHEET[1]; this.g = c.getContext('2d', { willReadFrequently: true }); this.g.fillStyle = '#000'; this.g.fillRect(0, 0, c.width, c.height);
    const t = (this.font = new THREE.CanvasTexture(c)); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; const q = (this.text = new THREE.DataTexture(this.cells, MOST[0], MOST[1], THREE.RGFormat)); q.unpackAlignment = 1; q.needsUpdate = true;
  }
  /** Red: the letter, green: the dark line round it */
  paint(ch, i) {
    const { g } = this, [w, h] = GLYPH, x = (i % SHEET[0]) * w, y = Math.floor(i / SHEET[0]) * h; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; const sign = SIGNS[ch];
    if (sign) { g.save(); g.scale(w, h); sign(g); g.restore(); g.strokeStyle = g.fillStyle = '#0f0'; g.lineWidth = 5; g.stroke(); g.fill(); g.fillStyle = '#f00'; g.fill(); }
    else { g.font = `600 ${h * 0.68}px 'Noto Sans Georgian', monospace`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const wide = g.measureText(ch).width, k = Math.min(1, (w - 3) / wide); g.translate(w / 2, h * 0.76); g.scale(k, 1); g.strokeStyle = '#0f0'; g.lineWidth = 5.5; g.strokeText(ch, 0, 0); g.fillStyle = '#0f0'; g.fillText(ch, 0, 0); g.fillStyle = '#f00'; g.fillText(ch, 0, 0); } g.restore();
  }
  /** Sends what has changed */
  send() { if (this.letters.length) { for (const [c, i] of this.letters) this.paint(c, i); this.letters.length = 0; this.font.needsUpdate = true; } if (this.fresh) { this.fresh = false; this.text.needsUpdate = true; } }
  free() { this.font.dispose(); this.text.dispose(); }
}
