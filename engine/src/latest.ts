/** يجيب آخر نسخة من الموقع ويعيد الفتح. الحسابات والمفضلة في localStorage وما نلمسها. */
export async function latest() {
  // نتأكد من النت أولًا، وإلا نخلي المحفوظ مكانه
  const probe = await fetch(`./sw.js?now=${Date.now()}`, { cache: 'no-store' });
  if (!probe.ok) throw new Error('offline');
  await (await navigator.serviceWorker?.getRegistration('./'))?.unregister();
  if ('caches' in window) for (const k of await caches.keys()) if (k.startsWith(`${__APP__.slug}-`)) await caches.delete(k);
  // نجدد نسخة المتصفح نفسه من الصفحة والفهرس
  await Promise.all(['./', './catalog.json'].map(f => fetch(f, { cache: 'reload' })));
  sessionStorage.setItem('latest', '1');
  location.reload();
}
/** صحيح مرة واحدة بعد التحديث */
export const justUpdated = () => { const x = sessionStorage.getItem('latest'); sessionStorage.removeItem('latest'); return !!x; };
