// يبني تطبيقًا أو كل التطبيقات: node engine/tools/build.mjs [cartoon]
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { buildCatalog, split } from './catalog.mjs';
import { buildPages } from './pages.mjs';
import { buildStage } from './stage-pages.mjs';
import { gapOf } from './gaps.mjs';
import { buildMusic } from './music-pages.mjs';
const apps = process.argv[2] ? [process.argv[2]] : fs.readdirSync('apps').filter(a => fs.existsSync(`apps/${a}/app.json`));
for (const app of apps) {
  const cfg = JSON.parse(fs.readFileSync(`apps/${app}/app.json`, 'utf8')), out = `dist/${app}`;
  if (cfg.features?.channels) for (const k of ['channels', 'verified']) cfg[k] = JSON.parse(fs.readFileSync(`apps/${app}/${k}.json`, 'utf8'));
  if (cfg.features?.gaps) cfg.gaps = JSON.parse(fs.readFileSync(`apps/${app}/gaps.json`, 'utf8'));
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'warn'], { stdio: 'inherit', env: { ...process.env, APP: app } });
  const music = cfg.features?.music, cat = music ? JSON.parse(fs.readFileSync(`apps/${app}/data/catalog.json`, 'utf8')) : buildCatalog(app); if (cfg.gaps) for (const s of cat.shows) { const g = gapOf(s, cfg.gaps); if (g) s.gap = g; }
  fs.writeFileSync(`${out}/catalog.json`, JSON.stringify(cfg.features?.series ? split(cat, out) : cat));
  fs.writeFileSync(`${out}/app.webmanifest`, JSON.stringify({ name: cfg.name, short_name: cfg.name, description: cfg.tagline, lang: 'ar', dir: 'rtl', start_url: './', scope: './', display: 'standalone', background_color: cfg.ink ?? '#0A1F26', theme_color: cfg.ink ?? '#0A1F26',
    icons: [{ src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }));
  const files = fs.readdirSync(out, { recursive: true }).map(String).filter(f => fs.statSync(path.join(out, f)).isFile() && /\.(js|css|woff2|html|svg)$/.test(f) && !/latin-ext|vietnamese/.test(f));
  const id = crypto.createHash('sha256').update(files.map(f => fs.readFileSync(path.join(out, f))).join()).digest('hex').slice(0, 10);
  // الواجهة من الجهاز فورًا، والفهرس من الجهاز ثم يتحدث في الخلفية
  fs.writeFileSync(`${out}/sw.js`, `const C='${app}-${id}',P='${app}-',F=${JSON.stringify(['./', ...files.filter(f => f !== 'index.html').map(f => './' + f)])};
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(registration.scope))return;
const net=()=>fetch(e.request.mode==='navigate'?e.request:new Request(e.request,{cache:'no-cache'})).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r});
if(e.request.mode==='navigate'&&!/^(index\\.html)?$/.test(u.href.slice(registration.scope.length).split(/[?#]/)[0]))return;
if(e.request.mode==='navigate')return e.respondWith(caches.match('./').then(r=>r||net()));
if(/catalog\\.json$|\\/eps\\//.test(u.pathname)){const fresh=net();e.waitUntil(fresh.catch(()=>{}));return e.respondWith(caches.match(e.request).then(r=>r||fresh))}
e.respondWith(caches.match(e.request).then(r=>r||net()))});`);
  // بعد ملف العمل بدون نت، فما تدخل الصفحات في ذاكرة الجهاز
  if (cfg.url) console.log(app, 'pages', (music ? buildMusic : cfg.features?.stage ? buildStage : buildPages)(out, cfg, cat));
  const kb = f => Math.round(fs.statSync(`${out}/${f}`).size / 1024);
  console.log(app, 'catalog', kb('catalog.json') + 'KB', files.filter(f => /\.(js|css)$/.test(f)).map(f => `${path.basename(f)} ${kb(f)}KB`).join(', '));
}
fs.writeFileSync('dist/.nojekyll', '');
// قائمة تطبيقات العائلة: يقرأها كل تطبيق عشان يعرف النسخ والأرقام
const kin = JSON.parse(fs.readFileSync('family/apps.json', 'utf8')); fs.writeFileSync('dist/apps.json', JSON.stringify(kin)); fs.mkdirSync('dist/family', { recursive: true });
for (const k of kin.apps) { if (fs.existsSync(`dist/${k.id}/index.html`)) { const u = `https://github.com/jabaliov/${k.repo}/releases/latest/download/${k.file}`; fs.mkdirSync(`dist/${k.id}/app`, { recursive: true }); fs.writeFileSync(`dist/${k.id}/app/index.html`, `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width"><title>${k.name}</title><meta http-equiv="refresh" content="0;url=${u}"></head><body style="background:${k.ink};color:#fff;font:24px sans-serif;padding:40px"><p>ينزل ملف ${k.name} لحاله. إذا ما نزل <a style="color:#F4C566" href="${u}">اضغط هنا</a>.</p></body></html>`); } const own = `apps/${k.id}/public/icon-512.png`; fs.copyFileSync(fs.existsSync(own) ? own : `family/${k.id}.png`, `dist/family/${k.id}.png`); }
// الرابط القصير يحوّل للتطبيق، وله نفس بطاقة المشاركة
if (fs.existsSync('dist/cartoon/index.html')) fs.writeFileSync('dist/index.html', `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${fs.readFileSync('dist/cartoon/index.html', 'utf8').match(/<title>[\s\S]*?<\/title>|<meta (?:name="(?:description|twitter)|property="og)[^>]*>|<link rel="canonical"[^>]*>/g).join('')}<meta http-equiv="refresh" content="0;url=./cartoon/"></head><body><a href="./cartoon/">فنون كرتون</a></body></html>`);
