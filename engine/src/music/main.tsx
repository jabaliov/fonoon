import { render } from 'preact';
import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import 'virtual:look';
import { album, artist, Cat, concert, open, song } from './data';
import { DeckBar } from './deck';
import { AlbumPage, Albums, AllSongs, ArtistPage, Artists, By, ConcertPage, Concerts, Explore, Home, Mine, MixPage, None, Now, People, Search, SongPage } from './pages';
import { useStore } from './store';
import { focusTop, install, remember, restore } from '../nav';
import { Trail } from '../trail';
import { connect } from '../remote';
import { EXTRA, startFamily, UpdateTab } from '../family';
if (window.FonoonTV || /[?&]tv/.test(location.search)) document.documentElement.dataset.tv = '1';
const route = () => { const [path, q] = (location.hash.slice(1) || '/').split('?'); return { path, parts: path.split('/').filter(Boolean).map(decodeURIComponent), q: new URLSearchParams(q) }; };
const UNDER: Record<string, string> = { apps: 'me', update: 'me', install: 'me', type: 'me', artist: 'artists', album: 'artists', albums: 'artists', concert: 'concerts', mix: 'explore', by: 'explore', people: 'explore', songs: 'explore' }, DEEP = /^(apps|update|install|type|artist|song|album|concert|mix|by|people|songs|albums|now)$/;
function App() {
  useStore(); const [ok, ready] = useState(false), [bad, fail] = useState(false), [r, turn] = useState(route());
  const get = () => { fail(false); fetch('./catalog.json').then(x => { if (!x.ok) throw 0; return x.json(); }).then((c: Cat) => { open(c); ready(true); }).catch(() => fail(true)); };
  useEffect(() => { get(); let old = location.hash; const f = () => { remember(old); old = location.hash; turn(route()); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useLayoutEffect(() => { if (!r.q.has('q') && !r.q.has('tab')) scrollTo(0, 0); if (ok) restore(location.hash); }, [r.path, ok]);
  if (bad) return <div class="gate"><h1>ما قدرنا نحمّل الأغاني</h1><p>تأكد من الإنترنت وجرّب مرة ثانية.</p><button class="btn main" onClick={get}>جرّب مرة ثانية</button></div>;
  const [a = '', id] = r.parts;
  const page = () => { if (a && EXTRA.hasOwnProperty(a)) { const X = EXTRA[a]; return <X key={a} />; } switch (a) { case '': return <Home />; case 'artists': return <Artists q={r.q} />; case 'explore': return <Explore />; case 'songs': return <AllSongs q={r.q} />; case 'search': return <Search q={r.q} />; case 'me': return <Mine />; case 'now': return <Now />; case 'people': return <People />; case 'by': return <By key={id} n={id} />; case 'mix': return <MixPage key={id} id={id} />; case 'concerts': return <Concerts q={r.q} />; case 'albums': return <Albums q={r.q} />; }
    const x = a === 'artist' ? artist(id) : a === 'song' ? song(id) : a === 'album' ? album(id) : a === 'concert' ? concert(id) : 0; if (!x) return <None>هذي الصفحة غير موجودة.</None>;
    return a === 'artist' ? <ArtistPage key={id} a={x as any} q={r.q} /> : a === 'song' ? <SongPage key={id} s={x as any} /> : a === 'album' ? <AlbumPage key={id} a={x as any} /> : <ConcertPage key={id} c={x as any} />; };
  const tabs = [['', 'الرئيسية'], ['artists', 'المطربون'], ['concerts', 'الحفلات'], ['explore', 'الأبواب'], ['search', 'البحث'], ['me', 'مكتبتي']];
  return <>{ok ? <><nav data-row>{DEEP.test(a) && <button class="btn back" onClick={() => (window as any).fonoonBack()}><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" /></svg>رجوع</button>}<a class="logo" href="#/">{__APP__.name}</a><div>{tabs.map(([k, l]) => <a key={k} href={`#/${k}`} aria-current={(UNDER[a] ?? a) === k ? 'page' : undefined}>{l}</a>)}</div><UpdateTab /></nav><main>{page()}</main></> : <div class="gate wait" aria-label="نحمّل"><img src="./icon.svg" alt="" /><i /></div>}<DeckBar page={a} /></>;
}
const trail = new Trail(); trail.visit(location.hash); addEventListener('hashchange', e => { if (e.oldURL) trail.sync(new URL(e.oldURL).hash); trail.visit(location.hash); });
(window as any).fonoonBack = () => { const to = trail.back(location.hash); if (to === null) { if (scrollY < 40) return false; focusTop(); return true; } location.hash = to; return true; };
install(() => { if (!(window as any).fonoonBack()) window.FonoonTV?.exit(); }); connect(); startFamily();
render(<App />, document.getElementById('app')!);
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js');
