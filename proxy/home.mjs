// The part of the bus relay that runs on a computer in Tbilisi (Node 22 or newer): `node home.mjs`. It keeps one connection
// open to pipe.js on Cloudflare and answers its questions with worker.js, which asks TTC. No port is opened on this computer.
//
// Settings, from settings.json beside this file (or the file named in SETTINGS) or from the environment: PIPE_URL (wss://…/home), HOME_KEY, TTC_KEY.
import { readFileSync } from 'node:fs'; import relay from './worker.js';
let file = {}; try { file = JSON.parse(readFileSync(process.env.SETTINGS || new URL('./settings.json', import.meta.url), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
const set = { ...file, ...Object.fromEntries(['PIPE_URL', 'HOME_KEY', 'TTC_KEY', 'TTC_BASE'].filter((k) => process.env[k]).map((k) => [k, process.env[k]])) };
for (const k of ['PIPE_URL', 'HOME_KEY', 'TTC_KEY']) if (!set[k]) { console.error(`${k} is not set`); process.exit(1); }
const PING = 25000, SHORT = 2000, LONG = 60000, OTHER = 5 * 60000; let wait = SHORT, said = ''; // ms between signs of life; ms before connecting again, at first and at most, and after another computer took over
const say = (s) => { if (s !== said) console.log(new Date().toISOString(), (said = s)); }; // only changes are written, so the log stays small

async function answer(ws, text) {
  let q; try { q = JSON.parse(text); } catch { return; } if (typeof q.path !== 'string' || !/^\/(vehicles|stops\/\d+:\d{1,6})$/.test(q.path)) return;
  const r = await relay.fetch(new Request(`http://home${q.path}`), set), body = await r.text(); if (q.path === '/vehicles') say(r.ok ? 'TTC answers' : body); if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ id: q.id, status: r.status, body }));
}
function connect() {
  const ws = new WebSocket(set.PIPE_URL, ['gldani-buses', set.HOME_KEY]); let heard = Date.now(), over = false; const again = (e) => { if (over) return; over = true; clearInterval(life); const other = e?.code === 1012; say(other ? 'another computer took over' : 'connection lost'); setTimeout(connect, other ? OTHER : wait); wait = Math.min(wait * 2, LONG); };
  const life = setInterval(() => { if (Date.now() - heard > PING * 2.5) { ws.close(); again(); } else if (ws.readyState === WebSocket.OPEN) ws.send('ping'); }, PING);
  ws.onopen = () => { heard = Date.now(); wait = SHORT; say('connected'); }; ws.onmessage = (m) => { heard = Date.now(); if (m.data !== 'pong') answer(ws, m.data).catch((e) => say(e.message)); }; ws.onclose = again; ws.onerror = again;
}
connect();
