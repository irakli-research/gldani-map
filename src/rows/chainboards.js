// Boards of supermarkets over shop fronts of buildings that were made by rule: names in plain letters, colours of the chain, no marks.
// The shops are mapped in these houses; ASSUMED is which of the fronts is theirs.
import { S } from './kit.js';
import { opener } from './parts.js';
import { MARKET } from './sheet.js';

const LOOK = { step: { g: '#e2e3df', word: '#23423a', name: 'ორი ნაბიჯი', line: '#3c9a58' }, libre: { g: '#e8a81e', word: '#23418f', name: 'ლიბრე', more: 'libre' }, spar: { g: '#c22d39', word: '#f3efec', name: 'სპარი', more: 'მარკეტი', line: '#f3efec' } };
/** A board w wide and h high, its middle at the origin, its foot at z = 0 */
const sign = (key, w, h) => (ground) => {
  const k = opener(MARKET, 0)(ground), { g, word, name, more, line } = LOOK[key], a = more ? 0.2 : 0.34; k.at();
  k.board(-w / 2, 0, w / 2, h, 0, { g, d: 0.16, px: 56, t: [[name, a, 0.22, more ? 0.27 : 0.32, 0.56, word], ...(more ? [[more, 0.55, 0.28, 0.25, 0.46, word]] : [])], draw: (p) => { if (key === 'step') for (const x of [0.03, 0.7]) p.rect(x, 0.46, 0.27, 0.08, line); if (key === 'spar') p.rect(0, 0.06, 1, 0.05, line).rect(0, 0.89, 1, 0.05, line); } });
  for (const s of [-1, 1]) k.box(s * w * 0.3 - 0.03, 0, h * 0.3, s * w * 0.3 + 0.03, 0.12, h * 0.36, '#3a3d3f', S.metal);
  for (const x of [-0.34, 0, 0.34]) { k.tube([[x * w, 0.05, h], [x * w, -0.3, h + 0.22], [x * w, -0.5, h + 0.18]], 0.012, 5, '#2b2d2f', S.metal); k.box(x * w - 0.11, -0.58, h + 0.1, x * w + 0.11, -0.46, h + 0.19, '#2b2d2f', S.metal); } // lamps on arms
  return { k };
};
export const stepboard = sign('step', 6.9, 0.72), libreboard = sign('libre', 6.5, 0.6), sparboard = sign('spar', 7.6, 0.62);
