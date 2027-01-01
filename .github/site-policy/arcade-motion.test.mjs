// Run with node --test .github/site-policy/arcade-motion.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

// Capture private coordinates only in the test VM. Production registration,
// simulation, network messages and rendering use their normal entry points.
function game(name,fields,mode=0,net=null){
  const file=new URL('../../arcade/'+name+'.js',import.meta.url);
  const source=readFileSync(file,'utf8').replace(/return \{(?=(?:update,draw|draw,update|key,pointer,draw))/,
    'return {inspect:()=>({'+fields+'}),');
  let entry,seed=6;
  const math=Object.create(Math);
  math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>ctx});
  runInNewContext(source,{
    Arcade:{register:g=>entry=g},Math:math,
    document:{createElement:()=>({getContext:()=>ctx})}
  });
  const keys=new Set();
  const session=entry.create({ctx,w:entry.w,h:entry.h,net,keys,t:v=>v,sfx(){},end(){},save(){},load:(_,v)=>v},mode);
  assert.equal(typeof session.inspect,'function');
  return {...session,keys,step(){session.update(1/120)}};
}

function pairs(objects,check){
  for(let i=0;i<objects.length;i++)for(let j=i+1;j<objects.length;j++)check(objects[i],objects[j]);
}

test('Night Shift keeps rear-end clearance for the player and traffic, even during cooldown',()=>{
  const g=game('asfalt','x,s,traffic',1);
  let progress=0;
  for(let tick=0;tick<2400;tick++){
    if(tick===800)g.keys.add('Space');
    if(tick===1200)g.keys.add('KeyD');
    if(tick===1280)g.keys.clear();
    g.step();
    const {x,s,traffic}=g.inspect();
    assert.ok(s>=progress-1e-6);
    progress=s;
    pairs([{x,z:s},...traffic],(a,b)=>{
      if(Math.abs(a.z-b.z)<4.399)assert.ok(Math.abs(a.x-b.x)>=2.389);
    });
  }
  assert.ok(progress>200);
  g.draw();
});

test('SHU Kart host resolves sustained sideswipes and the guest preserves spacing between snapshots',()=>{
  let host,guest;
  guest=game('kart','x,z,rivals',0,{seat:1,seed:10,send:m=>host.receive(m)});
  host=game('kart','x,z,rivals',0,{seat:0,seed:10,send:m=>guest.receive(m)});
  host.keys.add('KeyD');guest.keys.add('KeyA');
  let contacts=0;
  for(let i=0;i<800;i++){
    host.step();guest.step();
    for(const g of [host,guest]){
      const {x,z,rivals:[r]}=g.inspect();
      if(Math.abs(z-r.z)<2.74){
        if(Math.abs(x-r.x)<2.8)contacts++;
        assert.ok(Math.abs(x-r.x)>=2.66);
      }
    }
  }
  assert.ok(contacts>0);
  host.draw();guest.draw();
});

test('Castle Siege holds formation when riders catch archers on a crowded bridge',()=>{
  const g=game('kale','army');
  const radius=[22,25,33,29];
  for(let i=0;i<3600;i++){
    if(i%160===0)g.key('Digit'+[2,3,1,4][(i/160)%4],true);
    g.step();
    pairs(g.inspect().army,(a,b)=>{
      if(a.l===b.l)assert.ok(Math.abs(a.x-b.x)>=radius[a.k]+radius[b.k]+2.99);
    });
  }
  g.draw();
});

test('Last Platform preserves cat silhouettes and moving island clearance',()=>{
  const g=game('platform','cats,decks');
  for(let i=0;i<1800;i++){
    if(i%70===0){
      g.keys.clear();
      if((i/70)%3===2)g.keys.add('KeyD');
      g.key('KeyW',true);
      if(i%280===0)g.key('Space',true);
    }
    g.step();
    const {cats,decks}=g.inspect();
    pairs(cats.filter(p=>!p.fall),(p,q)=>{
      const dy=Math.abs(p.y-q.y);
      if(dy<53){
        const width=45*Math.sqrt(1-(Math.max(0,dy-26)/27)**2);
        assert.ok(Math.abs(p.x-q.x)>width-.1);
      }
    });
    pairs(decks.filter(d=>d.live),(p,q)=>{
      if(Math.abs(p.y-q.y)<38)assert.ok(Math.abs(p.x-q.x)>=(p.w+q.w)/2);
    });
  }
  g.draw();
});

test('Paw Cup clears trapped balls at heads, feet, the floor and both goalposts',()=>{
  const g=game('kupa','P,B,constrain',1);
  const {P,B,constrain}=g.inspect();
  for(const [l,y,r,h,x,v] of [
    [120,340,700,437,73,297],[250,437,840,340,887,297],
    [400,348,454,437,401,303],[433,437,526,437,478,416]
  ]){
    P[0].x=l;P[0].y=y;P[1].x=r;P[1].y=h;
    Object.assign(B,{x,y:v,vx:-260,vy:540});
    constrain(false);
    assert.equal(B.vx,-260);assert.equal(B.vy,540);
    for(const p of P){
      assert.ok(Math.hypot(B.x-p.x,B.y-p.y+65)>=60.99);
      assert.ok(Math.hypot(B.x-p.x,B.y-p.y+24)>=49.99);
    }
    for(const goal of [72,888])assert.ok(Math.hypot(B.x-goal,B.y-302)>=28.99);
    assert.ok(B.y<=416);
  }
  g.draw();
});

test('Castle Siege guest extrapolation resolves front ranks before both queues',()=>{
  const guest=game('kale','army',0,{seat:1,send(){}});
  const host=game('kale','army',0,{seat:0,send:m=>guest.receive(m)});
  const radius=[22,25,33,29];
  for(let i=0;i<4800;i++){
    if(i%105===0){
      const unit=i/105%4;
      host.key('Digit'+(1+unit),true);
      host.receive({k:'order',unit,l:0,n:i+1});
    }
    host.step();guest.step();
    pairs(guest.inspect().army,(a,b)=>{
      if(a.l===b.l)assert.ok(Math.abs(a.x-b.x)>=radius[a.k]+radius[b.k]+2.99);
    });
  }
  assert.ok(guest.inspect().army.length>=2);
  guest.draw();
});
