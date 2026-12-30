import test from 'node:test'; import assert from 'node:assert/strict'; import { gapsOf, searchUrl } from '../engine/tools/gaps.mjs';
const show = (id, ...l) => ({ id, ar: id, episodes: l.map(([s, n]) => ({ s, n })) }), brief = l => l.map(r => [r.show.id, r.seasons.map(x => x.whole ? `${x.s} كامل` : `${x.s}: ${x.miss}`)]);
test('الناقص: الفراغات لين آخر رقم، أو لين العدد المعروف', () => {
  assert.deepEqual(brief(gapsOf([show('أ', [1, 1], [1, 4]), show('ب', [1, 1], [1, 2]), show('ج', [1, 1], [1, 2])], { totals: { ج: { 1: 3 } } })), [['ج', ['1: 3']], ['أ', ['1: 2,3']]]);
});
test('الناقص: الجزء اللي ما عندنا منه شي، والجزء اللي يكمل ترقيم اللي قبله', () => {
  assert.deepEqual(brief(gapsOf([show('أ', [2, 1]), show('ب', [1, 1], [1, 2], [2, 3], [2, 5])])), [['ب', ['2: 4']], ['أ', ['1 كامل']]]);
  assert.deepEqual(gapsOf([show('أ', [2, 1])], { from: { أ: 2 } }), []);
});
test('الناقص: الحلقات المتفرقة والملخصات ما لها ناقص، والحلقة المقسمة حلقة واحدة', () => {
  assert.deepEqual(gapsOf([show('أ', [900, 5]), show('ب', [0, 3]), show('د', [1, 1], [1, 9])], { skip: ['د'] }), []);
  assert.deepEqual(brief(gapsOf([show('ج', [1, 1], [2, 1], [2, 3])], { parts: ['ج'] })), [['ج', ['1: 2']]]);
});
test('الناقص: رابط البحث فيه الاسم والجزء والحلقة', () => {
  assert.equal(decodeURI(new URL(searchUrl('طاش ما طاش', 15, 2)).href), 'https://www.youtube.com/results?search_query=مسلسل+طاش+ما+طاش+الجزء+15+الحلقة+2');
  assert.equal(new URL(searchUrl('أ & ب', 0, 1)).searchParams.get('search_query'), 'مسلسل أ & ب الحلقة 1');
});
import { gapOf } from '../engine/tools/gaps.mjs'; import { lostAfter, spans, state } from '../engine/src/gap.ts';
const say = (g, last = 9, many = false) => { const t = state(g, last, many, s => `الجزء ${s}`, n => `${n} حلقات`); return [t.kind, t.head, t.say]; };
test('الحالة: ما نقول كامل إلا إذا عرفنا آخر حلقة', () => {
  const s = show('أ', [1, 1], [1, 2], [1, 3]);
  assert.deepEqual(gapOf(s, {}), {}); assert.equal(say(gapOf(s, {}), 3)[1], 'بدون نقص لين الحلقة 3');
  assert.deepEqual(gapOf(s, { ends: { أ: { 1: 3 } } }), { ok: 1 }); assert.equal(say({ ok: 1 })[1], 'المسلسل كامل');
  assert.deepEqual(gapOf(s, { ends: { أ: { 1: 2 } } }), {}); // زادت حلقة بعد اللي حسبناها الأخيرة
  assert.deepEqual(gapOf(s, { ends: { أ: { 1: 5 } } }), { m: [[1, [4, 5]]], ok: 1 });
  assert.deepEqual(gapOf(s, { ends: { أ: { 1: 3 } }, later: { أ: 3 } }), { w: [2, 3], ok: 1 }); assert.deepEqual(gapOf(s, { ends: { أ: { 1: 3 } }, unsure: ['أ'] }), {}); // جزء انعرض وما عندنا منه شي
  assert.equal(gapOf(s, { skip: ['أ'] }), undefined); assert.equal(gapOf(show('ب', [900, 2]), {}), undefined);
});
test('الحالة: كم الناقص ووينه', () => {
  assert.deepEqual(say({ m: [[1, [5, 7, 8, 9]]], ok: 1 }), ['lost', 'ناقص 4 حلقات', 'الحلقات 5 و7 إلى 9']);
  assert.deepEqual(say({ m: [[2, [4]], [3, [1]]], w: [1] }, 9, true), ['lost', 'ناقص 2 حلقات على الأقل وكل الجزء 1', 'أولها الجزء 2، الحلقة 4']);
  assert.deepEqual(spans([1, 2, 4]), ['1', '2', '4']);
});
test('الناقص بعد الحلقة: بينها وبين اللي بعدها، أو آخر الجزء', () => {
  const g = { m: [[1, [3, 7, 8]]] };
  assert.deepEqual(lostAfter(g, { s: 1, n: 2 }, { s: 1, n: 4 }), [3]); assert.deepEqual(lostAfter(g, { s: 1, n: 4 }, { s: 1, n: 5 }), []);
  assert.deepEqual(lostAfter(g, { s: 1, n: 6 }, { s: 2, n: 1 }), [7, 8]); assert.deepEqual(lostAfter(undefined, { s: 1, n: 1 }), []);
});
test('الناقص في مسلسل ترقيمه واحد ينحط في الجزء اللي قبله', () => assert.deepEqual(gapOf(show('ج', [1, 1], [2, 2], [2, 4]), { parts: ['ج'] }), { m: [[2, [3]]] }));
test('حلقة من داخل فيديو أطول: بدايتها ونهايتها توصل للمشغّل', async () => {
  const { unpack } = await import('../engine/src/rows.ts'); const [e, f] = unpack([[1, 13, 0, [['a', 'ق', 1975, 0, 0, 1975]]], [1, 14, 0, [['b', 'ق', 90, 1]]]]);
  assert.deepEqual(e.v[0], { id: 'a', by: 'ق', d: 1975, l: 'ar', from: 0, to: 1975 }); assert.deepEqual(f.v[0], { id: 'b', by: 'ق', d: 90, l: 'ar', x: 1 });
});
