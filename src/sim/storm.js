// Design storms for Tbilisi and the losses that turn rain into runoff.
// Frequency: GEV (L-moments) on annual maximum daily rainfall, Tbilisi gauge GHCN GG000037545, 107 complete years 1881-2025.
// Duration: depth ~ t^(1-n), n = 0.63 for the Kura basin (SNiP 2.04.03-85, table 4); 1.13 turns calendar days into sliding 24 h.
export const GEV = { loc: 35.094, scale: 12.94, shape: -0.219 }, N_EXP = 0.63, PEAK = 0.4;
export const daily = (T) => GEV.loc + (GEV.scale / GEV.shape) * (1 - (-Math.log(1 - 1 / T)) ** GEV.shape);
export const depth = (T, hours) => daily(T) * 1.13 * (hours / 24) ** (1 - N_EXP);
/** Return period of a storm depth, by bisection. Infinity above 1000 years. */
export function returnPeriod(mm, hours) { let a = 1.02, b = 1000; if (depth(b, hours) < mm) return Infinity; if (depth(a, hours) > mm) return 1; for (let i = 0; i < 50; i++) { const m = Math.sqrt(a * b); depth(m, hours) < mm ? (a = m) : (b = m); } return a; }
/** Cumulative rain (mm) of a Chicago-type design storm at t hours */
export function chicago(t, D, P) { t = Math.min(Math.max(t, 0), D); const tp = PEAK * D, k = 1 - N_EXP; return t <= tp ? PEAK * P * (1 - ((tp - t) / tp) ** k) : PEAK * P + (1 - PEAK) * P * ((t - tp) / (D - tp)) ** k; }
/** Runoff depth (mm) from cumulative rain, USDA curve number method */
export function scs(P, cn) { const S = 25400 / cn - 254, e = Math.max(P - 0.2 * S, 0); return e > 0 ? (e * e) / (P + 0.8 * S) : 0; }
/** Curve number for dry (1), average (2) or soaked (3) ground */
export const wetness = (cn, amc) => (cn >= 100 ? 100 : amc === 1 ? cn / (2.281 - 0.01281 * cn) : amc === 3 ? cn / (0.427 + 0.00573 * cn) : cn);
export const arf = (km2, hours) => Math.max(0.25, 1 - (0.048 * km2 ** (0.36 - 0.01 * Math.log(km2))) / hours ** 0.35); // Koutsoyiannis & Xanthopoulos 1999
/** Hydrograph (m3/s per minute step) of an upstream catchment: SCS triangular unit hydrograph */
export function hydrograph(exc, km2, tc) { const Tp = (0.5 + 0.6 * tc) / 60, qp = (0.208 * km2) / Tp, uh = []; for (let t = 0; t < 2.67 * Tp + 1 / 60; t += 1 / 60) uh.push(t <= Tp ? (qp * t) / Tp : Math.max(qp * (1 - (t - Tp) / (1.67 * Tp)), 0)); const k = (km2 * 1000) / Math.max(uh.reduce((a, b) => a + b, 0) * 60, 1e-9), Q = new Float64Array(exc.length + uh.length); exc.forEach((e, i) => { if (e > 0) uh.forEach((u, j) => (Q[i + j] += e * u * k)); }); return Q; }
