// Sun and moon position for Gldani and the light they give the drawing.
import { lerp, clamp, smooth, mixc } from './util.js';
const R = Math.PI / 180, LAT = 41.802, LON = 44.827;

/** Solar position (NOAA algorithm). az: degrees clockwise from north, alt: degrees above horizon incl. refraction */
export function sunAt(date, lat = LAT, lon = LON) {
  const jd = date.getTime() / 864e5 + 2440587.5, t = (jd - 2451545) / 36525, L0 = (280.46646 + t * (36000.76983 + 0.0003032 * t)) % 360, M = 357.52911 + t * (35999.05029 - 0.0001537 * t), e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const C = Math.sin(M * R) * (1.914602 - t * (0.004817 + 0.000014 * t)) + Math.sin(2 * M * R) * (0.019993 - 0.000101 * t) + Math.sin(3 * M * R) * 0.000289, om = 125.04 - 1934.136 * t, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * R);
  const ob = 23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om * R), dec = Math.asin(Math.sin(ob * R) * Math.sin(lam * R)), y = Math.tan((ob / 2) * R) ** 2;
  const eot = (4 / R) * (y * Math.sin(2 * L0 * R) - 2 * e * Math.sin(M * R) + 4 * e * y * Math.sin(M * R) * Math.cos(2 * L0 * R) - 0.5 * y * y * Math.sin(4 * L0 * R) - 1.25 * e * e * Math.sin(2 * M * R));
  const min = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60, ha = ((((min + eot + 4 * lon) / 4 - 180 + 540) % 360) - 180) * R, p = lat * R;
  const alt = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(ha)), az = Math.atan2(-Math.sin(ha) * Math.cos(dec), Math.sin(dec) * Math.cos(p) - Math.cos(dec) * Math.sin(p) * Math.cos(ha));
  let a = alt / R; a += a > -1 ? (1.02 / Math.tan((a + 10.3 / (a + 5.11)) * R)) / 60 : 0;
  return { alt: a, az: (az / R + 360) % 360 };
}
/** Sunrise and sunset (centre of the search is local noon of the given day) */
export function sunTimes(date) {
  const noon = new Date(date); noon.setTime(noon.getTime() - ((noon.getTime() + 4 * 36e5) % 864e5) + 12.6 * 36e5); // 12:36 in Tbilisi (UTC+4)
  const f = (dir) => { let a = 0, b = 10 * 36e5; for (let i = 0; i < 28; i++) { const m = (a + b) / 2; sunAt(new Date(noon.getTime() + dir * m)).alt > -0.27 ? (a = m) : (b = m); } return new Date(noon.getTime() + dir * a); };
  return { rise: f(-1), set: f(1) };
}
/** Low-precision moon (Meeus, truncated): good to about a degree */
export function moonAt(date, lat = LAT, lon = LON) {
  const d = date.getTime() / 864e5 + 2440587.5 - 2451545, L = 218.316 + 13.176396 * d, M = 134.963 + 13.064993 * d, F = 93.272 + 13.22935 * d, l = (L + 6.289 * Math.sin(M * R)) * R, b = 5.128 * Math.sin(F * R) * R, e = 23.4397 * R;
  const ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)), dec = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)), H = (280.16 + 360.9856235 * d + lon) * R - ra, p = lat * R;
  const el = ((L + 6.289 * Math.sin(M * R) - (280.46646 + 0.98564736 * d + 1.915 * Math.sin((357.529 + 0.98560028 * d) * R))) % 360 + 360) % 360;
  return { alt: Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H)) / R, az: (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(p) - Math.tan(dec) * Math.cos(p)) / R + 180 + 360) % 360, lit: (1 - Math.cos(el * R)) / 2, phase: el / 360 };
}

/** Everything the renderer needs to light the board: directions, colours, paper and ink. `w` is the weather state. */
export function lighting(date, w, bearing) {
  const s = sunAt(date), m = moonAt(date), cloud = clamp((w?.cloud ?? 20) / 100), dirSun = w?.direct ?? null;
  const day = smooth(-7, 5, s.alt), low = 1 - smooth(2, 24, s.alt), night = 1 - smooth(-9, 1.5, s.alt);
  // Share of light that arrives as a beam: measured by the forecast when available, else from cloud cover
  const beam = s.alt <= 0 ? 0 : clamp(dirSun != null && w.diffuse + w.direct > 25 ? (w.direct / (w.direct + w.diffuse)) * 1.18 : 1 - cloud ** 1.6 * 0.95);
  const useMoon = s.alt < -4 && m.alt > 6, src = useMoon ? m : s, a = Math.max(src.alt, 3.5) * R, z = (src.az - bearing) * R, dir = [Math.sin(z) * Math.cos(a), Math.cos(z) * Math.cos(a), Math.sin(a)];
  const key = useMoon ? mixc([0, 0, 0], [0.2, 0.27, 0.4], m.lit * (1 - 0.8 * cloud)) : mixc(mixc([1.0, 0.965, 0.9], [1.0, 0.68, 0.4], low), [1, 0.4, 0.22], 1 - smooth(-1, 7, s.alt)).map((c) => c * beam * smooth(-1.5, 4, s.alt) * 0.86);
  const skyDay = mixc([0.62, 0.69, 0.79], [0.8, 0.82, 0.85], cloud), skyLow = mixc([0.6, 0.6, 0.72], [0.64, 0.66, 0.72], cloud), sky = mixc(mixc(skyLow, skyDay, 1 - low), [0.115, 0.17, 0.3], night).map((c) => c * lerp(1.02, 1.34, (1 - beam) * day));
  const paper = mixc(mixc([0.945, 0.955, 0.958], [0.93, 0.905, 0.885], low * day * (1 - cloud * 0.8)), [0.052, 0.115, 0.205], night), ink = mixc([0.115, 0.15, 0.2], [0.66, 0.8, 0.94], night);
  return { sun: s, moon: m, useMoon, dir, key, sky, paper, ink, night, day, low, beam, cloud };
}
