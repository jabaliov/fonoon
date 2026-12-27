// صفحات ثابتة خفيفة: وحدة لكل كرتون، وقوائم جامعة. تقرأها محركات البحث، وتطلع صورتها واسمها لما ينرسل الرابط
import fs from 'node:fs';
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const eps = n => n === 1 ? 'حلقة واحدة' : n === 2 ? 'حلقتان' : n % 100 >= 3 && n % 100 <= 10 ? `${n} حلقات` : `${n} حلقة`;
const span = d => { const h = Math.floor(d / 3600), m = Math.round(d % 3600 / 60); return h ? `${h} س${m ? ` و${m} د` : ''}` : `${m} د`; };
const CSS = `@font-face{font-family:K;src:url(ROOTpage/kufi.woff2);font-weight:400 700;font-display:swap}@font-face{font-family:P;src:url(ROOTpage/plex.woff2);font-display:swap}
*{box-sizing:border-box;margin:0}body{background:#0A1F26;color:#F1F4F0;font:18px/1.7 P,system-ui,sans-serif;padding:0 clamp(18px,5vw,72px) 72px}a{color:inherit}h1,h2,.logo{font-family:K,P,sans-serif;font-weight:600;line-height:1.35}
header{display:flex;gap:24px;align-items:center;padding:20px 0;flex-wrap:wrap}.logo{font-size:24px;text-decoration:none;margin-inline-end:auto}header a:not(.logo){color:#A9C0C2;text-decoration:none}header a:hover{color:#F1F4F0}
.top{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(24px,4vw,64px);align-items:center;margin:24px 0 48px}.top img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;display:block}h1{font-size:clamp(34px,5vw,64px)}.en,.m{color:#A9C0C2}.en{text-align:right}h2{font-size:28px;margin:48px 0 16px}p{max-width:65ch}
.btn{display:inline-block;margin:20px 0 0 12px;padding:11px 26px;border-radius:8px;background:#E9B44C;color:#071519;text-decoration:none;font-weight:600}.btn.two{background:#1D4753;color:#F1F4F0}:focus-visible{outline:3px solid #E9B44C;outline-offset:3px}
ul{list-style:none;padding:0}.eps{columns:15em;column-gap:28px}.eps a{display:block;padding:7px 0;text-decoration:none;color:#D5E0DF;break-inside:avoid}.eps a:hover{color:#E9B44C}.eps small{color:#8FA9AC}
.cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:26px 20px}.cards a{text-decoration:none}.cards img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px;display:block;margin-bottom:8px;background:#143640}.cards small{display:block;color:#A9C0C2}
.send{max-width:680px;margin:32px auto 0}.send h1{font-size:clamp(36px,6vw,60px);margin-bottom:8px}.tabs{display:flex;gap:10px;margin-bottom:36px}.tabs button{font:inherit;color:#A9C0C2;background:none;border:0;border-bottom:3px solid transparent;padding:6px 4px;margin-inline-end:18px;cursor:pointer}.tabs [aria-pressed=true]{color:#F1F4F0;border-color:#E9B44C}
.send label{display:block;margin:28px 0 8px;font-size:20px}.send small{color:#A9C0C2;font-size:15px}.send input,.send textarea{width:100%;font:inherit;font-size:20px;color:#F1F4F0;background:#071519;border:2px solid #2F5F6C;border-radius:8px;padding:13px 16px}.send input[dir=ltr]{text-align:left}.send ::placeholder{color:#8FA9AC;opacity:1}.send .bad{color:#FFA48F}.send button.btn{font:inherit;font-weight:600;border:0;cursor:pointer;font-size:20px;margin-inline:0}.create{display:inline-block;background:#1F883D;color:#fff;font-weight:600;border-radius:8px;padding:8px 26px;margin:16px 0}.tail{margin-top:32px;font-size:16px}[hidden]{display:none!important}
footer{margin-top:72px;color:#8FA9AC;font-size:15px}@media(max-width:760px){.top{grid-template-columns:minmax(0,1fr)}.top div{order:2}header .logo{flex:1 0 100%}header{gap:6px 20px}}`;
export function buildPages(out, cfg, cat) {
  const site = cfg.url, urls = [''];
  fs.mkdirSync(`${out}/page`, { recursive: true });
  fs.copyFileSync('node_modules/@fontsource-variable/reem-kufi/files/reem-kufi-arabic-wght-normal.woff2', `${out}/page/kufi.woff2`);
  fs.copyFileSync('node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2', `${out}/page/plex.woff2`);
  const pick = s => { const own = s.episodes.filter(e => e.v.some(v => v.l === 'ar')), l = own.length ? own : s.episodes, e = l[Math.min(2, l.length - 1)]; return (e.v.find(v => v.l === 'ar') ?? e.v[0]).id; };
  const pic = (id, big) => `https://i.ytimg.com/vi/${id}/${big ? 'hqdefault' : 'mqdefault'}.jpg`;
  const write = (path, { title, text, image, w, h, body, ld }) => {
    const root = '../'.repeat(path.split('/').filter(Boolean).length), url = site + path; urls.push(path);
    fs.mkdirSync(`${out}/${path}`, { recursive: true });
    fs.writeFileSync(`${out}/${path}index.html`, `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(text)}"><link rel="canonical" href="${url}"><link rel="icon" href="${root}icon.svg" type="image/svg+xml"><meta name="theme-color" content="#0A1F26">
<meta property="og:type" content="website"><meta property="og:locale" content="ar_SA"><meta property="og:site_name" content="${esc(cfg.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(text)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="${w}"><meta property="og:image:height" content="${h}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><style>${CSS.replaceAll('ROOT', root)}</style></head><body>
<header><a class="logo" href="${root}">${esc(cfg.name)}</a><a href="${root}all/">كل الكرتون</a><a href="${root}films/">أفلام وأعمال كاملة</a><a href="${root}songs/">شارات كرتون</a></header>${body(root)}
<footer><p>مشروع غير رسمي. الفيديوهات من مشغّل يوتيوب ومن قنواتها هناك، والأسماء والصور لأصحابها. المعلومات من ويكيبيديا، برخصة CC BY-SA. برمجة <a href="${cfg.github}">${esc(cfg.developer)}</a>.</p></footer></body></html>`);
  };
  const share = { image: `${site}share.jpg`, w: 1280, h: 640 };
  const card = root => s => `<li><a href="${root}show/${s.id}/"><img loading="lazy" src="${pic(pick(s))}" alt=""><b>${esc(s.ar)}</b><small>${[s.year, count(s)].filter(Boolean).join('، ')}</small></a></li>`;
  const count = s => s.episodes[0].s === 0 ? `كامل، ${span(s.episodes.reduce((a, e) => a + e.v[0].d, 0))}` : eps(s.episodes.length);
  for (const s of cat.shows) {
    const film = s.episodes[0].s === 0, ar = s.episodes.some(e => e.v.some(v => v.l === 'ar')), what = film ? 'كاملًا' : 'كل الحلقات';
    const title = `${s.ar}: ${what}${ar ? ' بالعربي' : ''}${s.year ? ` (${s.year})` : ''} | ${cfg.name}`, text = `شاهد ${s.ar}${s.en ? ` (${s.en})` : ''}، ${count(s)}${ar ? ' بالعربي' : ''}، مجانًا على التلفاز والكمبيوتر والجوال. ${s.about ?? ''}`.trim().slice(0, 300);
    const like = cat.shows.filter(x => x !== s && x.genres[0] === s.genres[0]).sort((a, b) => Math.abs((a.year ?? 1900) - (s.year ?? 1900)) - Math.abs((b.year ?? 1900) - (s.year ?? 1900))).slice(0, 12), parts = [...new Set(s.episodes.map(e => e.s))], song = cat.themes.findIndex(t => t.id === s.theme);
    write(`show/${s.id}/`, { title, text, image: pic(pick(s), 1), w: 480, h: 360,
      ld: { '@context': 'https://schema.org', '@type': film ? 'Movie' : 'TVSeries', name: s.ar, ...(s.en && { alternateName: s.en }), url: `${site}show/${s.id}/`, image: pic(pick(s), 1), inLanguage: 'ar', genre: s.genres, ...(s.about && { description: s.about }), ...(s.year && { [film ? 'dateCreated' : 'startDate']: String(s.year) }), ...(!film && { numberOfEpisodes: s.episodes.length }), ...(s.studio && { productionCompany: { '@type': 'Organization', name: s.studio } }) },
      body: root => `<main><div class="top"><div><h1>${esc(s.ar)}</h1>${s.en ? `<p class="en" dir="auto">${esc(s.en)}</p>` : ''}<p class="m">${esc([s.year, s.country, s.studio, s.genres.join('، '), count(s)].filter(Boolean).join('، '))}</p>${s.about ? `<p>${esc(s.about)}${s.ref ? ` <a href="${esc(s.ref)}">المصدر: ويكيبيديا</a>` : ''}</p>` : ''}
<a class="btn" href="${root}#/show/${s.id}">شاهده الآن</a>${song >= 0 ? `<a class="btn two" href="${root}#/watch/themes/1/${song + 1}">اسمع الشارة</a>` : ''}</div><img src="${pic(pick(s), 1)}" alt="لقطة من ${esc(s.ar)}"></div>
${film ? '' : parts.map(p => `<section><h2>${parts.length > 1 ? `الجزء ${p}، ` : ''}${eps(s.episodes.filter(e => e.s === p).length)}</h2><ul class="eps">${s.episodes.filter(e => e.s === p).map(e => `<li><a href="${root}#/watch/${s.id}/${e.s}/${e.n}">الحلقة ${e.n}${e.t.ar ? `: ${esc(e.t.ar)}` : ''}</a></li>`).join('')}</ul></section>`).join('')}
${s.cast?.length ? `<h2>أصوات النسخة العربية</h2><ul class="eps">${s.cast.map(c => `<li>${esc(c.role)}: ${esc(c.actor)}</li>`).join('')}</ul>` : ''}
${like.length ? `<h2>ممكن يعجبك</h2><ul class="cards">${like.map(card(root)).join('')}</ul>` : ''}</main>` });
  }
  write('send/', { title: `ارسل قناة أو كرتونًا | ${cfg.name}`, text: 'لقيت كرتونًا ناقصًا؟ الصق رابط قناته من يوتيوب، ونضيفه لكل الناس.', ...share, ld: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'ارسل قناة أو كرتونًا', url: `${site}send/`, inLanguage: 'ar' },
    body: () => `<main class="send"><div class="tabs" role="group" aria-label="نوع الرسالة"><button type="button" data-k="channel">كرتون ناقص</button><button type="button" data-k="problem">حلقة ما تشتغل</button></div>
<form id="channel" novalidate><h1>ناقصك كرتون؟</h1><p>الصق رابط القناة أو القائمة اللي فيها حلقاته. نراجعها ونضيفها، وتوصل لكل الناس.</p>
<label for="link">رابط يوتيوب</label><input id="link" dir="ltr" inputmode="url" autocomplete="off" placeholder="https://youtube.com/@..." aria-describedby="bad1"><p class="bad" id="bad1" role="alert"></p>
<label for="shows">وش فيها؟ <small>اختياري</small></label><input id="shows" maxlength="80" placeholder="مثلًا: حلقات سندباد كاملة"><button class="btn">ارسل القناة</button></form>
<form id="problem" novalidate hidden><h1>وش اللي ما اشتغل؟</h1><p>قل لنا وين، ونبحث عن نسخة ثانية أو نصلح المعلومة.</p>
<label for="where">الكرتون والحلقة</label><input id="where" maxlength="80" placeholder="مثلًا: توم سوير، الحلقة 12" aria-describedby="bad2"><p class="bad" id="bad2" role="alert"></p>
<label for="what">وش صار؟ <small>اختياري</small></label><textarea id="what" rows="3" maxlength="600"></textarea><button class="btn">ارسل المشكلة</button></form>
<section id="last" hidden><h1>باقي ضغطة وحدة</h1><p>انفتحت صفحة GitHub ورسالتك مكتوبة فيها جاهزة. اضغط الزر الأخضر:</p><p class="create" dir="ltr">Create</p><p>ما انفتحت؟ <a id="again" target="_blank" rel="noopener">افتحها من هنا</a>.</p><button type="button" class="btn two" id="more">ارسل شيئًا ثانيًا</button></section>
<p class="m tail">الإرسال يحتاج حساب GitHub مجانيًا، ورسالتك تظهر للجميع، فلا تكتب فيها معلومات خاصة.</p></main>
<script>(function(){var $=function(i){return document.getElementById(i)},R=${JSON.stringify(cfg.repo)},Y=/^(https?:\\/\\/)?((www|m)\\.)?(youtube\\.com|youtu\\.be)\\/\\S+$/i,k='channel';
function show(x){k=x;$('last').hidden=true;['channel','problem'].forEach(function(i){$(i).hidden=i!==x});document.querySelectorAll('[data-k]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.k===x)})}
function go(t,b){var u=R+'/issues/new?'+new URLSearchParams({title:t,body:b});$('again').href=u;$('channel').hidden=$('problem').hidden=true;$('last').hidden=false;window.open(u,'_blank','noopener');scrollTo(0,0)}
document.querySelectorAll('[data-k]').forEach(function(b){b.onclick=function(){show(b.dataset.k)}});$('more').onclick=function(){$('link').value=$('shows').value=$('where').value=$('what').value='';show(k)};
$('channel').onsubmit=function(e){e.preventDefault();var l=$('link').value.trim(),s=$('shows').value.trim();if(!Y.test(l)){$('bad1').textContent=l?'هذا مو رابط يوتيوب. انسخ رابط القناة أو القائمة وجرّب.':'الصق رابط القناة أول.';$('link').focus();return}$('bad1').textContent='';go('قناة: '+(s||'كرتون جديد'),(s?'فيها: '+s+'\\n\\n':'')+'الرابط:\\n'+l)};
$('problem').onsubmit=function(e){e.preventDefault();var w=$('where').value.trim(),t=$('what').value.trim();if(!w){$('bad2').textContent='اكتب اسم الكرتون ورقم الحلقة.';$('where').focus();return}$('bad2').textContent='';go('مشكلة: '+w,'المكان: '+w+(t?'\\n\\nاللي صار: '+t:''))};
function h(){show(location.hash==='#problem'?'problem':'channel')}addEventListener('hashchange',h);h()})()</script>` });
  const list = (path, title, text, body) => write(path, { title: `${title} | ${cfg.name}`, text, ...share, body, ld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description: text, url: site + path, inLanguage: 'ar' } });
  const abc = [...cat.shows].sort((a, b) => a.ar.replace(/^ال/, '').localeCompare(b.ar.replace(/^ال/, ''), 'ar')), n = cat.shows.reduce((a, s) => a + s.episodes.length, 0);
  list('all/', `مسلسلات كرتون زمان: ${cat.shows.length} عملًا بالحلقات الكاملة`, `كل الكرتون في مكان واحد: ${cat.shows.length} عملًا و${n} حلقة، من سندباد وغرندايزر والرجل الحديدي إلى توم سوير وريمي. مجانًا وبدون تسجيل.`,
    root => `<main><h1>كل الكرتون</h1><p>${cat.shows.length} عملًا و${n} حلقة، مجانًا وبدون تسجيل.</p><h2>من الألف إلى الياء</h2><ul class="cards">${abc.map(card(root)).join('')}</ul></main>`);
  const whole = abc.flatMap(s => (s.full ?? (s.episodes[0].s === 0 ? s.episodes : [])).map(e => ({ s, e })));
  list('films/', 'أفلام كرتون ومسلسلات كاملة في مقطع واحد', `أفلام كرتون ومسلسلات كرتون زمان كاملة بدون تقطيع، ${whole.length} مقطعًا. تشغّلها على التلفاز وتكمّل من نفس الدقيقة.`,
    root => `<main><h1>أفلام كرتون ومسلسلات كاملة</h1><p>العمل كله في مقطع واحد. توقف وترجع، ونحفظ لك الدقيقة.</p><h2>شاهدها كاملة</h2><ul class="cards">${whole.map(({ s, e }) => `<li><a href="${root}#/watch/${s.id}/${e.s}/${e.n}"><img loading="lazy" src="${pic(e.v[0].id)}" alt=""><b>${esc(s.ar)}</b><small>${e.t.ar ? `${esc(e.t.ar)}، ` : ''}${span(e.v[0].d)}</small></a></li>`).join('')}</ul></main>`);
  list('songs/', 'شارات كرتون زمان وأغاني سبيستون', `${cat.themes.length} شارة كرتون و${cat.songs.length} أغنية من طفولتك، تشتغل ورا بعض: عهد الأصدقاء وريمي والكابتن ماجد وهزيم الرعد وغيرها.`,
    root => `<main><h1>شارات كرتون زمان</h1><p>${cat.themes.length} شارة و${cat.songs.length} أغنية. اضغط وحدة، والباقي يشتغل وراها.</p>${[['الشارات', 'themes', cat.themes], ['الأغاني', 'songs', cat.songs]].map(([t, k, l]) => `<h2>${t}</h2><ul class="eps">${l.map((x, i) => `<li><a href="${root}#/watch/${k}/1/${i + 1}">${esc(x.t)}${x.of ? ` <small>${esc(x.of)}</small>` : ''}</a></li>`).join('')}</ul>`).join('')}</main>`);
  fs.writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${site}${u}</loc><lastmod>${cat.updated}</lastmod></url>`).join('')}</urlset>`);
  return urls.length;
}
