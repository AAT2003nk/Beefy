import {icon} from './icons.js';
const $=(s,root=document)=>root.querySelector(s);
const e=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const STORE='beefy-soundcloud-links-v1';
const playerOrigin='https://w.soundcloud.com';
let catalog=[],catalogPromise,active=null,controller=null,rootEl=null,generation=0,callbacks={},searchTerm='';
export function normalizeSoundCloudURL(value){
 try{let u=new URL(String(value).trim());if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.port)return '';
  const host=u.hostname.toLowerCase();if(!['soundcloud.com','www.soundcloud.com','m.soundcloud.com','on.soundcloud.com'].includes(host))return '';
  const parts=u.pathname.split('/').filter(Boolean);if(!parts.length||parts.some(p=>!/^[-\w.]+$/.test(p)||p==='.'||p==='..'))return '';
  if(host==='on.soundcloud.com'){if(parts.length>2)return '';return 'https://on.soundcloud.com/'+parts.join('/')}
  if(parts.length>3||parts.length===3&&parts[1]!=='sets'||['discover','search','stream','you','upload','settings','signin','pages','terms-of-use'].includes(parts[0]))return '';
  return 'https://soundcloud.com/'+parts.join('/')
 }catch{return ''}
}
export function searchSoundCloud(query){const u=new URL('https://soundcloud.com/search/sounds');if(String(query??'').trim())u.searchParams.set('q',String(query).trim());return u.href}
export function soundCloudEmbed(src){
 try{const u=new URL(src);if(u.origin!==playerOrigin||u.pathname!=='/player/'||u.username||u.password||!u.searchParams.has('url'))return '';const target=new URL(u.searchParams.get('url'));if(target.protocol!=='https:'||target.username||target.password||target.port||!['api.soundcloud.com','soundcloud.com','www.soundcloud.com','on.soundcloud.com'].includes(target.hostname))return '';
  // Keep the official player, artwork, uploader, sharing and purchase functionality intact.
  u.searchParams.set('auto_play','false');u.searchParams.set('visual','false');u.searchParams.set('show_artwork','true');u.searchParams.set('show_user','true');u.searchParams.set('color','#ff8362');u.searchParams.delete('maxheight');return u.href
 }catch{return ''}
}
function artworkURL(v){try{let u=new URL(v);return u.protocol==='https:'&&(u.hostname==='sndcdn.com'||u.hostname.endsWith('.sndcdn.com'))?u.href:''}catch{return ''}}
export function parseOEmbed(data,fallbackURL){
 if(!data||typeof data.html!=='string')throw Error('SoundCloud no devolvió un reproductor disponible.');
 const src=data.html.match(/<iframe\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1]?.replaceAll('&amp;','&');
 const embed=soundCloudEmbed(src);
 const url=normalizeSoundCloudURL(fallbackURL);if(!embed||!url)throw Error('Este enlace no incluye un reproductor válido.');
 const artist=String(data.author_name||'SoundCloud').slice(0,200);let title=String(data.title||'Contenido de SoundCloud').slice(0,220);
 if(title.endsWith(' by '+artist))title=title.slice(0,-(' by '+artist).length);
 return {url,title,artist,artwork:artworkURL(data.thumbnail_url),embed};
}
async function resolveURL(url,signal){const api=new URL('https://soundcloud.com/oembed');api.search=new URLSearchParams({format:'json',url,maxheight:'166',auto_play:'false'});const r=await fetch(api,{signal,headers:{accept:'application/json'}});if(!r.ok)throw Error('SoundCloud no ha habilitado un reproductor para este enlace, o no está disponible.');return parseOEmbed(await r.json(),url)}
function loadSaved(){try{const arr=JSON.parse(localStorage.getItem(STORE)||'[]');return Array.isArray(arr)?arr.filter(t=>normalizeSoundCloudURL(t.url)).map(t=>({url:normalizeSoundCloudURL(t.url)})).slice(0,100):[]}catch{return []}}
let saved=typeof localStorage!=='undefined'?loadSaved():[];
function isSaved(t){return saved.some(x=>x.url===t.url)}
function toggleSave(t){if(!t)return;if(isSaved(t)){saved=saved.filter(x=>x.url!==t.url);callbacks.notify?.('Enlace quitado de tu colección.')}else{saved=[{url:t.url},...saved].slice(0,100);callbacks.notify?.('Enlace guardado en SoundCloud.')}try{localStorage.setItem(STORE,JSON.stringify(saved))}catch{callbacks.notify?.('No se pudo guardar en el navegador.')}renderSaved();updateSaveButton()}
function cardsHTML(list){return list.map(item=>({...item,...catalog.find(t=>t.url===item.url),title:catalog.find(t=>t.url===item.url)?.title||item.title||new URL(item.url).pathname.split('/').filter(Boolean).join(' / '),artist:catalog.find(t=>t.url===item.url)?.artist||item.artist||'SoundCloud'})).map(t=>'<div class="sc-card"><button class="sc-card-main" data-sc-action="open" data-sc-url="'+e(t.url)+'" aria-label="Abrir '+e(t.title)+' en reproductor SoundCloud"><div class="sc-art">'+icon('disc')+(artworkURL(t.artwork)?'<img class="artwork" loading="lazy" decoding="async" src="'+e(artworkURL(t.artwork))+'" alt="">':'')+'<span class="sc-card-play">'+icon('play')+'</span></div><strong>'+e(t.title)+'</strong><span>'+e(t.artist)+'</span></button><button class="icon-btn plain sc-save-card '+(isSaved(t)?'liked':'')+'" data-sc-action="save" data-sc-url="'+e(t.url)+'" aria-label="'+(isSaved(t)?'Quitar de guardadas':'Guardar enlace')+'" title="'+(isSaved(t)?'Quitar de guardadas':'Guardar enlace')+'">'+icon('heart')+'</button></div>').join('')}
function renderSaved(){if(!rootEl)return;const sec=$('#sc-saved',rootEl);if(!sec)return;sec.innerHTML=saved.length?'<div class="section-head"><div><h2>Guardadas de SoundCloud</h2><p>'+saved.length+' enlaces en este dispositivo</p></div></div><div class="sc-grid">'+cardsHTML(saved)+'</div>':'';const g=$('#sc-catalog',rootEl);if(g)g.innerHTML=catalog.length?cardsHTML(catalog):'<p class="muted">No se pudo cargar la selección. Puedes pegar un enlace de SoundCloud.</p>'}
function updateSaveButton(){if(!rootEl||!active)return;const b=$('#sc-save-active',rootEl);if(b){b.innerHTML=icon('heart')+(isSaved(active)?'Guardada':'Guardar enlace');b.classList.toggle('sc-liked',isSaved(active));b.setAttribute('aria-pressed',String(isSaved(active)))}}
function playerEmpty(){if(!rootEl)return;$('#sc-player',rootEl).innerHTML='<div class="sc-player-empty">'+icon('wave')+'<div><strong>Tu reproductor de SoundCloud</strong><p>Elige una canción o pega su enlace. La reproducción se controla desde el reproductor oficial.</p></div></div>'}
function showPlayer(t){if(!rootEl)return;active=t;callbacks.pauseNative?.();const target=$('#sc-player',rootEl);
 target.innerHTML='<div class="sc-player-head"><div><h2>'+e(t.title)+'</h2><p>'+e(t.artist)+' · SoundCloud</p></div><button class="icon-btn plain" data-sc-action="stop" aria-label="Cerrar reproductor SoundCloud" title="Cerrar reproductor">'+icon('x')+'</button></div><iframe title="Reproductor oficial de SoundCloud: '+e(t.title)+'" class="sc-iframe" src="'+e(soundCloudEmbed(t.embed))+'" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" scrolling="no" loading="eager"></iframe><div class="sc-player-actions"><button class="sc-secondary" id="sc-save-active" data-sc-action="save-active">'+icon('heart')+'Guardar enlace</button><a class="sc-secondary" href="'+e(normalizeSoundCloudURL(t.url))+'" target="_blank" rel="noopener noreferrer">'+icon('external')+'Abrir en SoundCloud</a></div><p class="sc-footnote">Si la canción solo ofrece un adelanto, está bloqueada o incluye publicidad, se aplica la disponibilidad de SoundCloud. No la modificamos.</p>';
 updateSaveButton();
 if(window.matchMedia('(max-width: 650px)').matches)target.scrollIntoView({block:'start',behavior:'smooth'});
}
function setMessage(msg,error=false){if(!rootEl)return;let p=$('#sc-message',rootEl);p.textContent=msg;p.classList.toggle('sc-error',error)}
async function openURL(value){const url=normalizeSoundCloudURL(value);if(!url){setMessage('Pega un enlace público válido de SoundCloud (canción, perfil o playlist).',true);return}
 controller?.abort();const id=++generation;
 controller=new AbortController();const ctl=controller;const timeout=setTimeout(()=>ctl.abort(),12000);setMessage('Consultando el enlace en SoundCloud…');try{const t=await resolveURL(url,ctl.signal);if(id!==generation||!rootEl?.isConnected)return;setMessage('');showPlayer(t)}catch(err){if(id===generation)setMessage(err.name==='AbortError'?'SoundCloud no ha respondido. Inténtalo otra vez.':err.message,true)}finally{clearTimeout(timeout)}
}
export function stopSoundCloud(){controller?.abort();generation++;active=null;if(rootEl?.isConnected)playerEmpty()}
export function leaveSoundCloud(){stopSoundCloud();rootEl=null}
async function loadCatalog(){if(!catalogPromise)catalogPromise=fetch('./soundcloud-catalog.json').then(r=>{if(!r.ok)throw Error('Catálogo no disponible');return r.json()}).then(list=>{catalog=list.filter(t=>normalizeSoundCloudURL(t.url)&&t.title&&t.artist);return catalog}).catch(()=>[]);await catalogPromise;if(rootEl?.isConnected)renderSaved()}
export function mountSoundCloud(container,opts={}){
 callbacks=opts;if(rootEl===container&&container.dataset.scMounted==='true'&&$('#sc-player',container))return;
 rootEl=container;container.dataset.scMounted='true';active=null;searchTerm=opts.query||'';
 container.innerHTML='<div class="page-head sc-page-head"><div class="sc-heading"><div class="sc-brand">'+icon('cloud')+'</div><div><h1>SoundCloud</h1><p>Éxitos conocidos, remixes y sesiones.</p></div></div><p class="sc-info">Escucha contenido público con el reproductor oficial de SoundCloud. Sin suscripción de Beefy; algunas pistas pueden tener anuncios, adelantos o restricciones.</p></div><div class="sc-tools"><form id="sc-search-form" class="sc-form"><label for="sc-search">Buscar canciones y artistas</label><div class="sc-input-row"><div class="sc-field">'+icon('search')+'<input id="sc-search" type="search" placeholder="Artista, canción, sesión…" value="'+e(searchTerm)+'" required></div><button class="primary" type="submit">'+icon('search')+'Buscar</button></div><small>La búsqueda abre SoundCloud en otra pestaña. Copia el enlace de la pista que quieras escuchar.</small></form><form id="sc-link-form" class="sc-form"><label for="sc-url">Reproducir un enlace</label><div class="sc-input-row"><div class="sc-field">'+icon('link')+'<input id="sc-url" type="url" required placeholder="https://soundcloud.com/…"></div><button class="primary" type="submit">'+icon('play')+'Abrir</button></div><small id="sc-message" role="status"></small></form></div><section id="sc-player" class="sc-player" aria-label="Reproductor SoundCloud"></section><section id="sc-saved" class="sc-section"></section><section class="sc-section"><div class="section-head"><div><h2>Éxitos para empezar</h2><p>Enlaces seleccionados; SoundCloud comprueba la disponibilidad al abrirlos.</p></div></div><div id="sc-catalog" class="sc-grid"><p class="muted">Cargando selección…</p></div></section><a class="source-link" href="https://soundcloud.com" target="_blank" rel="noopener noreferrer">Explorar todo SoundCloud '+icon('external')+'</a>';
 playerEmpty();$('#sc-search-form',container).addEventListener('submit',ev=>{ev.preventDefault();searchTerm=$('#sc-search',container).value;window.open(searchSoundCloud(searchTerm),'_blank','noopener,noreferrer')});
 $('#sc-link-form',container).addEventListener('submit',ev=>{ev.preventDefault();openURL($('#sc-url',container).value)});
 // Assign onclick rather than accumulating handlers each time the view is remounted.
 container.onclick=ev=>{const b=ev.target.closest('[data-sc-action]');if(!b)return;const t=[...catalog,...saved].find(x=>x.url===b.dataset.scUrl);switch(b.dataset.scAction){case'open':if(t)openURL(t.url);break;case'save':toggleSave(t);break;case'save-active':toggleSave(active);break;case'stop':stopSoundCloud();break}};
 if(catalog.length)renderSaved();else{if(saved.length){const sec=$('#sc-saved',container);sec.innerHTML='<div class="section-head"><h2>Guardadas de SoundCloud</h2></div><div class="sc-grid">'+cardsHTML(saved)+'</div>'}loadCatalog();}
}
