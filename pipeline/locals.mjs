// The names people in Gldani use for the types of blocks, written into blocks.json as local and local_c: node pipeline/locals.mjs
// Run it after enrich.py, own.py or edge.py. Nobody publishes which block is of which design, so two independent signs are compared:
//   design  what the block itself shows: the distance between its stair houses and the width of its ribbed roof slabs (src/world/rooftops.js, satellite picture of October 2025), its plan and its storeys.
//           Moscow blocks have a stair house every 14 m (20 m after every third), Czech ones every 22 to 26 m, Lvov ones every 19 m and slabs 1.25 m wide instead of 0.7
//   ADS     blocks that sellers and landlords name themselves: 412 adverts of flats in and around Gldani that state the project, read in January 2027. 70 blocks of the map are named in them and 66 have the design that goes with the name;
//           left out are three adverts that a block contradicts (VI/28, VII/2, VIII/13). Only the block and the name are kept
// local_c: both = advert and design agree, design = the same design as the blocks of the adverts, advert = said in an advert alone. A "?" is a Soviet block whose name nobody gave and whose design fits none of the four.
import { readFileSync, writeFileSync } from 'node:fs';
import { board, json } from '../tests/node-data.js';
import { buildBuildings } from '../src/world/buildings.js';
import { LOOKS } from '../src/world/looks.js';
import { ROOFTOPS } from '../src/world/rooftops.js';

export const LOCALS = {
  kav: { ka: 'ყავლაშვილის პროექტი', en: 'Kavlashvili project', about: { ka: '16-სართულიანი კოშკები დაკბილული თავით. ნამდვილი ავტორი ვახტანგ ქვიმსაძეა, სახელი ხალხმა შეარქვა.', en: 'The 16-storey towers with a toothed top. Their real author is Vakhtang Kvimsadze, the name is the people’s.' } },
  cze: { ka: 'ჩეხური პროექტი', en: 'Czech project', about: { ka: '9-სართულიანი კორპუსები წანაცვლებული სექციებით და ვიწრო ჭრილებიანი პარაპეტით. სერია 1Г-450-УС თბილისშია შექმნილი და ჩეხეთთან კავშირი არ აქვს.', en: 'Nine storeys, shifted sections, narrow slits in the parapet. The series, 1G-450-US, was made in Tbilisi and has nothing to do with the Czechs.' } },
  mos: { ka: 'მოსკოვის პროექტი', en: 'Moscow project', about: { ka: '9-სართულიანი სწორი, გრძელი კორპუსები ბრტყელი პანელებით.', en: 'Nine storeys, long straight blocks of flat panels.' } },
  lvo: { ka: 'ლვოვის პროექტი', en: 'Lvov project', about: { ka: '9-სართულიანი ვიწრო კორპუსები, სექციები ოდნავ წანაცვლებულია.', en: 'Nine storeys, narrow blocks whose sections are slightly shifted.' } },
};
/** microdistrict and number of the blocks that adverts name */
const ADS = {
  kav: 'I/12 I/13 II/32 II/35 II/36 IV/113 V/25 VII/3 VII/4ა VII/6ბ VII/7ვ',
  cze: 'I/4 I/23ა II/43 III/9 III/68ა III/74 V/5 V/7 V/10 V/21 V/24 VI/10 VI/26 VI/29 VI/30 VII/4 VII/7 VII/9 VII/16 VII/20 VII/21 VII/23 VIII/8 VIII/10 VIII/23 VIII/27 VIII/29 ა/67',
  mos: 'I/6 I/8 I/9 I/16 II/26 II/27 II/38 III/3A III/13 III/13ა III/15ა III/83 IV/89 IV/91 IV/93 IV/94 IV/105 IV/111 IV/112 VI/2 VI/16 VI/20 VI/27 VII/22 VIII/16 VIII/20 VIII/33 ა/63',
  lvo: 'VII/10 VII/17ა VII/17ვ',
};
/** Ways whose front was seen on a photograph, where the plan and the roof alone do not tell: a toothed top, or the slits and the openwork stairs of the Czech blocks */
const SEEN = { 292695072: 'kav', 293014952: 'cze', 293014953: 'cze', 1213876319: 'cze' };

const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], size = (r) => { // length and depth of the smallest rectangle round the plan, and how much of it is filled
  let best = null; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 2) continue; const c = (q[0] - p[0]) / l, s = (q[1] - p[1]) / l, u = r.map((a) => a[0] * c + a[1] * s), v = r.map((a) => a[1] * c - a[0] * s), L = Math.max(...u) - Math.min(...u), W = Math.max(...v) - Math.min(...v); if (!best || L * W < best.L * best.W) best = { L: Math.max(L, W), W: Math.min(L, W) }; }
  return best; };
/** The name whose design a block has, or null */
export function design(b) {
  const s = b.info?.series; if (SEEN[b.osm]) return SEEN[b.osm]; if (s === 'T16-75' || s === 'T16-96') return 'kav'; if (!s?.startsWith('P9') || b.floors < 8) return null;
  const { L, W } = size(b.rings[0]), fill = b.area / (L * W), r = ROOFTOPS.get(b.osm), u = (r?.huts || []).map((h) => h[0]).sort((x, y) => x - y), gaps = u.slice(1).map((x, i) => x - u[i]), gap = gaps.length ? med(gaps) : null;
  if (fill > 0.96 && L > 24.5 && L < 29 && W > 14) return 'cze'; // one section
  if (r?.wide === 1.25 && r.ribs.length > 1) return 'lvo'; if (s === 'P9-angled') return 'cze';
  if (fill < 0.9 && L > 28.5 && L < 30.5 && W > 17 && W < 19.5) return 'cze'; // two heads
  if (fill > 0.93 && W < 14.3) { const n = Math.round(L / 15.55), off = Math.abs(L - 15.55 * n); if (n > 1 && off < 4.6 && gap > 13.3 && gap < 15.7 && u.length >= n - 1) return 'mos'; if ([2, 4, 6, 10].includes(n) && off < 1.7 && W < 13 && !(gap > 15.7 && n > 2)) return 'mos'; }
  return gaps.some((g) => g > 20.9 && g < 28.5) ? 'cze' : null;
}

if (process.argv[1]?.endsWith('locals.mjs')) {
  const file = new URL('../public/data/blocks.json', import.meta.url), D = JSON.parse(readFileSync(file)), d = await board(), L = buildBuildings(d, json('blocks')).list, ad = new Map(Object.entries(ADS).flatMap(([k, s]) => s.split(' ').map((q) => [q, k]))), used = new Set(), n = {};
  for (const b of L) {
    const f = D.b[b.id]; if (f) { delete f.local; delete f.local_c; } if (!f || b.kind !== 1 || LOOKS[b.osm]?.s === 'modern') continue;
    const key = `${d.md[b.md - 1]?.ka}/${(b.num || '').split(' ')[0]}`, own = design(b), said = ad.get(key), twin = said && L.some((q) => q !== b && q.md === b.md && q.num === b.num && design(q) === said) && own !== said, a = twin ? null : said;
    if (a) used.add(key); if (a && own && a !== own) console.log('advert and design differ', key, a, own); if (!(own || a || f.series || f.era === 'Soviet (likely)' || (b.floors > 4 && f.wall === 'concrete panel'))) continue;
    f.local = own || a || '?'; if (f.local !== '?') f.local_c = own && a === own ? 'both' : own ? 'design' : 'advert'; (n[`${f.local} ${f.local_c || ''}`] ??= []).push(key);
  }
  D.locals = LOCALS; writeFileSync(file, JSON.stringify(D)); for (const k in n) console.log(k, n[k].length, n[k].join(' ')); console.log('not on the map', [...ad.keys()].filter((k) => !used.has(k))); process.exit(0);
}
