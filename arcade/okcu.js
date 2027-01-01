(() => {
'use strict';
Arcade.register({
 id:'okcu',w:960,h:600,title:['Rüzgâr Yayı','Windbow'],genre:['Okçuluk','Archery'],
 pitch:['Rüzgârı oku, kayaları parçala. Sisli vadide iki tur kazanan düelloyu alır.','Read the wind and shatter stones. Win two rounds to claim the misty valley.'],
 help:[
 ['Okçunun önünde bir noktaya basılı tut. Uzaklaştıkça güç artar. Bırakınca atış yapılır.','Hold in front of your archer to aim. Move further away for more power. Release to fire.'],
 ['Yukarı / aşağı ile açıyı, sağ / sol ile gücü ayarla. Boşlukla ateş et.','Use up / down for angle and right / left for power. Press Space to shoot.'],
 ['Rüzgâr her atışta değişir. Baş isabeti iki, gövde bir can götürür. Kayaları iki darbeyle kır.','Wind changes every shot. Head hits cost two hearts, body hits one. Two hits shatter stone.'],
 ['1 / 2 / 3 veya düğmelerle ok seç. Her tur bir üçlü, bir delici okun var.','Select arrows with 1 / 2 / 3 or the buttons. Each round grants one split and one piercing arrow.'],
 ['İki turu kazan. İki kişilik modda sırayla aynı cihazdan ateş et.','Win two rounds. In two-player mode, take turns using the same device.']
 ],
 onlineHelp:[
 ['SEN yazan okçu senin. Parlayan çerçeve sıranın kimde olduğunu gösterir. İki tur kazanan düelloyu alır.','Control the archer marked YOU. The lit frame shows whose turn it is. First to win two rounds takes the duel.'],
 ['Okçunun önünde basılı tut. Uzaklaştıkça güç artar. Atmak için bırak. Klavyede ok tuşlarıyla nişan al, boşlukla at.','Hold in front of your archer, drag farther for more power and release. Or use the arrows to aim and Space to fire.'],
 ['Rüzgârı takip et. Baş isabeti iki, gövde bir can götürür. Düğmelerle veya 1–3 ile ok seç. Her tur bir üçlü ve bir delici okun var.','Watch the wind. Head hits cost two hearts, body hits one. Choose arrows with buttons or 1–3. You get one split and one piercing shot each round.']
 ],
 modes:[['Çırak','Apprentice'],['Usta','Master'],['İki kişi','2 players']],duo:true,accent:'#96f5bb',
 create(a,mode){
 let c=a.ctx;const {w,h,t}=a,{hypot,cos,sin,PI,abs,max,min,atan2,round,floor}=Math;
 const clamp=(x,l,u)=>max(l,min(u,x)), rad=PI/180,tau=PI*2;
 let seed=3951;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const net=a.net,duo=mode===2,hard=mode===1;
 const names=net?[0,1].map(i=>i===net.seat?t('SEN','YOU'):t('RAKİP','RIVAL')):[duo?t('OYUNCU 1','PLAYER 1'):t('İZCİ','SCOUT'),duo?t('OYUNCU 2','PLAYER 2'):hard?t('USTA','MASTER'):t('ÇIRAK','APPRENTICE')];
 const mint='#8bf5bc',gold='#ffda83',ink='#102935',red='#fc6556';
 function path(...p){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])}
 function poly(k,...p){path(...p);c.closePath();c.fillStyle=k;c.fill()}
 function stroke(k,d,...p){path(...p);c.strokeStyle=k;c.lineWidth=d;c.stroke()}
 function box(x,y,b,d,k){c.fillStyle=k;c.fillRect(x,y,b,d)}
 function panel(x,y,b,d,r,k){c.beginPath();c.roundRect(x,y,b,d,r);c.fillStyle=k;c.fill()}
 function circ(x,y,r,k){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=k;c.fill()}
 function text(str,x,y,size=20,color='#fff',align='center'){c.fillStyle=color;c.font='bold '+size+'px Arial,sans-serif';c.textAlign=align;c.fillText(str,x,y)}
 function gradient(y,to,...colors){const g=c.createLinearGradient(0,y,0,to);colors.forEach((q,i)=>g.addColorStop(i/(colors.length-1),q));return g}
 function glow(x,y,r,k){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,k);g.addColorStop(1,k.slice(0,7)+'00');box(x-r,y-r,2*r,2*r,g)
 }
 const palette=[
 ['#469387','#c1dac3','#feeab0','#ffe498','#81b7a7','#50918b','#2d6468','#143d4c','#0a253a','#d1e775','#5ba769'],
 ['#755690','#d98790','#ffd787','#ffc286','#d09a8e','#856482','#404669','#282f57','#191634','#ffc465','#ca674f'],
 ['#071935','#124376','#5da0aa','#b5e6e0','#4890aa','#326888','#254765','#102744','#0c1835','#97e2be','#33ad99']
 ];
 let bg,stones,roundNo=0,turn=0,shots=0,marks=0,damage=0,wind=0,state='intro',wait=1,time=0,drag=null,notice='',noticeT=0,shake=0,victor=-1,aimed=false;
 let arrows=[],particles=[],dust=[],fallen=[],cpuAngle=0,cpuPower=0,cpuTarget;
 const fighters=[0,1].map(n=>({n,x:126+n*708,y:0,face:n?-1:1,color:n?gold:mint,rounds:0,hit:0}));
 const turnOf=()=>fighters[turn],enemy=()=>fighters[1-turn],human=()=>net?turn===net.seat:duo||turn===0;
 // Both devices integrate the same fixed time steps. Wind must not depend on
 // how often either device draws the background or spawns particles.
 let weather=net?.seed>>>0,serial=0,unacked=null,queued=null,lastRemote=-1,retry=0,sightTimer=0,sentAim='',sight=null;
 function windRandom(){
  if(!net)return rand();
  weather=(Math.imul(weather,1664525)+1013904223)>>>0;
  return weather/4294967296
 }
 function parameters(op){
  const {angle,speed,type}=turnOf();
  return {op,match:net.seed,seq:serial,angle,speed,type}
 }
 function acknowledge(seq){net.send({op:'ack',match:net.seed,seq})}
 function receive(m){
  if(!net||!m||m.match!==net.seed||!Number.isSafeInteger(m.seq)||m.seq<0||state==='over')return;
  if(m.op==='ack'){
   if(unacked?.seq===m.seq)unacked=null;
   return
  }
  if(m.op!=='sight'&&m.op!=='volley')return;
  if(m.seq===lastRemote&&m.op==='volley'){acknowledge(m.seq);return}
  if(m.seq!==serial||!Number.isFinite(m.angle)||m.angle<-.17||m.angle>1.25||
    !Number.isFinite(m.speed)||m.speed<410||m.speed>790||!Number.isInteger(m.type)||m.type<0||m.type>2)return;
  if(state!=='aim'){
   if(m.op==='volley'&&!queued)queued=m;
   return
  }
  const f=turnOf();if(human()||!f.ammo[m.type])return;
  if(m.op==='sight'){sight=m;f.type=m.type;return}
  sight=null;f.angle=m.angle;f.speed=m.speed;f.type=m.type;
  if(m.op==='volley'){
   lastRemote=m.seq;fire();acknowledge(m.seq)
  }
 }
 function resumeNet(){drag=null;sentAim='';retry=sightTimer=0}
 // The guide and released arrow share the same nock and tip as the drawn bow.
 const pivot=p=>({x:p.x,y:p.y-54});
 const launchPoint=(p,angle)=>({x:p.x+p.face*45*cos(angle),y:p.y-54-45*sin(angle)});
 const hood=[-24,-57,-31,-61,-25,-78,-15,-94,2,-101,16,-95,25,-78,20,-59,9,-51];
 const cliff=[-5,0,221,0,229,18,199,54,175,132,137,162,123,610,-5,610];
 const outline=(w,h)=>[-2,8,8,-3,w-7,-3,w+2,8,w+2,h-12,w*.47,h+6,-2,h-10];
 const shape=(p,x,y,side=1)=>p.map((n,i)=>i%2?y+n:x+side*n);
 // Sweep the tip against visible edges, even at steep angles or on a corner.
 function crossing(b,points){
  const dx=b.x-b.px,dy=b.y-b.py;
  let best=Infinity;
  for(let i=0,j=points.length-2;i<points.length;j=i,i+=2){
   const x=points[i],y=points[i+1],u=points[j]-x,v=points[j+1]-y;
   const det=dx*v-dy*u;if(!det)continue;
   const r=((x-b.px)*v-(y-b.py)*u)/det;
   if(r<0||r>1||r>=best)continue;
   const s=((x-b.px)*dy-(y-b.py)*dx)/det;
   if(s>=0&&s<=1)best=r
  }
  if(!Number.isFinite(best))return false;
  b.x=b.px+dx*best;b.y=b.py+dy*best;return true
 }
 function pine(x,y,d,k){
  const b=d*(.13+rand()*.1);
  box(x-d*.013,y-d,d*.026,d,k);
  for(let j=0;j<10;j++){
   let top=y-d+j*d*.085,edge=b*(.16+j*.095);
   poly(k,x,top,x-edge,top+d*.218,x-edge*.53,top+d*.2,x,top+d*.23,x+edge*.42,top+d*.204,x+edge,top+d*(.17+rand()*.05))
  }
 }
 function background(){
  bg=document.createElement('canvas');bg.width=w*1.5;bg.height=h*1.5;c=bg.getContext('2d');c.scale(1.5,1.5);const p=palette[roundNo];box(0,0,w,h,gradient(0,370,p[0],p[1],p[2]));
  const sun=roundNo===1?602:379;
  glow(sun,150,250,p[3]);circ(sun,150,52,roundNo===2?'#dbfaff':'#fff5c5');
  if(roundNo===2){for(let i=0;i<180;i++)circ(rand()*960,rand()*230,rand()*1.7,'#aef4ffff')}
  for(let j=0;j<7;j++){
   poly('#fff9b512',sun-10+j*22,90,60+j*111,490,146+j*100,500,sun+11+j*23,86)
  }
  for(let j=0;j<130;j++){const x=rand()*960,y=rand()*260;panel(x,y,rand()*146+2,rand()*8,7,'#ffefcf28')}
  for(let n=0;n<4;n++){
   const layer=p[n+4],height=172+n*67;
   const line=x=>height+sin(x/80+n*2)*32+sin(x/37-n)*18+sin(x/203+1+n*.9)*26+sin(x/13+n)*7;
   c.beginPath();c.moveTo(0,620);
   for(let x=0;x<=967;x+=6)c.lineTo(x,line(x)+rand()*8);
   c.lineTo(970,620);c.fillStyle=layer;c.fill();
   for(let x=0;x<970;x+=1+rand()*10){
    const y=line(x),d=rand()*(5+n*21)+7;
    if(n>0)pine(x,y+10,d,layer);
    if(n===0&&rand()<.1)poly('#ffe3ae33',x,y,x+12,y+12,x+44,y+113,x-6,y+36)
   }
   if(n<3)box(0,height-40,960,239,gradient(height-40,height+195,p[1]+'00',p[2]+'c9'))
  }
  for(let n=0;n<2;n++){
   const x=n?650:288,top=n?375:340;
   poly(p[6],x-20,top,x+27,top,x+66,620,x-100,620);
   for(let j=0;j<12;j++)box(x+rand()*38-22,top,1+rand()*7,270,gradient(top,580,p[2]+'bb','#b4fff033'))
  }
  box(0,380,960,220,gradient(380,600,p[1]+'00',p[1]+'dd'));
  for(let j=0;j<62;j++)pine(rand()*970,650,116+rand()*132,p[7]+'aa');
  for(let j=0;j<55;j++)pine(rand()*970,690,129+rand()*88,p[8]);
  for(const hero of fighters){
   const face=hero.face;c.save();if(face<0){c.translate(960,0);c.scale(-1,1)}
   const y=hero.y;
   for(let j=0;j<7;j++)pine(-35+j*12,y+36,235+rand()*154,p[7]);
   poly(p[8],...hero.cliff);
   for(let j=0;j<8;j++){
    const x=15+j*26,d=38+rand()*140;
    poly(j%2?p[7]:p[6],x-30,y+4,x+13,y+7,x+9,y+d*.22,x-8,y+d*.66,x-42,y+d,x-18,y+35)
   }
   for(let j=0;j<70;j++)circ(rand()*211,y+rand()*17,rand()*12,p[8]);
   poly(p[10],0,y+4,210,y-4,231,y+2,220,y+14,190,y+13,116,y+19,0,y+14);
   for(let j=0;j<86;j++){
    const x=rand()*229;
    stroke(p[10],1+rand()*4,x,y+7,x+rand()*13,y-rand()*16);
    if(j%4===0)stroke(p[10],1+rand()*4,x,y+7,x+rand()*4,y+rand()*52)
   }
   for(let j=0;j<125;j++){
    let x=rand()*225;circ(x,y+rand()*10,rand()*4+1,p[j%3===0?9:10]);
    if(j%8===0)stroke(p[9],1,x,y,x+3,y-rand()*14)
   }
   c.restore()
  }
  c=a.ctx
 }
 function newRound(){
  const heights=[[394,394],[330,423],[431,347]][roundNo];
  for(const f of fighters){
   const y=heights[f.n];
   Object.assign(f,{y,cliff:shape(cliff,f.n?w:0,y,f.face),release:0,
    hood:shape(hood,f.x,y,f.face),
    body:shape([-13,-56,16,-55,17,-24,25,-1,25,2,-15,2],f.x,y,f.face),hp:3,angle:(f.n?31:35)*rad,speed:598,ammo:[Infinity,1,1],type:0,hit:0,drop:0});
  }
  bg=null;turn=roundNo%2;shots=0;state='intro';wait=1.1;drag=null;arrows=[];particles=[];fallen=[];damage=0;
  stones=([[ [468,292,62,117] ],[ [361,312,50,124],[593,226,46,90] ],[ [310,246,45,74],[473,316,61,121],[667,228,51,79] ]][roundNo]).map(([x,y,w,h])=>({x:x-w/2,y,w,h,hp:2,flash:0,outline:shape(outline(w,h),x-w/2,y)}));
  dust=Array.from({length:64},()=>({x:rand()*w,y:55+rand()*500,z:rand(),o:rand()*tau}));wind=0
 }
 newRound();
 const gravity=425;
 function launch(f,angle,speed){
  const b=launchPoint(f,angle);
  const vx=f.face*cos(angle)*speed,vy=-sin(angle)*speed;
  return {x:b.x,y:b.y,vx:net?round(vx*1e6)/1e6:vx,vy:net?round(vy*1e6)/1e6:vy,type:f.type,tail:[],life:0,pierce:f.type===2,clear:null}
 }
 function step(b,d){
  b.px=b.x;b.py=b.y;
  b.x+=b.vx*d+.5*wind*d*d;b.y+=b.vy*d+.5*gravity*d*d;b.vx+=wind*d;b.vy+=gravity*d;b.life+=d
 }
 function intersect(b){
  const f=enemy();
  if(min(b.x,b.px)<f.x+33&&max(b.x,b.px)>f.x-33){
   if(crossing(b,f.hood))return 'head';
   if(crossing(b,f.body))return 'body'
  }
  for(const rock of stones)if(rock.hp&&rock!==b.clear&&max(b.x,b.px)>=rock.x-2&&min(b.x,b.px)<=rock.x+rock.w+2){
   if(crossing(b,rock.outline)){
    if(b.pierce){b.pierce=false;b.clear=rock;return 'break'}
    return rock
   }
  }
  if(fighters.some(hero=>max(b.y,b.py)>=hero.y&&crossing(b,hero.cliff)))return 'ground';
  if(b.x<-20||b.x>980||b.y>620||b.life>5)return 'lost';
  return null
 }
 // Search launch velocity against gravity and crosswind, then add imperfect aim.
 function plan(){
  const f=turnOf(),target=enemy();
  f.type=f.ammo[1]&&shots>=2?1:f.ammo[2]&&shots>=3?2:0;
  let best=-Infinity,res;
  for(let time=1.02;time<2.6;time+=.04){
   let angle=.6,speed;
   for(let i=0;i<3;i++){
    const b=launchPoint(f,angle);
    const vx=(target.x-b.x-.5*wind*time*time)/time;
    const vy=(target.y-62-b.y-.5*gravity*time*time)/time;
    angle=atan2(-vy,abs(vx));speed=hypot(vx,vy)
   }
   if(speed>790||speed<412||angle<-.18||angle>1.25)continue;
   const q=launch(f,angle,speed);let val=0;
   for(let j=0;j<370;j++){
    step(q,.01);let hit=intersect(q);
    if(hit&&hit!=='break'){
     val=(hit==='head'||hit==='body'?100:hit==='lost'||hit==='ground'?0:30)-abs(angle-.67)*18-Math.max(0,angle-.85)*11+rand()*12;break
    }
   }
   if(val>best){best=val;res={speed,angle}}
  }
  if(!res)res={speed:600,angle:.62};
  let err=hard?.115:.205;
  cpuTarget={angle:res.angle+(rand()-.5)*err,speed:res.speed+(rand()-.5)*(hard?37:83)};
  cpuAngle=f.angle;cpuPower=f.speed
 }
 function beginTurn(){
  state='aim';noticeT=0;aimed=false;damage=0;drag=null;
  wind=shots===0&&roundNo===0?0:round((windRandom()-.5)*(116+roundNo*17));
  turnOf().type=0;
  if(net){
   sentAim='';sightTimer=0;sight=null;
   if(human())a.sfx('bell',1.2);
   const next=queued;queued=null;if(next)receive(next)
  }else if(!human()){plan();wait=1.45}
 }
 function fire(){
  if(state!=='aim')return;
  const f=turnOf();
  if(net){
   const packet=human()?parameters('volley'):null;
   serial++;
   if(packet){unacked=packet;retry=.85;net.send(packet)}
  }
  for(let d of (f.type===1?[-.06,0,.06]:[0]))arrows.push(launch(f,f.angle+d,f.speed));
  f.release=.31;f.ammo[f.type]--;state='flight';shots++;drag=null;a.sfx('swish',f.type===2?.71:1.19)
 }
 function burst(x,y,color,n){
  for(let i=0;i<n;i++)particles.push({x,y,vx:rand()*300-150,vy:rand()*-280,l:.22+rand()*.46,r:2+rand()*5,color})
 }
 function hit(b,object){
  if(object==='head'||object==='body'){
   if(damage)return;
   damage=object==='head'?2:1;
   if(human()&&turn===0)marks+=damage;
   const f=enemy();f.hp=max(0,f.hp-damage);f.hit=.43;shake=.24;
   burst(b.x,b.y,gold,22);a.sfx('hit',damage===2?.78:1.05);
   notice=damage===2?t('TAM İSABET  −2','BULLSEYE  −2'):t('İSABET  −1','HIT  −1');noticeT=.89
  }else if(object==='break'||typeof object==='object'){
   const r=object==='break'?b.clear:object;r.flash=.27;r.hp=object==='break'?0:r.hp-1;
   burst(b.x,b.y,mint,r.hp?7:23);a.sfx('hit',r.hp?1.5:.7);
   if(!r.hp){notice=t('KAYA KIRILDI','ROCK SHATTERED');noticeT=.78;shake=.13}
  }
  if((object==='ground'||typeof object==='object'&&object.hp)&&b.x<960&&b.x>0&&b.y<579){
   fallen=fallen.filter(v=>(!v.stone||v.stone.hp)&&hypot(v.x-b.x,v.y-b.y)>14).slice(-23);
   fallen.push({x:b.x,y:b.y,angle:atan2(b.vy,b.vx),stone:typeof object==='object'?object:null});
   if(object==='ground'){burst(b.x,b.y,'#f4cb72',6);a.sfx('step')}
  }
 }
 function update(dt){
  if(!a.reducedMotion)time+=dt;
  noticeT-=dt;shake-=dt;
  for(const r of stones)r.flash=max(0,r.flash-dt);
  if(unacked&&(retry-=dt)<=0){retry=.85;net.send(unacked)}
  for(const f of fighters){f.release=max(0,f.release-dt);f.hit-=dt;if(!f.hp)f.drop=min(1,f.drop+dt*2)}
  if(!a.reducedMotion)for(const mote of dust){
   mote.x+=(wind*.32+cos(mote.o+time*1.5)*8)*dt;mote.y+=(10*mote.z+3)*dt;
   if(mote.y>550)mote.y=50;if(mote.x<-5)mote.x=965;if(mote.x>966)mote.x=-4
  }
  for(let j=particles.length-1;j>=0;j--){
   const v=particles[j];v.x+=v.vx*dt;v.y+=v.vy*dt;v.vy+=460*dt;v.l-=dt;if(v.l<=0)particles.splice(j,1)
  }
  if(state==='intro'){if((wait-=dt)<=0)beginTurn();return}
  if(state==='aim'){
   if(!human()){
    if(net){
     if(sight&&sight.seq===serial){
      const f=turnOf(),k=1-Math.exp(-dt*22);
      f.angle+=(sight.angle-f.angle)*k;f.speed+=(sight.speed-f.speed)*k
     }
     return
    }
    wait-=dt;const k=clamp(1-wait/.98,0,1),f=turnOf();
    f.angle=cpuAngle+(cpuTarget.angle-cpuAngle)*k;f.speed=cpuPower+(cpuTarget.speed-cpuPower)*k;
    if(wait<=0)fire();return
   }
   const f=turnOf(),keys=a.keys;
   const up=Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')),right=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
   if(up||right){aimed=true;f.angle=clamp(f.angle+up*dt*.47,-.17,1.25);f.speed=clamp(f.speed+right*dt*152,410,790)}
   if(net&&(sightTimer-=dt)<=0){
    const aim=[Math.round(f.angle*100),Math.round(f.speed/4),f.type].join('/');
    if(aim!==sentAim){sentAim=aim;sightTimer=.18;net.send(parameters('sight'))}
   }
   return
  }
  if(state==='flight'){
   for(let j=arrows.length-1;j>=0;j--){
    const b=arrows[j];b.tail.push([b.x,b.y]);if(b.tail.length>22)b.tail.shift();
    step(b,dt);const k=intersect(b);if(k){hit(b,k);if(k!=='break')arrows.splice(j,1)}
   }
   if(!arrows.length){
    state='settle';wait=enemy().hp?.84:1.2;
    if(!enemy().hp){turnOf().rounds++;victor=turn}
   }
   return
  }
  if(state==='settle'&&(wait-=dt)<=0){
   if(unacked)return;
   if(enemy().hp){turn=1-turn;beginTurn();return}
   if(fighters[victor].rounds===2){
    state='over';
    const wins=Number(a.load('wins'+mode,0))+(victor===0?1:0);if(!duo)a.save('wins'+mode,wins);
    const won=net?victor===net.seat:duo||victor===0;
    const title=net?(won?t('Düello senin!','Duel won!'):t('Rakibin kazandı','Rival wins')):names[victor]+t(' KAZANDI',' WINS');
    const result={won,title,text:net?names[0]+'  '+fighters[0].rounds+' — '+fighters[1].rounds+'  '+names[1]:fighters[0].rounds+'  —  '+fighters[1].rounds+(duo?'':t('  •  Galibiyet ','  •  Wins ')+wins)};
    if(!duo)result.score=marks*100+(victor===0?(hard?800:400):0);
    a.end(result)
   }else{roundNo++;newRound();a.sfx('bell')}
  }
 }
 function choose(index){
  const f=turnOf();if(f.ammo[index]>0){f.type=index;a.sfx('tap',.96+index*.16)}
 }
 function key(code,down){
  if(!down||state!=='aim'||!human()||drag!==null)return;
  if(code==='Space'||code==='Enter')fire();
  else if(/^Digit[1-3]$/.test(code))choose(Number(code[5])-1)
 }
 function pointer(type,x,y,id){
  if(state!=='aim'||!human())return;
  const f=turnOf(),b=pivot(f);
  if(type==='down'&&drag===null){
   if(y>487&&x>=333&&x<627){choose(floor((x-333)/98));return}
   drag=id;aimed=true
  }
  if(drag!==id)return;
  if(type==='cancel'){drag=null;return}
  const dx=(x-b.x)*f.face,dy=b.y-y;
  if(dx>4){f.angle=clamp(atan2(dy,dx),-.17,1.25);f.speed=clamp(339+hypot(dx,dy)*1.16,410,790)}
  if(type==='up'){drag=null;if(dx>9)fire()}
 }

 function arrow(x,y,r,color,d=1){
  c.save();c.translate(x,y);c.rotate(r);c.scale(d,d);
  stroke('#372539',4,-46,0,-3,0);stroke('#ffe4ab',2,-46,0,-3,0);
  poly(color,-45,0,-51,-5,-42,-5,-34,0,-42,5,-51,5);
  poly(color,2,0,-11,-5,-9,0,-11,5);
  c.restore()
 }
 function scout(f){
  const amber=f.n===1,k=amber?'#bd4d26':'#196054',lit=amber?'#ffa958':'#56bd86';
  const acting=turn===f.n&&state==='aim',release=a.reducedMotion?0:f.release/.31;
  const ease=release*release*(3-2*release),angle=acting?-f.angle:-.26+(.26-f.angle)*ease;
  const pull=acting?(f.speed-410)/380:0,strokeColor=amber?'#592238':'#072839';
  c.save();c.translate(f.x+f.face*(a.reducedMotion?0:max(0,f.hit)*cos(time*70)*17-4*sin(PI*release)),f.y);
  c.scale(f.face,1);c.rotate(-f.drop*1.08);c.lineCap='round';
  c.fillStyle='#0b15267a';c.beginPath();c.ellipse(0,4,34,6,0,0,tau);c.fill();
  // Boots, cloak, scarf and the articulated drawing arm.
  stroke(ink,12,-4,-25,-10,-3,-5,-3);stroke(ink,12,8,-23,15,-2,21,-2);
  stroke('#926344',5,-13,-12,-6,-11);stroke('#926344',5,10,-12,17,-13);
  c.translate(0,acting?0:sin(time*3+f.n)*1.35*(1-ease));
  poly(ink,-7,-63,-36,-17,-17,-24,-14,-15,19,-24,8,-58);
  poly(k,-8,-58,-31,-22,-9,-31,12,-34,6,-56);
  panel(-14,-58,31,36,10,strokeColor);
  poly(lit,-10,-52,-4,-43,13,-30,17,-50);
  panel(-14,-35,31,8,3,'#82482c');box(4,-35,9,8,gold);
  const scarf=amber?'#7cdbfa':red,fly=sin(time*6+f.n)*(4+abs(wind)*.04);
  poly(scarf,-6,-61,-37,-59+fly,-55,-68-fly,-70,-61+fly,-49,-59-fly,-33,-49+fly,-5,-52);
  stroke('#ffedc88c',1.5,-11,-59,-37,-56+fly,-54,-65-fly);
  poly(strokeColor,...hood);
  poly(k,-26,-62,-20,-82,-14,-92,3,-98,16,-92,21,-77,18,-60,-3,-53);
  poly(lit,-18,-81,-9,-92,4,-96,15,-90,19,-79,6,-84);
  poly(ink,-14,-72,-4,-80,21,-78,23,-68,16,-58,-2,-55,-15,-62);
  panel(-14,-69,34,10,5,'#081e2e');
  if(f.hit>0||!f.hp){stroke('#fff',2,-4,-66,0,-69,4,-66);stroke('#fff',2,11,-66,14,-69,17,-66)}
  else{panel(-3,-73,5,9,2.5,f.color);panel(12,-73,5,9,2.5,f.color)}
  poly(scarf,-17,-59,14,-56,11,-48,-13,-50);
  stroke('#f5d575',2,-8,-92,-20,-111);poly(f.color,-22,-113,-20,-102,-12,-99,-11,-107);
  c.translate(0,-54);c.rotate(angle);
  stroke(strokeColor,11,4,4,27,3);stroke(k,8,7,1,27,1);
  const reach=acting?36:26+10*ease,grip=acting?8-pull*17:reach-16+ease*6*sin(28*release);
  stroke('#fbedc9',1.4,reach-16,-38,grip,0,reach-16,38);
  c.beginPath();c.moveTo(reach-16,-38);c.quadraticCurveTo(reach+13,-1,reach-16,38);c.strokeStyle='#51293b';c.lineWidth=6;c.stroke();
  c.strokeStyle=gold;c.lineWidth=3;c.stroke();
  for(let j of [-1,1])circ(reach-16,j*38,3,f.color);
  circ(reach-1,2,6,'#a6784f');
  if(acting||release>0){
   if(acting)arrow(45,0,0,[gold,mint,'#9ae2fe'][f.type],(45-grip)/43);
   stroke(strokeColor,11,-13,6,grip-3,3);circ(grip-1,2,6,'#c48c5c')
  }
  c.restore()
 }
 function stone(r){
  const {x,y,w:b,h:d}=r;
  if(!r.hp)return;
  c.save();c.translate(x,y);
  poly('#142f44',...outline(b,d));
  poly('#366575',0,9,10,0,b-9,0,b,9,b-8,d-20,b*.5,d-4,3,d-16);
  poly('#204353',b-12,4,b,10,b,d-15,b*.48,d+1,b*.51,d-15,b-10,d*.4);
  poly('#94b0a1',0,9,9,-1,b-8,0,b-2,6,8,7,3,d-16);
  stroke('#5c857c',2,6,10,b*.45,15,b-9,10);
  c.translate(b/2,d*.43);
  glow(0,0,30+sin(time*3+x)*5,'#62ffc988');
  if(r.flash>0&&!a.reducedMotion){
   c.globalAlpha=r.flash*3;
   c.beginPath();c.arc(0,0,10+(.27-r.flash)*95,0,tau);c.lineWidth=3;c.strokeStyle='#fff4b7';c.stroke();
   c.globalAlpha=1
  }
  stroke(mint,2.7,-13,0,0,-20,13,0,0,20,-13,0);poly(mint,-4,1,0,-9,5,1,0,8);
  if(r.hp===1){stroke(ink,5,-b*.5,-17,-1,-1,-13,12,0,21,b*.49,27);stroke('#fcd899',1,-b*.5,-18,-1,-2,-13,11,0,20,b*.49,26)}
  c.restore();for(let j=0;j<3;j++)circ(x+b*.28+j*b*.19,y+d+10+7*sin(time*2+j),2.5,mint)
 }
 function guide(){
  const f=turnOf(),b=launch(f,f.angle,f.speed),color=f.color;
  c.save();c.translate(f.x,f.y-54);c.scale(f.face,1);
  c.lineWidth=2;c.beginPath();c.arc(0,0,85,-1.25,.17);c.strokeStyle='#091f33aa';c.stroke();
  c.beginPath();c.arc(0,0,85,-f.angle,.17);c.strokeStyle='#ffffcf';c.lineWidth=4;c.stroke();
  if(human()&&drag!==null){
   let r=(f.speed-339)/1.16;
   c.rotate(-f.angle);circ(r,0,18,'#102935aa');circ(r,0,10,color);circ(r,0,5,ink);
   stroke('#fff9',1,r-25,0,r+25,0);stroke('#fff9',1,r,-25,r,25)
  }
  c.restore();
  if(!human()&&!net)return;
  const length=mode===0?1.22:hard?.51:.76;
  for(let j=1;j<=250;j++){
   step(b,.01);
   const hit=intersect(b);
   if(hit&&hit!=='break')break;
   if(abs(b.x-f.x)>length*708)break;
   if(j%4===0){
    circ(b.x,b.y,3.9,'#13304477');circ(b.x,b.y,2.55,'#fffcd9')
   }
  }
 }
 function drawHud(){
  const f=turnOf(),color=f.color;
  for(const hero of fighters){
   const x=hero.n?696:18;
   panel(x,16,246,78,19,turn===hero.n?hero.color:'#1930479c');
   panel(x+3,19,240,72,16,'#102b37f5');
   text(names[hero.n],x+17,47,20,hero.color,'left');
   for(let j=0;j<3;j++){
    let px=x+29+j*34,k=hero.hp>j?'#ff7772':'#36505e';
    circ(px-5,66,7,k);circ(px+5,66,7,k);poly(k,px-12,67,px,80,px+12,67)
   }
   for(let j=0;j<2;j++){
    let px=x+182+j*33;poly(hero.rounds>j?gold:'#4c717b',px,43,px+11,56,px,69,px-11,56)
   }
  }
  panel(350,16,260,49,21,'#0e2735db');
  text((roundNo+1)+' / 3',402,48,19,'#fff');
  if(abs(wind)<3)text(t('DURGUN','CALM'),526,48,17,mint);
  else{
   const sign=wind<0?-1:1;
   stroke(gold,3,471,41,521,41);const tip=496+sign*25;
   poly(gold,tip,32,tip+sign*11,41,tip,50);
   text(String(abs(wind)),564,48,22,gold)
  }
  if(state==='aim'){
   panel(72,503,220,73,16,'#112839eb');
   text(round(f.angle/rad)+'°',125,550,32,color);
   text(t('GÜÇ','POWER')+'  '+round(f.speed/7.9)+'%',218,534,17,'#fff');
   panel(171,545,95,8,4,'#54727d');panel(171,545,95*f.speed/790,8,4,color);
   for(let j=0;j<3;j++){
    const x=382+j*98,k=!f.ammo[j]?'#65808c':f.type===j?color:'#e3f4ec';
    panel(x-42,496,84,85,19,'#122835e9');
    if(f.type===j){c.beginPath();c.roundRect(x-42,496,84,85,19);c.strokeStyle=color;c.lineWidth=3;c.stroke()}
    if(j===1)for(const theta of [-.4,0,.4])arrow(x+19,525+theta*32,theta,k,.83);
    else{
     if(j===2)poly('#65bfad',x,505,x+9,524,x,542,x-9,524);
     arrow(x+24,523,0,k)
    }
    text([t('Düz','Basic'),t('Üçlü','Split'),t('Delici','Pierce')][j],x,568,17,k)
   }
   panel(670,503,222,73,16,'#112839eb');
   text(net&&human()?t('SIRA SENDE','YOUR TURN'):names[turn],781,533,19,color);
   text(!human()?t('Nişan alıyor…','Aiming…'):drag!==null?t('Bırak ve at','Release to fire'):aimed&&!a.touch?t('Boşluk ile at','Space to fire'):t('Basılı tut ve nişan al','Hold to aim'),781,558,17,'#fff')
  }else if(unacked&&state==='settle'&&wait<=0){
   panel(300,503,360,55,16,'#112839eb');text(t('Atış eşitleniyor…','Syncing shot…'),480,537,19,gold)
  }
  if(state==='intro'||noticeT>0){
   const str=state==='intro'?t('TUR ','ROUND ')+(roundNo+1):notice;
   panel(338,110,284,52,19,'#112839ed');text(str,480,144,22,gold)
  }
 }
 function draw(){
  if(!bg)background();c.drawImage(bg,0,0,w,h);
  c.save();c.translate(a.reducedMotion?0:max(0,shake)*14*cos(time*161),0);
  // Waterfall highlights drift down the distant cliffs.
  for(const [x,y] of [[288,340],[650,375]])for(let j=0;j<14;j++){
   const u=x-17+j*2.6,v=y+(time*(97+j*2)+j*67)%224;
   stroke('#dfffff59',1.4,u,v,u,v+7+j%5*3)
  }
  for(let k=0;k<5;k++){
   const x=(time*23+200+k*38)%1080-60,y=145+sin(k)*27+sin(time)*5;
   stroke('#23435388',2,x-8,y+3*sin(time*5+k),x,y+5,x+8,y+3*sin(time*5+k))
  }
  for(let m of dust){
   c.save();c.translate(m.x,m.y);c.rotate(m.o+time*1.3);
   c.fillStyle=roundNo===1?'#ffbf52ca':'#ffecaaac';c.beginPath();c.ellipse(0,0,2+m.z*4,1.5,0,0,tau);c.fill();c.restore()
  }
  for(const k of stones)stone(k);
  for(const b of fallen)if(!b.stone||b.stone.hp)arrow(b.x,b.y,b.angle,'#e2cb89');
  for(const f of fighters)scout(f);
  if(state==='aim')guide();
  for(const b of arrows){
   let color=[gold,mint,'#7df4ff'][b.type];
   for(let j=1;j<b.tail.length;j++){
    c.globalAlpha=j/b.tail.length*.84;stroke(color,j*.23,...b.tail[j-1],...b.tail[j])
   }
   c.globalAlpha=1;glow(b.x,b.y,32,color+'ba');arrow(b.x,b.y,atan2(b.vy,b.vx),color);
   if(b.y<-5)poly(color,b.x,76,b.x-8,89,b.x+8,89)
  }
  for(let v of particles){
   c.globalAlpha=min(1,v.l*6);c.save();c.translate(v.x,v.y);c.rotate(v.vx*.1+time*5);
   poly(v.color,-v.r,0,0,-v.r*.5,v.r,0,0,v.r*.5);c.restore()
  }
  c.globalAlpha=1;
  c.restore();drawHud()
 }
 if(net)return {update,draw,pointer,key,receive,resumeNet};
 return {update,draw,pointer,key}
 }
});
})();
