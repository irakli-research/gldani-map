// The number plates of the stairs, drawn once: four to a row.
export const PLATES = [4, 5];
const F = '"Noto Sans Georgian", "FiraGO", system-ui, sans-serif';
/** Coverage of the figures, white on black */
export function drawPlates(c) {
  const g = c.getContext('2d'), [nx, ny] = PLATES, W = c.width / nx, H = c.height / ny; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `700 ${H * 0.78}px ${F}`;
  for (let n = 1; n < nx * ny; n++) g.fillText(String(n), ((n % nx) + 0.5) * W, (Math.floor(n / nx) + 0.78) * H, W * 0.8);
}
