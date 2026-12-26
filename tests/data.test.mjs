import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { buildCatalog } from '../engine/tools/catalog.mjs';
for (const app of fs.readdirSync('apps').filter(a => fs.existsSync(`apps/${a}/app.json`))) test(`فهرس ${app} سليم`, () => {
  const { shows, moments, themes, scenes } = buildCatalog(app); assert.ok(shows.length);
  assert.equal(new Set(shows.map(s => s.id)).size, shows.length);
  for (const s of shows) { assert.ok(s.genres.length && s.age && s.colors.length === 3, s.id); const k = new Set();
    for (const e of s.episodes) { assert.ok(e.n > 0 && e.s > 0, `${s.id} ${e.s}:${e.n}`); assert.ok(!k.has(`${e.s}:${e.n}`)); k.add(`${e.s}:${e.n}`); for (const v of e.v) { assert.match(v.id, /^[\w-]{11}$/); assert.ok(v.d > 0 && v.l && v.by); } } }
  assert.equal(new Set(themes.map(t => t.id)).size, themes.length);
  for (const t of themes) { assert.match(t.id, /^[\w-]{11}$/); assert.ok(t.t && t.d > 30 && t.d < 300, t.t); assert.ok(!t.show || shows.some(s => s.id === t.show), t.show); }
  assert.equal(new Set(scenes.map(x => x.id)).size, scenes.length);
  for (const x of scenes) { assert.match(x.id, /^[\w-]{11}$/); assert.ok(x.t && x.of && x.d >= 15 && x.d < 300, x.t); assert.ok(!x.show || shows.some(s => s.id === x.show), x.show); }
  for (const m of moments) assert.ok(shows.find(s => s.id === m.show)?.episodes.some(e => e.s === m.s && e.n === m.n));
});
