import { FamilyBox, PhoneBox } from './family';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Catalog, Episode, Shelf, Show, Who } from './types';
import { addOwn, addPack, addProfile, type Profile, makePack, readPack, done, flipOwn, get, hide, me, sideOf, recent, unhide, removeOwn, set, toggleFav, update } from './store';
import type { Side } from './store';
import { parse, readList } from './yt';
import { FACETS, Filters, Facet, langs, matches, options, search } from './search';
import { Avatar, Face, Icon, Scene } from './paper';
import { away, cover, Door, Empty, fill, More, EpisodeCard, meta, part, PlayLink, Rail, find, FullLink, label, only, resume, scenesOf, seasons, ShowCard, ThemeCard, watch, WhoCard, works, hunt, LostCard, State } from './ui';
import { lostIn } from './gap';
import { fetchAll } from './load';
import type { Full } from './ui';
import { jump } from './nav';
import { Field, isTV } from './tv';
import { justUpdated, latest } from './latest';
import { STAGE, W } from './words';
import { Playbill, Credits, Like, Long } from './stage';
import { clock, episodes, LANGS, norm, score } from './text';

const num = (e: Episode | number) => typeof e === 'number' ? e : e.n;
const rank = (s: Show) => s.own ? 0 : s.classic ? 1 : 2;
const query = (f: Filters) => { const p = new URLSearchParams(Object.entries(f).filter(x => x[1]) as [string, string][]); return `#/all?${p}`; };

const Sides = ({ side, pick }: { side: Side; pick?: () => void }) => <>{([['big', W.big], ...(W.short ? [['short', W.short]] : []), ...(W.small ? [['small', W.small]] : [])] as [Side, string][]).map(([k, l]) => <button key={k} aria-pressed={side === k} onClick={() => { pick?.(); update(() => ({ side: k })); }}>{l}</button>)}</>;
/** اللي بدأه المستخدم وما كمّله، عمل واحد مرة واحدة */
function Going({ list }: { list: { s: Show; e: Episode }[] }) {
  const [gone, setGone] = useState<Show | null>(null), undo = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (gone) undo.current?.focus({ preventScroll: true }); }, [gone]);
  return <>{list.length > 0 && <Rail title="كمّل المشاهدة">{list.map(({ s, e }) => <div class="going" key={s.id}><EpisodeCard s={s} e={e} named /><button class="drop" onClick={() => { hide(s.id); setGone(s); }} aria-label={`شيل ${s.ar} من كمّل المشاهدة`}>شيله من هنا</button></div>)}</Rail>}
    {gone && <div class="undo" role="status" data-row><p>شلنا {gone.ar}. مكانك فيه محفوظ.</p><button class="btn" ref={undo} onClick={() => { unhide(gone.id); setGone(null); setTimeout(() => document.querySelector<HTMLElement>('.going a')?.focus({ preventScroll: true }), 60); }}>رجّعه</button></div>}</>;
}
/** مكتبة صغيرة، مثل حساب الطفل: تظهر كلها بدون رفوف */
const few = (shows: Show[]) => shows.length <= 24;
export function Home({ shows: every, themes, shelves, who }: { shows: Show[]; themes: Show; shelves: Shelf[]; who?: Who[] }) {
  const p = me()!, side: Side = p.side ?? 'big', shows = p.kids ? every : every.filter(s => sideOf(s) === side).sort((a, b) => rank(a) - rank(b) || (b.pop ?? 0) - (a.pop ?? 0));
  const progress = recent(p).flatMap(x => { const s = every.find(y => y.id === x.show), e = s && resume(s); return s && e && !(done(x) && e.s === x.s && e.n === x.n) ? [{ s, e }] : []; }).slice(0, 12);
  const favs = p.favs.map(id => every.find(s => s.id === id)!).filter(Boolean), own = shows.filter(s => s.own), classics = shows.filter(s => s.classic), full = p.kids && few(shows) ? [] : fill(shelves.filter(x => p.kids || x.side === side), every);
  // جدار العناوين: التنقل بين الأسماء يبدّل المشهد
  const wall = useMemo(() => [...new Map([...favs, ...own, ...classics, ...shows].filter(s => shows.includes(s) && (STAGE ? !!s.pop : s.episodes.length > 9)).map(s => [s.id, s])).values()].slice(0, isTV() ? 5 : 6), [every, side, p.favs]);
  const last = progress[0], [id, setId] = useState(''), named = wall.find(s => s.id === id), cur = named ?? last?.s ?? wall[0];
  return <>{cur && <section class="stage"><Scene pic={cover(cur)} /><div class="wall">
      {last && <a class="btn main" data-start href={watch(last.s, last.e)} onFocus={() => setId('')} onPointerEnter={() => setId('')}><Icon i="play" />كمّل {last.s.ar}، {label(last.s, last.e)}</a>}
      <ul>{wall.map((s, i) => <li key={s.id}><a href={`#/show/${s.id}`} class={s === cur ? 'on' : ''} {...(!last && !i ? { 'data-start': true } : {})} onFocus={() => setId(s.id)} onPointerEnter={() => setId(s.id)}>{s.ar}</a></li>)}</ul><p>{meta(cur)}{cur.genres.length && !cur.own ? `، ${cur.genres.join(' و')}` : ''}</p></div></section>}
    <div class="lift">{!p.kids && <div class="sides" data-row><Sides side={side} pick={() => setId('')} />{STAGE ? <a class="btn" href="#/pick">{W.pickIt}</a> : <a class="btn" href="#/add">{W.add}</a>}{!isTV() && __APP__.downloader && <a class="btn" href="./tv/">على تلفازك</a>}</div>}
      <Going list={progress} />
      {STAGE && !p.kids && <Playbill shows={shows} who={who} />}
      {favs.length > 0 && <Rail title="مفضلتك" href="#/me">{favs.map(s => <ShowCard key={s.id} s={s} />)}</Rail>}
      {own.length > 0 && <Rail title="من إضافتك">{own.map(s => <ShowCard key={s.id} s={s} />)}</Rail>}
      {full.map(x => <Rail key={x.id} title={x.t} href={`#/shelf/${x.id}`}>{x.list.slice(0, 12).map(s => <ShowCard key={s.id} s={s} />)}{x.list.length > 12 && <More href={`#/shelf/${x.id}`} n={x.list.length} />}</Rail>)}
      {!full.length && <Rail title="كل الأعمال" href="#/all">{shows.map(s => <ShowCard key={s.id} s={s} />)}</Rail>}
      {side === 'big' && themes.episodes.length > 0 && <Rail title="تترات زمان" href="#/themes">{themes.episodes.slice(0, 12).map(e => <ThemeCard key={e.n} e={e} />)}</Rail>}
      {!p.kids && <OnTv />}</div></>;
}
/** لزائر المتصفح: كيف يوصل التطبيق لتلفازه */
function OnTv() {
  if (isTV() || !__APP__.downloader) return null;
  return <section class="ontv" id="tv"><div><h2>شاهده على تلفازك</h2><p class="about">للتلفزيونات والأجهزة اللي نظامها <b>Android TV</b> أو <b>Google TV</b>.</p>
    <ol><li>نزّل تطبيق <bdi>Downloader</bdi> من متجر Google Play في التلفاز.</li><li>افتحه، واكتب الرقم، واضغط <bdi>Go</bdi>.</li><li>وافق على التثبيت، وافتح {__APP__.name}.</li></ol>
    <a class="btn main" href="./tv/">الشرح كامل، وباقي الأنظمة</a></div><p class="code" aria-label={`رقم Downloader: ${__APP__.downloader}`}>{__APP__.downloader}</p></section>;
}
/** أبواب الأعمال: الرفوف أول، ومن يعرف وش يبي بالضبط عنده كل الأعمال */
export function Works({ shows, shelves }: { shows: Show[]; shelves: Shelf[] }) {
  const p = me()!, side: Side = p.side ?? 'big', full = fill(shelves.filter(x => p.kids || x.side === side), shows), own = shows.filter(s => s.own && sideOf(s) === side);
  if (p.kids && few(shows)) return <ShelfPage x={{ id: '', t: __APP__.works ?? 'الأعمال', side: 'small', shows: [], list: shows }} />;
  if (!fill(shelves, shows).length) return <All shows={shows} params={new URLSearchParams()} />;
  return <div class="page"><h1 class="sr">{__APP__.works ?? 'الأعمال'}</h1>{!p.kids && <div class="sides flat" data-row><Sides side={side} /></div>}
    <div class="doors">{full.map((x, i) => <Door key={x.id} x={x} start={!i} />)}</div>
    <div class="row ways" data-row><a class="btn" href="#/all">{W.all}</a>{people(shows).length > 0 && <a class="btn" href="#/voices">{__APP__.people}</a>}</div>
    {own.length > 0 && <Rail title="من إضافتك">{own.map(s => <ShowCard key={s.id} s={s} />)}</Rail>}</div>;
}
export const ShelfPage = ({ x }: { x: Full }) => <div class="page"><header class="head"><h1>{x.t}</h1><p>{works(x.list.length)}</p></header><div class="grid">{x.list.map((s, i) => <ShowCard key={s.id} s={s} start={!i} />)}</div></div>;
/** التترات والمشاهد في مكان واحد */
export function Memories({ themes, scenes, songs }: { themes: Show; scenes: Show; songs: Show }) {
  const one = [...new Map(scenes.episodes.map(e => [e.of, e])).values()];
  const part = (s: Show, title: string, list: Episode[], start?: boolean) => s.episodes.length > 0 && <Rail title={title} href={`#/${s.id}`}><a class="more" href={`#/${s.id}`} {...(start ? { 'data-start': true } : {})}><b>الكل</b><small>{s.episodes.length}</small></a>{list.slice(0, 16).map(e => <ThemeCard key={e.n} e={e} />)}</Rail>;
  return <div class="page"><header class="head"><h1>الذكريات</h1></header>{part(themes, 'التترات', themes.episodes, true)}{part(songs, 'أغاني ما تنتسي', songs.episodes)}{part(scenes, 'مشاهد ما تنتسي', one)}</div>;
}
export const Reel = ({ s }: { s: Show }) => <div class="page"><header class="head"><h1>{s.ar}</h1>{s.episodes[0] && <a class="btn main" data-start href={watch(s, s.episodes[0])}><Icon i="play" />شغّلها ورا بعض</a>}</header><div class="grid">{s.episodes.map(e => <ThemeCard key={e.n} e={e} />)}</div></div>;

export function Chips({ shows, f, go }: { shows: Show[]; f: Filters; go: (f: Filters) => void }) {
  return <div class="facets">{FACETS.map(x => { const o = options(shows, f, x.key as Facet); return o.length > 0 && <div class="facet" key={x.key} data-row><span>{x.label}</span><div>{o.map(([v, n]) =>
    <button key={v} class="chip" aria-pressed={f[x.key] === v} onClick={() => go({ ...f, [x.key]: f[x.key] === v ? undefined : v })}>{v}<small>{n}</small></button>)}</div></div>; })}</div>;
}
const LOOSE: Facet[] = STAGE ? ['decade', 'country', 'director', 'writer', 'company'] : ['decade', 'country', 'studio'], letter = (s: Show) => norm(s.ar).replace(/^ال(?=..)/, '')[0], name = (s: Show) => norm(s.ar).replace(/^ال(?=..)/, '');
export function All({ shows, params }: { shows: Show[]; params: URLSearchParams }) {
  const f = Object.fromEntries(params) as Filters, any = Object.values(f).some(Boolean), list = shows.filter(s => matches(s, f)).sort((a, b) => name(a).localeCompare(name(b), 'ar')), first = new Map<string, string>();
  for (const s of list) if (!first.has(letter(s))) first.set(letter(s), s.id);
  // معلومة ناقصة ما تعني إن العمل مو موجود، فنقولها
  const lost = LOOSE.filter(k => f[k]).map(k => [FACETS.find(x => x.key === k)!, shows.filter(s => matches(s, { ...f, [k]: undefined }) && !FACETS.find(x => x.key === k)!.of(s).length).length] as const).filter(x => x[1]);
  return <div class="page"><header class="head"><h1>{works(list.length)}</h1>{any && <a class="btn" href="#/all">امسح الفلاتر</a>}</header>
    <Chips shows={shows} f={f} go={n => { history.replaceState(null, '', query(n)); dispatchEvent(new HashChangeEvent('hashchange')); }} />
    {lost.map(([x, n]) => <p class="about" key={x.key}>{works(n)} ما ظهرت هنا، لأن معلومة «{x.label}» ناقصة عندنا.</p>)}
    {!STAGE && !any && first.size > 5 && <div class="facet letters" data-row><span>الحرف</span><div>{[...first].map(([l, id]) => <button class="chip" key={l} onClick={() => jump(document.querySelector(`.grid a[href="#/show/${id}"]`))}>{l}</button>)}</div></div>}
    {STAGE ? <Long list={list} cls="grid">{s => <ShowCard key={s.id} s={s} />}</Long> : <div class="grid">{list.map(s => <ShowCard key={s.id} s={s} />)}</div>}</div>;
}

export function ShowPage({ s, shows, themes, scenes, songs, who = [] }: { s: Show; shows: Show[]; who?: Who[]; themes: Show; scenes: Show; songs: Show }) {
  const tunes = [...themes.episodes, ...songs.episodes].filter(e => e.show === s.id);
  const clips = scenesOf(scenes, s);
  const p = me()!, [lang, setLang] = useState(langs(s).includes(p.lang) ? p.lang : langs(s)[0]), [sure, setSure] = useState(false);
  const fav = p.favs.includes(s.id), list = s.episodes.filter(e => e.v.some(v => v.l === lang)), parts = seasons({ ...s, episodes: list }), song = themes.episodes.find(e => e.v[0].id === s.theme), all = s.gap?.w ? [...parts, ...s.gap.w].sort((a, b) => a - b) : parts, many = all.length > 1;
  const fact = (k: Facet, v?: string) => v && <a href={query({ [k]: v })}>{v}</a>;
  const go = (x: number) => { const h = document.getElementById(`part-${x}`); h?.scrollIntoView({ block: 'start' }); h?.nextElementSibling?.querySelector('a')?.focus({ preventScroll: true }); };
  return <><section class="hero"><Scene pic={cover(s)} /><div class="say"><h1>{s.ar}</h1>{s.en && <p class="latin" dir="ltr">{s.en}</p>}
      <div class="facts" data-row>{s.year && <span>{s.year}</span>}{!s.own && s.genres.map(g => fact('genre', g))}{s.country?.split('، ').map(c => fact('country', c))}{!STAGE && fact('studio', s.studio)}{!STAGE && fact('age', s.age)}</div>
      <State s={s} />
      {s.about && <p class="about">{s.about}{s.ref && <> <a href={s.ref} target="_blank" rel="noopener">المصدر: ويكيبيديا</a></>}</p>}
      {STAGE && <Credits s={s} />}
      <div class="row" data-row><PlayLink s={s} start />{(s.gap?.m || s.gap?.w) && <button class="btn" onClick={() => jump(document.querySelector('.ep.lost,.btn.lost'))}><Icon i="hole" />شوف الناقص</button>}{s.full?.map(e => <FullLink key={e.n} s={s} e={e} />)}{song && <a class="btn" href={watch(themes, song)}><Icon i="note" />التتر</a>}<button class="btn" aria-pressed={fav} onClick={() => toggleFav(s.id)}><Icon i="heart" />{fav ? 'في مفضلتك' : 'أضف للمفضلة'}</button>{!s.own && !isTV() && <Send s={s} />}</div></div></section>
    <div class="lift page">{list.some(away) && <p class="about">{list.every(away) ? only(s) ? 'فيديوهات هذا العمل' : `حلقات ${W.thisOne}` : `${episodes(list.filter(away).length)} من ${W.thisOne}`} تنفتح في يوتيوب، لأن صاحبها ما يسمح بتشغيلها خارجه. ونحفظ لك وين وصلت.</p>}{who.length > 0 && <Rail title="ادخل على الشخصية مباشرة">{who.map(w => <WhoCard key={w.id} w={w} />)}</Rail>}<div class="picks">{langs(s).length > 1 && <div class="facet" data-row><span>الدبلجة</span><div>{langs(s).map(l => <button class="chip" key={l} aria-pressed={l === lang} onClick={() => { setLang(l); update(() => ({ lang: l })); }}>{LANGS[l] ?? l}</button>)}</div></div>}
        {many && <div class="facet" data-row><span>{W.parts}</span><div>{all.map(x => <button class="chip" key={x} onClick={() => go(x)}>{part(x)}{s.gap?.w?.includes(x) ? <small>غير موجود</small> : lostIn(s.gap, x).length > 0 && <small>ناقص {lostIn(s.gap, x).length}</small>}</button>)}</div></div>}</div>
      {!(STAGE && s.episodes.length === 1) && all.map(x => { const eps = list.filter(e => e.s === x), lost = lostIn(s.gap, x); if (!eps.length) return <section key={x}><h2 id={`part-${x}`}>{part(x)}، غير موجود</h2>{!p.kids && <a class="btn lost" href={hunt(s, x)} target="_blank" rel="noopener"><Icon i="search" />ابحث عنه في يوتيوب</a>}</section>;
        return <section key={x}><h2 id={`part-${x}`}>{only(s) ? W.whole : <>{many ? `${part(x)}، ` : ''}{episodes(eps.length)}{lost.length > 0 && <small>ناقص {episodes(lost.length)}</small>}</>}</h2>{eps.length > 60 && <div class="facet" data-row><span>اقفز إلى</span><div>{Array.from({ length: Math.ceil(eps.length / 50) }, (_, i) => eps.slice(i * 50, i * 50 + 50)).map(g => <button class="chip" key={g[0].n} onClick={() => jump(document.querySelector(`.grid a[href="${watch(s, g[0])}"]`))}>{g[0].n} إلى {g[g.length - 1].n}</button>)}</div></div>}<div class="grid">{lost.length ? [...eps, ...lost].sort((a, b) => num(a) - num(b)).map(e => typeof e === 'number' ? <LostCard key={`${x}-${e}`} s={s} x={x} n={e} /> : <EpisodeCard key={`${e.s}/${e.n}`} s={s} e={e} lang={lang} />) : eps.map(e => <EpisodeCard key={`${e.s}/${e.n}`} s={s} e={e} lang={lang} />)}</div></section>; })}
      {(tunes.length > 1 || tunes.some(e => e.reel === 'songs')) && <Rail title="تتراته وأغانيه">{tunes.map(e => <ThemeCard key={`${e.reel}${e.n}`} e={e} />)}</Rail>}
      {clips.length > 0 && <Rail title="مشاهد">{clips.map(e => <ThemeCard key={e.n} e={e} />)}</Rail>}
      {!!s.cast?.length && <><h2>{W.cast}{s.dubStudio ? `، ${s.dubStudio}` : ''}</h2><div class="people">{s.cast.map(c => <Person key={c.role + c.actor} name={c.actor} note={c.role} />)}</div></>}{STAGE && <Like s={s} shows={shows} />}
      {s.own && !p.kids && <div class="row end"><button class="btn" onClick={() => flipOwn(s.id)}>اعكس ترتيب الحلقات</button><button class="btn" onClick={() => { if (sure) { location.hash = '#/'; removeOwn(s.id); } else setSure(true); }}>{sure ? 'متأكد؟ اضغط للحذف' : 'احذف هذا الكرتون'}</button></div>}</div></>;
}

export const Person = ({ name, note, href }: { name: string; note?: string; href?: string }) => <a class="person" href={href ?? `#/voice/${encodeURIComponent(name)}`}><b>{name}</b>{note && <small>{note}</small>}</a>;
export const people = (shows: Show[]) => { const m = new Map<string, { role: string; show: Show }[]>(); for (const s of shows) for (const c of s.cast ?? []) m.set(c.actor, [...(m.get(c.actor) ?? []), { role: c.role, show: s }]); return [...m].sort((a, b) => new Set(b[1].map(x => x.show)).size - new Set(a[1].map(x => x.show)).size || a[0].localeCompare(b[0], 'ar')); };
export function Voices({ shows }: { shows: Show[] }) {
  return <div class="page"><header class="head"><h1>{__APP__.people}</h1></header><p class="about">{W.peopleSay}</p>
    <div class="people">{people(shows).map(([n, r]) => <Person key={n} name={n} note={r.slice(0, 2).map(x => x.role).join('، ')} />)}</div></div>;
}
export function Voice({ shows, name }: { shows: Show[]; name: string }) {
  const roles = people(shows).find(x => x[0] === name)?.[1] ?? [], list = [...new Set(roles.map(r => r.show))];
  return <div class="page"><header class="head"><h1>{name}</h1><p>{works(list.length)}</p></header>{list.map(s => <section class="credit" key={s.id}><ShowCard s={s} /><ul>{roles.filter(r => r.show === s).map(r => <li key={r.role}>{r.role}</li>)}</ul></section>)}</div>;
}

export function Search({ cat, shows, shelves, themes, scenes, songs: tunes, params }: { cat: Catalog; shelves: Shelf[]; themes: Show; scenes: Show; songs: Show; shows: Show[]; params: URLSearchParams }) {
  const [q, setQ] = useState(params.get('q') ?? ''), mine = me()!.moments, [tick, again] = useState(0), r = useMemo(() => search(cat, shows, q, mine), [q, shows, tick]), used = Object.values(r.filters);
  const type = (v: string) => { setQ(v); history.replaceState(null, '', `#/search?q=${encodeURIComponent(v)}`); };
  const bare = norm(q).replace(/(^| )(ال)?(تتر|تترات|شاره|شارات|اغنيه|اغاني)( |$)/g, ' ').trim(), songs = norm(q) ? themes.episodes.filter(e => bare ? score(bare, norm(e.t.ar)) >= 2 : /تتر|شار/.test(norm(q))).slice(0, 16) : [];
  const air = norm(q) ? tunes.episodes.filter(e => bare ? score(bare, norm(`${e.t.ar} ${e.of}`)) >= 2 : /[اغ]غن|اغاني/.test(norm(q))).slice(0, 24) : [];
  const say = norm(q).replace(/(^| )(ال)?(مشهد|مشاهد|لحظه|لحظات)( |$)/g, ' ').trim(), clips = norm(q) ? scenes.episodes.filter(e => say ? score(say, norm(`${e.t.ar} ${e.of}`)) >= 2 : true).slice(0, 24) : [];
  const doors = norm(q).length > 2 ? fill(shelves, shows).filter(x => score(norm(q), norm(x.t)) >= 2) : [];
  // «باب الحارة 12»: نقرأ حلقات أقرب عملين عشان نوصل للحلقة نفسها
  useEffect(() => { if (!/\d/.test(norm(q))) return; const l = search(cat, shows, norm(q).replace(/\d+/g, '').trim()).shows.slice(0, 2).filter(s => s.more); if (l.length) { let on = true; Promise.all(l.map(fetchAll)).then(() => on && again(n => n + 1), () => {}); return () => { on = false; }; } }, [q]);
  const nothing = norm(q) && !doors.length && !songs.length && !air.length && !clips.length && !r.shows.length && !r.episodes.length && !r.people.length && !r.roles.length && !r.moments.length;
  const field = isTV() ? <Field value={q} on={type} hint={W.searchTv} /> : <label class="search"><Icon i="search" /><input data-start type="search" value={q} onInput={e => type(e.currentTarget.value)} placeholder={W.searchHint} aria-label="ابحث" enterkeyhint="search" /></label>;
  // «توم سوير 12» يبغى حلقة، وغيرها يبغى العمل نفسه
  const chars = norm(q).length > 1 ? (cat.who ?? []).filter(w => score(norm(q), norm(`${w.name} ${shows.find(s => s.id === w.show)?.ar ?? ''}`)) >= 2) : [];
  const numbered = /\d/.test(norm(q)), tops = isTV() && r.shows.length > 0 && <Rail title={works(r.shows.length)}>{r.shows.slice(0, 30).map(s => <ShowCard key={s.id} s={s} />)}</Rail>;
  return <div class={`page ${isTV() ? 'seek' : ''}`}>{field}<div class="finds">
    {!norm(q) && <>{isTV() && <PhoneBox small />}<div class="tries" data-row>{W.tries.map(t => <button class="chip" key={t} onClick={() => type(t)}>{t}</button>)}</div></>}
    {used.length > 0 && <p class="about">فهمت: {used.join(' + ')}</p>}{nothing && <div class="empty"><p>ما لقينا «{q}». جرّب كلمة أقصر، أو تصفّح بالفلاتر.</p><div class="row" data-row><a class="btn" href="#/explore">استكشف</a>{!me()!.kids && <a class="btn" href={ask()}>ارسل لنا قناته</a>}</div></div>}
    {chars.length > 0 && <Rail title="شخصيات">{chars.slice(0, 20).map(w => <WhoCard key={w.id} w={w} of={shows.find(s => s.id === w.show)?.ar} />)}</Rail>}
    {doors.length > 0 && <div class="doors">{doors.map(x => <Door key={x.id} x={x} />)}</div>}
    {!numbered && tops}
    {r.moments.length > 0 && <Rail title="لحظات">{r.moments.map(m => <MomentCard key={m.show + m.n + m.at} m={m} shows={shows} />)}</Rail>}
    {r.episodes.length > 0 && <Rail title="حلقات">{r.episodes.map(x => <EpisodeCard key={x.show.id + x.ep.s + x.ep.n} s={x.show} e={x.ep} named />)}</Rail>}
    {numbered && tops}
    {air.length > 0 && <Rail title="أغاني">{air.map(e => <ThemeCard key={e.n} e={e} />)}</Rail>}
    {songs.length > 0 && <Rail title="تترات">{songs.map(e => <ThemeCard key={e.n} e={e} />)}</Rail>}
    {clips.length > 0 && <Rail title="مشاهد">{clips.map(e => <ThemeCard key={e.n} e={e} />)}</Rail>}
    {r.roles.length > 0 && <><h2>{chars.length ? 'أدوار' : 'شخصيات'}</h2><div class="people">{r.roles.map(x => <Person key={x.show.id + x.role} name={x.role} note={`${x.show.ar}، ${STAGE ? x.actor : `بصوت ${x.actor}`}`} href={`#/show/${x.show.id}`} />)}</div></>}
    {r.people.length > 0 && <><h2>{__APP__.people}</h2><div class="people">{r.people.map(n => <Person key={n} name={n} />)}</div></>}
    {!isTV() && r.shows.length > 0 && <><h2>{works(r.shows.length)}</h2>{STAGE ? <Long list={r.shows} cls="grid">{s => <ShowCard key={s.id} s={s} />}</Long> : <div class="grid">{r.shows.map(s => <ShowCard key={s.id} s={s} />)}</div>}</>}</div></div>;
}
export const MomentCard = ({ m, shows }: { m: { show: string; s: number; n: number; at: number; text: string }; shows: Show[] }) => { const s = shows.find(x => x.id === m.show); return s ? <a class="moment" href={`#/watch/${m.show}/${m.s}/${m.n}?t=${m.at}`}><b>{m.text}</b><small>{s.ar}، {m.s === 0 ? label(s, find(s, m) ?? s.episodes[0]) : `الحلقة ${m.n}`}، {clock(m.at)}</small></a> : null; };

export function Mine({ shows }: { shows: Show[] }) {
  const p = me()!, favs = p.favs.map(id => shows.find(s => s.id === id)!).filter(Boolean);
  return <div class="page"><header class="who"><Avatar p={p} /><div><h1>{p.name}</h1><button class="btn" onClick={leave}>بدّل الحساب</button></div></header>
    {isTV() && !p.kids && <Outside />}
    <h2>المفضلة</h2>{favs.length ? <div class="grid">{favs.map(s => <ShowCard key={s.id} s={s} />)}</div> : <Empty href="#/explore" label={W.browse}>{W.noFavs}</Empty>}
    <h2>لحظاتك</h2>{p.moments.length ? <div class="list">{p.moments.map(m => <div class="line" key={m.show + m.n + m.at} data-row><MomentCard m={m} shows={shows} /><button class="btn" onClick={() => update(x => ({ moments: x.moments.filter(y => y !== m) }))}>احذف</button></div>)}</div> : <p class="about">وأنت تشاهد، اضغط «احفظ اللحظة» واكتب وش صار. بعدها تلقاها بالبحث.</p>}
    {!p.kids && get().own.length > 0 && <Share />}{!p.kids && <Pin />}<Latest shows={shows} />{!p.kids && <FamilyBox />}{!p.kids && <section class="latest"><h2>{W.missing}</h2><p class="about">{W.missingSay}</p><a class="btn" href={ask()}>ارسل قناة</a></section>}<footer class="credits"><p>برمجة <a href={__APP__.github} target="_blank" rel="noopener">{__APP__.developer}</a></p><p>{__APP__.name} {__APP__.version}. مشروع غير رسمي. الفيديوهات من مشغّل يوتيوب ومن قنواتها هناك. معلومات الأعمال من ويكيبيديا، برخصة CC BY-SA.</p>{__APP__.features.channels && !isTV() && <p><a href="./channels/">قنوات اليوتيوب اللي أخذنا منها</a></p>}<a href={__APP__.repo} target="_blank" rel="noopener">الكود على GitHub</a></footer></div>;
}
function Pin() { const [v, setV] = useState(get().pin); return <section class="pin"><h2>رمز الوالدين</h2><p class="about">يُطلب لدخول حسابات الكبار إذا عندك حساب طفل، وللخروج من حساب الطفل. اتركه فاضيًا لإلغائه.</p><input inputMode="numeric" maxLength={4} value={v} aria-label="رمز من أربعة أرقام" onInput={e => { const x = e.currentTarget.value.replace(/\D/g, ''); setV(x); if (x.length === 4 || !x) set({ pin: x }); }} />{v.length > 0 && v.length < 4 && <small>أربعة أرقام</small>}</section>; }
/** انكتب الرمز توّه، فما نسأله مرتين. ويرجع يُطلب لما يدخل طفل أو ينفتح التطبيق من جديد */
let passed = false;
const guarded = () => { const s = get(); return !!s.pin && !passed && s.profiles.some(p => p.kids); };
export function leave() { const s = get(); if (me()?.kids && s.pin) { location.hash = '#/unlock'; return; } set({ current: null }); location.hash = '#/'; }
export function Unlock({ then, back }: { then?: () => void; back?: () => void }) {
  const [v, setV] = useState(''), [sum, setSum] = useState<[number, number] | null>(null), want = sum ? String(sum[0] * sum[1]) : get().pin, max = want.length, wrong = v.length === max && v !== want;
  const type = (x: string) => { setV(x); if (x !== want) return; passed = true; if (sum) set({ pin: '' }); if (then) then(); else { set({ current: null }); location.hash = '#/'; } };
  // نسي الرمز: سؤال يعرفه الكبير، وبعده يتلغى الرمز
  const lost = () => { const r = (a: number, n: number) => a + Math.floor(Math.random() * n); setV(''); setSum([r(13, 7), r(6, 4)]); };
  return <div class={`gate ${isTV() ? 'pinned' : ''}`}><h1>{sum ? <>كم {sum[0]} في {sum[1]}؟</> : 'رمز الوالدين'}</h1>{sum && <p>جاوب، ونلغي الرمز. وتقدر تحط غيره من «مكتبتي».</p>}{isTV() ? <Field key={max} digits secret={!sum} max={max} value={v} on={type} hint={sum ? 'الجواب' : 'أربعة أرقام'} /> : <input data-start class="code" inputMode="numeric" maxLength={max} value={v} aria-label={sum ? 'الجواب' : 'رمز الوالدين'} onInput={e => type(e.currentTarget.value.replace(/\D/g, ''))} />}{wrong && <p role="alert">{sum ? 'الجواب غير صحيح' : 'الرمز غير صحيح'}</p>}{isTV() && !sum && <PhoneBox small secret />}
    <div class="row" data-row>{back ? <button class="btn" onClick={back}>ارجع</button> : <a class="btn" href="#/">ارجع</a>}{!sum && <button class="btn" onClick={lost}>نسيت الرمز</button>}</div></div>;
}

/** روابط يوصل بها الناس من برا، فما نضيّعها بعد اختيار الحساب */
const DIRECT = /^#\/(import|show|watch)\b/;
export function Profiles({ pic }: { pic: string }) {
  const s = get(), [adding, setAdding] = useState(!s.profiles.length), [name, setName] = useState(isTV() && !s.profiles.length ? 'البيت' : ''), [face, setFace] = useState(s.profiles.length % 8), [kids, setKids] = useState(false);
  const [ask, setAsk] = useState<Profile | 'new' | null>(null), go = (p: Profile) => { if (p.kids) passed = false; set({ current: p.id }); if (!DIRECT.test(location.hash)) location.hash = '#/'; }, enter = (p: Profile) => p.kids || !guarded() ? go(p) : setAsk(p), fresh = () => guarded() ? setAsk('new') : setAdding(true);
  if (ask) return <Unlock then={() => { const p = ask; setAsk(null); p === 'new' ? setAdding(true) : go(p); }} back={() => setAsk(null)} />;
  if (!adding) return <div class="gate"><Scene pic={pic} /><h1>مين يشاهد؟</h1><div class="faces" data-row>{s.profiles.map((p, i) => <button key={p.id} class="who-btn" {...(i ? {} : { 'data-start': true })} onClick={() => enter(p)}><Avatar p={p} /><b>{p.name}</b>{p.kids && <small>أطفال</small>}</button>)}
    {s.profiles.length < 8 && <button class="who-btn" onClick={fresh}><span class="ava plus">+</span><b>حساب جديد</b></button>}</div></div>;
  return <form class={`gate ${isTV() ? 'typed' : ''}`} onSubmit={e => { e.preventDefault(); if (name.trim()) { addProfile(name.trim(), face, kids); if (!DIRECT.test(location.hash)) location.hash = '#/'; } }}><Scene pic={pic} /><h1>{s.profiles.length ? 'حساب جديد' : __APP__.name}</h1><p>{s.profiles.length ? W.perks : W.welcome}</p>
    {isTV() ? <Field value={name} on={setName} max={14} hint="اسمك" /> : <input data-start value={name} maxLength={14} placeholder="اسمك" aria-label="اسمك" onInput={e => setName(e.currentTarget.value)} />}
    <div class="row" data-row><button type="button" class="chip" aria-pressed={!kids} onClick={() => setKids(false)}>حساب كبير</button><button type="button" class="chip" aria-pressed={kids} onClick={() => setKids(true)}>حساب طفل</button></div>
    {kids && <div class="faces pick" data-row>{Array.from({ length: 8 }, (_, i) => <button type="button" key={i} aria-pressed={i === face} aria-label={`شخصية ${i + 1}`} onClick={() => setFace(i)}><Face n={i} /></button>)}</div>}
    <div class="row"><button class="btn main" {...(isTV() && name ? { 'data-start': 'first' } : {})} disabled={!name.trim()}>ابدأ</button>{s.profiles.length > 0 && <button type="button" class="btn" onClick={() => setAdding(false)}>إلغاء</button>}</div></form>;
}

/** رابط الصفحة المستقلة للكرتون، تطلع صورته واسمه لما ينرسل */
function Send({ s }: { s: Show }) {
  const [ok, setOk] = useState(false), url = new URL(`./show/${s.id}/`, location.href.split('#')[0]).href;
  const go = async () => { try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: s.ar, text: `${W.remember} ${s.ar}؟`, url }); else { await navigator.clipboard.writeText(url); setOk(true); setTimeout(() => setOk(false), 2500); } } catch { /* قفل نافذة المشاركة */ } };
  return <button class="btn" onClick={go}>{ok ? 'نسخنا الرابط' : 'شاركه'}</button>;
}
function Outside() {
  const on = !!get().outside;
  return <section class="latest first"><h2>عندك يوتيوب مدفوع؟</h2><p class="about">كل حلقة تفتح مباشرة في تطبيق يوتيوب بحسابك وبدون إعلانات. ارجع بزر الرجوع، ونحفظ لك وين وصلت تقريبًا.</p>
    <button class="btn switch" role="switch" aria-checked={on} onClick={() => set({ outside: !on })}><i />شغّل الحلقات في تطبيق يوتيوب<small>{on ? 'مفتوح' : 'مقفول'}</small></button></section>;
}
/** التلفاز يعرض مربعًا للجوال، وغيره يروح لصفحة الإرسال مباشرة */
export function Suggest() {
  useEffect(() => { if (!isTV()) location.replace('./send/'); }, []); if (!isTV()) return null;
  return <div class="page ask"><div><h1>{W.missing}</h1><p class="about">وجّه كاميرا جوالك على المربع، والصق رابط القناة أو القائمة اللي فيها الحلقات. نراجعها ونضيفها للكل، وتوصلك هنا بدون تحديث.</p><p class="about" dir="ltr">{__APP__.url?.replace('https://', '')}send</p><button class="btn main" data-start onClick={() => (window as any).fonoonBack()}>تمام</button></div><img src="./ask.svg" alt="رمز يفتح صفحة إرسال القنوات في الجوال" /></div>;
}
const ask = () => isTV() ? '#/suggest' : './send/';
export function Add() {
  const [name, setName] = useState(''), [url, setUrl] = useState(''), [small, setSmall] = useState(false), [busy, setBusy] = useState(false), [bad, setBad] = useState('');
  const go = async (e: Event) => {
    e.preventDefault(); const { list, id } = parse(url); if (!list && !id) return setBad('هذا مو رابط يوتيوب. انسخ رابط القائمة أو الفيديو وجرّب.');
    setBusy(true); setBad('');
    try { const ids = list ? await readList(list) : [id!]; location.hash = `#/show/${addOwn(name.trim(), small, ids)}`; } catch { setBad('ما قدرنا نقرأ القائمة. تأكد إنها عامة ومو خاصة.'); setBusy(false); }
  };
  return <form class="page add" onSubmit={go}><h1>أضف كرتونك</h1><p class="about">الصق رابط قائمة من يوتيوب، وتصير كرتون كامل عندك بحلقاته. ينحفظ على هذا الجهاز فقط. تبغاه يظهر للكل؟ <a href={ask()}>ارسل لنا القناة</a>.</p>
    <label>اسم الكرتون<input data-start value={name} maxLength={40} placeholder="مثلًا: مغامرات سندباد" onInput={e => setName(e.currentTarget.value)} /></label>
    <label>رابط القائمة أو الفيديو<input dir="ltr" inputMode="url" value={url} placeholder="https://youtube.com/playlist?list=..." onInput={e => { setUrl(e.currentTarget.value); setBad(''); }} /></label>
    <div class="row" data-row><button type="button" class="chip" aria-pressed={!small} onClick={() => setSmall(false)}>للكبار</button><button type="button" class="chip" aria-pressed={small} onClick={() => setSmall(true)}>للصغار</button></div>
    {bad && <p class="note" role="alert">{bad}</p>}<div class="row"><button class="btn main" disabled={busy || !name.trim() || !url.trim()}>{busy ? 'نقرأ الحلقات' : 'أضف الكرتون'}</button><a class="btn" href="#/">إلغاء</a></div></form>;
}

/** يعرض محتوى الرابط ولا يضيف شيئًا إلا بضغطة */
export function Import({ raw }: { raw: string }) {
  const list = useMemo(() => readPack(raw), [raw]); useEffect(() => { document.querySelector<HTMLElement>('[data-start]')?.focus(); }, []);
  if (!list.length) return <div class="page"><Empty href="#/" label="الرئيسية">هذا الرابط ما فيه كرتون نقدر نقرأه.</Empty></div>;
  return <div class="page"><header class="head"><h1>{works(list.length)} للإضافة</h1><button class="btn main" data-start onClick={() => { addPack(list); update(() => ({ side: 'big' })); location.hash = '#/'; }}>أضفها كلها</button></header><p class="about">تنضاف لهذا الجهاز فقط، وتقدر تحذف أي واحد منها بعدين.</p>
    <ul class="import">{list.map(o => <li key={o.name}><b>{o.name}</b><small>{episodes(o.videos.length)}</small></li>)}</ul></div>;
}
function Latest({ shows }: { shows: Show[] }) {
  const [say, setSay] = useState(''), [busy, setBusy] = useState(false), all = shows.filter(s => !s.own);
  useEffect(() => { if (justUpdated()) setSay('تم، هذي آخر نسخة.'); }, []);
  const go = () => { setBusy(true); setSay(''); latest().catch(() => { setBusy(false); setSay('ما قدرنا نحدّث. تأكد من الإنترنت وجرّب مرة ثانية.'); }); };
  return <section class="latest"><h2>تحديث المحتوى</h2><p class="about">عندك الآن {works(all.length)}{!STAGE && <> و{episodes(all.reduce((n, s) => n + s.episodes.length, 0))}</>}. حساباتك ومفضلتك تبقى مثل ما هي.</p><button class="btn" disabled={busy} onClick={go}>{busy ? 'نحدّث' : 'حدّث المحتوى'}</button><p role="status">{say}</p></section>;
}
function Share() { const [ok, setOk] = useState(''); return <section><h2>انقل إضافاتك لجهاز ثاني</h2><p class="about">انسخ الرابط وافتحه على الجهاز الثاني، ثم اضغط «أضفها كلها».</p><button class="btn" onClick={() => navigator.clipboard.writeText(`${location.origin}${location.pathname}#/import/${makePack(get().own)}`).then(() => setOk('انسخ'), () => setOk('ما قدرنا ننسخ من هذا الجهاز'))}>{ok === 'انسخ' ? 'انتسخ الرابط' : ok || 'انسخ الرابط'}</button></section>; }
