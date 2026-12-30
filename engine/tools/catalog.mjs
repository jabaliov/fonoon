// يدمج الأعمال والمعلومات والحلقات واللحظات في ملف واحد خفيف يقرأه التطبيق
import fs from 'node:fs';
export function buildCatalog(app) {
  const dir = new URL(`../../apps/${app}/`, import.meta.url), read = f => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'));
  const facts = read('facts.json'), eps = read('data/episodes.json');
  const blocked = new Set(fs.existsSync(new URL('data/blocked.json', dir)) ? read('data/blocked.json') : []);
  // العمل كامل في مقطع واحد. جزؤه رقم صفر، فما يختلط بترقيم الحلقات
  const whole = fs.existsSync(new URL('full.json', dir)) ? read('full.json') : [];
  const fullOf = id => { const m = new Map(); for (const x of whole) if (x.show === id && !blocked.has(x.id)) { const e = m.get(x.p) ?? { s: 0, n: x.p, t: x.t ? { ar: x.t } : {}, v: [] }; e.v.push({ id: x.id, l: x.l ?? 'ar', by: x.by ?? 'AINMATION HD', d: x.d, ...(x.x && { x: 1 }) }); m.set(x.p, e); } return [...m.values()].sort((a, b) => a.n - b.n); };
  const shows = read('shows.json').map(({ id, ar, en }) => {
    const f = facts[id]; if (!f) throw new Error(`ما فيه معلومات للعمل ${id} في facts.json`);
    const episodes = (eps[id] ?? []).map(e => ({ ...e, v: e.v.filter(v => !blocked.has(v.id)) })).filter(e => e.v.length);
    const full = fullOf(id);
    return episodes.length ? { id, ar, en, ...f, episodes, ...(full.length && { full }) } : { id, ar, en, ...f, episodes: full };
  }).filter(s => s.episodes.length);
  const themes = fs.existsSync(new URL('themes.json', dir)) ? read('themes.json') : [];
  const scenes = fs.existsSync(new URL('scenes.json', dir)) ? read('scenes.json') : [];
  const songs = fs.existsSync(new URL('songs.json', dir)) ? read('songs.json') : [];
  const shelves = fs.existsSync(new URL('shelves.json', dir)) ? read('shelves.json') : [];
  const faces = fs.existsSync(new URL('faces.json', dir)) ? read('faces.json') : null;
  for (const s of shows) { const t = themes.find(x => x.show === s.id); if (t) s.theme = t.id; }
  const who = fs.existsSync(new URL('who.json', dir)) ? read('who.json') : null;
  return { updated: new Date().toISOString().slice(0, 10), shows, themes, scenes, songs, shelves, moments: read('moments.json'), ...(faces && { faces }), ...(who?.length && { who }) };
}
/** المسلسلات: الفهرس يحمل أول ثلاث حلقات، والباقي في eps/<id>.json. الأعمال اللي لحلقاتها أسماء تبقى كاملة عشان البحث */
export function split(cat, out) {
  fs.mkdirSync(`${out}/eps`, { recursive: true });
  return { ...cat, shows: cat.shows.map(s => {
    const n = s.episodes.length, parts = new Set(s.episodes.map(e => e.s).filter(x => x !== 900 && x !== 901)).size; if (s.episodes[0].s === 0) return s;
    if (n < 5 || s.episodes.filter(e => e.t.ar).length > n / 2) return { ...s, n, parts };
    fs.writeFileSync(`${out}/eps/${s.id}.json`, JSON.stringify(s.episodes.map(e => [e.s, e.n, e.t.ar ?? 0, e.v.map(v => [v.id, v.by, v.d, ...(v.to ? [v.x ?? 0, v.from, v.to] : v.x ? [1] : [])])])));
    return { ...s, n, parts, more: true, episodes: s.episodes.slice(0, 3) };
  }) };
}
