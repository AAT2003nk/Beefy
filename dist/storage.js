const KEY='beefy-v2';
export function loadState(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return {}}}
export function saveState(data){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch{return false}}
let promise;
function db(){if(!promise)promise=new Promise((resolve,reject)=>{let r=indexedDB.open('beefy-audio-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('files',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});return promise}
async function tx(mode,act){const database=await db();return new Promise((resolve,reject)=>{const t=database.transaction('files',mode);const r=act(t.objectStore('files'));t.oncomplete=()=>resolve(r.result);t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
export const localStore={all:()=>tx('readonly',s=>s.getAll()),put:item=>tx('readwrite',s=>s.put(item)),remove:id=>tx('readwrite',s=>s.delete(id))};
