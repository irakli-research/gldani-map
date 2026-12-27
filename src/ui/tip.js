// A name over something that moves: shown under the pointer, or for a while after a tap.
export class Tip {
  constructor(under) { this.el = document.createElement('div'); this.el.className = 'tip'; this.el.setAttribute('role', 'status'); document.body.insertBefore(this.el, under); this.till = 0; this.g = null; }
  /** Shows g until t; a mere pointer does not end what a tap began */
  over(g, text, till) { if (till < this.till && this.g && g !== this.g) return; if (this.g !== g || this.text !== text) this.el.textContent = this.text = text; this.g = g; this.till = Math.max(till, g === this.g ? this.till : 0); }
  /** at: [x, y] on the screen, or null when it is out of sight */
  draw(t, at, W, H) {
    if (this.g && t > this.till) this.g = null; const on = !!(this.g && at && at[0] > 0 && at[0] < W && at[1] > 30 && at[1] < H); if (on !== this.on) { this.on = on; this.el.classList.toggle('on', on); this.wide = null; } if (!on) return;
    // to say how wide it is the page has to lay itself out: asked once for a name and a size of the window, not in every picture
    if (this.wide == null || this.said !== this.text || this.W !== W || this.H !== H) { this.wide = this.el.offsetWidth; this.said = this.text; this.W = W; this.H = H; this.x = null; } const half = this.wide / 2 + 6, x = Math.min(Math.max(at[0], half), W - half); if (x === this.x && at[1] === this.y && at[0] === this.ax) return; this.x = x; this.y = at[1]; this.ax = at[0];
    this.el.style.transform = `translate(${x.toFixed(1)}px, ${at[1].toFixed(1)}px) translate(-50%, -100%)`; this.el.style.setProperty('--nib', `${(at[0] - x).toFixed(1)}px`);
  }
}
