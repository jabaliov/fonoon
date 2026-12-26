import test from 'node:test'; import assert from 'node:assert/strict'; import { merge } from '../engine/tools/merge.mjs';
const e = (n, ...v) => ({ s: 1, n, t: {}, v: v.map(([id, d]) => ({ id, l: 'ar', by: 'x', d })) });
test('التحديث الناقص يضيف ولا يحذف', () => {
  const old = { a: [e(1, ['a1', 1300]), e(2, ['a2', 1300])], b: [e(1, ['b1', 1300])] };
  const r = merge(old, { a: [e(2, ['a2', 1300], ['z2', 1310]), e(3, ['a3', 1300])], b: [] });
  assert.deepEqual(r.a.map(x => x.v.map(v => v.id)), [['a1'], ['a2', 'z2'], ['a3']]);
  assert.equal(r.b.length, 1);
  assert.equal(merge(old, { a: [e(1, ['other', 700])] }).a[0].v.length, 1);
  assert.equal(old.a[1].v.length, 1);
});
