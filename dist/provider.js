// The official public Audius REST API. Never use raw CID URLs to bypass access controls.
const BASE='https://api.audius.co/v1';
export function streamURL(id){return BASE+'/tracks/'+encodeURIComponent(id)+'/stream?app_name=Beefy'}
function httpsUrl(value){try{const u=new URL(value);return u.protocol==='https:'?u.href:''}catch{return ''}}
export function normalize(raw){
 if(!raw?.id||!raw.title||raw.is_stream_gated||raw.is_unlisted||raw.is_delete||raw.is_available===false||raw.is_streamable===false||raw.access?.stream===false)return null;
 return {id:String(raw.id),title:raw.title.trim(),artist:raw.user?.name||'Artista independiente',genre:raw.genre||'Otros',duration:Number(raw.duration)||0,artwork:httpsUrl(raw.artwork?.['480x480']||raw.artwork?.['150x150']),link:raw.permalink?.startsWith('/')?'https://audius.co'+raw.permalink:'https://audius.co',source:'audius'}
}
async function request(path,params={},signal){
 const url=new URL(BASE+path);url.search=new URLSearchParams({app_name:'Beefy',...params});
 const response=await fetch(url,{signal,headers:{accept:'application/json'}});
 if(!response.ok)throw Error('Audius respondió '+response.status);
 const payload=await response.json(); if(!Array.isArray(payload.data))throw Error('Respuesta inesperada de Audius');
 return payload.data.map(normalize).filter(Boolean)
}
export const audius={trending:(genre='',signal)=>request('/tracks/trending',{limit:'35',time:'week',...(genre?{genre}:{})},signal),search:(query,signal)=>request('/tracks/search',{query,limit:'40'},signal)};
