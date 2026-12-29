import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeSoundCloudURL,searchSoundCloud,soundCloudEmbed,parseOEmbed} from '../dist/soundcloud.js';
const permalink='https://soundcloud.com/billieeilish/ocean-eyes';
const embed='https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F233719633&show_artwork=true';
test('normaliza enlaces públicos y elimina parámetros de seguimiento',()=>{
 assert.equal(normalizeSoundCloudURL(permalink+'?utm_source=clipboard#t=0:00'),permalink);
 assert.equal(normalizeSoundCloudURL('https://on.soundcloud.com/aBCd1234'),'https://on.soundcloud.com/aBCd1234');
 assert.equal(normalizeSoundCloudURL('https://soundcloud.com/artist/sets/playlist'),'https://soundcloud.com/artist/sets/playlist');
});
test('rechaza dominios ajenos, credenciales y URL de búsqueda o ruta privada',()=>{
 for(const bad of ['https://soundcloud.com.evil.example/a/b','https://evil.example/soundcloud.com/a','javascript:alert(1)','https://user:pass@soundcloud.com/a/b','https://soundcloud.com/search','https://soundcloud.com/a/b/s-private'])assert.equal(normalizeSoundCloudURL(bad),'')
});
test('solo usa la URL del widget oficial y recursos de SoundCloud',()=>{
 const u=new URL(soundCloudEmbed(embed));assert.equal(u.origin,'https://w.soundcloud.com');assert.equal(u.searchParams.get('auto_play'),'false');assert.equal(u.searchParams.get('show_user'),'true');
 assert.equal(soundCloudEmbed('https://evil.example/player/?url='+encodeURIComponent(permalink)),'');
 assert.equal(soundCloudEmbed('https://w.soundcloud.com/player/?url=https%3A%2F%2Fevil.example%2Fa'),'');
});
test('procesa metadatos oEmbed sin inyectar HTML de terceros',()=>{
 const t=parseOEmbed({title:'Ocean Eyes by Billie Eilish',author_name:'Billie Eilish',thumbnail_url:'https://i1.sndcdn.com/art.jpg',html:'<iframe src="'+embed.replaceAll('&','&amp;')+'"></iframe>'},permalink);
 assert.equal(t.title,'Ocean Eyes');assert.equal(t.artist,'Billie Eilish');assert.equal(t.url,permalink);assert.equal(new URL(t.embed).origin,'https://w.soundcloud.com');
 assert.throws(()=>parseOEmbed({html:'<iframe src="https://evil.example"></iframe>'},permalink));
});
test('envía consultas a la búsqueda oficial con codificación correcta',()=>{
 const u=new URL(searchSoundCloud('Rosalía & The Weeknd'));assert.equal(u.origin,'https://soundcloud.com');assert.equal(u.pathname,'/search/sounds');assert.equal(u.searchParams.get('q'),'Rosalía & The Weeknd')
});
test('los 12 enlaces editoriales no almacenan datos de oEmbed',()=>{
 const c=JSON.parse(readFileSync(new URL('../dist/soundcloud-catalog.json',import.meta.url)));assert.equal(c.length,12);
 for(const t of c){assert.ok(t.title&&t.artist);assert.equal(normalizeSoundCloudURL(t.url),t.url);assert.equal(t.embed,undefined);assert.equal(t.artwork,undefined)}
});
