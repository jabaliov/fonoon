let api: Promise<void> | undefined;
export const load = () => api ??= new Promise((ok, no) => { if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = () => ok(); const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = undefined; no(); }; document.head.append(s); });
/** يفهم رابط قائمة أو رابط فيديو واحد */
export function parse(raw: string): { list?: string; id?: string } {
  const list = raw.match(/[?&]list=([\w-]{10,})/)?.[1] ?? raw.trim().match(/^(?:PL|UU|OL|FL)[\w-]{8,}$/)?.[0];
  return list ? { list } : { id: raw.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})(?![\w-])/)?.[1] };
}
/** يقرأ فيديوهات القائمة من مشغّل يوتيوب نفسه، بدون مفتاح ولا خادم */
export async function readList(list: string): Promise<string[]> {
  await load(); const box = document.createElement('div'), el = document.createElement('div'); box.className = 'probe'; box.append(el); document.body.append(box); let y: any;
  try {
    return await new Promise<string[]>((ok, no) => {
      const stop = setTimeout(() => { clearInterval(tick); no(new Error('timeout')); }, 15000);
      const tick = setInterval(() => { const ids = y?.getPlaylist?.(); if (ids?.length) { clearInterval(tick); clearTimeout(stop); ok([...ids]); } }, 300);
      y = new window.YT.Player(el, { width: 200, height: 200, playerVars: { listType: 'playlist', list, origin: location.origin }, events: { onReady: (x: any) => x.target.cuePlaylist({ listType: 'playlist', list }) } });
    });
  } finally { try { y?.destroy(); } catch { /* ما جهز */ } box.remove(); }
}
