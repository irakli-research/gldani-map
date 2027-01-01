// How far the camera may go, and how wide its picture is: degrees from top to bottom. In a file of its own, since the light map asks for it without the rest of the camera.
export const LIMIT = { near: 3, far: 5400, low: 3, top: 89 }, FOV = { map: 38, walk: 64 };
/** What two fingers mean, 'tilt' or 'pinch', or null while it is too early to say. Their moves are told one finger after the other, so it is read from how far both have come since they touched */
export function gesture(a, b) {
  const A = [a.x - a.x0, a.y - a.y0], B = [b.x - b.x0, b.y - b.y0], la = Math.hypot(...A), lb = Math.hypot(...B), lo = Math.min(la, lb), hi = Math.max(la, lb); if (lo > 2 && A[0] * B[0] + A[1] * B[1] < 0) return 'pinch'; /* apart or together: no doubt */ if (hi < 10 || (lo < 5 && hi < 24)) return null;
  const level = Math.abs(a.y0 - b.y0) < Math.abs(a.x0 - b.x0) * 1.2, up = (v) => Math.abs(v[0]) < Math.abs(v[1]) * 0.7; return level && lo >= 5 && up(A) && up(B) && A[1] * B[1] > 0 && hi < lo * 2.6 ? 'tilt' : 'pinch';
}
