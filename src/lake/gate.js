// The way to the dashboards of the two lakes. That of the Big Lake (scene.js, board.js) is fetched the first time it is asked for, with its data; the Small Lake needs little.
import { el } from '../util.js';
import { btn, num } from '../ui/bits.js';
import { card, cap, count, duo, columns } from '../ui/board.js';
import { timeline, projectRow, photoFigure } from '../ui/cards.js';

const WORDS = {
  ka: { names: ['დიდი ტბა', 'პატარა ტბა'], wait: 'ტბის მონაცემები იტვირთება', area: 'ფართობი', level: 'წყლის დონე რუკაზე', born: ['გაჩნდა 1970-იან წლებში. ', 'დიდი ტბიდან', ' მარილის მოსაპოვებლად წყალს უშვებდნენ და ის სამხრეთ-დასავლეთის ღრმულში ჩადიოდა.'], src: 'წყარო: გამა კონსალტინგის კვლევა, 2024', story: 'როგორ გაჩნდა', more: 'ტბის სრული კვლევა სრულ რუკაზეა: სიღრმეები, წყლის დონის ისტორია და პროექტი.' },
  en: { names: ['Big Lake', 'Small Lake'], wait: 'Loading the data on the lake', area: 'Area', level: 'Water level on the map', born: ['It appeared in the 1970s, when water was let out of the ', 'Big Lake', ' for salt mining and ran into the hollow to the south-west.'], src: 'Source: study by GAMMA Consulting, 2024', story: 'How it appeared', more: 'The whole study of the lake is on the full map: depths, the history of its level and the project.' },
};
const head = (app, w, id, ...x) => card('hero lake', el('div', { class: 'hh' }, el('span', {}), btn(app.t.close, () => app.select(null), { icon: 'close', class: 'rb shut', size: 17 })), el('div', { class: 'ln' }, el('h2', {}, w.names[id])), x);

/** Fetches the dashboard of the Big Lake. app.lake is there once it has arrived */
export function load(app) {
  return (app.lakeP ??= Promise.all([import('./scene.js'), fetch('./data/lake.json').then((r) => { if (!r.ok) throw new Error(`lake: ${r.status}`); return r.json(); }), import('./lake.css')]).then(([m, data]) => { app.lake = new m.Lake(app, data); const s = app.s.sel; if (app.q.get('part')) app.lake.tab = m.TABS.includes(app.q.get('part')) ? app.q.get('part') : 'lake'; if (s?.kind === 'lake' && !s.id) { app.ui.shown = ''; app.select(s, !app.given || !!app.rig.fly); } return app.lake; }).catch((x) => { console.warn('lake', x); app.lakeP = null; if (app.s.sel?.kind === 'lake') app.ui.toast(app.t.loadFail); }));
}
/** Both columns of a lake's dashboard. While the big one is on its way there is only its head */
export function lake(app, { id }) {
  const w = WORDS[app.s.lang]; if (!id && !app.light) { if (app.lake) return app.lake.columns(); load(app); return columns([head(app, w, 0, el('p', { class: 'sub wait' }, w.wait))]); }
  const l = app.d.lakes[id], of = id ? /პატარა ტბ/ : /დიდი ტბ|გლდანის ტბ/, P = app.facts.projects.filter((p) => (id ? p.id === 'small_lake' : of.test(p.ka || ''))), past = app.facts.timeline.filter((q) => of.test(q.ka)), shots = app.photos.filter((f) => of.test(f.ka || ''));
  return columns([head(app, w, id), card('size', cap(w.area), count(l.ha, 1, { unit: app.t.m.ha }), duo([count(l.level, 0, { unit: app.t.m.m }), w.level])), !id ? card('born', el('p', { class: 'say' }, w.more)) : card('born', cap(w.story), el('p', { class: 'say' }, w.born[0], el('button', { type: 'button', class: 'pl', onclick: () => app.select({ kind: 'lake', id: 0 }, true) }, w.born[1]), w.born[2]), el('p', { class: 'src' }, w.src))],
    [P.length ? card('plans', cap(app.t.hub.plans), el('div', { class: 'list' }, P.map((p) => projectRow(app, p)))) : null, past.length ? card('past', cap(app.t.d.history), timeline(app, past)) : null, shots.length ? card('shots', cap(app.t.d.photos), el('div', { class: 'strip' }, shots.map((f) => photoFigure(app, f)))) : null]);
}
