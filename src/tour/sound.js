// The voice of the tour. One element plays every chapter: a phone lets a page start a sound by itself only where a person has started it once.
export class Voice {
  constructor() { this.a = new Audio(); this.a.preload = 'auto'; this.src = ''; this.bad = false; this.a.addEventListener('error', () => { if (this.a.getAttribute('src')) this.fail(); }); this.onfail = null; }
  fail() { if (this.bad) return; this.bad = true; this.onfail?.(); }
  /** Which file, and from which second. Nothing is heard yet */
  set(src, t = 0) { if (src !== this.src) { this.src = src; this.bad = false; this.a.src = src; } this.at(t); }
  at(t) { const { a } = this; t = Math.max(t, 0); if (Math.abs(a.currentTime - t) < 0.05) return; if (a.readyState) a.currentTime = t; else a.addEventListener('loadedmetadata', () => { a.currentTime = t; }, { once: true }); }
  play() { this.on = true; const p = this.a.play(); p?.catch?.((x) => { if (x.name !== 'AbortError') this.fail(); }); }
  pause() { this.on = false; this.a.pause(); }
  /** Where it is, or null while it is not running, for instance because the file is still on its way */
  get t() { const { a } = this; return this.on && !a.paused && !a.seeking && a.readyState > 2 ? a.currentTime : null; }
  get over() { return this.a.ended; }
  free() { this.pause(); this.a.removeAttribute('src'); this.a.load(); this.src = ''; }
}
