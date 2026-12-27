import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import fs from 'node:fs';
import path from 'node:path';
// محرك واحد، والتطبيق يتحدد بـ APP=cartoon
const app = process.env.APP ?? 'cartoon';
const dir = path.resolve(import.meta.dirname, 'apps', app);
const config = JSON.parse(fs.readFileSync(path.join(dir, 'app.json'), 'utf8'));
const { version } = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'package.json'), 'utf8'));
export default defineConfig({
  root: path.resolve(import.meta.dirname, 'engine'), base: './', publicDir: path.join(dir, 'public'),
  plugins: [preact(),
    // خطوط كل تطبيق وشكله
    { name: 'app-look', enforce: 'pre', resolveId: id => id === 'virtual:look' ? '\0look.js' : undefined, load: id => id === '\0look.js' ? [...(config.fonts ?? ['@fontsource-variable/reem-kufi/index.css', '@fontsource/ibm-plex-sans-arabic/400.css', '@fontsource/ibm-plex-sans-arabic/600.css']), path.resolve(import.meta.dirname, 'engine/src/style.css'), ...(fs.existsSync(path.join(dir, 'look.css')) ? [path.join(dir, 'look.css')] : [])].map(f => `import ${JSON.stringify(f)};`).join('') : undefined },
    { name: 'app-entry', transformIndexHtml: { order: 'pre', handler: h => config.features?.music ? h.replace('/src/main.tsx', '/src/music/main.tsx') : h } },
    { name: 'app-title', transformIndexHtml: h => h.replaceAll('%APP_NAME%', config.name).replaceAll('%APP_TITLE%', config.title ?? config.name).replaceAll('%APP_ABOUT%', config.about ?? config.tagline).replaceAll('%APP_SHARE%', config.share ?? config.title ?? config.name).replaceAll('%APP_SAY%', config.say ?? config.about ?? config.tagline).replaceAll('%APP_INK%', config.ink ?? '#0A1F26').replaceAll('%APP_LINKS%', (config.links ?? [['all/', 'كل الكرتون'], ['films/', 'أفلام كاملة'], ['songs/', 'الشارات']]).map(([h, t]) => `<a href="./${h}">${t}</a>`).join(' ')).replaceAll('%APP_URL%', config.url ?? './') }],
  define: { __APP__: JSON.stringify({ ...config, slug: app, version }) },
  build: { outDir: path.resolve(import.meta.dirname, 'dist', app), emptyOutDir: true, target: 'es2019', cssTarget: 'chrome80' },
  server: { port: 5177 },
});
