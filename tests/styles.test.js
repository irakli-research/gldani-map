// The styles of all parts apply to the whole page, also those that are fetched later. Two parts that give the same name to different things spoil each other,
// so a name is given by one folder of the source only, unless it is one of the common pieces below.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src'), files = readdirSync(SRC, { recursive: true }).map((f) => f.replaceAll('\\', '/')), read = (f) => readFileSync(join(SRC, f), 'utf8'), part = (f) => (f.includes('/') ? f.split('/')[0] : 'app');
/** Pieces of the interface that several parts use as they are, and words for a state, which are styled only together with another name */
const COMMON = new Set([...'acts btn cap chart cu er exit gone hh how ie list more rb rows seg shut src strip sub sx tags tick tl val'.split(' '), ...'four ka main nil no off ok on open still two'.split(' ')]);
/** Every name in the value of a class: also those that are chosen between, or put together */
const names = (js) => { const out = new Set(); for (const m of js.matchAll(/\b(?:class|className)\b['"]?\s*[:=]\s*((?:\$\{[^}]*\}|[^,;}])*)|classList\.\w+\(([^)]*)\)|class=\\?"([^"\\]*)/g)) for (const s of m[3] != null ? [m[3]] : [...(m[1] ?? m[2]).matchAll(/'([^']*)'|"([^"]*)"|`([^`]*)`/g)].map((q) => (q[1] ?? q[2] ?? q[3]).replace(/[\w-]*\$\{[^}]*\}[\w-]*/g, ' '))) for (const c of s.split(/\s+/)) if (/^[a-z][\w-]*$/i.test(c)) out.add(c); return out; };

test('a name in the styles belongs to one part of the interface', () => {
  const styled = new Set(files.filter((f) => f.endsWith('.css')).flatMap((f) => [...read(f).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/\.([a-z][\w-]*)(?=[^{}]*\{)/gi)].map((m) => m[1]))), by = new Map();
  for (const f of files) if (f.endsWith('.js')) for (const c of names(read(f))) if (styled.has(c)) (by.get(c) ?? by.set(c, new Set()).get(c)).add(part(f));
  assert.ok(by.size > 200, `${by.size} names`);
  const twice = [...by].filter(([c, p]) => p.size > 1 && !COMMON.has(c)).map(([c, p]) => `.${c}: ${[...p].join(', ')}`); assert.deepEqual(twice, [], 'give one of them another name, or add it to COMMON if both mean the same piece');
  for (const c of COMMON) assert.ok(by.get(c)?.size > 1, `${c} is no longer common`);
});
