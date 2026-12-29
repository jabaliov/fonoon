import test from 'node:test'; import assert from 'node:assert/strict'; import { channelsOf } from '../engine/tools/channels.mjs';
const e = (n, ...by) => ({ s: 1, n, t: {}, v: by.map(by => ({ id: 'x', by })) });
test('القنوات: الحلقة تنحسب مرة لكل قناة، والاسمان لنفس الرابط قناة واحدة', () => {
  const l = channelsOf([{ id: 'a', episodes: [e(1, 'أ', 'أ', 'ب'), e(2, 'ب')] }, { id: 'b', episodes: [e(1, 'أ٢')] }], { أ: 'u', أ٢: 'u' });
  assert.deepEqual(l.map(c => [c.name, c.shows.length, c.eps, c.first]), [['أ', 2, 2, 2], ['ب', 1, 2, 1]]);
});
