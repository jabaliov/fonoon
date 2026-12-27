import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.__APP__ = { slug: 'o' }; const mem = {}; globalThis.localStorage ??= { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
const { addProfile, done, get, landed, leaveTo, me, set, settle } = await import('../engine/src/store.ts');
const p = { show: 'a', s: 1, n: 3, at: 100, dur: 1400, lang: 'ar', when: 0 }, o = s => landed({ who: 'x', since: 0, p }, s * 1000);
test('مكانه في يوتيوب من الوقت اللي غابه', () => {
  assert.equal(o(5), null); assert.equal(o(610).at, 700); assert.equal(done(o(610)), false); assert.equal(o(3000).at, 1400); assert.equal(done(o(3000)), true); assert.equal(o(30000), null);
});
test('يحفظ لصاحبه حتى لو انقفل التطبيق وتغيّر الحساب', () => {
  addProfile('أ', 0, false); const who = get().current; leaveTo(p); set({ out: { ...get().out, since: Date.now() - 610e3 }, current: null });
  assert.equal(settle().at, 700); assert.equal(get().out, undefined); assert.equal(settle(), null); set({ current: who }); assert.equal(me().seen['a/1/3'].at, 700);
});
