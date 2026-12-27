import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { buildCatalog } from '../engine/tools/catalog.mjs';
for (const app of fs.readdirSync('apps').filter(a => a !== 'zz-probe' && fs.existsSync(`apps/${a}/app.json`) && !JSON.parse(fs.readFileSync(`apps/${a}/app.json`)).features.music)) test(`فهرس ${app} سليم`, () => {
  const stage = JSON.parse(fs.readFileSync(`apps/${app}/app.json`)).features.stage; const { shows, moments, themes, scenes, songs, shelves } = buildCatalog(app); assert.ok(shows.length);
  assert.equal(new Set(shows.map(s => s.id)).size, shows.length);
  for (const s of shows) { assert.ok(s.age && (stage ? Array.isArray(s.genres) : s.genres.length && s.colors.length === 3), s.id); const k = new Set();
    if (s.full) assert.ok(s.episodes.every(e => e.s > 0) && s.full.every(e => e.s === 0), s.id); else assert.equal(new Set(s.episodes.map(e => e.s === 0)).size, 1, s.id);
    for (const e of [...s.episodes, ...(s.full ?? [])]) { assert.ok(e.n > 0 && e.s >= 0, `${s.id} ${e.s}:${e.n}`); assert.ok(!k.has(`${e.s}:${e.n}`)); k.add(`${e.s}:${e.n}`); for (const v of e.v) { assert.match(v.id, /^[\w-]{11}$/); assert.ok(v.d > 0 && v.l && v.by); } } }
  assert.equal(new Set(themes.map(t => t.id)).size, themes.length);
  for (const t of themes) { assert.match(t.id, /^[\w-]{11}$/); assert.ok(t.t && t.d > 30 && t.d < 300, t.t); assert.ok(!t.show || shows.some(s => s.id === t.show), t.show); }
  assert.equal(new Set(scenes.map(x => x.id)).size, scenes.length);
  for (const x of scenes) { assert.match(x.id, /^[\w-]{11}$/); assert.ok(x.t && x.of && x.d >= 15 && x.d < 300, x.t); assert.ok(!x.show || shows.some(s => s.id === x.show), x.show); }
  assert.equal(new Set([...songs, ...themes].flatMap(x => [x.id, ...(x.b ?? [])])).size, [...songs, ...themes].flatMap(x => [x.id, ...(x.b ?? [])]).length, 'فيديو مكرر بين التترات والأغاني');
  for (const x of songs) { assert.match(x.id, /^[\w-]{11}$/); assert.ok(x.t && x.of && x.d >= 25 && x.d < 420, x.t); assert.ok(!x.show || shows.some(s => s.id === x.show), x.show); }
  if (stage) for (const s of shows) { const f = [...(s.cast ?? []).map(c => c.actor), ...(s.crew ?? []).map(c => c.name)]; assert.ok(f.every(n => n && n.trim() === n), s.id); assert.ok(!s.year || (s.year >= 1900 && s.year <= new Date().getFullYear()), `${s.id} ${s.year}`); }
  if (shelves.length && !stage) for (const s of shows) { const on = shelves.filter(x => x.shows.includes(s.id)); assert.equal(on.length, 1, `${s.id} لازم له رف أساسي واحد في shelves.json`); assert.equal(on[0].side, s.age === 'للصغار' ? 'small' : 'big', s.id); }
  for (const x of shelves) { assert.ok(stage || x.shows.length <= 25, `رف «${x.t}» كبر، اقسمه`); const l = [...x.shows, ...(x.also ?? [])]; assert.equal(new Set(l).size, l.length, x.t); for (const id of l) assert.ok(shows.some(s => s.id === id), id); }
  if (fs.existsSync(`apps/${app}/full.json`)) { const l = JSON.parse(fs.readFileSync(`apps/${app}/full.json`)); assert.equal(new Set(l.map(x => x.id)).size, l.length); for (const x of l) assert.ok(x.p > 0 && x.d > (stage ? 0 : 1800) && shows.some(s => s.id === x.show), x.id); }
  for (const m of moments) assert.ok(shows.find(s => s.id === m.show)?.episodes.some(e => e.s === m.s && e.n === m.n));
});
