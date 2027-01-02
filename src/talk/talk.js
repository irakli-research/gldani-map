// The chat of the neighbours: a pane of liquid glass over the map. Fetched when it is first opened; while it is closed there is no connection and nothing is drawn.
// The server is proxy/chat. Everything others wrote goes onto the page as text, never as HTML.
import { el } from '../util.js';
import { icon, btn } from '../ui/bits.js';
import { store } from '../core.js';
import { Line } from './line.js';
import { Lens, able } from './lens.js';
import { WORDS } from './words.js';
import './talk.css';

const ME = 'gldani-chat-me', OK = 'gldani-chat-ok', AS = 'gldani-chat-as', MOD = 'gldani-chat-mod', ROUND = 24, NEAR = 70, /* messages kept in the window */ HELD = 300, GSI = 'https://accounts.google.com/gsi/client', phone = () => innerWidth <= 900, TB = 'Asia/Tbilisi';
const secret = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(33)))).replace(/\+/g, '-').replace(/\//g, '_');
const day = (ms) => Math.floor((ms + 144e5) / 864e5), same = (a, b) => a && b && !a.held && !b.held && !!a.mine === !!b.mine && a.name === b.name && a.sure === b.sure && a.no === b.no && b.at - a.at < 3e5 && day(a.at) === day(b.at);

export class Talk {
  constructor(app, gate) {
    this.app = app; this.list = []; this.more = false; this.on = false; this.state = 'wait'; this.n = 0; this.as = store.get(AS) === 'name' ? 'name' : 'no'; this.you = { no: 0, name: null, sure: false, mod: false }; this.keep = 30; this.long = 400; this.me = store.get(ME); this.okay = !!this.me && store.get(OK) === '1'; this.me ||= secret(); // the secret is kept only once the rules are accepted
    const put = (m) => { const i = this.list.findIndex((q) => q.i >= m.i); if (i < 0) this.list.push(m); else this.list.splice(i, this.list[i].i === m.i ? 1 : 0, m); };
    this.line = new Line(gate, () => ({ t: 'hi', me: this.me, mod: store.get(MOD) || undefined }), {
      state: (s) => { this.state = s; this.sky(); }, n: (m) => { this.n = m.n; this.sky(); },
      hi: (m) => { Object.assign(this, { you: m.you, keep: m.keep, long: m.long, google: m.google, nonce: m.nonce, n: m.n, paused: m.pause, more: m.more, list: m.list }); if (!this.you.name) this.as = 'no'; this.sky(); this.draw(true); this.foot(); },
      you: (m) => { this.you = m.you; if (m.list) { this.list = m.list; this.more = m.more; if (this.trial) store.set(MOD, this.trial); this.trial = null; } if (!this.you.name) this.setAs('no'); else if (this.naming) this.setAs('name'); this.naming = false; this.draw(!!m.list); this.foot(); if (this.sheet) this.about(); },
      msg: (m) => { const own = m.m.mine, low = this.low(); const next = this.list.length > 0 && m.m.i > this.list.at(-1).i; put(m.m); if (m.id && m.id === this.sent) { this.sent = null; this.field.value = ''; this.grow(); } if (low && this.list.length > HELD) { this.list.splice(0, 100); this.more = true; this.draw(true); } else if (next) this.tail(own || low); else this.draw(own || low); if (!own && !low) this.down.hidden = false; },
      old: (m) => { const h = this.box.scrollHeight - this.box.scrollTop; this.list = [...m.list, ...this.list]; this.more = m.more; this.asking = false; this.draw(); this.box.scrollTop = this.box.scrollHeight - h; },
      gone: (m) => { const s = new Set(m.i); this.list = this.list.filter((q) => !s.has(q.i)); this.draw(); }, held: (m) => { put(m.m); this.draw(); }, back: (m) => { if (!this.list.length || m.m.i >= this.list[0].i) put(m.m); this.draw(); }, flag: () => this.say(this.t.flagged), pause: (m) => { this.paused = m.on; this.foot(); if (this.sheet) this.about(); },
      no: (m) => { this.sent = null; if (m.why === 'key') { this.trial = null; store.set(MOD, ''); } this.say(this.t.no[m.why] || this.t.no.off); this.sendB && (this.sendB.disabled = false); },
    });
    this.build();
  }
  get t() { return WORDS[this.app.s.lang]; }

  // ---- the window
  build() {
    const t = this.t, draft = this.field?.value || '', was = this.el; this.sheet = null; this.el = el('section', { class: 'talk', role: 'dialog', 'aria-label': t.title, hidden: !this.on, onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Escape') this.sheet ? this.about(false) : this.close(); } });
    this.sign = el('p', { class: 'talk-sky', role: 'status' }); this.box = el('div', { class: 'talk-list', tabindex: '0', role: 'log', 'aria-label': t.title, onscroll: () => { if (this.low()) this.down.hidden = true; if (this.box.scrollTop < 40 && this.more && !this.asking && this.list.length) { this.asking = true; if (!this.line.send({ t: 'old', before: this.list[0].i })) this.asking = false; } } });
    this.down = btn(t.fresh, () => this.end(true), { icon: 'chevron', text: 1, class: 'talk-down', size: 15 }); this.down.hidden = true; this.word = el('p', { class: 'talk-word', role: 'alert', hidden: true }); this.low_ = el('div', { class: 'talk-foot' });
    this.field = el('textarea', { class: 'talk-in', rows: '1', placeholder: t.ph, 'aria-label': t.ph, maxlength: String(this.long), enterkeyhint: 'send', oninput: () => this.grow(), onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); this.post(); } } }); this.field.value = draft;
    this.main = el('div', { class: 'talk-main' }, el('div', { class: 'talk-mid' }, this.box, this.down), this.word, this.low_); if (able() && !this.app.light) { this.lens ??= new Lens('talk-lens'); this.el.classList.add('talk-wet'); }
    this.el.append(el('i', { class: 'talk-rim' }), el('i', { class: 'talk-frost' }), ...(this.lens ? [this.lens.el] : []), el('header', { class: 'talk-head' }, el('h2', {}, t.title), this.sign, btn(t.about, () => this.about(!this.sheet), { icon: 'info', class: 'sx', size: 17 }), btn(t.close, () => this.close(), { icon: 'close', class: 'sx', size: 16 })), this.main);
    if (was?.isConnected) was.replaceWith(this.el); this.sky(); this.draw(true); this.foot(); this.eye?.disconnect(); this.eye = new ResizeObserver(() => this.fit()); this.eye.observe(this.el);
  }
  /** The interface has been built anew (another language, a phone turned round) */
  again() { this.build(); this.app.ui.root.append(this.el); this.button(); if (this.on) this.end(); }
  button() { const b = this.app.ui.chatB; b?.setAttribute('aria-expanded', String(this.on)); document.documentElement.classList.toggle('chatting', this.on); }
  fit() { const w = this.el.offsetWidth, h = this.el.offsetHeight; if (w && this.lens) this.lens.size(w, h, ROUND); this.app.need = true; }
  get rect() { const r = this.el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }
  toggle() { this.on ? this.close() : this.open(); }
  open() {
    if (this.on) return; this.on = true; if (!this.el.isConnected) this.app.ui.root.append(this.el); this.el.hidden = false; this.button(); this.fit(); this.line.open(); this.end(); if (!phone()) (this.okay ? this.field : this.el.querySelector('.talk-ok'))?.focus({ preventScroll: true });
    this.view ??= () => { const v = visualViewport; if (v) this.el.style.setProperty('--talk-keys', `${Math.max(0, Math.round(innerHeight - v.height - v.offsetTop))}px`); }; globalThis.visualViewport?.addEventListener('resize', this.view); this.app.labels.again?.();
  }
  close() { if (!this.on) return; this.on = false; this.line.close(); this.el.hidden = true; this.about(false); globalThis.visualViewport?.removeEventListener('resize', this.view); this.button(); this.app.ui.chatB?.focus({ preventScroll: true }); this.app.need = true; }
  sky() { const t = this.t, s = this.state; this.sign.className = `talk-sky talk-${s}`; this.sign.replaceChildren(el('i', {}), s === 'on' ? t.online(this.n) : t[s]); }
  say(text) { const low = this.low(); this.word.textContent = text; this.word.hidden = false; if (low) this.end(); clearTimeout(this.wt); this.wt = setTimeout(() => (this.word.hidden = true), 5200); }

  // ---- the messages
  low() { const b = this.box; return b.scrollHeight - b.scrollTop - b.clientHeight < NEAR; }
  end(soft) { this.box.scrollTo({ top: this.box.scrollHeight, behavior: soft ? 'smooth' : 'auto' }); this.down.hidden = true; }
  time(ms) { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TB }).format(ms); }
  date(ms) { const d = day(Date.now()) - day(ms); return d === 0 ? this.t.today : d === 1 ? this.t.yesterday : this.app.when(ms).date; }
  draw(down) { const t = this.t, L = this.list, none = !L.length && this.state === 'on'; this.box.replaceChildren(...(none ? [el('div', { class: 'talk-none' }, icon('chat', 28), el('p', {}, t.empty), this.paused ? null : el('p', {}, t.empty2))] : L.flatMap((m, k) => this.one(m, L[k - 1])))); if (down) this.end(); }
  /** Only the newest message is added, so that a busy hour costs the map nothing; the scrolling waits for the next picture */
  tail(down) { const L = this.list, [day, row] = [this.one(L.at(-1), L.at(-2))].flatMap((q) => (q.length > 1 ? q : [null, q[0]])); row.classList.add('talk-new'); this.box.append(...(day ? [day, row] : [row])); if (down && !this.soon) this.soon = requestAnimationFrame(() => { this.soon = 0; this.end(); }); }
  /** One message in one line: who, what, when. The same person again goes on without the name. Returns the line of a new day before it, if there is one */
  one(m, p) {
    const t = this.t, joins = same(p, m), by = m.name || t.nb(m.no), hue = [...by].reduce((h, c) => (h * 31 + c.codePointAt(0)) % 360, 7) * 137 % 360, time = this.time(m.at), acts = btn(t.act, () => this.menu(m, row), { icon: 'dots', class: 'talk-dots', size: 15 }); acts.setAttribute('aria-haspopup', 'true');
    const row = el('article', { class: `talk-msg${m.mine ? ' talk-mine' : ''}${joins ? ' talk-join' : ''}${m.held ? ' talk-held' : ''}`, style: `--talk-hue: ${hue}`, title: time, onclick: (e) => { if (matchMedia('(hover: none)').matches && !e.target.closest('button') && !String(getSelection())) this.menu(m, row); } },
      el('p', { class: 'talk-text' }, joins ? null : el('b', { class: 'talk-by', title: m.mine ? t.you : null }, by, m.sure ? el('span', { class: 'talk-sure', title: t.sure, role: 'img', 'aria-label': t.sure }, icon('tick', 11)) : m.name ? el('i', { title: t.unsure, 'aria-label': t.unsure }, '?') : null), joins ? null : ' ', el('span', { class: 'talk-what' }, m.text)), joins ? null : el('time', { datetime: new Date(m.at).toISOString() }, time), acts, m.held ? el('small', { class: 'talk-why' }, t.held) : null);
    return !p || day(p.at) !== day(m.at) ? [el('p', { class: 'talk-day' }, this.date(m.at)), row] : [row];
  }
  menu(m, row) {
    const t = this.t, had = this.box.querySelector('.talk-menu'), own = had?.parentNode === row; had?.remove(); if (own) return; const go = (name, f, cls = '') => btn(name, () => { box.remove(); f(); }, { class: `talk-act${cls}` }), { mod } = this.you;
    const box = el('div', { class: 'talk-menu' }, m.held && mod ? go(t.put, () => this.line.send({ t: 'back', i: m.i })) : null, m.mine || mod ? go(t.del, () => this.line.send({ t: 'del', i: m.i }), ' talk-red') : null, !m.mine && !mod ? go(t.flag, () => this.line.send({ t: 'flag', i: m.i })) : null, mod && !m.mine ? go(t.ban, () => this.app.ui.ask(t.ban, t.banQ, t.ban, t.cancel, () => this.line.send({ t: 'ban', i: m.i, days: 30 })), ' talk-red') : null); row.append(box); box.scrollIntoView({ block: 'nearest' }); box.firstElementChild?.focus({ preventScroll: true });
  }

  // ---- writing
  foot() {
    const t = this.t, f = this.low_, had = document.activeElement === this.field; f.className = 'talk-foot'; this.sendB = null; if (!this.okay) { f.classList.add('talk-card'); return f.replaceChildren(el('p', {}, t.hello), el('p', { class: 'talk-dim' }, t.hello2(this.keep)), btn(t.agree, () => { this.okay = true; store.set(ME, this.me); store.set(OK, '1'); this.foot(); this.field.focus(); }, { class: 'btn main talk-ok' })); }
    if (this.paused && !this.you.mod) { f.classList.add('talk-card'); return f.replaceChildren(el('p', {}, t.paused)); } if (this.naming) return this.nameIn(f);
    const named = this.as === 'name', who = btn(named ? this.you.name : t.anon, () => { if (this.you.name) return this.setAs(named ? 'no' : 'name', true); this.naming = true; this.foot(); }, { icon: 'swap', text: 1, class: 'talk-as', size: 14 }); who.title = `${t.as}`; who.setAttribute('aria-pressed', String(named)); this.sendB = btn(t.send, () => this.post(), { icon: 'send', class: 'talk-send', size: 17 }); this.left = el('span', { class: 'talk-left' });
    f.replaceChildren(el('div', { class: 'talk-write' }, who, this.field, this.left, this.sendB)); this.grow(); if (had) this.field.focus({ preventScroll: true });
  }
  setAs(k, again) { this.as = k; store.set(AS, k); if (again) { this.foot(); if (!phone()) this.field.focus(); } }
  /** A name: from Google where that is set up, otherwise typed and marked as unconfirmed */
  nameIn(f) {
    const t = this.t, no = btn(t.cancel, () => { this.naming = false; this.foot(); }, {}); f.classList.add('talk-card'); if (this.google) { const spot = el('div', { class: 'talk-google' }); f.replaceChildren(el('p', { class: 'talk-dim' }, t.googleN), el('div', { class: 'talk-acts' }, spot, no)); return void this.gsi(spot); }
    const i = el('input', { class: 'talk-name', type: 'text', placeholder: t.nameQ, 'aria-label': t.nameQ, maxlength: '40', autocomplete: 'name', onkeydown: (e) => { if (e.key === 'Enter') ok.click(); } }), ok = btn(t.save, () => { if (i.value.trim() && !this.line.send({ t: 'name', name: i.value })) this.say(t.no.off); }, { class: 'btn main' }); f.replaceChildren(el('b', {}, t.nameT), i, el('p', { class: 'talk-dim' }, t.nameN), el('div', { class: 'talk-acts' }, ok, no)); i.focus();
  }
  async gsi(spot) {
    try { await (Talk.gsi ??= new Promise((ok, no) => { const s = el('script', { src: GSI, async: true, onload: ok, onerror: () => { Talk.gsi = null; no(new Error('gsi')); } }); document.head.append(s); })); const g = globalThis.google.accounts.id; g.initialize({ client_id: this.google, nonce: this.nonce, callback: (r) => { if (!this.line.send({ t: 'google', jwt: r.credential })) this.say(this.t.no.off); } }); g.renderButton(spot, { type: 'standard', shape: 'pill', size: 'large', theme: this.app.dark ? 'filled_black' : 'outline', locale: this.app.s.lang }); } catch (x) { console.warn('chat', x); this.say(this.t.googleF); }
  }
  grow() { const i = this.field, n = this.long - i.value.length; i.style.height = 'auto'; i.style.height = `${Math.min(i.scrollHeight, 96)}px`; if (this.left) this.left.textContent = n < 80 ? String(n) : ''; if (this.sendB) this.sendB.disabled = !i.value.trim(); }
  post() { const text = this.field.value.trim(); if (!text || this.sent) return; this.sent = Math.random().toString(36).slice(2, 10); if (!this.line.send({ t: 'say', text, as: this.as, id: this.sent })) { this.sent = null; return this.say(this.t.no.off); } const id = this.sent; setTimeout(() => { if (this.sent === id) this.sent = null; }, 4000); }

  // ---- rules, what is stored, the moderator
  about(on = true) {
    this.sheet?.remove(); this.sheet = null; this.main.hidden = on; this.low_.before(this.word); this.word.hidden = true; if (!on) return void (this.on && this.end()); const t = this.t, c = this.app.D.config?.chat || {}, list = (L) => el('ul', {}, L.map((s) => el('li', {}, s))), ask = (name, q, m) => btn(name, () => this.app.ui.ask(name, q, name, t.cancel, () => this.line.send(m)), {});
    const key = el('input', { class: 'talk-name', type: 'password', placeholder: t.modQ, 'aria-label': t.modQ, autocomplete: 'off' }), { mod, name } = this.you;
    this.sheet = el('div', { class: 'talk-about', tabindex: '0' }, el('h3', {}, t.rules), list(t.ruleL), el('h3', {}, t.data), list(t.dataL(this.keep)), c.contact ? el('p', { class: 'talk-dim' }, `${t.who}: `, /^https:|@[\w-]+\./.test(c.contact) ? el('a', { href: c.contact.startsWith('https:') ? c.contact : `mailto:${c.contact}`, target: '_blank', rel: 'noopener noreferrer' }, c.contact.replace(/^https:\/\//, '')) : c.contact) : null, el('div', { class: 'talk-acts' }, ask(t.wipe, t.wipeQ, { t: 'wipe' }), name ? btn(t.forget, () => this.line.send({ t: 'forget' }), {}) : null),
      mod ? [el('h3', {}, t.modT), el('p', { class: 'talk-dim' }, t.modOn), el('div', { class: 'talk-acts' }, btn(this.paused ? t.go : t.pause, () => this.line.send({ t: 'pause', on: !this.paused }), {}), btn(t.modOut, () => { store.set(MOD, ''); this.line.close(); this.about(false); this.line.open(); }, {}))] : el('details', { class: 'talk-mod' }, el('summary', {}, t.modT), el('form', { class: 'talk-acts', onsubmit: (e) => { e.preventDefault(); this.trial = key.value.trim(); if (this.trial) this.line.send({ t: 'mod', key: this.trial }); } }, key, btn(t.modIn, () => key.form.requestSubmit(), {})))); this.main.after(this.sheet, this.word);
  }
}
