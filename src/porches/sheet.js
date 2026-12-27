// The plates with the numbers of the stairs, drawn once: four to a row; the first says only what the door is.
export const PLATES = [4, 5];
const F = '"Noto Sans Georgian", "FiraGO", system-ui, sans-serif';
/** Coverage of the letters, white on black */
export function drawPlates(c) {
  const g = c.getContext('2d'), [nx, ny] = PLATES, W = c.width / nx, H = c.height / ny; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  for (let n = 0; n < nx * ny; n++) { const x = (n % nx) * W, y = Math.floor(n / nx) * H, m = x + W / 2; g.lineWidth = H * 0.022; g.strokeRect(x + H * 0.06, y + H * 0.06, W - H * 0.12, H * 0.88); g.font = `600 ${H * (n ? 0.2 : 0.27)}px ${F}`; g.fillText('სადარბაზო', m, y + H * (n ? 0.29 : 0.58), W * 0.84); if (n) { g.font = `700 ${H * 0.56}px ${F}`; g.fillText(String(n), m, y + H * 0.84); } }
}
