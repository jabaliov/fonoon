/** يضيف الحلقات والنسخ الجديدة إلى القديمة بدون حذف. يُستخدم على GitHub لأن بعض القوائم محجوبة خارج بلدها */
export function merge(old, fresh, sure = new Set()) {
  const out = {};
  for (const id of new Set([...Object.keys(old), ...Object.keys(fresh)])) {
    const eps = new Map((old[id] ?? []).map(e => [`${e.s}:${e.n}`, { ...e, t: { ...e.t }, v: [...e.v] }]));
    for (const e of fresh[id] ?? []) {
      const have = eps.get(`${e.s}:${e.n}`);
      if (!have) { eps.set(`${e.s}:${e.n}`, e); continue; }
      for (const v of e.v) if (!have.v.some(x => x.id === v.id || (!sure.has(v.id) && x.l === v.l && Math.abs(x.d - v.d) > 150))) have.v.push(v);
      have.t = { ...e.t, ...have.t };
    }
    out[id] = [...eps.values()].sort((a, b) => a.s - b.s || a.n - b.n);
  }
  return out;
}
