// Barking: a few recorded barks (BigSoundBank, CC0), pitched to each dog and placed where the dog is.
import { clamp, smooth } from '../util.js';

const SLOT = 0.6; // seconds from one bark to the next in the file
export class Voice {
  constructor(url) { this.url = url; this.on = true; const wake = () => { if (!this.on || this.failed) return; try { this.c ??= new (window.AudioContext || window.webkitAudioContext)(); if (this.c.state === 'suspended') this.c.resume(); } catch { this.failed = true; } }; for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { passive: true }); document.addEventListener('visibilitychange', () => this.c && (document.hidden ? this.c.suspend() : this.on && this.c.resume())); }
  async load() { if (this.p || !this.c) return this.p; return (this.p = fetch(this.url).then((r) => r.arrayBuffer()).then((b) => this.c.decodeAudioData(b)).then((b) => { this.starts(b); this.b = b; const { c } = this, out = (this.out = c.createGain()); out.gain.value = 0.9; const lim = c.createDynamicsCompressor(); out.connect(lim).connect(c.destination); const echo = c.createDelay(0.5), lp = c.createBiquadFilter(), g = c.createGain(); echo.delayTime.value = 0.21; lp.type = 'lowpass'; lp.frequency.value = 1500; g.gain.value = 0.16; out.connect(echo).connect(lp).connect(g).connect(lim); }).catch(() => { this.failed = true; })); }
  /** Where each bark begins */
  starts(b) { const d = b.getChannelData(0), r = b.sampleRate; this.at = []; for (let i = 0; i < 8; i++) { let k = Math.floor(i * SLOT * r); const e = Math.min(k + SLOT * r, d.length); while (k < e && Math.abs(d[k]) < 0.06) k++; this.at.push(Math.max(k / r - 0.012, 0)); } }
  /** D: metres to the listener; pan: -1 left, 1 right; pitch: 1 as recorded; small: use the lighter voice */
  bark(D, pan, pitch, small) {
    this.emit(D, pan, pitch * (0.95 + Math.random() * 0.1), this.at?.[small ? 5 + Math.floor(Math.random() * 3) : Math.floor(Math.random() * 5)], 0.44, (1 / (1 + D / 13)) * (1 - smooth(130, 220, D)));
  }
  /** A piece of the file from second `at` on, `len` long, at loudness v; dull: something stands between */
  emit(D, pan, rate, at, len, v, dull) {
    const { c } = this; if (!this.on || this.failed || !c || c.state !== 'running') return; if (!this.b) { this.load(); return; } if (v < 0.01) return; const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), p = c.createStereoPanner?.(); s.buffer = this.b; s.playbackRate.value = rate; g.gain.value = v; f.type = 'lowpass'; f.frequency.value = dull ? 900 : clamp(16000 / (1 + D / 45), 1800, 16000); s.connect(f).connect(g); if (p) { p.pan.value = clamp(pan, -0.85, 0.85); g.connect(p).connect(this.out); } else g.connect(this.out); s.start(0, at, len);
  }
}
