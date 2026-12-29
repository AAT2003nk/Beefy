import {loadState,saveState} from './storage.js';
const saved=loadState();
export const state={view:'discover',genre:'',query:'',catalog:[],results:[],local:[],favorites:Array.isArray(saved.favorites)?saved.favorites:[],playlists:Array.isArray(saved.playlists)?saved.playlists:[],history:Array.isArray(saved.history)?saved.history:[],queue:[],current:null,playing:false,volume:Number.isFinite(saved.volume)?Math.max(0,Math.min(1,saved.volume)):.8,shuffle:false,repeat:false,online:false};
export function persist(){return saveState({favorites:state.favorites,playlists:state.playlists,history:state.history,volume:state.volume})}
export function key(track){return track.source+':'+track.id}
export function refs(track){const {url,file,...rest}=track;return rest}
