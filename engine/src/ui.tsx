import type { Clip, Episode, Shelf, Show, Theme } from './types';
import { Icon, Still } from './paper';
import { count, episodes } from './text';
import { done, epKey, me } from './store';
import { langs } from './search';
export const works = (n: number) => count(n, 'عمل', 'عملان', 'أعمال', n % 100 > 10 ? 'عملًا' : 'عمل').replace('عمل واحدة', 'عمل واحد');
export const video = (e: Episode, lang: string) => e.v.find(v => v.l === lang) ?? e.v.find(v => v.l === 'ar') ?? e.v[0];
export const watch = (s: Show, e: Episode, extra = '') => `#/watch/${s.id}/${e.s}/${e.n}${extra}`;
/** صاحب الفيديو قفل تشغيله خارج يوتيوب */
export const away = (e: Episode) => e.v.every(v => v.x);
export const epName = (s: Show, e: Episode, lang = 'ar') => e.t[lang] ?? e.t.ar ?? `الحلقة ${e.n}`;
export const seasons = (s: Show) => [...new Set(s.episodes.map(e => e.s))];
export const cover = (s: Show) => { const own = s.episodes.filter(e => e.v.some(v => v.l === 'ar')), list = own.length ? own : s.episodes; return video(list[Math.min(2, list.length - 1)], 'ar').id; };
/** وين وصل المشاهد في العمل */
export function resume(s: Show): Episode {
  const seen = Object.values(me()?.seen ?? {}).filter(p => p.show === s.id).sort((a, b) => b.when - a.when)[0];
  if (!seen) return s.episodes[0];
  const i = s.episodes.findIndex(e => e.s === seen.s && e.n === seen.n);
  return s.episodes[done(seen) ? Math.min(i + 1, s.episodes.length - 1) : i] ?? s.episodes[0];
}
export const meta = (s: Show) => [s.year, episodes(s.episodes.length), langs(s).length > 1 ? `${langs(s).length} لغات` : ''].filter(Boolean).join('، ');
export const ShowCard = ({ s, start }: { s: Show; start?: boolean }) => <a class="card" href={`#/show/${s.id}`} {...(start ? { 'data-start': true } : {})}><span class="pic"><Still id={cover(s)} /></span><b>{s.ar}</b><small>{meta(s)}</small></a>;
export function EpisodeCard({ s, e, lang = 'ar', named }: { s: Show; e: Episode; lang?: string; named?: boolean }) {
  const p = me()?.seen[epKey(s.id, e.s, e.n)], many = seasons(s).length > 1;
  return <a class={`ep ${done(p) ? 'done' : ''}`} href={watch(s, e)}><span class="pic"><Still id={video(e, lang).id} />{p && p.dur > 0 && <i class="bar" style={{ '--p': p.at / p.dur }} />}</span>
    <b>{named ? s.ar : e.t[lang] ?? e.t.ar ?? `الحلقة ${e.n}`}</b><small>{many && named ? `الجزء ${e.s}، ` : ''}{named || e.t[lang] || e.t.ar ? `الحلقة ${e.n}` : ''}{done(p) ? ' شاهدتها' : ''}{away(e) ? <span class="away">في يوتيوب</span> : ''}</small></a>;
}
export const Rail = ({ title, children, href }: { title: string; children: any; href?: string }) => <section class="rail"><h2>{href ? <a href={href}>{title}</a> : title}</h2><div class="track" data-row>{children}</div></section>;
/** رفوف فيها أعمال فعلًا، وأعمال كل رف بترتيبه */
export const fill = (shelves: Shelf[], shows: Show[]) => shelves.map(x => ({ ...x, list: [...x.shows, ...(x.also ?? [])].flatMap(id => shows.find(s => s.id === id) ?? []) })).filter(x => x.list.length);
export type Full = ReturnType<typeof fill>[number];
export const Door = ({ x, start }: { x: Full; start?: boolean }) => <a class="door" href={`#/shelf/${x.id}`} {...(start ? { 'data-start': true } : {})}><Still id={cover(x.list.find(s => s.id === x.face) ?? x.list[0])} /><span><b>{x.t}</b><small>{works(x.list.length)}</small></span></a>;
export const More = ({ href, n }: { href: string; n: number }) => <a class="more" href={href}><b>الكل</b><small>{works(n)}</small></a>;
export const Empty = ({ children, href, label }: { children: any; href: string; label: string }) => <div class="empty"><p>{children}</p><a class="btn" href={href}>{label}</a></div>;
export const PlayLink = ({ s, start }: { s: Show; start?: boolean }) => { const e = resume(s), fresh = !Object.values(me()?.seen ?? {}).some(p => p.show === s.id); return <a class="btn main" href={watch(s, e)} {...(start ? { 'data-start': true } : {})}><Icon i="play" />{fresh ? 'ابدأ المشاهدة' : `كمّل الحلقة ${e.n}`}</a>; };

export const Back = () => <button class="btn back" onClick={() => (window as any).fonoonBack()}><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>رجوع</button>;
/** كل التترات كعمل واحد، فيشتغل عليها نفس المشغّل والتنقل */
const reel = (id: string, ar: string, list: (Theme & Partial<Clip>)[]): Show => ({ id, ar, en: '', genres: [], age: '', colors: ['', '', ''], episodes: list.map((x, i) => ({ s: 1, n: i + 1, t: { ar: x.t }, of: x.of, show: x.show, v: [x.id, ...(x.b ?? [])].map(id => ({ id, l: 'ar', by: '', d: x.d })) })) });
export const themeShow = (list: Theme[]) => reel('themes', 'التترات', list);
export const sceneShow = (list: Clip[]) => reel('scenes', 'المشاهد', list);
export const isReel = (id: string) => id === 'themes' || id === 'scenes';
/** مشاهد عمل معيّن، وتشمل الأعمال اللي أضافها المستخدم بنفس الاسم */
export const scenesOf = (scenes: Show, s: Show) => scenes.episodes.filter(e => e.show === s.id || (s.own && e.of && s.ar.startsWith(e.of)));
export const ThemeCard = ({ e }: { e: Episode }) => <a class="ep" href={`#/watch/${e.of ? 'scenes' : 'themes'}/1/${e.n}`}><span class="pic"><Still id={e.v[0].id} /></span><b>{e.t.ar}</b>{e.of && <small>{e.of}</small>}</a>;
