import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webcrypto } from 'node:crypto';
import '../../arcade/engine.js';

const {create,levels}=globalThis.EchoEngine;
const source=readFileSync(new URL('../../arcade/games.js',import.meta.url));
const api=await import('data:text/javascript;base64,'+source.toString('base64'));
globalThis.crypto??=webcrypto;

test('Crystals have space for their glint and bob on both sides of the mirror',()=>{
  for(const mirror of [false,true])for(let i=0;i<levels.length;i++){
    const {shard,platforms,gates,name}=create(i,mirror).level;
    for(const b of [...platforms,...gates]){
      assert.ok(shard.x+8<=b.x || shard.x-8>=b.x+b.w ||
        shard.y+10<=b.y || shard.y-10>=b.y+b.h,name);
    }
  }
});

test('First Steps can be completed with both jumps and the shard in either direction',()=>{
  for(const mirror of [false,true]){
    const g=create(0,mirror),events=[];
    for(let i=0;i<160;i++){
      events.push(...g.step({left:mirror,right:!mirror,jump:i>=38&&i<54||i>=92&&i<108}));
    }
    assert.deepEqual(events,['jump','land','shard','jump','land','win']);
    assert.ok(g.shard&&g.won);
  }
});

test('An echo replays footfalls and landing, then holds still instead of running in place',()=>{
  const g=create(0),poses=[];
  for(let i=0;i<75;i++){
    g.step({right:true,jump:i>=38&&i<54});
    poses.push({...g.hero});
  }
  assert.ok(poses.some(h=>h.landing>0));
  g.rewind();
  for(const pose of poses){g.step();assert.deepEqual(g.ghosts[0],pose)}
  g.step();
  assert.equal(g.ghosts[0].vx,0);
  assert.equal(g.ghosts[0].landing,0);
});

test('Ferries cannot push the character through a bank or leave it embedded',()=>{
  for(const mirror of [false,true]){
    const g=create(4,mirror);
    for(let i=0;i<139;i++)g.step();
    const ferry=g.level.platforms.find(b=>b.moving);
    assert.ok(ferry);
    let crushed=false;
    for(let i=0;i<24;i++){
      // A falling hero has reached the narrow gap between the boat and shore.
      const right=mirror?480-ferry.x:ferry.x+ferry.w;
      if(right>=348)break;
      Object.assign(g.hero,{x:mirror?126:354,y:241,grounded:false,vx:0,vy:1});
      if(g.step().includes('death')){
        assert.equal(g.hero.x,g.level.spawn.x);
        crushed=true;
        break;
      }
      assert.ok(Math.abs(g.hero.x-(mirror?126:354))<1);
    }
    assert.ok(crushed);
  }
});

// Exercise the real player and broadcast renderers without opening any rooms.
function render(g,audience=false){
  const el={querySelector:q=>['[data-timer]','progress','.sq-status','.sq-track progress'].includes(q)?{}:null,
    querySelectorAll:()=>[],addEventListener(){},removeEventListener(){}};
  const opts={me:'p0',now:()=>g.startAt+100};
  const dispose=audience?api.renderSpectator(el,api.spectatorView(g),opts):api.render(el,api.view(g,'p0'),opts);
  dispose();
  return el.innerHTML;
}
function frames(t){
  globalThis.requestAnimationFrame=()=>1;
  globalThis.cancelAnimationFrame=()=>{};
  t.after(()=>{delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame});
}

test('Train roof displays every attacker, including a nine-zombie wave on one car',t=>{
  frames(t);
  const g=api.start('tren',['p0','p1','p2','p3']);
  for(const horde of [[9,0,0],[0,0,0],[2,6,1]]){
    g.horde=horde;
    for(const audience of [true,false]){
      const html=render(g,audience);
      assert.equal((html.match(/class="sq-undead /g)||[]).length,horde.reduce((a,b)=>a+b,0));
      assert.equal((html.match(/class="sq-spokes"/g)||[]).length,12);
      if(audience)assert.ok(!html.includes('data-sq='));
    }
  }
});
test('Royale collisions retain damage but use only one portrait and a count per shared tile',t=>{
  frames(t);
  const g=api.start('royale',['p0','p1']);
  g.pos={p0:23,p1:25};g.drop=-1;
  for(const q of g.players)assert.ok(api.act(g,q,{round:1,choice:24},g.startAt+1000));
  assert.deepEqual(g.hp,{p0:4,p1:4});
  for(const audience of [false,true]){
    const html=render(g,audience);
    assert.equal((html.match(/sq-coat-/g)||[]).length,1);
    assert.ok(html.includes('×2'));
  }
});
