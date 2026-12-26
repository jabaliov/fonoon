// يبني فهرس تطبيق: node engine/tools/harvest.mjs cartoon
import fs from 'node:fs';
import { playlist, pool } from './youtube.mjs';
import { merge } from './merge.mjs';
import { episodeNumber, episodeTitle, seasonNumber } from './episode.mjs';

const app = process.argv[2] ?? 'cartoon';
const dir = new URL(`../../apps/${app}/`, import.meta.url);
const read = f => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'));
const shows = read('shows.json');
const file = new URL('data/episodes.json', dir);
const old = fs.existsSync(file) ? read('data/episodes.json') : {};
const COMPILATION = /مجموعة|ساعة كاملة|حلقات مجمعة|أفضل|أكثر|أقوى|compilation|compilación|collection|marathon|сборник|recopila|coffret|\d+\s*(h|hours?|heures?)\b|promo|trailer|إعلان|برومو|المجموعة|الحلقات الكاملة|في البلدان/i;
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const jobs = shows.flatMap(show => show.sources.map(src => ({ show, src })));
const failed = [], skipped = [], conflicts = [];
// بعض القنوات الرسمية ما تسوي قوائم، فنحفظ حلقاتها في data/lists.json
const saved = fs.existsSync(new URL('data/lists.json', dir)) ? read('data/lists.json') : {};
const cache = new Map(), once = src => src.saved ? saved[src.saved] : cache.get(src.list) ?? cache.set(src.list, playlist(src.list, src.lang)).get(src.list);
const lists = await pool(jobs, 6, async ({ src }) => { try { return await once(src); } catch (e) { failed.push(`${src.list}: ${e.message}`); return null; } });

const out = {};
for (const show of shows) {
  const mine = jobs.map((j, i) => ({ ...j, items: lists[i] })).filter(j => j.show === show);
  // القوائم المحفوظة مطابقة يدويًا، فما نقارن مدتها
  // إذا فشل مصدر، نبقي اللي عندنا بدل ما نحذف حلقات بالغلط
  if (mine.some(j => !j.items) && old[show.id]) { out[show.id] = old[show.id]; continue; }
  const eps = new Map(), names = [show.ar, show.en, ...(show.aka ?? [])];
  for (const { src, items } of mine) {
    const ok = (items ?? []).filter(x => x.sec >= (show.min ?? 600) && x.sec <= (show.max ?? 3000) && !COMPILATION.test(x.title) && (!src.only || x.title.includes(src.only)));
    // بعض القنوات تكتب اسم الحلقة بدون رقم، فنطابقه مع قائمة أسماء معروفة
    const byName = t => { const p = plain(t); const i = (show.names?.[src.lang] ?? []).findIndex(n => p.includes(plain(n))); return i < 0 ? null : i + 1; };
    ok.forEach(x => {
      let n = x.n ?? (show.names?.[src.lang] ? byName(x.title) : episodeNumber(x.title));
      if (n === null) return void skipped.push(x.title);
      if (src.offset && n > src.offset) n -= src.offset;
      const s = x.s ?? seasonNumber(x.title) ?? src.season ?? 1;
      const ep = eps.get(`${s}:${n}`) ?? { s, n, t: {}, v: [] };
      if (ep.v.some(v => v.id === x.id)) return;
      // نفس الرقم من نفس القناة بمدة مختلفة = غالبًا حلقة ثانية، فما ندمجها
      if (!src.saved && ep.v.some(v => v.l === src.lang && Math.abs(v.d - x.sec) > 150)) return void conflicts.push(`${show.id} ${s}:${n} ${x.title}`);
      const title = src.saved ? x.t ?? '' : episodeTitle(x.title, names);
      if (title && !ep.t[src.lang]) ep.t[src.lang] = title;
      ep.v.push({ id: x.id, l: src.lang, by: x.by ?? src.by, d: x.sec, ...(x.x && { x: 1 }) });
      eps.set(`${s}:${n}`, ep);
    });
  }
  out[show.id] = [...eps.values()].sort((a, b) => a.s - b.s || a.n - b.n);
  const e = out[show.id], langs = {};
  for (const x of e) for (const l of new Set(x.v.map(v => v.l))) langs[l] = (langs[l] ?? 0) + 1;
  console.log(show.id.padEnd(16), String(e.length).padStart(4), JSON.stringify(langs), 'backups', e.filter(x => x.v.length > new Set(x.v.map(v => v.l)).size).length, '|', Object.values(e[0]?.t ?? {})[0] ?? '');
}
// بدون مفتاح رسمي على GitHub نضيف فقط وما نحذف
if (process.argv.includes('--add-only')) Object.assign(out, merge(old, out, new Set(Object.values(saved).flat().map(x => x.id))));
const total = o => Object.values(o).reduce((a, b) => a + b.length, 0);
if (total(out) < total(old) * 0.85) throw new Error(`عدد الحلقات نزل من ${total(old)} إلى ${total(out)}. ما حفظت شيئًا.`);
fs.mkdirSync(new URL('data/', dir), { recursive: true });
fs.writeFileSync(file, '{\n' + Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}:[\n${v.map(e => JSON.stringify(e)).join(',\n')}\n]`).join(',\n') + '\n}\n');
console.log('total', total(out), 'failed', failed, '\nskipped', skipped.length, '\nconflicts', conflicts);
