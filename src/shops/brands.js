// Colours of the boards of the chains with several shops in Gldani, so that a chain can be told from afar: [part of the name, board, letters, frame of the windows].
// After street photographs of June 2024 (KartaView, CC BY-SA 4.0); the ones marked * hang on no photograph from here and follow the companies' usual colours.
// Colours only: the names are written in the plain face of the map, no trade marks are drawn. Strong colours are a little weaker than on the photographs, the light of the map adds the rest.
const CHAINS = [
  ['ორი ნაბიჯი', '#eceeea', '#23423a', '#1f2523'], ['ლიბრე', '#2446a0', '#f4f6f8', '#1c2f66'], ['სპარი', '#3a3e41', '#cf2b38', '#23262a'], ['ნიკორა', '#3a1c33', '#f2ecf0', '#23202a'], ['კარფური', '#eef0f1', '#1f4fa0', '#2a2d31'],
  ['ავერსი', '#eeedea', '#c52231', '#8f9598'], ['ფარმადეპო', '#1fa3a0', '#ead24a', '#8f9598'], ['პსპ', '#eceded', '#28438c', '#54585e'], ['ჯპს', '#22376f', '#f1f3f5', '#d9dbda'], ['ფარმანეტი', '#f0f1ef', '#2f8f4e'],
  ['სუფთა სახლი', '#e3b92c', '#2f7a3c', '#2a2d2b'], ['იმპექსი', '#4b2f7d', '#f2f0f5', '#2a2832'], ['გვირილა', '#26221d', '#e08a2a', '#1d1c1a'], ['ვანფრაისი', '#4fae3a', '#f6f8f4', '#2a2d2b'],
  ['კრედო', '#eff1f2', '#d9693a', '#d9dbda'], ['ბაზისბანკი', '#2459a6', '#f3f6f9', '#1f3f73'], ['სვის კაპიტალი', '#efeff0', '#25282c', '#d9dbda'], ['ვალუტო', '#e6cf35', '#1f2124', '#54585c'], ['სონო', '#e2bd1f', '#1d1b16', '#1d2022'], ['ბერმელი', '#2c8f56', '#f4f7f4', '#e4e6e4'], ['კრედიტსერვისი', '#1f1d1c', '#e6b52c', '#2b2420'], ['გოა კრედიტი', '#2a62b8', '#f3f6fa', '#2a55a0'],
  ['საქართველოს ბანკი', '#e06a2c', '#fbf6f1', '#54585c'], // *
  ['თიბისი', '#2aa5d8', '#f5f9fb', '#54585c'], ['ლიბერთი', '#c92f36', '#f8f3f3', '#54585c'], ['ტერაბანკი', '#f0f1f0', '#c2453a'], ['რიკო', '#e0c22e', '#262a63'], // *
];
/** [board, letters, frame] of the chain a place belongs to, or nothing */
export const brand = (p) => CHAINS.find(([n]) => (p.ka || '').startsWith(n))?.slice(1);
