import fs from 'node:fs';import {search,videos,sl} from './yt.mjs';
const F='found.json',found=fs.existsSync(F)?JSON.parse(fs.readFileSync(F)):{},DONE='done.json',done=new Set(fs.existsSync(DONE)?JSON.parse(fs.readFileSync(DONE)):[]);
const qs=fs.readFileSync(process.argv[2],'utf8').split('\n').map(s=>s.trim()).filter(Boolean);let i=0,zero=0;
const save=()=>{fs.writeFileSync(F,JSON.stringify(found));fs.writeFileSync(DONE,JSON.stringify([...done]))};
for(const q of qs){i++;if(done.has(q))continue;const p=await search(q);if(!p){console.log('FAIL',q);await sl(20000);continue}
 const {out}=videos(p);if(!out.length){zero++;console.log('zero',q);if(zero>6){console.log('STOP too many empty');break}await sl(15000);continue}zero=0;let add=0;
 for(const v of out)if(v.d>=1200){if(!found[v.id]){found[v.id]={...v,q};add++}}
 done.add(q);if(i%10===0){save();console.log(i,'/',qs.length,'found',Object.keys(found).length)}await sl(1500)}
save();console.log('END',Object.keys(found).length);
