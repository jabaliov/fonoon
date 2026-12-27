import { useEffect, useState } from 'preact/hooks';
export interface List { id: string; t: string; l: string[] }
/** مكتبة شخص واحد من أهل البيت */
export interface Person { id: string; name: string; favs: string[]; hist: { s: string; when: number }[]; lists: List[] }
export interface Mark { at: number; t: string; s?: string }
interface State { people: Person[]; cur: string; /** أخفِ نسخ الذكاء الاصطناعي */ noAI?: boolean; /** بدايات أغاني الحفلات اللي أضافها على جهازه */ marks: Record<string, Mark[]> }
const KEY = `fonoon:${__APP__.slug}`, one = (name: string): Person => ({ id: Date.now().toString(36), name, favs: [], hist: [], lists: [] });
let state: State = (() => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? ''); if (x?.people?.length) return { marks: {}, ...x }; } catch { /* أول مرة */ } const p = one('أنا'); return { people: [p], cur: p.id, marks: {} }; })();
const subs = new Set<() => void>();
export const get = () => state;
export function set(x: Partial<State>) { state = { ...state, ...x }; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* التخزين مقفل */ } subs.forEach(f => f()); }
export function useStore() { const [, tick] = useState(0); useEffect(() => { const f = () => tick(x => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return state; }
export const me = () => state.people.find(p => p.id === state.cur) ?? state.people[0];
export const edit = (f: (p: Person) => Partial<Person>) => { const id = me().id; set({ people: state.people.map(p => p.id === id ? { ...p, ...f(p) } : p) }); };
export const isFav = (s: string) => me().favs.includes(s);
export const fav = (s: string) => edit(p => ({ favs: p.favs.includes(s) ? p.favs.filter(x => x !== s) : [s, ...p.favs] }));
export const heard = (s: string) => edit(p => ({ hist: [{ s, when: Date.now() }, ...p.hist.filter(x => x.s !== s)].slice(0, 200) }));
export const addPerson = (name: string) => { const p = one(name); set({ people: [...state.people, p], cur: p.id }); };
export const addList = (t: string, s?: string) => edit(p => ({ lists: [{ id: Date.now().toString(36), t, l: s ? [s] : [] }, ...p.lists] }));
export const inList = (id: string, s: string) => edit(p => ({ lists: p.lists.map(l => l.id !== id ? l : { ...l, l: l.l.includes(s) ? l.l.filter(x => x !== s) : [...l.l, s] }) }));
export const addMark = (v: string, m: Mark) => set({ marks: { ...state.marks, [v]: [...(state.marks[v] ?? []).filter(x => Math.abs(x.at - m.at) > 5), m].sort((a, b) => a.at - b.at) } });
