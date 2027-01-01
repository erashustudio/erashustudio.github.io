// Simulate the actual controllers and inspect private state only in this test VM.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function match(id,inspect,options={},mode=0){
  const ctx=new Proxy({},{get:(obj,key)=>obj[key]??(()=>ctx)});
  let game;
  const src=readFileSync(new URL('../../arcade/'+id+'.js',import.meta.url),'utf8')
    .replace(/return \{(?=update,draw|draw,update|update\(dt\))/g,'return {read:()=>({'+inspect+'}),');
  runInNewContext(src,{Math,document:{createElement:()=>({getContext:()=>ctx})},Arcade:{register(g){game=g}}});
  const g=game.create({ctx,w:game.w,h:game.h,keys:new Set(),t:s=>s,sfx(){},
    load:(key,d)=>d,save(){},end(){},...options},mode);
  return Object.assign(g,{step(n){for(let i=0;i<n;i++)g.update(1/120)}})
}

test('Night Watch takes either pad, walks around consoles and finishes with a separate companion',()=>{
  for(const side of ['a','b']){
    let result;
    const g=match('gece','actors,shadow,relays,dist,safe',{end:r=>result=r});
    const {relays,actors,dist,shadow,safe}=g.read();
    for(const relay of relays){
      const {x,y}=relay[side];
      g.pointer('down',x,y,1);
      for(let i=0;i<1800&&!relay.on;i++){
        if(dist(actors[0],shadow)<80)g.key('Space',true);
        g.step(1);
        assert.ok(dist(...actors)>=39);
        assert.ok(actors.every(p=>safe(p.x,p.y)));
      }
      assert.ok(relay.on);
    }
    assert.ok(result.won);
  }
});

test('Last Bastion clears both crossing roads without merged units or a blocked convoy',()=>{
  const g=match('hisar','begin,towers,mobs,turn,radius,distance,finalWave(){wave=6;life=100}');
  for(const map of [1,3]){
    g.read().begin(map);
    const {towers,finalWave,radius,distance}=g.read();
    // Let the full wave, including its ogre, travel to the gate unopposed.
    finalWave();towers[0].level=1;g.key('Space',true);towers[0].level=0;
    for(let i=0;i<3200&&g.read().turn==='battle';i++){
      g.step(5);
      const {mobs}=g.read();
      for(let x=0;x<mobs.length;x++)for(let y=x+1;y<mobs.length;y++){
        const p=mobs[x],q=mobs[y];
        assert.ok(distance(p,q)>=radius(p.type)+radius(q.type));
      }
    }
    assert.equal(g.read().turn,'finish');
  }
});

test('Deep Echo has a hull-wide route to every crystal and air tank in all six dives',()=>{
  const g=match('resif','sub,rocks,targets,tanks,enemies,dive,hull,W,H,dist',{load:(k,d)=>k==='stars'?Array(6).fill(3):d});
  for(let i=0;i<6;i++){
    g.read().dive(i);
    const {sub,rocks,targets,tanks,enemies,hull,W,H,dist}=g.read();
    const obstacles=[...rocks,...enemies.filter(e=>e.kind>=2)];
    const queue=[sub],seen=new Set();
    for(const p of queue)for(const [dx,dy] of [[10,0],[-10,0],[0,10],[0,-10]]){
      const q={x:p.x+dx,y:p.y+dy},key=q.x+W*q.y;
      if(q.x<65||q.x>W-65||q.y<111||q.y>H-88||seen.has(key))continue;
      seen.add(key);
      if(obstacles.every(b=>dist(q,b)>=b.r+hull+4))queue.push(q);
    }
    for(const b of [...targets,...tanks])assert.ok(queue.some(q=>dist(q,b)<50));
    g.step(500);
    for(const e of [sub,...enemies])assert.ok(rocks.every(b=>dist(e,b)>=b.r+e.r));
  }
});

test('Windbow tests the visible rock contour between frames and stops on its edge',()=>{
  const g=match('okcu','stones,intersect,launch,fighters');
  const {stones:[rock],intersect,launch,fighters}=g.read();
  const arrow=launch(fighters[0],0,790);
  assert.equal(arrow.x,fighters[0].x+45);
  Object.assign(arrow,{px:rock.x-30,py:rock.y+40,x:rock.x+rock.w+30,y:rock.y+40});
  assert.equal(intersect(arrow),rock);
  assert.equal(arrow.x,rock.x-2);
  Object.assign(arrow,{px:rock.x-4,py:rock.y,x:rock.x+1,y:rock.y});
  assert.equal(intersect(arrow),null);
});

test('Hidden Saboteur clears keyboard focus when the captain changes actions',()=>{
  const sent=[];
  const g=match('sabotaj','focus,squad',{net:{seat:0,send:m=>sent.push(m)}});
  g.receive({turn:0,captain:0,stage:'pick',history:[],team:[],checked:Array(4).fill(false),signals:Array(4).fill(null)});
  const press=(k)=>{g.step(40);g.draw();g.key(k,true)};
  press('Space');press('ArrowRight');press('Space');
  for(let i=0;i<4;i++)press('ArrowRight');
  assert.equal(g.read().focus,5);
  g.pointer('down',120,820);g.draw();
  assert.equal(g.read().focus,0);
  assert.equal(sent.length,0);
});
