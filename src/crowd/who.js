// Who walks about: for each body how it moves and what colours it may wear. Shapes and pictures: pipeline/crowd.py.
const DARK = ['#17191d', '#17191d', '#20242c', '#2a2f38', '#1d2a44', '#26303a', '#3a3d40', '#343a2c', '#4a2025'], COAT = [...DARK, '#5c5f63', '#6d6350', '#7d2a2e', '#23483f', '#34506e'], BRIGHT = ['#a32b2f', '#d8a429', '#2f6fa8', '#4d7f3f', '#c8602c', '#7a4a90', '#d5d7d8', '#1d2a44', '#20242c'];
const LADY = ['#17191d', '#17191d', '#2a2f38', '#8a7a66', '#b09a7e', '#5b2530', '#c9c1b2', '#6d7680', '#2c3d5c', '#7a5964', '#a98a90', '#3d4a3c'], DENIM = ['#2b3a55', '#1f2a40', '#3c5273', '#4d6485', '#17191d', '#22252b'], PLAIN = ['#17191d', '#22252b', '#2c3036', '#3b3d3f', '#4a4238', '#1f2838'], HAIR = ['#120d0a', '#120d0a', '#1a120d', '#22160f', '#2e1d12', '#3a2415'], DYED = [...HAIR, '#4b2a17', '#6b4526', '#8a6438', '#5a2018'], GREY = ['#6e6c69', '#8b8987', '#a9a7a4', '#4c4744'], WOOL = ['#17191d', '#3a3d40', '#6b6d70', '#5b2530', '#2c3d5c', '#8a7a66', '#7d2a2e', '#b9b3a6'], KID = ['#a32b2f', '#2f6fa8', '#d8a429', '#c94f7c', '#4d7f3f', '#7a4a90', '#e0e2e3', '#1d2a44'], BAG = ['#17191d', '#17191d', '#3b2a20', '#5a3a26', '#2a2f38', '#6d1f27'], SACK = ['#e3e4e2', '#d9dde2', '#23508f', '#a8231f', '#17191d', '#d6a52c'];

/** man: a grown man, whom the men in black may stop (src/patrol), walk: recordings to choose from, pace: hurry, n: how often, top/low/hair/gear/bag/inner: colours, wide/stoop: how the body holds itself */
export const COLD = {
  c1: { man: 1, n: 13, walk: ['man', 'easy', 'walk'], wide: 0.13, top: COAT, low: DENIM, hair: HAIR, gear: WOOL, bag: BAG, inner: PLAIN },
  c2: { man: 1, n: 14, walk: ['walk', 'easy', 'slow'], wide: 0.12, top: COAT, low: DENIM, hair: HAIR, gear: WOOL, bag: BAG, inner: PLAIN },
  c3: { man: 1, n: 11, walk: ['old', 'slow'], wide: 0.10, stoop: 0.16, top: ['#2a2c2f', '#3a3d40', '#4a4238', '#1f2838', '#5c5f63', '#3b2f28'], low: PLAIN, hair: GREY, gear: ['#2a2c2f', '#4a4238', '#5c5f63', '#17191d'], bag: BAG, inner: PLAIN, old: 1 },
  c4: { man: 1, n: 11, walk: ['easy', 'man', 'boy'], wide: 0.06, top: [...DARK, '#8d9093', '#5b2530', '#2f4f3f', '#8a7a66'], low: PLAIN, hair: HAIR, gear: WOOL, bag: [...DARK, '#a32b2f', '#2f6fa8'], inner: PLAIN },
  c5: { n: 13, walk: ['woman', 'light', 'easy'], wide: 0.07, hang: 'R', top: LADY, low: DENIM, hair: DYED, gear: [...WOOL, '#c9c1b2', '#a98a90'], bag: BAG, inner: ['#d9d4c8', '#8b8987', '#17191d', '#5b2530', '#c9c1b2'] },
  c6: { n: 13, walk: ['woman', 'slow'], wide: 0.12, hang: 'R', top: LADY, low: DENIM, hair: DYED, gear: WOOL, bag: BAG, inner: PLAIN },
  c7: { n: 11, walk: ['old', 'slow'], wide: 0.10, stoop: 0.20, hang: 'L', top: ['#17191d', '#2a2f38', '#4a2025', '#3b2f28', '#3d4a3c', '#5b5148'], low: ['#17191d', '#22252b', '#2a2320', '#1f2838'], hair: GREY, gear: ['#17191d', '#4a2025', '#6b6d70', '#5b5148', '#8a7a66', '#2c3d5c'], bag: SACK, inner: PLAIN, old: 1 },
  c8: { n: 12, walk: ['light', 'woman', 'easy'], wide: 0.13, top: [...LADY, ...BRIGHT], low: ['#17191d', '#17191d', '#22252b', '#2b3a55'], hair: DYED, gear: [...WOOL, '#d9d4c8', '#c94f7c'], bag: BAG, inner: PLAIN },
  c9: { n: 6, walk: ['boy', 'man'], wide: 0.13, top: KID, low: DENIM, hair: HAIR, gear: KID, bag: KID, inner: PLAIN, kid: 1 },
  c10: { n: 6, walk: ['boy', 'woman'], wide: 0.12, top: KID, low: ['#17191d', '#2c3036', '#5b2530', '#6d7680'], hair: [...HAIR, '#6b4526'], gear: KID, bag: KID, inner: PLAIN, kid: 1 },
};
const TEE = ['#e6e7e6', '#e6e7e6', '#17191d', '#17191d', '#3a3d40', '#1d2a44', '#8b8f93', '#5b6b4a', '#8d2f33', '#3d6a94', '#c9b48d', '#d0a23a'], SHIRT = ['#dfe3e6', '#c9d6e3', '#9fb4c8', '#d9cfb8', '#6f7f90', '#8a7a66', '#a9b59a'], DRESS = ['#17191d', '#2c3d5c', '#8d2f33', '#d9d4c8', '#c98f8a', '#4d6b57', '#d0a23a', '#6d85a6', '#e4e0d6', '#7a4a60'], HOUSE = ['#4a5570', '#6b4a55', '#5a6b5a', '#7d6a80', '#3a3d50', '#8a6a5a'], LIGHT = ['#8a7a66', '#b8a888', '#5c5f63', '#22252b', '#3b4658', '#6d6350'];
export const WARM = {
  w1: { man: 1, n: 13, walk: ['man', 'easy', 'walk'], top: TEE, low: DENIM, hair: HAIR, gear: WOOL, bag: BAG, inner: PLAIN },
  w2: { man: 1, n: 13, walk: ['walk', 'slow', 'easy'], wide: 0.06, top: [...TEE, ...SHIRT], low: LIGHT, hair: HAIR, gear: WOOL, bag: BAG, inner: PLAIN },
  w3: { man: 1, n: 11, walk: ['old', 'slow'], wide: 0.03, stoop: 0.16, top: SHIRT, low: LIGHT, hair: GREY, gear: ['#5c5f63', '#8a7a66', '#b8a888', '#2a2c2f', '#d9d4c8'], bag: BAG, inner: PLAIN, old: 1 },
  w4: { man: 1, n: 10, walk: ['easy', 'man', 'boy'], wide: 0.03, top: TEE, low: LIGHT, hair: HAIR, gear: WOOL, bag: BAG, inner: PLAIN },
  w5: { n: 12, walk: ['light', 'woman'], wide: 0.03, top: DRESS, low: DRESS, hair: DYED, gear: WOOL, bag: BAG, inner: PLAIN },
  w6: { n: 10, walk: ['woman', 'slow'], wide: 0.05, hang: 'R', top: [...TEE, ...DRESS], low: ['#17191d', '#22252b', '#2c3d5c', '#5b5148', '#6b4a55'], hair: DYED, gear: WOOL, bag: BAG, inner: PLAIN },
  w7: { n: 9, walk: ['old', 'slow'], wide: 0.06, stoop: 0.20, hang: 'L', top: HOUSE, low: HOUSE, hair: GREY, gear: ['#d9d4c8', '#8b8987', '#5b5148', '#7d6a80'], bag: SACK, inner: PLAIN, old: 1 },
  w8: { n: 13, walk: ['woman', 'light', 'easy'], wide: 0.02, top: [...TEE, ...DRESS], low: DENIM, hair: DYED, gear: WOOL, bag: BAG, inner: PLAIN },
  w9: { n: 6, walk: ['boy', 'man'], wide: 0.03, top: [...KID, '#e6e7e6'], low: DENIM, hair: HAIR, gear: KID, bag: KID, inner: PLAIN, kid: 1 },
  w10: { n: 6, walk: ['boy', 'woman'], wide: 0.03, top: [...KID, '#e6e7e6', '#e3b7c0'], low: KID, hair: [...HAIR, '#6b4526'], gear: KID, bag: KID, inner: PLAIN, kid: 1 },
  w11: { n: 9, walk: ['woman', 'light'], wide: 0.03, hang: 'R', top: DRESS, low: PLAIN, hair: DYED, gear: WOOL, bag: BAG, inner: ['#e6e7e6', '#d9d4c8', '#c9d6e3', '#d8b8b4', '#8d2f33', '#2c3d5c'] },
};
/** The movements a body needs */
export function moves(w) { const o = { wide: w.wide || 0, stoop: w.stoop, hang: w.hang }, M = {}; w.walk.forEach((c, i) => (M['walk' + i] = [c, o])); if (!w.old && !w.kid) M.text = ['slow', { ...o, hang: '', text: 1 }]; if (w.kid) M.run = ['run', { wide: w.wide }]; M.wait = [w.old ? 'rest' : 'stand', o]; M.wait1 = ['wait', o]; M.talk = ['talk', { ...o, hang: '' }]; M.talk1 = ['answer', o]; M.sit = [w.old ? 'sit3' : 'sit', { wide: w.wide * 0.6 }]; M.sit1 = ['sit2', { wide: w.wide * 0.6 }]; if (!w.kid) M.up = [w.walk.at(-1), { ...o, hang: (w.hang || '').replace('R', ''), up: 1 }]; if (w.man) { M.offer = ['stand', { ...o, arms: 'offer' }]; M.out = ['stand', { ...o, arms: 'out' }]; } return M; }
