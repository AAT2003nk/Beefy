import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseYouTubeURL, validItem, youtubePermalink, youtubeEmbed, youtubeSearchURL, buildSearchURL, normalizeSearchResults, searchErrorMessage} from '../dist/youtube.js';
const ID='4NRXx6U8ABQ', PID='PLBCF2DAC6FFB574DE', ORIGIN='https://beefy.example';
test('importa vídeos de watch, enlaces cortos, shorts, directos, Music y embed',()=>{
 for(const url of [
  'https://www.youtube.com/watch?v='+ID,'https://youtu.be/'+ID+'?si=abc','https://youtube.com/shorts/'+ID,
  'https://m.youtube.com/live/'+ID,'https://music.youtube.com/watch?v='+ID,'https://www.youtube.com/embed/'+ID,
  'youtu.be/'+ID,ID
 ])assert.deepEqual(parseYouTubeURL(url),{kind:'video',id:ID},url);
});
test('importa playlists públicas y conserva playlist en enlaces que incluyen vídeo',()=>{
 for(const url of ['https://youtube.com/playlist?list='+PID,'https://youtube.com/watch?v='+ID+'&list='+PID,'https://youtu.be/'+ID+'?list='+PID,'https://www.youtube.com/embed/videoseries?list='+PID])assert.deepEqual(parseYouTubeURL(url),{kind:'playlist',id:PID});
});
test('rechaza dominios ajenos, credenciales, puertos y enlaces no reproducibles',()=>{
 for(const bad of ['https://evil.example/watch?v='+ID,'https://youtube.com.evil.example/watch?v='+ID,'https://user:pass@youtube.com/watch?v='+ID,'https://youtube.com:444/watch?v='+ID,'javascript:alert(1)','https://youtube.com/@artist','https://youtube.com/watch?v=short','https://youtube.com/playlist?list=bad','https://youtube.com/search?list='+PID])assert.equal(parseYouTubeURL(bad),null,bad);
});
test('solo genera embeds oficiales con controles visibles y sin autoplay',()=>{
 const u=new URL(youtubeEmbed({kind:'video',id:ID},ORIGIN));
 assert.equal(u.origin,'https://www.youtube.com');assert.equal(u.pathname,'/embed/'+ID);
 assert.equal(u.searchParams.get('origin'),ORIGIN);assert.equal(u.searchParams.get('controls'),'1');assert.equal(u.searchParams.get('autoplay'),'0');
 assert.equal(u.searchParams.get('playsinline'),'1');
 assert.equal(youtubeEmbed({kind:'video',id:'invalid'},ORIGIN),'');
});
test('genera embed y permalink de playlist sin datos API o clave',()=>{
 const list={kind:'playlist',id:PID},u=new URL(youtubeEmbed(list,ORIGIN));
 assert.equal(u.pathname,'/embed/videoseries');assert.equal(u.searchParams.get('listType'),'playlist');assert.equal(u.searchParams.get('list'),PID);assert.equal(u.searchParams.has('key'),false);
 assert.equal(youtubePermalink(list),'https://www.youtube.com/playlist?list='+PID);
 assert.equal(youtubePermalink({kind:'video',id:ID}),'https://www.youtube.com/watch?v='+ID);
});
test('búsqueda externa sin clave, con codificación correcta',()=>{
 const u=new URL(youtubeSearchURL('Rosalía & The Weeknd'));
 assert.equal(u.origin,'https://www.youtube.com');assert.equal(u.searchParams.get('search_query'),'Rosalía & The Weeknd');assert.equal(u.searchParams.has('key'),false)
});
test('API oficial usa filtros de música, reproducción externa y paginación',()=>{
 const u=new URL(buildSearchURL('Dua Lipa & Billie','test-key','next-token'));assert.equal(u.origin,'https://www.googleapis.com');assert.equal(u.pathname,'/youtube/v3/search');
 assert.equal(u.searchParams.get('type'),'video');assert.equal(u.searchParams.get('videoEmbeddable'),'true');assert.equal(u.searchParams.get('videoSyndicated'),'true');assert.equal(u.searchParams.get('videoCategoryId'),'10');assert.equal(u.searchParams.get('q'),'Dua Lipa & Billie');assert.equal(u.searchParams.get('key'),'test-key');assert.equal(u.searchParams.get('pageToken'),'next-token');
 assert.throws(()=>buildSearchURL('Dua Lipa',''));assert.throws(()=>buildSearchURL('','test-key'));
});
test('normaliza resultados de API sin contaminar identificadores ni miniaturas',()=>{
 const r=normalizeSearchResults({nextPageToken:'next',items:[{id:{videoId:ID},snippet:{title:'A &amp; B',channelTitle:'Canal',thumbnails:{medium:{url:'https://i.ytimg.com/vi/'+ID+'/mqdefault.jpg'}}}},{id:{videoId:'invalid'},snippet:{title:'no'}},{id:{videoId:'viimfQi_pUw'},snippet:{title:'Otro',channelTitle:'Canal',thumbnails:{default:{url:'https://evil.example/pic.jpg'}}}}]});
 assert.equal(r.items.length,2);assert.equal(r.items[0].title,'A & B');assert.equal(r.items[0].channel,'Canal');assert.equal(r.items[1].thumbnail,'');assert.equal(r.next,'next');
});
test('explica cuotas y claves inválidas sin mostrar secretos',()=>{
 assert.match(searchErrorMessage(403,'quotaExceeded'),/límite/);
 assert.match(searchErrorMessage(403,'keyInvalid'),/clave/);
 assert.match(searchErrorMessage(500,''),/no pudo/)
});
test('selección contiene once vídeos oficiales identificables',()=>{
 const data=JSON.parse(readFileSync(new URL('../dist/youtube-catalog.json',import.meta.url)));assert.equal(data.length,11);
 assert.ok(data.every(t=>validItem(t)&&t.title&&t.channel&&youtubeEmbed(t,ORIGIN)));
});
test('markup conserva fuentes, biblioteca y tamaño mínimo del reproductor',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'),css=readFileSync(new URL('../dist/styles.css',import.meta.url),'utf8');
 for(const name of ['youtube','soundcloud','discover','local','favorites'])assert.match(html,new RegExp('data-nav="'+name+'"'));
 assert.match(css,/\.yt-iframe\{[^}]*min-width:200px[^}]*min-height:200px/);
});
