// Whether there is a chat at all, and with which key. Small, because it is asked at the start; the chat itself (talk.js) is fetched when somebody opens it.
import { store } from '../core.js';
const KEY = 'gldani-chat-key';
/** "#chat=<key>" is an invitation: it is kept in this browser and taken out of the address, so that a copied link never carries it. Returns { url, key } or null.
    config.json: "chat": { "url": "wss://…/live", "open": true }. Without "open" only the invited see the button */
export function gate(config, q) {
  const c = config?.chat; if (!c?.url) return null; const k = q.get('chat'); if (k && /^[\w-]{8,80}$/.test(k)) { store.set(KEY, k); q.delete('chat'); const h = new URLSearchParams(location.hash.slice(1)); h.delete('chat'); history.replaceState(null, '', `${location.pathname}${location.search}${h.size ? `#${h}` : ''}`); return { url: c.url, key: k, now: true }; }
  const key = store.get(KEY); return c.open || key ? { url: c.url, key } : null;
}
