/** سطور ملف الحلقات كما يكتبها البناء: الجزء والرقم والاسم ثم النسخ */
import type { Episode } from './types';
export type Row = [number, number, string | 0, [string, string, number, (0 | 1)?, number?, number?][]];
export const unpack = (rows: Row[]): Episode[] => rows.map(([s, n, t, v]) => ({ s, n, t: (t ? { ar: t } : {}) as Record<string, string>, v: v.map(([id, by, d, x, from, to]) => ({ id, by, d, l: 'ar', ...(x && { x: 1 as const }), ...(to && { from, to }) })) }));
