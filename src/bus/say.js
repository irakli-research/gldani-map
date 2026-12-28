// What the display at the window says: the stops behind and ahead with their times, how far it still is, and how the road goes on. Kept apart from the drawing, so that it can be tested.
import { clamp } from '../util.js';
import { G } from '../ui/icons.js';
import { WHITE } from './draw.js';

const turnOf = (a) => Math.atan2(Math.sin(a), Math.cos(a)), two = (n) => String(n).padStart(2, '0');
/** The clock in Tbilisi */
export const clock = (ms) => { const d = new Date(ms + 144e5); return `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`; };
/** Metres as one says them: 340 m, 1.2 km */
export const metres = (d, t) => (d < 995 ? [String(Math.max(Math.round(d / 10) * 10, 10)), t.m] : [(d / 1000).toFixed(1), t.km]);
export const minutes = (s) => Math.max(Math.round(s / 60), 1);

/** The next bend of the line: { d: metres to it, a: how far it turns, to the left positive }. Null when it goes straight on for the next `far` metres */
export function bend(path, s, far = 420) {
  if (!path) return null; const end = Math.min(s + far, path.len - 18); for (let q = s + 6; q < end; q += 6) { const a = turnOf(path.at(q + 18).a - path.at(Math.max(q - 14, 0)).a); if (Math.abs(a) < 0.72) continue; let best = a, at = q; for (let k = q; k < Math.min(q + 40, end); k += 4) { const b = turnOf(path.at(k + 18).a - path.at(Math.max(k - 14, 0)).a); if (Math.abs(b) > Math.abs(best)) { best = b; at = k; } } return { d: at - s, a: best }; } return null;
}

/** How the ride stands: late (no fresh report), done, beyond the map, at a stop, or on the way */
export const state = (r, now) => (r.phase === 'end' ? 'done' : r.silent(now) ? 'late' : r.trip?.at >= 0 ? 'at' : 'going');

/** Everything on the display that changes seldom, and a key that tells whether it has. sky: [name of the sign, degrees] */
export function board(r, t, ka, now, sky) {
  const T = r.trip, S = T.line.stops, n = T.n, st = state(r, now), nm = (q) => (ka ? q.ka : q.en) || q.ka, cur = T.at >= 0 ? T.at : T.next, done = T.over ? n : T.at >= 0 ? T.at + 1 : T.next, eta = S.map((_, i) => (i > cur || (i === cur && T.at < 0) ? minutes(T.eta(i)) : 0));
  const key = [r.ref, r.news, r.phase, st, ka, T.next, T.at, eta.join(), sky].join('|'); return { key, make: () => ({ ref: r.ref, mini: r.mini, to: nm(T.line.to), next: Math.min(T.next, n - 1), at: T.over ? n - 1 : T.at, done, left: n - done, w: t, pill: [t.state[st], st === 'going' || st === 'at'], sky: sky && [G[sky[0]], sky[1]], stops: S.map((q, i) => ({ name: nm(q), past: i < done && i !== T.at, at: i === T.at, next: i === cur, end: i === n - 1, metro: q.metro, time: i < done && T.log[i] ? clock(T.log[i]) : eta[i] ? `≈ ${eta[i]} ${t.min}` : '' })) }) };
}

/** The numbers and names that change all the time. street: where the bus is */
export function digits(r, t, ka, now, street) {
  const T = r.trip, S = T.line.stops, nm = (q) => (ka ? q.ka : q.en) || q.ka, out = { icon: r.mini ? G.van : G.bus, dist: [], turn: null, street: street || null, note: null, ink: WHITE };
  if (r.phase === 'end') out.dist = []; else if (T.at >= 0) { const q = S[T.at + 1]; if (q) out.dist = [[t.then(nm(q)), 0]]; } else if (S[T.next]) { const [d, u] = metres(T.far(), t); out.dist = [[d, 1], [u, 0], [`≈ ${minutes(T.eta(T.next))}`, 1], [t.min, 0]]; }
  if (r.phase === 'on') { const b = bend(r.path, r.s); if (r.path) out.turn = !b || b.d > 400 ? [0, t.turn[0]] : [-clamp(b.a, -2.4, 2.4), `${t.turn[Math.abs(b.a) > 2.5 ? 3 : b.a > 0 ? 1 : 2]} ${b.d < 25 ? '' : metres(b.d, t).join(' ')}`.trim()]; }
  if (r.phase !== 'end' && r.seen != null) { const s = Math.max(Math.round((now - r.seen) / 5000) * 5, 0); out.note = s < 90 ? t.told(s) : t.toldMin(Math.round(s / 60)); } out.key = JSON.stringify([out.dist, out.turn, out.street, out.note, r.mini]); return out;
}
