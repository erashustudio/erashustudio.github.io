// Offline tests. The production games keep all state private to each match.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function game(id,inspect,mode=0,storage={}){
  let definition,seed=1298;
  const math=Object.create(Math);
  math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  const ctx=new Proxy({}, {get:(o,k)=>o[k]??(()=>ctx)});
  const source=readFileSync(new URL('../../arcade/'+id+'.js',import.meta.url),'utf8')
    .replace(/return \{((?:draw,update|update,draw),pointer,key)\}/,'return {$1,inspect:()=>({'+inspect+'})}');
  runInNewContext(source,{
    Math:math,Arcade:{register:g=>{definition=g}},
    document:{createElement:()=>({getContext:()=>ctx})}
  });
  const {w,h}=definition;
  const match=definition.create({ctx,w,h,keys:new Set(),sfx(){},t:tr=>tr,
    load:(k,d)=>storage[k]??d,save:(k,v)=>{storage[k]=v},end(){}
  },mode);
  const tick=n=>{for(let i=0;i<n;i++)match.update(1/120)};
  return {...match,tick,tap:(x,y)=>match.pointer('down',x,y),press:k=>match.key(k,true),ctx}
}

test('Switchmaster separates carriages, flags contact on curves and holds a blocked departure',()=>{
  const g=game('ray','contact,trains,arrivals,clock');
  g.press('Enter');
  g.tick(120);g.press('KeyQ');
  g.inspect().arrivals[0].at=1.05;
  g.tick(180);
  assert.equal(g.inspect().trains.length,1);
  g.press('KeyQ');g.tick(145);
  const {trains,contact}=g.inspect();
  assert.equal(trains.length,2);
  const {p,tail}=trains[0];
  assert.ok(Math.hypot(p.x-tail.x,p.y-tail.y)>27+17);
  assert.equal(contact(...trains),undefined);
  const crossing={p:{x:tail.x,y:tail.y+40,angle:Math.PI/2},tail:{x:tail.x,y:tail.y+94,angle:Math.PI/2}};
  assert.ok(contact(trains[0],crossing));
  g.draw()
});

test('Honey Guard resolves coincident bodies and lets a dash pass through',()=>{
  const g=game('kovan','bee,foes,make,separate');
  g.press('Enter');
  const {bee,foes,make,separate}=g.inspect();
  make(0);make(2);
  for(const o of foes){o.x=bee.x-120;o.y=bee.y}
  const [a,b]=foes;
  separate();
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=a.body+b.body);
  g.press('Space');a.x=bee.x;a.y=bee.y;separate();
  assert.equal(a.x,bee.x);
  bee.dash=0;separate();
  assert.ok(Math.hypot(a.x-bee.x,a.y-bee.y)>=a.body+26);
  g.draw()
});

test('Elder Guild leaves space between opposing cards at the peak of a clash',()=>{
  const g=game('lonca','phase,lunge',2);
  g.press('Digit1');g.press('Space');g.tick(113);
  g.press('Space');g.press('Digit1');g.press('Space');g.tick(190);
  assert.equal(g.inspect().phase,'clash');
  assert.equal(g.inspect().lunge,1);
  const rows=[];
  g.ctx.translate=(x,y)=>{if(x===350&&y>100&&y<420&&Math.abs(y-282)>45)rows.push(y)};
  g.draw();
  assert.equal(rows.length,2);
  assert.ok(rows[1]-rows[0]>196*.94+4)
});

test('Nori Alley only spends tips on visible buy controls and retires the ticket after service',()=>{
  const store={bank:100};
  const g=game('tezgah','cats,made',0,store);
  g.tap(10,486);g.tap(477,486);g.tap(555,530);
  assert.equal(store.bank,100);
  g.tap(560,486);
  assert.equal(store.bank,94);
  g.press('Enter');g.press('Digit1');g.press('Digit2');g.press('KeyQ');
  assert.equal(g.inspect().made,1);
  assert.equal(g.inspect().cats[0].tip,'+2');
  g.draw();g.tick(120);
  assert.ok(!g.inspect().cats[0]?.happy)
});

test('All 30 Prism boards solve at par with bounded colour lanes, hints and undo',()=>{
  const g=game('prizma','boards,select,A,hint,route,flip,showHint,result,phase');
  const {boards,select,flip,showHint}=g.inspect();
  assert.equal(boards.length,30);
  let parallel=false;
  for(let n=0;n<boards.length;n++){
    select(n);
    const {A,route}=g.inspect();
    assert.equal(route.won,false);
    for(const line of route.lines){
      if(line.offset)parallel=true;
      if(A.B.includes(line.q))assert.ok(line.end<=53);
      for(const coord of line.points)assert.ok(Number.isFinite(coord))
    }
    if(A.par>1){flip(0);g.press('KeyZ');assert.equal(g.inspect().route.won,false)}
    for(let i=0;i<A.par;i++){
      showHint();const {hint}=g.inspect();assert.ok(hint>=0);flip(hint)
    }
    assert.equal(g.inspect().phase,'solved');
    assert.equal(g.inspect().result,3);
    g.tick(30);g.draw()
  }
  assert.ok(parallel)
});
