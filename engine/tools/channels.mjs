// صفحة القنوات: كل قناة يوتيوب، وكم مسلسل وكم حلقة أخذنا منها
import { esc } from './pages.mjs';
/** links: اسم القناة ← رابطها. الأسماء اللي لها نفس الرابط قناة واحدة */
export function channelsOf(shows, links = {}) {
  const all = new Map();
  for (const s of shows) for (const e of [...s.episodes, ...(s.full ?? [])]) {
    const here = new Set();
    e.v.forEach((v, i) => {
      const url = links[v.by], key = url ?? v.by, c = all.get(key) ?? { name: v.by, url, shows: new Map(), eps: 0, first: 0 }; all.set(key, c);
      if (!i) c.first++; if (here.has(key)) return; here.add(key); c.eps++; c.shows.set(s, (c.shows.get(s) ?? 0) + 1);
    });
  }
  return [...all.values()].map(c => ({ ...c, shows: [...c.shows].sort((a, b) => b[1] - a[1]) })).sort((a, b) => b.eps - a.eps || b.shows.length - a.shows.length || a.name.localeCompare(b.name, 'ar'));
}
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`;
const STYLE = `<style>.find{display:flex;flex-wrap:wrap;gap:12px 28px;align-items:end;margin:28px 0 20px}.find label{display:grid;gap:6px;color:var(--m)}.find label:first-child{flex:1 1 260px;max-width:480px}.find input,.find select{font:inherit;color:inherit;background:var(--d);border:2px solid var(--e);border-radius:8px;padding:10px 14px;width:100%;min-height:48px}
.chs{max-width:960px}.chs details{border-top:1px solid var(--e)}.chs summary{display:grid;grid-template-columns:1.2em minmax(0,1fr) 8.5em 8.5em;gap:12px;padding:12px 0;cursor:pointer;list-style:none}.chs summary::-webkit-details-marker{display:none}.chs summary:before{content:'+';color:var(--m)}.chs [open]>summary:before{content:'−'}.chs summary b{overflow-wrap:anywhere}.chs summary span{font-variant-numeric:tabular-nums}.chs .in{padding:0 calc(1.2em + 12px) 24px 0}.chs .in p{margin-bottom:10px}
@media(max-width:640px){.chs summary{grid-template-columns:1.2em auto 1fr;gap:0 12px}.chs summary b{grid-column:2/-1}.chs summary span{color:var(--m)}.chs summary span:first-of-type{grid-column:2}}</style>`;
const SCRIPT = `<script>(function(){var q=document.getElementById('q'),o=document.getElementById('by'),l=document.getElementById('chs'),n=document.getElementById('none'),a=[].slice.call(l.children),f=function(t){return t.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f\\u064b-\\u065f\\u0640]/g,'').replace(/ة/g,'ه').replace(/ى/g,'ي')};
a.forEach(function(d){d.t=f(d.textContent)});q.oninput=function(){var w=f(q.value).split(/\\s+/).filter(Boolean),c=0;a.forEach(function(d){d.hidden=!w.every(function(x){return d.t.indexOf(x)>=0});c+=!d.hidden});n.hidden=c>0};
o.onchange=function(){a.slice().sort(function(x,y){return y.dataset[o.value]-x.dataset[o.value]||y.dataset.e-x.dataset.e}).forEach(function(d){l.appendChild(d)})}})()</script>`;
export function channelsBody(list, shows, T, paint) {
  const works = n => count(n, T.n1, T.n2, T.few, T.many), eps = n => count(n, 'حلقة واحدة', 'حلقتان', 'حلقات', 'حلقة'), total = shows.reduce((a, s) => a + s.episodes.length + (s.full?.length ?? 0), 0);
  return root => `${STYLE}<main style="--m:${paint.mute};--e:${paint.edge};--d:${paint.deep}"><h1>قنوات اليوتيوب</h1><p>${works(shows.length)} و${eps(total)}، من ${count(list.length, 'قناة واحدة', 'قناتين', 'قنوات', 'قناة')}. اضغط القناة وتشوف وش أخذنا منها.</p><p class="m">الحلقة الموجودة في أكثر من قناة محسوبة لكل قناة، فمجموع القنوات أكبر من عدد الحلقات.</p>
<div class="find"><label>ابحث <input id="q" type="search" placeholder="اسم قناة أو مسلسل" autocomplete="off"></label><label>الترتيب <select id="by"><option value="e">الأكثر حلقات</option><option value="s">الأكثر ${T.few}</option></select></label></div>
<div class="chs" id="chs">${list.map(c => `<details data-e="${c.eps}" data-s="${c.shows.length}"><summary><b><bdi>${esc(c.name)}</bdi></b><span>${works(c.shows.length)}</span><span>${eps(c.eps)}</span></summary><div class="in">${c.first < c.eps ? `<p class="m">${c.first ? `${eps(c.first)} تشتغل من هذي القناة أولًا، والباقي نسخ احتياطية.` : 'كلها نسخ احتياطية، تشتغل إذا تعطلت النسخة الأولى.'}</p>` : ''}${c.url ? `<p><a href="${esc(encodeURI(c.url))}" target="_blank" rel="noopener">افتح القناة في يوتيوب</a></p>` : ''}<ul class="eps">${c.shows.map(([s, n]) => `<li><a href="${root}show/${s.id}/">${esc(s.ar)} <small>${eps(n)}</small></a></li>`).join('')}</ul></div></details>`).join('')}</div><p id="none" role="status" hidden>ما فيه قناة أو مسلسل بهذا الاسم.</p></main>${SCRIPT}`;
}
