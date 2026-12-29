// صفحة القنوات: كل قناة يوتيوب، وكم مسلسل وكم حلقة أخذنا منها
import { esc } from './pages.mjs';
/** links: اسم القناة ← رابطها. الأسماء اللي لها نفس الرابط قناة واحدة. verified: روابط القنوات اللي عليها علامة صح في يوتيوب.
    eps: الحلقات، sums: الملخصات، first: اللي تشتغل من هذي القناة أولًا */
export function channelsOf(shows, links = {}, verified = []) {
  const all = new Map(), ok = new Set(verified);
  for (const s of shows) for (const e of [...s.episodes, ...(s.full ?? [])]) {
    const here = new Set();
    e.v.forEach((v, i) => {
      const url = links[v.by], key = url ?? v.by, c = all.get(key) ?? { name: v.by, url, ok: ok.has(url), shows: new Map(), eps: 0, sums: 0, first: 0 }; all.set(key, c);
      const sum = e.s === 0; if (!i && !sum) c.first++; if (here.has(key)) return; here.add(key); c[sum ? 'sums' : 'eps']++;
      const n = c.shows.get(s) ?? [0, 0]; n[+sum]++; c.shows.set(s, n);
    });
  }
  return [...all.values()].map(c => ({ ...c, shows: [...c.shows].sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]) })).sort((a, b) => b.eps - a.eps || b.shows.length - a.shows.length || a.name.localeCompare(b.name, 'ar'));
}
export const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`;
export const STYLE = `<style>.find{display:flex;flex-wrap:wrap;gap:12px 28px;align-items:end;margin:28px 0 20px}.find label{display:grid;gap:6px;color:var(--m)}.find label:first-child{flex:1 1 260px;max-width:480px}.find input,.find select{font:inherit;color:inherit;background:var(--d);border:2px solid var(--e);border-radius:8px;padding:10px 14px;width:100%;min-height:48px}
.chs{max-width:960px}.chs details{border-top:1px solid var(--e)}.chs summary{display:grid;grid-template-columns:1.2em minmax(0,1fr) 8.5em 8.5em;gap:12px;padding:12px 0;cursor:pointer;list-style:none}.chs summary::-webkit-details-marker{display:none}.chs summary:before{content:'+';color:var(--m)}.chs [open]>summary:before{content:'−'}.chs summary b{overflow-wrap:anywhere}.ok{width:1em;height:1em;vertical-align:-.12em;margin-inline-start:.4em;fill:var(--b)}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.chs summary span{font-variant-numeric:tabular-nums}.chs .in{padding:0 calc(1.2em + 12px) 24px 0}.chs .in p{margin-bottom:10px}
@media(max-width:640px){.chs summary{grid-template-columns:1.2em auto 1fr;gap:0 12px}.chs summary b{grid-column:2/-1}.chs summary span{color:var(--m)}.chs summary span:first-of-type{grid-column:2}}</style>`;
export const SCRIPT = `<script>(function(){var q=document.getElementById('q'),o=document.getElementById('by'),k=document.getElementById('ok'),l=document.getElementById('chs'),n=document.getElementById('none'),a=[].slice.call(l.children),f=function(t){return t.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f\\u064b-\\u065f\\u0640]/g,'').replace(/ة/g,'ه').replace(/ى/g,'ي')};
a.forEach(function(d){d.t=f(d.textContent)});q.oninput=function(){var w=f(q.value).split(/\\s+/).filter(Boolean),c=0;a.forEach(function(d){d.hidden=k&&k.value&&d.dataset.ok!==k.value||!w.every(function(x){return d.t.indexOf(x)>=0});c+=!d.hidden});n.hidden=c>0};if(k)k.onchange=q.oninput;
o.onchange=function(){a.slice().sort(function(x,y){return y.dataset[o.value]-x.dataset[o.value]||y.dataset.e-x.dataset.e}).forEach(function(d){l.appendChild(d)})}})()</script>`;
const OK = '<svg class="ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.6 14.4-4-4 1.5-1.5 2.5 2.5 5.7-5.7 1.5 1.5z"/></svg>';
export function channelsBody(list, shows, T, paint) {
  const works = n => count(n, T.n1, T.n2, T.few, T.many), eps = n => count(n, 'حلقة واحدة', 'حلقتان', 'حلقات', 'حلقة'), sums = n => count(n, 'ملخص واحد', 'ملخصان', 'ملخصات', 'ملخصًا'), both = (n, m) => [n && eps(n), m && sums(m)].filter(Boolean).join(' و'), all = shows.flatMap(s => [...s.episodes, ...(s.full ?? [])]), total = all.filter(e => e.s > 0).length, chans = n => count(n, 'قناة واحدة', 'قناتين', 'قنوات', 'قناة'), good = list.filter(c => c.ok).length;
  return root => `${STYLE}<main style="--m:${paint.mute};--e:${paint.edge};--d:${paint.deep};--b:${paint.brass}"><h1>قنوات اليوتيوب</h1><p>${works(shows.length)} و${both(total, all.length - total)}، من ${chans(list.length)}. اضغط القناة وتشوف وش أخذنا منها.</p><p>${OK.replace('margin','')} هذي العلامة يعني القناة موثقة في يوتيوب. عندنا منها ${chans(good)}.</p><p class="m">الحلقة الموجودة في أكثر من قناة محسوبة لكل قناة، فمجموع القنوات أكبر من عدد الحلقات.</p>
<div class="find"><label>ابحث <input id="q" type="search" placeholder="اسم قناة أو مسلسل" autocomplete="off"></label><label>الترتيب <select id="by"><option value="e">الأكثر حلقات</option><option value="s">الأكثر ${T.few}</option></select></label><label>التوثيق <select id="ok"><option value="">كل القنوات</option><option value="1">الموثقة فقط</option><option value="0">غير الموثقة</option></select></label></div>
<div class="chs" id="chs">${list.map(c => `<details data-ok="${+c.ok}" data-e="${c.eps}" data-s="${c.shows.length}"><summary><b><bdi>${esc(c.name)}</bdi>${c.ok ? `${OK}<span class="sr">موثقة</span>` : ''}</b><span>${works(c.shows.length)}</span><span>${both(c.eps, c.sums)}</span></summary><div class="in">${c.first < c.eps ? `<p class="m">${c.first ? `${eps(c.first)} تشتغل من هذي القناة أولًا، والباقي نسخ احتياطية.` : 'كلها نسخ احتياطية، تشتغل إذا تعطلت النسخة الأولى.'}</p>` : ''}${c.url ? `<p><a href="${esc(encodeURI(c.url))}" target="_blank" rel="noopener">افتح القناة في يوتيوب</a></p>` : ''}<ul class="eps">${c.shows.map(([s, n]) => `<li><a href="${root}show/${s.id}/">${esc(s.ar)} <small>${both(...n)}</small></a></li>`).join('')}</ul></div></details>`).join('')}</div><p id="none" role="status" hidden>ما فيه قناة أو مسلسل بهذا الاسم.</p></main>${SCRIPT}`;
}
