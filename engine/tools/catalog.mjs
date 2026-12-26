// يدمج الأعمال والمعلومات والحلقات واللحظات في ملف واحد خفيف يقرأه التطبيق
import fs from 'node:fs';
export function buildCatalog(app) {
  const dir = new URL(`../../apps/${app}/`, import.meta.url), read = f => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'));
  const facts = read('facts.json'), eps = read('data/episodes.json');
  const blocked = new Set(fs.existsSync(new URL('data/blocked.json', dir)) ? read('data/blocked.json') : []);
  const shows = read('shows.json').map(({ id, ar, en }) => {
    const f = facts[id]; if (!f) throw new Error(`ما فيه معلومات للعمل ${id} في facts.json`);
    const episodes = (eps[id] ?? []).map(e => ({ ...e, v: e.v.filter(v => !blocked.has(v.id)) })).filter(e => e.v.length);
    return { id, ar, en, ...f, episodes };
  }).filter(s => s.episodes.length);
  const themes = fs.existsSync(new URL('themes.json', dir)) ? read('themes.json') : [];
  const scenes = fs.existsSync(new URL('scenes.json', dir)) ? read('scenes.json') : [];
  const shelves = fs.existsSync(new URL('shelves.json', dir)) ? read('shelves.json') : [];
  for (const s of shows) { const t = themes.find(x => x.show === s.id); if (t) s.theme = t.id; }
  return { updated: new Date().toISOString().slice(0, 10), shows, themes, scenes, shelves, moments: read('moments.json') };
}
