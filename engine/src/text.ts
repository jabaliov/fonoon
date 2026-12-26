/** توحيد الكتابة: يتجاهل الهمزات والتشكيل والتاء المربوطة والياء والتطويل */
export const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** هل الكلمتان متقاربتان بخطأ إملائي واحد؟ */
export function near(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, miss = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++miss > 1) return false;
    if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
  }
  return miss + (a.length - i) + (b.length - j) <= 1;
}
const bare = (w: string) => w.replace(/^(وال|بال|لل|ال)/, '');
/** نقاط تطابق السؤال مع النص. صفر يعني كلمة ما لقيناها */
export function score(query: string, text: string): number {
  const q = query.split(' ').filter(Boolean), t = text.split(' ');
  let total = 0;
  for (const w of q) {
    let best = 0; const b = bare(w);
    for (const x of t) { const y = bare(x); best = Math.max(best, y === b ? 4 : y.startsWith(b) ? 3 : b.length > 2 && y.includes(b) ? 2 : near(b, y) ? 1 : 0); }
    if (!best) return 0;
    total += best;
  }
  return total / Math.max(1, q.length) + (text.startsWith(query) ? 2 : 0);
}
export const LANGS: Record<string, string> = { ar: 'العربية', en: 'الإنجليزية', fr: 'الفرنسية', es: 'الإسبانية', ru: 'الروسية', ja: 'اليابانية', it: 'الإيطالية', tl: 'الفلبينية' };
export const clock = (s: number) => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(s % 60).padStart(2, '0')}`; };
/** مدة طويلة بالكلام */
export const long = (s: number) => { const h = Math.floor(s / 3600), m = Math.round(s / 60) % 60, a = h && count(h, 'ساعة', 'ساعتان', 'ساعات', 'ساعة').replace('ساعة واحدة', 'ساعة'), b = m && `${m} دقيقة`; return [a, b].filter(Boolean).join(' و'); };
export const count = (n: number, one: string, two: string, few: string, many = one) => n === 1 ? `${one} واحدة` : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`;
export const episodes = (n: number) => count(n, 'حلقة', 'حلقتان', 'حلقات');
