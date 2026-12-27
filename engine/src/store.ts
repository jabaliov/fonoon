import { useEffect, useState } from 'preact/hooks';
import type { Moment, Show } from './types';
export interface Progress { show: string; s: number; n: number; at: number; dur: number; lang: string; when: number }
export interface Profile { id: string; name: string; face: number; kids: boolean; favs: string[]; seen: Record<string, Progress>; moments: Moment[]; lang: string; side?: Side; /** أعمال شالها من «كمّل المشاهدة» ومتى */ hid?: Record<string, number> }
export type Side = 'big' | 'small' | 'short';
/** كرتون أضافه أهل البيت برابط يوتيوب. ينحفظ على هذا الجهاز فقط */
export interface Own { id: string; name: string; small: boolean; videos: string[]; nums?: number[]; theme?: string; year?: number }
/** حلقة انفتحت في تطبيق يوتيوب: وين بدأت ومتى ومين يشاهد */
export interface Out { who: string; since: number; p: Progress }
interface State { profiles: Profile[]; current: string | null; pin: string; own: Own[]; /** التلفاز: الحلقات تفتح في تطبيق يوتيوب */ outside?: boolean; out?: Out }
const KEY = `fonoon:${__APP__.slug}`;
const blank: State = { profiles: [], current: null, pin: '', own: [] };
let state: State = (() => { try { return { ...blank, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return blank; } })();
state.current = state.profiles.length === 1 ? state.profiles[0].id : null;
const subs = new Set<() => void>();
export const get = () => state;
export function set(patch: Partial<State>) { state = { ...state, ...patch }; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* التخزين ممتلئ أو مقفل */ } subs.forEach(f => f()); }
export function useStore() { const [, tick] = useState(0); useEffect(() => { const f = () => tick(x => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return state; }
export const me = () => state.profiles.find(p => p.id === state.current) ?? null;
export function update(fn: (p: Profile) => Partial<Profile>) { set({ profiles: state.profiles.map(p => p.id === state.current ? { ...p, ...fn(p) } : p) }); }
export function addProfile(name: string, face: number, kids: boolean) { const p: Profile = { id: Date.now().toString(36), name, face, kids, favs: [], seen: {}, moments: [], lang: 'ar' }; set({ profiles: [...state.profiles, p], current: p.id }); }
export const epKey = (show: string, s: number, n: number) => `${show}/${s}/${n}`;
export const toggleFav = (id: string) => update(p => ({ favs: p.favs.includes(id) ? p.favs.filter(x => x !== id) : [id, ...p.favs] }));
export function save(p: Progress) { update(m => ({ seen: { ...m.seen, [epKey(p.show, p.s, p.n)]: p } })); }
/** يوتيوب ما يقول لنا وين وقف، فنحسبها من الوقت اللي غابه. أقل من 20 ثانية أو أكثر من 6 ساعات ما تنحسب */
export function landed(o: Out, now: number): Progress | null { const gone = (now - o.since) / 1000; return gone < 20 || gone > 21600 ? null : { ...o.p, at: Math.floor(Math.min(o.p.dur, o.p.at + Math.max(0, gone - 10))), when: now }; }
export const leaveTo = (p: Progress) => set({ out: { who: state.current ?? '', since: Date.now(), p } });
export const forget = () => { if (state.out) set({ out: undefined }); };
/** رجع من يوتيوب: نحفظ مكانه التقريبي، حتى لو قفل النظام التطبيق وهو هناك */
export function settle(): Progress | null { const o = state.out; if (!o) return null; const p = landed(o, Date.now()); set({ out: undefined, profiles: p ? state.profiles.map(x => x.id === o.who ? { ...x, seen: { ...x.seen, [epKey(p.show, p.s, p.n)]: p } } : x) : state.profiles }); return p; }
export const done = (p?: Progress) => !!p && p.dur > 0 && p.at / p.dur > 0.92;
/** آخر حلقة لكل عمل، بدون اللي شاله المستخدم. إذا رجع وشاهده يرجع للقائمة */
export function recent(p: Profile): Progress[] {
  const last = new Map<string, Progress>();
  for (const x of Object.values(p.seen).sort((a, b) => b.when - a.when)) if (!last.has(x.show)) last.set(x.show, x);
  return [...last.values()].filter(x => x.when > (p.hid?.[x.show] ?? 0));
}
export const hide = (show: string) => update(p => ({ hid: { ...p.hid, [show]: Date.now() } }));
export const unhide = (show: string) => update(p => { const hid = { ...p.hid }; delete hid[show]; return { hid }; });
const TINTS: [string, string, string][] = [['#FF8A3D', '#C9571A', '#3A1530'], ['#8C6BFF', '#5B3FCC', '#1D1050'], ['#3FA7FF', '#2378CC', '#10205C'], ['#FF5D73', '#C43A55', '#3A1040']];
const built = new WeakMap<Own, Show>();
export const ownShow = (o: Own): Show => { let s = built.get(o); if (!s) { s = { id: o.id, ar: o.name, en: '', genres: ['من إضافتك'], age: o.small ? 'للصغار' : 'للكبار', kids: o.small, own: true, theme: o.theme, year: o.year, colors: TINTS[parseInt(o.id.slice(-3), 36) % 4], episodes: o.videos.map((id, i) => ({ s: 1, n: o.nums?.[i] ?? i + 1, t: {}, v: [{ id, l: 'own', by: 'يوتيوب', d: 0 }] })) }; built.set(o, s); } return s; };
export const isSmall = (s: Show) => s.age === 'للصغار';
/** القسم اللي يظهر فيه العمل في الرئيسية */
export const sideOf = (s: Show): Side => s.short ? 'short' : isSmall(s) ? 'small' : 'big';
export function addOwn(name: string, small: boolean, videos: string[]) { const id = `my-${Date.now().toString(36)}`; set({ own: [{ id, name, small, videos }, ...state.own] }); return id; }
export const removeOwn = (id: string) => set({ own: state.own.filter(o => o.id !== id), profiles: state.profiles.map(p => ({ ...p, favs: p.favs.filter(f => f !== id), moments: p.moments.filter(m => m.show !== id), seen: Object.fromEntries(Object.entries(p.seen).filter(x => x[1].show !== id)) })) });
export const flipOwn = (id: string) => set({ own: state.own.map(o => o.id === id ? { ...o, videos: [...o.videos].reverse(), nums: undefined } : o) });
export type Pack = Omit<Own, 'id'>[];
/** حزمة كرتون في رابط. نتحقق من كل خانة لأن الرابط ممكن يجي من أي مكان */
export function readPack(raw: string): Pack {
  const vid = (x: unknown) => typeof x === 'string' && /^[\w-]{11}$/.test(x);
  try {
    const j = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
    return (Array.isArray(j) ? j : []).filter(o => o && typeof o === 'object').slice(0, 60).map((o: any) => ({ name: String(o.name ?? '').slice(0, 40), small: !!o.small, videos: (Array.isArray(o.videos) ? o.videos : []).filter(vid).slice(0, 400), nums: Array.isArray(o.nums) && o.nums.length === o.videos?.length && o.nums.every(Number.isInteger) && new Set(o.nums).size === o.nums.length ? o.nums : undefined, theme: vid(o.theme) ? o.theme : undefined, year: Number.isInteger(o.year) ? o.year : undefined })).filter(o => o.name && o.videos.length).map(o => o.nums && o.nums.length !== o.videos.length ? { ...o, nums: undefined } : o);
  } catch { return []; }
}
export const makePack = (list: Own[]) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(list.map(({ id, ...o }) => o))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** نفس الاسم يتحدّث بدل ما يتكرر */
export function addPack(p: Pack) { const t = Date.now(); set({ own: [...p.map((o, i) => ({ ...o, id: state.own.find(x => x.name === o.name)?.id ?? `my-${(t + i).toString(36)}` })), ...state.own.filter(x => !p.some(o => o.name === x.name))] }); }
/** إذا وصل كرتونك للفهرس العام بكل حلقاته، ننقل مكانك ومفضلتك له بدل ما يظهر مرتين */
export function adopt(shows: Show[]) {
  for (const o of state.own) {
    const s = o.nums && shows.find(x => x.ar === o.name); if (!s || !o.nums!.every(n => s.episodes.some(e => e.s === 1 && e.n === n))) continue;
    const id = (x: string) => x === o.id ? s.id : x;
    set({ own: state.own.filter(x => x !== o), profiles: state.profiles.map(p => ({ ...p, favs: [...new Set(p.favs.map(id))], moments: p.moments.map(m => ({ ...m, show: id(m.show) })),
      seen: Object.fromEntries(Object.entries(p.seen).map(([k, v]) => v.show === o.id ? [k.replace(o.id, s.id), { ...v, show: s.id }] : [k, v])) })) });
  }
}
