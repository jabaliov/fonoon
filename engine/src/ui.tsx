import type { Episode, Show } from './types';
import { Icon } from './paper';
import { episodes } from './text';
import { done, epKey, me } from './store';
import { langs } from './search';
export const thumb = (id: string, size = 'mqdefault') => `https://i.ytimg.com/vi/${id}/${size}.jpg`;
export const video = (e: Episode, lang: string) => e.v.find(v => v.l === lang) ?? e.v.find(v => v.l === 'ar') ?? e.v[0];
export const watch = (s: Show, e: Episode, extra = '') => `#/watch/${s.id}/${e.s}/${e.n}${extra}`;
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
export const ShowCard = ({ s }: { s: Show }) => <a class="card" href={`#/show/${s.id}`} style={{ '--c': s.colors[0], '--d': s.colors[2] }}>
  <span class="pic"><img src={thumb(cover(s))} alt="" loading="lazy" decoding="async" /></span><b>{s.ar}</b><small>{episodes(s.episodes.length)}{langs(s).length > 1 ? ` · ${langs(s).length} لغات` : ''}</small></a>;
export function EpisodeCard({ s, e, lang = 'ar', named }: { s: Show; e: Episode; lang?: string; named?: boolean }) {
  const p = me()?.seen[epKey(s.id, e.s, e.n)], many = seasons(s).length > 1;
  return <a class={`ep ${done(p) ? 'done' : ''}`} href={watch(s, e)} style={{ '--c': s.colors[0], '--d': s.colors[2] }}><span class="pic"><img src={thumb(video(e, lang).id)} alt="" loading="lazy" decoding="async" />
    {p && p.dur > 0 && <i class="bar" style={{ '--p': p.at / p.dur }} />}<em>{e.n}</em></span><b>{named ? s.ar : epName(s, e, lang)}</b>{named && <small>{many ? `الجزء ${e.s}، ` : ''}الحلقة {e.n}</small>}</a>;
}
export const Rail = ({ title, children, href }: { title: string; children: any; href?: string }) => <section class="rail"><h2>{href ? <a href={href}>{title}</a> : title}</h2><div class="track" data-row>{children}</div></section>;
export const Empty = ({ children, href, label }: { children: any; href: string; label: string }) => <div class="empty"><p>{children}</p><a class="btn" href={href}>{label}</a></div>;
export const PlayLink = ({ s, start }: { s: Show; start?: boolean }) => { const e = resume(s), fresh = !Object.values(me()?.seen ?? {}).some(p => p.show === s.id); return <a class="btn main" href={watch(s, e)} {...(start ? { 'data-start': true } : {})}><Icon i="play" />{fresh ? 'ابدأ المشاهدة' : `كمّل الحلقة ${e.n}`}</a>; };

export const Back = () => <button class="btn back" onClick={() => (window as any).fonoonBack()}><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>رجوع</button>;
