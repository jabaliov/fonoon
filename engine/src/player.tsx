import { useEffect, useRef, useState } from 'preact/hooks';
import type { Episode, Show, Video } from './types';
import { done, epKey, forget, get, leaveTo, me, save, settle, update } from './store';
import { away, Back, epName, hunt, isFull, isReel, label, part, seasons, siblings, watch } from './ui';
import { Icon, Still } from './paper';
import { clock, LANGS } from './text';
import { load } from './yt';
import { W } from './words';
import { Field, isTV } from './tv';
import { lostAfter, spans } from './gap';
/** كم حلقة اشتغلت لحالها بدون ما يلمس الريموت */
let alone = 0;
addEventListener('keydown', () => { alone = 0; }, true);
const WAIT = 10, STAY = 3;

/** المشغّل الرسمي ليوتيوب. الأزرار تحت الفيديو وما تغطيه */
export function Player({ s, e, at }: { s: Show; e: Episode; at?: number }) {
  const p = me()!, box = useRef<HTMLDivElement>(null), yt = useRef<any>(null), now = useRef({ t: 0, d: 0 });
  const prior = p.seen[epKey(s.id, e.s, e.n)], tried = useRef(new Set<string>());
  const pick = (l: string) => e.v.filter(v => !v.x && v.l === l && !tried.current.has(v.id))[0];
  const langs = [...new Set(e.v.map(v => v.l))], here = () => pick(prior?.lang ?? p.lang) ?? pick('ar') ?? e.v.find(v => !v.x);
  // خيار «شغّل الحلقات في تطبيق يوتيوب». التترات والأغاني تبقى هنا عشان تشتغل ورا بعض
  const [via, setVia] = useState(isTV() && !p.kids && !isReel(s.id) && !!get().outside), [v, setV] = useState<Video | undefined>(() => via ? undefined : here());
  const start = useRef(at ?? (prior && prior.at / (prior.dur || 1) < 0.92 ? prior.at : 0));
  const [t, setT] = useState(0), [d, setD] = useState(v?.d ?? 0), [on, setOn] = useState(false), [ended, setEnded] = useState(false), [note, setNote] = useState(via ? 'نفتحها في يوتيوب' : away(e) ? 'صاحب هذا الفيديو يسمح بتشغيلها في يوتيوب فقط' : ''), [mark, setMark] = useState<number | null>(null), [text, setText] = useState(''), [wide, setWide] = useState(isTV() && !!v);
  /** الحلقة ممكن تكون قطعة من فيديو أطول، فوقتها يبدأ من أولها هي */
  const base = () => cur.current?.from ?? 0, skip = (x: number) => yt.current?.seekTo?.(x + base(), true);
  const tv = isTV(), [peek, setPeek] = useState(false), [aim, setAim] = useState<number | null>(null), [wait, setWait] = useState<number | null>(null), go = useRef({ to: null as number | null, n: 0, timer: 0 }), hush = useRef(0);
  const glance = (ms: number) => { setPeek(true); clearTimeout(hush.current); hush.current = window.setTimeout(() => setPeek(false), ms); };
  const list = siblings(s, e), i = list.indexOf(e), next = list[i + 1], prev = list[i - 1], cur = useRef(v); cur.current = v;
  const song = isReel(s.id), lost = song || isFull(e) ? [] : lostAfter(s.gap, e, next); const keep = () => { if (song) return; const { t, d } = now.current; if (t > 5 && cur.current) save({ show: s.id, s: e.s, n: e.n, at: Math.floor(t), dur: Math.floor(d), lang: cur.current.l, when: Date.now() }); };
  const fail = () => {
    const bad = cur.current; if (!bad) return; tried.current.add(bad.id); start.current = now.current.t || start.current;
    const same = pick(bad.l), other = e.v.find(x => !x.x && !tried.current.has(x.id));
    if (same) { setNote(`هذي النسخة ما اشتغلت، شغّلنا ${same.by ? `نسخة ${same.by}` : 'نسخة ثانية'}`); setV(same); } else if (other) { setNote(`ما فيه نسخة ${LANGS[bad.l]} شغالة، هذي ${LANGS[other.l]}`); setV(other); } else { setNote('هذا الفيديو ما يشتغل هنا حاليًا'); setV(undefined); setWide(false); }
    glance(5000);
  };
  useEffect(() => {
    if (!v) return; let dead = false, timer = 0, n = 0;
    const over = () => { now.current.t = now.current.d; keep(); if (song && next) { location.hash = watch(s, next); return; } setEnded(true); setWide(false); if (tv && next && !lost.length && !away(next) && alone < STAY) setWait(WAIT); };
    load().then(() => {
      if (dead || !box.current) return; const el = document.createElement('div'); box.current.replaceChildren(el);
      yt.current = new window.YT.Player(el, { videoId: v.id, width: '100%', height: '100%', playerVars: { autoplay: 1, start: Math.floor(start.current) + base(), rel: 0, playsinline: 1, hl: 'ar', origin: location.origin },
        events: { onReady: (x: any) => x.target.playVideo(), onError: fail, onStateChange: (x: any) => { setOn(x.data === 1); window.FonoonTV?.awake?.(x.data === 1 || x.data === 3); if (x.data === 1) setEnded(false); if (x.data === 0) over(); if (x.data === 2) keep(); } } });
      timer = window.setInterval(() => { const y = yt.current; if (!y?.getCurrentTime) return; const a = Math.max(0, (y.getCurrentTime() || 0) - base()), b = v.to ? v.d : y.getDuration() || v.d; now.current = { t: Math.min(a, b), d: b }; setT(now.current.t); setD(b); if (v.to && a >= b && y.getPlayerState() === 1) { y.pauseVideo(); over(); return; } if (++n % 15 === 0 && y.getPlayerState() === 1) keep(); }, 1000);
    }, () => setNote('ما قدرنا نوصل ليوتيوب. تأكد من الإنترنت.'));
    return () => { dead = true; clearInterval(timer); keep(); try { yt.current?.destroy(); } catch { /* المشغّل ما جهز */ } yt.current = null; };
  }, [v?.id]);
  const toggle = () => { const y = yt.current; if (y?.getPlayerState) y.getPlayerState() === 1 ? y.pauseVideo() : y.playVideo(); };
  const jump = (x: number) => { skip(Math.max(0, now.current.t + x)); };
  /** تقديم بالأسهم: كل ما طوّلت الضغط كبرت القفزة، وننقل الفيديو مرة وحدة لما توقف */
  const seek = (dir: number) => {
    const g = go.current; g.n = g.timer ? g.n + 1 : 0; const step = g.n < 6 ? 10 : g.n < 16 ? 30 : now.current.d > 5400 ? 300 : 60;
    g.to = Math.min(Math.max(0, now.current.d - 3), Math.max(0, (g.to ?? now.current.t) + dir * step)); setAim(g.to); glance(3500); clearTimeout(g.timer);
    g.timer = window.setTimeout(() => { skip(g.to!); now.current.t = g.to!; setT(g.to!); g.to = null; g.timer = 0; setAim(null); }, 500);
  };
  const hop = (e?: Episode) => { if (e) location.hash = watch(s, e); };
  // شاشة كاملة: يمين يقدّم ويسار يرجّع مثل اتجاه الشريط، وموافق يوقف ويطلّع الأزرار
  useEffect(() => { if (!wide) return; const f = (k: KeyboardEvent) => {
    if (k.key.startsWith('Media') || (tv && /^(Escape|GoBack|Backspace)$/.test(k.key))) return;
    if (k.key === 'ArrowLeft') seek(-1); else if (k.key === 'ArrowRight') seek(1); else if (k.key === 'Enter' || k.key === ' ') { toggle(); if (tv) setWide(false); } else setWide(false); k.preventDefault(); k.stopPropagation(); }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true); }, [wide]);
  useEffect(() => { const f = (k: KeyboardEvent) => { if (k.target instanceof HTMLInputElement && !k.key.startsWith('Media')) return; if (k.key === ' ' && !(k.target instanceof HTMLButtonElement) || k.key === 'MediaPlayPause') { k.preventDefault(); toggle(); } if (k.key === 'f') setWide(true); if (k.key === 'MediaFastForward') seek(1); if (k.key === 'MediaRewind') seek(-1); if (k.key === 'MediaTrackNext') hop(next); if (k.key === 'MediaTrackPrevious') hop(prev); if (k.key === 'MediaStop') yt.current?.pauseVideo?.(); }; addEventListener('keydown', f); const z = () => { yt.current?.pauseVideo?.(); keep(); }; addEventListener('fonoonpause', z); addEventListener('pagehide', z); return () => { removeEventListener('keydown', f); removeEventListener('fonoonpause', z); removeEventListener('pagehide', z); clearTimeout(hush.current); clearTimeout(go.current.timer); window.FonoonTV?.awake?.(false); }; }, []);
  // التلفاز: التحديد يرجع للزر الأهم كل ما ظهرت الأزرار، وتختفي لحالها وهو يشاهد
  useEffect(() => { if (tv && !wide && mark === null) document.querySelector<HTMLElement>('.tools .main,.screen .main')?.focus({ preventScroll: true }); }, [wide, ended, mark, v?.id]);
  useEffect(() => { if (!tv || wide || !on || mark !== null) return; let x = 0; const f = () => { clearTimeout(x); x = window.setTimeout(() => setWide(true), 6000); }; f(); addEventListener('keydown', f, true); return () => { clearTimeout(x); removeEventListener('keydown', f, true); }; }, [wide, on, mark]);
  useEffect(() => { if (wait === null) return; if (wait <= 0) { alone++; hop(next); return; } const x = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(x); }, [wait]);
  const saveMark = (words: string) => { if (!words.trim()) return; update(m => ({ moments: [{ show: s.id, s: e.s, n: e.n, at: mark!, text: words.trim() }, ...m.moments] })); setMark(null); setText(''); setNote('انحفظت. تلقاها في البحث وفي مكتبتك'); yt.current?.playVideo?.(); };
  const resumeWide = () => { const playing = yt.current?.getPlayerState?.() === 1; toggle(); if (tv && !playing) setWide(true); };
  const title = song ? `${e.of ? `${e.of}: ` : ''}${e.t.ar}` : `${__APP__.features.stage && !isReel(s.id) && !isFull(e) && seasons(s).length > 1 ? `${part(e.s)}، ` : ''}${label(s, e)}${!isFull(e) && e.t[v?.l ?? 'ar'] ? `: ${epName(s, e, v?.l)}` : ''}`, spot = aim ?? t;
  /** التلفاز: يوتيوب ياخذ الشاشة، ولما يرجع نحسب وين وصل */
  const send = () => { const x = v ?? here() ?? e.v[0], at = Math.floor(v ? now.current.t : start.current); leaveTo({ show: s.id, s: e.s, n: e.n, at, dur: Math.floor(d || x.d), lang: x.l, when: Date.now() }); window.FonoonTV!.openYouTube(x.id, at + (x.from ?? 0)); };
  useEffect(() => { if (via) send(); if (!tv) return;
    const f = () => { const g = settle(); if (!g) return; start.current = done(g) ? 0 : g.at; setEnded(done(g)); setT(g.at); now.current.t = g.at; skip(g.at);
      setNote(done(g) ? W.over : via ? `وقفت تقريبًا عند ${clock(g.at)}` : 'عندك يوتيوب مدفوع؟ من «مكتبتي» خلّ كل الحلقات تفتح فيه مباشرة'); };
    addEventListener('fonoonwake', f); return () => { removeEventListener('fonoonwake', f); forget(); }; }, []);
  const stay = () => { forget(); setNote(''); setEnded(false); setVia(false); setV(here()); setWide(true); };
  const open = () => { if (window.FonoonTV) return send(); const { id, from = 0 } = v ?? e.v.find(x => !tried.current.has(x.id)) ?? e.v[0]; if (!v) { save({ show: s.id, s: e.s, n: e.n, at: e.v[0].d, dur: e.v[0].d, lang: e.v[0].l, when: Date.now() }); setEnded(true); } window.open(`https://www.youtube.com/watch?v=${id}&t=${Math.floor(now.current.t) + from}s`, '_blank', 'noopener'); };
  return <div class={`player ${wide ? 'wide' : ''} ${tv && wide && peek ? 'peek' : ''} ${tv && mark !== null ? 'writing' : ''}`}><div class="screen"><div class="frame" ref={box} />{!v && <><Still id={e.v[0].id} big /><div class="empty"><p role="status">{note}</p><div class="row" data-row><button class={`btn ${ended && next ? '' : 'main'}`} data-start onClick={open}><Icon i="play" />{via && start.current > 0 ? `كمّلها في يوتيوب من ${clock(start.current)}` : ended ? 'أعدها في يوتيوب' : 'افتحها في يوتيوب'}</button>{via && here() && <button class="btn" onClick={stay}>شغّلها هنا</button>}</div></div></>}
      {tv && wide && <div class="strip" aria-hidden="true"><b>{note || (song ? title : `${s.ar}، ${title}`)}</b><i style={{ '--p': d ? spot / d : 0 }} /><time dir="ltr">{clock(spot)} / {clock(d)}</time></div>}</div>
    <div class="desk"><div class="now"><Back /><div class="title"><h1><a href={`#/show/${s.id}`}>{s.ar}</a></h1><p>{title}</p></div>{v && <time dir="ltr">{clock(t)} / {clock(d)}</time>}</div>
      {v && <input type="range" dir="ltr" min={0} max={Math.max(1, Math.floor(d))} value={Math.floor(t)} aria-label={isFull(e) ? W.spot : 'مكانك في الحلقة'} aria-valuetext={clock(t)} style={{ '--p': d ? t / d : 0 }} onInput={x => { const n = Number(x.currentTarget.value); setT(n); skip(n); }} onKeyDown={k => { if (k.key === 'ArrowLeft' || k.key === 'ArrowRight') { k.preventDefault(); jump(k.key === 'ArrowLeft' ? -10 : 10); } }} />}
      {note && v && <p class="note" role="status">{note}</p>}
      {lost.length > 0 && <p class="note gone" role="status">{lost.length > 1 ? 'بعدها ناقص: الحلقات' : 'بعدها ناقص: الحلقة'} {spans(lost).join(' و')}</p>}
      {mark === null ? <div class="tools" data-row>{ended && lost.length > 0 && !p.kids && <a class="btn main" href={hunt(s, e.s, lost[0])} target="_blank" rel="noopener"><Icon i="search" />ابحث عن الحلقة {lost[0]}</a>}{ended && next && <a class={`btn ${lost.length ? '' : 'main'}`} href={watch(s, next)}><Icon i="next" />{lost.length ? 'تجاوز إلى ' : ''}{label(s, next)}{wait !== null ? `، بعد ${wait}` : ''}</a>}{ended && wait !== null && <button class="btn" onClick={() => setWait(null)}>لا تشغّلها</button>}
        {v && <><button class={`btn ${ended ? '' : 'main'}`} data-start onClick={resumeWide}><Icon i={on ? 'pause' : 'play'} />{on ? 'وقّف' : 'شغّل'}</button><button class="btn" onClick={() => setWide(true)}><Icon i="full" />ملء الشاشة</button>{d > 5400 && <><button class="btn" onClick={() => jump(-600)}>ارجع 10 دقائق</button><button class="btn" onClick={() => jump(600)}>قدّم 10 دقائق</button></>}</>}
        {prev && <a class="btn" href={watch(s, prev)}><Icon i="prev" />السابقة</a>}{next && !ended && <a class="btn" href={watch(s, next)}><Icon i="next" />التالية</a>}
        {v && !song && <button class="btn" onClick={() => { yt.current?.pauseVideo?.(); setMark(Math.floor(now.current.t)); }}><Icon i="flag" />احفظ اللحظة</button>}{v && <button class="btn" onClick={open}>يوتيوب</button>}</div>
        : tv ? <Field value={text} on={setText} max={60} hint={`وش صار عند ${clock(mark)}؟`} done={() => saveMark(text || `لحظة من ${label(s, e)}`)} /> : <form class="tools" onSubmit={x => { x.preventDefault(); saveMark(text); }}><input value={text} ref={x => x?.focus()} maxLength={90} placeholder={W.markHint} aria-label="وصف اللحظة" onInput={x => setText(x.currentTarget.value)} /><button class="btn main" disabled={!text.trim()}>احفظ عند {clock(mark)}</button><button type="button" class="btn" onClick={() => setMark(null)}>إلغاء</button></form>}
      {!song && v && (langs.length > 1 || e.v.filter(x => !x.x).length > langs.length) && <div class="facet" data-row><span>{langs.length > 1 ? 'الدبلجة' : 'النسخ'}</span><div>{e.v.filter(x => !x.x).map(x => <button class="chip" key={x.id} aria-pressed={x.id === v?.id} onClick={() => { start.current = now.current.t * (x.d / (now.current.d || x.d)); setNote(''); setV(x); update(() => ({ lang: x.l })); }}>{langs.length > 1 ? <>{LANGS[x.l] ?? x.l}<small>{x.by}</small></> : x.by}</button>)}</div></div>}</div></div>;
}
