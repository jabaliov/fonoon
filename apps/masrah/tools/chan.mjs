// بحث داخل كل قناة نشرت مسرحية
import fs from 'node:fs';import {post,videos,sl} from './yt.mjs';
const F='chan.json',st=fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):{done:{},v:{}};const play=t=>/مسرحي[ةه]|مسرحيات|مسرح /.test(t);
const wait=process.argv.includes('--follow');let idle=0;
for(;;){const all=Object.values(JSON.parse(fs.readFileSync('found.json')));const by={};for(const v of all)if(v.ch&&play(v.t)&&v.d>=2400)(by[v.ch]??={n:0,by:v.by}).n++;
 const todo=Object.entries(by).filter(([c])=>!(c in st.done)).sort((a,b)=>b[1].n-a[1].n);
 if(!todo.length){const end=/END|STOP/.test(fs.readFileSync('sweep1.log','utf8'));if(end||!wait)break;await sl(15000);continue}
 for(const [ch,{by:nm}] of todo.slice(0,20)){let p=await post('browse',{browseId:ch,params:'EgZzZWFyY2jyBgQKAloA',query:'مسرحية'}),n=0,pages=0;
  while(p){const {out,token}=videos(p);for(const v of out){if(v.d>=1200&&!st.v[v.id]){st.v[v.id]={...v,by:v.by??nm,ch,q:'@'};if(play(v.t))n++}}pages++;if(!token||!out.length||pages>=12||!out.some(v=>play(v.t)))break;await sl(700);p=await post('browse',{continuation:token})}
  st.done[ch]=n;console.log(nm,n,pages);await sl(900)}
 fs.writeFileSync(F,JSON.stringify(st))}
fs.writeFileSync(F,JSON.stringify(st));console.log('END',Object.keys(st.done).length,Object.keys(st.v).length);
