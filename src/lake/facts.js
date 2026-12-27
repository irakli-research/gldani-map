// What is known about the Big Lake in numbers, and the small sums made with them. The words are in text.js, outlines and satellite series in public/data/lake.json.
// Everything marked with a page is from: GAMMA Consulting, study of the water supply of the Big Lake of Gldani, for Tbilisi City Hall, 2024.
import { clamp, lerp } from '../util.js';

/** Survey of 25 and 28 December 2023 (p. 7–9): level in metres, area in hectares, length of the shore in metres */
export const SURVEY = [[548.8, 28.6, 2581], [549.4, 32.37, 2661], [549.6, 33.52, 2715], [549.8, 34.65, 2708], [550.1, 36.47, 2949]], LOW = 548.8, GOAL = 550.1;
/** Millimetres a year from an open surface and onto it (Tbilisi Sea, Dighomi), and litres a second the lake needs */
export const EVAP = 1245, RAIN = 502, NEED = 15, CHANNEL = 3, YEAR = 31557600;
/** Springs: litres a second, degrees, on six days of 2024 */
export const DAYS = ['09.02', '19.02', '29.02', '11.03', '18.03', '28.03'], SPRING = { n1: [[0.05, 17], [0.07, 12], [0.07, 17], [0.06, 17], [0.05, 18], [0.05, 18]], n3: [[0.02, 18], [0.04, 11], [0.05, 16], [0.04, 16], [0.03, 17], [0.02, 17]] };
/** Averages of 1930–1965 and of 1960–2010: rain in mm, temperature in degrees */
export const CLIMATE = { rain: [['dighomi', 560, 502], ['airport', 540, 496]], temp: [['dighomi', 12.3, 13.2], ['airport', 12.3, 13.1]] };
/** Land in the strip of 300 m round the lake, m²: private, city, railway, state; and the three plots of the lake bed */
export const LAND = [['own', 554647, 246], ['city', 198313, 11], ['rail', 40992, 55], ['state', 156, 1]], BED = 142800 + 45759 + 137200;
/** Limits for surface water used in the study */
export const LIMIT = { so4: 500, cl: 350, cod: 30, coli: 5000, min: 1000 };
/** The lake against these limits: [key, 14.12.2023, 09.2025]; and what the new analysis left out: [key, 28.03.2024] */
export const OVER = [['so4', 13900, 5600], ['min', 20712.5, 8423], ['cl', 751.54, 326.1]], OLDER = [['cod', 99.6], ['coli', 4200]];
/** Three samples of the lake in the same laboratory (Research Center GAMMA): two from the annex of the study, the last from its report N930 of 06.10.2025, sample received on 29.09.2025. null: not measured or not given. cond S/m, hard mg-eq/l, turb FTU, ph, others mg/l. In the last one ammonium is below 0.1, nitrite below 0.02 mg/l and nitrate has only a dash */
export const LAB = { days: ['12.2023', '03.2024', '09.2025'], main: ['min', 'so4', 'cl', 'hard', 'turb', 'ph'], rest: ['na', 'mg', 'ca', 'k', 'hco3', 'cond'],
  v: { min: [20712.5, null, 8423], so4: [13900, 8000, 5600], cl: [751.54, 579.4, 326.1], hard: [160.162, null, 71.8], turb: [55, null, 7.75], ph: [8.3, 8.65, 8.55], na: [3520, null, 1298], mg: [1629.44, null, 678], ca: [521.04, null, 320], k: [44, null, 13.2], hco3: [346.48, null, 174.5], cond: [1.3965, 1.2034, 0.7288] } };
/** Dissolved matter in grams a litre: water that could fill the lake, limit, spring, channel, lake, the Caspian and the ocean for scale */
export const SALT = [['aragvi', 0.25], ['limit', 1], ['spring', 1.57], ['channel', 2.12], ['lake', 8.42], ['caspian', 12.8], ['was', 20.7], ['ocean', 35]];
/** Samples by place: day, then values. cond S/m, others mg/l; coli and ecoli in 1000 ml */
export const SAMPLES = {
  p1: { day: '20.12.2023', so4: 11200, cod: 75.6, coli: 2530, ecoli: 2300, cond: 1.063 }, p2: { day: '20.12.2023', cod: 74.3, coli: 3100, ecoli: 10, cond: 1.423 }, p3: { day: '21.12.2023', cod: 75.5, coli: 13600, ecoli: 70, cond: 1.436 },
  mouth: { day: '13.01.2024', min: 2116.5, so4: 1190, cl: 19.1, cod: 15, lt: 'cod', coli: 2900, ecoli: 500 }, n1: { day: '14–20.12.2023', min: 1574.5, so4: 1232, cod: 22.7, coli: 11000, ecoli: 0, cond: 0.142 }, n2: { day: '20.12.2023', so4: 3320, cod: 214, coli: 12800, ecoli: 30, cond: 0.406 } };
/** Coliform bacteria in the lake, the highest of each day */
export const COLI = [['12.2023', 13600], ['18.03.2024', 300], ['28.03.2024', 4200]];
/** Birds: how many species use the lake by season (literature), and the 21 met in January 2024. [Georgian, English, scientific] */
export const BIRDS = { all: 146, kinds: [['year', 59], ['breed', 51], ['pass', 27], ['winter', 5], ['guest', 4]], seen: [['გარეული იხვი', 'Mallard', 'Anas platyrhynchos'], ['სტვენია იხვი', 'Teal', 'Anas crecca'], ['ქოჩორა ყვინთია', 'Tufted duck', 'Aythya fuligula'], ['მელოტა', 'Coot', 'Fulica atra'], ['წყლის ქათამურა', 'Moorhen', 'Gallinula chloropus'], ['გარეული მტრედი', 'Rock dove', 'Columba livia'], ['ოქროსფერი კვირიონი', 'Bee-eater', 'Merops apiaster'], ['დიდი ჭრელი კოდალა', 'Great spotted woodpecker', 'Dendrocopos major'], ['მცირე ჭრელი კოდალა', 'Lesser spotted woodpecker', 'Dryobates minor'], ['თეთრი ბოლოქანქარა', 'White wagtail', 'Motacilla alba'], ['შაშვი', 'Blackbird', 'Turdus merula'], ['შოშია', 'Starling', 'Sturnus vulgaris'], ['გულწითელა', 'Robin', 'Erithacus rubecula'], ['ჭინჭრაქა', 'Wren', 'Troglodytes troglodytes'], ['სკვინჩა', 'Chaffinch', 'Fringilla coelebs'], ['მინდვრის ბეღურა', 'Tree sparrow', 'Passer montanus'], ['სახლის ბეღურა', 'House sparrow', 'Passer domesticus'], ['ყორანი', 'Raven', 'Corvus corax'], ['რუხი ყვავი', 'Hooded crow', 'Corvus cornix'], ['ჭილყვავი', 'Rook', 'Corvus frugilegus'], ['კაჭკაჭი', 'Magpie', 'Pica pica']] };

/** Area in hectares, added water in m³ and shore line at a level: between two of the lines in lake.json. k: how far from the lower to the upper */
export function atLevel(L, m) { const i = clamp(Math.floor((m - L[0].m) / (L[1].m - L[0].m) + 1e-6), 0, L.length - 2), k = clamp((m - L[i].m) / (L[i + 1].m - L[i].m)); return { i, k, ha: lerp(L[i].ha, L[i + 1].ha, k), m3: lerp(L[i].m3, L[i + 1].m3, k) }; }
/** The lake as a bath: q litres a second flow in, sun and wind take more than the rain gives back. Months until the goal, the level month by month, and the area at which gain and loss are even. Seepage and storms are left out */
export function fill(L, q, { months = 60, goal = GOAL } = {}) {
  const loss = (EVAP - RAIN) / 1000, slope = (L[6].ha - L[0].ha) / (L[6].m - L[0].m), P = [[0, L[0].m]], even = (q * YEAR) / 1000 / loss / 1e4; let v = 0, m = L[0].m, reach = null; const area = (z) => (z >= L[0].m ? atLevel(L, z).ha : Math.max(L[0].ha + (z - L[0].m) * slope, 1));
  for (let t = 1; t <= months * 4; t++) { const a = area(m), dv = ((q / 1000) * YEAR - loss * a * 1e4) / 48; v += dv; if (v <= 0) m += dv / (a * 1e4); else { let i = 0; while (i < L.length - 2 && L[i + 1].m3 < v) i++; m = L[i].m + (L[i + 1].m - L[i].m) * ((v - L[i].m3) / (L[i + 1].m3 - L[i].m3)); } if (m >= goal - 1e-6) { reach ??= t / 4; m = goal; v = Math.min(v, L.at(-1).m3); } if (t % 2 === 0) P.push([t / 4, m]); }
  return { reach, even, P };
}
/** How much the lake grew from the end of summer to the next spring, by satellite: [[first year, hectares]] */
export function winters(years, from = 2016) { const o = []; for (let y = from; years[y + 1]; y++) { const a = years[y], b = years[y + 1]; if (a?.late && b.spring != null) o.push([y, Math.round((b.spring - a.ha) * 10) / 10]); } return o; }
