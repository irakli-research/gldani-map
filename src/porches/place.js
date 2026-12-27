// The stairwell entrances of the blocks: what stands before each door and how high its threshold lies over the yard.
// Where the doors are comes from the data (blocks.json, made by pipeline/doors.py): mapped ones as they are, the others by a rule.
// The form of an entrance is typical for its series and period, not one that was seen.
import { clamp, hash } from '../util.js';
import { STYLE as S } from '../world/facade.js';

export const FORM = { pylon: 0, post: 1, slab: 2, vault: 3, hut: 4, tower: 5, lobby: 6, back: 7 };
/** half: half the width of the landing, deep: its depth, roof: underside of the canopy over the threshold, door: how far the door stands before the wall */
export const SIZE = [
  { half: 1.45, deep: 1.5, roof: 2.5, door: 0 }, { half: 1.45, deep: 1.6, roof: 2.5, door: 0 }, { half: 1.35, deep: 1.25, roof: 2.45, door: 0 }, { half: 1.4, deep: 1.5, roof: 2.35, door: 0 },
  { half: 1.35, deep: 2.1, roof: 2.42, door: 1.5 }, { half: 1.85, deep: 1.9, roof: 2.5, door: 0 }, { half: 1.6, deep: 1.7, roof: 2.62, door: 0 }, { half: 0.85, deep: 0.95, roof: 2.35, door: 0 },
];
export const DOOR = { steel: 0, glazed: 1, open: 2, lobby: 3, plain: 4 };
/** Paint of the door leaves */
export const LEAF = ['#43301f', '#24402f', '#3d4144', '#2c4259', '#5e3626', '#74797b', '#6b5138', '#2b2c2d'];
/** Height and depth of a step */
export const RISER = 0.165, TREAD = 0.3;

const F = FORM, D = DOOR, SHARE = { [S.castle]: [[F.pylon, 5], [F.slab, 3], [F.vault, 2], [F.hut, 1]], [S.white]: [[F.slab, 4], [F.post, 3], [F.pylon, 2], [F.vault, 2], [F.hut, 0.6]], [S.lattice]: [[F.pylon, 4], [F.post, 3], [F.vault, 1.5], [F.hut, 1.5]], [S.tower]: [[F.tower, 5], [F.vault, 1]], [S.frame16]: [[F.tower, 5], [F.post, 1]], [S.mono]: [[F.tower, 2], [F.lobby, 1]], [S.modern]: [[F.lobby, 1]] }, OTHER = [[F.slab, 4], [F.post, 3], [F.pylon, 2], [F.vault, 1.5], [F.hut, 1]];
const draw = (L, h) => { let v = h * L.reduce((a, p) => a + p[1], 0); for (const [k, w] of L) if ((v -= w) < 0) return k; return L[0][0]; };

/**
 * One entrance. b: the building, q: { n: number of the stair (0 if not known), back }, x, y: middle of the door on the wall, a: direction of the wall,
 * wall: colour of the house, ground: height of the yard. The street is at (sin a, -cos a).
 */
export function porch(b, q, x, y, a, wall, ground) {
  const r = (k) => hash(b.id * 7919 + Math.round(x * 3) * 31 + Math.round(y * 3) * 17 + k * 977), own = (k) => hash(b.id * 131 + k * 53), n = [Math.sin(a), -Math.cos(a)];
  // the block was built with one kind of entrance; here and there the people of a stair have put up their own
  const list = SHARE[b.style] || OTHER, form = q.back ? F.back : r(1) < 0.8 ? draw(list, own(1)) : draw(list, r(2)), { half, deep } = SIZE[form], at = (u, v) => ground(x + Math.cos(a) * u + n[0] * v, y + Math.sin(a) * u + n[1] * v), g = Math.max(at(0, deep + 0.6), at(-half * 0.7, deep + 0.3), at(half * 0.7, deep + 0.3), at(0, 0.4) - 0.1);
  // the threshold: a few steps over the yard, below the floor of the first flats, from where the inner stairs go on
  const floor = b.zg + b.plinth, most = Math.floor((floor - 0.1 - g) / RISER), want = q.back ? 1 + Math.floor(r(3) * 2) : 1 + Math.floor((own(2) * 0.6 + r(3) * 0.4) * 5), steps = clamp(want, 1, Math.max(1, most)), z = g + steps * RISER, low = Math.min(at(-half, 0.3), at(half, 0.3), at(-half, deep + 1.2), at(half, deep + 1.2)), end = deep + (steps - 1) * TREAD, yard = [[-half - 0.2, end + 1.15], [half + 0.2, end + 1.15], [half + 0.2, end], [-half - 0.2, end]].map(([u, v]) => at(u, v) - z);
  const h = r(4), door = form === F.back ? D.plain : form === F.lobby ? D.lobby : form === F.tower ? (h < 0.55 ? D.glazed : h < 0.85 ? D.steel : D.lobby) : h < 0.56 ? D.steel : h < 0.8 ? D.glazed : D.open;
  return { id: b.id, x, y, a, z, g, low, yard, n: q.n || 0, back: !!q.back, form, half, deep, steps, rise: z - g, door, leaf: form === F.lobby ? 7 : Math.min(6, Math.floor((r(5) < 0.55 ? own(3) : r(6)) * 7)), wall, seed: r(7), lamp: r(8) < (q.back ? 0.4 : 0.78), h: r(9) };
}
/** Where another house stands close before the door there is only room for one step under a small roof */
export function narrow(p) { const { half, deep } = SIZE[F.back]; return Object.assign(p, { form: F.back, half, deep, steps: 1, yard: p.yard.map((h) => h + p.z - p.g - RISER), z: p.g + RISER, rise: RISER, door: D.plain }); }
/** Height of the floor before an entrance, v metres from the wall, or null where the yard begins */
export const tread = (p, v) => (v < p.deep ? p.z : v < p.deep + (p.steps - 1) * TREAD ? p.z - (Math.ceil((v - p.deep) / TREAD) * p.rise) / p.steps : null);
/** How far an entrance reaches into the yard, steps and all */
export const reachOf = (p) => p.deep + (p.steps - 1) * TREAD;
/** Is a spot on an entrance or right before it? */
export const before = (p, x, y, side = 0.3, more = 1.6) => { const c = Math.cos(p.a), s = Math.sin(p.a), dx = x - p.x, dy = y - p.y, u = dx * c + dy * s, v = dx * s - dy * c; return Math.abs(u) < p.half + side && v > -0.3 && v < reachOf(p) + more; };

/** Squares of 16 m with the entrances in them */
export function table(list, D = 16) { const m = new Map(), key = (x, y) => Math.floor(x / D) * 8192 + Math.floor(y / D); for (const p of list) { const k = key(p.x, p.y); m.has(k) ? m.get(k).push(p) : m.set(k, [p]); } return (x, y) => { const o = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) o.push(...(m.get(key(x + i * D, y + j * D)) || [])); return o; }; }
/** Clears the way to the doors: trees, plot walls, street furniture and parked cars that would stand in it, and what hangs on the wall over them */
export function clear(st, list, inst) {
  const near = table(list), hit = (x, y, side, more) => near(x, y).some((p) => before(p, x, y, side, more)), B = st.bin, n = { trees: 0, walls: 0, cars: 0, things: 0 };
  for (let i = 0; i < B.v_k.length; i++) if (B.v_h[i] && hit(st.v_xy[i * 2], st.v_xy[i * 2 + 1], 0.4, 3.2)) { B.v_h[i] = 0; n.trees++; }
  for (const k of ['ac', 'dish', 'cloth']) if (inst?.[k]) { const was = inst[k].length; inst[k] = inst[k].filter((r) => !near(r[0], r[1]).some((p) => p.id === r.at(-1) && before(p, r[0], r[1], 0.6, 0) && r[2] < p.z + 3.4)); n.things += was - inst[k].length; }
  const cars = [...st.c_a.keys()].filter((i) => !hit(st.c_xy[i * 2], st.c_xy[i * 2 + 1], 1.4, 2.4)); n.cars = st.c_a.length - cars.length; if (n.cars) { st.c_xy = Float32Array.from(cars.flatMap((i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1]])); st.c_a = Float32Array.from(cars.map((i) => st.c_a[i])); }
  const post = [...B.f_k.keys()].filter((i) => !hit(st.f_xy[i * 2], st.f_xy[i * 2 + 1], 0.2, 1.2)); if (post.length < B.f_k.length) { n.things += B.f_k.length - post.length; st.f_xy = Float32Array.from(post.flatMap((i) => [st.f_xy[i * 2], st.f_xy[i * 2 + 1]])); st.f_a = Float32Array.from(post.map((i) => st.f_a[i])); for (const f of ['f_k', 'f_h']) B[f] = B[f].constructor.from(post.map((i) => B[f][i])); }
  return n;
}
