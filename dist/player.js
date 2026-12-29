import {streamURL} from './provider.js';
import {state,key,refs,persist} from './state.js';
const audio=document.querySelector('#audio');
let update=()=>{},notify=()=>{},generation=0;
export function initPlayer(onUpdate,onNotify){update=onUpdate;notify=onNotify;audio.volume=state.volume;
 for(const ev of ['play','pause','timeupdate','durationchange','loadedmetadata','volumechange','waiting','canplay'])audio.addEventListener(ev,()=>{state.playing=!audio.paused&&!audio.ended;update(ev)});
 audio.addEventListener('ended',()=>{state.playing=false;if(state.repeat){audio.currentTime=0;audio.play().catch(()=>notify('No se pudo repetir la pista.'));}else if(state.queue.length)next();else update('ended')});
 audio.addEventListener('error',()=>{state.playing=false;notify('No se pudo reproducir esta pista. Comprueba la conexión o el formato.');update('error')});
 if('mediaSession' in navigator){for(const [action,handler] of [['play',toggle],['pause',()=>audio.pause()],['previoustrack',prev],['nexttrack',next],['seekto',e=>{if(Number.isFinite(e.seekTime)&&Number.isFinite(audio.duration))audio.currentTime=Math.max(0,Math.min(e.seekTime,audio.duration))}]] ){try{navigator.mediaSession.setActionHandler(action,handler)}catch{}}}
}
export function play(track,list){if(!track)return;const resolved=track.source==='local'?state.local.find(t=>key(t)===key(track)):track;if(!resolved){notify('Importa este archivo local de nuevo para reproducirlo.');return}
 if(state.current&&key(state.current)===key(resolved)&&audio.src&&!audio.error){toggle();return}
 if(list){const idx=list.findIndex(t=>key(t)===key(resolved));state.queue=list.slice(idx+1).filter(t=>key(t)!==key(resolved))}
 state.current=resolved;state.playing=false;state.history=[refs(resolved),...state.history.filter(t=>key(t)!==key(resolved))].slice(0,60);persist();
 const g=++generation;audio.src=resolved.source==='local'?resolved.url:streamURL(resolved.id);audio.load();
 if('mediaSession' in navigator&&'MediaMetadata' in window){try{navigator.mediaSession.metadata=new MediaMetadata({title:resolved.title,artist:resolved.artist,artwork:resolved.artwork?[{src:resolved.artwork}]:[]})}catch{}}
 update('track'); audio.play().catch(e=>{if(g===generation&&e.name!=='AbortError'){notify('No se pudo iniciar el audio. Pulsa reproducir para volver a intentar.');update('error')}})
}
export function toggle(){if(!state.current){if(state.queue.length)next();else notify('Selecciona una canción para empezar.');return}if(audio.paused){if(audio.error){audio.src=state.current.source==='local'?state.current.url:streamURL(state.current.id);audio.load()}audio.play().catch(()=>notify('No se pudo iniciar la reproducción.'))}else audio.pause()}
export function next(){if(!state.queue.length){notify('No quedan canciones en la cola.');return}const index=state.shuffle?Math.floor(Math.random()*state.queue.length):0;const [t]=state.queue.splice(index,1);if(state.current&&key(state.current)===key(t)){audio.currentTime=0;audio.play().catch(()=>notify('No se pudo reproducir.'));update('queue')}else play(t)}
export function prev(){if(audio.currentTime>3){audio.currentTime=0;return}const previous=state.history.find(t=>!state.current||key(t)!==key(state.current));if(previous){if(state.current)state.queue.unshift(state.current);play(previous)}else audio.currentTime=0}
export function addQueue(t){if(!state.queue.some(x=>key(x)===key(t))){state.queue.push(t);update('queue');notify('Añadida a la cola')}else notify('Ya está en la cola')}
export function seek(value){if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=audio.duration*value}
export function changeVolume(value){audio.muted=false;state.volume=Math.max(0,Math.min(1,Number(value)));audio.volume=state.volume;persist()}
export function mute(){audio.muted=!audio.muted;update('volumechange')}
export function status(){return{time:audio.currentTime||0,duration:Number.isFinite(audio.duration)?audio.duration:state.current?.duration||0,seekable:Number.isFinite(audio.duration)&&audio.duration>0,muted:audio.muted,volume:audio.volume}}

export function pause(){audio.pause()}
