// تنقل بالأسهم: يختار أقرب عنصر في الاتجاه حسب مكانه على الشاشة
const items = () => [...document.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,[tabindex="0"]')].filter(e => e.offsetParent !== null && !e.closest('[inert]'));
const last = new Map<string, string>();
export function move(dir: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'): boolean {
  const from = document.activeElement as HTMLElement | null;
  if (!from || from === document.body) { focusFirst(); return true; }
  const a = from.getBoundingClientRect(), horizontal = dir === 'ArrowLeft' || dir === 'ArrowRight', sign = dir === 'ArrowLeft' || dir === 'ArrowUp' ? -1 : 1;
  const row = from.closest('[data-row]');
  let best: HTMLElement | null = null, cost = Infinity;
  for (const e of items()) {
    if (e === from) continue;
    const r = e.getBoundingClientRect();
    const main = horizontal ? sign * ((r.left + r.right) - (a.left + a.right)) / 2 : sign > 0 ? r.top - a.bottom + 4 : a.top - r.bottom + 4;
    if (main <= 0) continue;
    if (horizontal && (r.bottom < a.top + 6 || r.top > a.bottom - 6)) continue;
    const side = horizontal ? Math.abs((r.top + r.bottom) - (a.top + a.bottom)) / 2 : Math.max(0, Math.max(r.left, a.left) - Math.min(r.right, a.right)) + Math.abs((r.left + r.right) - (a.left + a.right)) / 40;
    const c = main + side * (horizontal ? 3 : 1.2) - (horizontal && row && row.contains(e) ? 50 : 0);
    if (c < cost) { cost = c; best = e; }
  }
  if (!best) return false;
  focus(best); return true;
}
export function focus(e: HTMLElement) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'center', inline: 'center', behavior: document.documentElement.dataset.tv ? 'auto' : 'smooth' }); }
/** قفزة بعيدة: بدون حركة، ومرتين لأن ارتفاع الصفوف المخفية يتغير لما تظهر */
export function jump(e: HTMLElement | null) { if (!e) return; const go = () => e.scrollIntoView({ block: 'center', behavior: 'auto' }); e.focus({ preventScroll: true }); go(); setTimeout(go, 80); }
export function focusFirst() { const e = document.querySelector<HTMLElement>('[data-start]') ?? document.querySelector<HTMLElement>('main a[href],main button') ?? items()[0]; if (e) e.focus({ preventScroll: true }); }
export const remember = (route: string) => { const h = (document.activeElement as HTMLElement)?.getAttribute?.('href'); if (h) last.set(route, h); };
export function restore(route: string) { const h = last.get(route); const e = h && [...document.querySelectorAll<HTMLElement>('main a')].find(x => x.getAttribute('href') === h); if (e) focus(e); else focusFirst(); }
export function install(back: () => void) {
  addEventListener('keydown', ev => {
    const t = ev.target as HTMLElement, typing = t instanceof HTMLInputElement && t.type !== 'range';
    if (ev.key.startsWith('Arrow')) {
      if (typing && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && (t as HTMLInputElement).value) return;
      if (ev.defaultPrevented) return;
      if (move(ev.key as any)) ev.preventDefault();
      document.documentElement.dataset.keys = '1';
    } else if (ev.key === 'Escape' || ev.key === 'GoBack' || (ev.key === 'Backspace' && !typing)) { ev.preventDefault(); back(); }
  });
  addEventListener('pointermove', () => { delete document.documentElement.dataset.keys; }, { passive: true });
}
