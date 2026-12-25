// Lets the app's own loaders read the packed data from disk, so the tests see exactly what a browser sees.
import { readFileSync } from 'node:fs';
import { loadBoard, loadStreets, loadContext, loadHydro } from '../src/data.js';
const root = new URL('../public/', import.meta.url), web = globalThis.fetch;
globalThis.fetch = async (u, o) => (String(u).startsWith('./') ? new Response(readFileSync(new URL(u, root))) : web(u, o));
export const json = (n) => JSON.parse(readFileSync(new URL(`data/${n}.json`, root)));
export const has = (p) => { try { return readFileSync(new URL(p, root)).length > 0; } catch { return false; } };
export const board = () => loadBoard(), streets = (d) => loadStreets(d), context = () => loadContext(), hydro = () => loadHydro();
