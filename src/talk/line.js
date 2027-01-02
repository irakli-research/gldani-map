// The live connection to the chat. It comes back by itself, later each time, and is there only while the window is open.
const NAME = 'gldani-chat', BEAT = 45e3;
export class Line {
  /** hello: () => what is said on coming in. on: { [kind]: (message) => {} }, and state('wait' | 'on' | 'off') */
  constructor({ url, key }, hello, on, Socket = globalThis.WebSocket) { Object.assign(this, { url, key, hello, on, Socket }); this.tries = 0; this.live = false; }
  open() { if (this.want) return; this.want = true; this.tries = 0; this.dial(); }
  close() { this.want = false; clearTimeout(this.again); clearInterval(this.beat); this.live = false; const w = this.ws; this.ws = null; w?.close(); }
  dial() {
    clearTimeout(this.again); this.on.state?.(this.tries > 2 ? 'off' : 'wait'); const ws = (this.ws = new this.Socket(this.url, this.key ? [NAME, this.key] : [NAME])); let met = false;
    ws.onopen = () => { if (ws !== this.ws) return; ws.send(JSON.stringify(this.hello())); clearInterval(this.beat); this.beat = setInterval(() => ws.readyState === 1 && ws.send('ping'), BEAT); };
    ws.onmessage = (e) => { if (ws !== this.ws || e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m.t === 'hi') { met = true; this.live = true; this.tries = 0; this.on.state?.('on'); } this.on[m.t]?.(m); };
    ws.onclose = () => { if (ws !== this.ws) return; clearInterval(this.beat); this.live = false; if (!this.want) return; if (!met) this.tries++; this.on.state?.(this.tries > 2 ? 'off' : 'wait'); this.again = setTimeout(() => this.dial(), Math.min(3e4, 900 * 2 ** this.tries) * (0.8 + Math.random() * 0.4)); };
  }
  send(m) { if (!this.live || this.ws?.readyState !== 1) return false; this.ws.send(JSON.stringify(m)); return true; }
}
