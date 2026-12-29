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
