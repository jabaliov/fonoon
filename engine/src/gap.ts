/** النقص في المسلسل: وش الحلقات اللي ما هي عندنا، وهل نعرف إن آخر حلقة عندنا هي الأخيرة. يستخدمه البناء والواجهة */
import type { Gap } from './types';
const word = (t: string) => t.trim().replace(/[%&+#"<>]/g, encodeURIComponent).replace(/\s+/g, '+');
export const searchUrl = (name: string, s?: number | false, n?: number) => `https://www.youtube.com/results?search_query=${word(['مسلسل', name, s && `الجزء ${s}`, n && `الحلقة ${n}`].filter(Boolean).join(' '))}`;
export const lostIn = (g: Gap | undefined, s: number) => g?.m?.find(x => x[0] === s)?.[1] ?? [];
export const lostCount = (g?: Gap) => (g?.m ?? []).reduce((a, x) => a + x[1].length, 0);
/** الحلقات الناقصة بين حلقة واللي بعدها، أو بعد آخر حلقة في الجزء */
export const lostAfter = (g: Gap | undefined, e: { s: number; n: number }, next?: { s: number; n: number }) => lostIn(g, e.s).filter(n => n > e.n && !(next && next.s === e.s && n > next.n));
/** 5 و12 إلى 15 */
export function spans(l: number[]): string[] {
  const out: number[][] = []; for (const n of l) { const g = out[out.length - 1]; if (g && g[g.length - 1] === n - 1) g.push(n); else out.push([n]); }
  return out.flatMap(g => g.length > 2 ? [`${g[0]} إلى ${g[g.length - 1]}`] : g.map(String));
}
/** سطر الحالة: عنوانه وتفصيله. name: اسم الجزء */
export function state(g: Gap, last: number, many: boolean, name: (s: number) => string, eps: (n: number) => string): { kind: 'full' | 'lost' | 'open'; head: string; say: string } {
  const n = lostCount(g), w = g.w ?? [];
  if (!n && !w.length) return g.ok ? { kind: 'full', head: 'المسلسل كامل', say: many ? 'كل الأجزاء اللي عندنا بدون نقص' : last > 1 ? `الحلقات من 1 إلى ${last}` : '' } : { kind: 'open', head: many ? 'بدون نقص بين حلقاته' : `بدون نقص لين الحلقة ${last}`, say: many ? 'وما تأكدنا إن آخر ما عندنا هو نهايته' : 'وما تأكدنا إنها الأخيرة' };
  const whole = w.length > 2 ? `${w.length} أجزاء كلها` : w.map(x => `كل ${name(x)}`).join(' و'), [s, l] = g.m?.[0] ?? [0, []], in1 = g.m?.length === 1 ? spans(l) : [];
  const say = !n ? '' : in1.length && in1.length < 5 ? `${many ? `${name(s)}، ` : ''}${n > 1 ? 'الحلقات' : 'الحلقة'} ${in1.join(' و')}` : `أولها ${many ? `${name(s)}، ` : ''}الحلقة ${l[0]}`;
  return { kind: 'lost', head: `ناقص ${[n && eps(n).replace('حلقتان', 'حلقتين') + (g.ok ? '' : ' على الأقل'), whole].filter(Boolean).join(' و')}`, say };
}
