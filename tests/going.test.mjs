import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.__APP__ = { slug: 'y' }; const mem = {}; globalThis.localStorage ??= { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const { addProfile, hide, me, recent, save, unhide } = await import('../engine/src/store.ts');
test('الحذف من كمّل المشاهدة ما يضيع المكان، والمشاهدة ترجّعه', () => {
  addProfile('ب', 0, false); const at = (show, n, when) => save({ show, s: 1, n, at: 9, dur: 90, lang: 'ar', when }), ids = () => recent(me()).map(x => `${x.show}/${x.n}`);
  at('a', 1, 1); at('a', 2, 3); at('b', 5, 2); assert.deepEqual(ids(), ['a/2', 'b/5']);
  hide('a'); assert.deepEqual(ids(), ['b/5']); assert.equal(me().seen['a/1/2'].at, 9);
  unhide('a'); assert.deepEqual(ids(), ['a/2', 'b/5']);
  hide('a'); at('a', 3, Date.now() + 5); assert.deepEqual(ids(), ['a/3', 'b/5']);
});
