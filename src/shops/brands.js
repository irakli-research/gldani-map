// Colours of the boards of the chains with several shops in Gldani, so that a chain can be told from afar: [part of the name, board, letters, frame of the windows].
// After street photographs of June 2024 (KartaView, CC BY-SA 4.0); the ones marked * hang on no photograph from here and follow the companies' usual colours.
// Colours only: the names are written in the plain face of the map, no trade marks are drawn. Strong colours are a little weaker than on the photographs, the light of the map adds the rest.
const CHAINS = [
  ['ორი ნაბიჯი', '#eceeea', '#23423a', '#1f2523'], ['ლიბრე', '#e89f1f', '#23418f', '#2b2f33'], ['სპარი', '#c22d39', '#f6f2ef', '#d9dbd9'], ['ნიკორა', '#43172f', '#f2ecf0', '#23202a'], ['კარფური', '#eef0f1', '#1f4fa0', '#2a2d31'],
  ['ავერსი', '#eeedea', '#c52231', '#8f9598'], ['ფარმადეპო', '#1fa3a0', '#ead24a', '#8f9598'], ['პსპ', '#eceded', '#28438c', '#54585e'], ['ჯპს', '#22376f', '#f1f3f5', '#d9dbda'], ['ფარმანეტი', '#f0f1ef', '#2f8f4e'],
  ['სუფთა სახლი', '#e3b92c', '#2f7a3c', '#2a2d2b'], ['იმპექსი', '#4b2f7d', '#f2f0f5', '#2a2832'], ['გვირილა', '#26221d', '#e08a2a', '#1d1c1a'], ['ვანფრაისი', '#4fae3a', '#f6f8f4', '#2a2d2b'],
  ['კრედო', '#eff1f2', '#d9693a', '#d9dbda'], ['ბაზისბანკი', '#2459a6', '#f3f6f9', '#1f3f73'], ['სვის კაპიტალი', '#efeff0', '#25282c', '#d9dbda'], ['ვალუტო', '#e6cf35', '#1f2124', '#54585c'], ['სონო', '#e2bd1f', '#1d1b16', '#1d2022'], ['ბერმელი', '#2c8f56', '#f4f7f4', '#e4e6e4'], ['კრედიტსერვისი', '#1f1d1c', '#e6b52c', '#2b2420'], ['გოა კრედიტი', '#2a62b8', '#f3f6fa', '#2a55a0'],
  ['საქართველოს ბანკი', '#e06a2c', '#fbf6f1', '#54585c'], // *
  ['თიბისი', '#2aa5d8', '#f5f9fb', '#54585c'], ['ლიბერთი', '#c92f36', '#f8f3f3', '#54585c'], ['ტერაბანკი', '#f0f1f0', '#c2453a'], ['რიკო', '#e0c22e', '#262a63'], // *
];
/** [board, letters, frame] of the chain a place belongs to, or nothing */
export const brand = (p) => CHAINS.find(([n]) => (p.ka || '').startsWith(n))?.slice(1);

/**
 * Supermarkets of the chains: what tells their front and their hall apart, after photographs of June 2024 (Libre, Spar, Ori Nabiji, Nikora in Gldani) and of other branches (their halls).
 * line: strips on the board; clad: posts of the front; film: white words on the foot of the glass, poster: ground and cap of the posters behind it; wall, band, word: walls of the hall, the strip over the shelves and its letters;
 * top: a dark open ceiling with lines of light, or white tiles; staff: clothes (src/inside/crew.js); bells: hanging lamps over the fresh counter
 */
const HALLS = [
  ['ორი ნაბიჯი', { key: 'step', line: '#3c9a58', clad: '#c9d3cb', film: 'დაბალი ფასები', poster: ['#eef0ea', '#c8352c'], wall: '#dfe0db', band: '#2c7d49', word: '#f2f5f0', top: 'dark', staff: 'green' }],
  ['ლიბრე', { key: 'libre', line: null, clad: '#34383c', edge: '#2a479c', poster: ['#eef1f2', '#2a4fa8', '#e8b12c'], wall: '#d9d9d4', band: '#23418f', word: '#efae2c', top: 'dark', staff: 'royal' }],
  ['სპარი', { key: 'spar', line: '#f3efec', clad: '#c6c1b7', wall: '#a92c36', band: '#e2b02c', word: '#7e1a24', top: 'tiles', staff: 'red' }],
  ['ნიკორა', { key: 'nikora', line: '#c93277', clad: '#b3a791', poster: ['#f1ece2', '#5d1f42'], wall: '#48454a', band: '#571b3b', word: '#f2e6ee', top: 'dark', bells: true, staff: 'wine' }],
  ['კარფური', { key: 'carre', line: null, clad: '#d5d8d9', poster: ['#eef1f3', '#1f4fa0'], wall: '#e0e2e1', band: '#1f4fa0', word: '#f3f5f7', top: 'tiles', staff: 'royal' }],
  ...['იოლი', 'მაგნიტი', 'ზღაპარი', 'ევროპროდუქტი', 'აგროჰაბი', 'ფრესკო'].map((n) => [n, { key: 'other', line: null, clad: '#c9c5bb', poster: ['#f0ede4', '#b3352c'], wall: '#dedcd4', band: '#3f7a4a', word: '#f2f4ee', top: 'tiles', staff: 'green' }]),
];
/** The hall of a supermarket of a chain, or nothing */
export const hall = (p) => (p.cat === 'grocery' || p.cat === 'market' ? HALLS.find(([n]) => (p.ka || '').startsWith(n))?.[1] : undefined);
/** How wide the front of such a supermarket is where the wall has room for it, metres (assumed) */
export const BROAD = 12.6;
