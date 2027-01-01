(()=>{
'use strict';
Arcade.register({
 id:'gece',w:960,h:600,title:['Gece Vardiyası','Night Watch'],genre:['Gerilim · İş birliği','Suspense · Co-op'],duo:true,accent:'#70f5e4',
 pitch:['Yeraltı tesisinde elektrik kesildi. Üç röleyi birlikte onarın ve karanlığın içinden sağ çıkın.','The underground station has gone dark. Restart three relays together and get out alive.'],
 modes:[['Tek kişi · Robot eşlikçi','Solo · Robot companion'],['İki kişi · Aynı ekran','Duo · Same screen']],
 onlineHelp:[
 ['Üzerinde SEN yazan görevli sensin. W A S D veya yön tuşlarıyla yürü. Telefonda soldaki kolu sürükle veya haritaya dokun.','The suit marked YOU is yours. Use W A S D, arrows, the left stick or tap a destination on the floor.'],
 ['Biriniz 01’in bir halkasında, diğeriniz karşı halkasında bekleyin. Üç röleyi istediğiniz sırayla açın.','Stand on opposite pads of the same relay until it powers up. Repair all three in any order.'],
 ['Gölgeyi ışıkla uzaklaştır. Boşluk, Enter veya sağdaki ışık düğmesini kullan. Yeşil piller iki feneri de doldurur.','Drive the shadow back with Space, Enter or the right flash button. Green batteries recharge both lights.'],
 ['Dört canınız ortak. Son röleden sonra sağ üstteki çıkışın iki halkasında buluşun.','You share four lives. Meet on the two exit pads in the top right when power returns.']
 ],
 help:[
 ['Mavi görevliyi W A S D ile yönet. İkinci oyuncu yön tuşlarını kullanır. Telefonda alttaki kolları sürükleyin.','Move blue with W A S D and orange with the arrow keys. On mobile drag the sticks below.'],
 ['Aynı rölenin iki yuvarlak plakasına ayrı ayrı basıp halkalar dolana kadar bekleyin. Tek kişilik oyunda robot diğer plakaya gelir.','Stand on the two pads of one relay until its rings fill. In solo, the robot takes the other pad.'],
 ['Gölgeyi boşluk veya Enter ile uzaklaştırın. Telefonda ışık düğmesini kullanın. Yeşil piller iki feneri de anında doldurur.','Flash the shadow with Space or Enter when it gets close. Tap the flash button on mobile. Green batteries recharge both lights.'],
 ['Üç röleden sonra sağ üstteki yeşil çıkışta buluşun. Dört ortak canınız var.','Once power returns, meet at the green exit in the top right. You share four lives.']
 ],
 cover(ctx,en){
  this.create({ctx,t:(tr,english)=>en?english:tr,keys:new Set(),sfx(){}},1).poster();
 },
 create(a,mode){
 const {ctx:c,t,keys,net}=a,dual=mode===1||!!net,localDuo=dual&&!net,seat=net?.seat||0,guest=seat===1;
 const PI=Math.PI,TAU=PI*2,{sin,cos,abs,min,max,hypot,floor}=Math;
 const cyan='#56edfc',amber='#ffba52',red='#ff546f',mint='#6fffbc',white='#f0fcff';
 const W=18,H=9,U=48,L=48,T=58;
 const grid=[
 '..................',
 '......#...........',
 '...##.#..####.....',
 '......#.......##..',
 '..##..........#...',
 '.....##..#........',
 '...#.....#..##....',
 '.....##..#........',
 '..................'];
 const x0=i=>L+(i%W+.5)*U,y0=i=>T+(floor(i/W)+.5)*U;
 const clamp=(x,l,h)=>max(l,min(h,x));
 const consoles=[20,128,142,34];
 const wall=(x,y)=>x<0||x>=W||y<0||y>=H||grid[y][x]==='#'||consoles.includes(y*W+x);
 const blocked=(x,y)=>wall(floor((x-L)/U),floor((y-T)/U));
 const cell=p=>floor((p.x-L)/U)+W*floor((p.y-T)/U);
 const point=i=>({x:x0(i),y:y0(i)});
 const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
 function randgen(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 const random=randgen(578934);
 function box(g,x,y,w,h,color,r=0,line='',lw=1){
  g.fillStyle=color;
  if(!r&&!line){g.fillRect(x,y,w,h);return}
  g.beginPath();g.roundRect(x,y,w,h,r);g.fill();if(line){g.strokeStyle=line;g.lineWidth=lw;g.stroke()}
 }
 function disk(g,x,y,r,col,sy=1){
  g.beginPath();g.ellipse(x,y,r,r*sy,0,0,TAU);g.fillStyle=col;g.fill()
 }
 function arc(x,y,r,k,col,w=2){
  if(k<=0)return;
  c.beginPath();c.arc(x,y,r,-PI/2,TAU*min(1,k)-PI/2);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 function line(g,x,y,u,v,col,w=1){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=col;g.lineWidth=w;g.stroke()
 }
 function glow(g,x,y,r,color,opacity=1){
  g.save();g.globalAlpha*=opacity;
  const m=g.createRadialGradient(x,y,0,x,y,r);m.addColorStop(0,color);m.addColorStop(1,color+'00');
  g.fillStyle=m;g.fillRect(x-r,y-r,2*r,2*r);g.restore()
 }
 function text(s,x,y,h,color=white,align='center',w=920,g=c){
  g.fillStyle=color;g.font='800 '+h+'px Inter, sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillText(s,x,y,w)
 }
 function gradient(g,y,n,...colors){
  const b=g.createLinearGradient(0,y,0,y+n);
  colors.forEach((q,i)=>b.addColorStop(i/(colors.length-1),q));return b
 }
 function layer(){let el=document.createElement('canvas');el.width=960;el.height=600;return el.getContext('2d')}
 const bg=layer(),mask=layer();
 const relays=consoles.map((b,i)=>({a:point(b-1),b:point(b+1),id:i,x:x0(b),y:y0(b),charge:0,on:false}));
 const actors=[0,1].map(i=>({...point(79+3*i),angle:i?0:PI,move:0,step:0,i,col:i?amber:cyan,flash:0,cool:0,stick:{dx:0,dy:0},path:null}));
 const shadow={...point(4),angle:0,stun:0,anger:0,plan:0,trail:[]};
 const batteries=[55,80,105].map(point);
 let taken=0;
 const mark=[],grips=new Map();
 let time=0,clock=0,lit=0,hp=4,immune=0,shake=0,active=false,ended=false,notice='',noticeTime=0,care=0;
 const status=(s,n=2.2)=>{notice=s;noticeTime=n};
 const usable=q=>!q.on&&(q.id<3||lit===3);
 const on=(p,d)=>dist(p,d)<=21;
 const near=(q,p)=>min(dist(q.a,p),dist(q.b,p));
 function makeMap(g){
  box(g,0,0,960,600,'#050d19');
  box(g,27,49,906,459,'#132a37',11,'#405562',2);
  box(g,42,53,876,445,'#0c151d',8);
  for(let i=0;i<W*H;i++){
   let x=x0(i)-24,y=y0(i)-24;
   box(g,x+1,y+1,47,47,['#3d525e','#334c59','#314958','#415665'][floor(random()*4)],2);
   box(g,x+3,y+1,42,1,'#758d983f');
   for(let n=0;n<6;n++){
    const u=x+random()*38,v=y+random()*41;
    line(g,u,v,u+random()*8,v-3,'#afbac719',.9)
   }
   for(let dx of [5,43])for(let dy of [5,43])disk(g,x+dx,y+dy,1.15,'#0d151d8c');
   if([7,25,43,61,97,115,133,151].includes(i)){
    box(g,x+4,y,40,48,'#223441');
    for(let j=1;j<12;j++)box(g,x+6,y+j*4,36,2,'#0d1921')
   }
  }
  for(let j of [1,6,16,17,35,52,60,109,121,130,154]){
   let x=x0(j),y=y0(j);
   for(let n=0;n<16;n++)disk(g,x+random()*44-22,y+random()*29-14,3+random()*11,'#07142235',.53)
  }
  for(let q of relays){
   const {x,y,id}=q;
   box(g,x-77,y-28,154,56,'#16222b95',8,'#9eaf9670',1.5);
   for(let d of [-1,1])for(let n=-4;n<=4;n++){
    const X=x+n*16,Y=y+d*30;
    line(g,X-3,Y-2,X+3,Y+2,'#b5a86b',4)
   }
   for(let j of [-1,1])line(g,x-40,y+j*3,x+40,y+j*3,'#09131f',3);
   text(id===3?'04':'0'+(id+1),x,y+9,72,'#9ebfe919','center',95,g)
  }
  for(let i=0;i<W*H;i++)if(grid[floor(i/W)][i%W]==='#'){
   let x=x0(i)-24,y=y0(i)-24;
   box(g,x-2,y+4,52,52,'#01060e73',5);
   box(g,x+2,y+1,49,48,'#06101c',4);
   box(g,x,y-5,48,53,gradient(g,y,52,'#b4bcc0','#495763','#101e2c'),3,'#0b1621',2);
   box(g,x+2,y-3,44,41,gradient(g,y,40,'#415367','#303c4a'),3,'#93a2a9');
   if(i%3===0){
    for(let j=0;j<6;j++){box(g,x+7,y+4+j*5,34,4,'#0f1a25',2);box(g,x+7,y+7+j*5,34,1,'#687886')}
   }else{
    line(g,x+7,y+3,x+40,y+32,'#152632',6);line(g,x+40,y+3,x+7,y+32,'#1c2f3b',6);
    line(g,x+7,y+2,x+40,y+31,'#627280',1.4);
    box(g,x+17,y+10,14,15,'#253948',2,'#88919b');disk(g,x+24,y+17,3,'#ffb359')
   }
   for(let j=0;j<4;j++)line(g,x+8+j*10,y+42,x+4+j*10,y+46,'#ffa644',3)
  }
  for(let x of [18,35,926,942]){
   let pipe=g.createLinearGradient(x,0,x+10,0);
   ['#0f2731','#607988','#314353','#102535'].forEach((q,i)=>pipe.addColorStop(i/3,q));
   box(g,x,48,10,458,pipe,4);
   for(let j=0;j<6;j++)box(g,x-2,77+j*74,14,9,'#30495d',2,'#101922')
  }
  for(let y of [60,486])for(let j=0;j<9;j++){
   const x=58+96*j;line(g,x,y,x+76,y,'#1f3342',4);
   line(g,x+25,y,x+55,y,'#87e9fb',3);glow(g,x+40,y,45,'#35bdff',.37)
  }
  for(let i=0;i<3800;i++)box(g,random()*960,58+random()*432,random()*3,1,random()>.6?'#dae4e917':'#10292c34');
  for(let p of [[341,204],[728,347],[283,348]]){
   for(let n=0;n<3;n++){g.beginPath();g.moveTo(p[0]-45,p[1]);g.bezierCurveTo(p[0]-40,p[1]-66+n*6,p[0]+11,p[1]-34+n*5,p[0]+58,p[1]-5);g.strokeStyle=n===0?'#7a302e':'#14202a';g.lineWidth=3;g.stroke()}
  }
 }
 makeMap(bg);
 // Four-connected distance field. Walking a waypoint uses the cell centre
 // before taking a corner, so a companion can always follow a human route.
 const neighbours=Array.from({length:W*H},(_,i)=>[i-1,i+1,i-W,i+W].filter(n=>
  n>=0&&n<W*H&&abs(i%W-n%W)<=1&&!wall(n%W,floor(n/W))));
 function distances(idx,avoid){
  const field=new Int16Array(W*H).fill(-1),q=[idx];field[idx]=0;
  for(const i of q)for(const n of neighbours[i]){
   if(n===avoid||field[n]>=0)continue;
   field[n]=field[i]+1;q.push(n)
  }
  return field
 }
 const reachable=Array.from({length:W*H},(_,idx)=>distances(idx));
 function safe(x,y,r=20){
  return !blocked(x-r,y-r)&&!blocked(x+r,y-r)&&!blocked(x-r,y+r)&&!blocked(x+r,y+r)
 }
 function step(p,dx,dy,sp,dt){
  const n=hypot(dx,dy);p.move=0;p.pushing=false;
  if(n<.06)return;
  p.angle=Math.atan2(dy,dx);
  const gain=sp*dt/max(1,n),startX=p.x,startY=p.y;
  const other=p===shadow?null:actors[1-p.i];
  function free(x,y){
   if(!safe(x,y))return false;
   if(!other||hypot(x-other.x,y-other.y)>=39)return true;
   p.pushing=true;return false
  }
  const x=p.x+dx*gain,y=p.y+dy*gain;
  if(free(x,p.y))p.x=x;if(free(p.x,y))p.y=y;
  const travel=hypot(p.x-startX,p.y-startY);
  if(travel>.001){p.move=1;p.step=(p.step||0)+travel*.098}
 }
 function seek(p,target,sp,dt,stop=1.5){
  const k=cell(p),z=cell(target);
  p.pushing=false;
  if(dist(p,target)<stop){p.move=0;return true}
  let goal=target;
  if(k!==z){
   let field=reachable[z];
   // Route the companion around a player who is holding a pressure pad.
   if(!dual&&p!==shadow&&target!==actors[0]){
    const avoid=cell(actors[1-p.i]);
    if(p.route?.z!==z||p.route.avoid!==avoid)p.route={z,avoid,field:distances(z,avoid)};
    if(p.route.field[k]>=0)field=p.route.field
   }
   let best=k;
   for(const n of neighbours[k])if(field[n]>=0&&field[n]<field[best])best=n;
   goal=point(best);
   if(best!==k&&((abs(k-best)===1&&abs(p.y-y0(k))>3)||(abs(k-best)===W&&abs(p.x-x0(k))>3)))goal=point(k)
  }
  const len=dist(p,goal);
  step(p,goal.x-p.x,goal.y-p.y,min(sp,max(1,len)/dt),dt);
  return false
 }
 function pulse(p){
  if(ended||p.cool>0)return;
  p.flash=.52;p.cool=5.2;active=true;
  a.sfx('swish',.8);
  if(dist(p,shadow)<162){
   shadow.stun=3.25;shadow.anger=0;
   shadow.path=[0,W-1,W*H-1,W*(H-1)].map(point).sort((u,v)=>dist(v,p)-dist(u,p))[0];
   a.sfx('bell',.68);status(t('Gölge uzaklaşıyor','Shadow repelled'),1.2)
  }
 }
 function light(p){
  if(guest){if(!p.cool)pendingFlash=1}
  else pulse(p)
 }
 function key(code,down){
  if(!down)return;
  if(code==='Space')light(actors[seat]);
  if(code==='Enter')light(actors[localDuo?1:seat])
 }
 function pointer(type,x,y,id){
  if(type==='down'){
   if(y<495){
    const consoleId=consoles.indexOf(cell({x,y}));
    if(!localDuo&&(!blocked(x,y)||consoleId!==-1&&x>=L&&x<L+W*U)){
     const relay=relays[consoleId];
     const k=relay?cell(x<=relay.x?relay.a:relay.b):cell({x,y});
     actors[seat].path=point(k);active=true;
     if(guest)pendingPath=k
    }
    return
   }
   const i=localDuo&&x>480?1:seat,p=actors[i],cx=localDuo&&i?868:92;
   if(hypot(x-(localDuo?(i?733:227):850),y-549)<58){light(p);return}
   if(abs(x-cx)>90)return;
   for(const [k,v] of grips)if(v.i===i)grips.delete(k);
   grips.set(id,{i,cx});active=true
  }
  const grip=grips.get(id);if(!grip)return;
  const p=actors[grip.i],s=p.stick;
  if(type==='up'||type==='cancel'){s.dx=s.dy=0;grips.delete(id);return}
  const d=x-grip.cx,f=y-549,k=hypot(d,f);
  s.dx=k<6?0:d/max(32,k);s.dy=k<6?0:f/max(32,k)
 }
 function direction(p){
  if(net&&!guest&&p.i===1)return time<remoteUntil?remote:[0,0];
  const i=localDuo?p.i:0,s=p.stick;
  const has=(v,w)=>keys.has(v)||(!localDuo&&keys.has(w));
  const dx=Number(has(i?'ArrowRight':'KeyD','ArrowRight'))-Number(has(i?'ArrowLeft':'KeyA','ArrowLeft'))+s.dx;
  const dy=Number(has(i?'ArrowDown':'KeyS','ArrowDown'))-Number(has(i?'ArrowUp':'KeyW','ArrowUp'))+s.dy;
  return [clamp(dx,-1,1),clamp(dy,-1,1)]
 }
 function move(p,dt){
  const [dx,dy]=direction(p);
  if(dx||dy){active=true;p.path=null}
  if(p.path){if(seek(p,p.path,143,dt))p.path=null}
  else step(p,dx,dy,143,dt)
 }
 function buddy(p,dt){
  const first=actors[0];
  let aim=first;
  for(let r of relays)if(usable(r)&&near(r,first)<22){
   aim=dist(first,r.a)<dist(first,r.b)?r.b:r.a;
   break
  }
  // If the player doubles back in a passage the robot yields to a side
  // cell first, then resumes following or takes the opposite relay pad.
  if(first.pushing&&!p.yieldTo){
   const k=cell(p),heading=first.angle;
   let best=-Infinity;
   for(const n of neighbours[k]){
    const q=point(n),d=dist(first,q);if(d<41)continue;
    const across=abs((q.x-p.x)*sin(heading)-(q.y-p.y)*cos(heading));
    const score=d+across*1.8;
    if(score>best){best=score;p.yieldTo=q}
   }
  }
  if(p.yieldTo){
   if(safe(p.yieldTo.x,p.y,20)&&safe(p.x,p.yieldTo.y,20)){
    step(p,p.yieldTo.x-p.x,p.yieldTo.y-p.y,181,dt);
    if(dist(p.yieldTo,p)<2||!p.move)p.yieldTo=null
   }else if(seek(p,p.yieldTo,181,dt,2)||dist(first,p)>83||!p.move)p.yieldTo=null
  }else seek(p,aim,167,dt,aim===first?(first.path?78:43):3);
  if(dist(p,shadow)<68&&shadow.stun<=0&&care<=0){pulse(p);care=8}
 }
 function simulate(dt){
  move(actors[0],dt);if(dual)move(actors[1],dt);
  if(!active)return;
  clock+=dt;immune-=dt;care-=dt;
  if(!dual)buddy(actors[1],dt);
  for(let j=0;j<batteries.length;j++)if(!(taken>>j&1)&&actors.some(p=>dist(p,batteries[j])<20)){
   taken|=1<<j;for(const p of actors)p.cool=0;
   pickup(j)
  }
  for(const q of relays){
   if(!usable(q))continue;
   const [b,o]=actors;
   const both=(on(b,q.a)&&on(o,q.b))||(on(b,q.b)&&on(o,q.a));
   q.charge=clamp(q.charge+dt*(both?.91:-1.1),0,1);
   if(q.charge<1)continue;
   q.on=true;
   if(q.id===3){
    finish(true);return
   }
   lit++;repaired(q)
  }
  const m=shadow;
  m.stun-=dt;
  if(clock<3.5)return;
  if(m.stun>0)seek(m,m.path,92,dt);
  else{
   const target=actors.reduce((u,v)=>dist(u,m)<dist(v,m)?u:v);
   const d=dist(target,m);m.anger=clamp(m.anger+dt*(d<135?1.3:-1.4),0,1);
   seek(m,target,54+9*lit+12*m.anger,dt);
   if(dist(target,m)<37&&immune<=0){
    hp--;immune=2.2;hit();
    m.stun=2;m.path=[0,W-1,W*H-1,W*(H-1)].map(point).sort((u,v)=>dist(v,m)-dist(u,m))[0];
    if(!hp){
     finish(false)
    }
   }
  }
 }
 function burst(q,n,color){
  for(let j=0;j<n;j++){
   const d=random()*TAU,v=30+120*random();
   mark.push({x:q.x,y:q.y,vx:cos(d)*v,vy:sin(d)*v,l:.5+random()*.45,color})
  }
 }
 function pickup(j){
  burst(batteries[j],22,mint);a.sfx('coin',.9);
  status(t('Fenerler doldu  ·  +150','Lights charged  ·  +150'),1.5)
 }
 function hit(){
  shake=a.reducedMotion?0:.27;a.sfx('hit',.64);
  status(t('Işık kullan!','Use your flash!'),1.65)
 }
 function repaired(q){
  a.sfx('score',1+lit*.11);
  status(lit===3?t('Kapı açıldı! Sağ üste koşun.','Door open! Run to the top right.'):t('Röle devrede','Relay online')+'   '+lit+' / 3',1.75);
  burst(q,42,'#fff3bb')
 }
 function finish(won){
  if(ended)return;
  ended=true;
  if(net&&!guest)publish(true);
  const elapsed=Math.round(clock*1000)/1000;
  const bonus=batteries.filter((_,i)=>taken>>i&1).length*150;
  a.end({won,title:won?t('Gün doğdu','Daybreak'):t('Sinyal kesildi','Signal lost'),
   text:won?t('İkiniz de kurtuldunuz!','Both of you made it!')+'   ·   '+Math.ceil(elapsed)+' s   ·   '+hp+'/4':
   lit+'/3 '+t('röle çevrimiçi. Gölge yaklaşınca ışık patlatın.','relays online. Flash the shadow before it reaches you.'),
   score:bonus+(won?max(100,3000+hp*300-floor(elapsed)*12):lit*600)})
 }
 // Only the host runs collisions, AI, health, timers and scoring. A guest can
 // request movement or a flash. Disconnected input expires within 650 ms.
 let seq=0,seen=0,lastSend=-10,remote=[0,0],remoteUntil=0,lastDir=[0,0],
  pendingFlash=0,pendingPath=-1,goalSeq=0,frame=null,smooth=0;
 const integer=(n,m)=>Number.isSafeInteger(n)&&n>=0&&n<=m;
 const xy=p=>[Math.round(p.x*8),Math.round(p.y*8)];
 const millis=v=>Math.round(max(0,v)*1000);
 const vec=(p,n)=>Array.isArray(p)&&p.length===n&&p.every(Number.isSafeInteger);
 const legal=p=>p[0]>=8*L&&p[0]<8*(L+W*U)&&p[1]>=8*T&&p[1]<8*(T+H*U)&&!blocked(p[0]/8,p[1]/8);
 const validPath=z=>z===-1||(integer(z,W*H-1)&&!wall(z%W,floor(z/W)));
 function publish(final=false){
  lastSend=time;
  net.send({k:'watch',s:net.seed,n:++seq,ack:seen,final,
   clock:millis(clock),hp,immune:millis(immune),taken,
   relays:relays.map(q=>q.on?1000:min(999,floor(q.charge*1000))),
   guards:actors.map(p=>[...xy(p),Math.round(p.angle*100),+!!p.move,millis(p.flash),millis(p.cool),p.path?cell(p.path):-1]),
   shade:[...xy(shadow),millis(shadow.stun)]})
 }
 function sendInput(force=false){
  const [x,y]=direction(actors[1]).map(v=>Math.round(v*32));
  const age=time-lastSend;
  if(x||y)pendingPath=-1;
  if(!force&&(age<.082||(!pendingFlash&&pendingPath<0&&x===lastDir[0]&&y===lastDir[1]&&(!(x||y)||age<.25))))return;
  lastDir=[x,y];lastSend=time;
  const n=++seq;
  if(pendingPath>=0||x||y)goalSeq=n;
  net.send({k:'watch-input',s:net.seed,n,x,y,flash:pendingFlash,goal:pendingPath});
  pendingFlash=0;pendingPath=-1
 }
 function receive(d){
  if(!net||ended||!d||d.s!==net.seed||!integer(d.n,10000000)||d.n<=seen)return;
  if(!guest){
   if(d.k!=='watch-input'||!Number.isInteger(d.x)||abs(d.x)>32||!Number.isInteger(d.y)||abs(d.y)>32||
    !integer(d.flash,1)||!validPath(d.goal))return;
   seen=d.n;
   remote=[d.x/32,d.y/32];remoteUntil=time+.65;
   if(d.goal>=0){actors[1].path=point(d.goal);active=true}
   if(d.flash)pulse(actors[1]);
   return
  }
  if(d.k!=='watch'||typeof d.final!=='boolean'||!integer(d.clock,3600000)||!integer(d.hp,4)||
   !integer(d.ack,10000000)||!integer(d.immune,2200)||!integer(d.taken,7)||!vec(d.relays,4)||
   d.relays.some(v=>!integer(v,1000))||!Array.isArray(d.guards)||d.guards.length!==2||
   !d.guards.every(v=>vec(v,7)&&legal(v)&&abs(v[2])<=315&&integer(v[3],1)&&integer(v[4],520)&&integer(v[5],5200)&&validPath(v[6]))||
   !vec(d.shade,3)||!legal(d.shade)||!integer(d.shade[2],3250))return;
  const count=d.relays.slice(0,3).filter(v=>v===1000).length;
  if((d.relays[3]&&count!==3)||d.final!==(d.hp===0||d.relays[3]===1000))return;
  seen=d.n;
  const snap=!frame||d.final;
  active=d.clock>0;clock=d.clock/1000;immune=d.immune/1000;
  if(d.hp<hp)hit();
  hp=d.hp;lit=count;
  for(let j=0;j<3;j++)if((d.taken>>j&1)&&!(taken>>j&1))pickup(j);
  taken=d.taken;
  for(let i=0;i<4;i++){
   const r=relays[i],done=d.relays[i]===1000;
   if(done&&!r.on&&i!==3)repaired(r);
   r.on=done;r.charge=d.relays[i]/1000
  }
  for(const p of actors){
   const v=d.guards[p.i];
   p.angle=v[2]/100;p.move=v[3];
   if(v[4]/1000>p.flash+.14)a.sfx('swish',.8);
   p.flash=v[4]/1000;p.cool=v[5]/1000;
   if(!p.i||(d.ack>=goalSeq&&pendingPath<0))p.path=v[6]<0?null:point(v[6])
  }
  if(d.shade[2]>2750&&shadow.stun<=0)a.sfx('bell',.68);
  shadow.stun=d.shade[2]/1000;
  frame=d;smooth=snap?0:.104;
  if(snap)present(0);
  if(d.final)finish(d.hp>0)
 }
 function present(dt){
  if(!frame)return;
  const blend=smooth>0?min(dt/smooth,1):1;
  const approach=(p,v)=>{
   const x=v[0]/8,y=v[1]/8,u=p.x+(x-p.x)*blend,w=p.y+(y-p.y)*blend;
   // Interpolation between packets may otherwise cut through an inside corner.
   if(safe(u,w,19.9)){p.x=u;p.y=w}else{p.x=x;p.y=y}
  };
  for(const p of actors){
   approach(p,frame.guards[p.i]);
   if(p.move)p.step+=dt*14
  }
  if(dist(...actors)<38.75)for(const p of actors){
   const v=frame.guards[p.i];p.x=v[0]/8;p.y=v[1]/8
  }
  approach(shadow,frame.shade);smooth=max(0,smooth-dt)
 }
 function resumeNet(){
  if(!net||ended)return;
  grips.clear();for(const p of actors)p.stick={dx:0,dy:0};
  remoteUntil=0;remote=[0,0];pendingFlash=0;pendingPath=-1;goalSeq=0;
  if(guest){frame=null;sendInput(true)}
  else publish()
 }
 function update(dt){
  if(ended)return;
  time+=dt;
  shake=max(0,shake-dt);noticeTime-=dt;
  for(const p of actors){p.cool=max(0,p.cool-dt);p.flash=max(0,p.flash-dt)}
  if(guest){
   sendInput();present(dt);
   immune-=dt;shadow.stun-=dt
  }else{
   simulate(dt);
   if(net&&!ended&&time-lastSend>=(active?.11:1.9))publish()
  }
  for(const p of actors){
   const facing=p.facing??p.angle,delta=p.angle-facing;
   p.facing=a.reducedMotion?p.angle:facing+Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*23));
   p.stride=a.reducedMotion?0:(p.stride||0)+(p.move-(p.stride||0))*(1-Math.exp(-dt*24))
  }
  for(let i=mark.length-1;i>=0;i--){
   const b=mark[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=130*dt;b.l-=dt;
   if(b.l<=0)mark.splice(i,1)
  }
  const m=shadow;m.plan-=dt;
  if(m.plan<=0){m.trail.unshift({x:m.x,y:m.y});m.trail.length=min(m.trail.length,13);m.plan=.03}
 }
 function station(q){
  const {x,y,id}=q,exit=id===3,available=usable(q),color=q.on?mint:available?(exit?mint:'#ffe38a'):'#667c8a';
  const aa=actors.some(p=>on(p,q.a)),bb=actors.some(p=>on(p,q.b));
  if(q.on||available){
   glow(c,x,y,108,color,q.on?.22:.12+.05*sin(time*3));
   line(c,q.a.x,y,q.b.x,y,color,2);
   if(!a.reducedMotion&&(q.charge||q.on))for(let d of [-1,1]){
    const px=x+d*(20+(time*42)%15);
    disk(c,px,y,2.4,white);glow(c,px,y,10,color,.72)
   }
  }
  for(let v of [q.a,q.b]){
   const standing=q.on||available&&(v===q.a?aa:bb);
   const hue=standing?mint:color;
   if(standing)glow(c,v.x,v.y,43,mint,.6);
   disk(c,v.x,v.y,21,'#081320');disk(c,v.x,v.y,17,hue+'25');
   for(let i=0;i<4;i++){
    c.beginPath();c.arc(v.x,v.y,18+1.5*sin(time*3),i*PI/2+.09,(i+1)*PI/2-.09);c.strokeStyle=hue;c.lineWidth=2.6;c.stroke()
   }
   if(standing)text('✓',v.x,v.y,17,hue);
   else if(available){
    disk(c,v.x,v.y,5,hue);arc(v.x,v.y,9,1,hue,1)
   }else text('×',v.x,v.y,22,hue)
  }
  box(c,x-19,y-20,38,40,'#091524',7,color,1.5);
  if(exit){
   if(available||q.on){text(t('ÇIK','OUT'),x,y-2,14,mint);text('↑',x,y+11,14,mint)}
   else{arc(x,y-4,6,1,color,3);box(c,x-9,y-4,18,13,color,3);disk(c,x,y+2,2,'#141725')}
  }else{
   text(q.on?'✓':'0'+(id+1),x,y-2,18,color);
   for(let k=0;k<3;k++)box(c,x-11+8*k,y+10,6,3,q.on||q.charge*3>k?mint:'#52677a',1)
  }
  if(q.charge&&!q.on)arc(x,y,25,q.charge,mint,4)
 }
 function lighting(){
  const g=mask;
  g.globalCompositeOperation='source-over';g.clearRect(0,0,960,600);
  box(g,0,50,960,450,'#01061add');
  g.globalCompositeOperation='destination-out';
  for(const p of actors){
   let r=153+sin(time*5+p.i)*3;
   glow(g,p.x,p.y,r,'#ffffff');
   if(p.flash)glow(g,p.x,p.y,235,'#ffffff',p.flash*2);
   g.save();g.beginPath();g.moveTo(p.x,p.y);
   for(let i=-15;i<=15;i++){
    const ang=(p.facing??p.angle)+i*.033;
    let d=13;
    while(d<205&&!blocked(p.x+cos(ang)*d,p.y+sin(ang)*d))d+=7;
    g.lineTo(p.x+cos(ang)*d,p.y+sin(ang)*d)
   }
   g.closePath();g.clip();glow(g,p.x,p.y,214,'#ffffff',1);g.restore()
  }
  for(const q of relays)if(q.on)glow(g,q.x,q.y,222,'#ffffff',.8);
  c.drawImage(g.canvas,0,0);
  for(const p of actors){
   const {x,y,col,flash}=p,angle=p.facing??p.angle;
   glow(c,x+cos(angle)*43,y+sin(angle)*43,90,col,.21);
   if(flash){
    c.save();c.globalAlpha=flash/.52;
    glow(c,x,y,193,col,.77);
    arc(x,y,164*(1-flash/.525),1,col,4);c.restore()
   }else if(dist(p,shadow)<=162&&shadow.stun<=0&&!p.cool)arc(x,y,25+4*sin(time*8),1,col+'75',1.5)
  }
 }
 function drawAgent(p){
  const {x,y,col,step:s}=p,move=p.stride??p.move,angle=p.facing??p.angle;
  if(p.path){arc(p.path.x,p.path.y,10+sin(time*5)*2,1,col);disk(c,p.path.x,p.path.y,3,col)}
  c.save();c.translate(x,y);disk(c,1,8,17,'#020610ad',.49);
  c.scale(.92,.86);
  const bounce=move*abs(sin(s))*2;
  if(immune>0&&(a.reducedMotion||sin(time*28)>0))c.globalAlpha=.52;
  for(let side of [-1,1]){
   const v=move*side*sin(s);
   box(c,side*6-4,3+v*4,8,10,'#233856',3,'#050715',2);
   box(c,side*13-4,-4-v*4,8,11,col,4,'#050a14',2)
  }
  c.translate(0,-bounce);
  box(c,-11,-8,22,18,gradient(c,-7,17,col,'#163449'),6,'#08131f',2);
  box(c,-5,3,10,4,'#102132',1);
  box(c,-3,4,6,2,col,1);
  const bot=p.i&&!dual;
  box(c,-14,-22,28,25,gradient(c,-21,23,'#ffffff',col,col,'#143748'),bot?7:12,'#030b17',2.2);
  line(c,-7,-19,3,-19,'#ffffffc2',1.6);
  for(const side of [-1,1])box(c,side*14-2,-13,4,9,'#305065',2,col,1);
  if(bot){line(c,6,-20,9,-24,amber,2);disk(c,9,-24,2.3,amber)}
  const u=cos(angle)*3,v=sin(angle)*3;
  box(c,u-10,v-14,20,12,'#101326',6,'#030c1e',1.5);
  if(bot){for(let k of [-1,1])disk(c,u+k*4,v-8,2,amber)}
  else{
   box(c,u-8,v-12,16,7,gradient(c,v-12,8,'#4de5f2','#163c64'),3);line(c,u-5,v-10,u-1,v-10,'#d9fbff',1.6)
  }
  const bx=cos(angle)*14,by=-7+sin(angle)*12;
  disk(c,bx,by,4,col);disk(c,bx,by,2.5,white);glow(c,bx,by,13,col,.6);
  if((net&&seat===p.i)||!active||dual&&clock<5){
   const me=net&&seat===p.i;
   const lift=(y<T+37?69:0)+(me&&!a.reducedMotion?sin(time*4)*1.5:0);
   box(c,-18,-46+lift,36,17,me?col:'#071724',5,col);
   text(me?t('SEN','YOU'):bot?'BOT':(p.i?'P2':'P1'),0,-37+lift,11,me?'#081423':col)
  }
  if(p.cool>0){
   arc(0,-6,18,1,'#0c1229',2.7);
   arc(0,-6,18,1-p.cool/5.2,col,2)
  }
  c.restore()
 }
 function wraith(m){
  const stunned=m.stun>0,k=stunned?'#a676ff':red;
  c.save();c.translate(m.x,m.y);if(stunned)c.globalAlpha=.54;
  const distance=min(...actors.map(p=>dist(p,m)));
  if(stunned&&distance<46)c.globalAlpha*=clamp((distance-16)/30,0,1);
  glow(c,0,0,84,k,.37+sin(time*4)*.1);
  for(let i=0;i<m.trail.length;i++){
   const p=m.trail[i];disk(c,p.x-m.x+sin(time*4+i)*3,p.y-m.y,14-i*.8,'#0d051ed3')
  }
  for(let i=0;i<10;i++){
   const d=i*TAU/10,l=23+sin(time*3+i)*8;
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(11*cos(d-.6),11*sin(d-.6),l*cos(d),l*sin(d));
   c.quadraticCurveTo(14*cos(d+.4),14*sin(d+.4),0,0);c.fillStyle='#0a0418';c.fill()
  }
  const drift=a.reducedMotion?0:sin(time*3.2)*2;
  c.translate(0,drift);
  disk(c,0,-3,18,'#100621',1.22);
  disk(c,0,-4,15,'#03030c');
  for(const d of [-1,1]){
   glow(c,d*6,-7,12,k,.87);
   line(c,3*d,-5,10*d,-9,k,4);line(c,4*d,-6,8*d,-8,white,1.6)
  }
  c.restore()
 }
 function controls(i){
  const p=actors[i],col=p.col,x=localDuo&&i?868:92,y=549,fx=localDuo?(i?733:227):850;
  const s=p.stick;
  disk(c,x,y,43,'#1b2a39');arc(x,y,42,1,col+'9d');
  for(let n=0;n<4;n++){
   c.save();c.translate(x,y);c.rotate(PI*n/2);line(c,-6,-28,0,-34,col,2);line(c,0,-34,6,-28,col,2);c.restore()
  }
  disk(c,x+s.dx*25,y+s.dy*25,20,col+'88');
  disk(c,x+s.dx*25,y+s.dy*25,15,col);
  text(net?t('SEN','YOU'):i?'2':'1',x+s.dx*25,y+s.dy*25,net?10:14,'#051b24');
  disk(c,fx,y,38,'#0c1d2c');arc(fx,y,37,1,'#253b4a',4);arc(fx,y,37,1-p.cool/5.2,col,4);
  c.save();c.translate(fx,y-8);
  if(!p.cool){
   c.beginPath();c.moveTo(4,-16);c.lineTo(-13,3);c.lineTo(-3,3);c.lineTo(-6,16);c.lineTo(12,-4);c.lineTo(3,-4);c.closePath();c.fillStyle=col;c.fill();
  }else text(p.cool.toFixed(1),0,0,18,col);
  text(a.touch?t('IŞIK','FLASH'):localDuo&&i?'ENTER':t('BOŞLUK','SPACE'),0,24,11,col);c.restore()
 }
 const feeds=[
  [[168,102],[168,70],[840,70],[840,101]],
  [[168,447],[168,478],[63,478],[63,63],[854,63],[854,101]],
  [[840,447],[840,478],[899,478],[899,163],[840,163],[840,158]]
 ];
 function gridLights(){
  c.save();
  for(let i=0;i<feeds.length;i++){
   const cable=feeds[i],live=relays[i].on;
   c.beginPath();for(let j=0;j<cable.length;j++)c[j?'lineTo':'moveTo'](...cable[j]);
   c.lineWidth=4;c.strokeStyle='#020c19';c.stroke();
   c.lineWidth=2;c.strokeStyle=live?'#228980':'#27384b';c.stroke();
   if(live){
    c.setLineDash([12,52]);c.lineDashOffset=-time*86;
    c.strokeStyle='#9dffde';c.stroke();c.setLineDash([])
   }
  }
  const threat=shadow.stun<=0&&actors.some(p=>dist(p,shadow)<166);
  for(const x of [30,930])for(let n=0;n<3;n++){
   const y=99+n*168,color=threat?red:relays[n].on?mint:'#eeb562';
   box(c,x-7,y-15,14,30,'#08111c',4,'#304359');
   box(c,x-3,y-11,6,22,color,3);
   glow(c,x,y,threat?54:26,color,(.65+.2*sin(time*(threat?8:2)+n)))
  }
  for(let j=0;j<batteries.length;j++)if(!(taken>>j&1)){
   const {x,y}=batteries[j];
   const u=y+sin(time*3+j*2)*2;
   glow(c,x,u,29,mint,.4+.09*sin(time*4));
   disk(c,x,u,13,'#082633');arc(x,u,13,1,mint,1.2);
   c.save();c.translate(x,u);c.scale(.62,.62);
   c.beginPath();c.moveTo(4,-16);c.lineTo(-13,3);c.lineTo(-3,3);c.lineTo(-6,16);c.lineTo(12,-4);c.lineTo(3,-4);c.closePath();c.fillStyle=mint;c.fill();c.restore()
  }
  c.restore()
 }
 function draw(){
  c.save();box(c,0,0,960,600,'#050c15');
  if(shake>0)c.translate(sin(time*176)*shake*15,cos(time*192)*shake*11);
  c.drawImage(bg.canvas,0,0);lighting();gridLights();
  relays.forEach(station);
  for(const b of mark)disk(c,b.x,b.y,b.l*3.5,b.color);
  for(let i=0;i<50;i++){
   const x=60+((i*143.1+time*6)%832),y=T+((i*79+time*9)%426);
   disk(c,x,y,.65+abs(sin(i+time*.8)),i%4?'#f6fdff64':'#fffabc')
  }
  for(const p of [...actors,shadow].sort((u,v)=>u.y-v.y))p===shadow?wraith(p):drawAgent(p);
  if(immune>0){c.strokeStyle='#fa3653';c.globalAlpha=min(1,immune*.5);c.lineWidth=4;c.strokeRect(5,52,950,443);c.globalAlpha=1}
  c.restore();
  box(c,0,0,960,52,'#08111d');line(c,18,50,942,50,'#203445',2);
  box(c,23,11,5,29,cyan,2);text(t('GECE VARDİYASI','NIGHT WATCH'),41,26,19,white,'left');
  const secs=ended?Math.ceil(clock):floor(clock),fmt=n=>String(n).padStart(2,'0');
  text(fmt(floor(secs/60))+':'+fmt(secs%60),290,26,17,'#94aab8');
  text(t('RÖLE','RELAY'),450,26,15,'#aec4dc','right');
  for(let j=0;j<3;j++){
   const x=464+j*42;box(c,x,14,34,24,j<lit?'#143a32':'#1a2632',5,j<lit?mint:'#3b5262');
   text(j<lit?'✓':'0'+(j+1),x+17,26,14,j<lit?mint:white)
  }
  text(t('ORTAK CAN','SHARED HP'),795,26,14,'#aec4dc','right');
  for(let j=0;j<4;j++){
   const x=816+30*j,k=j<hp?red:'#39404a';
   c.beginPath();c.moveTo(x,36);c.bezierCurveTo(x-24,19,x-7,11,x,20);c.bezierCurveTo(x+7,11,x+24,19,x,36);c.fillStyle=k;c.fill()
  }
  box(c,0,497,960,103,'#091421');line(c,20,497,940,497,'#355367',2);
  controls(seat);if(localDuo)controls(1);
  const danger=shadow.stun<=0&&actors.some(p=>dist(p,shadow)<142);
  const obj=lit<3?t('İki plakayı birlikte etkinleştirin','Hold both pads together'):t('Sağ üstteki çıkışa ulaşın','Reach the top right exit');
  const team=seat?t('SEN  •  TURUNCU','YOU  •  ORANGE'):t('SEN  •  MAVİ','YOU  •  BLUE');
  const tip=net?team+'     '+(a.touch?t('Hedefe dokun veya kolu sürükle','Tap or drag the stick'):t('W A S D veya tıkla','W A S D or click')):localDuo?t('P1  W A S D     •     P2  ← ↑ ↓ →','P1  W A S D     •     P2  ← ↑ ↓ →'):a.touch?t('Bir plakaya dokun. Robot eşlik eder.','Tap a pad. Your robot follows.'):t('W A S D veya tıkla  •  Robot yanına gelir','W A S D or click  •  Your robot follows');
  const urgent=net&&actors[seat].cool>0?t('Gölge yakında! Uzaklaş.','Shadow close! Run.'):t('Gölge yakında! Işık kullan.','Shadow close! Use flash.');
  const msg=danger?urgent:noticeTime>0?notice:obj;
  if(danger)glow(c,480,538,111,red,.18);
  text(msg,480,535,20,danger?red:noticeTime>0?mint:white,'center',localDuo?385:510);
  text(tip,480,565,15,net?actors[seat].col:'#abc2d7','center',localDuo?370:510)
 }
 function poster(){
  c.save();active=true;clock=8;
  box(c,0,0,960,600,gradient(c,0,600,'#040d1e','#23506a','#0a1826'));
  glow(c,480,227,408,'#bb2654',.84);
  for(let side of [-1,1]){
   c.save();c.translate(480,0);c.scale(side,1);
   for(let n=0;n<7;n++){
    const X=130+n*62,Y=95-35*n;
    box(c,X,Y,47,500,'#061526',2,'#12293a',2);
    box(c,X+6,Y+18,15,320,'#102c3a');
    box(c,X+1,116+n*15,46,23,'#213546',4);
    line(c,X,309,X+66,197,'#071a2a',22);
    if(n%2)line(c,X+6,155,X+39,155,red,4)
   }
   c.restore()
  }
  c.save();c.translate(480,267);c.scale(9,8.2);wraith({...shadow,x:0,y:0});c.restore();
  box(c,0,360,960,240,gradient(c,360,240,'#132939','#040715'));
  for(let i=-9;i<10;i++)line(c,480+i*45,360,480+i*156,600,'#466072',2);
  for(let i=1;i<6;i++)line(c,0,360+10*i*i,960,360+10*i*i,'#29435c',2);
  for(let i=0;i<2;i++){
   const p=actors[i],s=i?1:-1;
   p.angle=i?.12:PI-.12;
   c.save();c.translate(480+s*134,431);
   glow(c,s*62,-38,235,p.col,.58);
   c.beginPath();c.moveTo(s*90,-40);c.lineTo(s*360,-136);c.lineTo(s*360,135);c.closePath();
   c.fillStyle=p.col+'78';c.fill();
   c.scale(7,7);drawAgent({...p,x:0,y:0});c.restore()
  }
  for(let i=0;i<180;i++){
   const x=random()*960,y=random()*600;
   line(c,x,y,x+1+random()*3,y-3-random()*6,i%3?'#c8f8fa4e':'#ff6f8098',random()*3)
  }
  c.restore()
 }
 return {draw,update,key,pointer,poster,receive,resumeNet}
 }
});
})();
