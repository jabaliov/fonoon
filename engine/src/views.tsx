import { useMemo, useState } from 'preact/hooks';
import type { Catalog, Show } from './types';
import { addOwn, addProfile, done, flipOwn, get, isSmall, me, removeOwn, set, toggleFav, update } from './store';
import type { Side } from './store';
import { parse, readList } from './yt';
import { FACETS, Filters, Facet, langs, matches, options, search } from './search';
import { Face, greeting, Icon, Scene } from './paper';
import { cover, Empty, EpisodeCard, PlayLink, Rail, seasons, ShowCard } from './ui';
import { clock, count, episodes, LANGS, norm } from './text';

const works = (n: number) => count(n, 'عمل', 'عملان', 'أعمال').replace('عمل واحدة', 'عمل واحد');
const rank = (s: Show) => s.own ? 0 : s.classic ? 1 : 2;
const query = (f: Filters) => { const p = new URLSearchParams(Object.entries(f).filter(x => x[1]) as [string, string][]); return `#/explore?${p}`; };

export function Home({ shows: every }: { shows: Show[] }) {
  const p = me()!, side: Side = p.side ?? 'big', shows = p.kids ? every : every.filter(s => isSmall(s) === (side === 'small')).sort((a, b) => rank(a) - rank(b)), last = Object.values(p.seen).sort((a, b) => b.when - a.when);
  const going = [...new Set(last.map(x => x.show))].map(id => shows.find(s => s.id === id)!).filter(Boolean);
  const day = Math.floor(Date.now() / 864e5), hero = going[0] ?? shows[day % shows.length];
  const progress = last.filter(x => !done(x)).slice(0, 12).flatMap(x => { const s = shows.find(y => y.id === x.show), e = s?.episodes.find(y => y.s === x.s && y.n === x.n); return s && e ? [{ s, e }] : []; });
  const favs = p.favs.map(id => shows.find(s => s.id === id)!).filter(Boolean);
  return <><section class="hero" style={{ '--c': hero.colors[0], '--d': hero.colors[2] }}><Scene key={hero.id} colors={hero.colors} pic={cover(hero)} />
      <div class="say"><p>{greeting()}</p><h1>{hero.ar}</h1><div class="row"><PlayLink s={hero} start /><a class="btn" href={`#/show/${hero.id}`}>عن الكرتون</a></div></div></section>
    <div class="lift" style={{ '--d': hero.colors[2] }}>{!p.kids && <div class="sides" data-row>{([['big', 'للكبار'], ['small', 'للصغار']] as [Side, string][]).map(([k, l]) => <button key={k} aria-pressed={side === k} onClick={() => update(() => ({ side: k }))}>{l}</button>)}<a class="btn" href="#/add">+ أضف كرتونك</a></div>}{progress.length > 0 && <Rail title="كمّل المشاهدة">{progress.map(x => <EpisodeCard key={x.s.id + x.e.s + x.e.n} s={x.s} e={x.e} named />)}</Rail>}
      {favs.length > 0 && <Rail title="مفضلتك" href="#/me">{favs.map(s => <ShowCard key={s.id} s={s} />)}</Rail>}
      {shows.some(s => s.own) && <Rail title="من إضافتك">{shows.filter(s => s.own).map(s => <ShowCard key={s.id} s={s} />)}</Rail>}
      {shows.filter(s => s.classic).length > 1 && <Rail title="كلاسيكيات">{shows.filter(s => s.classic).map(s => <ShowCard key={s.id} s={s} />)}</Rail>}
      <Rail title="كل الكرتون" href="#/explore">{shows.map(s => <ShowCard key={s.id} s={s} />)}</Rail>
      {shows.some(s => langs(s).length > 1) && <Rail title="بأكثر من لغة">{shows.filter(s => langs(s).length > 1).map(s => <ShowCard key={s.id} s={s} />)}</Rail>}
      {options(shows, {}, 'genre').filter(x => x[1] > 2).slice(0, 7).map(([g]) => <Rail key={g} title={g} href={query({ genre: g })}>{shows.filter(s => s.genres.includes(g)).map(s => <ShowCard key={s.id} s={s} />)}</Rail>)}</div></>;
}

export function Chips({ shows, f, go }: { shows: Show[]; f: Filters; go: (f: Filters) => void }) {
  return <div class="facets">{FACETS.map(x => { const o = options(shows, f, x.key as Facet); return o.length > 0 && <div class="facet" key={x.key} data-row><span>{x.label}</span><div>{o.map(([v, n]) =>
    <button key={v} class="chip" aria-pressed={f[x.key] === v} onClick={() => go({ ...f, [x.key]: f[x.key] === v ? undefined : v })}>{v}<small>{n}</small></button>)}</div></div>; })}</div>;
}
export function Explore({ shows, params }: { shows: Show[]; params: URLSearchParams }) {
  const f = Object.fromEntries(params) as Filters, list = shows.filter(s => matches(s, f)), any = Object.values(f).some(Boolean);
  return <div class="page"><header class="head"><h1>{works(list.length)}</h1>{any && <a class="btn" href="#/explore">امسح الفلاتر</a>}</header>
    <Chips shows={shows} f={f} go={n => { history.replaceState(null, '', query(n)); dispatchEvent(new HashChangeEvent('hashchange')); }} /><div class="grid">{list.map(s => <ShowCard key={s.id} s={s} />)}</div></div>;
}

export function ShowPage({ s }: { s: Show }) {
  const p = me()!, all = seasons(s), [lang, setLang] = useState(langs(s).includes(p.lang) ? p.lang : langs(s)[0]);
  const recent = Object.values(p.seen).filter(x => x.show === s.id).sort((a, b) => b.when - a.when)[0], [season, setSeason] = useState(recent?.s ?? all[0]), [sure, setSure] = useState(false);
  const fav = p.favs.includes(s.id), eps = s.episodes.filter(e => e.s === season && e.v.some(v => v.l === lang));
  const fact = (k: Facet, v?: string) => v && <a class="fact" href={query({ [k]: v })}>{v}</a>;
  return <><section class="hero small" style={{ '--c': s.colors[0], '--d': s.colors[2] }}><Scene colors={s.colors} pic={cover(s)} /><div class="say"><h1>{s.ar}</h1><p class="latin" dir="ltr">{s.en}</p>
      <div class="row"><PlayLink s={s} start /><button class="btn" aria-pressed={fav} onClick={() => toggleFav(s.id)}><Icon i="heart" />{fav ? 'في مفضلتك' : 'أضف للمفضلة'}</button></div>{s.own && !p.kids && <div class="row"><button class="btn" onClick={() => flipOwn(s.id)}>اعكس ترتيب الحلقات</button><button class="btn" onClick={() => { if (sure) { location.hash = '#/'; removeOwn(s.id); } else setSure(true); }}>{sure ? 'متأكد؟ اضغط للحذف' : 'احذفه'}</button></div>}</div></section>
    <div class="lift page" style={{ '--d': s.colors[2] }}><div class="facts" data-row>{s.year && <span class="fact">{s.year}</span>}{s.genres.map(g => fact('genre', g))}{s.country?.split('، ').map(c => fact('country', c))}{fact('studio', s.studio)}{fact('age', s.age)}</div>
      {s.about && <p class="about">{s.about}{s.ref && <> <a href={s.ref} target="_blank" rel="noopener">المصدر: ويكيبيديا</a></>}</p>}
      <div class="picks">{langs(s).length > 1 && <div class="facet" data-row><span>الدبلجة</span><div>{langs(s).map(l => <button class="chip" key={l} aria-pressed={l === lang} onClick={() => { setLang(l); update(() => ({ lang: l })); const has = all.filter(x => s.episodes.some(e => e.s === x && e.v.some(v => v.l === l))); if (!has.includes(season)) setSeason(has[0]); }}>{LANGS[l] ?? l}</button>)}</div></div>}
        {all.length > 1 && <div class="facet" data-row><span>الجزء</span><div>{all.filter(x => s.episodes.some(e => e.s === x && e.v.some(v => v.l === lang))).map(x => <button class="chip" key={x} aria-pressed={x === season} onClick={() => setSeason(x)}>{x}</button>)}</div></div>}</div>
      <h2>{episodes(eps.length)}</h2><div class="grid eps">{eps.map(e => <EpisodeCard key={`${e.s}/${e.n}`} s={s} e={e} lang={lang} />)}</div>
      {!!s.cast?.length && <><h2>أصوات النسخة العربية{s.dubStudio ? `، ${s.dubStudio}` : ''}</h2><div class="people">{s.cast.map(c => <a key={c.role} class="person" href={`#/voice/${encodeURIComponent(c.actor)}`}><Portrait name={c.actor} /><b>{c.actor}</b><small>{c.role}</small></a>)}</div></>}</div></>;
}

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.codePointAt(0)!) >>> 0, 7);
export const Portrait = ({ name }: { name: string }) => { const h = hash(name), w = name.split(' '); return <span class="portrait" style={{ '--h': ['#FF5D73', '#0FB5AE', '#FFC93C', '#8C6BFF', '#FF8A3D', '#3FA7FF'][h % 6], '--r': `${h % 40 - 20}deg` }}><i>{w[0][0]}{w[w.length - 1].replace(/^ال/, '')[0]}</i></span>; };
export const people = (shows: Show[]) => { const m = new Map<string, { role: string; show: Show }[]>(); for (const s of shows) for (const c of s.cast ?? []) m.set(c.actor, [...(m.get(c.actor) ?? []), { role: c.role, show: s }]); return [...m].sort((a, b) => new Set(b[1].map(x => x.show)).size - new Set(a[1].map(x => x.show)).size || a[0].localeCompare(b[0], 'ar')); };
export function Voices({ shows }: { shows: Show[] }) {
  return <div class="page"><header class="head"><h1>{__APP__.people}</h1></header><p class="about">اختر صوتًا تعرفه، وتطلع لك شخصياته.</p>
    <div class="people wall">{people(shows).map(([n, r]) => <a class="person" key={n} href={`#/voice/${encodeURIComponent(n)}`}><Portrait name={n} /><b>{n}</b><small>{r.slice(0, 2).map(x => x.role).join('، ')}</small></a>)}</div></div>;
}
export function Voice({ shows, name }: { shows: Show[]; name: string }) {
  const roles = people(shows).find(x => x[0] === name)?.[1] ?? [], list = [...new Set(roles.map(r => r.show))];
  return <div class="page"><header class="who"><Portrait name={name} /><div><h1>{name}</h1><p>{works(list.length)}</p></div></header>{list.map(s => <section class="credit" key={s.id}><ShowCard s={s} /><ul>{roles.filter(r => r.show === s).map(r => <li key={r.role}>{r.role}</li>)}</ul></section>)}</div>;
}

export function Search({ cat, shows, params }: { cat: Catalog; shows: Show[]; params: URLSearchParams }) {
  const [q, setQ] = useState(params.get('q') ?? ''), mine = me()!.moments, r = useMemo(() => search(cat, shows, q, mine), [q, shows]), used = Object.values(r.filters);
  const type = (v: string) => { setQ(v); history.replaceState(null, '', `#/search?q=${encodeURIComponent(v)}`); };
  const nothing = norm(q) && !r.shows.length && !r.episodes.length && !r.people.length && !r.roles.length && !r.moments.length;
  return <div class="page"><label class="search"><Icon i="search" /><input data-start type="search" value={q} onInput={e => type(e.currentTarget.value)} placeholder="كرتون، شخصية، مدبلج، أو لحظة" aria-label="ابحث" enterkeyhint="search" /></label>
    {!norm(q) && <div class="tries" data-row>{['توم سوير 12', 'كوميدي بالإسبانية', 'التسعينات', 'مغامرات اليابان'].map(t => <button class="chip" key={t} onClick={() => type(t)}>{t}</button>)}</div>}
    {used.length > 0 && <p class="about">فهمت: {used.join(' + ')}</p>}{nothing && <div class="empty"><p>ما لقينا «{q}». جرّب كلمة أقصر، أو تصفّح بالفلاتر.</p><a class="btn" href="#/explore">استكشف</a></div>}
    {r.moments.length > 0 && <Rail title="لحظات">{r.moments.map(m => <MomentCard key={m.show + m.n + m.at} m={m} shows={shows} />)}</Rail>}
    {r.episodes.length > 0 && <Rail title="حلقات">{r.episodes.map(x => <EpisodeCard key={x.show.id + x.ep.s + x.ep.n} s={x.show} e={x.ep} named />)}</Rail>}
    {r.roles.length > 0 && <><h2>شخصيات</h2><div class="people">{r.roles.map(x => <a class="person" key={x.show.id + x.role} href={`#/show/${x.show.id}`}><Portrait name={x.role} /><b>{x.role}</b><small>{x.show.ar}، بصوت {x.actor}</small></a>)}</div></>}
    {r.people.length > 0 && <><h2>{__APP__.people}</h2><div class="people">{r.people.map(n => <a class="person" key={n} href={`#/voice/${encodeURIComponent(n)}`}><Portrait name={n} /><b>{n}</b></a>)}</div></>}
    {r.shows.length > 0 && <><h2>{works(r.shows.length)}</h2><div class="grid">{r.shows.map(s => <ShowCard key={s.id} s={s} />)}</div></>}</div>;
}
export const MomentCard = ({ m, shows }: { m: { show: string; s: number; n: number; at: number; text: string }; shows: Show[] }) => { const s = shows.find(x => x.id === m.show); return s ? <a class="moment" href={`#/watch/${m.show}/${m.s}/${m.n}?t=${m.at}`} style={{ '--c': s.colors[0] }}><b>{m.text}</b><small>{s.ar}، الحلقة {m.n}، {clock(m.at)}</small></a> : null; };

export function Mine({ shows }: { shows: Show[] }) {
  const p = me()!, favs = p.favs.map(id => shows.find(s => s.id === id)!).filter(Boolean);
  return <div class="page"><header class="who"><Face n={p.face} class="face" /><div><h1>{p.name}</h1><button class="btn" onClick={leave}>بدّل الحساب</button></div></header>
    <h2>المفضلة</h2>{favs.length ? <div class="grid">{favs.map(s => <ShowCard key={s.id} s={s} />)}</div> : <Empty href="#/explore" label="تصفّح الكرتون">افتح أي كرتون واضغط «أضف للمفضلة».</Empty>}
    <h2>لحظاتك</h2>{p.moments.length ? <div class="list">{p.moments.map(m => <div class="line" key={m.show + m.n + m.at} data-row><MomentCard m={m} shows={shows} /><button class="btn" onClick={() => update(x => ({ moments: x.moments.filter(y => y !== m) }))}>احذف</button></div>)}</div> : <p class="about">وأنت تشاهد، اضغط «احفظ اللحظة» واكتب وش صار. بعدها تلقاها بالبحث.</p>}
    {!p.kids && <Pin />}<footer class="credits"><p>برمجة <a href={__APP__.github} target="_blank" rel="noopener">{__APP__.developer}</a></p><p>{__APP__.name} {__APP__.version}. مشروع غير رسمي. الفيديوهات من مشغّل يوتيوب ومن قنواتها هناك. معلومات الأعمال من ويكيبيديا، برخصة CC BY-SA.</p><a href={__APP__.repo} target="_blank" rel="noopener">الكود على GitHub</a></footer></div>;
}
function Pin() { const [v, setV] = useState(get().pin); return <section class="pin"><h2>رمز الوالدين</h2><p class="about">يُطلب للخروج من حساب الأطفال. اتركه فاضيًا لإلغائه.</p><input inputMode="numeric" maxLength={4} value={v} aria-label="رمز من أربعة أرقام" onInput={e => { const x = e.currentTarget.value.replace(/\D/g, ''); setV(x); if (x.length === 4 || !x) set({ pin: x }); }} />{v.length > 0 && v.length < 4 && <small>أربعة أرقام</small>}</section>; }
export function leave() { const s = get(); if (me()?.kids && s.pin) { location.hash = '#/unlock'; return; } set({ current: null }); location.hash = '#/'; }
export function Unlock() { const [v, setV] = useState(''), wrong = v.length === 4 && v !== get().pin; return <div class="gate"><h1>رمز الوالدين</h1><input data-start class="code" inputMode="numeric" maxLength={4} value={v} aria-label="رمز الوالدين" onInput={e => { const x = e.currentTarget.value.replace(/\D/g, ''); setV(x); if (x === get().pin) { set({ current: null }); location.hash = '#/'; } }} />{wrong && <p role="alert">الرمز غير صحيح</p>}<a class="btn" href="#/">ارجع</a></div>; }

export function Profiles() {
  const s = get(), [adding, setAdding] = useState(!s.profiles.length), [name, setName] = useState(''), [face, setFace] = useState(s.profiles.length % 8), [kids, setKids] = useState(false);
  if (!adding) return <div class="gate"><Scene colors={['#FF5D73', '#0FB5AE', '#130D4A']} /><h1>مين يتفرج؟</h1><div class="faces" data-row>{s.profiles.map((p, i) => <button key={p.id} class="who-btn" {...(i ? {} : { 'data-start': true })} onClick={() => { set({ current: p.id }); location.hash = '#/'; }}><Face n={p.face} /><b>{p.name}</b>{p.kids && <small>أطفال</small>}</button>)}
    {s.profiles.length < 8 && <button class="who-btn add" onClick={() => setAdding(true)}><span>+</span><b>حساب جديد</b></button>}</div></div>;
  return <form class="gate" onSubmit={e => { e.preventDefault(); if (name.trim()) { addProfile(name.trim(), face, kids); location.hash = '#/'; } }}><Scene colors={['#FF5D73', '#0FB5AE', '#130D4A']} /><h1>{s.profiles.length ? 'حساب جديد' : `أهلًا بك في ${__APP__.name}`}</h1><p>اختر شخصيتك واكتب اسمك</p>
    <div class="faces pick" data-row>{Array.from({ length: 8 }, (_, i) => <button type="button" key={i} aria-pressed={i === face} aria-label={`شخصية ${i + 1}`} onClick={() => setFace(i)}><Face n={i} /></button>)}</div>
    <input data-start value={name} maxLength={14} placeholder="الاسم" aria-label="الاسم" onInput={e => setName(e.currentTarget.value)} />
    <div class="row"><button type="button" class="chip" aria-pressed={kids} onClick={() => setKids(!kids)}>حساب أطفال: كرتون مختار لهم فقط</button></div><div class="row"><button class="btn main" disabled={!name.trim()}>يلا نبدأ</button>{s.profiles.length > 0 && <button type="button" class="btn" onClick={() => setAdding(false)}>إلغاء</button>}</div></form>;
}

export function Add() {
  const [name, setName] = useState(''), [url, setUrl] = useState(''), [small, setSmall] = useState(false), [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  const go = async (e: Event) => {
    e.preventDefault(); const { list, id } = parse(url); if (!list && !id) return setBad('هذا مو رابط يوتيوب. انسخ رابط القائمة أو الفيديو وجرّب.');
    setBusy(true); setBad('');
    try { const ids = list ? await readList(list) : [id!]; location.hash = `#/show/${addOwn(name.trim(), small, ids)}`; } catch { setBad('ما قدرنا نقرأ القائمة. تأكد إنها عامة ومو خاصة.'); setBusy(false); }
  };
  return <form class="page add" onSubmit={go}><h1>أضف كرتونك</h1><p class="about">الصق رابط قائمة من يوتيوب، وتصير كرتون كامل عندك بحلقاته. ينحفظ على هذا الجهاز فقط.</p>
    <label>اسم الكرتون<input data-start value={name} maxLength={40} placeholder="مثلًا: مغامرات سندباد" onInput={e => setName(e.currentTarget.value)} /></label>
    <label>رابط القائمة أو الفيديو<input dir="ltr" inputMode="url" value={url} placeholder="https://youtube.com/playlist?list=..." onInput={e => { setUrl(e.currentTarget.value); setBad(''); }} /></label>
    <div class="row" data-row><button type="button" class="chip" aria-pressed={!small} onClick={() => setSmall(false)}>للكبار</button><button type="button" class="chip" aria-pressed={small} onClick={() => setSmall(true)}>للصغار</button></div>
    {bad && <p class="note" role="alert">{bad}</p>}<div class="row"><button class="btn main" disabled={busy || !name.trim() || !url.trim()}>{busy ? 'نقرأ الحلقات' : 'أضف الكرتون'}</button><a class="btn" href="#/">إلغاء</a></div></form>;
}
