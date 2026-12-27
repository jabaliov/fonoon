import fs from 'node:fs';import {api} from './wiki.mjs';import {list} from './make.mjs';
const F='wpeople.json',st=JSON.parse(fs.readFileSync(F)),c={};for(const x of list)for(const n of new Set([...x.cast.map(c=>c.actor),...x.dir,...x.wri,...x.mus]))c[n]=(c[n]??0)+1;
const todo=Object.keys(c).filter(n=>!(n in st)&&n.length>5).sort((a,b)=>c[b]-c[a]);console.log('todo',todo.length,todo.slice(0,20).join('|'));let got=0;
for(let i=0;i<todo.length;i+=40){const part=todo.slice(i,i+40),j=await api({action:'query',titles:part.join('|'),redirects:1,prop:'revisions',rvprop:'content',rvslots:'main'});const back={};for(const r of [...(j.query.normalized??[]),...(j.query.redirects??[])])back[r.to]=[...(back[r.to]??[]),r.from];
 for(const p of j.query.pages){const t=p.revisions?.[0].slots.main.content;if(t&&/ممثل|مخرج|كاتب|مؤلف|ملحن|مطرب|مغن|شاعر/.test(t.slice(0,6000))&&!/\{\{توضيح/.test(t)){st[p.title]={t,aka:back[p.title]};got++}}for(const n of part)if(!(n in st))st[n]=null}
fs.writeFileSync(F,JSON.stringify(st));console.log('got',got);
