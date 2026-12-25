// Starts the application: loads the data while the plate fills, builds the world, then lifts the veil.
import { loadBoard, loadStreets, loadContext } from './data.js';
import { App, START } from './app.js';
import { T } from './i18n.js';

const veil = document.querySelector('#veil'), plate = veil.firstElementChild, step = (k) => plate.style.setProperty('--k', k), J = async (n) => { const r = await fetch(`./data/${n}.json`); if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.json(); }, fail = (key) => { const l = (navigator.language || '').startsWith('ka') ? 'ka' : 'en'; plate.lastElementChild.className = 'er'; plate.lastElementChild.textContent = T.ka[key] + (l === 'en' ? ` ${T.en[key]}` : ''); step(1); };
try {
  if (!document.createElement('canvas').getContext('webgl2')) fail('noWebgl');
  else {
    const fonts = Promise.all([400, 650].map((w) => document.fonts.load(`condensed ${w} 13px "Noto Sans Georgian"`, 'გA1'))).catch(() => 0); step(0.08); const d = await loadBoard(); step(0.3); const [st, ctx, blocks, transport, places, district, photos, sources, construction, objects, config] = await Promise.all([loadStreets(d), loadContext(), ...['blocks', 'transport', 'places', 'district', 'photos', 'sources', 'construction', 'objects'].map(J), fetch('./config.json').then((r) => r.json()).catch(() => ({}))]); step(0.48); await fonts;
    const app = (window.app = new App({ d, st, ctx, blocks, transport, places, district, photos, sources, construction, objects, config })); document.documentElement.lang = app.s.lang; await app.build((k) => step(0.48 + k * 0.42)); await app.e.compile(); step(1); app.draw(performance.now()); app.start(); window.ready = true;
    if (!app.given && !app.q.get('sel') && !matchMedia('(prefers-reduced-motion: reduce)').matches) { app.rig.set({ ...START, dist: 4200, el: 52, az: START.az - 38 }, true); setTimeout(() => app.rig.to(START, 2600), 250); } requestAnimationFrame(() => veil.classList.add('off'));
  }
} catch (e) { console.error(e); fail('loadFail'); }
