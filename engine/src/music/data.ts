import { norm, score } from '../text';
/** نوع النسخة: استديو، فيديو كليب، تتر، حفلة، جلسة، تسجيل آخر، غنّاها غيره، موسيقى، ذكاء اصطناعي، ومشكوك فيه */
export type Kind = 'r' | 'c' | 't' | 'l' | 'j' | 'o' | 'q' | 'm' | 'a' | 'b';
/** [المقطع، النوع، المدة، السنة، المشاهدات، المكان أو الوصف، المغني إذا غير صاحبها، بداية الأغنية داخل حفلة، نهايتها، يوتيوب فقط] */
export type Raw = [string, Kind, number, number?, number?, (string | 0)?, (string | 0)?, number?, number?, 1?];
export interface Ver { id: string; k: Kind; d: number; y: number; w: number; at: string; by: string; from: number; to: number; x: boolean }
export interface Song { id: string; t: string; a: string[]; y?: number; /** السنة سنة أقدم إصدار في يوتيوب، ما هي مؤكدة */ ry?: 1; poet?: string[]; comp?: string[]; maqam?: string; form?: string; say?: string; ref?: string; /** العمل اللي منه: [النوع، الاسم، رابط عمله عندنا] */ of?: ['فيلم' | 'مسلسل' | 'مسرحية', string, string?][]; /** غنّاها قبله */ first?: string; tag?: string[]; v: Raw[] }
export interface Album { id: string; t: string; a: string; y?: number; single?: 1; live?: 1; pic: string; l: [string, string][] }
export interface Concert { id: string; t: string; a: string; y?: number; city?: string; full: [string, number, number?, (1 | 0)?][]; l: [string, string, string, number, number][] }
export interface Artist { id: string; t: string; en: string; from: string; born?: number; died?: number; nick?: string; about: string; ref?: string; face?: string; pic: string; /** الصورة من داخل المقطع، ما هي غلافه */ cut?: 1 }
export interface Mix { id: string; t: string; say: string; pic: string; l: string[] }
export interface Cat { updated: string; artists: Artist[]; songs: Song[]; albums: Album[]; concerts: Concert[]; mixes: Mix[]; faces: Record<string, string> }
export const KIND: Record<Kind, string> = { r: 'نسخة الاستوديو', c: 'فيديو كليب', t: 'تتر المسلسل', l: 'حفلة', j: 'جلسة', o: 'تسجيل آخر', q: 'غنّاها غيره', m: 'موسيقى وكاريوكي', a: 'ذكاء اصطناعي', b: 'غير مؤكد' };
export let C: Cat;
const songs = new Map<string, Song>(), albums = new Map<string, Album>(), concerts = new Map<string, Concert>(), artists = new Map<string, Artist>();
export const open = (c: Cat) => { C = c; for (const x of c.songs) songs.set(x.id, x); for (const x of c.albums) albums.set(x.id, x); for (const x of c.concerts) concerts.set(x.id, x); for (const x of c.artists) artists.set(x.id, x); };
export const song = (id: string) => songs.get(id), album = (id: string) => albums.get(id), concert = (id: string) => concerts.get(id), artist = (id: string) => artists.get(id);
export const ver = (r: Raw): Ver => ({ id: r[0], k: r[1], d: r[2], y: r[3] ?? 0, w: r[4] ?? 0, at: r[5] || '', by: r[6] || '', from: r[7] ?? 0, to: r[8] ?? 0, x: !!r[9] });
export const vers = (s: Song) => s.v.map(ver);
export const isAI = (v: Ver) => v.k === 'a' || v.k === 'b';
/** بصوت صاحبها */
export const own = (v: Ver) => 'rctljo'.includes(v.k);
export const views = (s: Song) => Math.max(0, ...s.v.map(r => 'qmab'.includes(r[1]) ? 0 : r[4] ?? 0));
export const singers = (s: Song) => s.a.map(a => artist(a)?.t ?? a).join(' و');
/** نسخة نبدأ فيها: الأصلية أول شيء */
export const main = (s: Song) => { const l = vers(s); return l.find(v => !v.x && own(v)) ?? l.find(v => !v.x) ?? l[0]; };
export const len = (s: Song) => main(s).d;
export const of = (a: string) => C.songs.filter(s => s.a.includes(a));
/** أول سنة نعرفها للأغنية */
export const year = (s: Song) => s.y ?? 0;
export const big = (n: number) => n >= 1e9 ? `${(n / 1e9).toFixed(1).replace('.0', '')} مليار` : n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0).replace('.0', '')} مليون` : n >= 1e3 ? `${Math.round(n / 1e3)} ألف` : `${n}`;
export const nSongs = (n: number) => n === 1 ? 'أغنية واحدة' : n === 2 ? 'أغنيتان' : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? 'أغانٍ' : n % 100 > 10 ? 'أغنية' : 'أغنية'}`;
export const nVers = (n: number) => n === 1 ? 'نسخة واحدة' : n === 2 ? 'نسختان' : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? 'نسخ' : 'نسخة'}`;
export interface Hit { songs: Song[]; artists: Artist[]; albums: Album[]; concerts: Concert[]; people: [string, number][] }
let idx: { s: [Song, string, number][]; al: [Album, string][]; co: [Concert, string][]; pe: Map<string, number>; pn: [string, string][] } | null = null;
export const crew = () => index().pe;
const index = () => {
  if (idx) return idx; const pe = new Map<string, number>(); for (const s of C.songs) for (const n of new Set([...(s.poet ?? []), ...(s.comp ?? [])])) pe.set(n, (pe.get(n) ?? 0) + 1);
  return idx = { s: C.songs.map(s => [s, norm([s.t, ...s.a.map(a => artist(a)?.t ?? a), s.first, ...(s.of ?? []).map(o => o[1]), ...(s.poet ?? []), ...(s.comp ?? []), s.maqam && `مقام ${s.maqam}`, s.form, s.y].filter(Boolean).join(' ')), Math.log10(views(s) + 10)]), al: C.albums.map(a => [a, norm(`${a.t} ${artist(a.a)?.t} ${a.y ?? ''} البوم`)]), co: C.concerts.map(c => [c, norm(`${c.t} ${artist(c.a)?.t} ${c.city ?? ''} ${c.y ? `${c.y} ${String(c.y).slice(2)}` : ''} حفل حفله`)]), pe, pn: [...pe.keys()].map(n => [n, norm(n)]) };
};
export function look(raw: string): Hit {
  const q = norm(raw).replace(/(^| )(اغنيه|اغاني|غناء)(?= |$)/g, ' ').trim(), i = index(); if (!q) return { songs: [], artists: [], albums: [], concerts: [], people: [] };
  const top = <T,>(l: [T, string, number?][], n: number) => { const o: [T, number][] = []; for (const [x, t, w] of l) { const k = score(q, t); if (k > 0) o.push([x, k + (w ?? 0) * .35]); } return o.sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]); };
  return { songs: top(i.s, 60), artists: top(C.artists.map(a => [a, norm(`${a.t} ${a.nick ?? ''} ${a.en}`)]), 6), albums: top(i.al, 12), concerts: top(i.co, 12), people: top(i.pn.map(([n, t]) => [n, t]), 8).map(n => [n, i.pe.get(n)!]) };
}
