// يستخرج رقم الحلقة وعنوانها من عنوان الفيديو بأي لغة
const ONES = { الأول: 1, الأولى: 1, الاول: 1, الاولى: 1, الواحدة: 1, الواحد: 1, الحادية: 1, الثانية: 2, الثالثة: 3, الرابعة: 4, الخامسة: 5, السادسة: 6, السابعة: 7, الثامنة: 8, التاسعة: 9, العاشرة: 10 };
const TENS = { العشرون: 20, العشرين: 20, الثلاثون: 30, الثلاثين: 30, الأربعون: 40, الاربعون: 40, الأربعين: 40, الخمسون: 50, الخمسين: 50, الستون: 60, الستين: 60, السبعون: 70, السبعين: 70, الثمانون: 80, عشرون: 20, ثلاثون: 30, أربعون: 40, خمسون: 50, ستون: 60 };
const digits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

export function wordNumber(text) {
  const [a, b, c] = text.trim().split(/\s+/);
  const one = ONES[a];
  if (one && (b === 'عشرة' || b === 'عشر')) return one + 10;
  const tens = TENS[b?.replace(/^و/, '')];
  if (one && tens) return one + tens;
  if (one && b === 'و' && TENS[c]) return one + TENS[c];
  return one ?? TENS[a] ?? null;
}

const PATTERNS = [
  /الحلقة\s*(?:الـ\s*)?[#(]?\s*(\d{1,3})/, /(?:\bEp(?:isode|isodio)?|\bÉpisode|\bEpisodio|\bCapítulo|Серия|\bE)\s*[.:#]?\s*(\d{1,3})\b/i,
  /(\d{1,3})\s*(?:серия|話)/i, /\((?:.{0,30}?)(?:Episode|Épisode|Episodio|серия|حلقة)?\s*(\d{1,3})\)/i,
];
export function episodeNumber(title) {
  const t = digits(title);
  for (const p of PATTERNS) { const m = t.match(p); if (m) return Number(m[1]); }
  const w = t.match(/الحلقة\s+(?:الـ\s*)?(.+)/) ?? t.match(/\s((?:الحادية|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة)\s+و\s*ال\S+)$/);
  return w ? wordNumber(w[1]) : null;
}

const PARTS = { الأول: 1, الاول: 1, الثاني: 2, الثالث: 3, الرابع: 4, الخامس: 5, السادس: 6 };
/** رقم الجزء إذا كان مكتوبًا في العنوان نفسه */
export function seasonNumber(title) {
  const t = digits(title);
  const m = t.match(/(?:الجزء|الموسم)\s*(?:الـ\s*)?(\d{1,2})\b/) ;
  if (m) return Number(m[1]);
  const w = t.match(/(?:الجزء|الموسم)\s+(\S+)/);
  return (w && PARTS[w[1]]) || null;
}

/** يحذف اسم العمل والقناة ورقم الحلقة، ويرجع عنوان الحلقة إن وُجد */
export function episodeTitle(title, names) {
  // «اسم العمل الحلقة الثالثة 3 ( العنقاء ) جودة عالية»
  const inside = digits(title).match(/الحلقة[^()|]*\d\s*\(\s*([^()\d]{3,}?)\s*\)/); if (inside) return inside[1];
  const noise = [...names, 'سبيستون', 'كنوز سبيستون', 'سبيس تون', 'Spacetoon', 'سبيستون غو'].map(s => s.toLowerCase());
  const parts = title.split(/\s*[|｜_]\s*|\s+[-–—]\s+/).map(s => s.replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim()).filter(p => {
    const low = p.toLowerCase();
    if (!p || noise.includes(low)) return false;
    if (/^(الجزء|الموسم|season|saison|temporada|сезон)\b/i.test(p) || /^الجزء|^الموسم/.test(p)) return false;
    return !(episodeNumber(p) !== null && p.length < 34) && !noise.some(n => n.length > 3 && low.startsWith(n) && low.length < n.length + 6);
  });
  return parts.find(p => p.length > 2 && !noise.some(n => n.length > 3 && p.toLowerCase().includes(n) && episodeNumber(p) !== null)) ?? '';
}
