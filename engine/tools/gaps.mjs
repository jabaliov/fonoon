// صفحة الناقص: كل مسلسل ناقصه حلقات، ورقم كل حلقة رابط يبحث عنها في يوتيوب
import { esc } from './pages.mjs';
import { count, SCRIPT, STYLE } from './channels.mjs';
const upTo = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
/** totals: عدد حلقات الجزء إذا عرفناه، وإلا نحسب لين آخر رقم عندنا. from: أول جزء نحسب منه. parts: رقم الحلقة فيه واحد مهما كان الجزء. skip: ترقيمه من القناة وما ينبحث به */
export function gapsOf(shows, { totals = {}, from = {}, parts = [], skip = [] } = {}) {
  const out = [];
  for (const s of shows) {
    if (skip.includes(s.id)) continue;
    const by = new Map(); for (const e of s.episodes) if (e.s > 0 && e.s < 900) { const k = parts.includes(s.id) ? 1 : e.s; by.set(k, (by.get(k) ?? new Set()).add(e.n)); }
    if (!by.size) continue;
    const last = Math.max(...by.keys()), seasons = []; let prev = 0, have = 0;
    for (const n of upTo(from[s.id] ?? 1, last)) {
      const g = by.get(n); if (!g) { seasons.push({ s: n, whole: true, miss: [] }); prev = 0; continue; }
      const lo = Math.min(...g), hi = Math.max(...g), start = prev && g.size > 1 && lo === prev + 1 ? lo : 1, miss = upTo(start, Math.max(hi, totals[s.id]?.[n] ?? 0)).filter(x => !g.has(x)); // جزء يكمل ترقيم اللي قبله
      prev = hi; have += g.size; if (miss.length) seasons.push({ s: n, miss });
    }
    if (seasons.length) out.push({ show: s, have, many: last > 1, seasons, eps: seasons.reduce((a, x) => a + x.miss.length, 0), whole: seasons.filter(x => x.whole).length });
  }
  return out.sort((a, b) => a.whole - b.whole || a.eps - b.eps || (b.show.pop ?? 0) - (a.show.pop ?? 0));
}
const word = t => t.trim().replace(/[%&+#"<>]/g, encodeURIComponent).replace(/\s+/g, '+');
export const searchUrl = (name, s, n) => `https://www.youtube.com/results?search_query=${word(['مسلسل', name, s && `الجزء ${s}`, n && `الحلقة ${n}`].filter(Boolean).join(' '))}`;
const CSS = `<style>.nums{display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin:0 0 20px;padding:0}.nums a{display:grid;place-items:center;min-width:48px;min-height:48px;padding:0 12px;border:2px solid var(--e);border-radius:8px;text-decoration:none;font-variant-numeric:tabular-nums}.nums a:hover,.nums a:focus-visible{border-color:var(--b)}.nums a:visited{color:var(--m);border-style:dashed}.chs h2{font-size:1.15rem;margin:0 0 10px}</style>`;
export function gapsBody(list, T, paint, partName) {
  const eps = n => count(n, 'حلقة واحدة', 'حلقتان', 'حلقات', 'حلقة'), whole = n => count(n, 'جزء كامل', 'جزءان كاملان', 'أجزاء كاملة', 'جزءًا كاملًا'), lack = r => [r.eps && eps(r.eps), r.whole && whole(r.whole)].filter(Boolean).join(' و'), sum = k => list.reduce((a, r) => a + r[k], 0);
  const go = (url, text) => `<li><a href="${esc(url)}" target="_blank" rel="noopener">${text}</a></li>`;
  return root => `${STYLE}${CSS}<main style="--m:${paint.mute};--e:${paint.edge};--d:${paint.deep};--b:${paint.brass}"><h1>الحلقات الناقصة</h1><p>${count(list.length, T.n1, T.n2, T.few, T.many)}، ناقصها ${eps(sum('eps'))} و${whole(sum('whole'))}. افتح المسلسل واضغط رقم الحلقة، ونبحث لك عنها في يوتيوب.</p><p class="m">الرقم اللي ضغطته قبل يصير إطاره متقطع. لقيت الحلقة؟ <a href="${root}send/">ارسل رابطها</a> ونضيفها.</p>
<div class="find"><label>ابحث <input id="q" type="search" placeholder="اسم المسلسل" autocomplete="off"></label><label>الترتيب <select id="by"><option value="n">الأقرب يكتمل</option><option value="p">الأشهر</option><option value="e">الأكثر نقصًا</option></select></label></div>
<div class="chs" id="chs">${list.map((r, i) => `<details data-n="${-i}" data-p="${r.show.pop ?? 0}" data-e="${r.eps}"><summary><b>${esc(r.show.ar)}</b><span>ناقص ${lack(r)}</span><span>عندنا ${eps(r.have)}</span></summary><div class="in">${r.seasons.map(x => `${r.many ? `<h2>${partName(x.s)}</h2>` : ''}<ul class="nums">${x.whole ? go(searchUrl(r.show.ar, x.s), `ابحث عن ${partName(x.s)} كامل`) : x.miss.map(n => go(searchUrl(r.show.ar, r.many && x.s, n), n)).join('')}</ul>`).join('')}<p><a href="${root}show/${r.show.id}/">صفحة المسلسل</a></p></div></details>`).join('')}</div><p id="none" role="status" hidden>ما فيه مسلسل ناقص بهذا الاسم.</p></main>${SCRIPT}`;
}
