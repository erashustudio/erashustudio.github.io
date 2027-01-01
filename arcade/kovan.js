(() => {
'use strict';
Arcade.register({
 id:'kovan', w:680,h:850,title:['Bal Muhafızı','Honey Guard'], genre:['Hayatta kalma','Survival'], accent:'#ffc948',
 pitch:['Çayırı saran eşek arılarına karşı uç. Her dalgada yeni bir güç seç ve kraliçeyi alt et.','Fly against the swarm. Evolve between waves and take down the hornet queen.'],
 help:[
 ['Parmağını veya fareyi sürükle. Klavyede WASD ya da yön tuşlarıyla uç. Bal topun en yakın hedefe ateş eder.','Drag anywhere or fly with WASD or arrows. Your honey cannon fires at the nearest target.'],
 ['Pembe atışlardan kaç. Boşlukla veya sağ alttaki şimşekle ileri atıl. Atılırken hasar almazsın.','Dodge pink shots. Press Space or tap the bolt to dash through danger without getting hurt.'],
 ['Altın polenleri topla. Her 12 polen bir kalbi yeniler. Dalgaların arasında bir güç seç.','Catch gold pollen. Every 12 grains mend one heart. Pick a power between waves.'],
 ['Altıncı dalgada kraliçeyi yen. Sonsuz modda her altı dalgada daha güçlü döner.','Defeat the queen on wave six. In Endless she returns stronger every six waves.']
 ],
 modes:[['Kovan seferi','Hive run'],['Sonsuz','Endless']],
 create(a,mode){
 const {w:W,h:H,ctx:c,t,sfx,reducedMotion}=a,pi=Math.PI,tau=pi*2,cos=Math.cos,sin=Math.sin,dist=Math.hypot,rand=Math.random,
  clamp=(n,x,y)=>Math.max(x,Math.min(n,y)), y0=104,y1=776,ink='#311a35',gold='#ffbd30',cream='#fffae0';
 let time=0,wave=1,score=0,grains=0,age=0,next=0,phase='ready',timer=0,kills=0,kick=0,
  direction=null,boss=null,shots=[],foes=[],dust=[],drops=[],drones=[],choices=[],sel=0,saved=a.load(mode?'long':'campaign',0);
 const bee={x:340,y:459,hp:5,max:5,lx:1,ly:0,aim:0,delay:0,dash:0,cool:0,hurt:0,xv:0,yv:0};
 const perks=[
  [t('Çifte iğne','Split shots'),t('İki yan atış ekler','Adds two side shots'),'#ffac3e',2],
  [t('Hızlı kanat','Swift wings'),t('Atış hızı +%35','Fire rate +35%'),'#80eaf8',3],
  [t('Bekçi','Sentinel'),t('Çevrende bir arı döner','An ally circles you'),'#a6ee70',3],
  [t('Çiçek tozu','Pollen rush'),t('Poleni uzaktan çek','Longer pollen pull'),'#ff96b2',2],
  [t('Arı sütü','Royal jelly'),t('Bir kalp ekle ve iyileş','Extra heart and heal'),'#ffd15c',3],
  [t('Kehribar','Amber shot'),t('Atış hasarı +%50','Shot damage +50%'),'#ff9270',3],
  [t('Fırtına','Gale'),t('Daha sık ileri atıl','Recharge dash faster'),'#dcacff',2]
 ];
 const power=perks.map(()=>0),names=[t('İlk uçuş','First flight'),t('Dikenli konuklar','Thorn patrol'),t('Mor baskın','Purple raid'),t('Hızlı kanatlar','Fast wings'),t('Son savunma','Last stand'),t('Kraliçe','The queen')];
 const field=document.createElement('canvas');field.width=1020;field.height=1275;
 function ellipse(g,x,y,rx,ry,col,angle=0,edge=null,lw=2){
  g.beginPath();g.ellipse(x,y,Math.abs(rx),Math.abs(ry),angle,0,tau);g.fillStyle=col;g.fill();
  if(edge){g.strokeStyle=edge;g.lineWidth=lw;g.stroke()}
 }
 function disc(x,y,r,col,edge,lw){ellipse(c,x,y,r,r,col,0,edge,lw)}
 function line(points,col,lw=2,closed=false){
  c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  if(closed){c.closePath();c.fillStyle=col;c.fill()}else {c.lineWidth=lw;c.strokeStyle=col;c.stroke()}
 }
 function rect(x,y,w,h,r,col,edge=null){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke()}
 }
 function label(str,x,y,size,col=cream,align='center',max=640){
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.font='900 '+size+'px Inter,Arial,sans-serif';c.fillText(str,x,y,max)
 }
 function meadow(){
  const g=field.getContext('2d');g.scale(1.5,1.5);let seed=806;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  let bg=g.createRadialGradient(255,280,4,346,420,507);
  bg.addColorStop(0,'#80b947');bg.addColorStop(.6,'#3e9752');bg.addColorStop(1,'#14535a');g.fillStyle=bg;g.fillRect(0,0,W,H);
  for(let i=0;i<550;i++){
   let x=r()*W,y=r()*H;g.fillStyle=i%2?'#c6f36c12':'#13575715';
   ellipse(g,x,y,r()*27,4+r()*12,g.fillStyle,r()*pi)
  }
  for(let i=0;i<590;i++){
   let x=r()*W,y=r()*H,s=2+r()*6;
   ellipse(g,x,y,s*1.6,s*.45,'#bafa8b32',-.7);ellipse(g,x+5,y+2,s,s*.44,'#074b5532',-1.1)
  }
  g.globalAlpha=.13;
  for(let i=0;i<6;i++){
   const x=i*164-200;g.beginPath();g.moveTo(x,0);g.lineTo(x+73,0);g.lineTo(x+480,H);g.lineTo(x+310,H);g.fillStyle='#ffef97';g.fill()
  }
  g.globalAlpha=1;
  for(let i=0;i<360;i++){
   let x=r()*W,y=r()*H,s=14+r()*34;
   if(i%2)x=r()<.5?r()*24:W-r()*24;else y=r()<.5?50+r()*45:H-30-r()*44;
   let q=r()*tau;
   ellipse(g,x+1,y+5,s,.48*s,'#133e4344',q);
   ellipse(g,x,y,s,.45*s,['#24664c','#277d55','#62a836','#498e3c','#9fc740'][i%5],q,'#214d3b50',2);
   ellipse(g,x,y,s*.91,1.4,'#def77c65',q);
  }
  const petals=[];
  for(let i=0;i<123;i++){
   let x=r()*W,y=80+r()*700,s=3+r()*6;
   if(i<55){s=10+r()*24;if(i%2)x=r()<.5?r()*10:W-r()*13;else y=r()<.5?75+r()*15:789-r()*12}
   if(petals.some(o=>dist(o.x-x,o.y-y)<(o.s+s)*1.15))continue;
   petals.push({x,y,s});
   const hue=['#ffc64c','#ff85ad','#fffaf2','#ffab50','#eac6ff'][i%5];
   ellipse(g,x,y+s*.2,s,s,'#073f4140');
   for(let k=0;k<8;k++){let q=k*tau/8;ellipse(g,x+cos(q)*s*.62,y+sin(q)*s*.62,s*.51,s*.26,hue,q,'#82453253',1)}
   ellipse(g,x,y,s*.42,s*.42,'#d87b18');ellipse(g,x,y-s*.11,s*.35,s*.31,'#ffdf54');
  }
 }
 meadow();
 function burst(x,y,color,n=8,v=100){
  for(let i=0;i<n;i++){const ang=rand()*tau,vel=(.35+rand())*v;dust.push({x,y,color,vx:cos(ang)*vel,vy:sin(ang)*vel,life:.24+rand()*.32,r:2+rand()*4})}
 }
 function bug(x,y,ang,k,size=1,flash=false){
  const hero=k===-1,queen=k===4;
  let hue=hero?gold:['#d484fb','#ff728e','#6396ff','#f96745','#bd72ef'][k];
  c.save();c.translate(x,y);
  ellipse(c,1,14*size,size*23,size*10,'#0a324535');
  ellipse(c,1,13*size,size*15,size*6,'#09284038');
  c.scale(size,size);c.rotate(ang);
  const flap=reducedMotion?0:sin(time*(queen?23:43)+k*1.9);
  for(let j of [-1,1]){
   c.save();c.scale(1,j);c.translate(-2,8);c.rotate(flap*.28);
   ellipse(c,-12,4,10,4,'#daefffba',-.43);
   ellipse(c,-6,9,14,6+flap*2.4,hero?'#e4feffdf':'#faeaffbf',-1.05,'#fff9',1.6);
   line([0,0,-6,10,-11,15],'#5891b490',1.1);
   line([-6,10,-5,17],'#fff9',1.2);c.restore()
  }
  if(hero){
   const ripple=reducedMotion?0:sin(time*19)*4;
   line([-5,-5,-31,-9+ripple,-40,-5+ripple,-35,0,-42,5,-14,5],'#e83635',0,true);
   line([-7,-3,-33,-6+ripple],'#ff9160',1.8)
  }
  line([-27,0,-15,6,-15,-6],ink,0,true);
  ellipse(c,-6,0,15,12,hue,0,ink,2.8);
  ellipse(c,-8,-5,9,4,'#fff5');
  ellipse(c,-7,6,9,4,'#74273735');
  for(let j of [-1,1])ellipse(c,-10+j*4,0,2.3,j>0?11:9,ink);
  if(k===2)for(let j of [-1,1])line([-16,j*8,-6,j*18,-5,j*9],ink,0,true);
  if(hero){rect(9,-6,23,12,4,'#e89725',ink);rect(23,-7,7,14,2,'#ffe584',ink)}
  for(let j of [-1,1]){
   line([9,j*9,14,j*17,20,j*19],ink,1.8);disc(20,j*19,2.5,ink);
  }
  disc(6,0,14,hero?'#ffd363':hue,ink,2.6);
  ellipse(c,4,-8,7,3,'#fffbef72',-.37);
  ellipse(c,2,7,6,3,'#5216452b',.37);
  if(hero){ellipse(c,5,-6,9,5,'#fff1ad',.2);rect(-2,-13,5,26,2,'#843526')}
  for(let j of [-1,1]){
   ellipse(c,12,j*6,hero?6.6:5.1,hero?7.1:3.5,hero?'#15878c':'#321941',hero?0:-j*.5,ink,1.8);
   ellipse(c,14,j*6-1,hero?2.5:1.6,hero?3:1.7,hero?'#bcffff':'#fff8c0')
  }
  if(queen){
   line([-4,-12,-17,-20,-15,-6,-25,0,-15,6,-17,20,-4,12],gold,0,true);
   line([-6,-11,-16,-17,-13,-5,-23,0,-13,5,-16,17,-6,11],cream,1.5);
   disc(-13,0,4,'#ed4186',cream,1);disc(-14,-1,1.5,'#fff')
  }
  if(flash)disc(0,0,18,'#fff9');
  c.restore()
 }
 function make(k){
  const side=rand()*4|0,z=[1,1.2,1.25,.9,2.65][k],r=[14,17,21,13,44][k];
  let x=side<=1?(side?W+22:-22):rand()*W,y=side<=1?y0+rand()*(y1-y0):(side===2?y0-25:y1+25);
  if(k===4){x=340;y=y0-35}
  if(dist(bee.x-x,bee.y-y)<166){x=W-x;y=H-y}
  const hp=[2,3,6,1,143][k]*(1+Math.floor((wave-1)/6)*.48);
  const unit={x,y,k,z,r,body:21*z,hp,max:hp,clock:rand()*3,fire:1.5+rand(),blink:0,angle:0,ram:0,guard:0};
  foes.push(unit);if(k===4)boss=unit
 }
 function beginWave(){
  age=0;next=.52;phase='flight';timer=0;boss=null;bee.hurt=1.35;
  bee.cool=bee.dash=bee.xv=bee.yv=bee.delay=0;
  if(wave%6===0)make(4)
 }
 function choose(i){
  if(phase!=='bonus'||timer<.26||!choices[i])return;
  const j=choices[i].idx;power[j]++;if(j===4){bee.max++;bee.hp=bee.max}
  if(j===2)drones.push({x:bee.x,y:bee.y});
  sfx('score');wave++;bee.x=340;bee.y=442;phase='wait';timer=0;direction=null
 }
 function between(){
  score+=wave*55;shots=[];foes=[];boss=null;direction=null;
  for(const o of drops)collect(o);drops=[];
  if(wave%6===0&&!mode){phase='victory';sfx('win')}
  else{
   phase='bonus';sel=0;choices=perks.map((p,idx)=>({idx,p,n:rand()})).filter(item=>power[item.idx]<item.p[3]).sort((a,b)=>a.n-b.n).slice(0,3);
   if(!choices.length){bee.hp=bee.max;wave++;phase='wait'}
   sfx('bell')
  }
  timer=0
 }
 function collect(o){grains++;score+=5;
  if(grains%12===0){bee.hp=Math.min(bee.max,bee.hp+1);burst(bee.x,bee.y,'#9bffb0',18,123);sfx('bell',1.2)}
 }
 function hurt(){
  if(bee.hurt>0||bee.dash>0||phase!=='flight')return;
  bee.hp--;bee.hurt=1.15;kick=10;sfx('hit');burst(bee.x,bee.y,'#ff7253',11,137);
  if(bee.hp<=0){phase='defeat';timer=0;burst(bee.x,bee.y,gold,38,230);sfx('boom')}
 }
 function hit(o,n){
  if(o.hp<=0)return;
  o.hp-=n;o.blink=.095;
  if(o.hp>0)return;
  score+=[15,25,35,18,500][o.k];kills++;sfx('pop',.71+rand()*.4);burst(o.x,o.y,o.k===4?'#ffe884':'#ffddff',o.k===4?75:10,o.k===4?290:115);
  drops.push({x:clamp(o.x,25,W-25),y:clamp(o.y,y0,y1),u:time,cd:9});
  if(o.k===4){kick=12;sfx('boom')}
 }
 function shoot(x,y,ang,speed,bad,amount=1){
  shots.push({x,y,vx:cos(ang)*speed,vy:sin(ang)*speed,bad,amount,life:bad?5:1.38})
 }
 const dashCD=()=>2.25-.53*power[6];
 function dash(){
  if(phase!=='flight'||bee.cool>0)return;
  bee.dash=.18;bee.cool=dashCD();bee.dx=bee.lx;bee.dy=bee.ly;sfx('swish');burst(bee.x,bee.y,'#79efff',13)
 }
 // Wings and trails are decorative. Separate solid bodies after movement so
 // several hornets cannot stack at one target. A dash may intentionally pass
 // through a unit, but the next normal frame resolves contact immediately.
 function separate(){
  for(let pass=0;pass<6;pass++){
   let moved=false;
   for(let i=0;i<foes.length;i++){
    const o=foes[i];if(o.hp<=0)continue;
    for(let j=0;j<i;j++){
     const b=foes[j],limit=o.body+b.body+2,dx=o.x-b.x,dy=o.y-b.y;
     if(b.hp<=0||dx*dx+dy*dy>=limit*limit)continue;
     const d=dist(dx,dy),sx=d?dx/d:1,sy=d?dy/d:0;
     const gap=limit-d,share=b.k===4?1:o.k===4?0:.5;
     o.x+=sx*gap*share;o.y+=sy*gap*share;
     b.x-=sx*gap*(1-share);b.y-=sy*gap*(1-share);
     moved=true
    }
   }
   if(!bee.dash)for(const o of foes){
    const dx=o.x-bee.x,dy=o.y-bee.y,r=o.body+26;
    if(o.hp<=0||dx*dx+dy*dy>=r*r)continue;
    const d=dist(dx,dy);
    o.x=bee.x+(d?dx/d:1)*r;o.y=bee.y+(d?dy/d:0)*r;
    moved=true
   }
   if(!moved)break
  }
 }
 function update(dt){
  time+=dt;timer+=dt;kick=Math.max(0,kick-55*dt);
  for(const p of dust){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.987;p.vy*=.987}dust=dust.filter(p=>p.life>0);
  if(phase==='ready'||phase==='bonus')return;
  if(phase==='wait'){if(timer>.8)beginWave();return}
  if(phase==='victory'||phase==='defeat'){
   if(timer>.85){
    const won=phase==='victory';phase='end';
    a.save(mode?'long':'campaign',Math.max(saved,score));
    a.end({won,score,title:won?t('Kovan kurtuldu!','Hive saved!'):t('Kanatlar yoruldu','Wings at rest'),
     text:t(wave+'. dalga · '+kills+' rakip · '+grains+' polen','Wave '+wave+' · '+kills+' enemies · '+grains+' pollen')})
   }
   return
  }
  if(phase!=='flight')return;
  age+=dt;bee.cool=Math.max(0,bee.cool-dt);bee.dash=Math.max(0,bee.dash-dt);bee.hurt-=dt;bee.delay-=dt;
  let dx=(a.keys.has('KeyD')||a.keys.has('ArrowRight')?1:0)-(a.keys.has('KeyA')||a.keys.has('ArrowLeft')?1:0);
  let dy=(a.keys.has('KeyS')||a.keys.has('ArrowDown')?1:0)-(a.keys.has('KeyW')||a.keys.has('ArrowUp')?1:0);
  if(direction){dx=(direction.x-direction.sx)/44;dy=(direction.y-direction.sy)/44}
  const mag=dist(dx,dy);if(mag>.11){bee.lx=dx/mag;bee.ly=dy/mag}else{dx=dy=0}
  bee.xv+=(dx/Math.max(1,mag)*233-bee.xv)*dt*17;
  bee.yv+=(dy/Math.max(1,mag)*233-bee.yv)*dt*17;
  bee.x=clamp(bee.x+dt*(bee.dash?bee.dx*810:bee.xv),42,W-42);
  bee.y=clamp(bee.y+dt*(bee.dash?bee.dy*810:bee.yv),y0+22,y1-35);
  if(bee.dash&&rand()<.55)burst(bee.x,bee.y,'#b8fffb',1,40);
  next-=dt;
  const final=wave%6===0,strong=Math.floor((wave-1)/6),waveNo=1+(wave-1)%6;
  if(next<=0&&foes.length<56&&(final||age<15)){
   let k=rand(),n=final?0:waveNo===1?0:waveNo>=4&&k<.21?3:waveNo>=3&&k>.81?2:k>.46?1:0;
   make(n);next=final?2.45:Math.max(.23,1.025-waveNo*.13-strong*.09)*(.78+rand()*.36)
  }
  for(let i=0;i<drones.length;i++){
   let q=i*tau/drones.length+time*2.9;
   drones[i].x=bee.x+cos(q)*73;drones[i].y=bee.y+sin(q)*73
  }
  let near=null,min=1e9;
  for(const o of foes){
   o.clock+=dt;o.fire-=dt;o.blink-=dt;o.guard-=dt;o.ram-=dt;
   let x=bee.x-o.x,y=bee.y-o.y,d=dist(x,y);
   let angle=Math.atan2(y,x);if(o.ram<0)o.angle=angle;
   let speed=([74,65,47,132,32][o.k]+Math.min(74,wave*3))*dt;
   if(o.k===4){
    let target=340+sin(age*.88)*215;
    o.x+=(target-o.x)*dt*1.95;o.y+=(219+cos(age*1.6)*39-o.y)*dt*2;
    if(o.fire<0){
     const n=o.hp<o.max*.5?12:9;
     for(let i=0;i<n;i++)shoot(o.x,o.y,angle+i*tau/n,154+Math.min(65,strong*18),true);
     o.fire=o.hp<o.max*.5?1.12:1.69;sfx('alert',.63)
    }
   }else{
    if(o.k===1){
     if(d<288&&d>165)speed=0;else if(d<=165)speed*=-.67;
     if(o.fire<=0){shoot(o.x,o.y,angle,208,true);o.fire=2.8+rand()*.7;sfx('laser',.7)}
    }
    if(o.k===3&&o.fire<=0){o.ram=.5;o.fire=2.4}
    if(o.ram>0)speed*=2.25;
    let q=o.angle+(o.k===0?sin(o.clock*6)*.36:0);
    o.x+=cos(q)*speed;o.y+=sin(q)*speed;
    if(o.k===1){o.x=clamp(o.x,19,W-19);o.y=clamp(o.y,y0,y1-12)}
   }
   if(dist(o.x-bee.x,o.y-bee.y)<o.body+26){
    if(bee.dash&&o.guard<=0){hit(o,5);o.guard=.27}else hurt()
   }
   if(o.guard<=0&&drones.some(dr=>dist(o.x-dr.x,o.y-dr.y)<o.r+13)){hit(o,2.5);o.guard=.22;sfx('tap')}
  }
  if(phase!=='flight')return;
  separate();
  for(const o of foes){
   const d=dist(o.x-bee.x,o.y-bee.y);if(o.hp>0&&d<min){near=o;min=d}
  }
  if(near){
   let angle=Math.atan2(near.y-bee.y,near.x-bee.x);
   const turn=angle-bee.aim;
   bee.aim+=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-dt*24));
   if(bee.delay<=0){
    bee.aim=angle;
    for(let i=-power[0];i<=power[0];i++)shoot(bee.x+cos(angle)*24,bee.y+sin(angle)*24,angle+i*.173,565,false,(1+power[5]*.5)*(i?.7:1));
    bee.delay=.237/(1+power[1]*.35);sfx('step',1.56+rand()*.22)
   }
  }
  for(const s of shots){
   s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;
   if(s.bad){if(dist(bee.x-s.x,bee.y-s.y)<19){hurt();s.life=-1}}
   else for(const o of foes){
    if(o.hp>0&&dist(o.x-s.x,o.y-s.y)<o.r+7){s.life=-1;hit(o,s.amount);break}
   }
  }
  if(phase!=='flight')return;
  shots=shots.filter(s=>s.life>0&&s.x>-30&&s.x<W+30&&s.y>59&&s.y<809);foes=foes.filter(o=>o.hp>0);
  drops=drops.filter(o=>{
   o.cd-=dt;const d=dist(o.x-bee.x,o.y-bee.y);
   if(d<24){collect(o);sfx('coin',.78+grains%12*.024);return false}
   if(d<115+power[3]*115){o.x+=(bee.x-o.x)*dt*415/d;o.y+=(bee.y-o.y)*dt*415/d}
   return o.cd>0
  });
  if((final&&boss&&boss.hp<=0)||(!final&&age>15&&(!foes.length||age>19)))between()
 }
 function heart(x,y,f){
  c.save();c.translate(x,y);c.fillStyle=f?'#ff625e':'#604558';c.beginPath();c.moveTo(0,10);c.bezierCurveTo(-26,-5,-6,-17,0,-6);c.bezierCurveTo(6,-17,26,-5,0,10);c.fill();if(f)disc(-5,-5,2,'#ffcdb9');c.restore()
 }
 function bolt(x,y,s,col){c.save();c.translate(x,y);c.scale(s,s);line([-1,-21,-15,3,-2,3,-6,21,16,-6,3,-6,8,-21],col,0,true);c.restore()}
 function pollen(x,y,r){const points=[];for(let j=0;j<6;j++)points.push(x+cos(j*pi/3)*r,y+sin(j*pi/3)*r);line(points,'#ffb516',0,true);disc(x,y,r*.65,'#ffe553');disc(x-r*.2,y-r*.25,r*.26,cream)}
 function draw(){
  c.drawImage(field,0,0,W,H);c.lineJoin='round';c.lineCap='round';
  c.save();
  c.beginPath();c.rect(0,80,W,703);c.clip();
  if(kick&&!reducedMotion)c.translate(sin(time*100)*kick,cos(time*74)*kick);
  if(!reducedMotion)for(let n=0;n<32;n++)disc((n*232.5+time*(n%6+3))%W,110+(n*137%623)+sin(time+n*45)*17,1.5+n%3,'#fff3a85f');
  for(const p of dust){c.globalAlpha=clamp(p.life*3,0,1);disc(p.x,p.y,p.r,p.color)}c.globalAlpha=1;
  for(const d of drops){c.globalAlpha=clamp(d.cd,.1,1);disc(d.x,d.y,15,'#fffc6666');pollen(d.x,d.y,9+sin(time*7+d.u)*1.2)}c.globalAlpha=1;
  for(const o of foes)if(o.k===3&&o.fire<.52&&o.ram<=0){
   const dx=cos(o.angle),dy=sin(o.angle);
   for(let j=30;j<166;j+=18)line([o.x+dx*j,o.y+dy*j,o.x+dx*(j+8),o.y+dy*(j+8)],'#ff5179',4)
  }
  for(const o of foes){
   bug(o.x,o.y,o.angle,o.k,o.z,o.blink>0);
   if(o.k===2&&o.hp<o.max){rect(o.x-18,o.y-31,36,5,2,ink);rect(o.x-18,o.y-31,36*o.hp/o.max,5,2,'#ff8ec7')}
  }
  for(const shot of shots){
   const {x,y,vx,vy,bad}=shot;
   line([x-vx*.033,y-vy*.033,x,y],bad?'#c62086':'#e8800d',10);disc(x,y,bad?8:6,bad?'#ff498e':'#ffe047',bad?'#651742':'#a8530a',1.8);disc(x,y,bad?3.9:3,cream)
  }
  if(phase!=='defeat'&&phase!=='wait'&&phase!=='bonus'){
   if(drones.length)disc(bee.x,bee.y,73,'#ffcc1710','#fffb9b88',1.5);
   for(const d of drones)bug(d.x,d.y,Math.atan2(d.y-bee.y,d.x-bee.x)+pi/2,-1,.52);
   if(bee.hurt>0||bee.dash)disc(bee.x,bee.y,38+2*sin(time*12),'#abffff3f','#dbfcffcf',3);
   if(bee.dash&&!reducedMotion){
    const n=sin(bee.dash/.18*pi);
    c.save();c.translate(bee.x,bee.y);c.rotate(Math.atan2(bee.dy,bee.dx));
    for(let i=-2;i<=2;i++)line([-15,i*10,-25-n*(90-26*Math.abs(i)),i*10],'#cbfffacc',5-Math.abs(i));
    c.restore()
   }
   bug(bee.x,bee.y+(reducedMotion?0:sin(time*7)*2),bee.aim,-1,1.3,!reducedMotion&&bee.hurt>.5&&sin(time*36)>0)
  }
  c.restore();
  rect(0,-14,680,94,21,'#1e2333f5');rect(0,783,680,101,18,'#1b2432f5');
  for(let i=0;i<bee.max;i++)heart(27+i*26,30,i<bee.hp);
  pollen(26,59,10);label((grains%12)+' / 12',43,59,17,'#fff49f','left');
  label(t('DALGA ','WAVE ')+wave+(mode?'':' / 6'),340,30,23);label(names[(wave-1)%6],340,58,17,'#c2e8d0');
  label(String(score).padStart(6,'0'),654,29,25,'#ffdb67','right');
  label(t('REKOR ','BEST ')+Math.max(score,saved),654,58,15,'#ffdcac','right');
  if(phase==='flight'){
   let n=boss?boss.hp/boss.max:clamp(1-age/15,0,1);
   rect(0,76,680,7,3,'#24193399');rect(0,76,Math.max(0,680*n),7,3,boss?'#fd5ca2':gold)
  }
  if(direction){
   const {x,y,sx,sy}=direction,d=Math.max(1,dist(x-sx,y-sy)/45);
   c.save();c.beginPath();c.rect(0,83,W,700);c.clip();
   disc(sx,sy,61,'#2b233265','#fff9',3);disc(sx+(x-sx)/d,sy+(y-sy)/d,28,'#fff6',cream,2);c.restore()
  }
  label(a.touch?t('Sürükle ve uç','Drag to fly'):t('WASD  /  Yön tuşları','WASD  /  Arrows'),26,817,20,cream,'left');
  label(a.touch?t('Atıl','Dash'):t('Boşluk','Space'),541,817,20,'#ffe089','right');
  rect(563,789,96,54,24,bee.cool?'#614054':gold,'#fff0bc');
  if(bee.cool){
   rect(579,831,64*(1-bee.cool/dashCD()),4,2,gold);label(bee.cool.toFixed(1),611,812,20)
  }else bolt(611,816,.96,ink);
  if(phase==='ready'){
   for(let i=0;i<6;i++){
    const x=143+i%3*197,y=(i<3?208:666)+(reducedMotion?0:sin(i+time*3)*7);
    bug(x,y,Math.atan2(443-y,340-x),i%4,1.12)
   }
   rect(102,281,476,105,31,'#231b30ee','#ffe295');
   label(t('Çayır devriyesi','Meadow patrol'),340,319,35,'#ffde76');
   label(t('Dalgalar boyunca hayatta kal','Survive the incoming swarm'),340,357,21);
   rect(78,527,524,62,24,gold,ink);
   label(a.touch?t('Uçmak için sürükle','Drag to take flight'):t('Yön tuşlarıyla başla veya sürükle','Move or drag to begin'),340,558,23,ink)
  }
  if(phase==='wait'){
   rect(170,372,340,110,29,'#211933ea');label(t('DALGA ','WAVE ')+wave,340,406,24,gold);label(names[(wave-1)%6],340,446,28)
  }
  if(phase==='bonus'){
   rect(0,0,W,H,0,'#111426b8');
   label(t('Dalga tamamlandı!','Wave complete!'),340,169,40,'#fff0b0');
   label(t('Yeni bir güç seç','Choose your next power'),340,216,23);
   for(let i=0;i<choices.length;i++){
    const {p,idx}=choices[i],y=270+i*135;
    rect(62,y,556,115,23,i===sel?'#342740':'#201e34',i===sel?'#fff8af':'#a99eb7');
    disc(129,y+57,39,p[2]);if(idx===4)heart(129,y+57,true);else if(idx===2)bug(129,y+57,-.36,-1,1);else if(idx===3)pollen(129,y+57,25);else if(idx===1||idx===6)bolt(129,y+57,1.3,ink);else for(let j=0;j<3;j++)disc(113+15*j,y+57+(j-1)*(idx===5?-8:6),5+j*1.8,cream,ink,1.5);
    label(p[0],196,y+40,27,p[2],'left',309);label(p[1],196,y+78,20,cream,'left',325);
    rect(544,y+35,43,43,12,'#fff2');label(i+1,565,y+57,21)
   }
   label(t('Her dalga yeni bir şans','Each wave is a new chance'),340,709,18,'#ffe8ba')
  }
 }
 function pointer(type,x,y,id){
  if(type==='down'){
   if(phase==='bonus'){const i=Math.floor((y-270)/135);if(x>62&&x<618&&y>=270&&(y-270)%135<115)choose(i);return}
   if(phase==='ready')beginWave();
   if(x>551&&y>=775){dash();return}
   if(!direction)direction={id,sx:x,sy:y,x,y}
  }else if(direction?.id===id){
   if(type==='move'){
    direction.x=x;direction.y=y;
    let dx=x-direction.sx,dy=y-direction.sy,r=dist(dx,dy);if(r>85){direction.sx=x-dx*85/r;direction.sy=y-dy*85/r}
   }else direction=null
  }
 }
 function key(code,down){
  if(!down)return;
  if(phase==='bonus'){
   if(code.startsWith('Digit'))choose(Number(code[5])-1);
   if(code==='ArrowDown'||code==='ArrowUp')sel=(sel+(code==='ArrowUp'?-1:1)+choices.length)%choices.length;
   if(code==='Enter'||code==='Space')choose(sel);return
  }
  if(phase==='ready'&&/^(Key[WASD]|Arrow.+|Space|Enter)$/.test(code))beginWave();
  if(code==='Space')dash()
 }
 return {update,draw,pointer,key}
 }
})
})();
