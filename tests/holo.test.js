// The box of light over a mark: its place on the screen, the camera that makes room for it, and the price list of the supermarket in it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { stand, fits, lower, tallest, LABEL, GAP } from '../src/holo/aim.js';
import { item, sorted, sizeText, dayOf } from '../src/holo/prices.js';
import { shelfIndex, seek } from '../src/holo/find.js';
import { G } from '../src/ui/icons.js';
const room = [376, 72, 1368, 808], W = 1440, H = 900, data = JSON.parse(readFileSync(new URL('../public/data/fresco.json', import.meta.url)));

test('the box stands over its label and never leaves the free part of the picture', () => {
  const s = stand([900, 790], [900, 728, 990, 760], 500, room, W, H); assert.deepEqual([s.x, s.y, s.px, s.py], [945, 728, 945, 728 - GAP]);
  for (const at of [[380, 100], [1430, 890], [10, 500], [900, 400]]) { const q = stand(at, null, 500, room, W, H); assert.ok(q.px - 204 >= room[0] && q.px + 204 <= room[2] && q.py - 500 >= room[1], String(at)); }
  assert.equal(stand(null, null, 500, room, W, H), null); assert.equal(stand([-200, 300], null, 500, room, W, H), null);
});
test('the camera moves away until the spot stands low enough', () => {
  const v = { dist: 130, el: 40, az: 30 }, p = { x: 226, y: 390 }, q = lower(v, p, 260, 38, H), a = (30 * Math.PI) / 180, e = (40 * Math.PI) / 180;
  const eye = [q.x + Math.sin(a) * Math.cos(e) * 130, q.y + Math.cos(a) * Math.cos(e) * 130, Math.sin(e) * 130], f = [q.x - eye[0], q.y - eye[1], -eye[2]].map((n) => n / 130), up = [f[0], f[1], 0].map((n) => (n / Math.hypot(f[0], f[1])) * Math.sin(e)); up[2] = Math.cos(e); const d = [p.x - eye[0], p.y - eye[1], -eye[2]], dot = (m, n) => m[0] * n[0] + m[1] * n[1] + m[2] * n[2];
  assert.ok(Math.abs((-dot(d, up) / dot(d, f) / Math.tan((19 * Math.PI) / 180)) * 450 - 260) < 0.5); const t = tallest(room); assert.ok(fits([870, room[1] + t + LABEL + GAP + 6], t, room)); assert.ok(!fits([870, 400], t, room)); assert.ok(tallest(room, true) < t);
});
test('an offer ends after its last day, in Tbilisi', () => {
  const r = ['ა', 'a', '1 kg', 3, 5, '2027-01-04']; assert.deepEqual([item(r, '2027-01-04').price, item(r, '2027-01-04').off, item(r, '2027-01-05').price, item(r, '2027-01-05').was], [3, 40, 5, 0]); assert.equal(dayOf(Date.parse('2026-12-31T20:30:00Z')), '2027-01-01'); assert.equal(sizeText('750 ml', true), '750 მლ');
});
test('the price list is whole', () => {
  const ids = new Set(); for (const c of data.cats) { assert.ok(c.ka && c.en && !ids.has(c.id)); ids.add(c.id); for (const [ka, en, size, price, was, last, chain] of c.items) { assert.ok(/[ა-ჰ]/.test(ka) && !/[ა-ჰ]/.test(en), ka); assert.match(size, /^[\d.]+ (kg|g|l|ml|pc|cm)$/); assert.ok(price > 0 && (!was || was > price), en); assert.ok(!last || (was && /^\d{4}-\d\d-\d\d$/.test(last)), en); assert.ok(!chain || (data.chains[chain] && !was), en); } }
  assert.ok(sorted(data, data.day).offers.items.length > 20); assert.equal(sorted(data, '2027-02-01').offers, null); assert.equal(sorted(data, '2027-02-01').cats.length, data.cats.length);
  const src = readFileSync(new URL('../src/holo/fresco.js', import.meta.url), 'utf8'), signs = Object.fromEntries([.../SIGNS = \{([^}]*)\}/.exec(src)[1].matchAll(/(\w+): '(\w+)'/g)].map((m) => [m[1], m[2]])); for (const c of data.cats) assert.ok(G[signs[c.id]], c.id); assert.ok(G.offer);
});
test('every product has a small photo with its author and an open licence', () => {
  const used = new Set(data.cats.flatMap((c) => c.items.map((r) => { assert.ok(data.photos[r[7]], r[1]); return r[7]; }))); assert.deepEqual([...used].sort(), Object.keys(data.photos).sort());
  for (const [id, [title, by, licence, url]] of Object.entries(data.photos)) { const f = readFileSync(new URL(`../public/photos/shop/${id}.webp`, import.meta.url)); assert.equal(f.toString('latin1', 8, 12), 'WEBP'); assert.ok(f.length < 12000, id); assert.ok(title && by, id); assert.match(licence, /^(CC BY(-SA)? \d\.\d( de)?|CC0|Public domain)$/); assert.match(url, /^https:\/\/(commons\.wikimedia|world\.open(food|products)facts)\.org\//); }
});
test('the search finds goods in Georgian, English and Latin letters', () => {
  const all = shelfIndex(sorted(data, data.day).cats), names = (t) => seek(all, t).map((q) => q.en), first = (t) => names(t)[0];
  for (const [t, en] of [['ვაშლი', 'apples'], ['ვაშლები', 'apples'], ['qatami', 'chicken'], ['CHICK', 'chicken'], ['ზეთი', 'Sunflower oil'], ['borjomi', 'Borjomi'], ['კოკა კოლა', 'Coca-Cola'], ['lay’s', 'Lay’s'], ['შავი ჩაი', 'Black tea'], ['კონიაკი', 'brandy']]) assert.ok(first(t)?.includes(en), `${t}: ${first(t)}`);
  assert.equal(names('ვისკი').length, 6); assert.equal(names('cheese').length, 4); assert.equal(names('პური').length, 3); assert.equal(names('თევზი').length, 5); for (const t of ['', '  ', '„“', 'xyzzy', 'ჰჰჰ']) assert.equal(names(t).length, 0, t);
  for (const c of data.cats) for (const r of c.items) assert.ok(names(r[0]).includes(r[1]) && names(r[1]).includes(r[1]), r[1]);
});
test('every service of the stylist has a name in both languages, a time and a price, and the box says that all is invented', async () => {
  const { existsSync } = await import('node:fs'), src = readFileSync(new URL('../src/holo/stylist.js', import.meta.url), 'utf8'), { LIST, lasts, STYLIST } = await import('../src/holo/stylist.js'), places = readFileSync(new URL('../public/data/places.json', import.meta.url), 'utf8');
  for (const [id, sign, ka, en, items] of LIST) { assert.ok(G[sign] && /[ა-ჰ]/.test(ka) && en, id); for (const [k, e, min, price] of items) assert.ok(/[ა-ჰ]/.test(k) && /^[^ა-ჰ]+$/.test(e) && min > 0 && price > 0, e); }
  assert.equal(lasts(90, { h: 'h', m: 'min' }), '1 h 30 min'); assert.equal(lasts(120, { h: 'h', m: 'min' }), '2 h'); assert.ok(places.includes(`"${STYLIST}"`)); assert.match(src, /გამოგონილია/); assert.match(src, /are invented/); for (const f of ['stylist', 'stylist-wash']) assert.ok(existsSync(new URL(`../public/photos/${f}.webp`, import.meta.url)));
});
