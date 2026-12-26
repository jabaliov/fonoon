import { useEffect, useRef, useState } from 'preact/hooks';
import type { Episode, Show, Video } from './types';
import { epKey, me, save, update } from './store';
import { away, Back, epName, isFull, isReel, label, siblings, watch } from './ui';
import { Icon, Still } from './paper';
import { clock, LANGS } from './text';
import { load } from './yt';

/** المشغّل الرسمي ليوتيوب. الأزرار تحت الفيديو وما تغطيه */
export function Player({ s, e, at }: { s: Show; e: Episode; at?: number }) {
  const p = me()!, box = useRef<HTMLDivElement>(null), yt = useRef<any>(null), now = useRef({ t: 0, d: 0 });
  const prior = p.seen[epKey(s.id, e.s, e.n)], tried = useRef(new Set<string>());
  const pick = (l: string) => e.v.filter(v => !v.x && v.l === l && !tried.current.has(v.id))[0];
  const langs = [...new Set(e.v.map(v => v.l))], [v, setV] = useState<Video | undefined>(() => pick(prior?.lang ?? p.lang) ?? pick('ar') ?? e.v.find(v => !v.x));
  const start = useRef(at ?? (prior && prior.at / (prior.dur || 1) < 0.92 ? prior.at : 0));
  const [t, setT] = useState(0), [d, setD] = useState(v?.d ?? 0), [on, setOn] = useState(false), [ended, setEnded] = useState(false), [note, setNote] = useState(away(e) ? 'صاحب هذا الفيديو يسمح بتشغيلها في يوتيوب فقط' : ''), [mark, setMark] = useState<number | null>(null), [text, setText] = useState(''), [wide, setWide] = useState(false);
  const list = siblings(s, e), i = list.indexOf(e), next = list[i + 1], prev = list[i - 1], cur = useRef(v); cur.current = v;
  const song = isReel(s.id); const keep = () => { if (song) return; const { t, d } = now.current; if (t > 5 && cur.current) save({ show: s.id, s: e.s, n: e.n, at: Math.floor(t), dur: Math.floor(d), lang: cur.current.l, when: Date.now() }); };
  const fail = () => {
    const bad = cur.current; if (!bad) return; tried.current.add(bad.id); start.current = now.current.t || start.current;
    const same = pick(bad.l), other = e.v.find(x => !x.x && !tried.current.has(x.id));
    if (same) { setNote(`هذي النسخة ما اشتغلت، شغّلنا ${same.by ? `نسخة ${same.by}` : 'نسخة ثانية'}`); setV(same); } else if (other) { setNote(`ما فيه نسخة ${LANGS[bad.l]} شغالة، هذي ${LANGS[other.l]}`); setV(other); } else { setNote('هذا الفيديو ما يشتغل هنا حاليًا'); setV(undefined); }
  };
  useEffect(() => {
    if (!v) return; let dead = false, timer = 0, n = 0;
    load().then(() => {
      if (dead || !box.current) return; const el = document.createElement('div'); box.current.replaceChildren(el);
      yt.current = new window.YT.Player(el, { videoId: v.id, width: '100%', height: '100%', playerVars: { autoplay: 1, start: Math.floor(start.current), rel: 0, playsinline: 1, hl: 'ar', origin: location.origin },
        events: { onReady: (x: any) => x.target.playVideo(), onError: fail, onStateChange: (x: any) => { setOn(x.data === 1); if (x.data === 1) setEnded(false); if (x.data === 0) { now.current.t = now.current.d; keep(); if (song && next) { location.hash = watch(s, next); return; } setEnded(true); setWide(false); } if (x.data === 2) keep(); } } });
      timer = window.setInterval(() => { const y = yt.current; if (!y?.getCurrentTime) return; const a = y.getCurrentTime() || 0, b = y.getDuration() || v.d; now.current = { t: a, d: b }; setT(a); setD(b); if (++n % 15 === 0 && y.getPlayerState() === 1) keep(); }, 1000);
    }, () => setNote('ما قدرنا نوصل ليوتيوب. تأكد من الإنترنت.'));
    return () => { dead = true; clearInterval(timer); keep(); try { yt.current?.destroy(); } catch { /* المشغّل ما جهز */ } yt.current = null; };
  }, [v?.id]);
  const toggle = () => { const y = yt.current; if (y?.getPlayerState) y.getPlayerState() === 1 ? y.pauseVideo() : y.playVideo(); };
  const jump = (x: number) => { yt.current?.seekTo?.(Math.max(0, now.current.t + x), true); };
  // شاشة كاملة: الأسهم للتقديم، وأي زر ثاني يرجّع الأزرار
  useEffect(() => { if (!wide) return; const f = (k: KeyboardEvent) => { if (k.key === 'ArrowLeft') jump(10); else if (k.key === 'ArrowRight') jump(-10); else if (k.key === 'Enter' || k.key === ' ') toggle(); else setWide(false); k.preventDefault(); k.stopPropagation(); }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true); }, [wide]);
  useEffect(() => { const f = (k: KeyboardEvent) => { if (k.target instanceof HTMLInputElement) return; if (k.key === ' ' && !(k.target instanceof HTMLButtonElement) || k.key === 'MediaPlayPause') { k.preventDefault(); toggle(); } if (k.key === 'f') setWide(true); }; addEventListener('keydown', f); const z = () => { yt.current?.pauseVideo?.(); keep(); }; addEventListener('fonoonpause', z); addEventListener('pagehide', z); return () => { removeEventListener('keydown', f); removeEventListener('fonoonpause', z); removeEventListener('pagehide', z); }; }, []);
  const open = () => { const id = (v ?? e.v.find(x => !tried.current.has(x.id)) ?? e.v[0]).id; if (!v) { save({ show: s.id, s: e.s, n: e.n, at: e.v[0].d, dur: e.v[0].d, lang: e.v[0].l, when: Date.now() }); setEnded(true); } if (window.FonoonTV) window.FonoonTV.openYouTube(id, Math.floor(now.current.t)); else window.open(`https://www.youtube.com/watch?v=${id}&t=${Math.floor(now.current.t)}s`, '_blank', 'noopener'); };
  return <div class={`player ${wide ? 'wide' : ''}`}><div class="screen"><div class="frame" ref={box} />{!v && <><Still id={e.v[0].id} big /><div class="empty"><p>{note}</p><button class="btn main" data-start onClick={open}><Icon i="play" />افتحها في يوتيوب</button></div></>}</div>
    <div class="desk"><div class="now"><Back /><div class="title"><h1><a href={`#/show/${s.id}`}>{s.ar}</a></h1><p>{song ? `${e.of ? `${e.of}: ` : ''}${e.t.ar}` : label(s, e)}{!song && !isFull(e) && e.t[v?.l ?? 'ar'] ? `: ${epName(s, e, v?.l)}` : ''}</p></div>{v && <time dir="ltr">{clock(t)} / {clock(d)}</time>}</div>
      {v && <input type="range" dir="ltr" min={0} max={Math.max(1, Math.floor(d))} value={Math.floor(t)} aria-label={isFull(e) ? 'مكانك في العمل' : 'مكانك في الحلقة'} aria-valuetext={clock(t)} style={{ '--p': d ? t / d : 0 }} onInput={x => { const n = Number(x.currentTarget.value); setT(n); yt.current?.seekTo?.(n, true); }} onKeyDown={k => { if (k.key === 'ArrowLeft' || k.key === 'ArrowRight') { k.preventDefault(); jump(k.key === 'ArrowLeft' ? -10 : 10); } }} />}
      {note && v && <p class="note" role="status">{note}</p>}
      {mark === null ? <div class="tools" data-row>{ended && next && <a class="btn main" href={watch(s, next)}><Icon i="next" />{label(s, next)}</a>}
        {v && <><button class={`btn ${ended ? '' : 'main'}`} data-start onClick={toggle}><Icon i={on ? 'pause' : 'play'} />{on ? 'وقّف' : 'شغّل'}</button><button class="btn" onClick={() => setWide(true)}><Icon i="full" />ملء الشاشة</button>{d > 5400 && <><button class="btn" onClick={() => jump(-600)}>ارجع 10 دقائق</button><button class="btn" onClick={() => jump(600)}>قدّم 10 دقائق</button></>}</>}
        {prev && <a class="btn" href={watch(s, prev)}><Icon i="prev" />السابقة</a>}{next && !ended && <a class="btn" href={watch(s, next)}><Icon i="next" />التالية</a>}
        {v && !song && <button class="btn" onClick={() => { yt.current?.pauseVideo?.(); setMark(Math.floor(now.current.t)); }}><Icon i="flag" />احفظ اللحظة</button>}{v && <button class="btn" onClick={open}>يوتيوب</button>}</div>
        : <form class="tools" onSubmit={x => { x.preventDefault(); if (!text.trim()) return; update(m => ({ moments: [{ show: s.id, s: e.s, n: e.n, at: mark, text: text.trim() }, ...m.moments] })); setMark(null); setText(''); setNote('انحفظت. تلقاها في البحث وفي مكتبتك'); yt.current?.playVideo?.(); }}><input value={text} ref={x => x?.focus()} maxLength={90} placeholder="وش صار هنا؟ مثلًا: إيميلي تقول لسالي ماما" aria-label="وصف اللحظة" onInput={x => setText(x.currentTarget.value)} /><button class="btn main" disabled={!text.trim()}>احفظ عند {clock(mark)}</button><button type="button" class="btn" onClick={() => setMark(null)}>إلغاء</button></form>}
      {!song && v && (langs.length > 1 || e.v.filter(x => !x.x).length > langs.length) && <div class="facet" data-row><span>{langs.length > 1 ? 'الدبلجة' : 'النسخ'}</span><div>{e.v.filter(x => !x.x).map(x => <button class="chip" key={x.id} aria-pressed={x.id === v?.id} onClick={() => { start.current = now.current.t * (x.d / (now.current.d || x.d)); setNote(''); setV(x); update(() => ({ lang: x.l })); }}>{langs.length > 1 ? <>{LANGS[x.l] ?? x.l}<small>{x.by}</small></> : x.by}</button>)}</div></div>}</div></div>;
}
