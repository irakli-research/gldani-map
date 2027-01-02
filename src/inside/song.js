// The song of the man with the guitar: one sound element that is heard only by whoever looks at him from close by, and only while he is at the microphone.
import { clamp, smooth } from '../util.js';
import { LONG } from './tune.js';

/** How loud he is heard, 0 to 1: the nearer the louder, up to four metres from the pane. D: metres from the eye to his window; look: cosine of the angle between the view and him; deep: how far he is behind the front, seen from the eye (negative: the eye is behind the house) */
export const heard = (D, look, deep) => (deep < 1 ? 0 : Math.min(4 / Math.max(D, 0.1), 1) * (1 - smooth(10, 16, D)) * smooth(0.80, 0.92, look));
/** The closed window between him and the listener keeps back the high notes: corner in Hz, steepness in dB; what it takes from the loudness is given back */
export const PANE = { corner: 1800, q: -4, back: 1.2 };

export class Song {
  constructor(url) { this.url = url; this.v = 0; this.a = null; this.wait = 0; }
  /** The file is asked for when somebody comes near with the sound switched on */
  get() {
    if (this.a || typeof Audio === 'undefined') return; const a = (this.a = new Audio()); a.preload = 'auto'; a.src = this.url; a.addEventListener('error', () => { this.bad = true; }); this.hush = () => { if (document.hidden) this.quiet(); }; document.addEventListener('visibilitychange', this.hush);
  }
  /** The way of the sound: through the pane, then as loud as the distance lets it be. c: the page's audio context; it runs only after a first press or key */
  way(c) { if (this.g) return; const p = c.createBiquadFilter(), g = (this.g = c.createGain()); p.type = 'lowpass'; p.frequency.value = PANE.corner; p.Q.value = PANE.q; g.gain.value = 0; this.src = c.createMediaElementSource(this.a); this.src.connect(p); p.connect(g); g.connect(c.destination); this.c = c; }
  /** sings: is he at the microphone; u: seconds of the song on his clock; to: loudness asked for; voice: the switch of the map's sound and its context, null when too far to load; t: ms. Gives back his clock, set right by what is heard */
  follow(sings, u, to, voice, t) {
    const dt = Math.min(Math.max((t - (this.t ?? t)) / 1000, 0), 0.1); this.t = t; if (voice?.on) this.get(); else to = 0; const { a } = this; if (!a || this.bad) return u; if (!sings || u > LONG - 0.1 || document.hidden) to = 0;
    this.v = clamp(to, this.v - dt / 0.7, this.v + dt / 0.7); if (this.v <= 0.004) { if (!a.paused) a.pause(); return u; }
    if (a.paused) { const c = voice?.c; if (c?.state !== 'running' || this.asked || to <= 0 || t < this.wait) { this.v = 0; return u; } this.way(c); this.loud(0); if (Math.abs(a.currentTime - u) > 0.05) a.currentTime = u; this.asked = true; a.play().then(() => { this.asked = false; this.watch(); }, () => { this.asked = false; this.wait = this.t + 1500; }); return u; }
    this.loud(this.v * PANE.back); if (a.seeking || a.readyState < 3) return u; const off = a.currentTime - u; return sings ? Math.max(u + (Math.abs(off) > 0.3 ? off : off * Math.min(dt * 2, 1)), 0) : u;
  }
  loud(v) { if (Math.abs(v - (this.was ?? -1)) < 0.003) return; this.was = v; this.g.gain.setTargetAtTime(v, this.c.currentTime, 0.04); }
  /** No picture is drawn any more (another view, a dialog, a tab behind): nobody tells it to stop, so it looks for itself */
  watch() { clearInterval(this.eye); let t = this.t; this.eye = setInterval(() => { if (this.a.paused) clearInterval(this.eye); else if (this.t === t) this.quiet(); t = this.t; }, 1500); }
  quiet() { this.v = 0; if (this.g) this.loud(0); if (this.a && !this.a.paused) this.a.pause(); }
  free() { this.quiet(); clearInterval(this.eye); if (!this.a) return; document.removeEventListener('visibilitychange', this.hush); this.src?.disconnect(); this.g?.disconnect(); this.a.removeAttribute('src'); this.a = this.g = this.src = null; }
}
