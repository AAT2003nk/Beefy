import test from 'node:test';
import assert from 'node:assert/strict';
import {normalize,streamURL} from '../dist/provider.js';
const raw={id:'abc123',title:' Track ',user:{name:'Artist'},duration:120,genre:'Chill',artwork:{'480x480':'https://example.com/image.jpg'},permalink:'/artist/track',is_streamable:true,is_stream_gated:false,is_available:true,access:{stream:true}};
test('normaliza pista pública',()=>{const t=normalize(raw);assert.equal(t.title,'Track');assert.equal(t.artist,'Artist');assert.equal(t.duration,120);assert.equal(t.source,'audius');assert.equal(t.link,'https://audius.co/artist/track')});
test('excluye pistas restringidas o no disponibles',()=>{for(const r of [{...raw,is_stream_gated:true},{...raw,is_streamable:false},{...raw,is_unlisted:true},{...raw,is_available:false},{...raw,access:{stream:false}},{...raw,is_delete:true}])assert.equal(normalize(r),null)});
test('usa streaming oficial y codifica el ID',()=>assert.equal(streamURL('a/b'),'https://api.audius.co/v1/tracks/a%2Fb/stream?app_name=Beefy'));
test('rechaza imágenes no HTTPS',()=>assert.equal(normalize({...raw,artwork:{'480x480':'javascript:alert(1)'}}).artwork,''));
