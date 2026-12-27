// المشغّل الواحد: يبقى شغالًا وأنت تتصفح. الفيديو ما ينتقل من مكانه في الصفحة، بس يكبر ويصغر
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from '../paper';
import { clock } from '../text';
import { load } from '../yt';
import { isAI, KIND, main, singers, song, Song, ver, Ver, vers, own } from './data';
import { get, heard } from './store';
export interface Track { v: Ver; s?: Song; t: string; sub: string; href: string }
interface Deck { list: Track[]; i: number; on: boolean; t: number; d: number; loop: 0 | 1 | 2; mix: boolean; note: string; black: boolean }
let deck: Deck = { list: [], i: 0, on: false, t: 0, d: 0, loop: 0, mix: false, note: '', black: false };
const subs = new Set<() => void>(), put = (x: Partial<Deck>) => { deck = { ...deck, ...x }; subs.forEach(f => f()); };
export const now = () => deck, cur = (): Track | undefined => deck.list[deck.i];
export function useDeck() { const [, tick] = useState(0); useEffect(() => { const f = () => tick(x => x + 1); subs.add(f); return () => { subs.delete(f); }; }, []); return deck; }
export const label = (v: Ver) => v.by || [KIND[v.k], v.at, v.y || ''].filter(Boolean).join('، ');
export const track = (s: Song, v: Ver = main(s)): Track => ({ v, s, t: s.t, sub: v.by ? `${v.by}${isAI(v) ? '، ذكاء اصطناعي' : ''}` : isAI(v) ? `${singers(s)}، ${KIND[v.k]}` : singers(s), href: `#/song/${s.id}` });
let yt: any = null, box: HTMLElement | null = null, want = 0, seekTo = 0, tried = new Set<string>(), fails = 0, order: number[] = [];
const at = () => yt?.getCurrentTime?.() || 0;
/** شغّل قائمة من مكان معيّن */
export function play(list: Track[], i = 0, from?: number) { const ok = list.filter(x => !x.v.x), one = list[i]; if (one?.v.x) { window.open(`https://www.youtube.com/watch?v=${one.v.id}`, '_blank', 'noopener'); return; } fails = 0; order = []; put({ list: ok, i: Math.max(0, ok.indexOf(one)), note: '' }); start(from); }
function start(from?: number) {
  const c = cur(); if (!c) return; tried = new Set([c.v.id]); seekTo = from ?? c.v.from; if (c.s) heard(c.s.id); put({ t: seekTo, d: c.v.d });
  const n = ++want; load().then(() => { if (n !== want || !box) return; const same = yt?.getVideoData?.()?.video_id === c.v.id;
    if (yt?.loadVideoById) { if (same) { yt.seekTo(seekTo, true); yt.playVideo(); } else yt.loadVideoById({ videoId: c.v.id, startSeconds: seekTo }); return; }
    const el = document.createElement('div'); box.replaceChildren(el);
    yt = new window.YT.Player(el, { videoId: c.v.id, width: '100%', height: '100%', playerVars: { autoplay: 1, start: Math.floor(seekTo), rel: 0, playsinline: 1, hl: 'ar', origin: location.origin }, events: { onReady: (x: any) => { const w = cur(); if (w && w.v.id !== c.v.id) x.target.loadVideoById({ videoId: w.v.id, startSeconds: seekTo }); else x.target.playVideo(); }, onError: fail, onStateChange: (x: any) => { if (x.data === 1) { fails = 0; put({ on: true }); } else if (x.data === 2) put({ on: false }); else if (x.data === 0) { put({ on: false }); ended(); } } } });
  }, () => put({ note: 'ما قدرنا نوصل ليوتيوب. تأكد من الإنترنت.' }));
}
/** نسخة ما اشتغلت: نجرّب نسخة ثانية بصوت صاحبها، ثم الأغنية اللي بعدها */
function fail() { const c = cur(); if (!c) return; const alt = c.s && vers(c.s).find(v => !v.x && !tried.has(v.id) && (own(c.v) ? own(v) : v.k === c.v.k));
  if (alt && tried.size < 5) { tried.add(alt.id); put({ list: deck.list.map((x, i) => i === deck.i ? track(c.s!, alt) : x), d: alt.d, t: 0, note: 'النسخة الأولى ما اشتغلت، شغّلنا غيرها' }); yt.loadVideoById({ videoId: alt.id, startSeconds: alt.from }); } else if (++fails < 4 && deck.list.length > 1) { step(1); put({ note: `«${c.t}» ما تشتغل حاليًا، انتقلنا للي بعدها` }); } else put({ on: false, note: 'هذا المقطع ما يشتغل هنا حاليًا' }); }
function ended() { if (deck.loop === 2) return go(deck.i); step(1, true); }
const go = (i: number) => { put({ i, note: '' }); start(); };
export const pickTrack = (i: number) => { fails = 0; go(i); };
export function step(n: number, auto = false) { const L = deck.list.length; if (!L) return; let i = deck.i + n;
  if (deck.mix && L > 2) { if (order.length !== L) order = [...Array(L).keys()].map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); const k = order.indexOf(deck.i) + n; if (k < 0 || k >= L) { if (auto && !deck.loop) return; order = []; i = Math.floor(Math.random() * L); } else i = order[k]; }
  else if (i >= L) { if (auto && !deck.loop) return; i = 0; } else if (i < 0) i = L - 1; go(i); }
export const toggle = () => { if (!yt?.getPlayerState) return; yt.getPlayerState() === 1 ? yt.pauseVideo() : yt.playVideo(); };
export const seek = (t: number) => { yt?.seekTo?.(t, true); put({ t }); };
export const close = () => { want++; try { yt?.destroy(); } catch { /* ما جهز */ } yt = null; box?.replaceChildren(); put({ list: [], i: 0, on: false, black: false }); };
/** بدّل النسخة وكمّل من نفس المكان تقريبًا */
export const swap = (v: Ver) => { const c = cur(); if (!c?.s) return; if (v.x) { window.open(`https://www.youtube.com/watch?v=${v.id}`, '_blank', 'noopener'); return; } const span = (x: Ver) => (x.to || x.from + x.d) - x.from, part = Math.min(.95, Math.max(0, (at() - c.v.from) / Math.max(1, span(c.v)))); put({ list: deck.list.map((x, i) => i === deck.i ? track(c.s!, v) : x), note: '' }); start(v.from + part * span(v)); };
export const queue = (t: Track) => { if (!deck.list.length) return play([t]); put({ list: [...deck.list.slice(0, deck.i + 1), t, ...deck.list.slice(deck.i + 1)], note: `«${t.t}» بعد هذي الأغنية` }); order = []; };
setInterval(() => { if (!yt?.getCurrentTime || !deck.on) return; const t = at(), c = cur(); if (!c) return; const d = yt.getDuration?.() || c.v.d;
  // قائمة حفلة: الأغنية انتهت والفيديو مكمّل
  if (c.v.to && t >= c.v.to - .4 && t < c.v.to + 4) { const n = deck.list[deck.i + 1]; if (deck.loop !== 2 && !deck.mix && n && n.v.id === c.v.id && Math.abs(n.v.from - c.v.to) < 6) { put({ i: deck.i + 1, t, d }); if (n.s) heard(n.s.id); return; } return ended(); }
  put({ t, d }); }, 500);
/** الشاشة سوداء والصوت شغال. ترجع مع أول حركة أو ضغطة */
export const black = (on: boolean) => { if (on) document.documentElement.requestFullscreen?.().catch(() => {}); else if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); put({ black: on }); };
function Black() {
  useEffect(() => { const t0 = Date.now(); let x0: number | null = null, y0 = 0; const out = (e: Event) => { if (Date.now() - t0 < 400) return; e.preventDefault(); e.stopPropagation(); black(false); };
    // ارتجاف الماوس ما ينحسب حركة
    const move = (e: PointerEvent) => { if (Date.now() - t0 < 900 || x0 === null) { x0 = e.screenX; y0 = e.screenY; return; } if (Math.hypot(e.screenX - x0, e.screenY - y0) > 12) black(false); };
    const full = () => { if (!document.fullscreenElement && Date.now() - t0 > 900) put({ black: false }); };
    addEventListener('keydown', out, true); addEventListener('pointerdown', out, true); addEventListener('pointermove', move); document.addEventListener('fullscreenchange', full);
    return () => { removeEventListener('keydown', out, true); removeEventListener('pointerdown', out, true); removeEventListener('pointermove', move); document.removeEventListener('fullscreenchange', full); }; }, []);
  return <div class="black" role="button" aria-label="الشاشة مطفأة والصوت شغال. المس الشاشة أو اضغط أي زر عشان ترجع" />;
}
addEventListener('keydown', e => { if (e.target instanceof HTMLInputElement || !cur() || deck.black) return; if (e.key === ' ' && !(e.target instanceof HTMLButtonElement) || e.key === 'MediaPlayPause') { e.preventDefault(); toggle(); } if (e.key === 'MediaTrackNext') step(1); if (e.key === 'MediaTrackPrevious') step(-1); });
export function DeckBar({ page }: { page: string }) {
  const d = useDeck(), c = cur(), ref = useRef<HTMLDivElement>(null), wide = page === 'now'; useEffect(() => { box = ref.current; }, []);
  useEffect(() => { document.documentElement.dataset.deck = c ? '1' : ''; }, [!!c]);
  const a = c?.v.from ?? 0, z = c?.v.to || d.d, p = c ? Math.min(1, Math.max(0, (d.t - a) / Math.max(1, z - a))) : 0;
  return <><div class={`deck ${c ? '' : 'off'} ${wide ? 'wide' : ''}`}><div class="tube" ref={ref} />
    {c && <div class="bar2"><input type="range" dir="ltr" min={0} max={Math.max(1, Math.floor(z - a))} value={Math.floor(d.t - a)} aria-label="مكانك في الأغنية" aria-valuetext={clock(d.t - a)} style={{ '--p': p }} onInput={e => seek(a + Number(e.currentTarget.value))} />
      <a class="what" href={wide ? c.href : '#/now'}><b>{c.t}</b><small role="status">{d.note || c.sub}</small></a>
      <div class="keys2" data-row><button onClick={() => step(-1)} aria-label="السابقة"><Icon i="prev" /></button><button class="go" onClick={toggle} aria-label={d.on ? 'وقّف' : 'شغّل'}><Icon i={d.on ? 'pause' : 'play'} /></button><button onClick={() => step(1)} aria-label="التالية"><Icon i="next" /></button></div>
      <time dir="ltr">{clock(d.t - a)} / {clock(z - a)}</time>
      <div class="side2"><button class={`t ${d.mix ? 'yes' : ''}`} aria-pressed={d.mix} onClick={() => { order = []; put({ mix: !d.mix }); }}>عشوائي</button><button class={`t ${d.loop ? 'yes' : ''}`} onClick={() => put({ loop: ((d.loop + 1) % 3) as 0 | 1 | 2 })}>{['بدون تكرار', 'كرّر الكل', 'كرّر الأغنية'][d.loop]}</button><button class="t dark" onClick={() => black(true)}>أطفئ الشاشة</button><button class="t" onClick={close} aria-label="أغلق المشغّل">إغلاق</button></div></div>}</div>{d.black && <Black />}</>;
}
export { get, ver, song };
