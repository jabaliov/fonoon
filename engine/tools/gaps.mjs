// صفحة الناقص: كل مسلسل ناقصه حلقات، ورقم كل حلقة رابط يبحث عنها في يوتيوب
import { esc } from './pages.mjs';
import { count, SCRIPT, STYLE } from './channels.mjs';
import { searchUrl } from '../src/gap.ts';
export { searchUrl };
const upTo = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
/** totals: عدد حلقات الجزء إذا عرفناه، وإلا نحسب لين آخر رقم عندنا. ends: آخر حلقة من عنوانها أو من ويكيبيديا. later: آخر جزء انعرض وهو بعد اللي عندنا. unsure: ما تأكدنا من نهايته. from: أول جزء نحسب منه. parts: رقم الحلقة فيه واحد مهما كان الجزء. skip: ترقيمه من القناة وما ينبحث به */
function look(s, { totals = {}, ends = {}, from = {}, parts = [], skip = [], later = {}, unsure = [] } = {}) {
  if (skip.includes(s.id)) return null;
  const by = new Map(); for (const e of s.episodes) if (e.s > 0 && e.s < 900) { const k = parts.includes(s.id) ? 1 : e.s; by.set(k, (by.get(k) ?? new Set()).add(e.n)); }
  if (!by.size) return null;
  const last = Math.max(...by.keys(), later[s.id] ?? 0), seasons = []; let prev = 0, have = 0, sure = !unsure.includes(s.id);
  for (const n of upTo(from[s.id] ?? 1, last)) {
    const g = by.get(n); if (!g) { seasons.push({ s: n, whole: true, miss: [] }); prev = 0; continue; }
    const lo = Math.min(...g), hi = Math.max(...g), known = Math.max(totals[s.id]?.[n] ?? 0, ends[s.id]?.[n] ?? 0), start = prev && g.size > 1 && lo === prev + 1 ? lo : 1, miss = upTo(start, Math.max(hi, known)).filter(x => !g.has(x)); // جزء يكمل ترقيم اللي قبله
    if (known < hi && hi !== 30) sure = false; // ثلاثين هي طول الموسم المعتاد
    prev = hi; have += g.size; if (miss.length) seasons.push({ s: n, miss });
  }
  return { show: s, have, many: last > 1, sure, seasons, eps: seasons.reduce((a, x) => a + x.miss.length, 0), whole: seasons.filter(x => x.whole).length };
}
export const gapsOf = (shows, cfg) => shows.map(s => look(s, cfg)).filter(r => r?.seasons.length).sort((a, b) => a.whole - b.whole || a.eps - b.eps || (b.show.pop ?? 0) - (a.show.pop ?? 0));
/** حالة العمل كما تقرأها الواجهة، والحلقة الناقصة في الجزء اللي قبلها منه */
export function gapOf(s, cfg) {
  const r = look(s, cfg); if (!r) return undefined;
  const m = new Map(), w = r.seasons.filter(x => x.whole).map(x => x.s), one = cfg?.parts?.includes(s.id), line = one && s.episodes.filter(e => e.s > 0 && e.s < 900).sort((a, b) => a.n - b.n);
  for (const x of r.seasons) for (const n of x.miss) { const k = one ? (line.findLast(e => e.n < n) ?? line[0]).s : x.s; m.set(k, [...(m.get(k) ?? []), n]); }
  return { ...(m.size && { m: [...m] }), ...(w.length && { w }), ...(r.sure && { ok: 1 }) };
}
const CSS = `<style>.nums{display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin:0 0 20px;padding:0}.nums a{display:grid;place-items:center;min-width:48px;min-height:48px;padding:0 12px;border:2px solid var(--e);border-radius:8px;text-decoration:none;font-variant-numeric:tabular-nums}.nums a:hover,.nums a:focus-visible{border-color:var(--b)}.nums a:visited{color:var(--m);border-style:dashed}.chs h2{font-size:1.15rem;margin:0 0 10px}</style>`;
export function gapsBody(list, T, paint, partName) {
  const eps = n => count(n, 'حلقة واحدة', 'حلقتان', 'حلقات', 'حلقة'), whole = n => count(n, 'جزء كامل', 'جزءان كاملان', 'أجزاء كاملة', 'جزءًا كاملًا'), lack = r => [r.eps && eps(r.eps), r.whole && whole(r.whole)].filter(Boolean).join(' و'), sum = k => list.reduce((a, r) => a + r[k], 0);
  const go = (url, text) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${text}</a></li>`;
  return root => `${STYLE}${CSS}<main style="--m:${paint.mute};--e:${paint.edge};--d:${paint.deep};--b:${paint.brass}"><h1>الحلقات الناقصة</h1><p>${count(list.length, T.n1, T.n2, T.few, T.many)}، ناقصها ${eps(sum('eps'))} و${whole(sum('whole'))}. افتح المسلسل واضغط رقم الحلقة، ونبحث لك عنها في يوتيوب.</p><p class="m">الرقم اللي ضغطته قبل يصير إطاره متقطع. لقيت الحلقة؟ <a href="${root}send/">ارسل رابطها</a> ونضيفها.</p>
<div class="find"><label>ابحث <input id="q" type="search" placeholder="اسم المسلسل" autocomplete="off"></label><label>الترتيب <select id="by"><option value="n">الأقرب يكتمل</option><option value="p">الأشهر</option><option value="e">الأكثر نقصًا</option></select></label></div>
<div class="chs" id="chs">${list.map((r, i) => `<details data-n="${-i}" data-p="${r.show.pop ?? 0}" data-e="${r.eps}"><summary><b>${esc(r.show.ar)}</b><span>ناقص ${lack(r)}</span><span>عندنا ${eps(r.have)}</span></summary><div class="in">${r.seasons.map(x => `${r.many ? `<h2>${partName(x.s)}</h2>` : ''}<ul class="nums">${x.whole ? go(searchUrl(r.show.ar, x.s), `ابحث عن ${partName(x.s)} كامل`) : x.miss.map(n => go(searchUrl(r.show.ar, r.many && x.s, n), n)).join('')}</ul>`).join('')}<p><a href="${root}show/${r.show.id}/">صفحة المسلسل</a></p></div></details>`).join('')}</div><p id="none" role="status" hidden>ما فيه مسلسل ناقص بهذا الاسم.</p></main>${SCRIPT}`;
}
