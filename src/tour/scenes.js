// What is seen while the story is told. One entry for every beat of script.js.
// The camera: md, the microdistrict it looks at, or at [x, y] on the board; w and h, how many metres of ground have to fit; az and el, where it looks from; turn, degrees a second; near, how fast it comes closer.
// y: the year at the start of the beat and at the end of each of its lines, or 'now'. shore: the same for the shore of the Big Lake.
// zone: the rest of the picture steps back. fig: which figures stand beside it (figures.js). cats: kinds of places marked on the map. marks: single spots with a name. lay: lines on the ground.

/** The chapters in the order of the tour. md: the microdistrict, lake: 0 the big one, 1 the small one. hour: the hour of a summer day, for the light */
export const CHAPTERS = [
  { id: 'a', md: 'ა', hour: 8.7 }, { id: 'i', md: 'I', hour: 9.4 }, { id: 'ii', md: 'II', hour: 10 }, { id: 'iii', md: 'III', hour: 10.7 }, { id: 'iiia', md: 'IIIა', hour: 14.9 }, { id: 'iv', md: 'IV', hour: 15.5 }, { id: 'v', md: 'V', hour: 16.1 }, { id: 'vi', md: 'VI', hour: 16.7 }, { id: 'vii', md: 'VII', hour: 17.3 }, { id: 'viii', md: 'VIII', hour: 17.8 },
  { id: 'small', lake: 1, hour: 18.2 }, { id: 'big', lake: 0, hour: 18.6 }, { id: 'end', hour: 21.25 },
];
const FOOD = ['grocery', 'bakery', 'pharmacy'], KIDS = ['school', 'kindergarten', 'playground'];

export const SCENES = {
  a: {
    field: { w: 760, h: 420, az: 222, el: 27, turn: 1.1, y: [1968] },
    plan: { at: [40, 60], w: 1500, h: 2500, az: 196, el: 47, turn: 0.8, y: [1969, 1969, 1969.4, 1969.8, 1970], fig: 'plan', lay: 'axis' },
    rise: { w: 640, h: 330, az: 200, el: 33, turn: 1.7, y: [1970, 1971.4, 1973.6, 1974.6], zone: true, fig: 'grow' },
    today: { w: 600, h: 300, az: 238, el: 27, turn: -1.3, y: 'now', zone: true, fig: 'people' },
    places: { at: [-290, -1310], w: 620, h: 330, az: 186, el: 40, turn: 1, y: 'now', fig: 'places', cats: ['grocery', 'beauty', 'bank', 'pharmacy', 'bakery'], marks: ['metro', 'theatre'] },
  },
  i: {
    start: { w: 760, h: 480, az: 168, el: 36, turn: 1.4, y: [1969.5, 1969.9, 1970.4], zone: true, fig: 'grow' },
    rise: { w: 640, h: 420, az: 196, el: 28, turn: 1.1, near: 0.004, y: [1970.4, 1971.6, 1973.2, 1974.6], zone: true, fig: 'grow' },
    today: { w: 680, h: 460, az: 240, el: 38, turn: -1.1, y: 'now', zone: true, fig: 'people' },
    places: { w: 560, h: 380, az: 214, el: 44, turn: -1, y: 'now', zone: true, fig: 'places', cats: [...KIDS, 'pharmacy', 'bakery', 'clothes'] },
  },
  ii: {
    rise: { w: 690, h: 460, az: 214, el: 32, turn: -1.3, y: [1970, 1971.6, 1975], zone: true, fig: 'grow' },
    today: { w: 560, h: 380, az: 170, el: 27, turn: 1.3, y: 'now', zone: true, fig: 'people', cats: ['grocery'] },
    places: { w: 600, h: 420, az: 196, el: 44, turn: 1, y: 'now', zone: true, fig: 'places', cats: ['grocery', 'school', 'bank', 'post', 'culture'] },
  },
  iii: {
    rise: { w: 740, h: 480, az: 152, el: 34, turn: 1.5, y: [1974, 1976.4, 1978.6], zone: true, fig: 'grow' },
    bridge: { at: [-34, -368], w: 230, h: 130, az: 196, el: 15, turn: -1.1, y: 'now', marks: ['bridge'] },
    today: { w: 720, h: 480, az: 228, el: 34, turn: -1.2, y: 'now', zone: true, fig: 'people' },
    places: { w: 620, h: 420, az: 206, el: 44, turn: -1, y: 'now', zone: true, fig: 'places', cats: [...KIDS, 'grocery', 'pharmacy'] },
  },
  iiia: {
    rise: { w: 420, h: 420, az: 236, el: 31, turn: -1.6, y: [1977, 1978, 1983], zone: true, fig: 'grow' },
    today: { w: 400, h: 380, az: 204, el: 38, turn: 1.2, y: 'now', zone: true, fig: 'people', cats: ['grocery', 'hotel'] },
  },
  iv: {
    clear: { w: 480, h: 480, az: 176, el: 50, turn: 1, y: [1973, 1973.1, 1973.6], zone: true, fig: 'grow' },
    rise: { w: 420, h: 380, az: 204, el: 24, turn: 1.5, y: [1973.6, 1978], zone: true, fig: 'grow' },
    today: { w: 430, h: 420, az: 226, el: 36, turn: -1.1, y: 'now', zone: true, fig: 'people', cats: ['kindergarten', 'grocery', 'dentist', 'hotel'] },
    park: { at: [-6, -118], w: 230, h: 150, az: 160, el: 27, turn: 1.6, y: 'now', marks: ['rides'] },
  },
  v: {
    rise: { w: 720, h: 480, az: 150, el: 33, turn: 1.3, y: [1975.8, 1979, 1984.6], zone: true, fig: 'grow' },
    loggia: { at: [404, 40], w: 230, h: 120, az: 188, el: 19, turn: 1.1, y: [1987, 1992, 1999] },
    today: { w: 620, h: 430, az: 222, el: 38, turn: -1.1, y: 'now', zone: true, fig: 'people', cats: KIDS, marks: ['pool'] },
  },
  vi: {
    rise: { w: 680, h: 460, az: 232, el: 35, turn: -1.3, y: [1975, 1976.6, 1979.5], zone: true, fig: 'grow' },
    park: { at: [-128, 134], w: 280, h: 150, az: 172, el: 46, turn: 1.2, y: 'now', marks: ['park'] },
    today: { w: 600, h: 420, az: 176, el: 38, turn: 1.2, y: 'now', zone: true, fig: 'people', cats: ['grocery', 'cafe', 'pharmacy', 'culture'] },
  },
  vii: {
    rise: { w: 620, h: 560, az: 160, el: 35, turn: 1.3, y: [1977, 1978, 1981.5], zone: true, fig: 'grow' },
    today: { w: 560, h: 520, az: 226, el: 34, turn: -1.1, y: 'now', zone: true, fig: 'people', cats: [...KIDS, 'grocery', 'pharmacy'] },
    fruit: { at: [370, 689], w: 46, h: 30, az: 156, el: 27, turn: 2.4, y: 'now', marks: ['fruit'] },
  },
  viii: {
    rise: { w: 700, h: 560, az: 214, el: 36, turn: -1.4, y: [1976, 1977.6, 1980.4], zone: true, fig: 'grow' },
    today: { w: 620, h: 500, az: 178, el: 34, turn: 1.2, y: 'now', zone: true, fig: 'people', cats: [...KIDS, 'market', 'dog_park'] },
    all: { at: [60, -80], w: 1700, h: 2300, az: 24, el: 38, turn: 1.6, y: 'now', fig: 'all' },
  },
  small: {
    born: { at: [-350, 905], w: 330, h: 240, az: 206, el: 25, turn: 1, y: [1969, 1970, 1976], fig: 'none', lay: 'spill' },
    park: { at: [-355, 895], w: 330, h: 220, az: 176, el: 31, turn: 1.4, y: 'now', fig: 'small' },
  },
  big: {
    white: { at: [170, 1640], w: 880, h: 620, az: 200, el: 24, turn: 1.1, y: 'now', shore: 'now', fig: 'water' },
    salt: { at: [170, 1650], w: 860, h: 680, az: 212, el: 50, turn: 0.6, y: [1972, 1980, 1988], shore: [1972, 1980, 1988], fig: 'water' },
    dry: { at: [170, 1760], w: 1000, h: 860, az: 196, el: 47, turn: 0.7, y: [2009, 2016, 2023], shore: [2009, 2016, 2023], fig: 'water', lay: 'rail', marks: ['rail'] },
    people: { at: [175, 1650], w: 900, h: 700, az: 172, el: 33, turn: 1, y: [2023, 2023.4, 2024.7], shore: [2023, 2023.4, 2024.7], fig: 'water', lay: 'pipe' },
    now: { at: [180, 1640], w: 820, h: 560, az: 206, el: 21, turn: 1, y: 'now', shore: 'now', fig: 'water', lay: 'flows', marks: ['mouth', 'pipe'] },
  },
  end: { all: { at: [70, 60], w: 1700, h: 2300, az: 205, el: 31, turn: 1.3, y: [1968, 'now'], fig: 'end' } },
};
