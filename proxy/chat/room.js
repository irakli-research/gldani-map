// The room: who may write, what is kept, and who sees what.
//
// A device makes a long random secret for itself and sends it when it comes in. Here it is turned into a code (who), so that it can take its own messages back
// and be stopped if it misbehaves. The network address is turned into a code as well (net) and never kept as it is. Neither code is ever sent to anyone.
// Everything is erased after KEEP days.
import { cover, coarse } from './words.js';

export const NAME = 'gldani-chat';
/** Days a message is kept; messages sent at once; longest message; reports that hide a message; messages a day, so that the free plan is never used up */
export const KEEP = 30, PAGE = 50, LONG = 400, REPORTS = 3, MOST_A_DAY = 20000;
/** Live connections in all and from one network; frames a connection may send in 10 s */
const CROWD = 1000, HOUSE = 150, FRAMES = 30, DAY = 864e5;
/** Messages in a minute: of one device, of one network (a whole mobile operator can share one address), of everyone */
export const PACE = { who: 15, net: 120, all: 300 }; const GAP = 1000;

/** What one may ask for, and what only a moderator may */
const ALL = { say: 'say', old: 'old', name: 'name', google: 'sign', forget: 'forget', wipe: 'wipe', del: 'del', flag: 'flag', mod: 'mod' }, MODERATOR = { ban: 'ban', back: 'back', pause: 'pause' };

const enc = new TextEncoder(), hexa = (b) => [...new Uint8Array(b)].map((v) => v.toString(16).padStart(2, '0')).join('');
/** A code that cannot be turned back without the salt */
export async function code(salt, text) { const k = await crypto.subtle.importKey('raw', enc.encode(salt), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return hexa(await crypto.subtle.sign('HMAC', k, enc.encode(text))).slice(0, 32); }
/** The code of a network: one address, or the half of a long address that belongs to one household */
export const network = (ip, salt) => { let s = ip; if (ip.includes(':')) { const [a, b] = ip.split('::'), l = a ? a.split(':') : [], r = b ? b.split(':') : []; s = [...l, ...(ip.includes('::') ? Array(Math.max(0, 8 - l.length - r.length)).fill('0') : []), ...r].slice(0, 4).map((q) => parseInt(q || '0', 16)).join(':'); } return code(salt, `net ${s}`); };
const equal = async (a, b) => !!a && !!b && (await code('same', a)) === (await code('same', b));

/** Without what cannot be seen or turns the writing round, without towers of accents, without walls of empty lines */
export const tidy = (s) => String(s).normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u00ad\u061c\u200b\u200c\u200e\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, (c) => (c === '\t' ? ' ' : '')).replace(/(\p{M}{2})\p{M}+/gu, '$1').replace(/[^\S\n]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const LINK = /https?:|www\.|\b[a-z0-9-]+\.(?:com|net|org|info|ge|ru|me|io|ly|gg|xyz|top|club|site|online|shop|bet|app|tv|cc|tk)\b/i, NUMBER = /(?:\d[\s().+-]*){9,}/;
const TAKEN = /admin|moderat|support|gldani|^neighbou?r|ადმინ|მოდერატ|გამგეობ|მერია|პოლიცი|^მეზობელ|^ანონიმ|админ|модерат/i;
/** A name somebody typed, or null if it cannot be one */
export const named = (s) => { const n = tidy(s).replace(/\s+/g, ' '); return n.length >= 2 && n.length <= 40 && /^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u.test(n) && !TAKEN.test(n) && !n.split(' ').some(coarse) ? n : null; };

/** Reads a token of Google: who has signed in, if it is genuine, meant for this page and for this connection */
export async function google(jwt, { id, nonce, now = Date.now(), certs = async () => (await (await fetch('https://www.googleapis.com/oauth2/v3/certs')).json()).keys }) {
  const raw = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)), read = (s) => JSON.parse(new TextDecoder().decode(raw(s)));
  try {
    const [h, p, s] = String(jwt).split('.'), head = read(h), o = read(p), jwk = (await certs()).find((k) => k.kid === head.kid); if (head.alg !== 'RS256' || !jwk) return null;
    const key = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: 'RS256', ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, raw(s), enc.encode(`${h}.${p}`)))) return null;
    return id && o.aud === id && ['accounts.google.com', 'https://accounts.google.com'].includes(o.iss) && o.exp * 1000 > now && nonce && o.nonce === nonce && o.sub ? { sub: o.sub, name: tidy(o.name || '').slice(0, 60) } : null;
  } catch { return null; }
}

export class Room {
  /** sockets: () => the live connections. Each has send, close, serializeAttachment and deserializeAttachment */
  constructor({ sql, env, sockets, now = Date.now, certs }) {
    Object.assign(this, { sql, env, sockets, now, certs }); this.beat = new Map(); this.last = new Map();
    for (const q of [
      'CREATE TABLE IF NOT EXISTS msg (i INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, who TEXT NOT NULL, net TEXT NOT NULL, g TEXT, no INTEGER, name TEXT, sure INTEGER NOT NULL DEFAULT 0, text TEXT NOT NULL, state INTEGER NOT NULL DEFAULT 0)', // state 1: hidden after reports, 2: looked at by a moderator and fine
      'CREATE INDEX IF NOT EXISTS msg_who ON msg (who)',
      'CREATE TABLE IF NOT EXISTS flag (i INTEGER NOT NULL, who TEXT NOT NULL, net TEXT NOT NULL, PRIMARY KEY (i, who)) WITHOUT ROWID',
      'CREATE TABLE IF NOT EXISTS person (who TEXT PRIMARY KEY, name TEXT NOT NULL, sure INTEGER NOT NULL, g TEXT, at INTEGER NOT NULL) WITHOUT ROWID',
      'CREATE TABLE IF NOT EXISTS ban (k TEXT PRIMARY KEY, till INTEGER NOT NULL) WITHOUT ROWID',
      'CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL) WITHOUT ROWID',
    ]) sql.exec(q);
  }
  rows(q, ...b) { return this.sql.exec(q, ...b).toArray(); }
  kv(k) { return this.rows('SELECT v FROM kv WHERE k = ?', k)[0]?.v; }
  put(k, v) { this.sql.exec('INSERT OR REPLACE INTO kv (k, v) VALUES (?, ?)', k, String(v)); }
  get closed() { return this.kv('pause') === '1'; }

  // ---- coming in
  full(net) { const all = this.sockets(); return all.length >= CROWD ? 'The room is full' : all.filter((w) => w.deserializeAttachment()?.net === net).length >= HOUSE ? 'Too many connections from one network' : null; }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch { /* it has just left */ } }
  tell(make) { for (const w of this.sockets()) { const a = w.deserializeAttachment(); if (a?.who) { const o = make(a); if (o) this.send(w, o); } } }
  /** How many are here. Said at most every two seconds */
  count() { if (this.counting) return; this.counting = setTimeout(() => { this.counting = null; const n = this.here(); if (n !== this.n) { this.n = n; this.tell(() => ({ t: 'n', n })); } }, 2000); this.counting.unref?.(); }
  here() { return new Set(this.sockets().map((w) => w.deserializeAttachment()?.who).filter(Boolean)).size; }

  /** Counts something in a moving minute. False when it is too much */
  often(k, most, ms = 6e4) { const t = this.now(), L = (this.beat.get(k) || []).filter((q) => t - q < ms); if (L.length >= most) { this.beat.set(k, L); return false; } L.push(t); this.beat.set(k, L); if (this.beat.size > 5000) for (const [q, l] of this.beat) if (t - l.at(-1) > 6e4) this.beat.delete(q); return true; }

  async hear(ws, text) {
    const a = ws.deserializeAttachment() || {}, t = this.now(); if (typeof text !== 'string' || text.length > 6000) return ws.close(1009, 'Too long');
    if (!a.t || t - a.t > 1e4) { a.t = t; a.f = 0; } if (++a.f > FRAMES) return ws.close(1008, 'Too fast'); ws.serializeAttachment(a);
    let m = null; try { m = JSON.parse(text); } catch { /* not for us */ } if (!m || typeof m !== 'object') return;
    if (m.t === 'hi') return this.hi(ws, a, m); if (!a.who) return;
    if (Object.hasOwn(ALL, m.t)) return this[ALL[m.t]](ws, a, m); if (a.mod && Object.hasOwn(MODERATOR, m.t)) return this[MODERATOR[m.t]](ws, a, m);
  }
  async hi(ws, a, m) {
    if (a.who || typeof m.me !== 'string' || !/^[\w-]{40,90}$/.test(m.me)) return; a.who = await code(this.env.SALT, `who ${m.me}`); a.nonce = hexa(crypto.getRandomValues(new Uint8Array(16))); if (m.mod && this.often(`mod ${a.net}`, 10)) a.mod = await equal(m.mod, this.env.MOD_KEY); ws.serializeAttachment(a);
    this.send(ws, { t: 'hi', you: this.you(a), keep: KEEP, long: LONG, google: this.env.GOOGLE_ID || null, nonce: a.nonce, n: this.here(), pause: this.closed, ...this.page(a) }); this.count();
  }
  /** A number for the one without a name: always the same on one device, and says nothing about it */
  you(a) { const p = this.rows('SELECT name, sure FROM person WHERE who = ?', a.who)[0]; return { no: 1000 + (parseInt(a.who.slice(0, 8), 16) % 9000), name: p?.name || null, sure: !!p?.sure, mod: !!a.mod }; }
  /** A message as this one may see it */
  show(r, a) { return { i: r.i, at: r.at, text: r.text, ...(r.name ? { name: r.name, sure: !!r.sure } : { no: r.no }), ...(r.who === a.who ? { mine: true } : {}), ...(a.mod && r.state === 1 ? { held: true } : {}) }; }
  page(a, before = Number.MAX_SAFE_INTEGER) { const L = this.rows(`SELECT * FROM msg WHERE i < ? ${a.mod ? '' : 'AND state <> 1'} ORDER BY i DESC LIMIT ?`, before, PAGE + 1), more = L.length > PAGE; return { list: L.slice(0, PAGE).reverse().map((r) => this.show(r, a)), more }; }
  old(ws, a, m) { if (Number.isSafeInteger(m.before) && this.often(`old ${a.net}`, 30)) this.send(ws, { t: 'old', ...this.page(a, m.before) }); }

  // ---- writing
  no(ws, why, id) { this.send(ws, { t: 'no', why, id }); }
  banned(a, g) { return [`w ${a.who}`, `n ${a.net}`, ...(g ? [`g ${g}`] : [])].some((k) => (this.rows('SELECT till FROM ban WHERE k = ?', k)[0]?.till || 0) > this.now()); }
  /** How many were written today. The number of the first one of the day is kept, so nothing has to be counted */
  today() { const d = Math.floor(this.now() / DAY), top = this.rows("SELECT seq FROM sqlite_sequence WHERE name = 'msg'")[0]?.seq || 0, [k, first] = (this.kv('day') || '').split(' ').map(Number); if (k === d) return top - first; this.put('day', `${d} ${top}`); return 0; }
  say(ws, a, m) {
    const t = this.now(), no = (why) => this.no(ws, why, m.id), p = m.as === 'name' ? this.rows('SELECT * FROM person WHERE who = ?', a.who)[0] : null, text = tidy(m.text ?? '');
    if (!text) return; if (text.length > LONG) return no('long'); if (this.closed && !a.mod) return no('pause'); if (this.banned(a, p?.g)) return no('ban'); if (m.as === 'name' && !p) return no('name');
    if (!p?.sure && !a.mod) { if (LINK.test(text)) return no('link'); if (NUMBER.test(text)) return no('number'); }
    const was = this.last.get(a.who); if (was && t - was.t < GAP) return no('fast'); if (was && was.text === text && t - was.t < 12e4) return no('same');
    if (!this.often(`who ${a.who}`, PACE.who) || !this.often(`net ${a.net}`, PACE.net) || !this.often('all', PACE.all)) return no('fast'); if (this.today() >= MOST_A_DAY) return no('day');
    this.last.set(a.who, { t, text }); if (this.last.size > 2000) for (const [k, v] of this.last) if (t - v.t > 12e4) this.last.delete(k);
    if (p && t - p.at > DAY) this.sql.exec('UPDATE person SET at = ? WHERE who = ?', t, a.who);
    const r = this.rows('INSERT INTO msg (at, who, net, g, no, name, sure, text) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *', t, a.who, a.net, p?.g ?? null, p ? null : this.you(a).no, p?.name ?? null, p?.sure ?? 0, cover(text))[0];
    this.tell((q) => ({ t: 'msg', m: this.show(r, q), ...(q.who === a.who ? { id: m.id } : {}) }));
  }

  // ---- names
  /** A typed name, only as long as nobody can sign in */
  name(ws, a, m) { if (this.env.GOOGLE_ID) return; const n = typeof m.name === 'string' && named(m.name); if (!n) return this.no(ws, 'badname'); if (!this.often(`name ${a.net}`, 10)) return this.no(ws, 'fast'); this.keep(ws, a, n, 0, null); }
  async sign(ws, a, m) { if (!this.env.GOOGLE_ID || !this.often(`name ${a.net}`, 10)) return this.no(ws, 'fast'); const o = await google(m.jwt, { id: this.env.GOOGLE_ID, nonce: a.nonce, now: this.now(), certs: this.certs }); if (!o || !o.name) return this.no(ws, 'sign'); this.keep(ws, a, o.name, 1, await code(this.env.SALT, `google ${o.sub}`)); }
  keep(ws, a, name, sure, g) { this.sql.exec('INSERT OR REPLACE INTO person (who, name, sure, g, at) VALUES (?, ?, ?, ?, ?)', a.who, name, sure, g, this.now()); this.send(ws, { t: 'you', you: this.you(a) }); }
  forget(ws, a) { this.sql.exec('DELETE FROM person WHERE who = ?', a.who); this.send(ws, { t: 'you', you: this.you(a) }); }

  // ---- taking back, reporting
  drop(L) { for (const { i } of L) { this.sql.exec('DELETE FROM msg WHERE i = ?', i); this.sql.exec('DELETE FROM flag WHERE i = ?', i); } if (L.length) this.tell(() => ({ t: 'gone', i: L.map((r) => r.i) })); }
  del(ws, a, m) { const r = this.rows('SELECT i, who FROM msg WHERE i = ?', +m.i || 0)[0]; if (r && (a.mod || r.who === a.who)) this.drop([r]); }
  /** Everything this device ever wrote, and its name */
  wipe(ws, a) { this.drop(this.rows('SELECT i FROM msg WHERE who = ?', a.who)); this.forget(ws, a); }
  flag(ws, a, m) {
    const r = this.rows('SELECT * FROM msg WHERE i = ?', +m.i || 0)[0]; if (!r || r.who === a.who || !this.often(`flag ${a.who}`, 10)) return; this.sql.exec('INSERT OR IGNORE INTO flag (i, who, net) VALUES (?, ?, ?)', r.i, a.who, a.net); this.send(ws, { t: 'flag', i: r.i });
    // three people in three places, so that one person with three windows cannot silence anyone
    const q = this.rows('SELECT COUNT(DISTINCT net) AS n FROM flag WHERE i = ?', r.i)[0].n; if (r.state === 0 && q >= REPORTS) { this.sql.exec('UPDATE msg SET state = 1 WHERE i = ?', r.i); r.state = 1; this.tell((w) => (w.mod ? { t: 'held', m: this.show(r, w) } : { t: 'gone', i: [r.i] })); }
  }

  // ---- the moderator
  async mod(ws, a, m) { if (!this.often(`mod ${a.net}`, 10)) return this.no(ws, 'fast'); a.mod = typeof m.key === 'string' && (await equal(m.key, this.env.MOD_KEY)); ws.serializeAttachment(a); if (!a.mod) return this.no(ws, 'key'); this.send(ws, { t: 'you', you: this.you(a), ...this.page(a) }); }
  /** The one who wrote this may not write for some days, and what they wrote is erased. A network is shut for a day at most: many may share it */
  ban(ws, a, m) { const r = this.rows('SELECT * FROM msg WHERE i = ?', +m.i || 0)[0]; if (!r || r.who === a.who) return; const t = this.now(), till = t + Math.min(Math.max(+m.days || 1, 1), 3650) * DAY, put = (k, v) => this.sql.exec('INSERT OR REPLACE INTO ban (k, till) VALUES (?, ?)', k, v); put(`w ${r.who}`, till); if (r.g) put(`g ${r.g}`, till); else put(`n ${r.net}`, Math.min(till, t + DAY)); this.drop(this.rows('SELECT i FROM msg WHERE who = ?', r.who)); }
  back(ws, a, m) { const r = this.rows('SELECT * FROM msg WHERE i = ?', +m.i || 0)[0]; if (!r || r.state !== 1) return; this.sql.exec('UPDATE msg SET state = 2 WHERE i = ?', r.i); r.state = 2; this.tell((w) => ({ t: 'back', m: this.show(r, w) })); }
  /** Nobody but a moderator writes until it is lifted */
  pause(ws, a, m) { this.put('pause', m.on ? 1 : 0); this.tell(() => ({ t: 'pause', on: !!m.on })); }

  sweep() { const t = this.now(), old = t - KEEP * DAY; this.sql.exec('DELETE FROM msg WHERE at < ?', old); this.sql.exec('DELETE FROM flag WHERE i NOT IN (SELECT i FROM msg)'); this.sql.exec('DELETE FROM person WHERE at < ?', old); this.sql.exec('DELETE FROM ban WHERE till < ?', t); }
}
