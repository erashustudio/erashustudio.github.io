import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

test('Offline install and recovery request one release, without copying room or visitor query parameters',async()=>{
  const scope='https://arcade.test/arcade/';
  const listeners={},store=new Map(),requests=[];
  const cache={
    async match(key){return store.get(key)},
    async put(key,response){store.set(key,response)}
  };
  const self={registration:{scope},location:new URL(scope),
    addEventListener:(type,fn)=>{listeners[type]=fn}};
  const fetch=async (url,options)=>{
    assert.equal(options.credentials,'omit');
    if(options.cache==='only-if-cached')throw Error('no optional artwork');
    requests.push(new URL(url));
    const ext=new URL(url).pathname.split('.').at(-1);
    const type={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp'}[ext]||'image/png';
    return new Response('file',{headers:{'content-type':type}});
  };
  const source=readFileSync(new URL('../../arcade/sw.js',import.meta.url),'utf8');
  runInNewContext(source,{URL,self,fetch,caches:{open:async()=>cache}});
  let work;
  listeners.install({waitUntil:value=>{work=value}});
  await work;
  assert.ok(store.has(scope+'games.js')&&store.has(scope+'oyunlar.html'));
  assert.ok([...store.keys()].every(k=>!k.includes('?')));
  const version=requests[0].search;
  assert.match(version,/^\?v=[a-z\d._-]+$/i);
  assert.ok(requests.every(u=>u.search===version));
  const key=scope+'oyunlar.html';
  store.delete(key);
  listeners.fetch({request:new Request(key+'?lang=tr&invite=secret'),respondWith:value=>{work=value}});
  await work;
  assert.equal(requests.at(-1).href,key+version);
  assert.ok(store.has(key));
});
