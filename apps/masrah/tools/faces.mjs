// صور الفنانين الحرة من ويكيميديا كومنز
import fs from 'node:fs';import {api} from './wiki.mjs';import {canon} from './build.mjs';import {bare,okName} from './wparse.mjs';
const pp=JSON.parse(fs.readFileSync('wpeople.json')),T=Object.keys(pp).filter(k=>pp[k]);const out={};
for(let i=0;i<T.length;i+=50){const j=await api({action:'query',titles:T.slice(i,i+50).join('|'),prop:'pageimages',piprop:'thumbnail|name',pithumbsize:330,pilicense:'free',pilimit:50});for(const p of j.query.pages)if(p.thumbnail&&/\/commons\//.test(p.thumbnail.source)&&!/\.svg/i.test(p.pageimage))out[canon(okName(bare(p.title))??bare(p.title))]={u:p.thumbnail.source,w:p.thumbnail.width,h:p.thumbnail.height,f:p.pageimage}}
fs.writeFileSync('faces.json',JSON.stringify(out));console.log(Object.keys(out).length);console.log(Object.entries(out).filter((_,i)=>i%15===0).map(([n,x])=>n+' '+x.w+'x'+x.h+' '+x.f).join('\n'));
for(const n of ['سمير غانم','وحيد سيف','عادل إمام','محمد صبحي','عبد الحسين عبد الرضا','سعاد عبد الله','دريد لحام','فيروز','فؤاد المهندس','شويكار','طارق العلي','حياة الفهد','سعيد صالح','حسن البلام','يونس شلبي','نجاح الموجي'])console.log(n,!!out[n]);
