// The chat of the neighbours on Cloudflare: one room, kept by one Durable Object that sleeps while nobody writes.
// What the room does with a message is in room.js, which knows nothing of Cloudflare and is tested in tests/talk.test.js.
import { DurableObject } from 'cloudflare:workers';
import { Room, NAME, network } from './room.js';

const DAY = 864e5, json = (status, o) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export class ChatRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    this.room = new Room({ sql: ctx.storage.sql, env, sockets: () => ctx.getWebSockets().filter((w) => w.readyState === WebSocket.OPEN) });
    ctx.blockConcurrencyWhile(async () => { if ((await ctx.storage.getAlarm()) == null) await ctx.storage.setAlarm(Date.now() + DAY); });
  }
  async fetch(req) {
    const no = this.room.full(req.headers.get('x-net')); if (no) return json(429, { error: no });
    const [theirs, ours] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(ours); ours.serializeAttachment({ net: req.headers.get('x-net') });
    return new Response(null, { status: 101, webSocket: theirs, headers: { 'sec-websocket-protocol': NAME } });
  }
  webSocketMessage(ws, text) { return this.room.hear(ws, text); }
  webSocketClose(ws) { ws.close(); this.room.count(); }
  webSocketError() { this.room.count(); }
  /** Once a day what is too old goes */
  async alarm() { this.room.sweep(); await this.ctx.storage.setAlarm(Date.now() + DAY); }
}

const same = async (a, b) => { const h = (s) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return !!a && !!b && crypto.subtle.timingSafeEqual(await h(a), await h(b)); };
export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== '/live') return json(200, { service: 'Gldani chat' });
    if (req.headers.get('upgrade') !== 'websocket') return json(426, { error: 'A live connection only' });
    if (!env.SALT) return json(503, { error: 'Not set up' });
    if (!env.ALLOW_ORIGIN.split(' ').includes(req.headers.get('origin'))) return json(403, { error: 'Not from the map' });
    const [name, key] = (req.headers.get('sec-websocket-protocol') || '').split(',').map((s) => s.trim());
    if (name !== NAME || (env.OPEN !== 'yes' && !(await same(key, env.INVITE)))) return json(403, { error: 'By invitation' });
    const net = await network(req.headers.get('cf-connecting-ip') || '', env.SALT), on = new Request(req); on.headers.set('x-net', net); on.headers.delete('cf-connecting-ip');
    return env.ROOM.get(env.ROOM.idFromName('gldani'), { locationHint: 'eeur' }).fetch(on);
  },
};
