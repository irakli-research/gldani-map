// Speech over somebody's head, as in video games: the letters come out one after the other, the words stay for a moment, then the bubble is gone.
import { clamp } from '../util.js';

const FAR = 320, HEAD = 1.94; // metres from which it can be read; how high over the ground it hangs

export class Speech {
  constructor(under) { this.el = document.createElement('div'); this.el.className = 'speech'; this.el.setAttribute('aria-hidden', 'true'); this.a = document.createElement('span'); this.b = document.createElement('i'); this.el.append(this.a, this.b); document.body.insertBefore(this.el, under); this.on = false; }
  /** trio: who speaks and what (trio.js); w: the world; lang: 0 Georgian, 1 English; quiet: nothing is to be shown */
  draw(trio, w, lang, quiet) {
    const q = quiet || !trio ? null : trio.said, m = q?.man, E = w.eye, z = m && (m.z ?? w.gz(m.x, m.y)), D = m ? Math.hypot(m.x - E[0], m.y - E[1], z + HEAD - E[2]) : 1e9; let at = D < FAR ? w.e.project(m.x, m.y, z + HEAD) : null; if (at && (at[0] < -60 || at[0] > w.e.W + 60 || at[1] < 0 || at[1] > w.e.H + 40)) at = null;
    if (at) { const k = `${E[0].toFixed(0)}|${E[1].toFixed(0)}|${E[2].toFixed(0)}`; if (k !== this.from) { this.from = k; this.seen = w.sees(m.x, m.y, z + HEAD, 1.2); } if (!this.seen) at = null; }
    const on = !!at; if (on !== this.on) { this.on = on; this.el.classList.toggle('on', on); } if (!on) return;
    const text = q.line[lang], n = Math.min(trio.letters(), text.length); if (this.text !== text || this.q !== q) { this.text = text; this.q = q; this.n = -1; this.el.classList.remove('on'); void this.el.offsetWidth; this.el.classList.add('on'); } if (n !== this.n) { this.n = n; this.a.textContent = text.slice(0, n); this.b.textContent = text.slice(n); }
    const k = clamp(1.12 - D / 420, 0.78, 1.08), s = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px) scale(${k.toFixed(3)}) translate(-50%, -100%)`; if (s !== this.s) { this.s = s; this.el.style.transform = s; }
  }
}
