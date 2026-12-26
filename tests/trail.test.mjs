import test from 'node:test'; import assert from 'node:assert/strict'; import { Trail } from '../engine/src/trail.ts';
const walk = (...pages) => { const t = new Trail(); pages.forEach(p => t.visit(p)); let h = pages[pages.length - 1]; const out = []; for (let i = 0; i < 10; i++) { const b = t.back(h); if (b === null) return out; out.push(b); t.visit(b); h = b; } return 'loop'; };
test('الرجوع من المشغّل يوصل للرئيسية بدون دوران', () => {
  assert.deepEqual(walk('#/', '#/watch/a/1/1'), ['#/show/a', '#/']);
  assert.deepEqual(walk('#/', '#/explore?genre=x', '#/show/a', '#/watch/a/1/1', '#/watch/a/1/2'), ['#/show/a', '#/explore?genre=x', '#/']);
  assert.deepEqual(walk('#/', '#/add', '#/show/my-1'), ['#/']);
  assert.deepEqual(walk('#/watch/a/1/1'), ['#/show/a', '#/']);
});
