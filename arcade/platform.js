(()=>{
'use strict';
const game={
 id:'platform',w:960,h:600,title:['Son Platform','Last Platform'],genre:['Hayatta kalma','Survival'],duo:true,accent:'#56ffe1',
 pitch:['Sekiz gök kedisi, eriyen köprüler. Rakiplerini havada savur, bulutların üzerinde son sen kal!','Eight sky cats on crumbling bridges. Knock your rivals away and be the last above the clouds!'],
 modes:[['Tek kişilik','Solo'],['İki kişi','2 players']],
 cover(ctx,en=false){game.create({ctx,preview:true,t:(tr,us)=>en?us:tr},0).draw()},
 onlineHelp:[
  ['2–8 arkadaş aynı arenada. Boş yerleri botlar doldurur. SEN işaretli kedi sana ait.','Play with 2–8 friends. Bots fill spare spots. Look for the cat marked YOU.'],
  ['A / D veya ← → ile koş. W veya ↑ ile iki kez zıpla. Telefonda okları kullan.','Run with A / D or ← →. Press W or ↑ twice to double jump. Use the arrows on mobile.'],
  ['Boşluk, Enter veya çift ok ile atıl. Rakibini itmek için ona çarp. Halka dolunca tekrar atıl.','Dash with Space, Enter or the double arrow. Hit a rival to push them. The ring shows when you can dash again.'],
  ['Kırmızı taşlar çöker. Sise düşersen kalanları izleyebilirsin. Son kalan kazanır.','Red stones collapse. Fall into the mist and you can spectate. Last one standing wins.']
 ],
 help:[
  ['Turkuaz kedi sensin. A / D ile koş, W ile zıpla. Havadayken tekrar zıplayabilirsin.','You’re the mint cat. Run with A / D and jump with W. Jump again in midair.'],
  ['Boşluk ile atıl. Rakibini itmek için ona çarp. Halka dolunca tekrar atılabilirsin.','Dash with Space. Hit a rival to send them flying. Dash again when the ring fills.'],
  ['İkinci oyuncu pembe kediyi ← → ↑ ve Enter ile yönetir. Telefonda kendi rengindeki tuşları kullan.','Player two controls the pink cat with ← → ↑ and Enter. On a phone use your color’s buttons.'],
  ['Üzerinde durduğun taş çatlar. Kırmızıya döndüğünde yer değiştir. Yükselen sise düşen elenir.','Stones crack underfoot. Move when they turn red. Falling into the rising mist knocks you out.'],
  ['Sekiz kediden son kalan kazanır. İki kişilik oyunda ikiniz de elenirseniz daha uzun dayanan öne geçer.','Last of eight wins. If both players fall, the one who lasted longer wins your duel.']
 ],
 create(a,mode){
 let c=a.ctx;
 const {t,net}=a, seat=net?.seat||0,guest=seat>0,host=!!net&&!guest,duo=!!mode&&!net;
 const humans=net?net.count:duo?2:1,ink='#19203d',paper='#fff3d7',mint='#56ffe1',rose='#ff7897',amber='#ffcf58';
 const {sin,cos,PI,abs,min,max,sign,round}=Math,tau=2*PI;
 let seed=(a.preview?531:net?.seed??Math.random()*2147483647)>>>0;
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const clamp=(v,l,h)=>min(h,max(l,v));
 const palette=[mint,rose,'#ffc247','#a9a1ff','#88d85a','#ff875e','#66b6ff','#fff3d7'];
 const stageNames=[t('Gün batımı','Sunset'),t('Rüzgâr','Crosswind'),t('Çöküş','Collapse'),t('Son taş','Last stone')];
 const controls=new Map(),fx=[],cats=[],buttons=[],recharge=1.65;
 const local=i=>duo?i<2:i===seat;
 let time=0,clock=-2.75,stage=0,fog=493,count=8,ending=0,ended=false,ticker=0;
 let tick=0,seq=0,lastPost=-120,frame=0,lastFrame=0,dirty=false,sendAct=0,lastDir=0,jumpSeq=0,dashSeq=0,hitFlash=0;
 const inputs=Array.from({length:8},()=>({ack:0,dir:0,until:0}));
 const decks=[
  [157,352,151,33],[803,352,151,33],[332,345,150,42],[628,345,150,42],
  [480,212,156,55],[246,215,159,48],[714,215,159,48],[480,433,151,26],
  [50,241,89,18],[910,241,89,18]
 ].map(([x,y,w,until],i)=>({x,y,w,i,base:x,top:y,width:w,until,life:1,back:0,dx:0,dy:0,live:true}));
 for(let i=0;i<8;i++){
  const d=decks[i];
  cats.push({i,col:palette[i],x:d.x,y:d.y,vx:0,vy:0,dir:d.x>480?-1:1,deck:d,air:1,coyote:0,
   stun:0,immune:0,dash:0,cool:0,jump:0,push:0,fall:0,ko:0,hitBy:null,since:0,motion:0,ex:0,ey:0,
   think:.7+rand(),skill:.4+rand()*.5,target:d,aim:0,wait:0,blink:rand()*4,land:0,trail:[]})
 }
 for(let i=0;i<(duo?2:1);i++){
  const xs=duo?[54,146,322,414].map(x=>x+492*i):[64,165,795,896];
  xs.forEach((x,k)=>buttons.push({x,k,i:duo?i:seat,r:duo?37:39}))
 }
 function action(i,k){
  const p=cats[i];
  if(clock<-.17||p.fall||ending||ended)return;
  if(k===2)p.jump=.16;
  if(k===3)p.push=.16;
  if(guest)sendAct|=k===2?1:2
 }
 function key(code,down){
  if(!down)return;
  const i=duo&&['ArrowUp','Enter','NumpadEnter','ArrowDown'].includes(code)?1:seat;
  if(code==='KeyW'||code==='ArrowUp')action(i,2);
  if(['Space','KeyS','Enter','NumpadEnter','ArrowDown'].includes(code))action(i,3)
 }
 function pointer(kind,x,y,id){
  if(kind==='up'||kind==='cancel'){controls.delete(id);return}
  if(kind!=='down'&&!controls.has(id))return;
  const old=controls.get(id);
  let b=null;
  if(y>(old?457:494)&&y<635)for(const btn of buttons){
   if(duo&&old&&old.i!==btn.i)continue;
   if(abs(x-btn.x)<(duo?57:70)&&(!b||abs(x-btn.x)<abs(x-b.x)))b=btn
  }
  if(old&&old===b)return;
  controls.set(id,b||null);
  if(!b)return;
  if(b.k>1)action(b.i,b.k)
 }
 function pressed(i,k){
  for(const b of controls.values())if(b&&b.i===i&&b.k===k)return true;
  const keys=[['KeyA','KeyD','KeyW','Space'],['ArrowLeft','ArrowRight','ArrowUp','Enter']];
  return a.keys.has(keys[duo?i:0][k])||(!duo&&a.keys.has(keys[1][k]))||
   (k===3&&(((!duo||i===0)&&a.keys.has('KeyS'))||((!duo||i===1)&&a.keys.has('ArrowDown'))))
 }
 const direction=i=>Number(pressed(i,1))-Number(pressed(i,0));
 function burst(x,y,col,n,s=1){
  for(let i=0;i<n;i++){
   const life=.24+rand()*.42;
   fx.push({x,y,vx:(rand()-.5)*320*s,vy:(-60-rand()*220)*s,life,max:life,col,r:2+rand()*4})
  }
 }
 function breakStone(d){
  d.live=false;d.back=3.4;dirty=true;burst(d.x,d.y,'#ffc66a',14,1.1);
  if(cats.some(p=>local(p.i)&&p.deck===d))a.sfx('hit',.85)
 }
 // The stones in a row drift as a formation. Resolve their proposed
 // positions together so their rims cannot cut through the next island.
 const rows=[[0,2,3,1],[8,5,4,6,9]];
 function moveIslands(dt){
  const speed=clamp((clock-9)/8,0,1);
  for(const d of decks){
   const i=d.i,s=i%2===0?1:-1;
   const x=d.base+(i===4?149*clamp((clock-39)/6,0,1)*sin(clock*1.25):i===7?0:s*(i<4?16:24)*speed*sin(clock*1.2+i));
   const y=d.top+speed*25*cos(clock*1.38+i)-min(64,max(0,clock-27)*4)*(i<4?1:0);
   d.next=x;d.dy=y-d.y;d.y=y;d.w=d.width*(1-.15*stage/3);
  }
  for(const row of rows)for(let pass=0;pass<5;pass++){
   for(let j=1;j<row.length;j++){
    const p=decks[row[j-1]],q=decks[row[j]];
    if(clock>=p.until||clock>=q.until)continue;
    const overlap=(p.w+q.w)/2+10-(q.next-p.next);
    if(overlap>0){p.next-=overlap/2;q.next+=overlap/2}
   }
  }
  for(const d of decks){
   d.dx=d.next-d.x;d.x=d.next;
   const {x,y}=d;
   if(guest)continue;
   if(!d.live){
    if((d.back-=dt)<=0&&clock<d.until-2&&y<fog-32){d.live=true;d.life=1;burst(x,y,mint,8,.55)}
    continue
   }
   let weight=0;
   for(const p of cats)if(p.deck===d&&!p.fall)weight++;
   d.life=clamp(d.life+(weight?-dt*(clock<3?.205:.32+.06*stage)*(1+.23*(weight-1)):dt*.12),0,min(1,max(0,(d.until-clock)*.45)));
   if(d.life<=0||d.y>fog-5)breakStone(d)
  }
 }
 function pilot(p,dt){
  p.think-=dt;p.wait-=dt;
  if(p.think<=0||!p.target.live){
   let best=-Infinity,choice=null;
   for(const d of decks){
    if(!d.live||d.y>=fog-12)continue;
    const dx=abs(d.x-p.x),dy=p.y-d.y;
    let cost=dx*.005+max(0,dy)*.0025+abs(480-d.x)*.0014;
    if(dx>d.w*.5+210||dy>(p.deck?172:125))cost+=3;
    if(!p.deck&&!p.air&&dy>14&&p.vy>0)cost+=4;
    let score=d.life*2.6-cost+rand()*(1.6-p.skill)+min(1,(fog-d.y)/145);
    if(d===p.deck&&d.life<.61)score-=2.1;
    if(d===p.target&&!p.deck)score+=.55;
    if(score>best){best=score;choice=d}
   }
   p.target=choice||decks[4];p.aim=(rand()-.5)*p.target.w*.49;
   p.think=.21+rand()*.2;
   if(p.cool<=0&&p.wait<=0&&clock>3){
    const rival=cats.find(r=>r!==p&&!r.fall&&abs(r.x-p.x)<96&&abs(r.y-p.y)<33);
    if(rival&&rand()<p.skill*.36&&abs(rival.x-480)<365){
     p.dir=sign(rival.x-p.x)||1;p.push=.08;p.wait=.3
    }
   }
  }
  const aim=p.target.x+p.aim-p.x,dy=p.y-p.target.y;
  if(p.wait<=0){
   if(p.deck&&(p.deck!==p.target||p.deck.life<.23)){p.jump=.1;p.wait=.22}
   else if(!p.deck&&p.air&&p.vy>0&&(dy>1||p.y>fog-51||abs(aim)>125)&&rand()<.05+p.skill*.1){p.jump=.1;p.wait=.24}
  }
  return p.push>0?p.dir:abs(aim)>10?sign(aim):0
 }
 function move(p,dt){
  if(p.fall)return;
  if(p.deck&&!p.deck.live)p.deck=null;
  if(p.deck){p.x+=p.deck.dx;p.y+=p.deck.dy;p.coyote=.115;p.air=1}
  for(const k of ['stun','immune','cool','dash','jump','push','coyote','land'])p[k]=max(0,p[k]-dt);
  const input=inputs[p.i];
  const dir=local(p.i)?direction(p.i):guest?p.motion:p.i>=humans?pilot(p,dt):tick<input.until?input.dir:0;
  p.motion=dir;
  if(!p.stun&&!p.dash){
   if(dir)p.dir=dir;
   if(p.jump&&(p.deck||p.coyote||p.air)){
    const grounded=p.deck||p.coyote;
    if(!grounded)p.air--;
    p.vy=grounded?-592:-531;p.jump=0;p.coyote=0;p.deck=null;
    if(local(p.i))a.sfx('jump',grounded?.95:1.22);
    burst(p.x,p.y,p.col,grounded?4:8,.65);dirty=true
   }
   if(p.push&&!p.cool){
    p.dash=.153;p.cool=recharge;p.push=0;p.deck=null;p.vy=0;
    if(local(p.i))a.sfx('swish',1.16);
    dirty=true;
    burst(p.x,p.y-17,p.col,6)
   }
   const speed=p.i<humans?263:173+p.skill*59;
   const accel=(p.deck?2420:1430)*dt;
   p.vx+=clamp(dir*speed-p.vx,-accel,accel)
  }
  if(p.dash>0){p.vx=855*p.dir;p.vy=0}
  else if(!p.stun&&abs(p.vx)>390)p.vx=sign(p.vx)*320;
  const prev=p.y;p.x+=p.vx*dt;
  if(p.deck&&abs(p.x-p.deck.x)>p.deck.w/2+6)p.deck=null;
  if(!p.deck){
   if(!p.dash)p.vy+=1550*dt;
   p.y+=p.vy*dt;
   if(p.y<107){p.y=107;p.vy=max(0,p.vy)}
   if(p.vy>=0)for(const d of decks){
    if(!d.live||abs(p.x-d.x)>d.w/2+6||prev>d.y-d.dy+1||p.y<d.y)continue;
    if(p.vy>130){p.land=.115;burst(p.x,d.y,p.col,3,.5)}
    p.deck=d;p.y=d.y;p.vy=0;p.air=1;break
   }
  }
  if(guest){p.x=clamp(p.x,-21,981);p.y=min(p.y,fog+20)}
  else if(p.y>=fog||p.x<-20||p.x>980){
   p.fall=count--;p.fellAt=clock;p.deck=null;
   if(p.hitBy&&clock-p.since<2)p.hitBy.ko++;
   burst(clamp(p.x,8,952),min(fog,p.y),p.col,24,1.42);
   dirty=true;
   if(local(p.i))a.sfx('splash',.83)
  }
 }
 // Round the corners of the cat silhouette. Keep contact continuous in a
 // crowd and while a dashing player is immune. Guests use the same rule on
 // interpolated art only, never changing which attacks the host accepts.
 function separate(actors){
  for(let pass=0;pass<26;pass++){
   let correction=0;
   for(let i=0;i<actors.length;i++){
    const p=actors[i];if(p.fall)continue;
    for(let j=i+1;j<actors.length;j++){
     const q=actors[j],height=abs(p.y-q.y);
     if(q.fall||height>=53)continue;
     const dx=q.x-p.x;
     const width=height<26?45:45*Math.sqrt(1-((height-26)/27)**2);
     const delta=width-abs(dx);
     if(delta<=.002)continue;
     const offset=(sign(dx)||1)*delta*.5;
     p.x-=offset;q.x+=offset;
     correction=max(correction,delta)
    }
   }
   if(correction<.008)break
  }
 }
 function collide(){
  for(const p of cats)for(const q of cats){
   if(q.i<=p.i||p.fall||q.fall||abs(p.y-q.y)>32)continue;
   const dx=q.x-p.x,dist=abs(dx);
   if(!(p.dash||q.dash)||dist>=49)continue;
   const s=sign(dx)||1;
   if(p.dash||q.dash){
    const striker=p.dash?p:q,other=p.dash?q:p;
    if(striker.dir*(other.x-striker.x)<-3||other.immune>0)continue;
    const strike=(who,from,dir)=>{
     who.deck=null;who.dash=0;who.immune=.55;who.stun=.21;who.vx=dir*564;who.vy=-268;
     who.hitBy=from;who.since=clock;who.coyote=0;who.air=1;burst(who.x,who.y-18,amber,13)
    };
    if(other.dash)strike(striker,other,striker===p?-s:s);
    strike(other,striker,other===q?s:-s);
    dirty=true;
    if(local(p.i)||local(q.i)){a.sfx('hit',1.16);hitFlash=.13}
   }
  }
  separate(cats);
  for(const p of cats)if(p.deck&&abs(p.x-p.deck.x)>p.deck.w/2+6)p.deck=null
 }
 function result(){
  if(net){
   const p=cats[seat],place=p.fall||1,winner=cats.find(r=>!r.fall),draw=count===0&&place===1;
   const leader=winner?.i<humans?t('Kazanan P','Winner P')+(winner.i+1):count===0?t('Berabere','Draw'):t('Bot zaferi','Bot victory');
   a.end({won:!p.fall&&count===1,draw,title:draw?t('Berabere','Draw'):!p.fall?t('Gökyüzü senin!','The sky is yours!'):t('Sıralaman ','Your place ')+'#'+place,
    text:leader+'  ·  '+Math.floor(clock)+t(' sn',' s')+'  ·  '+p.ko+' KO'});
   return
  }
  const player=mode&&cats[0].fall&&(!cats[1].fall||cats[1].fall<cats[0].fall)?cats[1]:cats[0];
  const place=player.fall||1;
  const draw=mode?cats[0].fall===cats[1].fall:count===0&&place===1;
  a.end({won:!draw&&(mode===1||place===1),draw,
   title:draw?t('Berabere','Draw'):mode?t((player.i+1)+'. oyuncu kazandı','Player '+(player.i+1)+' wins'):place===1?t('Gökyüzü senin!','The sky is yours!'):t('Sıralaman ','Your place ')+'#'+place,
   text:(mode?t('Genel sıra ','Overall ')+'#'+place+'  ·  ':'')+Math.floor(clock)+t(' sn  ·  ',' s  ·  ')+(mode?'P1 '+cats[0].ko+' KO  ·  P2 '+cats[1].ko+' KO':player.ko+' KO'),
   score:mode?undefined:(8-place)*150+Math.floor(clock)*10+player.ko*75})
 }
 function arena(){
  stage=clock<11?0:clock<25?1:clock<40?2:3;
  fog=493-max(0,clock-20)*5.9-max(0,clock-42)*5-max(0,clock-54)*23
 }
 function step(dt){
  const prev=clock;clock+=dt;
  if(clock<0){if(Math.ceil(-clock)!==Math.ceil(-prev))a.sfx('tap',1.16);return}
  if(prev<0){a.sfx('bell',1.16);dirty=true}
  arena();
  moveIslands(dt);
  const alive=count;
  for(const p of cats)move(p,dt);
  // Simultaneous falls share a place, independent of roster order.
  if(alive-count>1)for(const p of cats)if(p.fellAt===clock)p.fall=count+1;
  if(!guest)collide();
  if((ticker-=dt)<=0){
   ticker=.027;
   for(const p of cats){
    p.trail.unshift(p.dash||p.stun?{x:p.x,y:p.y}:null);
    if(p.trail.length>6)p.trail.pop()
   }
  }
  if(!guest&&(count<2||cats.slice(0,humans).every(p=>p.fall))){
   ending=1.12;dirty=true;celebrate()
  }
 }
 function celebrate(){
  for(const p of cats)if(!p.fall)burst(p.x,p.y-40,p.col,26,1.3)
 }
 // Only the host resolves attacks, platform life, eliminations and places.
 // The bridge trajectories are shared functions of the arena clock.
 function publish(final=false){
  const q=x=>round(x*4),dur=x=>round(x*120);
  lastPost=tick;dirty=false;
  net.send({k:'s',n:++seq,final,stop:ending>0||final,ms:Math.floor(clock*1000),
   ack:inputs.slice(0,humans).map(v=>v.ack),
   d:decks.map(d=>d.live?round(d.life*1000):-1),
   p:cats.map(p=>[q(p.x),q(p.y),round(p.vx),round(p.vy),p.dir,p.deck?.i??-1,p.air,
    dur(p.stun),dur(p.dash),dur(p.cool),p.fall,p.ko,dur(p.coyote),p.motion])})
 }
 function transmit(force=false){
  const dir=direction(seat),since=tick-lastPost;
  if(!force&&(since<7||!sendAct&&dir===lastDir&&(!dir||since<54)))return;
  const act=sendAct;lastDir=dir;lastPost=tick;sendAct=0;
  if(act&1)jumpSeq=seq+1;
  if(act&2)dashSeq=seq+1;
  net.send({k:'i',n:++seq,dir,act})
 }
 const int=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
 const list=(v,n,test)=>Array.isArray(v)&&v.length===n&&v.every(test);
 const validCat=v=>list(v,14,n=>int(n,-6000,6000))&&int(v[0],-320,4200)&&int(v[1],300,2200)&&
  abs(v[2])<=900&&abs(v[3])<=1400&&abs(v[4])===1&&int(v[5],-1,9)&&int(v[6],0,1)&&
  int(v[7],0,30)&&int(v[8],0,20)&&int(v[9],0,200)&&int(v[10],0,8)&&int(v[11],0,7)&&
  int(v[12],0,15)&&abs(v[13])<=1;
 function receive(m,from){
  if(!net||ended||!m||!int(m.n,1,1000000))return;
  if(host){
   if(!int(from,1,humans-1)||ending||m.k!=='i'||!int(m.dir,-1,1)||!int(m.act,0,3))return;
   const v=inputs[from],p=cats[from];
   if(m.n<=v.ack||p.fall)return;
   v.ack=m.n;v.until=tick+112;v.dir=m.dir;
   if(clock>=-.35){
    if(m.act&1)p.jump=.16;
    if(m.act&2)p.push=.16
   }
   return
  }
  if(from!==0||m.k!=='s'||m.n<=frame||typeof m.final!=='boolean'||typeof m.stop!=='boolean'||
     !int(m.ms,-2800,62000)||!list(m.ack,humans,n=>int(n,0,1000000))||
     !list(m.d,10,n=>int(n,-1,1000))||!list(m.p,8,validCat))return;
  const survivors=m.p.filter(v=>!v[10]).length;
  if(m.stop!==(survivors<2||m.p.slice(0,humans).every(v=>v[10]))||m.final&&!m.stop)return;
  const reset=!frame||tick-lastFrame>44||m.stop,oldClock=clock;
  frame=m.n;lastFrame=tick;clock=m.ms/1000;count=survivors;
  if(oldClock<0&&clock>=0)a.sfx('bell',1.16);
  arena();moveIslands(0);
  for(const d of decks){
   const life=m.d[d.i];
   if(life<0&&d.live)breakStone(d);
   if(life>=0&&!d.live)burst(d.x,d.y,mint,8,.55);
   d.live=life>=0;d.life=max(0,life/1000)
  }
  for(const p of cats){
   const [x,y,vx,vy,dir,platform,air,stun,dash,cool,fall,ko,coyote,motion]=m.p[p.i];
   const me=local(p.i),oldX=p.x+p.ex,oldY=p.y+p.ey;
   const buffer=me&&!reset&&!fall&&!stun;
   // Keep local actions in flight until the host acknowledges their sequence.
   const jumping=buffer&&(sendAct&1||jumpSeq>m.ack[seat]);
   const dashing=buffer&&(sendAct&2||dashSeq>m.ack[seat]);
   if(!p.fall&&fall){
    burst(clamp(x/4,8,952),min(fog,y/4),p.col,24,1.42);
    if(me)a.sfx('splash',.83)
   }
   if(!p.stun&&stun){
    burst(x/4,y/4-18,amber,13);
    if(me||cats[seat].dash){hitFlash=.13;a.sfx('hit',1.16)}
   }
   if(!p.dash&&dash&&!me)burst(x/4,y/4-17,p.col,6);
   if(!p.deck&&platform>=0&&p.vy>130)p.land=.115;
   p.motion=motion;p.fall=fall;p.ko=ko;p.stun=stun/120;
   if(!dashing){p.vx=vx;p.x=x/4;p.dir=dir;p.dash=dash/120;p.cool=cool/120}
   if(!jumping&&!dashing){
    p.vy=vy;p.y=y/4;p.deck=decks[platform]||null;p.air=air;p.coyote=coyote/120
   }
   p.ex=reset||abs(oldX-p.x)>95?0:oldX-p.x;
   p.ey=reset||abs(oldY-p.y)>95?0:oldY-p.y;
   if(reset){p.trail.length=0;p.jump=p.push=0}
  }
  if(m.stop&&!ending){ending=1.12;celebrate()}
  if(m.final){ended=true;result()}
 }
 function resumeNet(){
  if(!net||ended)return;
  sendAct=lastDir=jumpSeq=dashSeq=0;controls.clear();lastFrame=tick-60;
  for(const p of cats){
   inputs[p.i].dir=0;p.motion=p.jump=p.push=p.ex=p.ey=0;p.trail.length=0
  }
  if(host)publish();else if(!ending)transmit(true)
 }
 function update(dt){
  if(ended)return;
  ++tick;time+=dt;hitFlash=max(0,hitFlash-dt);
  for(let i=fx.length-1;i>=0;i--){
   const e=fx[i];e.x+=e.vx*dt;e.vy+=670*dt;e.y+=e.vy*dt;if((e.life-=dt)<=0)fx.splice(i,1)
  }
  if(guest){
   if(!ending&&!cats[seat].fall)transmit();
   if(!frame||ending||tick-lastFrame>32)return;
   // Short dead reckoning bridges ordinary jitter. Corrections affect art only.
   for(const p of cats){
    const damp=Math.exp(-dt*(local(p.i)?17:25));
    p.ex*=damp;p.ey*=damp
   }
   step(dt);return
  }
  if(ending>0){
   if((ending-=dt)<=0){ended=true;if(host)publish(true);result()}
   return
  }
  step(dt);
  if(host&&(ending||tick-lastPost>=(clock<-.2?24:dirty?10:14)))publish()
 }
 const fill=f=>{c.fillStyle=f;c.fill()},stroke=(s,n)=>{c.strokeStyle=s;c.lineWidth=n;c.stroke()};
 function box(x,y,w,h,r,f,s,n=2){c.beginPath();c.roundRect(x,y,w,h,r);fill(f);if(s)stroke(s,n)}
 function oval(x,y,w,h,f,s,n=2){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);fill(f);if(s)stroke(s,n)}
 function path(v,f,s,n=2){
  c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);
  if(f){c.closePath();fill(f)}if(s)stroke(s,n)
 }
 function text(v,x,y,size,f=paper,outline=0,maxW=700){
  c.font='900 '+size+'px Inter, Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
  if(outline){c.lineWidth=outline;c.strokeStyle=ink;c.strokeText(v,x,y,maxW)}
  c.fillStyle=f;c.fillText(v,x,y,maxW)
 }
 function grad(y,Y,...colors){
  const g=c.createLinearGradient(0,y,0,Y);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 const art=document.createElement('canvas');art.width=1440;art.height=900;
 c=art.getContext('2d');c.scale(1.5,1.5);
 box(0,0,960,600,0,grad(0,467,'#382b67','#d86783','#ffb46c','#ffd788','#936c96'));
 for(let i=0;i<95;i++)oval(rand()*960,rand()*179,1,1,'#ffeccd78');
 for(const r of [167,130,102,83])oval(480,222,r,r,'#fffbce26');
 oval(480,222,73,73,grad(149,285,'#ffffdb','#ffcf6f'));
 for(let i=0;i<38;i++){
  const x=rand()*1020-30,y=125+rand()*190;
  box(x-64,y,125,3,2,'#fff1c330');box(x-31,y-5,84,4,2,'#fff1c330')
 }
 function tower(x,y,s,col){
  c.save();c.translate(x,y);c.scale(s,s);
  for(let j=0;j<3;j++){
   const w=27+j*8,Y=j*39;
   box(-w,Y,w*2,42,0,col);
   for(let k=-2;k<3;k++)box(k*8-2,Y+8,4,12,2,'#ffb077b0');
   path([-w-20,Y+3,-w-26,Y-11,-w-14,Y-6,0,Y-28,w+14,Y-6,w+26,Y-11,w+20,Y+3],col);
  }
  box(-2,-48,4,27,1,col);oval(0,-40,5,5,col);c.restore()
 }
 for(let layer=0;layer<3;layer++){
  const col=['#b46075','#72476b','#353153'][layer];
  for(let side of [0,1]){
   c.save();if(side){c.translate(960,0);c.scale(-1,1)}
   const base=205+layer*74;
   for(let i=0;i<9;i++){
    let x=i*65,y=base+min(174,i*26)+rand()*64;
    path([x-80,560,x-48,y+22,x,y,x+28,y+9,x+72,560],col);
    for(let j=0;j<6;j++){
     const X=x-45+j*15,Y=y+rand()*18;
     oval(X,Y,16,11,col);box(X,Y,5,43,0,col)
    }
   }
   if(layer===1)tower(side?68:95,side?173:191,1.16,col);
   if(!layer)tower(328,298,.64,col);
   c.restore()
  }
 }
 box(0,240,960,266,0,grad(240,484,'#69375c00','#492d6299','#282855'));
 c=a.ctx;
 function stone(d){
  const x=d.x,y=d.y,w=d.w/2,red=d.life<.33,light=red?'#ff715a':mint;
  if(!d.live)return;
  c.save();c.translate(x,y);
  if(!a.preview){
   for(const q of [-1,1]){
    const h=17+5*sin(time*6+d.i);
    path([q*(w-34),21,q*(w-30),21+h,q*(w-23),21],red?'#ffad6377':'#81fffbaa')
   }
  }
  if(red&&!a.reducedMotion)c.translate(sin(time*48)*2,0);
  path([-w+8,7,-w+18,25,-20,25,0,38,20,25,w-18,25,w-8,7],ink,'#2c1d3c',3);
  path([-w+13,12,-w+22,21,-17,21,0,32,17,21,w-22,21,w-13,12],'#2e5061');
  path([-13,22,0,13,13,22,0,34],amber,ink,2);
  path([-8,22,0,17,8,22,0,29],light,ink,2);
  box(-w,0,w*2,15,5,grad(0,15,'#54808c','#25445d','#142537'),ink,3);
  box(-w+2,1,2*w-4,5,3,red?grad(0,6,'#ffeb9e','#ff665c'):grad(0,6,'#ecffed','#7fedd8'));
  if(!a.reducedMotion){
   const shine=(time*.54+d.i*.274)%1;
   box(-w+14+shine*(2*w-49),1,21,1.8,1,'#ffffff9c')
  }
  for(const q of [-1,1]){
   box(q*(w-8)-5,0,10,15,3,'#da8251',ink,2);
   box(q*(w-8)-4,1,8,6,1,amber);
   if(d.life<.62)path([q*31,1,q*25,6,q*32,10,q*26,15],null,ink,3)
  }
  box(-w+16,9,(w*2-32)*d.life,3,1,light);
  if(red){
   text('!',0,23,18,paper,3);
   c.globalAlpha=.4+.35*sin(time*9);box(-w,-3,2*w,5,2,'#ff381e');c.globalAlpha=1
  }
  c.restore()
 }
 function cat(p){
  if(p.fall)return;
  const run=p.deck?sin(time*21+p.i)*min(1,abs(p.vx)/170):0;
  const air=p.deck?0:clamp(p.vy/650,-1,1);
  if(!a.preview){
   let below=90;
   for(const d of decks)if(d.live&&abs(d.x-p.x)<=d.w/2&&d.y>=p.y)below=min(below,d.y-p.y);
   if(below<90){
    c.globalAlpha=(1-below/90)*.54;
    oval(p.x,p.y+below,18-below*.09,3.4,ink);c.globalAlpha=1
   }
  }
  c.save();c.translate(p.x,p.y);c.scale(p.dir,1);
  const z=p.col;
  if(p.dash)c.rotate(.29);
  if(p.stun)c.rotate(-.36);
  const squash=a.reducedMotion?0:p.land*.9-abs(air)*.06;
  c.scale(1+squash,1-squash);
  for(const q of [-1,1])oval(q*(8+run*5),-4-(p.deck?max(0,q*run*6):3-air*2),7,4,z,ink,2.5);
  c.translate(0,-abs(run)*2+(p.deck&&!a.reducedMotion?sin(time*4+p.i)*.7:0));
  const wave=sin(time*14+p.i)*3-air*6;
  // Tuck the scarf when a nearby rival is behind the cat.
  c.save();
  if(!a.preview&&cats.some(q=>q.i!==p.i&&!q.fall&&abs(q.y-p.y)<48&&(p.x-q.x)*p.dir>0&&(p.x-q.x)*p.dir<61))c.scale(.6,1);
  path([-7,-20,-28,-22+wave,-35,-26+wave,-32,-17+wave,-36,-11+wave,-9,-12],z,ink,2);
  path([-24,-20+wave,-29,-20+wave,-28,-14+wave,-24,-14+wave],'#ffffff9f');
  c.restore();
  box(-12,-23,25,18,8,'#344361',ink,2.5);
  box(-13,-21,28,7,3,z,ink,2);
  oval(13,-11,5,5,z,ink,2.5);oval(-12,-12,5,5,z,ink,2.5);
  for(const q of [-1,1])path([q*18,-35,q*16,-53,q*4,-41],z,ink,2.7);
  box(-19,-44,39,29,14,grad(-44,-15,'#fff6db',z,z,z,'#776897'),ink,2.7);
  box(-13,-38,31,19,9,grad(-38,-19,'#415478','#192137'),ink,1.4);
  box(-10,-36,23,5,3,'#59607d');
  for(const x of [-4,10]){
   if(p.stun)text('×',x,-29,14,paper);
   else if((time+p.blink)%3<.12)box(x-3,-29,6,2,1,paper);
   else oval(x,-29,2.6,p.dash?2:4.4,paper)
  }
  if(p.i%4===1)path([-2,-44,4,-50,8,-44,3,-40],amber,ink,1.6);
  else if(p.i%4===2)path([-8,-44,-10,-51,-3,-48,0,-53,4,-48,10,-51,8,-44],amber,ink,1.6);
  else if(p.i%4===3)oval(0,-44,4,4,rose,ink,2);
  else box(-7,-44,14,4,2,'#ffffffb0');
  if(p.i>=4)path([-9,-19,-2,-17,10,-20,3,-14],p.col,ink,1.3);
  c.restore()
 }
 function control(b){
  const {x,k,i,r}=b,p=cats[i],col=p.col,y=554,active=pressed(i,k),f=active?col:ink;
  c.save();c.translate(x,y);
  if(p.fall)c.globalAlpha=.3;
  oval(0,0,r,r,f,k===3&&p.cool?'#5c6380':col,3);
  if(k===3&&p.cool){c.beginPath();c.arc(0,0,r,-PI/2,-PI/2+tau*(1-p.cool/recharge));stroke(col,5)}
  const line=active?ink:(k===3&&p.cool||k===2&&!p.air&&!p.deck)?'#686787':col;
  if(!active){oval(0,0,r-3,r-3,col+'14');oval(0,-9,r-9,r*.6,col+'0b')}
  if(k!==3){
   c.rotate(k===0?PI:k===2?-PI/2:0);
   path([-14,0,14,0,2,-12],null,line,5);path([14,0,2,12],null,line,5)
   if(k===2)for(const q of [-1,1])oval(-23,q*5,2.7,2.7,q>0&&p.air||q<0&&(p.deck||p.coyote)?line:'#686787')
  }else if(p.cool)text((Math.ceil(p.cool*10)/10).toFixed(1),0,1,22,active?ink:paper);
  else for(const s of [-9,4])path([s-4,-12,s+6,0,s-4,12],null,line,5);
  c.restore()
 }
 function marker(p,actors,tags){
  const big=local(p.i),w=big?25:13,side=p.x<480?1:-1;
  // Reserve label space for the local player first and keep faces clear.
  const above=p.y-(big?72:66),across=p.y-28,shift=side*(w+32);
  const places=[[p.x,above],[p.x+shift,across],[p.x-shift,across],[p.x,p.y+20],[p.x+shift,above],[p.x-shift,above]];
  const spot=places.find(([x,y])=>x>=w+2&&x<=958-w&&y>=63&&y<min(fog-14,488)&&
   !actors.some(q=>!q.fall&&abs(q.x-x)<w+23&&q.y>y-12&&q.y<y+66)&&
   !tags.some(tag=>abs(tag.x-x)<tag.w+w+3&&abs(tag.y-y)<24));
  if(!spot&&!big)return;
  const [x,y]=spot||[clamp(p.x,w+2,958-w),max(63,above)];
  tags.push({x,y,w});
  if(y===above&&x===p.x)path([x-6,y+7,x,y+(big?16:12),x+6,y+7],p.col,ink,2);
  else if(y===across){
   const dir=sign(p.x-x);
   path([x+dir*(w-2),y-5,x+dir*(w+7),y,x+dir*(w-2),y+5],p.col,ink,2)
  }
  box(x-w,y-(big?11:8),2*w,big?22:16,7,big?p.col:ink,big?ink:p.col,2);
  text(big&&!duo?t('SEN','YOU'):'P'+(p.i+1),x,y+.5,big?15:11,big?ink:p.col)
 }
 function atmosphere(){
  const dusk=clamp((clock-10)/28,0,1);
  if(dusk>0){
   c.globalAlpha=dusk*.58;
   box(0,0,960,510,0,'#1b1b60');
   c.globalAlpha=dusk;
   for(let j=0;j<46;j++){
    const r=1.1+sin(time*2+j)*.55;
    oval(j*139%960,57+j*47%120,r,r,paper)
   }
   c.globalAlpha=1
  }
  for(let j=0;j<16;j++){
   const x=(j*339+time*28+max(0,clock-11)*57)%1040-40,y=52+(time*21+j*69)%449+sin(time*1.8+j)*9;
   c.save();c.translate(x,y);c.rotate(.8*sin(time*2+j));
   oval(0,0,4,1.8,'#ffdcc199');c.restore()
  }
 }
 function draw(){
  c.lineCap='round';c.lineJoin='round';c.drawImage(art,0,0,960,600);
  if(a.preview){
   for(let i=0;i<2;i++){
    const col=cats[i].col;
    c.save();if(i){c.translate(960,0);c.scale(-1,1)}
    for(let j=0;j<6;j++){
     const y=220+j*32;
     path([355,y,20+j%3*92,y-12,-15,y-33],col+'99')
    }
    c.save();c.translate(156,456);c.scale(3.4,3.4);
    stone({...decks[i],x:0,y:0});c.restore();
    c.translate(327,419);c.scale(5.8,5.8);
    cat({...cats[i],x:0,y:0,dir:1,dash:1,blink:1,deck:null});c.restore()
   }
   path([458,160,484,218,524,188,506,254,543,279,503,291,492,383,462,317,430,335,459,283,422,257,465,245],amber,ink,5);
   path([477,232,500,263,480,323,464,274],paper);
   for(let j=0;j<10;j++){
    const x=j*101+19,y=100+(j*89)%357;
    path([x,y-19,x+5,y-4,x+13,y,x+4,y+4,x,y+18,x-4,y+4,x-13,y,x-4,y-4],paper)
   }
   return
  }
  atmosphere();
  for(let j=0;j<12;j++){
   const x=(j*217+time*7)%1030-30,y=462-(time*15+j*79)%382,r=4+j%4;
   oval(x,y,r*2.6,r*2.6,'#ffbb6428');box(x-r,y-r*1.4,2*r,2.7*r,3,'#ff965a');box(x-r*.6,y-r,1.2*r,1.85*r,2,'#ffedab')
  }
  for(const d of decks)stone(d);
  if(!a.reducedMotion)for(const p of cats)for(let j=5;j>=0;j--){
   const q=p.trail[j];if(!q)continue;
   c.globalAlpha=(6-j)*.09;oval(q.x,q.y-21,18-j,17-j,p.col);c.globalAlpha=1
  }
  const actors=guest?cats.map(p=>({...p,x:p.x+p.ex,y:p.deck?p.deck.y:p.y+p.ey})):cats;
  if(guest)separate(actors);
  for(let i=7;i>=0;i--)if(!local(i))cat(actors[i]);
  for(const p of actors)if(local(p.i))cat(p);
  const tags=[];
  for(const p of actors)if(!p.fall&&local(p.i))marker(p,actors,tags);
  for(const p of actors)if(!p.fall&&!local(p.i)&&p.i<humans)marker(p,actors,tags);
  for(let i=-1;i<24;i++){
   const y=fog+19+6*sin(i*2+time*3),x=i*47;
   oval(x,y,42,28,'#ffc1b2');oval(x,y+5,43,27,'#e47189')
  }
  box(0,fog+14,960,510-fog,0,grad(fog,510,'#e47189','#523b72','#282044'));
  for(const e of fx){c.globalAlpha=e.life/e.max;oval(e.x,e.y,e.r,e.r*.8,e.col)}c.globalAlpha=1;
  if(hitFlash>0&&!a.reducedMotion){c.globalAlpha=hitFlash;box(0,49,960,456,0,paper);c.globalAlpha=1}
  box(0,0,960,49,0,ink);box(0,48,960,2,0,'#ffc66a');
  for(const p of cats){
   const x=25+p.i*29;
   if(local(p.i))oval(x,24,13,13,ink,paper,2);
   oval(x,24,10,10,p.fall?'#38405e':p.col);
   if(p.fall)text('×',x,24,16,'#8b94ad');
   else if(p.i<humans)text(p.i+1,x,24,13,ink)
  }
  text(count+'/8',280,25,22);
  text(stageNames[stage],480,25,23,amber);
  text(Math.floor(max(0,clock))+t(' sn',' s'),701,25,22);
  for(const p of cats)if(local(p.i))text((mode?'P'+(p.i+1)+'  ':'')+p.ko+' KO',duo?793+104*p.i:854,25,19,p.col);
  box(0,504,960,96,0,ink);box(0,504,960,2,0,'#604565');
  for(const b of buttons)control(b);
  if(duo)for(let i=0;i<2;i++){
   const p=cats[i],x=234+i*492;
   text('P'+(i+1),x,542,22,p.col);
   text(p.fall?'#'+p.fall:a.touch?p.ko+' KO':i?'↑  ↵':'W  S',x,569,16,paper)
  }else if(net&&cats[seat].fall){
   text(t('Sıralaman ','Your place ')+'#'+cats[seat].fall+'   ·   '+cats[seat].ko+' KO',480,541,23,cats[seat].col);
   text(ending?t('Maç bitti','Match over'):t('İzliyorsun. Maç sonunda rövanş isteyebilirsin.','Spectating. Request a rematch after the game.'),480,572,17,paper,0,500)
  }else{
   const hint=a.touch?t('← →   Koş      ↑   Çift zıpla      »   Atıl','← →   Run      ↑   Double jump      »   Dash'):
    t('A / D   Koş      W   Çift zıpla      Boşluk   Atıl','A / D   Run      W   Double jump      Space   Dash');
   text(hint,480,542,20,paper,0,490);
   const tip=clock<5?t('Kırmızı taş çöker. Atılarak rakibini it.','Red stones collapse. Dash into opponents.'):
    stage===3?t('Son taş! Ortada kal.','Last stone! Hold the center.'):stage===2?t('Sis yükseliyor! Yukarı çık.','Mist rising! Climb higher.'):
    stage===1?t('Rüzgâr taşları hareket ettiriyor.','Wind is moving the stones.'):t('Atılarak rakibini it.','Dash into an opponent.');
   text(tip,480,571,17,cats[seat].col,0,480)
  }
  if(clock<.47)text(clock<0?Math.ceil(-clock):t('BAŞLA!','GO!'),480,293,66,paper,11);
 }
 return {key,pointer,draw,update,receive,resumeNet}
 }
};
Arcade.register(game);
})();
