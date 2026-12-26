import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.__APP__ = { slug: 'x' }; const mem = {}; globalThis.localStorage ??= { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const { readPack, makePack, addPack, ownShow, get } = await import('../engine/src/store.ts');
const raw = x => Buffer.from(JSON.stringify(x)).toString('base64url');
test('رابط النقل يحفظ أرقام الحلقات ويرفض التالف', () => {
  const own = { id: 'my-1', name: 'كرتون', small: false, videos: ['aaaaaaaaaaa', 'bbbbbbbbbbb'], nums: [1, 5], theme: 'ccccccccccc' };
  const [p] = readPack(makePack([own])); assert.equal(p.name, 'كرتون'); assert.deepEqual(ownShow({ ...p, id: 'my-1' }).episodes.map(e => e.n), [1, 5]);
  assert.deepEqual(readPack('zzz'), []); assert.deepEqual(readPack(raw({ a: 1 })), []); assert.deepEqual(readPack(raw([null, 3])), []);
  const [q] = readPack(raw([{ name: 'x', videos: ['<script>', 'aaaaaaaaaaa'], nums: [1, 2], theme: 'javascript:' }])); assert.deepEqual([q.videos, q.nums, q.theme], [['aaaaaaaaaaa'], undefined, undefined]);
  addPack([p]); addPack([p]); assert.equal(get().own.length, 1);
});
