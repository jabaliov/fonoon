// كشف العناوين المزيّفة: نفس التسجيل منشور بأسماء مختلفة. نقارن ثلاث لقطات من كل فيديو له نفس المدة.
import fs from 'node:fs';
const H=fs.existsSync('hash.json')?JSON.parse(fs.readFileSync('hash.json')):{};
const pop=n=>{let c=0;for(;n;n&=n-1n)c++;return c};
const B=new Map();const hb=id=>{if(B.has(id))return B.get(id);const h=H[id],r=h?h.map(x=>x&&x[1]>40?BigInt('0x'+x[0]):null):null;B.set(id,r);return r};
const eq=(a,b)=>a!==null&&b!==null&&pop(a^b)<=22;
const still=h=>eq(h[0],h[1])&&eq(h[1],h[2]);
export function honest(items,same,known,castOf){
 // same(a,b): كتابتان لنفس الاسم؛ known(k): الاسم معروف في ويكيبيديا
 const byD=new Map();for(const x of items)if(x.d>=1500)(byD.get(x.d)??byD.set(x.d,[]).get(x.d)).push(x);
 const up=new Map(),f=x=>{while(up.has(x))x=up.get(x);return x};
 for(const [d,l] of byD)for(const x of l){const a=hb(x.id);if(!a||still(a))continue;for(const e of [0,1])for(const y of byD.get(d+e)??[]){if(x===y)continue;const b=hb(y.id);if(!b)continue;let s=0;for(let k=0;k<3;k++)if(eq(a[k],b[k]))s++;if(s>=2){const p=f(x),q=f(y);if(p!==q)up.set(p,q)}}}
 const rec=new Map();for(const x of items){const r=f(x);(rec.get(r)??rec.set(r,[]).get(r)).push(x)}
 // أسماء كل تسجيل
 const R=[...rec.values()].map(l=>{const n=[];for(const x of l){let g=n.find(g=>same(g.k,x.k));if(!g)n.push(g={k:x.k,l:[]});g.l.push(x)}return{l,n}});
 const T=new Map(),tot=new Map();for(const {l} of R)for(const x of l)tot.set(x.ch,(tot.get(x.ch)??0)+1);
 const seen=new Map();for(const r of R)for(const g of r.n){const k=g.k;(seen.get(k)??seen.set(k,[]).get(k)).push(r)}
 const trust=c=>1-(T.get(c)??0)/((tot.get(c)??0)+2);
 const pick=r=>{let best=null;for(const g of r.n){const ch=new Set(g.l.map(x=>x.ch));let s=/^(?:مسرح مصر|تياترو مصر|اللي |التي |الممنوع|المحذوف|سهره|ومواقف|الكوميديا )/.test(g.k)?-4:0;for(const c of ch)s+=trust(c)**3;const else_=(seen.get(g.k)??[]).filter(q=>q!==r&&q.l.some(x=>!ch.has(x.ch)&&trust(x.ch)>.7)).length;const oth=new Set(r.l.filter(x=>!g.l.includes(x)).flatMap(x=>x.who)),mine=castOf(g.k);if(mine.size&&oth.size>1)s+=[...oth].filter(n=>mine.has(n)).length*2>=oth.size?1:-3;s+=(known(g.k)&&(mine.size||0)>=0?1.2*Math.max(...[...ch].map(trust))**2:0)+Math.min(else_,2)*.5;if(!best||s>best.s)best={g,s,t:Math.max(...[...ch].map(trust))}}return best};
 // خمس دورات: القناة التي تخترع الأسماء تفقد صوتها
 for(let i=0;i<5;i++){const bad=new Map();for(const r of R)if(r.n.length>1){const b=pick(r);for(const g of r.n)if(g!==b.g)for(const x of g.l)bad.set(x.ch,(bad.get(x.ch)??0)+1)}T.clear();for(const [c,n] of bad)T.set(c,n)}
 const keep=[],drop=[];let moved=0;
 for(const r of R){if(r.n.length===1){const t=Math.max(...r.l.map(x=>trust(x.ch)));const bad=Math.max(...r.l.map(x=>T.get(x.ch)??0));if(t<.6&&bad>=3)drop.push(...r.l);else keep.push(...r.l);continue}
  const b=pick(r);if(b.t<.6){drop.push(...r.l);continue}
  for(const g of r.n)for(const x of g.l)if(g===b.g)keep.push(x);else{moved++;keep.push({...x,k:b.g.k,n:b.g.l[0].n,said:x.n,y:null,who:[],dirT:[],wriT:[]})}}
 return{keep,drop,moved,R,pick,trust,T,tot}}
