import {icon} from './icons.js';
const $=(s,r=document)=>r.querySelector(s);
const e=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const VIDEO=/^[A-Za-z0-9_-]{11}$/;
const LIST=/^[A-Za-z0-9_-]{10,120}$/;
const SITE='https://www.youtube.com';
const API='https://www.googleapis.com/youtube/v3/search';
const CONSENT='beefy-youtube-consent-v1', KEY='beefy-youtube-session-key', SAVED='beefy-youtube-links-v1';
function read(k,session=false){try{return (session?sessionStorage:localStorage).getItem(k)||''}catch{return ''}}
function write(k,v,session=false){try{const s=session?sessionStorage:localStorage;v?s.setItem(k,v):s.removeItem(k);return true}catch{return false}}
export function parseYouTubeURL(value){
 let v=String(value??'').trim();if(/^(?:(?:www\.|m\.|music\.)?youtube\.com|youtu\.be)\//i.test(v))v='https://'+v;if(VIDEO.test(v))return {kind:'video',id:v};
 try{
  const u=new URL(v);if(!['https:','http:'].includes(u.protocol)||u.username||u.password||u.port)return null;
  const host=u.hostname.toLowerCase(),parts=u.pathname.split('/').filter(Boolean);
  if(!['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be','www.youtube-nocookie.com','youtube-nocookie.com'].includes(host))return null;
  const short=host==='youtu.be',embedded=host.endsWith('youtube-nocookie.com');
  let id='';
  if(short&&parts.length===1)id=parts[0];else if(!short&&u.pathname==='/watch'&&!embedded)id=u.searchParams.get('v')||'';
  else if(!short&&parts.length===2&&['shorts','live','embed','v'].includes(parts[0])&&(!embedded||parts[0]==='embed'))id=parts[1];
  const playlist=u.searchParams.get('list')||'';
  if(LIST.test(playlist)&&((!short&&!embedded&&u.pathname==='/playlist')||VIDEO.test(id)||(!short&&u.pathname==='/embed/videoseries')))return {kind:'playlist',id:playlist};
  if(VIDEO.test(id))return {kind:'video',id};
  return null;
 }catch{return null}
}
export function validItem(t){return !!t&&typeof t.id==='string'&&((t.kind==='video'&&VIDEO.test(t.id))||(t.kind==='playlist'&&LIST.test(t.id)))}
export function youtubePermalink(t){if(!validItem(t))return '';const u=new URL(t.kind==='video'?SITE+'/watch':SITE+'/playlist');u.searchParams.set(t.kind==='video'?'v':'list',t.id);return u.href}
export function youtubeEmbed(t,origin){
 if(!validItem(t))return '';const u=new URL(SITE+'/embed/'+(t.kind==='video'?t.id:'videoseries'));
 if(t.kind==='playlist'){u.searchParams.set('listType','playlist');u.searchParams.set('list',t.id)}
 u.searchParams.set('autoplay','0');u.searchParams.set('controls','1');u.searchParams.set('playsinline','1');
 try{const o=new URL(origin);if(['http:','https:'].includes(o.protocol)&&!o.username&&!o.password)u.searchParams.set('origin',o.origin)}catch{}
 return u.href
}
export function youtubeSearchURL(q){const u=new URL(SITE+'/results');u.searchParams.set('search_query',String(q??'').trim());return u.href}
export function buildSearchURL(q,key,pageToken=''){
 if(!String(q??'').trim()||!String(key??'').trim())throw Error('Introduce una consulta y una clave de YouTube Data API.');
 const url=new URL(API);url.search=new URLSearchParams({part:'snippet',type:'video',videoEmbeddable:'true',videoSyndicated:'true',videoCategoryId:'10',maxResults:'16',q:String(q).trim(),key:String(key).trim(),...(pageToken?{pageToken}:{}),fields:'nextPageToken,items(id/videoId,snippet(title,channelTitle,thumbnails))'});
 return url.href
}
function decode(s){return String(s??'').replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(m,x)=>{try{if(x[0]==='#')return String.fromCodePoint(x[1].toLowerCase()==='x'?parseInt(x.slice(2),16):parseInt(x.slice(1),10));return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[x.toLowerCase()]??m}catch{return m}})}
function thumb(v){try{const u=new URL(v);return u.protocol==='https:'&&(u.hostname==='i.ytimg.com'||u.hostname.endsWith('.ytimg.com'))?u.href:''}catch{return ''}}
export function normalizeSearchResults(data){
 return {items:(Array.isArray(data?.items)?data.items:[]).filter(x=>VIDEO.test(x?.id?.videoId||'')&&x.snippet?.title).map(x=>({kind:'video',id:x.id.videoId,title:decode(x.snippet.title),channel:decode(x.snippet.channelTitle),thumbnail:thumb(x.snippet.thumbnails?.medium?.url||x.snippet.thumbnails?.high?.url||x.snippet.thumbnails?.default?.url)})),next:typeof data?.nextPageToken==='string'?data.nextPageToken:''}
}
export function searchErrorMessage(status,reason){
 if(status===429||['quotaExceeded','dailyLimitExceeded','rateLimitExceeded'].includes(reason))return 'Has alcanzado el límite de consultas de tu proyecto de Google. Prueba más tarde o importa un enlace sin clave.';
 if(status===400||status===401||status===403)return 'La clave no está autorizada para esta consulta. Verifica que YouTube Data API v3 esté habilitada y que las restricciones permitan este dominio.';
 return 'YouTube no pudo completar la búsqueda. Puedes seguir utilizando enlaces directos.';
}
const uid=t=>t.kind+':'+t.id;
function loadLinks(){try{const arr=JSON.parse(read(SAVED)||'[]');return Array.isArray(arr)?arr.filter(validItem).map(t=>({kind:t.kind,id:t.id,label:typeof t.label==='string'?t.label.slice(0,100):''})).slice(0,100):[]}catch{return []}}
let links=loadLinks(),key=read(KEY,true),consented=read(CONSENT)==='yes',root=null,opts={},catalog=[],catalogFlight=null,active=null,last=null,controller=null,requestId=0,observer=null,results=[],token='',lastQuery='',prefill='';
const label=t=>t.title||t.label||(t.kind==='playlist'?'Playlist de YouTube':'Vídeo de YouTube · '+t.id);
function saveLinks(){if(!write(SAVED,JSON.stringify(links)))opts.notify?.('No se pudo guardar en el navegador.')}
function isSaved(t){return links.some(x=>uid(x)===uid(t))}
function resolveItem(t){const base=[...results,...catalog].find(x=>uid(x)===uid(t));return base?{...base,...(t.label?{label:t.label}:{})}:t}
function findItem(kind,id){return [...results,...catalog,...links,...(active?[active]:[]),...(last?[last]:[])].find(t=>t.kind===kind&&t.id===id)}
function card(t){
 const title=label(t),saved=isSaved(t),thumbnailUrl=thumb(t.thumbnail);
 return '<article class="yt-card"><button class="yt-card-main" data-yt-action="open" data-kind="'+e(t.kind)+'" data-vid="'+e(t.id)+'" aria-label="Abrir '+e(title)+'"><div class="yt-thumb">'+icon(t.kind==='playlist'?'list':'video')+(thumbnailUrl?'<img src="'+e(thumbnailUrl)+'" alt="" class="yt-img" loading="lazy" decoding="async">':'')+'</div><strong>'+e(title)+'</strong><span>'+e(t.channel||(t.kind==='playlist'?'Playlist de YouTube':'YouTube'))+'</span></button><button class="icon-btn plain yt-heart '+(saved?'liked':'')+'" data-yt-action="save" data-kind="'+e(t.kind)+'" data-vid="'+e(t.id)+'" aria-label="'+(saved?'Quitar de guardados':'Guardar enlace')+'" title="'+(saved?'Quitar de guardados':'Guardar enlace')+'">'+icon('heart')+'</button></article>'
}
function save(t){
 if(!validItem(t))return;
 if(isSaved(t)){links=links.filter(x=>uid(x)!==uid(t));opts.notify?.('Enlace quitado de tu colección.')}
 else{const name=t.label||'';links=[{kind:t.kind,id:t.id,label:name.slice(0,100)},...links].slice(0,100);opts.notify?.('Enlace guardado en YouTube.')}
 saveLinks();drawCollections();drawResults();updateSave();
}
function updateSave(){if(!root||!active)return;const b=$('#yt-save-current',root);if(b){const s=isSaved(active);b.innerHTML=icon('heart')+(s?'Guardado':'Guardar enlace');b.classList.toggle('sc-liked',s);b.setAttribute('aria-pressed',String(s))}}
function drawCollections(){if(!root||!consented)return;const s=$('#yt-saved',root),c=$('#yt-catalog',root);
 if(s)s.innerHTML=links.length?'<div class="section-head"><div><h2>Tus enlaces de YouTube</h2><p>'+links.length+' vídeos y playlists guardados</p></div><button class="text-btn" data-yt-action="erase-links">Borrar enlaces</button></div><div class="yt-grid">'+links.map(t=>card(resolveItem(t))).join('')+'</div>':'';
 if(c)c.innerHTML=catalog.length?catalog.map(card).join(''):'<p class="muted">No hay sugerencias disponibles. Importa tu enlace de YouTube.</p>';
}
function setStatus(message,error=false){if(!root)return;const el=$('#yt-search-status',root);if(el){el.textContent=message;el.classList.toggle('sc-error',error)}}
function drawResults(){if(!root||!consented)return;const c=$('#yt-results',root);if(!c)return;c.innerHTML=results.length?'<div class="section-head"><div><h2>Resultados de YouTube</h2><p>'+results.length+' vídeos · '+e(lastQuery)+'</p></div><button class="text-btn" data-yt-action="clear-results">Limpiar</button></div><div class="yt-grid">'+results.map(card).join('')+'</div>'+(token?'<button class="sc-secondary yt-more" data-yt-action="more">Más resultados</button>':''):''}
function emptyPlayer(note='Selecciona un videoclip o pega un enlace de YouTube.'){
 if(!root)return;const p=$('#yt-player',root);if(!p)return;p.innerHTML='<div class="yt-player-empty">'+icon('video')+'<div><strong>Reproductor de YouTube</strong><p>'+e(note)+'</p></div>'+(last?'<button class="sc-secondary" data-yt-action="reopen">'+icon('play')+'Reabrir vídeo</button>':'')+'</div>'
}
export function stopYouTube(note='El vídeo se ha cerrado. Puedes reabrirlo cuando quieras.'){observer?.disconnect();observer=null;if(active){last=active;active=null;emptyPlayer(note)}}
export function leaveYouTube(){stopYouTube();controller?.abort();requestId++;root=null;active=null;last=null;results=[];token='';prefill=''}
function show(t){
 if(!root||!consented||!validItem(t))return;
 observer?.disconnect();active=t;last=t;opts.pauseNative?.();const target=$('#yt-player',root);
 target.innerHTML='<div class="yt-player-header"><div><h2>'+e(label(t))+'</h2><p>'+e(t.channel|| (t.kind==='playlist'?'Playlist':'YouTube'))+' · Reproductor oficial</p></div><button class="icon-btn plain" data-yt-action="close-player" title="Cerrar vídeo" aria-label="Cerrar vídeo">'+icon('x')+'</button></div><iframe class="yt-iframe" title="Reproductor oficial de YouTube: '+e(label(t))+'" src="'+e(youtubeEmbed(t,location.origin))+'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><div class="yt-player-actions"><button class="sc-secondary" id="yt-save-current" data-yt-action="save-current">'+icon('heart')+'Guardar enlace</button><a class="sc-secondary" href="'+e(youtubePermalink(t))+'" target="_blank" rel="noopener noreferrer">'+icon('external')+'Abrir en YouTube</a></div><p class="sc-footnote">La reproducción, los anuncios, la duración y la disponibilidad son responsabilidad de YouTube. Si el vídeo está restringido, utiliza el enlace oficial.</p>';
 updateSave();
 target.scrollIntoView({block:'start',behavior:'smooth'});
 // Keep the official player on-screen. Stop instead of playing under other views or in the background.
 const frame=$('.yt-iframe',target);if('IntersectionObserver' in window){let wasVisible=false;observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.intersectionRatio>=.25)wasVisible=true;else if(wasVisible&&active&&entry.intersectionRatio===0)stopYouTube('El vídeo se ha cerrado al salir de la vista. Reábrelo para continuar.')}},{threshold:[0,.25]});observer.observe(frame)}
}
async function runSearch(query,more=false){
 if(!root||!consented||!key)return;
 const q=String(query??'').trim();if(!q){setStatus('Escribe una canción o artista.',true);return}
 controller?.abort();const id=++requestId;const ctl=new AbortController();controller=ctl;const timeout=setTimeout(()=>ctl.abort(),16000);
 const button=$('#yt-search-submit',root);if(button)button.disabled=true;
 if(!more){results=[];token='';lastQuery=q;drawResults()}setStatus('Buscando en YouTube…');
 try{
  const resp=await fetch(buildSearchURL(q,key,more?token:''),{signal:ctl.signal,headers:{accept:'application/json'},referrerPolicy:'strict-origin-when-cross-origin'});
  const data=await resp.json().catch(()=>({}));if(id!==requestId||!root)return;
  if(!resp.ok){throw Error(searchErrorMessage(resp.status,data.error?.errors?.[0]?.reason))}
  const next=normalizeSearchResults(data);results=more?[...new Map([...results,...next.items].map(t=>[uid(t),t])).values()]:next.items;token=next.next;lastQuery=q;drawResults();setStatus(results.length?'':'No hay resultados incrustables para esta búsqueda.');
 }catch(err){if(id===requestId&&root)setStatus(err.name==='AbortError'?'La búsqueda ha tardado demasiado. Inténtalo otra vez.':(err.message?.startsWith('La clave')||err.message?.startsWith('Has alcanzado')||err.message?.startsWith('YouTube no')?err.message:'No se pudo conectar con YouTube. Importa un enlace o vuelve a intentar.'),true)}
 finally{clearTimeout(timeout);if(id===requestId&&root){const b=$('#yt-search-submit',root);if(b)b.disabled=false}}
}
function privacyHTML(){return '<div class="yt-policy"><h3>Privacidad y condiciones de YouTube</h3><p>Beefy utiliza los Servicios de API de YouTube para reproducir vídeos y listas públicas con su reproductor oficial y, con tu clave, hacer búsquedas. Al usar esta integración aceptas los <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">Términos de YouTube</a>. Consulta también la <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Política de Privacidad de Google</a>.</p><p>Los enlaces que guardes y tu aceptación se conservan en este navegador. La clave opcional se guarda solo durante la sesión de la pestaña y las consultas se envían directamente a Google, junto con la clave y la información normal de conexión. Los resultados se mantienen en memoria y no se envían a un servidor de Beefy. Al abrir vídeos o cargar sus miniaturas, YouTube puede conocer tu dirección IP, navegador y origen, usar cookies u otras tecnologías y mostrar publicidad. No solicitamos acceso a tu cuenta ni descargamos vídeos o audio.</p><p>Puedes retirar tu aceptación, borrar los enlaces y eliminar la clave en esta misma sección. Los archivos, favoritos y playlists de las otras fuentes no se modifican.</p></div>'}
function settingsHTML(){return '<details class="yt-settings" '+(!key?'':'')+'><summary><span>'+icon('settings')+' Configurar búsqueda integrada</span><span class="yt-key-state">'+(key?'Clave configurada':'Opcional · sin clave')+'</span></summary><p>Para buscar sin salir de Beefy, habilita <b>YouTube Data API v3</b> en Google Cloud y crea una clave de API. Restringe la clave a esa API y al sitio <code>'+e(location.origin)+'/*</code>. No introduzcas secretos OAuth ni contraseñas.</p><a class="source-link" href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noopener noreferrer">Abrir Google Cloud '+icon('external')+'</a><form id="yt-key-form"><label for="yt-key">Clave de API (opcional)</label><div class="sc-input-row"><div class="sc-field">'+icon('key')+'<input id="yt-key" type="password" placeholder="'+(key?'Clave guardada; introduce otra para cambiarla':'Pega la clave restringida aquí')+'" autocomplete="off" spellcheck="false" required></div><button class="primary" type="submit">Guardar</button></div><small>La clave es visible para tu navegador y se envía solo a Google para buscar. Se conserva en esta pestaña durante la sesión, no se incluye en el código.</small></form>'+(key?'<button class="text-btn" data-yt-action="remove-key">Quitar clave</button>':'')+'</details>'}
function refreshSearchControls(){if(!root)return;const button=$('#yt-search-submit',root);if(button)button.innerHTML=icon('search')+(key?'Buscar aquí':'Buscar en YouTube');const msg=$('#yt-search-help',root);if(msg)msg.textContent=key?'Usa tu cuota de la API de YouTube. Cada consulta se realiza al pulsar Buscar.':'Sin clave, la búsqueda abre YouTube en otra pestaña. Copia el enlace y pégalo aquí.';const config=$('#yt-settings-wrap',root);if(config){config.innerHTML=settingsHTML();wireKey()}}
function wireKey(){const f=$('#yt-key-form',root);if(!f)return;f.onsubmit=event=>{event.preventDefault();const candidate=$('#yt-key',root).value.trim();if(!/^[A-Za-z0-9_-]{20,120}$/.test(candidate)){opts.notify?.('La clave no tiene un formato de API válido.');return}key=candidate;const stored=write(KEY,key,true);refreshSearchControls();opts.notify?.(stored?'Clave guardada en esta sesión.':'Clave disponible en memoria hasta recargar.');$('#yt-search',root)?.focus()}}
async function fetchCatalog(){if(!catalogFlight)catalogFlight=fetch('./youtube-catalog.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(arr=>{catalog=arr.filter(validItem);return catalog}).catch(()=>[]);await catalogFlight;if(root&&consented)drawCollections()}
function drawConsent(){root.innerHTML='<div class="page-head yt-page-head"><div class="sc-heading"><div class="yt-brand">'+icon('video')+'</div><div><h1>YouTube</h1><p>Éxitos, videoclips y playlists.</p></div></div></div><div class="yt-consent"><h2>Escucha y mira con YouTube</h2><p>Para activar esta fuente, revisa la información de privacidad. Audius, SoundCloud y tus archivos seguirán disponibles.</p>'+privacyHTML()+'<button class="primary" data-yt-action="consent">Aceptar y activar YouTube</button>'+(links.length?'<button class="text-btn" data-yt-action="erase-links">Borrar enlaces guardados</button>':'')+'</div>'}
function draw(){
 if(!root)return;if(!consented){drawConsent();return}
 root.innerHTML='<div class="page-head yt-page-head"><div class="sc-heading"><div class="yt-brand">'+icon('video')+'</div><div><h1>YouTube</h1><p>Éxitos, videoclips y playlists.</p></div></div><p class="sc-info">Reproduce vídeos y listas públicas mediante el reproductor oficial. No necesitas una clave para abrir enlaces. YouTube puede mostrar anuncios o bloquear ciertos vídeos.</p></div><div class="yt-toolbar"><form id="yt-link-form" class="sc-form"><label for="yt-link">Abrir vídeo o playlist</label><div class="sc-input-row"><div class="sc-field">'+icon('link')+'<input id="yt-link" type="text" required placeholder="youtube.com/watch?v=… o youtu.be/…"></div><button class="primary" type="submit">'+icon('play')+'Abrir</button></div><div class="sc-field yt-optional"><input id="yt-label" maxlength="100" placeholder="Nombre para guardar (opcional)"></div><small id="yt-link-status" role="status">También acepta Shorts, directos y listas públicas. Un enlace con lista abre la playlist.</small></form><form id="yt-search-form" class="sc-form"><label for="yt-search">Buscar música</label><div class="sc-input-row"><div class="sc-field">'+icon('search')+'<input id="yt-search" type="search" required placeholder="Canción, artista o vídeo…" value="'+e(prefill)+'"></div><button class="primary" id="yt-search-submit" type="submit"></button></div><small id="yt-search-help"></small><small role="status" id="yt-search-status"></small></form></div><div id="yt-settings-wrap"></div><section class="yt-player" id="yt-player" aria-label="Reproductor oficial de YouTube"></section><section id="yt-results" class="yt-section"></section><section id="yt-saved" class="yt-section"></section><section class="yt-section"><div class="section-head"><div><h2>Videoclips para empezar</h2><p>Selección de canales oficiales</p></div></div><div class="yt-grid" id="yt-catalog"><p class="muted">Cargando selección…</p></div></section><details class="yt-privacy"><summary>Privacidad y condiciones</summary>'+privacyHTML()+'<button class="text-btn" data-yt-action="revoke">Desactivar YouTube y retirar aceptación</button></details>';
 emptyPlayer();refreshSearchControls();drawResults();if(catalog.length)drawCollections();else fetchCatalog();
 $('#yt-link-form',root).onsubmit=ev=>{ev.preventDefault();const t=parseYouTubeURL($('#yt-link',root).value);const status=$('#yt-link-status',root);if(!t){status.textContent='Introduce un enlace válido de vídeo o playlist pública de YouTube.';status.classList.add('sc-error');return}status.textContent=t.kind==='playlist'?'Playlist reconocida.':'Vídeo reconocido.';status.classList.remove('sc-error');const custom=$('#yt-label',root).value.trim();show({...resolveItem(t),...(custom?{label:custom}:{})})};
 $('#yt-search-form',root).onsubmit=ev=>{ev.preventDefault();const q=$('#yt-search',root).value.trim();if(!q)return;prefill=q;if(key)runSearch(q);else window.open(youtubeSearchURL(q),'_blank','noopener,noreferrer')};
}
export function mountYouTube(container,options={}){
 opts=options;if(root===container&&container.dataset.ytMounted==='true'&&$('#yt-player',container))return;
 if(root===container&&container.dataset.ytMounted==='true'&&$('.yt-consent',container))return;
 root=container;container.dataset.ytMounted='true';prefill=options.query||'';draw();
 container.onclick=ev=>{const b=ev.target.closest('[data-yt-action]');if(!b)return;const t=findItem(b.dataset.kind,b.dataset.vid);switch(b.dataset.ytAction){
  case'consent':consented=true;write(CONSENT,'yes');draw();break;
  case'open':if(t)show(resolveItem(t));break;case'save':save(t);break;case'save-current':save(active);break;
  case'close-player':stopYouTube();break;case'reopen':if(last)show(last);break;
  case'more':if(token)runSearch(lastQuery,true);break;
  case'clear-results':controller?.abort();requestId++;results=[];token='';drawResults();setStatus('');{const submit=$('#yt-search-submit',root);if(submit)submit.disabled=false}break;
  case'remove-key':controller?.abort();requestId++;key='';write(KEY,'',true);results=[];token='';drawResults();refreshSearchControls();setStatus('Clave eliminada. Puedes buscar externamente o abrir enlaces.');{const submit=$('#yt-search-submit',root);if(submit)submit.disabled=false}break;
  case'erase-links':if(confirm('¿Borrar todos los enlaces guardados de YouTube de este navegador?')){links=[];saveLinks();if(!consented)drawConsent();else{drawCollections();drawResults();updateSave()}}break;
  case'revoke':stopYouTube();controller?.abort();requestId++;key='';write(KEY,'',true);write(CONSENT,'');consented=false;active=last=null;results=[];token='';draw();break;
 }};
}
if(typeof document!=='undefined'){document.addEventListener('visibilitychange',()=>{if(document.hidden)stopYouTube('El vídeo se ha cerrado al cambiar de pestaña. Reábrelo para continuar.')});window.addEventListener('pagehide',()=>stopYouTube())}
