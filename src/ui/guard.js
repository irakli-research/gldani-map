// Keeps a page that was too heavy for a device from failing again and again. A mark in the tab's storage says that the map is on the screen;
// if it is still there when the page starts, the browser had closed the page by itself, most likely for want of memory. Then the next start is a step lighter.
const KEY = 'gldani-run', CALM = 6e4, BEAT = 5e3, SOON = 6e4; // ms: running this long clears the count; the mark is renewed; an older mark is from a computer that was switched off
export class Guard {
  /** tab, own: storage of the tab and of the visitor; both may be missing or refuse */
  constructor(tab = safe('sessionStorage'), own = safe('localStorage')) { this.tab = tab; this.own = own; this.falls = 0; this.lighter = false; const m = this.read(); if (!m) return; this.falls = m.falls || 0; if (m.on && Date.now() - m.at < SOON) this.fall(m.level); else this.write({ falls: this.falls }); }
  read() { try { return JSON.parse(this.tab.getItem(KEY)); } catch { return null; } }
  write(o) { try { this.tab.setItem(KEY, JSON.stringify(o)); } catch { /* private mode */ } }
  /** The map gave up at this quality */
  fall(level) { this.falls++; if (level > 0) { this.lighter = true; try { this.own.setItem('gldani-quality', level - 1); } catch { /* private mode */ } } this.write({ falls: this.falls }); }
  /** Nothing lighter is left to try by itself */
  get tired() { return this.falls > 2; }
  forget() { this.falls = 0; this.write({ falls: 0 }); }
  /** From here on the map runs. A page that is left, or put away in the background, is no failure: phones close those as a matter of course */
  run(level, page = document, win = window) { const mark = () => this.write({ on: !page.hidden, at: Date.now(), level, falls: this.falls }), off = () => this.write({ falls: this.falls }); mark(); page.addEventListener('visibilitychange', mark); win.addEventListener('pagehide', off); win.addEventListener('pageshow', mark); this.off = off; setInterval(() => { if (!this.over && !page.hidden) mark(); }, BEAT); setTimeout(() => { if (!this.over) { this.falls = 0; mark(); } }, CALM); }
  /** The graphics card gave up while the page lives on. Returns whether to start again by itself */
  lost(level) { if (this.over) return false; this.over = true; this.fall(level); return !this.tired; }
}
function safe(n) { try { return globalThis[n]; } catch { return null; } }
