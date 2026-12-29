import { render } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import 'virtual:look';
import type { Catalog, Show } from './types';
import { adopt, get, me, ownShow, settle, useStore } from './store';
import { focusTop, install, remember, restore } from './nav';
import { Add, All, Import, Memories, Reel, ShelfPage, Works, Home, Mine, Profiles, Search, ShowPage, Suggest, Unlock, Voice, Voices, leave } from './views';
import { Trail } from './trail';
import { isTV, Mood } from './tv';
import { connect } from './remote';
import { EXTRA, startFamily, UpdateTab } from './family';
import { Player } from './player';
import { Avatar, Scene } from './paper';
import { STAGE, W } from './words';
import { Pick, portraits, Star, Stars, WhoPage, Whos, Years } from './stage';
import { fetchAll } from './load';
import { Back, cover, Empty, fill, find, isReel, sceneShow, songShow, themeShow, whoShow } from './ui';
const route = () => { const [path, q] = (location.hash.slice(1) || '/').split('?'); return { key: location.hash || '#/', path, parts: path.split('/').filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(q) }; };
if (window.FonoonTV || /[?&]tv/.test(location.search)) document.documentElement.dataset.tv = '1';
/** صفحات داخلية: لها زر رجوع، وتحدد قسمها في القائمة */
const DEEP = /^(apps|update|install|type|suggest|pick|who|show|voice|voices|shelf|all|themes|scenes|songs)$/, UNDER: Record<string, string> = { suggest: 'me', apps: 'me', update: 'me', install: 'me', type: 'me', shelf: 'explore', all: 'explore', voices: 'explore', voice: 'explore', themes: 'memories', scenes: 'memories', songs: 'memories', pick: 'explore', who: 'explore', ...(STAGE && { voices: 'voices', voice: 'voices' }) };
function App() {
  useStore(); const [cat, setCat] = useState<Catalog | null>(null), [bad, setBad] = useState(false), [r, setR] = useState(route()), p = me();
  const fetchCat = () => { setBad(false); fetch('./catalog.json').then(x => { if (!x.ok) throw 0; return x.json(); }).then((c: Catalog) => { adopt(c.shows); portraits(c.faces); setCat(c); }).catch(() => setBad(true)); };
  useEffect(() => { fetchCat(); let old = location.hash; const f = (e: HashChangeEvent) => { remember(e.oldURL ? new URL(e.oldURL).hash : old); old = location.hash; setR(route()); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  // المسلسلات اللي بدأها: نكمل قراءة حلقاتها عشان «كمّل» يوصل لمكانه
  const [, turn] = useState(0); useEffect(() => { const ids = new Set(Object.values(p?.seen ?? {}).map(x => x.show)), l = cat?.shows.filter(s => s.more && ids.has(s.id)) ?? []; if (l.length) Promise.allSettled(l.map(fetchAll)).then(() => turn(n => n + 1)); }, [cat, p?.id]);
  const where = r.path;
  useLayoutEffect(() => { if (!r.params.has('q')) scrollTo(0, 0); if (cat) restore(location.hash); }, [where, !!cat, p?.id]);
  if (bad) return <div class="gate"><h1>{W.fail}</h1><p>تأكد من الإنترنت وجرّب مرة ثانية.</p><button class="btn main" data-start onClick={fetchCat}>جرّب مرة ثانية</button></div>;
  if (!cat) return <div class="gate wait" aria-label="نحمّل"><img src="./icon.svg" alt="" /><i /></div>;
  if (!p) return <Profiles pic={cover(cat.shows.find(s => s.id === W.pic) ?? cat.shows[0])} />;
  const every = [...get().own.map(ownShow), ...cat.shows], shows = p.kids ? every.filter(s => s.kids || s.family) : every, [a, id, s, n] = r.parts, themes = themeShow([...cat.themes, ...shows.filter(s => s.own && s.theme && !cat.themes.some(t => t.id === s.theme)).map(s => ({ id: s.theme!, t: s.ar, d: 0 }))]), scenes = sceneShow(p.kids ? [] : cat.scenes ?? []), songs = songShow(cat.songs ?? []), shelves = cat.shelves ?? [], shelf = a === 'shelf' && fill(shelves, shows).find(x => x.id === id), who = p.kids ? [] : cat.who ?? [], one = who.find(w => w.id === (a === 'who' ? id : id?.replace(/^who-/, ''))), show = id?.startsWith('who-') && one ? whoShow(one) : id === 'themes' ? themes : id === 'scenes' ? scenes : id === 'songs' ? songs : shows.find(x => x.id === id);
  const page = () => {
    if (!a) return <Home shows={shows} themes={themes} shelves={shelves} who={who} />; if (a === 'who') return one ? <WhoPage key={id} w={one} shows={shows} who={who} /> : <Whos who={who} shows={shows} />; if (a === 'all' || (a === 'explore' && [...r.params].length)) return <All shows={shows} params={r.params} />; if (a === 'explore') return <Works shows={shows} shelves={shelves} />; if (shelf) return <ShelfPage key={id} x={shelf} />; if (a === 'memories') return <Memories themes={themes} scenes={scenes} songs={songs} />; if (a === 'search') return <Search cat={cat} shelves={shelves} themes={themes} scenes={scenes} songs={songs} shows={shows} params={r.params} />;
    if (!p.kids && a && EXTRA.hasOwnProperty(a)) { const X = EXTRA[a]; return <X key={a} />; }
    if (STAGE && a === 'years') return <Years shows={shows} />; if (STAGE && a === 'pick') return <Pick shows={shows} />; if (a === 'voices') return STAGE ? <Stars shows={shows} job={r.params.get('job') ?? ''} /> : <Voices shows={shows} />; if (a === 'voice') return STAGE ? <Star key={id} shows={shows} name={id} /> : <Voice shows={shows} name={id} />; if (a === 'me') return <Mine shows={shows} />; const reel = a === 'show' ? id : a; if (isReel(reel)) return <Reel key={reel} s={reel === 'themes' ? themes : reel === 'songs' ? songs : scenes} />; if (a === 'import' && !p.kids) return <Import raw={id ?? ''} />; if (a === 'add' && !p.kids) return <Add />; if (a === 'suggest' && !p.kids) return <Suggest />; if (a === 'unlock') return <Unlock />;
    if ((a === 'show' || a === 'watch') && show?.more) return <More s={show} done={() => { turn(n => n + 1); setTimeout(() => { if (!document.activeElement?.closest('main')) restore(location.hash); }, 60); }} />;
    if (a === 'show' && show) return <ShowPage key={id} s={show} who={who.filter(w => w.show === id)} shows={shows} themes={themes} scenes={scenes} songs={songs} />; const e = show && find(show, { s: Number(s), n: Number(n) });
    if (a === 'watch' && show && e) return <Player key={r.key} s={show} e={e} at={r.params.has('t') ? Number(r.params.get('t')) : undefined} />;
    return <Empty href="#/" label="الرئيسية">هذي الصفحة غير موجودة.</Empty>;
  };
  const tabs: [string, string][] = [['', 'الرئيسية'], ['explore', __APP__.works ?? 'الأعمال'], ...(themes.episodes.length || scenes.episodes.length ? [['memories', 'الذكريات'] as [string, string]] : []), ...(STAGE ? [['voices', __APP__.people], ['years', 'السنوات']] as [string, string][] : []), ['search', 'البحث'], ['me', 'مكتبتي']];
  return <>{isTV() && a !== 'watch' && <Mood />}{a !== 'watch' && <nav data-row>{DEEP.test(a ?? '') && <Back />}<a class="logo" href="#/">{__APP__.name}</a><div>{tabs.map(([k, l]) => <a key={k} href={`#/${k}`} aria-current={(UNDER[a] ?? a ?? '') === k ? 'page' : undefined}>{l}</a>)}</div>{!p.kids && <UpdateTab />}<button class="self" onClick={leave} aria-label={`حساب ${p.name}، بدّل الحساب`}><Avatar p={p} /></button></nav>}<main>{page()}</main></>;
}
/** نقرأ بقية حلقات المسلسل، ثم تفتح صفحته */
function More({ s, done }: { s: Show; done: () => void }) {
  const [bad, setBad] = useState(false), go = () => { setBad(false); fetchAll(s).then(done, () => setBad(true)); }; useEffect(go, [s.id]);
  return <section class="hero"><Scene pic={cover(s)} /><div class="say"><h1>{s.ar}</h1><p class="about" role="status">{bad ? 'ما قدرنا نقرأ حلقاته. تأكد من الإنترنت.' : 'نجهّز الحلقات'}</p>{bad && <button class="btn main" data-start onClick={go}>جرّب مرة ثانية</button>}</div></section>;
}
settle(); connect(); startFamily();
const trail = new Trail(); trail.visit(location.hash); addEventListener('hashchange', e => { if (e.oldURL) trail.sync(new URL(e.oldURL).hash); trail.visit(location.hash); });
(window as any).fonoonBack = () => { if (!isTV() && document.querySelector('.player.wide')) { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; } const to = trail.back(location.hash); if (to === null) { if (!isTV() || scrollY < 40) return false; focusTop(); return true; } location.hash = to; return true; };
install(() => { if (!(window as any).fonoonBack()) window.FonoonTV?.exit(); });
render(<App />, document.getElementById('app')!);
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const sw = navigator.serviceWorker, had = !!sw.controller;
  // نسخة جديدة وصلت أول ما فتح: نعرضها مباشرة، إلا إذا كان يشاهد أو يكتب
  sw.addEventListener('controllerchange', () => { if (had && performance.now() < 20000 && !/^#\/(watch|add|search)/.test(location.hash) && document.activeElement?.tagName !== 'INPUT') location.reload(); });
  sw.register('./sw.js');
}
