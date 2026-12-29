import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
test('la edición pública no incluye instantáneas de APIs ni identidad de hosting privado',()=>{
 assert.equal(existsSync(new URL('../dist/catalog.json',import.meta.url)),false);
 assert.equal(existsSync(new URL('../.openai/hosting.json',import.meta.url)),false);
 const yt=JSON.parse(readFileSync(new URL('../dist/youtube-catalog.json',import.meta.url)));
 assert.ok(yt.every(t=>!('thumbnail' in t)));
});
test('recursos de entrada relativos y presentes para repositorios de GitHub Pages',()=>{
 const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');
 for(const path of ['./styles.css','./app.js']){
  assert.ok(html.includes(path));
  assert.ok(existsSync(new URL('../dist/'+path,import.meta.url)));
 }
 for(const path of ['privacy.html','assets/hero.png','youtube-catalog.json','soundcloud-catalog.json'])assert.ok(existsSync(new URL('../dist/'+path,import.meta.url)));
});
