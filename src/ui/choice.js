// Which of the two maps opens. A phone or a tablet gets the light one, a computer the full one; the switch on the map changes that until the tab is closed.
// The next visit of a phone starts with the light map again, so one try of the heavy one does no lasting harm.
const KEY = 'gldani-map';
/** Phones and tablets. An iPad says it is a Mac, but no Mac has a touch screen */
export const handheld = (n = navigator, coarse = !!globalThis.matchMedia?.('(hover: none) and (pointer: coarse)').matches) => /Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent || '') || !!n.userAgentData?.mobile || (/Mac/.test(n.platform || '') && n.maxTouchPoints > 1) || coarse;
/** 'light' or 'full'. hash: the link the page was opened with; kept: what the switch was set to in this tab */
export function choose(hash, kept, small) { const q = new URLSearchParams(hash.replace(/^#/, '')).get('map'); return ['light', 'full'].includes(kept) ? kept : q === 'light' ? 'light' : small ? 'light' : 'full'; }
export const kept = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
/** Turns the switch: the page starts again with the other map, at the same place. hash: the link it shall open with instead */
export function swap(app, to, hash = null) { try { sessionStorage.setItem(KEY, to); } catch { /* private mode: the link below carries it */ } app?.hash(); setTimeout(() => { const q = new URLSearchParams((hash ?? location.hash).slice(1)); to === 'light' ? q.set('map', 'light') : q.delete('map'); history.replaceState(null, '', `#${q}`); location.reload(); }, app ? 450 : 0); }
