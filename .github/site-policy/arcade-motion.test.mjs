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

test('SHU Kart keeps the camera level and both verges clear around each full circuit',()=>{
  for(const mode of [0,1]){
    const g=game('kart','roadView,track,len,a',mode);
    const {roadView,track,len,a}=g.inspect();
    for(const reduced of [false,true]){
      a.reducedMotion=reduced;
      const height=roadView(0,0).project(0)[1];
      let visible=0;
      for(let z=0;z<len;z++){
        const view=roadView(z,0);
        assert.equal(view.project(z)[1],height);
        assert.ok(Math.abs(view.offset)<=(reduced?0:15));
        // A turbo frame at 60 Hz must not whip the distant road sideways.
        const step=46/60,next=roadView(z+step,0);
        for(const d of [15,40,70,120,160]){
          assert.ok(Math.abs(next.project(z+step+d)[0]-view.project(z+d)[0])<(reduced?1.6:2.5));
        }
        for(const x of [-6.2,0,6.2]){
          const {rows,trees}=track(z,roadView(z,x).project);
          for(let i=1;i<rows.length;i++){
            assert.ok(rows[i].y<rows[i-1].y&&rows[i].f<rows[i-1].f);
          }
          for(const {s,k,u,v,f,alpha} of trees){
            if(alpha>.9)visible++;
            assert.ok(Math.abs(s-Math.round(s/len)*len)>=14,'gantry clearance');
            for(const row of rows){
              if(row.y>v+(mode?0:.18*f))continue;
              const radius=mode ? .21 : row.y<=v ? 2.2 : 1.4;
              assert.ok(k*(u-row.x)-8*row.f-radius*f>1.9,'tree or lamp crosses curb');
            }
          }
        }
      }
      assert.ok(visible>len*2,'keep roadside scenery visible');
    }
  }
});

test('SHU Kart guest camera keeps moving forward when racing snapshots are uneven',()=>{
  let frame=0;
  const queue=[];
  const guest=game('kart','z,cameraX',0,{seat:1,seed:1,send(){}});
  const host=game('kart','z',0,{seat:0,seed:1,send:packet=>{
    queue.push({due:frame+(packet.s%2?18:7),packet});
  }});
  let previous=guest.inspect();
  for(;frame<2200;frame++){
    host.step();
    while(queue.length&&queue[0].due<=frame)guest.receive(queue.shift().packet);
    guest.step();
    const current=guest.inspect();
    assert.ok(current.z>=previous.z&&current.z-previous.z<=56/120+1e-6);
    assert.ok(Math.abs(current.cameraX-previous.cameraX)<=11/120+1e-6);
    previous=current;
  }
  assert.ok(previous.z>200);
});
