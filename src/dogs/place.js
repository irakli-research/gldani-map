/** Where the dogs live: the corner beside the block, and what is written on the grass there */
export const HOME = [787, 678.5], NAME = 'მაიკოს ძაღლები';
/** The lawn they keep to, off the road: a strip along the wall and the corner beyond it. BEND is where the two parts meet */
export const AREA = [[774.4, 676.4], [792, 676.4], [792, 673.6], [799.4, 673.2], [801, 675.6], [800.3, 690.2], [791.8, 690.2], [791.8, 679.4], [774.4, 679.4]], BEND = [793.4, 677.9];
/** Round this they chase each other */
export const LAP = [[777, 677.4], [783, 678.4], [790, 677.6], [794.6, 680.4], [797.2, 685], [794.6, 688.2], [793, 684], [792.9, 679.6], [788, 678.6], [782, 677.3]];
/** The free strip of lawn that carries the name: centre, width, turn */
export const SIGN = { x: 781.4, y: 674.75, w: 12.4, a: 0 };
/** Trunks, shrubs and lamp posts among them: [x, y, radius] */
export function posts(st) { const L = [], [hx, hy] = [788, 681], B = st.bin, put = (x, y, r) => Math.abs(x - hx) < 17 && Math.abs(y - hy) < 16 && L.push([x, y, r]), lamp = st.furn.indexOf('lamp'); for (let i = 0; i < B.v_k.length; i++) put(st.v_xy[i * 2], st.v_xy[i * 2 + 1], B.v_k[i] >= 5 ? 0.8 : 0.22); for (let i = 0; i < B.f_k.length; i++) if (B.f_k[i] === lamp) put(st.f_xy[i * 2], st.f_xy[i * 2 + 1], 0.15); return L; }
