import { useEffect, useState } from 'preact/hooks';
import type { Moment, Show } from './types';
export interface Progress { show: string; s: number; n: number; at: number; dur: number; lang: string; when: number }
export interface Profile { id: string; name: string; face: number; kids: boolean; favs: string[]; seen: Record<string, Progress>; moments: Moment[]; lang: string; side?: Side }
export type Side = 'big' | 'small';
/** كرتون أضافه أهل البيت برابط يوتيوب. ينحفظ على هذا الجهاز فقط */
export interface Own { id: string; name: string; small: boolean; videos: string[] }
interface State { profiles: Profile[]; current: string | null; pin: string; own: Own[] }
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
export const done = (p?: Progress) => !!p && p.dur > 0 && p.at / p.dur > 0.92;
const TINTS: [string, string, string][] = [['#FF8A3D', '#C9571A', '#3A1530'], ['#8C6BFF', '#5B3FCC', '#1D1050'], ['#3FA7FF', '#2378CC', '#10205C'], ['#FF5D73', '#C43A55', '#3A1040']];
const built = new WeakMap<Own, Show>();
export const ownShow = (o: Own): Show => { let s = built.get(o); if (!s) { s = { id: o.id, ar: o.name, en: '', genres: ['من إضافتك'], age: o.small ? 'للصغار' : 'للكبار', kids: o.small, own: true, colors: TINTS[parseInt(o.id.slice(-3), 36) % 4], episodes: o.videos.map((id, i) => ({ s: 1, n: i + 1, t: {}, v: [{ id, l: 'own', by: 'يوتيوب', d: 0 }] })) }; built.set(o, s); } return s; };
export const isSmall = (s: Show) => s.age === 'للصغار';
export function addOwn(name: string, small: boolean, videos: string[]) { const id = `my-${Date.now().toString(36)}`; set({ own: [{ id, name, small, videos }, ...state.own] }); return id; }
export const removeOwn = (id: string) => set({ own: state.own.filter(o => o.id !== id), profiles: state.profiles.map(p => ({ ...p, favs: p.favs.filter(f => f !== id), moments: p.moments.filter(m => m.show !== id), seen: Object.fromEntries(Object.entries(p.seen).filter(x => x[1].show !== id)) })) });
export const flipOwn = (id: string) => set({ own: state.own.map(o => o.id === id ? { ...o, videos: [...o.videos].reverse() } : o) });
