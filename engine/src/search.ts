import type { Catalog, Episode, Moment, Show } from './types';
import { LANGS, norm, score } from './text';
export interface Filters { genre?: string; decade?: string; country?: string; studio?: string; lang?: string; age?: string }
export type Facet = keyof Filters;
export const FACETS: { key: Facet; label: string; of: (s: Show) => string[] }[] = [
  { key: 'genre', label: 'النوع', of: s => s.genres }, { key: 'decade', label: 'السنوات', of: s => s.year ? [decade(s.year)] : [] },
  { key: 'lang', label: 'الدبلجة', of: s => langs(s).filter(l => l !== 'own').map(l => LANGS[l] ?? l) }, { key: 'country', label: 'بلد الإنتاج', of: s => s.country ? s.country.split('، ') : [] },
  { key: 'studio', label: 'الاستديو', of: s => s.studio ? [s.studio] : [] }, { key: 'age', label: 'العمر', of: s => [s.age] },
];
export const decade = (y: number) => y >= 2000 ? `${Math.floor(y / 10) * 10}` : ({ 1970: 'السبعينات', 1980: 'الثمانينات', 1990: 'التسعينات' } as Record<number, string>)[Math.floor(y / 10) * 10] ?? String(y);
const memo = new WeakMap<Show, string[]>();
export function langs(s: Show) { let l = memo.get(s); if (!l) { const c: Record<string, number> = {}; for (const e of s.episodes) for (const x of new Set(e.v.map(v => v.l))) c[x] = (c[x] ?? 0) + 1; l = Object.keys(c).sort((a, b) => Number(b === 'ar') - Number(a === 'ar') || c[b] - c[a]); memo.set(s, l); } return l; }
export const matches = (s: Show, f: Filters) => FACETS.every(x => !f[x.key] || x.of(s).includes(f[x.key]!));
/** خيارات كل فلتر مع العدد. الخيار اللي نتيجته صفر ما يظهر */
export function options(shows: Show[], f: Filters, key: Facet): [string, number][] {
  const facet = FACETS.find(x => x.key === key)!, rest = { ...f, [key]: undefined }, c = new Map<string, number>();
  for (const s of shows) if (matches(s, rest)) for (const v of facet.of(s)) c.set(v, (c.get(v) ?? 0) + 1);
  return [...c].sort((a, b) => key === 'decade' ? year(a[0]) - year(b[0]) : b[1] - a[1]);
}
const year = (d: string) => ({ السبعينات: 1970, الثمانينات: 1980, التسعينات: 1990 } as Record<string, number>)[d] ?? Number(d);
export interface Results { filters: Filters; shows: Show[]; episodes: { show: Show; ep: Episode }[]; people: string[]; roles: { role: string; actor: string; show: Show }[]; moments: Moment[] }
/** بحث واحد يفهم الفلاتر داخل الجملة: «دراما الثمانينات» أو «توم سوير 12» */
export function search(cat: Catalog, shows: Show[], raw: string, mine: Moment[] = []): Results {
  let q = norm(raw); const filters: Filters = {};
  const out: Results = { filters, shows: [], episodes: [], people: [], roles: [], moments: [] };
  if (!q) return out;
  const vocab: [string, Facet, string][] = FACETS.flatMap(f => [...new Set(shows.flatMap(f.of))].map(v => [norm(v), f.key, v] as [string, Facet, string])).sort((a, b) => b[0].length - a[0].length);
  const names = new Set(shows.flatMap(s => [norm(s.ar), norm(s.en)]));
  if (!names.has(q)) for (const [n, key, v] of vocab) {
    const re = new RegExp(`(^| )(ال)?${n.replace(/^ال/, '')}( |$)`);
    if (!filters[key] && n.length > 2 && re.test(q)) { filters[key] = v; q = q.replace(re, ' ').trim(); }
  }
  const pool = shows.filter(s => matches(s, filters));
  const m = q.match(/^(.*?)\s*(?:(?:جزء|الجزء|موسم|الموسم)\s*(\d+))?\s*(?:حلقه|الحلقه)?\s*(\d+)$/);
  const word = m ? m[1].trim() : q;
  const ranked = pool.map(s => ({ s, p: word ? Math.max(score(word, norm(s.ar)), score(word, norm(s.en))) : 1 })).filter(x => x.p > 0).sort((a, b) => b.p - a.p);
  out.shows = ranked.map(x => x.s);
  if (m && word) for (const { s } of ranked) for (const ep of s.episodes) if (ep.n === Number(m[3]) && (!m[2] || ep.s === Number(m[2]))) out.episodes.push({ show: s, ep });
  if (q) {
    for (const s of pool) for (const ep of s.episodes) if (Object.values(ep.t).some(t => score(q, norm(t)) >= 2)) out.episodes.push({ show: s, ep });
    const people = new Set<string>();
    for (const s of pool) for (const c of s.cast ?? []) { if (score(q, norm(c.actor))) people.add(c.actor); if (score(q, norm(c.role))) out.roles.push({ ...c, show: s }); }
    out.people = [...people];
    out.moments = [...mine, ...cat.moments].filter(x => shows.some(s => s.id === x.show && score(q, norm(`${x.text} ${s.ar}`)) > 0));
  }
  out.episodes = out.episodes.slice(0, 24);
  return out;
}
