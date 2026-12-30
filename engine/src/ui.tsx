import type { Clip, Episode, Shelf, Show, Theme, Who, Video } from './types';
import { Icon, Still } from './paper';
import { clock, count, episodes, long } from './text';
import { done, epKey, me } from './store';
import { langs } from './search';
import { STAGE, W } from './words';
import { lostIn, searchUrl, state } from './gap';
export const works = (n: number) => { const [one, two, few, many, hundred] = W.works, r = n % 100; return n === 1 ? one : n === 2 ? two : `${n} ${r >= 3 && r <= 10 ? few : r > 10 ? many : hundred}`; };
export const video = (e: Episode, lang: string) => e.v.find(v => v.l === lang) ?? e.v.find(v => v.l === 'ar') ?? e.v[0];
export const watch = (s: Show, e: Episode, extra = '') => `#/watch/${s.id}/${e.s}/${e.n}${extra}`;
/** صاحب الفيديو قفل تشغيله خارج يوتيوب */
export const away = (e: Episode) => e.v.every(v => v.x);
/** مقطع فيه العمل كامل، مو حلقة */
export const isFull = (e: Episode) => e.s === 0;
export const siblings = (s: Show, e: Episode) => isFull(e) ? s.full ?? s.episodes : s.episodes;
export const only = (s: Show) => isFull(s.episodes[0]);
export const label = (s: Show, e: Episode) => !isFull(e) ? `الحلقة ${e.n}` : e.t.ar ? `${W.whole}، ${e.t.ar}` : siblings(s, e).length > 1 ? (STAGE ? `الجزء ${e.n}` : `${W.whole}، الجزء ${e.n}`) : W.whole;
export const find = (s: Show, x: { s: number; n: number }) => (x.s === 0 && s.full ? s.full : s.episodes).find(e => e.s === x.s && e.n === x.n);
export const epName = (s: Show, e: Episode, lang = 'ar') => isFull(e) ? label(s, e) : e.t[lang] ?? e.t.ar ?? `الحلقة ${e.n}`;
export const seasons = (s: Show) => [...new Set(s.episodes.map(e => e.s))];
/** أقرب لقطة جاهزة لحلقة داخل فيديو أطول: من ربعه الأول أو الأخير */
const third = (v: Video) => v.to ? v.from ? 3 : 1 : undefined;
export const cover = (s: Show) => { if (s.pic) return s.pic; const own = s.episodes.filter(e => e.v.some(v => v.l === 'ar')), list = own.length ? own : s.episodes; return video(list[Math.min(2, list.length - 1)], 'ar').id; };
/** وين وصل المشاهد في العمل. eps: في الحلقات فقط */
export function resume(s: Show, eps = false): Episode {
  const seen = Object.values(me()?.seen ?? {}).filter(p => p.show === s.id && !(eps && s.full && p.s === 0)).sort((a, b) => b.when - a.when)[0];
  if (!seen) return s.episodes[0];
  const list = seen.s === 0 && s.full ? s.full : s.episodes, i = list.findIndex(e => e.s === seen.s && e.n === seen.n);
  return list[done(seen) ? Math.min(i + 1, list.length - 1) : i] ?? s.episodes[0];
}
export const parts = (n: number) => n === 2 ? W.partN[0] : n <= 10 ? `${n} ${W.partN[1]}` : `${n} ${W.partN[2]}`;
/** اسم الموسم: رقمه، أو سنته، أو «حلقات متفرقة» */
export const LOOSE = 900, part = (s: number) => s === LOOSE ? 'حلقات متفرقة' : s === LOOSE + 1 ? 'بدون سنة' : s >= 1000 ? `سنة ${s}` : `${W.part} ${s}`;
export const meta = (s: Show) => [s.year, only(s) ? `${W.wholeIn || (STAGE ? '' : 'كامل، ')}${long(s.episodes.reduce((a, e) => a + e.v[0].d, 0))}` : `${(s.parts ?? 0) > 1 ? `${parts(s.parts!)}، ` : ''}${episodes(s.n ?? s.episodes.length)}`, langs(s).length > 1 ? `${langs(s).length} لغات` : ''].filter(Boolean).join('، ');
export const ShowCard = ({ s, start }: { s: Show; start?: boolean }) => <a class="card" href={`#/show/${s.id}`} {...(start ? { 'data-start': true } : {})}><span class="pic"><Still id={cover(s)} /></span><b>{s.ar}</b><small>{meta(s)}</small></a>;
export function EpisodeCard({ s, e, lang = 'ar', named }: { s: Show; e: Episode; lang?: string; named?: boolean }) {
  const p = me()?.seen[epKey(s.id, e.s, e.n)], many = seasons(s).length > 1;
  return <a class={`ep ${done(p) ? 'done' : ''}`} href={watch(s, e)}><span class="pic"><Still id={video(e, lang).id} at={third(video(e, lang))} />{p && p.dur > 0 && <i class="bar" style={{ '--p': p.at / p.dur }} />}</span>
    <b>{named ? s.ar : epName(s, e, lang)}</b><small>{isFull(e) ? named ? label(s, e) : long(video(e, lang).d) : <>{many && named ? `${part(e.s)}، ` : ''}{e.s >= LOOSE && (e.t[lang] || e.t.ar) ? long(video(e, lang).d) : named || e.t[lang] || e.t.ar ? `الحلقة ${e.n}` : ''}</>}{done(p) ? ' شاهدتها' : ''}{away(e) ? <span class="away">في يوتيوب</span> : ''}</small></a>;
}
export const Rail = ({ title, children, href }: { title: string; children: any; href?: string }) => <section class="rail"><h2>{href ? <a href={href}>{title}</a> : title}</h2><div class="track" data-row>{children}</div></section>;
/** رفوف فيها أعمال فعلًا، وأعمال كل رف بترتيبه */
export const fill = (shelves: Shelf[], shows: Show[]) => shelves.map(x => ({ ...x, list: [...x.shows, ...(x.also ?? [])].flatMap(id => shows.find(s => s.id === id) ?? []) })).filter(x => x.list.length);
export type Full = ReturnType<typeof fill>[number];
export const Door = ({ x, start }: { x: Full; start?: boolean }) => <a class="door" href={`#/shelf/${x.id}`} {...(start ? { 'data-start': true } : {})}><Still id={cover(x.list.find(s => s.id === x.face) ?? x.list[0])} /><span><b>{x.t}</b><small>{works(x.list.length)}</small></span></a>;
export const More = ({ href, n }: { href: string; n: number }) => <a class="more" href={href}><b>الكل</b><small>{works(n)}</small></a>;
export const Empty = ({ children, href, label }: { children: any; href: string; label: string }) => <div class="empty"><p>{children}</p><a class="btn" href={href}>{label}</a></div>;
/** زر العمل كاملًا، ويكمّل من نفس الدقيقة */
export const FullLink = ({ s, e, main, start }: { s: Show; e: Episode; main?: boolean; start?: boolean }) => { const p = me()?.seen[epKey(s.id, e.s, e.n)], on = p && !done(p); return <a class={`btn ${main ? 'main' : ''}`} href={watch(s, e)} {...(start ? { 'data-start': true } : {})}><Icon i="play" />{on ? `كمّل ${label(s, e)} من ${clock(p.at)}` : `شاهد ${label(s, e)}`}</a>; };
export const PlayLink = ({ s, start }: { s: Show; start?: boolean }) => { if (only(s)) return <>{s.episodes.map((e, i) => <FullLink key={e.n} s={s} e={e} main={!i} start={start && !i} />)}</>; const e = resume(s, true), fresh = !Object.values(me()?.seen ?? {}).some(p => p.show === s.id && p.s > 0); return <a class="btn main" href={watch(s, e)} {...(start ? { 'data-start': true } : {})}><Icon i="play" />{fresh ? lostIn(s.gap, e.s).includes(1) ? `ابدأ من الحلقة ${e.n}` : 'ابدأ المشاهدة' : `كمّل ${seasons(s).length > 1 ? `${part(e.s)}، ` : ''}الحلقة ${e.n}`}</a>; };

export const Back = () => <button class="btn back" onClick={() => (window as any).fonoonBack()}><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>رجوع</button>;
/** كل التترات كعمل واحد، فيشتغل عليها نفس المشغّل والتنقل */
const reel = (id: string, ar: string, list: (Theme & Partial<Clip>)[]): Show => ({ id, ar, en: '', genres: [], age: '', colors: ['', '', ''], episodes: list.map((x, i) => ({ s: 1, n: i + 1, t: { ar: x.t }, of: x.of, show: x.show, reel: id, v: [x.id, ...(x.b ?? [])].map(id => ({ id, l: 'ar', by: '', d: x.d })) })) });
export const themeShow = (list: Theme[]) => reel('themes', 'التترات', list);
export const sceneShow = (list: Clip[]) => reel('scenes', 'المشاهد', list);
/** أغاني من وسط الحلقات، وأغاني ارتبطت بالكرتون */
export const songShow = (list: Clip[]) => reel('songs', 'الأغاني', list);
export const isReel = (id: string) => id === 'themes' || id === 'scenes' || id === 'songs' || id.startsWith('who-');
/** حلقات الشخصية أولًا ثم مقاطعها، كلها تشتغل ورا بعض */
export const whoShow = (w: Who) => reel(`who-${w.id}`, w.name, [...w.eps, ...w.clips]);
export const WhoCard = ({ w, of }: { w: Who; of?: string }) => <a class="door star" href={`#/who/${w.id}`}><img src={`https://i.ytimg.com/vi/${w.pic}/mqdefault.jpg`} alt="" loading="lazy" /><span><b>{w.name}</b><small>{of ?? (w.eps.length ? episodes(w.eps.length) : count(w.clips.length, 'مقطع', 'مقطعان', 'مقاطع', 'مقطعًا').replace('واحدة', 'واحد'))}</small></span></a>;
/** مشاهد عمل معيّن، وتشمل الأعمال اللي أضافها المستخدم بنفس الاسم */
export const scenesOf = (scenes: Show, s: Show) => scenes.episodes.filter(e => e.show === s.id || (s.own && e.of && s.ar.startsWith(e.of)));
export const ThemeCard = ({ e }: { e: Episode }) => <a class="ep" href={`#/watch/${e.reel ?? 'themes'}/1/${e.n}`}><span class="pic"><Still id={e.v[0].id} /></span><b>{e.t.ar}</b>{e.of && <small>{e.of}</small>}</a>;
/** بحث يوتيوب عن حلقة أو جزء ما هو عندنا */
export const hunt = (s: Show, x: number, n?: number) => searchUrl(s.ar.replace(/\(.*?\)/g, ''), (seasons(s).length > 1 || x > 1) && x, n);
/** مكان الحلقة الناقصة بين أخواتها، والبطاقة كلها زر بحث */
export function LostCard({ s, x, n }: { s: Show; x: number; n: number }) {
  const inside = <><span class="pic"><Icon i="search" /><i>غير موجودة</i></span><b>الحلقة {n}</b></>;
  return me()?.kids ? <div class="ep lost">{inside}</div> : <a class="ep lost" href={hunt(s, x, n)} target="_blank" rel="noopener">{inside}<small>ابحث عنها في يوتيوب</small></a>;
}
/** أول شي يعرفه قبل ما يبدأ: كامل أو ناقص، وكم ووين */
export function State({ s }: { s: Show }) {
  if (!s.gap) return null; const ss = seasons(s).filter(x => x < LOOSE), t = state(s.gap, Math.max(...s.episodes.filter(e => e.s < LOOSE).map(e => e.n)), ss.length > 1 || ss[0] > 1, part, episodes);
  return <p class={`state ${t.kind}`}><Icon i={t.kind === 'full' ? 'tick' : t.kind === 'lost' ? 'hole' : 'maybe'} /><b>{t.head}</b>{t.say && <span>{t.say}</span>}</p>;
}
