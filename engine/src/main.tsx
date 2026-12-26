import { render } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import '@fontsource-variable/reem-kufi/index.css'; import '@fontsource/ibm-plex-sans-arabic/400.css'; import '@fontsource/ibm-plex-sans-arabic/600.css'; import './style.css';
import type { Catalog } from './types';
import { adopt, get, me, ownShow, useStore } from './store';
import { install, remember, restore } from './nav';
import { Add, Explore, Import, Reel, Home, Mine, Profiles, Search, ShowPage, Unlock, Voice, Voices, leave, people } from './views';
import { Trail } from './trail';
import { Player } from './player';
import { Avatar } from './paper';
import { Back, cover, Empty, isReel, sceneShow, themeShow } from './ui';
const route = () => { const [path, q] = (location.hash.slice(1) || '/').split('?'); return { key: location.hash || '#/', path, parts: path.split('/').filter(Boolean).map(decodeURIComponent), params: new URLSearchParams(q) }; };
if (window.FonoonTV || /[?&]tv/.test(location.search)) document.documentElement.dataset.tv = '1';
function App() {
  useStore(); const [cat, setCat] = useState<Catalog | null>(null), [bad, setBad] = useState(false), [r, setR] = useState(route()), p = me();
  const fetchCat = () => { setBad(false); fetch('./catalog.json').then(x => { if (!x.ok) throw 0; return x.json(); }).then((c: Catalog) => { adopt(c.shows); setCat(c); }).catch(() => setBad(true)); };
  useEffect(() => { fetchCat(); let old = location.hash; const f = () => { remember(old); old = location.hash; setR(route()); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  const where = r.path;
  useLayoutEffect(() => { if (!r.params.has('q') && where !== '/explore') scrollTo(0, 0); if (cat) restore(location.hash); }, [where, !!cat, p?.id]);
  if (bad) return <div class="gate"><h1>ما قدرنا نحمّل الكرتون</h1><p>تأكد من الإنترنت وجرّب مرة ثانية.</p><button class="btn main" data-start onClick={fetchCat}>جرّب مرة ثانية</button></div>;
  if (!cat) return <div class="gate wait" aria-label="نحمّل"><i /></div>;
  if (!p) return <Profiles pic={cover(cat.shows.find(s => s.id === 'tom-sawyer') ?? cat.shows[0])} />;
  const every = [...get().own.map(ownShow), ...cat.shows], shows = p.kids ? every.filter(s => s.kids) : every, [a, id, s, n] = r.parts, themes = themeShow([...cat.themes, ...shows.filter(s => s.own && s.theme && !cat.themes.some(t => t.id === s.theme)).map(s => ({ id: s.theme!, t: s.ar, d: 0 }))]), scenes = sceneShow(p.kids ? [] : cat.scenes ?? []), show = id === 'themes' ? themes : id === 'scenes' ? scenes : shows.find(x => x.id === id);
  const page = () => {
    if (!a) return <Home shows={shows} themes={themes} scenes={scenes} />; if (a === 'explore') return <Explore shows={shows} params={r.params} />; if (a === 'search') return <Search cat={cat} themes={themes} scenes={scenes} shows={shows} params={r.params} />;
    if (a === 'voices') return <Voices shows={shows} />; if (a === 'voice') return <Voice shows={shows} name={id} />; if (a === 'me') return <Mine shows={shows} />; const reel = a === 'show' ? id : a; if (isReel(reel)) return <Reel key={reel} s={reel === 'themes' ? themes : scenes} />; if (a === 'import' && !p.kids) return <Import raw={id ?? ''} />; if (a === 'add' && !p.kids) return <Add />; if (a === 'unlock') return <Unlock />;
    if (a === 'show' && show) return <ShowPage key={id} s={show} themes={themes} scenes={scenes} />; const e = show?.episodes.find(x => x.s === Number(s) && x.n === Number(n));
    if (a === 'watch' && show && e) return <Player key={r.key} s={show} e={e} at={r.params.has('t') ? Number(r.params.get('t')) : undefined} />;
    return <Empty href="#/" label="الرئيسية">هذي الصفحة غير موجودة.</Empty>;
  };
  const tabs: [string, string][] = [['', 'الرئيسية'], ['explore', 'استكشف'], ...(themes.episodes.length ? [['themes', 'التترات'] as [string, string]] : []), ...(people(shows).length ? [['voices', __APP__.people] as [string, string]] : []), ['search', 'البحث'], ['me', 'مكتبتي']];
  return <>{a !== 'watch' && <nav data-row>{(a === 'show' || a === 'voice') && <Back />}<a class="logo" href="#/">{__APP__.name}</a><div>{tabs.map(([k, l]) => <a key={k} href={`#/${k}`} aria-current={(a ?? '') === k ? 'page' : undefined}>{l}</a>)}</div><button class="self" onClick={leave} aria-label={`حساب ${p.name}، بدّل الحساب`}><Avatar p={p} /></button></nav>}<main>{page()}</main></>;
}
const trail = new Trail(); trail.visit(location.hash); addEventListener('hashchange', () => trail.visit(location.hash));
(window as any).fonoonBack = () => { if (document.querySelector('.player.wide')) { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; } const to = trail.back(location.hash); if (to === null) return false; location.hash = to; return true; };
install(() => { if (!(window as any).fonoonBack()) window.FonoonTV?.exit(); });
render(<App />, document.getElementById('app')!);
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const sw = navigator.serviceWorker, had = !!sw.controller;
  // نسخة جديدة وصلت أول ما فتح: نعرضها مباشرة، إلا إذا كان يشاهد أو يكتب
  sw.addEventListener('controllerchange', () => { if (had && performance.now() < 20000 && !/^#\/(watch|add|search)/.test(location.hash) && document.activeElement?.tagName !== 'INPUT') location.reload(); });
  sw.register('./sw.js');
}
