// Starts the light map. The model and the lists come at once; the trees, the distances and the layers follow when the first picture is on the screen or when they are asked for.
import { load } from './shape.js';
import { Scene } from './scene.js';
import { LiteApp, board } from './app.js';
import { shift } from '../rows/street.js';
import { handheld } from '../ui/choice.js';
import { T } from '../i18n.js';
import './lite.css';

const veil = document.querySelector('#veil'), plate = veil.firstElementChild, step = (k) => plate.style.setProperty('--k', k), J = async (n) => { const r = await fetch(`./data/${n}.json`); if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.json(); }, $ = (s) => document.querySelector(s);
const fail = (key) => { const l = (navigator.language || '').startsWith('ka') ? 'ka' : 'en', b = document.createElement('button'); plate.lastElementChild.className = 'er'; plate.lastElementChild.textContent = T.ka[key] + (l === 'en' ? ` ${T.en[key]}` : ''); step(1); veil.classList.remove('off'); b.type = 'button'; b.textContent = l === 'en' ? `${T.ka.again} / ${T.en.again}` : T.ka.again; b.onclick = () => location.reload(); if (!plate.querySelector('button')) plate.append(b); };
try {
  $('meta[name=theme-color]')?.setAttribute('content', '#e9e7e2'); step(0.08); let n = 0; const NAMES = ['transport', 'places', 'district', 'photos', 'sources', 'construction', 'names', 'forecast', 'care', 'reach'], all = (L) => L.map((p) => p.then((v) => { step(0.08 + (++n / L.length) * 0.5); return v; })), blocks = J('blocks');
  const fonts = Promise.race([Promise.all([...[500, 600].map((w) => `${w} 13px "Google Sans"`), '650 13px "Noto Sans Georgian"'].map((f) => document.fonts.load(f, 'გA1'))).catch(() => 0), new Promise((r) => setTimeout(r, 2500))]);
  const [model, config, B, ...rest] = await Promise.all(all([load(blocks), fetch('./config.json').then((r) => r.json()).catch(() => ({})), blocks, ...NAMES.map(J)])), D = Object.fromEntries(NAMES.map((k, i) => [k, rest[i]])); D.far = D.reach; board(model.s, model.G); shift(model.s.stops, 3);
  const scene = new Scene($('#gl'), model), app = (window.app = new LiteApp({ ...D, d: model.s, blocks: B, config, trees: model.bin.trees[0] })); document.documentElement.lang = app.s.lang; app.link = handheld() ? null : 'light'; scene.fell = () => fail('loadFail'); await scene.build((k) => step(0.6 + k * 0.36)); await fonts; await app.build(scene); step(1);
  app.draw(performance.now()); app.start(); window.ready = true; app.labels.again(); requestAnimationFrame(() => veil.classList.add('off')); setTimeout(() => scene.trees().catch((x) => console.warn('trees', x)), 60);
} catch (e) { console.error(e); fail(/webgl2/.test(e.message) ? 'noWebgl' : 'loadFail'); }
