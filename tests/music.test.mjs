import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
for (const app of fs.readdirSync('apps').filter(a => fs.existsSync(`apps/${a}/app.json`) && JSON.parse(fs.readFileSync(`apps/${a}/app.json`)).features.music)) test(`فهرس ${app} سليم`, () => {
  const { artists, songs, albums, concerts, mixes } = JSON.parse(fs.readFileSync(`apps/${app}/data/catalog.json`)), uniq = (l, n) => assert.equal(new Set(l.map(x => x.id)).size, l.length, `${n}: رقم مكرر`);
  for (const [l, n] of [[artists, 'المطربون'], [songs, 'الأغاني'], [albums, 'الألبومات'], [concerts, 'الحفلات'], [mixes, 'القوائم']]) { assert.ok(l.length, n); uniq(l, n); for (const x of l) assert.ok(x.t && /^[a-z0-9-]+$/.test(x.id), `${n}: ${x.id}`); }
  const A = new Set(artists.map(a => a.id)), S = new Map(songs.map(s => [s.id, s]));
  for (const s of songs) {
    assert.ok(A.has(s.a[0]), s.id); assert.ok(s.v.length, `${s.id} بدون نسخ`); if (s.y) assert.ok(s.y > 1900 && s.y <= 2030, `${s.id} ${s.y}`);
    for (const v of s.v) { assert.match(v[0], /^[\w-]{11}$/, s.id); assert.ok('rctljoqmab'.includes(v[1]), s.id); assert.ok(v[2] > 0, `${s.id} ${v[0]}`); if (v[8]) assert.ok(v[8] > v[7], `${s.id} ${v[0]}`); }
    assert.equal(new Set(s.v.map(v => v[0] + (v[7] ?? 0))).size, s.v.length, `${s.id}: نسخة مكررة`);
  }
  for (const a of albums) { assert.ok(A.has(a.a) && a.l.length, a.id); for (const [s, v] of a.l) assert.ok(S.get(s)?.v.some(x => x[0] === v), `${a.id}: ${s}`); }
  for (const c of concerts) { assert.ok(A.has(c.a) && (c.l.length || c.full.length), c.id); let id = '', t = -1; for (const [s, name, v, from] of c.l) { assert.ok(name && (!s || S.has(s)), `${c.id}: ${s}`); if (v === id) assert.ok(from > t, `${c.id}: ترتيب الدقائق`); id = v; t = from; } }
  for (const m of mixes) for (const s of m.l) assert.ok(S.has(s), `${m.id}: ${s}`);
});
