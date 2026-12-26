import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.__APP__ = { slug: 'x' }; const mem = {}; globalThis.localStorage ??= { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const { adopt, addProfile, update, me, toggleFav, readPack, makePack, addPack, ownShow, get } = await import('../engine/src/store.ts');
const raw = x => Buffer.from(JSON.stringify(x)).toString('base64url');
test('رابط النقل يحفظ أرقام الحلقات ويرفض التالف', () => {
  const own = { id: 'my-1', name: 'كرتون', small: false, videos: ['aaaaaaaaaaa', 'bbbbbbbbbbb'], nums: [1, 5], theme: 'ccccccccccc' };
  const [p] = readPack(makePack([own])); assert.equal(p.name, 'كرتون'); assert.deepEqual(ownShow({ ...p, id: 'my-1' }).episodes.map(e => e.n), [1, 5]);
  assert.deepEqual(readPack('zzz'), []); assert.deepEqual(readPack(raw({ a: 1 })), []); assert.deepEqual(readPack(raw([null, 3])), []);
  const [q] = readPack(raw([{ name: 'x', videos: ['<script>', 'aaaaaaaaaaa'], nums: [1, 2], theme: 'javascript:' }])); assert.deepEqual([q.videos, q.nums, q.theme], [['aaaaaaaaaaa'], undefined, undefined]);
  addPack([p]); addPack([p]); assert.equal(get().own.length, 1);
});
test('الكرتون اللي وصل للفهرس العام ما يتكرر وما يضيع مكانك فيه', () => {
  const own = get().own[0], cat = ns => [{ id: 'pub', ar: 'كرتون', episodes: ns.map(n => ({ s: 1, n, t: {}, v: [] })) }]; addProfile('أ', 0, false); toggleFav(own.id);
  update(() => ({ seen: { [`${own.id}/1/5`]: { show: own.id, s: 1, n: 5, at: 9, dur: 90, lang: 'own', when: 1 } } }));
  adopt(cat([1])); assert.equal(get().own.length, 1);
  adopt(cat([1, 5, 6])); assert.equal(get().own.length, 0); assert.deepEqual(me().favs, ['pub']); assert.equal(me().seen['pub/1/5'].show, 'pub');
});
