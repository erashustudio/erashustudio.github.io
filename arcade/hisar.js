(() => {
'use strict';
const maps=[
 {name:['Baharköy','Spring Vale'],palette:['#8aba5d','#66a652','#407f4f','#25564b','#427e44','#60a650','#a1ca58','#d6e671','#ffef99'],
 route:[[-38,181],[199,181],[278,228],[278,325],[182,373],[102,447],[102,567],[240,625],[374,593],[459,517],[459,356],[418,263],[470,179],[599,179],[642,273],[596,378],[596,565]],
 pads:[[178,274],[361,212],[275,452],[187,523],[357,510],[529,354],[495,573],[539,249]]},
 {name:['Kehribar Sırtı','Amber Ridge'],palette:['#e9b763','#bd803d','#a56038','#6d3f39','#af4e36','#dc6830','#f29e33','#ffcd55','#fff0b1'],
 route:[[58,41],[58,365],[136,450],[300,449],[371,390],[371,216],[279,163],[207,214],[207,297],[314,314],[536,314],[631,382],[632,528],[520,602],[299,602],[117,580]],
 pads:[[144,345],[133,198],[285,243],[279,375],[228,522],[447,240],[510,416],[516,516]]},
 {name:['Buz Kıyısı','Frost Harbor'],palette:['#cee2ef','#95c1d6','#598fb3','#3d5371','#315984','#42809e','#6cabb6','#a7dfdd','#fafff9'],
 route:[[760,265],[563,265],[484,182],[312,182],[255,248],[269,390],[330,455],[498,455],[586,489],[602,572],[475,636],[181,636],[113,565],[113,333],[67,259]],
 pads:[[602,353],[472,283],[365,341],[175,246],[181,420],[285,544],[493,548],[189,519]]},
 {name:['Akşam Geçidi','Dusk Pass'],palette:['#8784b8','#71669d','#514778','#302e59','#544483','#905aaf','#ad79c2','#f6a7c4','#ffe0ab'],
 route:[[133,722],[133,523],[217,449],[475,449],[582,527],[542,610],[385,608],[326,504],[326,261],[414,180],[585,184],[630,278],[522,340],[231,340],[146,283],[109,252]],
 pads:[[219,543],[417,525],[510,546],[423,396],[201,393],[243,252],[426,267],[525,255]]}
];
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),TAU=2*Math.PI;
const minCost=[60,105,85];
const themes=['#ffad4a','#ff7261','#69eaff'];
function smooth(nodes){
 const route=[];let len=0;
 const push=(x,y)=>{const prev=route[route.length-1];if(prev)len+=distance(prev,{x,y});route.push({x,y,len})};
 push(...nodes[0]);
 for(let i=1;i<nodes.length-1;i++){
   let prev=nodes[i-1],p=nodes[i],next=nodes[i+1];
   let a=[(prev[0]+p[0])/2,(prev[1]+p[1])/2],b=[(next[0]+p[0])/2,(next[1]+p[1])/2];
   for(let j=0;j<=10;j++){
     const z=j/10,k=1-z;
     push(...[0,1].map(q=>a[q]*k*k+2*z*k*p[q]+z*z*b[q]))
   }
 }
 push(...nodes[nodes.length-1]);return route
}
function along(path,d){
 let i=1,j=path.length-1;
 while(i<j){let k=(i+j)>>1;if(path[k].len<d)i=k+1;else j=k}
 const a=path[i-1],b=path[i],t=Math.min(1,(d-a.len)/(b.len-a.len||1));return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,dir:b.x<a.x?-1:1}
}
// Keep the footprint tied to each sprite. Reserve enough room in each
// loop for the leading unit to leave, even when the rear is frozen.
const mobScale=[.91,.74,1.09,.91,1.45];
const radius=type=>Math.ceil(mobScale[type]*(type===2||type===4?30:26));
function crossings(road){
 const turns=[];
 for(let i=1;i<road.length;i++){
   const a=road[i-1],b=road[i],dx=b.x-a.x,dy=b.y-a.y;
   for(let j=i+2;j<road.length;j++){
     const p=road[j-1],q=road[j],x=q.x-p.x,y=q.y-p.y,k=dx*y-dy*x;
     if(!k)continue;
     const u=((p.x-a.x)*y-(p.y-a.y)*x)/k,v=((p.x-a.x)*dy-(p.y-a.y)*dx)/k;
     if(u>=0&&u<1&&v>=0&&v<1)turns.push([a.len+(b.len-a.len)*u,p.len+(q.len-p.len)*v])
   }
 }
 return turns
}
const enemyData=[
 // health, speed, reward, gate damage
 [52,76,9,1],[31,129,6,1],[155,56,15,2],[78,85,13,1],[890,44,80,7]
];
const scripts=['0000000','00111110001','20020111020','311110003111103','22030222031111','11111321111132203','020320400011112'];
const range=(type,level)=>[152,135,133][type]+(level-1)*17;
const cost=(type,level)=>Math.round(minCost[type]*(level===0?1:level===1?1.16:1.82));
const damage=(type,level)=>[[14,23,36],[34,56,91],[9,17,28]][type][level-1];
const wait=(type,level)=>[.59,1.85,1.08][type]*[1,.9,.78][level-1];
Arcade.register({
 id:'hisar',w:720,h:890,title:['Son Hisar','Last Bastion'],genre:['Kule savunma','Tower defense'],accent:'#ffce62',
 pitch:['Dört diyarda kuleler kur, büyünle orduları durdur ve hisarını boynuzlu deve karşı koru.','Build and upgrade towers across four realms. Hold the gate against the horned ogre.'],
 modes:[['Sefer','Campaign'],['Sonsuz nöbet','Endless']],
 help:[
 ['Boş bir arsaya dokun, kuleni seç. Okçu hızlı, top alan etkili, buz düşmanı yavaşlatır.','Tap a vacant plot, then pick a tower. Arrows are fast, cannons splash and frost slows.'],
 ['Hazırsan dalgayı çağır. Altın için düşmanları yen. Kuleye dokunup yükselt veya bedelin %75’ine sat.','Send the wave. Defeats earn gold. Tap towers to upgrade them or sell for 75%.'],
 ['Yıldırımı seçip yola dokun. Muhafızlar yakındakileri iyileştirir, dev kapına 7 hasar verir.','Select lightning and tap the road. Wards heal nearby enemies. The ogre deals 7 gate damage.'],
 ['Dört haritada yedişer dalga var. Sonsuz nöbette her yedi dalgada ordu güçlenir.','Survive seven waves per map. In Endless, waves grow stronger every seven rounds.']
 ],
 create(a,mode){
 let {ctx:c,w,h,t}=a;
 const names=[t('Okçu','Archer'),t('Top','Cannon'),t('Buz','Frost')],perks=[t('Hızlı atış','Rapid fire'),t('Alan hasarı','Splash'),t('Yavaşlatır','Slow')];
 const mobNames=[t('Akıncı','Raider'),t('Koşucu','Runner'),t('Zırhlı','Heavy'),t('Şifacı','Healer'),t('Dev','Ogre')];
 const saved=a.load('badges',[]),medals=maps.map((_,i)=>saved?.[i]||0);
 let idx,map,road,gate,junctions,bg,towers,mobs,shots,fx,life,gold,wave,turn,pace,deck,spawn,focus,magic,cooldown,tick=0,rt=0,msg='',msgtime=0,finish=0,outcome,points,snd=0,seed;
 const rnd=()=>(seed=(1664525*seed+1013904223)>>>0,seed/4294967296);
 function begin(i){
   idx=i;map=maps[i];road=smooth(map.route);junctions=crossings(road);gate=road[road.length-1];bg=null;
   towers=map.pads.map(([x,y])=>({x,y,type:-1,level:0,aim:0,cd:0,spent:0,kick:0,rise:0}));
   mobs=[];shots=[];fx=[];life=12;gold=180;wave=0;turn='ready';pace=1;deck=[];spawn=0;focus=null;magic=false;cooldown=0;msgtime=0;finish=0;points=0;tick=0;
   a.save('map',idx);
 }
 begin(Math.min(3,Math.max(0,Math.floor(+a.load('map',0))||0)));
 function note(s){msg=s;msgtime=1.8}
 function send(){
   if(turn!=='ready')return;
   if(!towers.some(v=>v.level)){note(t('Önce boş bir arsaya kule kur.','Build a tower on a vacant plot first.'));a.sfx('alert');return}
   turn='battle';focus=null;magic=false;deck=scripts[wave%7].split('').map(Number);spawn=.25;wave++;a.sfx('bell',.8);msgtime=0;
 }
 function puff(x,y,k,n){
   for(let j=0;j<n;j++){let u=Math.random()*TAU,v=25+Math.random()*80;fx.push({x,y,k,u:Math.sin(u)*v,v:Math.cos(u)*v,l:.47})}
 }
 function float(x,y,text,k){fx.push({x,y,k,text,u:0,v:-37,l:.92})}
 function hit(o,q,kind){
   if(o.hp<=0)return;
   if(kind===2)o.frozen=1.6;
   const armor=o.type===2&&kind===0?.6:1;
   o.hp-=q*armor;o.flash=.1;
   if(o.hp<=0){
     const loot=enemyData[o.type][2];gold+=loot;points+=loot*3;
     float(o.x,o.y-29,'+'+loot,'#ffdc67');puff(o.x,o.y-12,'#ffde79',9);
     if(snd<=0||o.type===4){a.sfx(o.type===4?'boom':'coin',1.3);snd=.15}
   }
 }
 function upgrade(b,type){
   if(!b||b.level>=3)return;
   const pay=cost(type,b.level);
   if(gold<pay){note(t('Eksik altın','Need more gold')+'  ·  '+(pay-gold));a.sfx('alert');return}
   gold-=pay;b.type=type;b.level++;b.spent+=pay;b.rise=.32;b.cd=.18;focus=null;a.sfx('score',.8+b.level*.1);puff(b.x,b.y,themes[b.type],12)
 }
 function done(win){
   turn='finish';finish=1.22;focus=null;magic=false;outcome=win;
   if(win){
     medals[idx]=Math.max(medals[idx],life===12?3:life>6?2:1);a.save('badges',medals);
     a.save('map',Math.min(3,idx+1));puff(gate.x,gate.y-30,'#ffe26d',32)
   }else puff(gate.x,gate.y-30,'#ff7566',24)
 }
 function arrive(){
   const last=mobs.at(-1);
   if(last&&last.hp>0&&last.dist<radius(last.type)+radius(deck[0])+8)return;
   const type=deck.shift(),[hp,speed]=enemyData[type],b=Math.floor((wave-1)/7);
   const scale=(1.02+.18*idx+([.268,.35,.345,.5][idx])*((wave-1)%7))*(1+1.5*b+.7*b*b);
   const max=Math.round(hp*scale);
   mobs.push({type,max,hp:max,dist:0,...road[0],speed:speed*(1+.035*idx+.09*b),dir:1,flash:0,frozen:0,mend:2.5});
   spawn=(type===1?.47:type===4?2:.88)/(1+.03*idx)
 }
 function simulate(dt){
   if(!a.reducedMotion)tick+=dt;snd-=dt;
   for(const b of towers){b.kick=Math.max(0,b.kick-dt);b.rise=Math.max(0,b.rise-dt);b.cd=Math.max(0,b.cd-dt)}
   fx=fx.filter(p=>{p.x+=p.u*dt;p.y+=p.v*dt;if(!p.text&&!p.wave&&!p.bolt)p.v+=dt*150;p.l-=dt;return p.l>0});
   if(turn!=='battle')return;
   cooldown=Math.max(0,cooldown-dt);
   if(deck.length&&(spawn-=dt)<=0)arrive();
   let front;
   for(const o of mobs){
     if(o.hp<=0)continue;
     o.flash-=dt;o.frozen-=dt;
     let next=o.dist+o.speed*dt*(o.frozen>0?(o.type===4?.74:.48):1);
     if(front)next=Math.min(next,front.dist-radius(o.type)-radius(front.type)-8);
     if(next>o.dist){
       const pos=along(road,next);
       const waiting=junctions.some(([entry,exit])=>
         o.dist<=entry-88&&next>entry-88&&mobs.some(v=>v.hp>0&&v.dist>exit-280&&v.dist<exit+88)||
         o.dist<=exit-88&&next>exit-88&&mobs.some(v=>v.hp>0&&Math.abs(v.dist-entry)<88));
       if(!waiting){o.dist=next;Object.assign(o,pos)}
     }
     front=o;
     if(o.type===3&&(o.mend-=dt)<=0){
       o.mend=2.5;for(let v of mobs)if(v!==o&&v.hp>0&&v.hp<v.max&&distance(o,v)<112){
         v.hp=Math.min(v.max,v.hp+Math.min(60,v.max*.15));float(v.x,v.y-30,'+','#98ffbe')
       }
     }
     if(o.dist>=gate.len){
       life=Math.max(0,life-enemyData[o.type][3]);o.hp=0;a.sfx('hit',.65);
       float(gate.x,gate.y-50,'−'+enemyData[o.type][3],'#ffad95');
       if(!life){done(false);return}
     }
   }
   for(const b of towers)if(b.level&&b.cd<=0){
     const r=range(b.type,b.level);let target=null;
     for(let o of mobs)if(o.hp>0&&(!target||o.dist>target.dist)&&distance(o,b)<=r)target=o;
     if(!target)continue;
     const pivot=b.y-[36,44,55][b.type],reach=[36,40,0][b.type];
     b.aim=Math.atan2(target.y-21*mobScale[target.type]-pivot,target.x-b.x);b.kick=.16;b.cd=wait(b.type,b.level);
     const duration=.08+distance(target,b)/(b.type===1?630:970);
     shots.push({x:b.x+reach*Math.cos(b.aim),y:pivot+reach*Math.sin(b.aim),to:target,age:0,duration,type:b.type,level:b.level});
     if(snd<=0){a.sfx(['swish','hit','slide'][b.type],.86+.1*b.level);snd=.24}
   }
   shots=shots.filter(s=>{
     s.age+=dt;if(s.age<s.duration)return true;
     const o=s.to,q=damage(s.type,s.level);
     hit(o,q,s.type);
     if(!a.reducedMotion)fx.push({wave:s.type===1?65+s.level*6:s.type===2?45:16,x:o.x,y:o.y-16,k:themes[s.type],l:.28,u:0,v:0});
     if(s.type===1||s.type===2&&s.level>1){
       for(let m of mobs)if(m!==o&&distance(o,m)<(s.type===1?65+s.level*6:48))hit(m,q*.75,s.type);
       puff(o.x,o.y-12,themes[s.type],8)
     }
     return false
   });
   mobs=mobs.filter(v=>v.hp>0);
   if(!mobs.length&&!deck.length){
     if(!mode&&wave===7){done(true);return}
     turn='ready';shots=[];magic=false;gold+=35;points+=100;a.sfx('bell',1.2);note(t('Geçit güvende   +35 altın','Gate secured   +35 gold'))
   }
 }
 function update(dt){
   if(!a.reducedMotion)rt+=dt;msgtime-=dt;
   if(turn==='map'||turn==='end')return;
   if(turn==='finish'&&(finish-=dt)<=0){
     turn='end';
     const result=outcome?medals[idx]+' / 3 '+t('yıldız','stars'):t('Dalga ','Wave ')+wave;
     const report=outcome?(idx<3?t('Sırada ','Next ')+t(...maps[idx+1].name):t('Korunan hisarlar ','Bastions secured ')+medals.filter(Boolean).length+'/4'):t('Yeniden dene','Try another defense');
     a.end({won:outcome,title:outcome?t('Hisar ayakta','Gate secured'):t('Hisar düştü','Gate breached'),text:t(...map.name)+'  ·  '+result+'  ·  '+report,score:points+life*100});return
   }
   simulate(dt);if(pace===2)simulate(dt)
 }
 function pointer(type,x,y){
   if(type!=='down'||turn==='finish'||turn==='end')return;
   if(turn==='map'){
     if(y>688){turn='ready';return}
     const i=Math.floor((y-222)/104);
     if(x>90&&x<630&&i>=0&&i<4){begin(i);a.sfx('tap')}return
   }
   if(y<82){
     if(x<238&&turn==='ready'&&!wave){turn='map';a.sfx('tap')}
     else if(x>602){pace=3-pace;a.sfx('click')}
     return
   }
   if(y<685){
     if(magic){
       if(mobs.every(o=>o.hp<=0||distance({x,y},o)>=103)){note(t('Düşmana daha yakın dokun.','Tap closer to a target.'));return}
       for(let o of mobs)if(distance(o,{x,y})<103)hit(o,186+idx*20,3);
       magic=false;cooldown=17;puff(x,y,'#e8ffff',24);fx.push({bolt:true,x,y,k:'#fff',l:.32,u:0,v:0});a.sfx('boom',1.25);return
     }
     const b=towers.reduce((best,p)=>distance(p,{x,y:y+12})<distance(best,{x,y:y+12})?p:best,towers[0]);
     focus=distance(b,{x,y:y+12})<=55&&b!==focus?b:null;msgtime=0;if(focus)a.sfx('tap');return
   }
   if(y<750){if(x>612){focus=null;magic=false}return}
   if(focus){
     if(!focus.level){if(x>12&&x<708)upgrade(focus,Math.floor((x-12)/232))}
     else if(x<274){gold+=Math.floor(focus.spent*.75);focus.type=-1;focus.level=focus.spent=0;focus=null;a.sfx('coin')}
     else if(focus.level<3)upgrade(focus,focus.type);
     return
   }
   if(x<278&&turn==='battle'&&cooldown<=0){magic=!magic;a.sfx('click')}
   else if(x>=278)send()
 }
 function key(code,down){
   if(!down||turn==='end'||turn==='finish'||turn==='map')return;
   if(code==='Space'||code==='Enter')send();
   if(code==='KeyF')pointer('down',660,45);
   if(code==='KeyL'&&!focus)pointer('down',90,818);
   if(code==='Backspace'){focus=null;magic=false}
   if(/^Digit[1-8]$/.test(code)){
     let i=Number(code.slice(-1))-1;
     if(!focus)focus=towers[i];else if(!focus.level&&i<3)upgrade(focus,i);else if(focus.level&&i===0)upgrade(focus,focus.type);
   }
 }
 function rr(x,y,W,H,r,f,s,b=1.5){c.beginPath();c.roundRect(x,y,W,H,r);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=b;c.stroke()}}
 function el(x,y,rx,ry,f,s,b=1.5){c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=b;c.stroke()}}
 function poly(arr,f,s,b=1.5){
   c.beginPath();for(let j=0;j<arr.length;j+=2)c.lineTo(arr[j],arr[j+1]);if(f){c.closePath();c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=b;c.stroke()}
 }
 function label(str,x,y,sz,k='#fff5d1',align='center',max=w,outline=''){
   c.font='900 '+sz+'px "Trebuchet MS",Arial';c.textAlign=align;c.textBaseline='middle';
   if(outline){c.strokeStyle=outline;c.lineWidth=4;c.strokeText(str,x,y,max)}
   c.fillStyle=k;c.fillText(str,x,y,max)
 }
 function sky(x,y,H,...cols){let g=c.createLinearGradient(x,y,x,y+H);cols.forEach((k,i)=>g.addColorStop(i/(cols.length-1),k));return g}
 function tree(x,y,u){
   const p=map.palette;c.save();c.translate(x,y);c.scale(u,u);
   el(8,0,25,9,'#2439403b');
   rr(-4,-19,9,18,3,'#78482d');
   for(let i=0;i<3;i++){
     let m=24-5*i;poly([-m,-10,0,-47,m,-10,12,-12,9,-6,-4,-11,-11,-7],p[3]);
     poly([-m,-12,0,-48,-4,-15,-12,-10],p[5]);
     poly([-m,-12,-1,-41,-12,-14],p[6]);
     poly([-2,-14,0,-48,m,-12,11,-18,7,-13],p[4]);
     c.translate(0,-13)
   }
   poly([-14,-24,0,-48,9,-27,3,-31,-4,-24,-4,-31],p[7]);c.restore()
 }
 function bake(){
   seed=idx*91+1234;
   const saved=c,p=map.palette;
   bg=document.createElement('canvas');bg.width=w*1.5;bg.height=h*1.5;c=bg.getContext('2d');
   c.scale(1.5,1.5);c.lineCap=c.lineJoin='round';
   c.fillStyle=sky(0,54,650,p[1],p[0],p[1]);c.fillRect(0,0,w,h);
   for(let i=0;i<500;i++){
     const x=rnd()*w,y=rnd()*720;el(x,y,3+rnd()*50,2+rnd()*24,i%3?p[8]+'16':p[3]+'15')
   }
   for(let i=0;i<940;i++){
     const x=rnd()*w,y=rnd()*720,size=rnd()*7+2;
     poly([x-size,y-size*.5,x-2,y-2,x-2,y-size,x+2,y-2,x+4,y-size*.7,x+3,y+1,x,y+2],rnd()>.3?p[3]+'42':p[8]+'85');
     if(rnd()>.83)el(x,y-size,2.1,1.7,i%2?p[8]:'#ff8563')
   }
   const pts=road.flatMap(q=>[q.x,q.y]);
   for(const [width,k] of [[81,p[3]+'30'],[69,p[3]+'44'],[61,'#936337'],[57,'#e3a359'],[48,'#f3c985'],[35,'#f7d292']])poly(pts,null,k,width);
   for(let i=0;i<900;i++){
     const r=rnd()*gate.len,{x,y}=along(road,r),d=along(road,r+1),v=rnd()*52-26;
     el(x+(d.y-y)*v,y-(d.x-x)*v,1+rnd()*4,1+rnd()*2,i%2?'#9c5b2c33':'#fff7c933')
   }
   for(let i=0;i<gate.len;i+=64){
     const u=along(road,i),v=along(road,i+10);c.save();c.translate(u.x,u.y);c.rotate(Math.atan2(v.y-u.y,v.x-u.x));
     poly([-4,-7,5,0,-4,7],null,'#af743962',4);c.restore()
   }
   const roadPoints=Array.from({length:Math.ceil(gate.len/15)},(_,i)=>along(road,i*15));
   const safe=(x,y,k)=>!towers.some(b=>distance(b,{x,y})<64*k)&&!roadPoints.some(p=>distance(p,{x,y})<58*k)&&distance(gate,{x,y})>86*k;
   const forest=[];
   for(let i=0;i<340;i++){
     let x=rnd()*w,y=rnd()*690+40,u=.55+rnd()*.56;
     if(safe(x,y-23,1.1))forest.push({x,y,u})
     else if(safe(x,y,.91)){
       el(x,y,15,7,'#28353650');
       poly([x-13,y-3,x-7,y-12,x+4,y-14,x+11,y-8,x+14,y-2,x+4,y+2],'#707674','#4b554e',1);
       poly([x-13,y-3,x-7,y-12,x+4,y-14,x+6,y-7],'#c7c3ac');
     }
   }
   for(const {x,y,u} of forest.sort((l,r)=>l.y-r.y))tree(x,y,u);
   c=saved
 }
 function turret(x,y,r,k){
   c.save();c.translate(x,y);c.scale(r,r);
   rr(-23,-50,46,55,4,'#766767','#483638',3);
   rr(-22,-49,39,51,4,'#c9b396');rr(-20,-48,22,49,2,'#f8e5b7');
   for(let i=0;i<4;i++){
     let y=-40+i*11;poly([-20,y,20,y],null,'#8a68655d',2);
     for(let j=-1;j<2;j++){let d=j*14+(i%2?7:0);poly([d,y,d,y+10],null,'#9f7c6452',2)}
   }
   rr(-6,-38,11,21,5,'#463842','#c89665');rr(-4,-35,5,13,2,'#ffbd40');
   rr(-28,-61,56,17,3,'#ad8764','#583d39',3);rr(-26,-60,50,9,2,'#fde6b3');
   poly([-29,-60,-12,-79,0,-104,12,-79,29,-60],k,'#293848',3);
   poly([-29,-60,-12,-79,0,-102,-3,-61],'#ffffff55');
   poly([0,-102,12,-79,29,-60,12,-62],'#00093655');
   poly([-19,-69,18,-69],null,'#23325599',3);el(0,-103,4,4,'#ffe275');c.restore()
 }
 function castle(){
   c.save();c.translate(gate.x,gate.y);c.scale(.93,.93);
   el(0,3,78,22,'#132a3140');turret(0,-41,.94,'#337dcc');
   rr(-51,-55,102,60,4,'#e3c59d','#5d4943',4);
   for(let i=-2;i<=2;i++)rr(i*17-7,-64,14,18,2,'#ffe2b5','#8b6a54',2);
   rr(-21,-39,42,46,[21,21,1,1],'#412e31','#997453',4);
   for(let i=-2;i<=2;i++)rr(i*7-2,-31,4,34,2,'#835038');
   rr(-16,-10,32,4,1,'#b3865f');
   for(let d of [-1,1])turret(d*45,1,.74,'#366eb8');
   poly([0,-139,0,-169],null,'#70432c',4);
   poly([0,-170,39,-164+Math.sin(tick*4)*5,0,-151],'#ef5035','#8b3540',2);el(0,-169,4,4,'#ffdf75');
   c.restore()
 }
 function tower(b,icon=false){
   const {x,y,type:k,level:l}=b;
   c.save();c.translate(x,y);
   el(4,5,39,16,'#17333545');
   if(!l){
     el(0,0,34,23,'#7d5434','#765032',3);el(0,-6,34,23,'#ffdc8c','#fff4ba',3);
     el(0,-6,28,19,'#b57c44','#6c583d',2);
     if(!wave&&!towers.some(v=>v.level))el(0,-6,39+Math.sin(rt*5)*3,28+Math.sin(rt*5)*3,null,'#fff1ae',3);
     poly([-10,-7,10,-7],null,'#fff9d9',6);poly([0,-17,0,3],null,'#fff9d9',6)
   }else{
     const col=themes[k],recoil=a.reducedMotion?0:Math.sin(Math.PI*b.kick/.16);
     if(b.rise&&!a.reducedMotion){
       const phase=b.rise/.32;
       c.scale(1,1-.35*phase*phase+.14*Math.sin(phase*Math.PI));
     }
     rr(-29,-30,58,30,7,'#624433','#443035',3);rr(-26,-30,43,26,4,'#bb8b5d');rr(-21,-27,18,21,3,'#eabe7d');
     rr(-34,-36,68,17,5,'#875f4e','#432f33',3);rr(-32,-35,64,8,3,'#ffeab3');
     el(0,-36,33,13,'#916f5b','#523943',2);el(0,-37,26,10,'#594455');
     if(k===0){
       rr(-17,-60,34,25,10,'#734238','#412f32',3);rr(-14,-55,28,16,7,'#262134');
       for(let i of [-1,1])el(i*6,-47,2,4,'#ffe889');
       poly([-25,-54,-5,-76,20,-75,9,-66,24,-54],col,'#65372e',3);poly([-15,-58,-5,-74,12,-73,-6,-68],'#ffe8a1');
       c.save();c.translate(0,-36);c.rotate(b.aim);c.translate(-recoil*5,0);poly([12,-19,23,0,12,19],null,'#ffdf99',5);poly([-1,0,34,0],null,'#78362a',3);poly([26,-6,37,0,26,6],'#fff5bf');c.restore()
     }else if(k===1){
       el(0,-42,22,20,'#676577','#332938',3);el(-4,-49,14,10,'#9194a0');
       c.save();c.translate(0,-44);c.rotate(b.aim);c.translate(-recoil*9,0);
       rr(2,-10,37,20,4,'#36394a','#2a2330',3);rr(5,-8,33,5,2,'#777793');
       rr(26,-13,14,26,3,col,'#342435',2);el(39,0,4,9,'#1d1b33');
       if(recoil>.2){
         el(46,0,13*recoil,16*recoil,'#ffc34f73');
         poly([40,-6,47,-4,44,-10,43+recoil*22,0,44,10,47,4,40,6],'#ffe396');
         el(42,0,6,6,'#fffbd8')
       }
       c.restore()
     }else{
       const y=Math.sin(tick*3+b.x)*4-55;
       el(0,y,22+recoil*10,26+recoil*9,'#94edff48');
       for(let i=0;i<3;i++){
         const a=tick*2+i*TAU/3;el(24*Math.cos(a),y+10*Math.sin(a),2.5,2.5,'#e4ffff')
       }
       el(0,-38,16,7,'#4bcfff');poly([-18,y,0,y-28,18,y,0,y+18],'#2778e6','#173257',3);
       poly([-17,y,0,y-27,0,y+2],'#d1fcff');poly([0,y-27,0,y+2,17,y],col);
       poly([-17,y,0,y+2,0,y+17],'#50b9e7')
     }
     if(!icon)for(let j=0;j<l;j++)el((j-(l-1)/2)*14,-6,6,6,col,'#492c23',2)
   }
   c.restore()
 }
 function mob(o){
   c.save();c.translate(o.x,o.y);const v=mobScale[o.type];
   c.scale(o.dir*v,v);el(1,2,18,7,'#40241962');
   const k=['#499a5b','#ef7653','#74639b','#39b1b5','#ab579c'][o.type],dk='#36213c',bob=a.reducedMotion?0:Math.sin(o.dist*.21/v);
   for(let d of [-1,1])rr(d*7-5,-9+3*d*bob,11,10,4,'#523333',dk,2);
   c.translate(0,-Math.abs(bob)*3);
   rr(-13,-25,27,21,6,o.type===3?'#365091':'#7e4545',dk,2);
   rr(-14,-13,28,4,2,'#e3ad55');
   for(let d of [-1,1])poly([d*13,-22,d*25,-38,d*11,-33],k,dk,2);
   rr(-17,-42,35,27,10,o.flash>0?'#ffecd6':k,dk,2.6);
   rr(-12,-39,23,3,2,'#fff7da52');
   rr(-13,-19,25,4,2,'#39173c40');
   el(5,-25,13,8,dk);for(let d of [-1,1])el(5+d*6,-26,2,3,'#fff271');
   if(o.type===4||o.type===2){
     poly([-19,-33,-14,-45,0,-50,14,-45,19,-33],'#675570',dk,2);
     for(let d of [-1,1])poly([d*13,-40,d*23,-44,d*22,-55,d*29,-44,d*25,-36,d*16,-33],'#fff0bc',dk,2);
     rr(-18,-37,38,6,2,'#e7ba74',dk,2);
   }else if(o.type===3){
     poly([-19,-34,0,-53,20,-34],'#83f8d1','#18506a',2);
     poly([-18,-31,-22,-5],null,'#835441',4);el(-17,-36,6,7,'#83ffda','#252e46',2);
   }else if(o.type===1)poly([-16,-37,-22,-51,6,-43,16,-36],'#ffc365',dk,1.8);
   if(o.frozen>0)rr(-20,-45,41,47,9,'#89e9ff4f','#c5ffff',2);
   if(o.hp<o.max||o.type===4){
     const y=o.type===4||o.type===2?-64:-56;rr(-19,y,38,6,3,'#361e26');rr(-18,y+1,36*o.hp/o.max,4,2,'#ff5a46')
   }
   c.restore()
 }
 function btn(x,y,W,H,col){
   rr(x,y+4,W,H,16,'#191724');rr(x,y,W,H,16,col,'#f6e6c766',2);
   rr(x+4,y+3,W-8,H*.42,13,'#ffffef12')
 }
 function coin(x,y,v=1){el(x,y,13*v,13*v,'#faa52b','#ffd866',3);el(x-3*v,y-4*v,5*v,4*v,'#fff0a8')}
 function panel(){
   const goldK='#ffdc78',milk='#fff0c6';
   rr(0,0,w,85,0,'#482e27');rr(0,0,w,80,0,sky(0,0,78,'#49364b','#292536'));rr(0,77,w,4,0,'#e8ac56');
   label(t(...map.name),22,27,23,milk,'left',205);
   label(!wave?t('Harita seç  ›','Select map  ›'):mode?t('Sonsuz nöbet','Endless'):t('Sefer','Campaign'),22,56,18,goldK,'left');
   poly([253,23,269,17,285,23,281,45,269,56,257,45],'#ec5549','#ffe3a3',3);
   label(life,294,40,27,'#ffd0c4','left');
   coin(373,38);label(gold,395,40,26,goldK,'left',79);
   label(t('DALGA','WAVE'),536,24,16,'#cebfb4');
   label(mode?wave+' / ∞':wave+' / 7',536,53,25);
   btn(611,12,91,51,pace===2?'#337477':'#534866');label('×'+pace,656,39,25);
   rr(0,684,w,206,0,sky(0,684,205,'#493647','#231f30'));rr(0,684,w,4,0,'#eab65e');
   if(focus){
     const b=focus,type=b.type;
     label(!b.level?t('Bir kule seç','Choose a tower'):names[type]+'   ·   '+t('Seviye ','Level ')+b.level+'   ·   '+t('Menzil ','Range ')+range(type,b.level),22,719,25,milk,'left',577);
     btn(635,696,62,42,'#784658');label('×',666,719,30);
     if(!b.level){
       for(let i=0;i<3;i++){
         const x=16+i*232;
         btn(x,754,222,116,gold<minCost[i]?'#493e4d':['#8a512c','#803f48','#2a6077'][i]);
         c.save();c.translate(x+43,834);c.scale(.86,.86);tower({x:0,y:0,level:1,type:i,aim:-.3,kick:0},true);c.restore();
         label(names[i],x+145,779,25,milk,'center',120);
         label(perks[i],x+145,810,19,'#fff0da','center',128);
         coin(x+119,843,.7);label(minCost[i],x+141,845,22,gold>=minCost[i]?goldK:'#ff9c8b','left')
       }
     }else{
       btn(16,754,245,116,'#6c4450');label(t('Sat','Sell'),138,791,26);label('+'+Math.floor(b.spent*.75)+' '+t('altın','gold'),138,833,22,goldK);
       const max=b.level===3,amount=cost(type,b.level);
       btn(274,754,428,116,max?'#386166':gold<amount?'#4f4255':'#416b4e');
       label(max?t('Tam güç','Max level'):t('Yükselt','Upgrade')+'    '+amount+' '+t('altın','gold'),488,791,26,max||gold>=amount?milk:'#ffb7a7');
       label(t('Hasar ','Damage ')+damage(type,b.level)+(max?'':' → '+damage(type,b.level+1))+'    ·    '+t('Menzil ','Range ')+range(type,b.level)+(max?'':' → '+range(type,b.level+1)),488,833,20,'#fff1db')
     }
   }else{
     let preview=[...new Set([...scripts[wave%7]].map(Number))].map(i=>mobNames[i]).join(' · ');
     let info=magic?t('Yıldırım için düşmana dokun.','Tap an enemy to strike.'):!towers.some(v=>v.level)?t('Önce + işaretli bir arsa seç.','Choose a plot marked + to start.'):turn==='ready'?t('Sırada ','Next  ')+preview:t('Yükseltmek için kuleye dokun.','Tap a tower to upgrade.');
     label(info,360,722,23,milk,'center',674);
     const d=cooldown>0;
     btn(16,754,245,116,magic?'#367da1':d||turn!=='battle'?'#514460':'#365599');
     poly([50,777,77,777,60,808,82,808,47,849,55,818,35,818],magic?'#ffffff':'#81ecff','#314b61',2);
     label(t('Yıldırım','Lightning'),161,791,24,'#e3fcff');
     label(d?Math.ceil(cooldown)+t(' sn',' s'):magic?t('Vazgeç','Cancel'):turn!=='battle'?t('Savaşta açılır','In battle'):t('Hazır','Ready'),161,832,18,'#9deaff','center',146);
     if(turn==='ready'){
       const boss=(wave%7)===6;
       btn(274,754,428,116,boss?'#9a4347':'#3d824b');
       label(boss?t('Dev geliyor','Ogre incoming'):t('Dalgayı başlat','Send wave'),487,796,29);
       label(t('Dalga ','Wave ')+(wave+1)+'    ›',487,838,22,'#fff5b7')
     }else{
       btn(274,754,428,116,'#4c4053');
       label(t('Kalan birlik','Enemies left')+'    '+(mobs.length+deck.length),487,794,25);
       rr(311,828,354,13,6,'#282337');
       rr(311,828,354*Math.min(1,(mobs.length+deck.length)/scripts[(wave+6)%7].length),13,6,'#ed9656')
     }
   }
   if(msgtime>0){rr(65,607,590,56,20,'#2c2133ed','#ffc968');label(msg,360,636,22,'#ffdb80','center',554)}
 }
 function draw(){
   c.lineJoin=c.lineCap='round';if(!bg)bake();
   c.drawImage(bg,0,0,w,h);c.save();c.beginPath();c.rect(0,78,w,610);c.clip();
   if(focus){
     const r=focus.level?range(focus.type,focus.level):138;
     el(focus.x,focus.y,r,r,'#cee9ff28','#fffae9ca',3);
     el(focus.x,focus.y-5,42,31,'#ffe78166','#fff2a9',4)
   }
   if(turn==='ready')for(let j=0;j<4;j++){
     const d=70+(j*41+rt*45)%155,u=along(road,d),v=along(road,d+8);c.save();c.translate(u.x,u.y);c.rotate(Math.atan2(v.y-u.y,v.x-u.x));
     poly([-8,-12,8,0,-8,12],null,'#ae5637',6);poly([-8,-13,8,-1,-8,11],null,'#ffea98',3);c.restore()
   }
   const order=[...towers,gate,...mobs].sort((p,q)=>p.y-q.y);
   for(const o of order){if(o===gate)castle();else if(o.level!=null)tower(o);else mob(o)}
   for(let s of shots){
     let k=s.age/s.duration,x=s.x+(s.to.x-s.x)*k,y=s.y+(s.to.y-21*mobScale[s.to.type]-s.y)*k;
     if(s.type===1){y-=Math.sin(Math.PI*k)*40;el(x,y,11,11,'#ffb05a55');el(x,y,8,8,'#333039','#f8b858',2);el(x-2,y-3,3,2,'#fff6cb')}
     else{let dx=(s.to.x-s.x)*.15,dy=(s.to.y-21*mobScale[s.to.type]-s.y)*.15;poly([x-dx,y-dy,x,y],null,themes[s.type],6);poly([x-dx,y-dy,x,y],null,'#fffada',2)}
   }
   for(let o of fx){
     c.globalAlpha=Math.min(1,o.l*5);
     if(o.wave){
       const r=o.wave*(1-(o.l/.28)**2);
       el(o.x,o.y,r,r*.72,null,o.k,1+o.l*10)
     }else if(o.bolt){
       let v=[o.x,70,o.x-44,o.y*.55,o.x+18,o.y*.52,o.x,o.y];
       poly(v,null,'#75dfff',15);poly(v,null,'#fff',6);el(o.x,o.y,103,103,'#9ef8ff55','#eeffff',4)
     }else if(o.text)label(o.text,o.x,o.y,22,o.k,'center',110,'#61373b');
     else el(o.x,o.y,4,4,o.k)
   }
   c.globalAlpha=1;
   for(let i=0;i<30;i++)el((i*139+tick*13)%740-10,85+(i*i*43-tick*10%590+590)%590,1+Math.sin(i+tick)*.7,2,'#fff7c4b0');
   c.restore();panel();
   if(turn==='map'){
     rr(0,0,w,h,0,'#1a1729bb');rr(58,112,604,655,26,'#2f273b','#fac46e',3);
     label(t('Hisarlar','Bastions'),360,166,36);
     maps.forEach((m,i)=>{
       const y=222+i*104;btn(90,y,540,90,idx===i?'#56517c':'#41364e');
       el(134,y+43,25,25,m.palette[0]);label(i+1,134,y+44,25,'#2c2535');label(t(...m.name),182,y+44,24,'#fff2cd','left',245);
       for(let j=0;j<3;j++)label('★',480+j*49,y+45,33,medals[i]>j?'#ffca55':'#726379')
     });
     label(t('Savaşa dön','Back to battle'),360,715,24,'#ffd684')
   }
 }
 return {draw,update,pointer,key}
 }
});
})();
