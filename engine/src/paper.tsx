// المشاهد من الكرتون نفسه، ورموز الحسابات والأيقونات
import { useState } from 'preact/hooks';
const tv = () => !!document.documentElement.dataset.tv;
/** إطار نظيف من داخل الحلقة. يوتيوب يرجّع صورة رمادية صغيرة إذا الإطار غير موجود */
export function Still({ id: raw, big, at }: { id: string; big?: boolean; /** الحلقة قطعة من فيديو أطول: اللقطة من نصفها هي */ at?: 1 | 3 }) {
  const [id, crop] = raw.split('@'), [bad, setBad] = useState(false);
  if (crop && !bad) { const [x, y, w] = crop.split(',').map(Number); return <svg key={raw} class="cut" viewBox={`${x} ${y} ${w} ${w * 9 / 16}`} preserveAspectRatio="xMinYMid slice" aria-hidden="true"><image href={`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`} width="1280" height="720" onError={() => setBad(true)} /></svg>; }
  const sizes = at ? [`mq${at}`, 'mqdefault'] : big ? ['maxres2', 'sd2', 'hqdefault'] : [tv() ? 'mq2' : 'sd2', 'hq2', 'mqdefault'];
  const next = (i: HTMLImageElement) => { const n = Number(i.dataset.n ?? 0) + 1; if (n < sizes.length) { i.dataset.n = String(n); i.src = `https://i.ytimg.com/vi/${id}/${sizes[n]}.jpg`; } };
  return <img key={id} src={`https://i.ytimg.com/vi/${id}/${sizes[0]}.jpg`} alt="" loading={big ? 'eager' : 'lazy'} decoding="async" onError={e => next(e.currentTarget)} onLoad={e => { if (e.currentTarget.naturalWidth < 200) next(e.currentTarget); }} />;
}
export const Scene = ({ pic }: { pic: string }) => <div class="scene" aria-hidden="true"><Still key={pic} id={pic} big /></div>;
const TONES = ['#2F6B78', '#8A5A2B', '#4B6A45', '#7A4152', '#4A5488', '#6B6330'];
export const Avatar = ({ p }: { p: { name: string; face: number; kids: boolean } }) => p.kids ? <Face n={p.face} class="ava" /> : <span class="ava" style={{ background: TONES[[...p.name].reduce((a, c) => a + c.codePointAt(0)!, 0) % 6] }}>{[...p.name][0]}</span>;
const SKIN = ['#FF5D73', '#0FB5AE', '#FFC93C', '#8C6BFF', '#FF8A3D', '#4CC36A', '#3FA7FF', '#F277C6'];
/** ثمان شخصيات ورقية: قط، أرنب، دب، روبوت، بطة، ديناصور، حوت، فضائي */
export function Face({ n, class: c }: { n: number; class?: string }) {
  const f = SKIN[n % 8], ink = '#1B1464', w = '#FFF6E3';
  const ears = [
    <path d="M22 44 26 12 46 28ZM78 44 74 12 54 28Z" fill={f} />, <path d="M30 40C22 4 40-4 44 30ZM70 40C78 4 60-4 56 30Z" fill={f} />,
    <g fill={f}><circle cx="26" cy="28" r="13" /><circle cx="74" cy="28" r="13" /></g>, <path d="M48 8h4v18h-4zM14 46h10v20H14zM76 46h10v20H76z" fill={f} />,
    <path d="M44 24C36 6 54 2 52 12 62 4 66 14 56 24Z" fill={f} />, <path d="M20 40 28 18 38 30 50 10 62 30 72 18 80 40Z" fill={f} />,
    <path d="M50 26C48 10 34 12 30 6M50 26C52 10 66 12 70 6" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" />, <g stroke={f} stroke-width="5"><path d="M36 30 28 10M64 30 72 10" /><circle cx="28" cy="10" r="4" fill={w} /><circle cx="72" cy="10" r="4" fill={w} /></g>,
  ][n % 8];
  return <svg class={c} viewBox="0 0 100 100" aria-hidden="true">{ears}
    {n % 8 === 3 ? <rect x="22" y="26" width="56" height="58" rx="10" fill={f} /> : <ellipse cx="50" cy="56" rx="34" ry="32" fill={f} />}
    <circle cx="38" cy="52" r="8" fill={w} /><circle cx="62" cy="52" r="8" fill={w} /><circle cx="39" cy="53" r="4" fill={ink} /><circle cx="61" cy="53" r="4" fill={ink} />
    {n % 8 === 4 ? <path d="M38 66q12-8 24 0q-12 12-24 0Z" fill="#FF8A3D" /> : <path d="M40 67q10 10 20 0" stroke={ink} stroke-width="4" fill="none" stroke-linecap="round" />}</svg>;
}
const D: Record<string, string> = {
  note: 'M9 4l11-2v13.5a3.2 3.2 0 1 1-2-3V6.6L11 8v9.5a3.2 3.2 0 1 1-2-3z',
  mic: 'M12 2a3.5 3.5 0 0 0-3.5 3.5v6a3.5 3.5 0 0 0 7 0v-6A3.5 3.5 0 0 0 12 2zM5 11h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V22h-2v-4.1A7 7 0 0 1 5 11z',
  tick: 'M9.6 18.6 3 12l2-2 4.6 4.6L19 5.2l2 2z', hole: 'M3 5h5v2H5v10h3v2H3zM16 5h5v14h-5v-2h3V7h-3zM11 7h2v6h-2zM11 15h2v2h-2z', maybe: 'M4 10.2h3.6v3.6H4zM10.2 10.2h3.6v3.6h-3.6zM16.4 10.2H20v3.6h-3.6z',
  play: 'M7 4.5v15l13-7.5z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', next: 'M19 4.5v15l-11-7.5zM5 4h3v16H5z', prev: 'M5 4.5v15l11-7.5zM16 4h3v16h-3z', heart: 'M12 21C2 14 2 4 8 4c2 0 3 1 4 3 1-2 2-3 4-3 6 0 6 10-4 17z',
  search: 'M10 3a7 7 0 1 0 4.2 12.6L19.6 21 21 19.6l-5.4-5.4A7 7 0 0 0 10 3zm0 2a5 5 0 1 1 0 10 5 5 0 0 1 0-10z', flag: 'M5 3h2v18H5zM8 4h12l-3 4 3 4H8z', full: 'M4 4h6v2H6v4H4zM14 4h6v6h-2V6h-4zM4 14h2v4h4v2H4zM18 14h2v6h-6v-2h4z', back: 'M10 6l1.4 1.4L7.8 11H20v2H7.8l3.6 3.6L10 18l-6-6z',
};
export const Icon = ({ i }: { i: string }) => <svg class={`icon ${i}`} viewBox="0 0 24 24" aria-hidden="true"><path d={D[i]} fill="currentColor" /></svg>;
