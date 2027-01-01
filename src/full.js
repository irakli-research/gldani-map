// Starts the full map: loads the data while the plate fills, builds the world, then lifts the veil.
import { loadBoard, loadStreets, loadContext, loadReach } from './data.js';
import { App, START } from './app.js';
import { pictures } from './world/world.js';
import { Guard } from './ui/guard.js';
import { handheld, swap } from './ui/choice.js';
import { T } from './i18n.js';

const veil = document.querySelector('#veil'), plate = veil.firstElementChild, step = (k) => plate.style.setProperty('--k', k), J = async (n) => { const r = await fetch(`./data/${n}.json`); if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.json(); };
const fail = (key, again) => {
  const l = (navigator.language || '').startsWith('ka') ? 'ka' : 'en'; plate.lastElementChild.className = 'er'; plate.lastElementChild.textContent = T.ka[key] + (l === 'en' ? ` ${T.en[key]}` : ''); step(1); veil.classList.remove('off');
  const add = (k, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l === 'en' ? `${k(T.ka)} / ${k(T.en)}` : k(T.ka); b.onclick = f; plate.append(b); }; if (again) add((t) => t.again, again); add((t) => t.map.try, () => swap(null, 'light'));
};
const guard = new Guard(), again = () => { guard.forget(); location.reload(); };
try {
  if (guard.falls && handheld()) swap(null, 'light'); /* the phone had closed it: the light map is there for that */ else if (!document.createElement('canvas').getContext('webgl2')) fail('noWebgl'); else if (guard.tired) fail('heavy', again);
  else {
    step(0.08); let n = 0; const all = (list) => list.map((p) => p.then((v) => { step(0.08 + (++n / list.length) * 0.4); return v; })), fonts = Promise.all([...[400, 650].map((w) => `condensed ${w} 13px "Noto Sans Georgian"`), ...[400, 500, 600].map((w) => `${w} 13px "Google Sans"`), '260 13px "Google Sans Flex"'].map((f) => document.fonts.load(f, 'გA1'))).catch(() => 0), board = loadBoard(); // everything is asked for at once
    const [d, st, ctx, art, far, blocks, transport, places, district, photos, sources, construction, objects, names, sport, forecast, care, config] = await Promise.all(all([board, loadStreets(board), loadContext(), pictures(), loadReach(), ...['blocks', 'transport', 'places', 'district', 'photos', 'sources', 'construction', 'objects', 'names', 'sport', 'forecast', 'care'].map(J), fetch('./config.json').then((r) => r.json()).catch(() => ({}))])); await fonts;
    const app = (window.app = new App({ d, st, ctx, art, far, blocks, transport, places, district, photos, sources, construction, objects, names, sport, forecast, care, config, guard })); document.documentElement.lang = app.s.lang; app.fell = (e) => { if (guard.lost(e.level)) setTimeout(() => location.reload(), 900); else fail('heavy', again); };
    await app.build((k) => step(0.48 + k * 0.42)); await app.e.compile(); step(1); app.e.zone.warm = true; app.draw(performance.now()); app.e.zone.warm = false; app.e.chill(); app.start(); window.ready = true; if (guard.lighter) app.ui.toast(app.t.lighter, 9000);
    if (!app.given && !app.q.get('sel') && !app.q.has('tour') && !matchMedia('(prefers-reduced-motion: reduce)').matches) { app.rig.set({ ...START, dist: 4200, el: 52, az: START.az - 38 }, true); setTimeout(() => app.rig.to(START, 2600), 250); } app.labels.again(); requestAnimationFrame(() => veil.classList.add('off'));
  }
} catch (e) { console.error(e); fail('loadFail'); }
