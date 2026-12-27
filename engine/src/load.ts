/** المسلسلات: الفهرس فيه أول الحلقات فقط، والباقي ملف لكل عمل ينقرأ أول ما نحتاجه */
import type { Episode, Show } from './types';
import { forgetLangs } from './search';
type Row = [number, number, string | 0, [string, string, number, 1?][]];
export const unpack = (rows: Row[]): Episode[] => rows.map(([s, n, t, v]) => ({ s, n, t: (t ? { ar: t } : {}) as Record<string, string>, v: v.map(([id, by, d, x]) => ({ id, by, d, l: 'ar', ...(x && { x: 1 as const }) })) }));
const going = new Map<string, Promise<void>>();
export function fetchAll(s: Show): Promise<void> {
  if (!s.more) return Promise.resolve(); const was = going.get(s.id); if (was) return was;
  const p = fetch(`./eps/${s.id}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).then((rows: Row[]) => { s.episodes = unpack(rows); s.more = false; forgetLangs(s); }).finally(() => going.delete(s.id));
  going.set(s.id, p); return p;
}
