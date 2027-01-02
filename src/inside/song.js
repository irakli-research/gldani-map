// The song of the man with the guitar: one sound element that is heard only by whoever looks at him from close by, and only while he is at the microphone.
import { clamp, smooth } from '../util.js';
import { LONG } from './tune.js';

/** How loud he is heard, 0 to 1. D: metres from the eye to his window; look: cosine of the angle between the view and him; deep: how far he is behind the front, seen from the eye (negative: the eye is behind the house) */
export const heard = (D, look, deep) => (deep < 1 ? 0 : (1 - smooth(7, 14, D)) * smooth(0.80, 0.92, look));

export class Song {
  constructor(url) { this.url = url; this.v = 0; this.a = null; this.shut = false; this.sync = false; }
  /** The file is asked for when somebody comes near with the sound switched on. A browser lets a page be heard only after a press or a key, so a refused start waits for one */
  get() {
    if (this.a || typeof Audio === 'undefined') return this.a; const a = (this.a = new Audio()); a.preload = 'auto'; a.src = this.url; a.addEventListener('error', () => { this.bad = true; }); this.wake = () => { this.shut = false; }; for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) addEventListener(e, this.wake, { passive: true });
    this.hush = () => { if (document.hidden) this.quiet(); }; document.addEventListener('visibilitychange', this.hush); return a;
  }
  /** sings: is he at the microphone; u: seconds of the song on his clock; to: loudness asked for; on: may be loaded; t: ms. Gives back his clock, set right by what is heard */
  follow(sings, u, to, on, t) {
    const dt = Math.min(Math.max((t - (this.t ?? t)) / 1000, 0), 0.1); this.t = t; if (!on) to = 0; else this.get(); const { a } = this; if (!a || this.bad) return u; if (!sings || u > LONG - 0.1 || document.hidden) to = 0;
    this.v = clamp(to, this.v - dt / 0.7, this.v + dt / 0.7); if (this.v <= 0.004) { if (!a.paused) a.pause(); return u; }
    const v = 0.9 * this.v * this.v; if (Math.abs(a.volume - v) > 0.002) a.volume = v;
    if (a.paused) { if (this.shut || this.asked || to <= 0) return u; if (Math.abs(a.currentTime - u) > 0.05) a.currentTime = u; this.asked = true; a.play().then(() => { this.asked = false; this.watch(); }, (x) => { this.asked = false; if (x.name === 'NotAllowedError') this.shut = true; }); return u; }
    if (a.seeking || a.readyState < 3) return u; const off = a.currentTime - u; return sings ? Math.max(u + (Math.abs(off) > 0.3 ? off : off * Math.min(dt * 2, 1)), 0) : u;
  }
  /** No picture is drawn any more (another view, a dialog, a tab behind): nobody tells it to stop, so it looks for itself */
  watch() { clearInterval(this.eye); let t = this.t; this.eye = setInterval(() => { if (this.a.paused) clearInterval(this.eye); else if (this.t === t) this.quiet(); t = this.t; }, 1500); }
  quiet() { this.v = 0; if (this.a && !this.a.paused) this.a.pause(); }
  free() { this.quiet(); clearInterval(this.eye); if (!this.a) return; for (const e of ['pointerdown', 'pointerup', 'keydown', 'touchend']) removeEventListener(e, this.wake); document.removeEventListener('visibilitychange', this.hush); this.a.removeAttribute('src'); this.a = null; }
}
