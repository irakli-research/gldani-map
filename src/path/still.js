// What a render says about its moment: plates of liquid glass with the place, the hour, the weather, the sun, the air, the nearest stop and a small map, as on a still from a film.
// The same plates lie on the screen while one looks for the view and in the saved picture, drawn there at its own size. Only what the map knows is written: no forecast, no weather.
import { Glass } from '../gfx/glass.js';
import { sunAt, sunTimes } from '../sky.js';
import { wxText } from '../i18n.js';
import { el, clamp, lerp } from '../util.js';
import { num } from '../ui/bits.js';
import { G } from '../ui/icons.js';
import { within } from '../ui/labels.js';
import { FONT } from '../ui/marks.js';
import { survey, sheet } from '../ui/minimap.js';

/** How much is shown: nothing, time and place, everything */
export const SHOWN = ['none', 'short', 'all'];
/** Side of a plate, air between two of them, distance from the edge of the picture, corner, air inside; least and greatest width of the first plate. All for a picture of about 1440 by 810 */
const S = 160, GAP = 12, EDGE = 28, R = 26, PAD = 17, WIDE = [300, 430], FOOT = 30 /* pixels of the screen that the rights under the plates need */, HOUR = 36e5, DAY = 24 * HOUR, FIG = `"Google Sans Flex", ${FONT}`;
const INKS = { day: { text: '#14171a', soft: 'rgb(20 23 26 / .68)', thin: 'rgb(20 23 26 / .2)', chip: 'rgb(20 23 26 / .1)', sun: '#f0701f' }, night: { text: '#fff', soft: 'rgb(255 255 255 / .74)', thin: 'rgb(255 255 255 / .24)', chip: 'rgb(255 255 255 / .14)', sun: '#ffb45e' } };
const LAND = { day: { land: '#e6e8e2', green: '#cadfbe', park: '#b9d8ac', pitch: '#a9cf9f', water: '#93c3df', path: '#f4f4f0', house: '#bfc3c3', wall: '#a3a9aa', rim: '#c3c7c6', side: '#fdfdfb', main: '#ffffff' }, night: { land: '#20262a', green: '#26352c', park: '#2a4032', pitch: '#35503f', water: '#245270', path: '#363f45', house: '#465057', wall: '#5a666e', rim: '#161a1d', side: '#77838b', main: '#b9c3c9' } };
/** Colours of the European air quality index, from good to extremely poor */
const AIR = ['#4fb286', '#9ac25c', '#e8c44c', '#e6803f', '#d14a4a', '#8d3f80'];

/** Which sign stands for a weather: how it falls and looks comes before the cloud */
export const sign = (x, dark) => (x.fall > 0.05 || x.snow > 0.9 ? 'snow' : x.rain > 0.05 ? 'rain' : x.vis < 1200 || x.fog > 0.5 ? 'fog' : x.cloud > 45 ? 'cloud' : dark ? 'moon' : 'sun');
/** The place by its names. f: where, h: metres above the ground. From high up one sees a part of town, from very high the whole of it */
export function named(app, f, h) {
  const { d, t } = app, town = app.ka ? ['გლდანი', 'თბილისი'] : ['Gldani', 'Tbilisi'], m = d.md.find((q) => within(q.ring, f.x, f.y)), part = m && t.md(app.nm(m)); if (h > 900) return [town[0], town[1]]; const lake = d.lakes.find((l) => within(l.ring, f.x, f.y)); if (lake) return [app.nm(lake), town.join(', ')]; if (h > 260) return part ? [part, town.join(', ')] : town;
  let best = 48, s = null; for (const q of d.streets) { const a = (q[5] * Math.PI) / 180, dx = f.x - q[3], dy = f.y - q[4], u = clamp(dx * Math.cos(a) + dy * Math.sin(a), -q[6] / 2, q[6] / 2), D = Math.hypot(dx - Math.cos(a) * u, dy - Math.sin(a) * u); if (D < best && (q[0] || q[1])) { best = D; s = q; } }
  const st = s && app.nm({ ka: s[0], en: s[1] }); return st ? [st, [part, town[0]].filter(Boolean).join(', ')] : part ? [part, town.join(', ')] : town;
}
/** Longitude and latitude of a spot of the board, found by stepping towards it */
export function degrees(geo, x, y) { let a = 44.827, b = 41.802; for (let i = 0; i < 6; i++) { const [px, py] = geo.toBoard(a, b), e = 1e-4, [ax, ay] = geo.toBoard(a + e, b), [bx, by] = geo.toBoard(a, b + e), ux = (ax - px) / e, uy = (ay - py) / e, vx = (bx - px) / e, vy = (by - py) / e, D = ux * vy - uy * vx, dx = x - px, dy = y - py; a += (dx * vy - dy * vx) / D; b += (ux * dy - uy * dx) / D; } return [a, b]; }

/** Everything the plates say, as plain values. What is not known is null */
export function facts(app) {
  const { s, w, t, d } = app, x = app.now || app.sky(), o = w.eye, g = w.gz(o[0], o[1]), h = o[2] - g, v = w.view, near = Math.hypot(v.x - o[0], v.y - o[1]), k = near > 60 && h < 40 ? 40 / near : 1, f = { x: lerp(o[0], v.x ?? o[0], k), y: lerp(o[1], v.y ?? o[1], k) }, when = app.when(s.time), year = new Date(s.time + 4 * HOUR).getUTCFullYear(), [place, part] = named(app, f, h), at = new Date(s.time), { rise, set } = sunTimes(at);
  const wx = x.unknown ? null : x.made ? { icon: sign(x, app.dark), text: s.wx !== 'real' ? t.w.tries[s.wx] : t.w.tries.rain } : { icon: sign(x, app.dark), temp: x.temp, text: wxText(t, x.code), feels: x.feels, wind: x.wind, from: t.w.dirs[Math.round(x.windDir / 45) % 8], hum: x.hum }, air = !x.made && x.aqi != null ? { aqi: x.aqi, pm: x.pm25, k: Math.min(5, Math.floor(x.aqi / 20)) } : null;
  let stop = null; if (h < 260) { let b = 320; d.stops.forEach((q, i) => { const D = Math.hypot(q[3] - f.x, q[4] - f.y); if (D < b && q[5].length) { b = D; stop = i; } }); } const q = d.stops[stop];
  return { place, part, time: when.time, day: when.day, date: app.ka ? `${when.date}, ${year}` : `${when.date} ${year}`, wx, air, sun: { ms: s.time, rise: +rise, set: +set }, stop: q ? { id: q[0], name: app.nm({ ka: q[1], en: q[2] }), lines: q[5] } : null, at: f, h, ll: degrees(app.geo, f.x, f.y), up: Math.round(d.meta.z0 + w.gz(f.x, f.y)) };
}
/** Where the plates lie in a picture of W by H: the first at the left, the others in rows from the right corner, above each other where there is no room. u: size of everything, first: width of the first plate */
export function layout(W, H, n, first) {
  const u = clamp(Math.sqrt(W * H) / 1080, 0.6, 2.4), e = EDGE * u, low = Math.max(e, FOOT), s = S * u, g = GAP * u, room = W - 2 * e, all = n * s + (n - 1) * g, a = Math.min(first * u, room), one = !n || a + 2 * g + all <= room, per = one ? n : Math.max(Math.floor((room + g) / (s + g)), 1), rows = one ? 1 : Math.ceil(n / per), out = [[e, H - low - s - (one ? 0 : rows * (s + g)), a, s]];
  for (let i = 0; i < n; i++) { const r = Math.floor(i / per), in1 = Math.min(per, n - r * per), c = i % per; out.push([one ? W - e - (in1 - c) * s - (in1 - 1 - c) * g : e + c * (s + g), H - low - (rows - r) * s - (rows - 1 - r) * g, s, s]); } return { u, at: out };
}

export class Still {
  constructor(app, mode) { this.app = app; this.mode = SHOWN.includes(mode) ? mode : SHOWN[0]; this.c = el('canvas', { class: 'still-words', 'aria-hidden': 'true' }); this.g = this.c.getContext('2d'); this.view = { r: app.e.r, post: null, W: 1, H: 1 }; this.glass = new Glass(this.view); this.held = null; this.heard = null; this.maps = new Map(); for (const f of [`240 20px ${FIG}`, `500 20px ${FONT}`, `600 20px ${FONT}`]) document.fonts?.load(f, 'გA1').then(() => { this.key = null; app.need = true; }).catch(() => {}); }
  get on() { return this.mode !== 'none'; }
  /** From here on the plates keep what they say now, as the picture under them does */
  hold(on) { this.held = on ? this.held || facts(this.app) : null; this.key = null; }
  get now() { return this.held || facts(this.app); }
  /** What a plate is made of, in the order from left to right */
  parts(f) { return this.mode === 'all' ? ['wx', 'sun', 'air', 'stop', 'map'].filter((k) => k === 'map' || f[k]) : []; }
  /** The next departures, only for the present hour and only while the feed answers */
  listen(f) { const { app } = this, id = app.s.live && app.fleetMode === 'live' && f.stop?.id, t = performance.now(); if (!id || (this.ask?.id === id && t - this.ask.t < 25000)) return; this.ask = { id, t }; app.transit.arrivals(id).then((a) => { const L = (Array.isArray(a) ? a : a?.arrivals || []).map((q) => [String(q.route), q.min ?? q.minutes]).filter((q) => q[1] != null).sort((p, q) => p[1] - q[1]); this.heard = { id, L }; this.key = null; app.need = true; }).catch(() => {}); }
  /** Glass and writing over the picture on the screen. post: whose picture shows through */
  draw(post) {
    const { app, c, g, view } = this, { e } = app; if (!this.on) return this.c.remove(); if (!c.isConnected) document.body.append(c); view.post = post; view.W = e.W; view.H = e.H; const t = performance.now(); if (!this.f || this.key == null || (!this.held && t - this.t > 120)) { this.f = this.now; this.t = t; if (!this.held && this.mode === 'all') this.listen(this.f); } const f = this.f, L = this.plan(e.W, e.H, f), D = Math.min(devicePixelRatio || 1, 2), head = `${e.W}x${e.H}x${D}|${app.dark}|${app.s.lang}|${this.mode}|${this.aim()}|${JSON.stringify(f)}`;
    this.glass.draw(L.panes, app.dark, app.labels.m.turn || 0); if (head === this.key) return; this.key = head; const w = Math.round(e.W * D), h = Math.round(e.H * D); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); } this.write(g, L, f, w / e.W); this.rights(g, w, h, Math.round(11 * D));
  }
  /** The glass once more in a picture of another size (target), as it lies on the screen; the writing follows with write() */
  glaze(target, post) { const { app, view } = this; view.post = post; view.W = app.e.W; view.H = app.e.H; this.glass.draw(this.plan(view.W, view.H, this.now).panes, app.dark, app.labels.m.turn || 0, target); }
  print(g, W) { const { W: w, H: h } = this.app.e, f = this.now; this.write(g, this.plan(w, h, f), f, W / w); }
  close() { this.c.remove(); this.glass.t?.forEach((t) => t.dispose()); this.glass.t = null; this.glass.W = 0; this.glass.geo?.dispose(); this.glass.scene?.children[0].material.dispose(); this.glass.at = null; this.maps.clear(); this.held = null; }

  plan(W, H, f) { const { g } = this, n = this.parts(f); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const wide = (t, font) => ((g.font = font), g.measureText(t).width), pin = 24, temp = this.mode === 'short' && f.wx ? 100 : 0, first = clamp(Math.max(wide(f.place, `600 18px ${FONT}`) + pin, wide(f.part, `500 13.5px ${FONT}`) + pin, wide(`${f.day}, ${f.date}`, `500 14.5px ${FONT}`), 190 + temp) + 2 * PAD + 4, ...WIDE); g.restore(); const L = layout(W, H, n.length, first); return { ...L, n, panes: L.at.map(([x, y, w, h]) => [x, y, w, h, [R * L.u, R * L.u, R * L.u, R * L.u], 1, 1]) }; }
  /** The way the camera looks, as an angle of the compass, and half of what it takes in */
  aim() { const { e, d } = this.app, m = e.cam.matrixWorld.elements; return [Math.round((((Math.atan2(-m[8], -m[9]) * 180) / Math.PI + d.meta.bearing + 360) % 360) * 2) / 2, Math.atan(1 / e.cam.projectionMatrix.elements[0])]; }

  /** The map's rights and the credit that its data ask for, in the lower right corner. H: height of the picture in pixels of the canvas */
  rights(g, W, H, least = 11) { const s = Math.max(Math.round(H / 130), least); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgb(0 0 0 / .6)'; g.shadowBlur = s / 3; g.fillStyle = 'rgb(255 255 255 / .85)'; let x = W - s; for (const [q, f] of [['OpenStreetMap'], ['© ', 1], [`${this.app.t.rights}    `], ['© ', 1]]) { g.font = f ? `${s}px Arial, sans-serif` : `500 ${s}px 'Google Sans', sans-serif`; g.fillText(q, x, H - s); x -= g.measureText(q).width; } g.restore(); }
  /** k: pixels of this canvas for one of the screen */
  write(g, L, f, k) {
    const I = INKS[this.app.dark ? 'night' : 'day'], at = (i, draw) => { const [x, y, w, h] = L.at[i]; g.save(); g.setTransform(k * L.u, 0, 0, k * L.u, x * k, y * k); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; draw(w / L.u, h / L.u); g.restore(); }; this.px = k * L.u;
    at(0, (w, h) => this.clock(g, I, f, w, h)); L.n.forEach((n, i) => at(i + 1, (w, h) => this[n](g, I, f, w, h)));
  }
  /** One line of writing, a little narrower or cut where there is no room for it. Returns its width */
  text(g, t, x, y, px, col, weight = 500, max = 1e4, o = {}) { const F = (s) => `${weight} ${s}px ${o.fig ? FIG : FONT}`; g.font = F(px); g.letterSpacing = `${o.track || 0}px`; g.fillStyle = col; let w = g.measureText(t).width; if (w > max) { g.font = F(Math.max(px * (max / w), px * 0.84)); w = g.measureText(t).width; while (w > max && t.length > 2) { t = `${t.slice(0, -2).trimEnd()}…`; w = g.measureText(t).width; } } g.textAlign = o.right ? 'right' : 'left'; g.fillText(t, x, y); g.letterSpacing = '0px'; return w; }
  /** A name in one line, or in two if it is too long for one */
  wrap(g, t, max, font = `600 14.5px ${FONT}`) { const rows = ['']; g.font = font; for (const q of t.split(' ')) { const now = rows.at(-1), more = now ? `${now} ${q}` : q; if (now && rows.length < 2 && g.measureText(more).width > max) rows.push(q); else rows[rows.length - 1] = more; } return rows; }
  icon(g, name, x, y, s, col) { g.save(); g.translate(x, y); g.scale(s / 24, s / 24); g.fillStyle = col; g.fill(new Path2D(G[name] || G.dot), 'evenodd'); g.restore(); }
  clock(g, I, f, w, h) {
    const r = w - PAD; this.icon(g, 'pin', PAD - 2, 15.5, 19, I.text); this.text(g, f.place, PAD + 23, 31, 18, I.text, 600, r - PAD - 23); this.text(g, f.part, PAD + 23, 49, 13.5, I.soft, 500, r - PAD - 23); this.text(g, f.time, PAD - 3, 117, 70, I.text, 240, 210, { fig: true, track: -3 }); this.text(g, `${f.day}, ${f.date}`, PAD, h - 18, 14.5, I.text, 500, r - PAD);
    if (this.mode === 'short' && f.wx) { const { wx } = f; if (wx.temp != null) { const t = this.text(g, `${num(wx.temp)}°`, r + 2, 117, 34, I.text, 260, 90, { fig: true, right: true, track: -1 }); this.icon(g, wx.icon, r - t - 31, 92, 26, I.text); } else this.icon(g, wx.icon, r - 32, 87, 32, I.text); }
  }
  wx(g, I, { wx }, w, h) {
    const { w: t } = this.app.t, r = w - PAD; this.icon(g, wx.icon, r - 29, 17, 30, wx.icon === 'sun' ? I.sun : I.text); if (wx.temp == null) { this.text(g, wx.text, PAD, h - 18, 17, I.text, 600, r - PAD); return; } this.text(g, `${num(wx.temp)}°`, PAD - 2, 55, 50, I.text, 250, 92, { fig: true, track: -2 });
    const rows = this.wrap(g, wx.text, r - PAD); rows.forEach((q, i) => this.text(g, q, PAD, 86 + i * 17, 14.5, I.text, 600, r - PAD)); [[t.feels, `${num(wx.feels)}°`], [t.wind, `${num(wx.wind, 1)} ${t.ms} ${wx.from}`], [t.hum, `${num(wx.hum)} %`]].slice(0, 4 - rows.length).forEach(([a, b], i) => { const y = h - 18 - (3 - rows.length - i) * 17.5, q = this.text(g, b, r, y, 12.5, I.text, 500, 80, { right: true }); this.text(g, a, PAD, y, 12.5, I.soft, 500, r - PAD - q - 6); });
  }
  /** The height of the sun through the day, the horizon, and where it stands now */
  sun(g, I, { sun }, w, h) {
    const t = this.app.t.time, r = w - PAD, hm = (ms) => this.app.when(ms).time, next = sun.ms < sun.rise ? [t.rise, sun.rise] : sun.ms < sun.set ? [t.set, sun.set] : [t.rise, +sunTimes(new Date(sun.ms + DAY)).rise]; this.text(g, next[0], PAD, 29, 12.5, I.soft, 500, r - PAD); this.text(g, hm(next[1]), PAD - 1, 60, 31, I.text, 260, r - PAD, { fig: true, track: -1 });
    const day = Math.floor((sun.ms + 4 * HOUR) / DAY) * DAY - 4 * HOUR; if (this.sunKey !== day) { this.sunKey = day; this.alts = Array.from({ length: 73 }, (_, i) => sunAt(new Date(day + (i / 72) * DAY)).alt); } const top = 78, low = h - 19, hi = Math.max(...this.alts), lo = Math.min(...this.alts), Y = (a) => lerp(low, top, (a - lo) / (hi - lo)), X = (k) => lerp(PAD, r, k), line = (A, B) => { g.save(); g.beginPath(); g.rect(0, A, w, B - A); g.clip(); g.beginPath(); this.alts.forEach((a, i) => g[i ? 'lineTo' : 'moveTo'](X(i / 72), Y(a))); g.stroke(); g.restore(); }, hz = Y(0), k = (sun.ms - day) / DAY, a = sunAt(new Date(sun.ms)).alt, px = X(k), py = Y(a);
    g.lineCap = g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = I.thin; line(hz, h); g.strokeStyle = I.text; line(0, hz); g.lineWidth = 1; g.strokeStyle = I.thin; g.beginPath(); g.moveTo(PAD - 6, hz); g.lineTo(r + 6, hz); g.stroke(); const up = a > -0.3; if (up) { const q = g.createRadialGradient(px, py, 2, px, py, 15); q.addColorStop(0, I.sun); q.addColorStop(1, 'rgb(255 160 60 / 0)'); g.globalAlpha = 0.55; g.fillStyle = q; g.beginPath(); g.arc(px, py, 15, 0, 7); g.fill(); g.globalAlpha = 1; } g.fillStyle = up ? I.sun : I.soft; g.beginPath(); g.arc(px, py, up ? 6 : 4.5, 0, 7); g.fill(); if (up) { g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke(); }
  }
  air(g, I, { air }, w, h) {
    const t = this.app.t.w, r = w - PAD, L = r - PAD; this.text(g, t.air, PAD, 29, 12.5, I.soft, 500, L); this.text(g, num(air.aqi), PAD - 2, 76, 46, I.text, 250, L, { fig: true, track: -2 }); this.text(g, t.aqi[air.k], PAD, 99, 14.5, I.text, 600, L);
    const y = 115, q = g.createLinearGradient(PAD, 0, r, 0), x = PAD + clamp(air.aqi / 120, 0.03, 0.97) * L; AIR.forEach((c, i) => q.addColorStop(i / 5, c)); g.fillStyle = q; g.beginPath(); g.roundRect(PAD, y, L, 6, 3); g.fill(); g.fillStyle = '#fff'; g.strokeStyle = 'rgb(20 23 26 / .55)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y + 3, 5.5, 0, 7); g.fill(); g.stroke(); if (air.pm != null) { const n = this.text(g, num(air.pm), r, h - 18, 12.5, I.text, 500, 60, { right: true }); this.text(g, 'PM2.5', PAD, h - 18, 12.5, I.soft, 500, L - n - 6); }
  }
  /** The nearest stop: its name and either what comes next or the lines that stop there */
  stop(g, I, { stop }, w, h) {
    const t = this.app.t, r = w - PAD, L = r - PAD; this.icon(g, 'bus', PAD - 2, 16, 19, I.text); const rows = this.wrap(g, stop.name, L); rows.forEach((q, i) => this.text(g, q, PAD, 55 + i * 18, 14.5, I.text, 600, L)); const y0 = 55 + (rows.length - 1) * 18 + 14, next = this.heard?.id === stop.id ? this.heard.L : [];
    if (next.length) { next.slice(0, rows.length > 1 ? 3 : 4).forEach(([a, m], i) => { const y = y0 + 12 + i * 19, q = this.text(g, `${m} ${t.tr.min}`, r, y, 13, I.text, 500, 70, { right: true }); this.text(g, a, PAD, y, 13, I.text, 600, L - q - 6); }); return; }
    let x = PAD, y = y0; g.font = `600 12.5px ${FONT}`; for (const [i, q] of stop.lines.entries()) { const b = g.measureText(q).width + 13; if (x + b > r + 1) { x = PAD; y += 24; } if (y + 20 > h - 12) break; g.fillStyle = I.chip; g.beginPath(); g.roundRect(x, y, b, 20, 7); g.fill(); this.text(g, q, x + 6.5, y + 14.5, 12.5, I.text, 600); x += b + 4; g.font = `600 12.5px ${FONT}`; }
  }
  /** The surroundings with north up, where the picture was taken and which way it looks */
  map(g, I, f, w, h) {
    const { app } = this, dark = app.dark, o = app.w.eye, v = app.w.view, [a, half] = this.aim(), far = Math.hypot(v.x - o[0], v.y - o[1]), span = 360 * 1.25 ** Math.round(Math.log(clamp(Math.max(far * 3, f.h * 4), 360, 3600) / 360) / Math.log(1.25)), q = 6, k = Math.SQRT2 + 0.2, side = span * k, z = (w - 2 * q) * k, step = span / 10, cx = Math.round(o[0] / step) * step, cy = Math.round(o[1] / step) * step, n = Math.min(Math.ceil(z * this.px), 1600), key = `${cx},${cy},${span},${n},${dark}`;
    let m = this.maps.get(key); if (!m) { if (this.maps.size > 1) this.maps.clear(); m = sheet((this.town ??= survey(app.d, app.w.model.list)), LAND[dark ? 'night' : 'day'], n / side, cx - side / 2, cy + side / 2, n, app.past ? app.s.year : 1e4); this.maps.set(key, m); } // painted a little larger than it is shown, so that not every step needs a new one
    g.save(); g.beginPath(); g.roundRect(q, q, w - 2 * q, h - 2 * q, R - q); g.clip(); g.save(); g.translate(w / 2, h / 2); g.rotate((app.d.meta.bearing * Math.PI) / 180); g.globalAlpha = 0.9; g.drawImage(m, -z / 2 + ((cx - o[0]) / side) * z, -z / 2 - ((cy - o[1]) / side) * z, z, z); g.restore(); g.save(); g.translate(w / 2, h / 2); g.rotate((a * Math.PI) / 180); const A = clamp(half, 0.2, 1), l = w * 0.4, c = g.createRadialGradient(0, 0, 4, 0, 0, l); c.addColorStop(0, 'rgb(240 112 31 / .75)'); c.addColorStop(1, 'rgb(240 112 31 / 0)'); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, l, -Math.PI / 2 - A, -Math.PI / 2 + A); g.fill(); g.restore();
    g.fillStyle = '#f0701f'; g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.beginPath(); g.arc(w / 2, h / 2, 5.6, 0, 7); g.fill(); g.stroke(); const veil = g.createLinearGradient(0, h - 42, 0, h); veil.addColorStop(0, dark ? 'rgb(18 22 25 / 0)' : 'rgb(244 245 241 / 0)'); veil.addColorStop(0.7, dark ? 'rgb(18 22 25 / .82)' : 'rgb(244 245 241 / .86)'); g.fillStyle = veil; g.fillRect(0, h - 42, w, 42); g.restore(); const [lon, lat] = f.ll; this.text(g, `${lat.toFixed(4)}, ${lon.toFixed(4)}`, PAD, h - 17, 11.5, I.text, 500, w - 2 * PAD);
  }
}
