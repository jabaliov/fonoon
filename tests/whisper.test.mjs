import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { hear } from '../engine/src/whisper.ts';
// نشغّل حسبة صفحة الجوال نفسها، ونفتحها بكود الشاشة
for (const f of ['engine/tv/app/src/main/assets/phone.html']) {
  const s = readFileSync(f, 'utf8'), { sha, seal } = new Function(s.slice(s.indexOf('const K=[]'), s.indexOf('\n', s.indexOf('const seal='))) + ';return{sha,seal}')(), k = 'ab12'.repeat(8), K = Uint8Array.from(Buffer.from(k, 'hex'));
  test(`sha ${f}`, () => { for (const n of [0, 1, 55, 56, 63, 64, 65, 119, 120, 200]) { const b = Uint8Array.from({ length: n }, (_, i) => i * 7 & 255); assert.equal(Buffer.from(sha(b)).toString('hex'), createHash('sha256').update(b).digest('hex')); } });
  test(`الرقم يوصل مرة وحدة ${f}`, async () => { const seen = [], m = seal('4821', K); assert.ok(!JSON.stringify(m).includes('4821')); assert.equal(await hear(m, k, seen), '4821'); assert.equal(await hear(m, k, seen), ''); });
  test(`مفتاح ثاني أو رسالة معدلة ${f}`, async () => { const m = seal('48210000', K); assert.equal(await hear(m, 'cd34'.repeat(8), []), ''); assert.equal(await hear({ ...m, d: '00' + m.d.slice(2) }, k, []), ''); assert.equal(await hear({}, k, []), ''); assert.equal(await hear(m, k, []), '48210000'); });
}
