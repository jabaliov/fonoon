import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process';
test('المحرك يبني تطبيقًا ثانيًا من الإعدادات فقط', () => {
  const dir = 'apps/zz-probe';
  try {
    fs.mkdirSync(`${dir}/data`, { recursive: true }); fs.mkdirSync(`${dir}/public`);
    const w = (f, x) => fs.writeFileSync(`${dir}/${f}`, JSON.stringify(x));
    w('app.json', { name: 'فنون مسرح', tagline: 'تجربة', developer: 'محمد جبلي', github: '#', repo: '#', people: 'الممثلون', features: {} });
    w('shows.json', [{ id: 'one', ar: 'مسرحية', en: 'Play', sources: [] }]); w('moments.json', []);
    w('facts.json', { one: { genres: ['كوميدي'], age: 'للجميع', colors: ['#111111', '#222222', '#333333'] } });
    w('data/episodes.json', { one: [{ s: 1, n: 1, t: {}, v: [{ id: 'aaaaaaaaaaa', l: 'ar', by: 'x', d: 900 }] }] });
    execFileSync(process.execPath, ['engine/tools/build.mjs', 'zz-probe']);
    assert.match(fs.readFileSync('dist/zz-probe/index.html', 'utf8'), /فنون مسرح/);
    assert.equal(JSON.parse(fs.readFileSync('dist/zz-probe/catalog.json', 'utf8')).shows[0].ar, 'مسرحية');
    const js = fs.readdirSync('dist/zz-probe/assets').filter(f => f.endsWith('.js')).map(f => fs.readFileSync(`dist/zz-probe/assets/${f}`, 'utf8')).join('');
    assert.match(js, /الممثلون/); assert.doesNotMatch(js, /فنون كرتون/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync('dist/zz-probe', { recursive: true, force: true }); }
});
