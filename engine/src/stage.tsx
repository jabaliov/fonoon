/** المسرح: الوصول للمسرحية بأهلها وسنتها وبلدها */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Show, Who } from './types';
import { Icon, Scene } from './paper';
import { cover, meta, PlayLink, Rail, ShowCard, ThemeCard, watch, WhoCard, whoShow, works } from './ui';
import { decade } from './search';
import { jump } from './nav';
import { W } from './words';
import { isTV } from './tv';
import { norm, score } from './text';
export const JOBS: [string, string][] = [['تمثيل', W.actors], ['إخراج', 'المخرجون'], ['تأليف', 'الكتّاب'], ['إنتاج', 'شركات الإنتاج'], ['فرقة', 'الفرق'], ['ألحان', 'الملحنون']];
interface Part { show: Show; job: string; role?: string }
let last: Show[] | null = null, book = new Map<string, Part[]>();
/** كل اسم وأعماله. يتحسب مرة واحدة لكل فهرس */
export function folk(shows: Show[]) {
  if (last === shows || (last && last.length === shows.length && last[0] === shows[0])) return book;
  last = shows; book = new Map(); const add = (n: string, p: Part) => { const l = book.get(n); if (l) l.push(p); else book.set(n, [p]); };
  for (const show of shows) { for (const c of show.cast ?? []) add(c.actor, { show, job: 'تمثيل', role: c.role }); for (const c of show.crew ?? []) add(c.name, { show, job: c.job }); }
  return book;
}
const uniq = (l: Part[]) => [...new Set(l.map(x => x.show))], pop = (s: Show) => s.pop ?? 0;
const top = (shows: Show[], job: string) => [...folk(shows)].flatMap(([name, l]) => { const list = uniq(l.filter(x => x.job === job)); return list.length ? [{ name, list }] : []; }).sort((a, b) => b.list.length - a.list.length || a.name.localeCompare(b.name, 'ar'));
const best = (l: Show[]) => [...l].sort((a, b) => pop(b) - pop(a))[0];
const face = (name: string) => `#/voice/${encodeURIComponent(name)}`;
let faces: Record<string, string> = {};
export const portraits = (f?: Record<string, string>) => { faces = f ?? {}; };
const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/', file = (p: string) => `https://commons.wikimedia.org/wiki/File:${p.split('/')[p.startsWith('thumb/') ? 3 : 2]}`;
/** بطاقة الاسم: صورته الحرة إن وُجدت، وإلا اسمه فقط. ما نحط لقطة ممكن تكون لغيره */
const Name = ({ name, list, start }: { name: string; list: Show[]; start?: boolean }) => <a class={`door star ${faces[name] ? '' : 'plain'}`} href={face(name)} {...(start ? { 'data-start': true } : {})}>{faces[name] && <img src={COMMONS + faces[name]} alt="" loading="lazy" />}<span><b>{name}</b><small>{works(list.length)}</small></span></a>;
const era = (y: number) => Math.floor(y / 10) * 10;

/** أبواب الرئيسية: نجوم، ثم سنوات */
export function Playbill({ shows, who = [] }: { shows: Show[]; who?: Who[] }) {
  const stars = useMemo(() => { const l = top(shows, 'تمثيل').filter(x => x.list.length > 3), fame = (x: { list: Show[] }) => x.list.reduce((a, s) => a + (s.classic ? 6 : 1), 0); return [...l.filter(x => faces[x.name]).sort((a, b) => fame(b) - fame(a)), ...l.filter(x => !faces[x.name])].slice(0, 16); }, [shows]), eras = [...new Set(shows.filter(s => s.year).map(s => era(s.year!)))].sort();
  return <>{who.length > 3 && <Rail title={W.whoDoor} href="#/who">{who.slice(0, 14).map(w => <WhoCard key={w.id} w={w} of={shows.find(s => s.id === w.show)?.ar} />)}<a class="more" href="#/who"><b>الكل</b></a></Rail>}{stars.length > 3 && <Rail title={W.starDoor} href="#/voices">{stars.map(x => <Name key={x.name} {...x} />)}<a class="more" href="#/voices"><b>الكل</b></a></Rail>}
    {eras.length > 1 && <section class="eras"><h2><a href="#/years">أو ارجع لزمنها</a></h2><div data-row>{eras.map(d => <a key={d} href={`#/years?d=${d}`}>{d >= 2000 ? d : decade(d)}</a>)}</div></section>}</>;
}
/** سطر لكل مهنة، وكل اسم يفتح أعماله */
export function Credits({ s }: { s: Show }) {
  const by = JOBS.slice(1).flatMap(([j]) => { const l = (s.crew ?? []).filter(c => c.job === j); return l.length ? [[j, l.map(c => c.name)] as const] : []; });
  return by.length ? <dl class="bill">{by.map(([j, l]) => <div key={j}><dt>{j}</dt><dd>{l.map((n, i) => <>{i > 0 && ' و'}<a href={face(n)}>{n}</a></>)}</dd></div>)}</dl> : null;
}
/** مسرحيات فيها أكثر الوجوه نفسها، وإذا ما فيه فمن نفس النوع والزمن */
export function Like({ s, shows }: { s: Show; shows: Show[] }) {
  const { same, near } = useMemo(() => {
    const m = new Map<Show, number>(), f = folk(shows); for (const n of [...(s.cast ?? []).map(c => c.actor), ...(s.crew ?? []).map(c => c.name)]) for (const x of new Set(uniq(f.get(n) ?? []))) if (x !== s) m.set(x, (m.get(x) ?? 0) + 1);
    const same = [...m].sort((a, b) => b[1] - a[1] || pop(b[0]) - pop(a[0])).slice(0, 14).map(x => x[0]);
    const near = shows.filter(x => x !== s && !same.includes(x) && x.country === s.country && x.genres[0] === s.genres[0] && (!s.year || (x.year && Math.abs(x.year - s.year) < 6))).sort((a, b) => pop(b) - pop(a)).slice(0, 14);
    return { same, near };
  }, [s, shows]);
  return <>{same.length > 0 && <Rail title={W.same}>{same.map(x => <ShowCard key={x.id} s={x} />)}</Rail>}{near.length > 2 && <Rail title={s.year ? 'من نفس الزمن' : W.nearIt}>{near.map(x => <ShowCard key={x.id} s={x} />)}</Rail>}</>;
}
const STEP = 96;
/** قائمة طويلة نكبّرها عند الطلب */
export function Long<T>({ list, children, cls }: { list: T[]; cls: string; children: (x: T, i: number) => any }) {
  const [n, setN] = useState(STEP); useEffect(() => setN(STEP), [list.length]);
  
  // بالريموت: القائمة تكمّل لحالها قبل ما توصل آخرها
  const on = (e: FocusEvent) => { const b = e.currentTarget as HTMLElement; let x = e.target as HTMLElement | null; while (x && x.parentElement !== b) x = x.parentElement; if (x && list.length > n && b.children.length - [...b.children].indexOf(x) < 18) setN(n + STEP); };
  return <><div class={cls} onFocusIn={isTV() ? on : undefined}>{list.slice(0, n).map(children)}</div>{list.length > n && <div class="row end"><button class="btn" onClick={() => setN(n + STEP * 2)}>أظهر أكثر، باقي {list.length - n}</button></div>}</>;
}
export function Stars({ shows, job }: { shows: Show[]; job: string }) {
  const all = useMemo(() => JOBS.map(([j, t]) => ({ j, t, list: top(shows, j) })).filter(x => x.list.length > 2), [shows]), cur = all.find(x => x.j === job) ?? all[0], [q, setQ] = useState('');
  useEffect(() => setQ(''), [job]); if (!cur) return null; const list = norm(q) ? cur.list.filter(x => score(norm(q), norm(x.name)) > 0) : cur.list, big = norm(q) ? [] : list.slice(0, 8).filter(x => x.list.length > 3);
  return <div class="page"><h1 class="sr">{cur.t}</h1><div class="sides flat" data-row>{all.map(x => <a key={x.j} href={`#/voices?job=${encodeURIComponent(x.j)}`} aria-current={x === cur ? 'true' : undefined}>{x.t}</a>)}</div>
    {!isTV() && <label class="search small"><Icon i="search" /><input type="search" value={q} placeholder={`ابحث في ${cur.list.length} اسم`} aria-label={`ابحث في ${cur.t}`} onInput={e => setQ(e.currentTarget.value)} /></label>}
    {big.length > 3 && <div class="doors">{big.map((x, i) => <Name key={x.name} {...x} start={!i} />)}</div>}
    <Long list={list.slice(big.length > 3 ? big.length : 0)} cls="people">{x => <a class="person" key={x.name} href={face(x.name)}><b>{x.name}</b><small>{works(x.list.length)}</small></a>}</Long>
    {!list.length && <p class="about">ما لقينا «{q}» هنا. جرّب مهنة ثانية من فوق.</p>}</div>;
}
export function Star({ shows, name }: { shows: Show[]; name: string }) {
  const parts = folk(shows).get(name) ?? [], list = uniq(parts).sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999) || pop(b) - pop(a)), years = list.flatMap(s => s.year ?? []);
  const jobs = JOBS.filter(([j]) => parts.some(p => p.job === j)).map(x => x[0]), with_ = new Map<string, number>();
  for (const s of list) for (const n of new Set([...(s.cast ?? []).map(c => c.actor), ...(s.crew ?? []).map(c => c.name)])) if (n !== name) with_.set(n, (with_.get(n) ?? 0) + 1);
  const mates = [...with_].filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 12); if (!list.length) return <div class="page"><h1>{name}</h1><p class="about">{W.none}</p></div>;
  const first = best(list);
  return <><section class="hero slim"><Scene pic={cover(first)} /><div class="say"><h1>{name}</h1><p class="facts"><span>{works(list.length)}</span>{jobs.length > 0 && <span>{jobs.map(j => j === 'تمثيل' ? W.acting : j).join(' و')}</span>}{years.length > 1 && years[0] !== years[years.length - 1] && <span>من {years[0]} إلى {years[years.length - 1]}</span>}</p><div class="row" data-row><a class="btn main" data-start href={`#/show/${first.id}`}><Icon i="play" />{W.best}: {first.ar}</a></div></div>{faces[name] && <a class="face" href={file(faces[name])} target="_blank" rel="noopener"><img src={COMMONS + faces[name]} alt={name} /><small>الصورة من ويكيميديا كومنز</small></a>}</section>
    <div class="lift page"><h2>الأعمال بالترتيب</h2><Long list={list} cls="grid">{s => { const r = parts.filter(p => p.show === s), role = r.map(x => x.role).filter(Boolean).join('، '); return <div key={s.id}><ShowCard s={s} />{(role || jobs.length > 1) && <small class="did">{role ? W.acting === 'تمثيل' ? `بدور ${role}` : role : r.map(x => x.job).join(' و')}</small>}</div>; }}</Long>
      {mates.length > 0 && <><h2>وجوه تتكرر معه</h2><div class="people">{mates.map(([n, c]) => <a class="person" key={n} href={face(n)}><b>{n}</b><small>معًا في {works(c)}</small></a>)}</div></>}</div></>;
}
/** خط زمني: عقد، ثم كل سنة ومسرحياتها */
export function Years({ shows }: { shows: Show[] }) {
  const dated = shows.filter(s => s.year), eras = [...new Set(dated.map(s => era(s.year!)))].sort(), want = Number(new URLSearchParams(location.hash.split('?')[1]).get('d')), d = eras.includes(want) ? want : eras.includes(W.year0) ? W.year0 : eras[0];
  const list = dated.filter(s => era(s.year!) === d), years = [...new Set(list.map(s => s.year!))].sort();
  return <div class="page"><h1 class="sr">السنوات</h1><div class="sides flat" data-row>{eras.map(x => <a key={x} href={`#/years?d=${x}`} aria-current={x === d ? 'true' : undefined}>{x >= 2000 ? x : decade(x)}</a>)}</div>
    <div class="facet letters" data-row><div>{years.map(y => <button class="chip" key={y} onClick={() => jump(document.querySelector(`#y${y} a`))}>{y}<small>{list.filter(s => s.year === y).length}</small></button>)}</div></div>
    {years.map((y, i) => <section class="year" id={`y${y}`} key={y}><h2>{y}</h2><div class="grid">{list.filter(s => s.year === y).sort((a, b) => pop(b) - pop(a)).map((s, k) => <ShowCard key={s.id} s={s} start={!i && !k} />)}</div></section>)}
    {shows.length > dated.length && <p class="about">{works(shows.length - dated.length)} {W.noYear} <a href="#/all">{W.whole2}</a>.</p>}</div>;
}
const LEN: [string, (s: Show) => boolean][] = [['ساعة أو أقل', s => mins(s) <= 65], ['ساعتين تقريبًا', s => mins(s) > 65 && mins(s) <= 140], ['سهرة طويلة', s => mins(s) > 140]], mins = (s: Show) => s.episodes.reduce((a, e) => a + e.v[0].d, 0) / 60;
/** سؤالان ومسرحية واحدة، بدل ما يحتار بين المئات */
export function Pick({ shows }: { shows: Show[] }) {
  const [len, setLen] = useState(''), [genre, setGenre] = useState(''), [land, setLand] = useState(''), [n, setN] = useState(0);
  const tally = (f: (s: Show) => string[]) => { const c = new Map<string, number>(); for (const s of shows) for (const v of f(s)) c.set(v, (c.get(v) ?? 0) + 1); return [...c].sort((a, b) => b[1] - a[1]).filter(x => x[1] > 4).slice(0, 7).map(x => x[0]); };
  const pool = shows.filter(s => (!len || LEN.find(x => x[0] === len)![1](s)) && (!genre || s.genres.includes(genre)) && (!land || s.country?.split('، ').includes(land)));
  const deck = useMemo(() => pool.map(s => [Math.random() * (1 + Math.min(4, pop(s) / 25)), s] as const).sort((a, b) => b[0] - a[0]).map(x => x[1]), [len, genre, land, shows]), s = deck[n % deck.length];
  const ask = (label: string, opts: string[], v: string, set: (x: string) => void) => <div class="facet" data-row><span>{label}</span><div>{opts.map(o => <button class="chip" key={o} aria-pressed={o === v} onClick={() => { set(o === v ? '' : o); setN(0); }}>{o}</button>)}</div></div>;
  return <><section class="hero"><Scene pic={s ? cover(s) : ''} /><div class="say" key={s?.id}>{s ? <><h1>{s.ar}</h1><p class="facts"><span>{meta(s)}</span>{s.country && <span>{s.country}</span>}</p>{!!s.cast?.length && <p class="about">{s.cast.slice(0, 5).map(c => c.actor).join('، ')}</p>}<div class="row" data-row><PlayLink s={s} start /><button class="btn" onClick={() => setN(n + 1)}><Icon i="next" />{W.other}</button><a class="btn" href={`#/show/${s.id}`}>{W.aboutIt}</a></div></> : <><h1>{W.noPick}</h1><p class="about">شيل شرطًا وجرّب.</p></>}</div></section>
    <div class="lift page"><h2>كم عندك وقت؟ وإيش مزاجك؟</h2><div class="facets">{ask('الوقت', LEN.map(x => x[0]), len, setLen)}{ask('النوع', tally(x => x.genres), genre, setGenre)}{ask('البلد', tally(x => x.country?.split('، ') ?? []), land, setLand)}</div></div></>;
}

/** كل الشخصيات، مجموعة حسب عملها */
export function Whos({ who, shows }: { who: Who[]; shows: Show[] }) {
  const by = [...new Set(who.map(w => w.show))];
  return <div class="page"><header class="head"><h1>الشخصيات</h1></header><p class="about">اضغط شخصية، وتطلع لك حلقاتها ومقاطعها على طول.</p>{by.map(id => { const s = shows.find(x => x.id === id); return <section key={id}><h2>{s ? <a href={`#/show/${id}`}>{s.ar}</a> : who.find(w => w.show === id)!.eps[0]?.of}</h2><div class="doors">{who.filter(w => w.show === id).map(w => <WhoCard key={w.id} w={w} />)}</div></section>; })}</div>;
}
export function WhoPage({ w, shows, who }: { w: Who; shows: Show[]; who: Who[] }) {
  const r = whoShow(w), s = shows.find(x => x.id === w.show), eps = r.episodes.slice(0, w.eps.length), clips = r.episodes.slice(w.eps.length), rest = who.filter(x => x.show === w.show && x !== w);
  return <><section class="hero"><Scene pic={w.pic} /><div class="say"><h1>{w.name}</h1><div class="facts" data-row>{s && <a href={`#/show/${s.id}`}>{s.ar}</a>}{w.by && <a href={face(w.by)}>{w.by}</a>}</div>{w.say && <p class="about">{w.say}</p>}
    <div class="row" data-row>{r.episodes[0] && <a class="btn main" data-start href={watch(r, r.episodes[0])}><Icon i="play" />{eps.length ? 'شغّل حلقاته ورا بعض' : 'شغّلها ورا بعض'}</a>}{s && <a class="btn" href={`#/show/${s.id}`}>كل حلقات {s.ar}</a>}</div></div></section>
    <div class="lift page">{eps.length > 0 && <><h2>حلقات كاملة</h2><div class="grid">{eps.map(e => <ThemeCard key={e.n} e={e} />)}</div></>}{clips.length > 0 && <><h2>مقاطع</h2><div class="grid">{clips.map(e => <ThemeCard key={e.n} e={e} />)}</div></>}
      {rest.length > 0 && <Rail title="ومعه في نفس العمل">{rest.map(x => <WhoCard key={x.id} w={x} />)}</Rail>}</div></>;
}
