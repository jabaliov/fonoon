import test from 'node:test'; import assert from 'node:assert/strict'; import { channelsOf } from '../engine/tools/channels.mjs';
const e = (n, ...by) => ({ s: 1, n, t: {}, v: by.map(by => ({ id: 'x', by })) });
test('القنوات: الحلقة تنحسب مرة لكل قناة، والاسمان لنفس الرابط قناة واحدة', () => {
  const l = channelsOf([{ id: 'a', episodes: [e(1, 'أ', 'أ', 'ب'), e(2, 'ب')] }, { id: 'b', episodes: [e(1, 'أ٢')] }], { أ: 'u', أ٢: 'u' });
  assert.deepEqual(l.map(c => [c.name, c.shows.length, c.eps, c.first]), [['أ', 2, 2, 2], ['ب', 1, 2, 1]]);
});
test('القنوات: الملخص ينحسب لحاله مو مع الحلقات، والموثقة من قائمتها', () => {
  const l = channelsOf([{ id: 'a', episodes: [e(1, 'أ')], full: [{ ...e(1, 'أ'), s: 0 }] }, { id: 'b', episodes: [e(1, 'ب')] }], { أ: 'u', ب: 'w' }, ['u']);
  assert.deepEqual(l.map(c => [c.name, c.eps, c.sums, c.first, c.ok, c.shows[0][1]]), [['أ', 1, 1, 1, true, [1, 1]], ['ب', 1, 0, 1, false, [1, 0]]]);
});
