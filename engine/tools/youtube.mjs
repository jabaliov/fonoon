// قراءة قوائم التشغيل. مع YOUTUBE_API_KEY يستخدم الواجهة الرسمية، وبدونه يقرأ صفحات القوائم العامة.
const KEY = process.env.YOUTUBE_API_KEY;
const walk = (n, f) => { if (n && typeof n === 'object') for (const k in n) { f(k, n[k]); walk(n[k], f); } };
const clock = s => (s ? s.split(':').reduce((a, b) => a * 60 + Number(b), 0) : 0);
const iso = s => { const m = s?.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) ?? []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };

async function json(url, init) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
      if (r.ok) return await r.json();
      if (r.status < 500 && r.status !== 429 || i === 2) throw Object.assign(new Error(`HTTP ${r.status}`), { final: true });
    } catch (e) { if (e.final || i === 2) throw e; }
    await new Promise(r => setTimeout(r, 1000 * 2 ** i));
  }
}

async function official(id) {
  const out = []; let page = '';
  do {
    const j = await json(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${id}&pageToken=${page}&key=${KEY}`);
    const ids = j.items.map(x => x.snippet.resourceId.videoId);
    const v = await json(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails,status&id=${ids.join(',')}&key=${KEY}`);
    const info = new Map(v.items.map(x => [x.id, x]));
    for (const x of j.items) {
      const i = info.get(x.snippet.resourceId.videoId);
      if (i && i.status.embeddable && i.status.privacyStatus !== 'private') out.push({ id: i.id, title: x.snippet.title, sec: iso(i.contentDetails.duration) });
    }
    page = j.nextPageToken ?? '';
  } while (page);
  return out;
}

async function publicPage(id, hl) {
  const post = body => json('https://www.youtube.com/youtubei/v1/browse?prettyPrint=false', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: '2.20261222.00.00', hl, gl: 'US' } }, ...body }),
  });
  const out = []; let page = await post({ browseId: `VL${id}` });
  for (let i = 0; i < 10; i++) {
    let token, count = 0;
    walk(page, (k, v) => {
      if (k === 'lockupViewModel' && v.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO') {
        count++;
        out.push({ id: v.contentId, title: v.metadata?.lockupMetadataViewModel?.title?.content ?? '', sec: clock(JSON.stringify(v.contentImage).match(/"text":"([\d:]+)"/)?.[1]) });
      }
      if (/^continuationItem(ViewModel|Renderer)$/.test(k)) walk(v, (a, b) => { if (a === 'continuationCommand' && b?.token) token ??= b.token; });
    });
    if (!token || !count) break;
    page = await post({ continuation: token });
  }
  return out;
}

/** hl = لغة العنوان الأصلي، عشان يوتيوب ما يترجمه آليًا */
export const playlist = (id, hl = 'ar') => (KEY ? official(id) : publicPage(id, hl));

/** يشتغل على القائمة بعدد محدود في نفس الوقت */
export async function pool(list, size, fn) {
  let i = 0; const out = [];
  await Promise.all(Array.from({ length: size }, async () => { while (i < list.length) { const n = i++; out[n] = await fn(list[n], n); } }));
  return out;
}
