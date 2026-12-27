// بحث يوتيوب بعامل واحد وبتمهل
const sl=ms=>new Promise(r=>setTimeout(r,ms));const walk=(n,f)=>{if(n&&typeof n==='object')for(const k in n){f(k,n[k]);walk(n[k],f)}};
const clock=s=>s?s.split(':').reduce((a,b)=>a*60+Number(b),0):0;
export async function post(ep,body){for(let i=0;i<4;i++){try{const r=await fetch(`https://www.youtube.com/youtubei/v1/${ep}?prettyPrint=false`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({context:{client:{clientName:'WEB',clientVersion:'2.20261222.00.00',hl:'ar',gl:'SA'}},...body}),signal:AbortSignal.timeout(15000)});if(r.ok)return await r.json();if(r.status===429)await sl(30000)}catch{}await sl(3000*2**i)}return null}
export function videos(page){const out=[];let token;walk(page,(k,v)=>{
 if(k==='videoRenderer'&&v.videoId)out.push({id:v.videoId,t:v.title?.runs?.map(r=>r.text).join('')??'',d:clock(v.lengthText?.simpleText),by:v.ownerText?.runs?.[0]?.text,ch:v.ownerText?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId,vw:Number((v.viewCountText?.simpleText??'').replace(/[^\d]/g,''))||0,x:(v.detailedMetadataSnippets?.[0]?.snippetText?.runs??[]).map(r=>r.text).join('')});
 if(k==='lockupViewModel'&&v.contentType==='LOCKUP_CONTENT_TYPE_VIDEO'){const m=v.metadata?.lockupMetadataViewModel;out.push({id:v.contentId,t:m?.title?.content??'',d:clock(JSON.stringify(v.contentImage).match(/"text":"([\d:]+)"/)?.[1])})}
 if(/^continuationItem(ViewModel|Renderer)$/.test(k))walk(v,(a,b)=>{if(a==='continuationCommand'&&b?.token)token??=b.token})});return{out,token}}
export const search=(q,params='EgIYAg==')=>post('search',{query:q,params});export{sl};
