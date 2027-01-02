// The 3D district: loads the data, builds every part and keeps them in step with the camera, the clock and the weather.
import * as THREE from 'three';
import { Turf } from './turf.js';
import { Engine } from '../gfx/engine.js';
import { U, once, pic, tier } from '../gfx/common.js';
import { Eye } from './eye.js';
import { Ground } from './ground.js';
import { buildContext } from './context.js';
import { buildBuildings } from './buildings.js';
import { City } from './city.js';
import { Own } from './own.js';
import { Trees } from './trees.js';
import { Fields } from './fields.js';
import { Props } from './props.js';
import { Fleet } from './fleet.js';
import { LaneSign } from './sign.js';
import { Water } from './water.js';
import { Shops } from '../shops/shops.js';
import { Dogs } from '../dogs/dogs.js';
import { Bike } from '../bike/bike.js';
import { Drone } from '../drone/drone.js';
import { Cats } from '../cats/cats.js';
import { People } from '../people/people.js';
import { Yard } from '../yard/yard.js';
import { Lane } from '../lane/lane.js';
import { tidy } from '../lane/place.js';
import { settle } from '../hall/place.js';
import { sunAt, moonAt } from '../sky.js';
import { Bounce } from '../gfx/bounce.js';
import { season } from './season.js';
import { Leaves } from './leaves.js';
import { Traffic } from '../traffic/traffic.js';
import { Crowd } from '../crowd/crowd.js';
import { Play } from '../play/play.js';
import { Patrol } from '../patrol/patrol.js';
import { Sport } from '../sport/sport.js';
import { clear, glow, pitches, ways } from '../sport/place.js';
import { PADEL, lights } from '../sport/padel.js';
import { Walkways } from '../walkway/walkway.js';
import { clear as tread, raise } from '../walkway/place.js';
import { Under } from '../under/under.js';
import { Circle } from '../circle/circle.js';
import { Banks } from '../banks/banks.js';
import { Flags } from '../flags/flags.js';
import { clear as pave } from '../circle/place.js';
import { clear as park } from '../vekua/place.js';
import { clear as open } from '../solo/place.js';
import { avenue, kerbs } from '../rows/place.js';
import { plain } from './homes.js';
import { cemetery } from './graves.js';
import { Inside } from '../inside/inside.js';
import { Porches } from '../porches/porches.js';
import { clear as doorways } from '../porches/place.js';
import { machines } from './machines.js';
import { Names } from './names.js';
import { bays } from './bays.js';
import { Compass } from './compass.js';
import { clamp, lerp, smooth } from '../util.js';

const texture = async (url) => { const img = await createImageBitmap(await (await fetch(url)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return once(t); };
/** Day of the year to "how green is it": 0 bare winter, 1 full summer (Tbilisi) */
export const greenness = (d) => season(d).leaf;

/** Share of the rooms with a light on at an hour of the day. Without a step anywhere, at midnight neither: a day that plays would show it */
export const evening = (h) => { const n = h < 5 ? h + 24 : h; return n < 7 ? 0.06 + (n - 5) * 0.14 : n < 22.5 ? lerp(lerp(0.34, 0.15, smooth(8.75, 9.25, n)), 0.3 + 0.32 * smooth(16, 19.5, n), smooth(15.75, 16.25, n)) : 0.62 - 0.56 * smooth(22.5, 25, n); };

/** The land around the district from above, bare and green, near and far */
export const pictures = () => Promise.all(['near-summer', 'far-summer', 'near-winter', 'far-winter'].map((n) => texture(pic(`ctx-${n}`))));

export class World {
  constructor(canvas, { d, st, ctx, art, blocks, transport, objects, places, names, sport }, opt = {}) { this.e = new Engine(canvas, opt); Object.assign(this, { d, st, ctx, art, blocks, transport, objects, places: places?.p, lines: names, pitch: sport }); this.view = { x: 145, y: 60, z: 40, dist: 2600, az: 200, el: 38 }; this.date = new Date(); this.wx = null; this.eye = [0, 0, 0]; }
  async build(step = () => {}) {
    const { d, st, ctx, e } = this; settle(tidy(st)); avenue(kerbs(st)); plain(st, d); st.graves = cemetery(d); tread(st); raise(d.bin); pave(st); park(st); open(st); if (this.pitch) { const { odd, gone } = this.pitch, list = pitches(this.pitch); d.sport = { list, odd, gone }; clear(st, [...list, PADEL]); } bays(st); const pause = () => new Promise((r) => setTimeout(r)); step(0.05); const [near, far, nearW, farW] = this.art || (await pictures()); step(0.25); this.around = buildContext(e, d, ctx, { near, far, nearW, farW }); await pause(); step(0.35);
    this.ground = new Ground(e, d, st, ctx, { near }); await pause(); step(0.55); const D = d.streetDist || (() => 99); this.model = buildBuildings(d, this.blocks, D); doorways(st, this.model.inst.porch, this.model.inst); machines(st, this.places || [], this.model.grid); await pause(); step(0.75); const dim = { uDim: { value: 0 } }; this.shops = new Shops(e, d, this.places, this.model, dim); await pause(); this.city = new City(e, this.model, dim); this.porches = new Porches(e, this.model.inst.porch, this.city.u); this.own = new Own(e, this.city, this.model.list, d.ground); await pause(); step(0.82); this.trees = new Trees(e, d, st); this.leaves = new Leaves(e, this.trees); await pause(); step(0.88); this.fields = new Fields(e, d, this.model.list, st, this.model.inst.porch, this.shops.list || [], d.sport ? [...glow(d.sport.list), ...lights()] : []); this.bounce = new Bounce(e, this.fields, this.ground.lv[3].rt.texture); this.props = new Props(e, d, st, this.model, this.transport, this.objects); await pause(); step(0.94); this.water = new Water(e, d); this.dogs = new Dogs(e, d, st); this.bike = new Bike(e, this); this.drone = new Drone(e, this); this.sign = new LaneSign(e, (x, y) => this.gz(x, y)); this.lane = new Lane(e, (x, y) => this.gz(x, y)); this.traffic = new Traffic(e, d, st.ways, (x, y) => this.gz(x, y)); this.crowd = new Crowd(this); this.play = new Play(this); this.patrol = new Patrol(this); this.paths = new Walkways(e, (x, y) => this.gz(x, y), this.model.list); this.banks = new Banks(e, d); this.inside = new Inside(this); this.flags = new Flags(e, (x, y) => this.gz(x, y)); this.circle = new Circle(e, (x, y) => this.gz(x, y)); this.under = new Under(e, (x, y) => this.gz(x, y)); if (d.sport) { const { near, taken } = ways(st, d.sport.list), built = (x, y) => !!this.model.grid.at(x, y); this.sport = new Sport(e, [...d.sport.list, PADEL], d.sport.odd, { gz: (x, y) => this.gz(x, y), D: near, built, free: (x, y) => !built(x, y) && !taken(x, y) }); } { const h = this.model.list.find((b) => b.model?.form === 'aframe'); if (h) { this.people = new People(e, h.model, (x, y) => this.gz(x, y)); this.yard = new Yard(e, h.model, (x, y) => this.gz(x, y)); this.cats = new Cats(e, h.model, (x, y) => this.gz(x, y), (x, y, z) => this.sees(x, y, z, 6)); } } if (this.lines) this.names = new Names(this, this.lines); this.compass = new Compass(this); this.parts = [this.porches, this.trees, this.leaves, this.props, this.shops, this.water, this.dogs, this.people, this.yard, this.cats, this.sign, this.lane, this.traffic, this.crowd, this.play, this.patrol, this.sport, this.paths, this.banks, this.inside, this.flags, this.circle, this.under, this.bike, this.drone, this.names, this.compass].filter(Boolean); await pause(); return this;
  }
  /** Everything that follows from the moment and the weather. all: also what goes by the hour or the season; while the day plays most pictures only ask for the light */
  setTime(date, wx, all = true) {
    this.date = date; this.wx = wx; const sun = sunAt(date), moon = moonAt(date), h = (date.getTime() / 36e5 + 4) % 24, ev = evening(h); U.uLit.value = ev; U.uWind.value.set(Math.cos(wx?.windAng || 0) * (wx?.wind || 0), Math.sin(wx?.windAng || 0) * (wx?.wind || 0)); U.uWet.value = clamp(wx?.soak ?? ((wx?.rain || 0) > 0.05 ? 1 : wx?.wet || 0)); U.uSnow.value = clamp(wx?.snow || 0); this.water?.set(wx); if (all) this.hourly(date, wx, sun); this.e.light({ sun, moon, ms: +date }, wx || { cloud: 20 }, this.d.meta.bearing);
  }
  hourly(date, wx, sun) {
    const y = season(date), g = y.leaf; U.uSummer.value = g; this.fields?.leafy(g); this.leaves?.set(y.fall); U.uSeason.value.set(y.bloom, y.young, y.turn, y.petals > 0 ? -y.petals : y.down); if (window.__ctxU) window.__ctxU.uMix.value = g;
    this.props?.setDate(date); this.city?.setDate(date); this.shops?.setTime(date); this.own?.setTime(date, wx); this.traffic?.setTime(date); this.crowd?.setTime(date, wx); this.inside?.setTime(date, wx); this.flags?.setTime(date, wx); this.people?.setTime(date, wx, sun.alt < -4); this.cats?.setTime(date, wx, sun.alt < -4); this.dogs?.setTime(date); this.yard?.setTime(date, wx); const mark = g + y.young * 0.7; if (Math.abs(mark - (this.g ?? mark)) > 0.03 || this.g == null) { this.g = mark; this.ground?.refresh(); }
  }
  place() {
    const v = this.view; if (v.eye) { this.eye = v.eye; this.e.look(v.eye, v.aim || [v.x, v.y, v.z], v.near, v.roll); return this; } const a = (v.az * Math.PI) / 180, el = (v.el * Math.PI) / 180, c = Math.cos(el) * v.dist, eye = [v.x + Math.sin(a) * c, v.y + Math.cos(a) * c, v.z + Math.sin(el) * v.dist]; const gr = v.low ? eye[2] - 9 : this.gz(eye[0], eye[1]) /* below the street the passage itself says how low one stands */, g = gr + clamp(v.dist * 0.17, 0.5, 1.6); if (this.model && !v.low && v.el > 0 && eye[2] < gr + 75) { const b = this.paths?.inside(eye[0], eye[1], eye[2] - 1.6) ? null : this.model.grid.at(eye[0], eye[1]); this.up = Math.max(b && b.kind !== 11 && eye[2] < b.top + 2 && !(eye[2] < b.under?.(eye[0], eye[1])) ? b.top + 2 - eye[2] : 0, (this.up || 0) * 0.86); if (this.up > 0.05) eye[2] += this.up; } if (eye[2] < g) eye[2] = g; this.eye = eye; const near = v.low ? 0.12 : clamp(Math.min(v.dist * 0.04, (eye[2] - g + 1.7) * 0.4), 0.15, 60); this.e.look(eye, [v.x, v.y, v.z], near); return this;
  }
  /** What a screen position shows: the first building or ground its ray meets */
  pick(px, py) {
    const d = this.e.ray(px, py), o = this.eye, m = this.d.meta, high = this.high ?? (this.high = this.model.list.reduce((a, b) => Math.max(a, b.top), 0) + 2); let t = 0; if (this.view.low) { const h = this.under.ray(o, d); if (h.t == null) return { ...h, b: null, t: Math.hypot(h.x - o[0], h.y - o[1], h.z - o[2]) }; t = h.t; } if (o[2] > high) { if (d[2] > -1e-4) return null; t = (high - o[2]) / d[2]; }
    const hit = (t) => { const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t, on = x > m.x0 && x < m.x1 && y > m.y0 && y < m.y1, b = on ? this.model.grid.at(x, y) : null, g = this.under?.level(x, y) ?? this.gz(x, y); return z <= g ? { x, y, z: g, b: null } : b && z < (b.over ? b.over(x, y) : (b.zr ?? b.zt) + 0.3) && b.kind !== 11 && !(z < b.under?.(x, y)) ? { x, y, z, b } : null; };
    for (let a = t; t < 9000; a = t, t += clamp(t * 0.004, 0.7, 5)) { if (o[2] + d[2] * t > high + 1 && d[2] > 0) return null; const h = hit(t); if (!h) continue; let lo = a, hi = t; for (let i = 0; i < 9; i++) { const q = (lo + hi) / 2; hit(q) ? (hi = q) : (lo = q); } return { ...(hit(hi) || h), t: hi }; } return null;
  }
  /** Can the eye see a point? Marches over the height map, so it knows terrain and buildings, not trees */
  /** The camera direction nearest to the present one from which a spot is not hidden behind a building */
  open(x, y, z, dist, el, az, skip = 3) { const at = (a, h) => { const r = (a * Math.PI) / 180, q = (h * Math.PI) / 180, c = Math.cos(q) * dist; return [x + Math.sin(r) * c, y + Math.cos(r) * c, this.gz(x, y) + Math.sin(q) * dist]; }; for (let h = el; h <= 66; h += 10) for (const a of [0, 22, -22, 45, -45, 70, -70, 95, -95, 120, -120, 150, -150, 180]) { const e = at(az + a, h), b = this.model.grid.at(e[0], e[1]); if ((!b || b.kind === 11 || e[2] > b.top + 3) && this.sees(x, y, z, skip, e)) return { az: az + a, el: h }; } return { az, el }; }
  sees(x, y, z, skip = 4, e = this.eye) { const dx = e[0] - x, dy = e[1] - y, L = Math.hypot(dx, dy), s = (e[2] - z) / (L || 1), f = this.fields; for (let r = skip, st = 3; r < Math.min(L - 3, 420); r += st, st *= 1.05) { const t = f.top(x + (dx / L) * r, y + (dy / L) * r); if (t != null && t > z + s * r + 0.6) return false; } return true; }
  fleetFor(routes) { this.fleet = new Fleet(this.e, this.d, routes, this.transport); this.props.halts.setRoutes(routes); return this.fleet; }
  gz(x, y) { const m = this.d.meta; return x > m.x0 && x < m.x1 && y > m.y0 && y < m.y1 ? this.d.ground(x, y) : this.ctx.ground ? this.ctx.ground(x, y) : 40; }
  frame(t, force) {
    const { e, view: v } = this; e.resize(); this.place(); const dx = v.x - this.eye[0], dy = v.y - this.eye[1], L = Math.hypot(dx, dy) || 1, high = this.eye[2] - v.z, look = v.tip ?? Math.atan2(high, L); if (high < 90 && !e.grain.on) e.grain.load(); this.ground.update(this.eye, [dx / L, dy / L], high, look + (e.cam.fov * Math.PI) / 360, U.uPx.value, force); { const low = this.eye[2] - this.gz(this.eye[0], this.eye[1]); if (low < 16 && !this.turf && tier.fine && (e.quiet || force)) this.turf = new Turf(e, this.ground.gu, this); this.turf?.update(this.eye, low, force); } this.city.update(this.eye, e.q.near); this.own.update(this.eye); const f = Math.min(L, 40 + high * 1.6), reach = L < 12 ? 12 : f; this.ground.wet(this.wx, [this.eye[0] + (dx / L) * reach, this.eye[1] + (dy / L) * reach], Math.max(this.eye[2] - this.gz(this.eye[0], this.eye[1]), 0), look); e.focus = [this.eye[0] + (dx / L) * f, this.eye[1] + (dy / L) * f, v.z]; e.fr = v.fr ?? lerp(15, clamp(high * 0.75 + 45, 60, 1100), smooth(4, 14, v.dist)); /* close by, small things cast sharp shadows too */ for (const p of this.parts || []) p.update?.(this, t); const more = this.bounce.update(force); if (more) e.dirty = true; this.seen ??= new Eye(this); const adjusting = this.seen.update(t, force); e.render(t, force); if (adjusting || more || this.ground.more) e.dirty = true;
  }
}
