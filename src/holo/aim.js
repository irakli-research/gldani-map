// Where a hologram stands on the screen, and from where the camera has to look for it to have room. Numbers only.
import { clamp } from '../util.js';
export const WIDTH = 408, TALL = 620, GAP = 48, LABEL = 62; /* pixels: the box, how tall it may be, the light between it and the label, and the label over its spot */
/** How tall a box may be in the free part of the picture [left, top, right, bottom]. In the street, where the camera is not moved for it, it leaves the shop in sight */
export const tallest = ([, b, , d], walk) => Math.round(clamp(walk ? (d - b) * 0.5 : d - b - LABEL - GAP - 34, 240, TALL));
/** at: the spot on the screen; mark: the rectangle of its label there, if it is drawn; h: height of the box now. Gives the foot of the light, and the middle and the bottom of the box, which stays in the free part. null: out of sight */
export function stand(at, mark, h, room, W, H, wide = WIDTH) {
  if (!at || at[0] < -60 || at[0] > W + 60 || at[1] < -60 || at[1] > H + 160) return null;
  const [a, b, c, d] = room, x = mark ? (mark[0] + mark[2]) / 2 : at[0], y = mark ? mark[1] : at[1] - LABEL, half = wide / 2 + 10;
  return { x, y, px: c - a > half * 2 ? clamp(x, a + half, c - half) : (a + c) / 2, py: Math.max(Math.min(y - GAP, d), b + 8 + h) };
}
/** Whether the box has its room without a move of the camera */
export const fits = (at, h, [a, b, c, d], wide = WIDTH) => !!at && at[0] > a + wide * 0.35 && at[0] < c - wide * 0.35 && at[1] - LABEL - GAP - h >= b && at[1] <= d + 24;
/** The view v moved away from the eye so that the spot x, y comes to stand `down` pixels under the middle of the free part. fov in degrees, H the height of the picture */
export function lower(v, { x, y }, down, fov, H) {
  const k = (down / (H / 2)) * Math.tan((fov * Math.PI) / 360), e = (v.el * Math.PI) / 180, a = (v.az * Math.PI) / 180, s = (k * v.dist) / (Math.sin(e) + k * Math.cos(e)); return { ...v, x: x - Math.sin(a) * s, y: y - Math.cos(a) * s };
}
