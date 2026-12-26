// يبني تطبيقًا أو كل التطبيقات: node engine/tools/build.mjs [cartoon]
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { execFileSync } from 'node:child_process';
import { buildCatalog } from './catalog.mjs';
const apps = process.argv[2] ? [process.argv[2]] : fs.readdirSync('apps').filter(a => fs.existsSync(`apps/${a}/app.json`));
for (const app of apps) {
  const cfg = JSON.parse(fs.readFileSync(`apps/${app}/app.json`, 'utf8')), out = `dist/${app}`;
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'warn'], { stdio: 'inherit', env: { ...process.env, APP: app } });
  fs.writeFileSync(`${out}/catalog.json`, JSON.stringify(buildCatalog(app)));
  fs.writeFileSync(`${out}/app.webmanifest`, JSON.stringify({ name: cfg.name, short_name: cfg.name, description: cfg.tagline, lang: 'ar', dir: 'rtl', start_url: './', scope: './', display: 'standalone', background_color: '#1B1464', theme_color: '#1B1464',
    icons: [{ src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }));
  const files = fs.readdirSync(out, { recursive: true }).map(String).filter(f => fs.statSync(path.join(out, f)).isFile() && /\.(js|css|woff2|html|svg)$/.test(f) && !/latin-ext|vietnamese/.test(f));
  const id = crypto.createHash('sha256').update(files.map(f => fs.readFileSync(path.join(out, f))).join()).digest('hex').slice(0, 10);
  // الواجهة من الجهاز فورًا، والفهرس من الجهاز ثم يتحدث في الخلفية
  fs.writeFileSync(`${out}/sw.js`, `const C='${app}-${id}',P='${app}-',F=${JSON.stringify(['./', ...files.filter(f => f !== 'index.html').map(f => './' + f)])};
addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>new Request(f,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(P)&&x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(registration.scope))return;
const net=()=>fetch(e.request.mode==='navigate'?e.request:new Request(e.request,{cache:'no-cache'})).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r});
if(e.request.mode==='navigate')return e.respondWith(caches.match('./').then(r=>r||net()));
if(u.pathname.endsWith('catalog.json')){const fresh=net();e.waitUntil(fresh.catch(()=>{}));return e.respondWith(caches.match(e.request).then(r=>r||fresh))}
e.respondWith(caches.match(e.request).then(r=>r||net()))});`);
  const kb = f => Math.round(fs.statSync(`${out}/${f}`).size / 1024);
  console.log(app, 'catalog', kb('catalog.json') + 'KB', files.filter(f => /\.(js|css)$/.test(f)).map(f => `${path.basename(f)} ${kb(f)}KB`).join(', '));
}
fs.writeFileSync('dist/.nojekyll', '');
fs.writeFileSync('dist/index.html', '<!doctype html><meta charset="utf-8"><title>فنون</title><meta http-equiv="refresh" content="0;url=./cartoon/"><a href="./cartoon/">فنون كرتون</a>');
