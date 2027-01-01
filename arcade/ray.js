(()=>{
'use strict';
Arcade.register({
 id:'ray',w:960,h:680,title:['Makas Ustası','Switchmaster'],genre:['Demiryolu','Railway'],accent:'#ffd37c',
 pitch:['Buharlı trenleri doğru gara yönlendir. Kavşaklarda saniyelik kararlar hayat kurtarır.','Route steam trains to matching stations. Stop an engine before it reaches a busy crossing.'],
 modes:[['Altı hat','Six lines'],['Gece postası','Night mail']],
 help:[
 ['Her treni kendi simgesini taşıyan gara gönder. Sarı ok trenin seçeceği yolu gösterir.','Send each train to the station with its symbol. The gold arrow shows the active track.'],
 ['Makasa dokun ya da üzerindeki rakama bas. Lokomotif makası geçtikten sonra değiştirmek için geç kalırsın.','Tap a switch or press its number. Change the route before the engine crosses the junction.'],
 ['Bir trene dokunarak onu 3 saniye durdur. Yeniden dokunursan yola erken çıkar. Klavyede A, B girişlerindeki trenler için Q, W kullan.','Tap a train to stop it for 3 seconds. Tap again to resume early. Use Q or W for the latest train from A or B.'],
 ['Boşluk ya da Odak düğmesiyle zamanı yavaşlat. Bir çarpışma veya yanlış istasyon bir can götürür.','Press Space or tap Focus to slow time. A crash or wrong delivery costs one life.'],
 ['Altı hattı tamamla veya Gece postasında dayanabildiğin kadar tren yönet.','Clear six routes or try an endless shift on Night mail.']
 ],
 create(a,mode){
 const {t,w:W,h:H,reducedMotion}=a,night=!!mode;
 const atlas=document.createElement('canvas');atlas.width=W*1.5;atlas.height=H*1.5;
 let c=a.ctx;
 const pi=Math.PI,tau=pi*2,{sin,cos,hypot}=Math;
 const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
 const milk='#fff3c4',ink='#1a3030',copper='#c9894e',gold='#ffcc58',rail='#564b43',dark='#102c2c';
 const flag=['#ce4240','#2276be','#ec871b','#843da5'];
 const text=(s,x,y,b=22,col=milk,w=900)=>{
  c.font='bold '+b+'px Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(s,x,y,w)
 };
 function path(f,s,n=2){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=n;c.stroke()}}
 function box(x,y,w,h,f,r=0,s,n){c.beginPath();c.roundRect(x,y,w,h,r);path(f,s,n)}
 function oval(x,y,w,h,f,s,n){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);path(f,s,n)}
 function seg(x,y,u,v,col,z=2){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);path(null,col,z)}
 function poly(pts,f,s,n){c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();path(f,s,n)}
 function shade(y0,y1,...cols){const g=c.createLinearGradient(0,y0,0,y1);cols.forEach((f,i)=>g.addColorStop(i/(cols.length-1),f));return g}
 function star(x,y,r,col){
  let pts=[];for(let i=0;i<10;i++){const u=i*pi/5-pi/2,sz=i%2?r*.48:r;pts.push(x+sz*cos(u),y+sz*sin(u))}poly(pts,col)
 }
 function badge(id,x,y,size){
  c.save();c.translate(x,y);c.scale(size/24,size/24);
  oval(0,0,24,24,flag[id],ink,3);oval(0,0,20,20,null,milk,2);
  if(id===0)star(0,0,16,'#fffbe0');
  if(id===1)poly([0,-15,13,0,0,15,-13,0],'#fffaf0');
  if(id===2)oval(0,0,11,11,null,milk,5);
  if(id===3){box(-4.5,-14,9,28,milk,2);box(-14,-4.5,28,9,milk,2)}
  c.restore()
 }
 const maps=[
  {name:t('Çınarlı','Elm Grove'),src:[320],ends:[200,459],j:[[397,320]],routes:[[0,1],[1,2],[1,3]],target:5,speed:92,interval:4.25,water:600},
  {name:t('Sahil yolu','Coast line'),src:[195],ends:[159,326,501],j:[[266,226],[558,413]],routes:[[0,1],[1,3],[1,2],[2,4],[2,5]],target:7,speed:99,interval:3.9,water:422},
  {name:t('İkizköy','Twin Pines'),src:[320],ends:[142,263,391,513],j:[[205,320],[531,205],[531,450]],routes:[[0,1],[1,2],[1,3],[2,4],[2,5],[3,6],[3,7]],target:8,speed:104,interval:3.2,water:363},
  {name:t('Taşköprü','Stonebridge'),src:[174,486],ends:[156,326,497],j:[[295,326],[468,326],[678,418]],routes:[[0,2],[1,2],[2,3],[3,5],[3,4],[4,6],[4,7]],target:9,speed:100,interval:3.7,water:564},
  {name:t('Rüzgâr geçidi','Windy Pass'),src:[167,486],ends:[142,263,391,513],j:[[643,202],[643,452]],routes:[[0,3],[1,2],[2,4],[2,5],[3,6],[3,7]],target:10,speed:114,interval:3.65,water:230,cross:true},
  {name:t('Saklı vadi','Hidden Valley'),src:[201,455],ends:[142,263,391,513],j:[[223,201],[223,455],[427,328],[633,328]],routes:[[0,2],[1,3],[2,6],[2,4],[3,4],[3,9],[4,5],[5,7],[5,8]],target:12,speed:116,interval:3.3,water:525}
 ];
 const medals=maps.map((_,i)=>clamp(Math.floor(+a.load('m'+i,0)||0),0,3));
 let level=clamp(Math.floor(+a.load('line',0)||0),0,5),index=night?5:level;
 let active=false,time=0,clock=0,delivered=0,lives=3,total=0,ending=0,cool=0,focus=0,toast=[],ttl=0,combo=0;
 let map,tracks,nodes,switches,arrivals,trains,smoke,sparks,stamp,wind,ripples;
 let seed=22;
 const dice=()=>((seed=seed*16807%2147483647)/2147483647);
 function makeEdge(n,m){
  const points=[{x:n.x,y:n.y,len:0}];
  const reach=(m.x-n.x)*.45;
  let len=0;
  for(let i=1;i<=80;i++){
   let q=i/80,p=1-q,x=p**3*n.x+3*p*p*q*(n.x+reach)+3*p*q*q*(m.x-reach)+q**3*m.x,y=n.y+(m.y-n.y)*q*q*(3-2*q);
   let prev=points[i-1];len+=hypot(x-prev.x,y-prev.y);
   points.push({x,y,len})
  }
  const edge={from:n,to:m,len,points};
  n.out.push(edge);m.input++;tracks.push(edge)
 }
 function point(e,s){
  let l=0,r=e.points.length-1;
  while(l+1<r){let b=(l+r)>>1;if(e.points[b].len<=s)l=b;else r=b}
  const u=e.points[l],v=e.points[r],f=(s-u.len)/(v.len-u.len);
  return {x:u.x+(v.x-u.x)*f,y:u.y+(v.y-u.y)*f,angle:Math.atan2(v.y-u.y,v.x-u.x)}
 }
 function setup(){
  active=false;map=maps[index];smoke=[];sparks=[];trains=[];arrivals=[];stamp=0;
  tracks=[];switches=[];nodes=[];
  const node=(x,y,type,k)=>nodes.push({x,y,type,k,input:0,out:[],pick:0,pulse:0});
  map.src.forEach((y,k)=>node(63,y,'src',k));map.j.forEach(([x,y],k)=>node(x,y,'split',k));map.ends.forEach((y,k)=>node(860,y,'end',k));
  map.routes.forEach(([n,m])=>makeEdge(nodes[n],nodes[m]));
  for(let n of nodes)if(n.out.length===2){switches.push(n);n.key=switches.length}
  seed=723+index;paintAtlas();
  for(let i=0;i<8;i++)schedule(i);
  stamp=8;ttl=0
 }
 function schedule(i){
  const paired=map.src.length===2,twin=i%2===1,group=Math.floor(i/2),src=paired?(i+group)%2:0;
  let id=(index===0?[1,0,1,1,0,1,0,0][i%8]:Math.floor(dice()*map.ends.length));
  if(index===4)id=(src===0?2:0)+Math.floor(dice()*2);
  if(index===5){
   const side=src?3:0;
   id=dice()<.36?side:(dice()<.5?1:2);if(group%3===0)id=1+src
  }
  if(!paired&&index!==0&&arrivals.length>1&&arrivals.at(-1).id===id)id=(id+1)%map.ends.length;
  const sync=paired&&group%3!==1;
  const at=.8+group*map.interval*2+(twin?(sync?.23:map.interval):0);
  arrivals.push({src,id,at})
 }
 function begin(){
  clock=0;active=true;ending=0;delivered=0;total=0;lives=3;combo=0;focus=cool=0;ttl=0;a.sfx('bell',.9)
 }
 // Keep a real coupling gap, even on the tightest bends. Treat each vehicle
 // as an oriented box, so a cab cannot pass through a wagon on a crossing.
 const coupling=60;
 function vehicles(k){
  return [[k.p,31,21,3],[k.tail,17,16,0]].map(([p,w,h,offset])=>{
   const u=cos(p.angle),v=sin(p.angle);
   return {x:p.x+offset*u,y:p.y+offset*v,u,v,w,h}
  })
 }
 function contact(b,f){
  if(Math.abs(b.p.x-f.p.x)>coupling+69||Math.abs(b.p.y-f.p.y)>coupling+69)return;
  const rear=vehicles(f);
  for(const u of vehicles(b))for(const v of rear){
   const dx=u.x-v.x,dy=u.y-v.y;
   const dot=Math.abs(u.u*v.u+u.v*v.v),cross=Math.abs(u.u*v.v-u.v*v.u);
   if(Math.abs(dx*u.u+dy*u.v)<u.w+v.w*dot+v.h*cross&&
      Math.abs(dx*u.v-dy*u.u)<u.h+v.h*dot+v.w*cross&&
      Math.abs(dx*v.u+dy*v.v)<v.w+u.w*dot+u.h*cross&&
      Math.abs(dx*v.v-dy*v.u)<v.h+u.h*dot+u.w*cross)
     return {x:(u.x+v.x)/2,y:(u.y+v.y)/2}
  }
 }
 function dispatch(ev){
  const e=nodes[ev.src].out[0];
  trains.push({edge:e,old:null,dist:0,travel:0,src:ev.src,id:ev.id,hold:0,steam:0,p:point(e,0),tail:point(e,-coupling)});
  a.sfx('step',.84)
 }
 function notice(s){
  // Reserve the lower information column. A popup drawn over the map can
  // hide the southern track and its train controls.
  const cut=s.search(/[.!] /);
  toast=cut<0?[s,'']:[s.slice(0,cut+1),s.slice(cut+2)];ttl=1.8
 }
 function stop(train){
  if(!train)return;
  train.hold=train.hold>0?0:3;
  if(train.hold)notice(t('Tren bekliyor. Dokunarak erken başlat.','Train waiting. Tap to resume early.'));
  a.sfx('slide',train.hold?.92:1.22)
 }
 function flip(n){
  if(!n)return;n.pick=1-n.pick;n.pulse=.45;a.sfx('click',.98+n.pick*.22)
 }
 function slow(){
  if(cool<=0&&active&&!ending){focus=4;cool=14;a.sfx('boost',.74)}
 }
 function pointer(type,x,y){
  if(type!=='down'||ending)return;
  if(!active&&y>=581){
   if(x>=668){begin();return}
   if(!night){
    const prev=index;
    if(x<128)index=Math.max(0,index-1);else if(x>520)index=Math.min(level,index+1);
    if(index!==prev){setup();a.sfx('card')}
   }
   return
  }
  if(active&&x>=728&&y>578){slow();return}
  const q=switches.find(n=>hypot(n.x-x,n.y-y)<46);
  const distance=k=>Math.min(hypot(k.p.x-x,k.p.y-y),hypot(k.tail.x-x,k.tail.y-y));
  const target=trains.filter(k=>distance(k)<42).sort((b,d)=>distance(b)-distance(d))[0];
  if(target&&(!q||distance(target)<=hypot(q.x-x,q.y-y)))stop(target);
  else if(q)flip(q)
 }
 function key(code,down){
  if(!down||ending)return;
  if(!active&&(code==='Enter'||code==='Space')){begin();return}
  if(!active&&!night&&(code==='ArrowLeft'||code==='ArrowRight')){index=clamp(index+(code==='ArrowLeft'?-1:1),0,level);setup();return}
  if(/^Digit[1-9]$/.test(code))flip(switches[Number(code.slice(-1))-1]);
  if(code==='Space')slow();
  if(code==='KeyQ'||code==='KeyW')stop(trains.slice().reverse().find(k=>k.src===(code==='KeyW'?1:0)))
 }
 function fire(x,y,col,n=14){
  for(let i=0;i<n;i++)sparks.push({x,y,vx:(Math.random()-.5)*230,vy:-Math.random()*195,life:.55+Math.random()*.25,col})
 }
 function miss(message,x,y){
  fire(x,y,'#ff7427',23);lives--;combo=0;a.sfx('boom',.85);notice(message);if(lives<=0)ending=1.3
 }
 function arrive(k){
  k.remove=true;
  const d=k.edge.to;
  if(k.id!==d.k)return miss(t('Yanlış gar!','Wrong station!'),d.x,d.y);
  delivered++;combo++;total+=100+Math.min(combo-1,5)*15;fire(d.x,d.y,gold);a.sfx('coin',1+combo*.019);
  if(!night&&delivered>=map.target){
   ending=1.3;medals[index]=Math.max(medals[index],lives);level=Math.max(level,Math.min(5,index+1));a.save('line',level);a.save('m'+index,medals[index])
  }
 }
 function finish(){
  ending=0;active=false;
  const won=lives>0;
  const title=won?(index===5?t('Makas ustası!','Switchmaster!'):t('Hat tamamlandı!','Line complete!')):night?t('Son posta','Last mail'):t('Hat kapandı','Line closed');
  const text=map.name+'   •   '+delivered+t(' teslimat',' deliveries')+(won?'   •   '+lives+'/3 '+t('yıldız','stars'):'');
  a.end({title,text,won,score:total})
 }
 function advance(k,d){
  k.hold=Math.max(0,k.hold-d);
  if(!k.hold){
   const traveled=d*(map.speed+(night?Math.min(66,delivered*2):0));
   k.dist+=traveled;k.travel+=traveled
  }
  if(k.dist>=k.edge.len){
   const n=k.edge.to;
   if(!n.out.length){arrive(k);return}
   k.dist-=k.edge.len;k.old=k.edge;k.edge=n.out[n.pick];
   if(n.out.length>1)a.sfx('step',1.33)
  }
  k.p=point(k.edge,k.dist);
  k.tail=k.dist>coupling||!k.old?point(k.edge,k.dist-coupling):point(k.old,k.old.len+k.dist-coupling);
  k.steam-=d;if(k.steam<0){
   k.steam=k.hold?.29:.11;
   smoke.push({x:k.p.x+13*cos(k.p.angle),y:k.p.y+13*sin(k.p.angle)-9,age:0})
  }
 }
 function update(dt){
  time+=dt;ttl-=dt;
  for(let n of switches)n.pulse=Math.max(0,n.pulse-dt);
  cool=Math.max(0,cool-dt);focus=Math.max(0,focus-dt);
  const d=dt*(focus>0?.23:1);
  for(let i=sparks.length-1;i>=0;i--){
   let p=sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=395*dt;p.life-=dt;if(p.life<=0)sparks.splice(i,1)
  }
  for(let i=smoke.length-1;i>=0;i--){
   let p=smoke[i];p.x-=d*18;p.y-=d*54;p.age+=d;if(p.age>.82)smoke.splice(i,1)
  }
  if(!active)return;
  if(ending>0){ending-=dt;if(ending<=0)finish();return}
  clock+=d;
  if(arrivals[0].at<=clock&&!trains.some(k=>k.src===arrivals[0].src&&k.travel<coupling+54)){
   dispatch(arrivals.shift());schedule(stamp++)
  }
  for(let k of trains){advance(k,d);if(ending)return}
  for(let i=0;i<trains.length;i++)for(let j=i+1;j<trains.length;j++){
   let b=trains[i],f=trains[j];if(b.remove||f.remove)continue;
   const impact=contact(b,f);
   if(impact){
    b.remove=f.remove=true;miss(t('Çarpışma! Bir treni beklet.','Collision! Stop one train.'),impact.x,impact.y);
    if(ending)return
   }
  }
  trains=trains.filter(k=>!k.remove)
 }
 function riverX(y){return map.water+19*sin(y/54+index)+20*sin(y/130)}
 function tree(x,y,s,kind){
  c.save();c.translate(x,y);c.scale(s,s);
  oval(8,4,17,6,'#29463143');box(-3,-18,6,21,'#704432',2);
  if(kind===0){
   for(let j=0;j<3;j++){
    let d=-11*j,r=17-j*3;
    poly([-r,d,r,d,0,d-29],'#285f49','#264935',1.6);
    poly([-r,d,-1,d-6,0,d-28],j===2?'#75a948':'#538647');
   }
  }else{
   const palette=kind===2?['#a55138','#df773d','#f6af54']:['#4a7031','#769d37','#a1bd43'];
   oval(0,-19,17,17,palette[0]);oval(-4,-23,14,14,palette[1]);oval(-6,-27,10,8,palette[2]);oval(8,-18,7,9,palette[1])
  }
  c.restore()
 }
 function cottage(x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);
  oval(11,9,33,10,'#32462d4d');
  box(-25,-29,50,36,'#ffdf9c',2,rail,2);box(4,-48,10,25,'#7b453c',2);
  poly([-31,-22,30,-22,18,-41,-21,-41],'#b94d38',rail,2);
  for(let i=0;i<3;i++)seg(-23-i*3,-38+i*6,19+i*3,-38+i*6,'#ed7545',2);
  box(-5,-14,10,21,rail,2);for(let X of [-16,15])box(X-4,-13,8,10,night?gold:'#5fa1a1',1,rail);
  c.restore()
 }
 function track(e){
  for(let ix=0;ix<2;ix++){
   c.beginPath();c.moveTo(e.from.x,e.from.y);for(let p of e.points)c.lineTo(p.x,p.y);
   path(null,ix?'#bfa683':'#8c764f',ix?32:37)
  }
  for(let s=0;s<e.len;s+=7){
   const p=point(e,s);
   c.save();c.translate(p.x,p.y);c.rotate(p.angle);
   if(Math.abs(p.x-riverX(p.y))<53){
    box(-5,-25,11,50,'#80533e');seg(-3,-24,-3,25,'#c59664',5);
    for(let k of [-1,1])seg(-4,k*23,5,k*23,rail,4)
   }
   box(-2,-14,4.5,28,'#5c4439');c.restore()
  }
  for(let dir of [-1,1])for(let fill of [false,true]){
   c.beginPath();
   for(let i=0;i<e.points.length;i++){
    let p=point(e,e.points[i].len),x=p.x-dir*sin(p.angle)*8,y=p.y+dir*cos(p.angle)*8;
    if(!i)c.moveTo(x,y);else c.lineTo(x,y)
   }
   path(null,fill?'#ddd4b5':'#484541',fill?2.2:5.4)
  }
 }
 function station(n){
  c.save();c.translate(n.x,n.y);const src=n.type==='src',d=src?-1:1,col=src?'#375b4f':flag[n.k];
  c.save();c.scale(d,1);
  oval(28,7,67,32,'#26372d40');
  box(-13,-29,85,60,'#c1a581',6,rail,3);box(0,-5,72,10,'#674635');
  for(let j=-2;j<=2;j++)box(25+j*11,-26,7,5,milk);
  box(10,-52,61,70,'#ffe0a2',3,rail,2);
  box(47,-68,8,22,rail);box(45,-71,12,6,'#ebcd9f');
  poly([3,-35,78,-35,62,-60,15,-60],col,ink,2.5);
  seg(7,-37,75,-37,milk,3);
  box(23,-28,26,47,dark,12);
  box(55,-23,9,14,night?gold:'#75b8b5',2,rail);box(56,-5,9,14,night?gold:'#75b8b5',2,rail);
  c.restore();
  if(!src)badge(n.k,11,-12,30);
  else{oval(-12,-10,21,21,ink,gold,2.5);text(n.k?'B':'A',-12,-9,23,gold)}
  c.restore()
 }
 function paintAtlas(){
  c=atlas.getContext('2d');c.setTransform(1.5,0,0,1.5,0,0);c.lineJoin='round';c.lineCap='round';
  const autumn=index===1||index===4;
  box(0,0,W,H,shade(65,590,...(autumn?['#e4b65f','#dad581','#b5a959']:['#a2bb60','#c6d576','#88ad66'])));
  for(let j=0;j<120;j++)oval(dice()*W,dice()*600,14+dice()*59,11+dice()*29,dice()>.5?'#f7ef9317':'#507f4817');
  for(let j=0;j<2400;j++){
   let x=dice()*W,y=64+dice()*530;
   seg(x,y,x+1,y-3-dice()*3,dice()>.8?'#fff0a56b':'#4975422a',1.4)
  }
  for(let j=0;j<14;j++){
   let x=dice()*W,y=100+dice()*450;
   c.save();c.translate(x,y);c.rotate(.14);
   box(-43,-26,86,52,'#c6a14861',5);
   for(let n=-4;n<5;n++)seg(-39,n*5,39,n*5,'#eeda697a',3);
   c.restore()
  }
  for(let j=0;j<4;j++){
   c.beginPath();for(let y=40;y<=620;y+=5)c.lineTo(riverX(y),y);
   path(null,['#669757','#f2d18a','#529a9c','#65bbb3'][j],[102,90,73,66][j])
  }
  for(let j=0;j<75;j++){
   let y=60+dice()*520,x=riverX(y)+(dice()-.5)*62;
   seg(x-4,y,x+6,y,'#c4fff559',2)
  }
  // Use canopy and roof centres, not the foot of each tree. Reserve the
  // stations, switch controls and the entire windmill sweep before planting.
  const occupied=nodes.map(n=>n.type==='split'?{x:n.x,y:n.y,r:40}:
   {x:n.x+(n.type==='src'?-27:27),y:n.y-16,r:69});
  const clear=(x,y,r)=>occupied.every(o=>hypot(x-o.x,y-o.y)>r+o.r+3);
  const far=(x,y,r)=>y-r>80&&y+r<576&&Math.abs(x-riverX(y))>44+r&&clear(x,y,r)&&
   tracks.every(e=>e.points.every(p=>hypot(p.x-x,p.y-y)>r+23));
  ripples=[];
  for(let i=0;i<44;i++){
   const y=87+i*11,x=riverX(y)+sin(7*i)*19;
   if(tracks.every(e=>e.points.every(p=>hypot(p.x-x,p.y-y)>46)))ripples.push({x,y})
  }
  wind=undefined;
  for(let j=0;j<95;j++){
   let x=29+dice()*899,y=146+dice()*411;
   if(far(x,y-8,45)&&x>113&&x<798){wind={x,y};occupied.push({x,y:y-8,r:45});break}
  }
  const scenery=[];
  for(let j=0;j<435;j++){
   let x=dice()*W,y=80+dice()*518,k=dice(),size=.56+dice()*.71;
   const home=k>.94;
   scenery.push({x,y,k,size,home})
  }
  // Place larger footprints first; fill remaining spaces with younger trees.
  const planted=[];
  for(let o of scenery.sort((l,r)=>Number(r.home)-Number(l.home))){
   const pine=o.k<.5,cy=o.y-(o.home?20:pine?25:19)*o.size;
   const r=o.size*(o.home?41:pine?27:21);
   if(o.x-r<0||o.x+r>W||!far(o.x,cy,r))continue;
   occupied.push({x:o.x,y:cy,r});planted.push(o)
  }
  for(let o of planted.sort((l,r)=>l.y-r.y)){
   if(o.home)cottage(o.x,o.y,o.size);
   else tree(o.x,o.y,o.size,o.k<.5?0:o.k>(autumn?.57:.81)?2:1)
  }
  for(let i=0;i<180;i++){
   const x=12+i*233%925,y=98+i*181%461;
   if(!far(x,y,7))continue;
   for(let j=-1;j<=1;j++){
    const xx=x+j*5,yy=y+3*sin(i+j);
    seg(xx,yy,xx-2,yy+4,'#52773788',1.6);
    oval(xx,yy,1.9,1.6,i%3?'#fff4b7':'#ee8650')
   }
  }
  if(wind){
   c.save();c.translate(wind.x,wind.y);oval(5,25,29,9,'#3b542d70');
   poly([-19,27,19,27,11,-17,-11,-17],milk,rail);poly([-17,-15,0,-36,17,-15],'#c95633',rail);
   box(-4,13,9,15,rail,3);c.restore()
  }
  if(night)box(0,0,W,H,'#16234f89');
  for(let e of tracks)track(e);
  if(night)box(0,0,W,H,'#1c17332e');
  for(let n of nodes)if(n.type!=='split')station(n);
  c=a.ctx
 }
 function mark(n){
  const e=n.out[n.pick];
  c.beginPath();
  for(let i=0;i<=86;i+=3){const p=point(e,i);if(!i)c.moveTo(p.x,p.y);else c.lineTo(p.x,p.y)}
  path(null,'#563c24',9);path(null,gold,5);
  if(!reducedMotion){
   const p=point(e,32+(time*49)%52);
   oval(p.x,p.y,3,3,milk)
  }
  const {x,y,angle}=point(e,58);
  c.save();c.translate(x,y);c.rotate(angle);
  poly([16,0,-7,-13,-4,0,-7,13],gold,ink,2.5);c.restore();
  c.save();c.translate(n.x,n.y);
  if(n.pulse>0){c.globalAlpha=n.pulse*2;oval(0,0,48-n.pulse*40,48-n.pulse*40,null,milk,4);c.globalAlpha=1}
  oval(0,4,30,30,'#443827');oval(0,0,30,30,dark,gold,4);
  oval(0,0,24,24,'#214e44','#568173',2);text(n.key,0,2,27,milk);
  c.restore()
 }
 function engine(k){
  const col=flag[k.id];
  const u=k.tail,p=k.p;
  c.save();c.beginPath();c.rect(77,80,763,497);c.clip();
  seg(u.x,u.y,p.x,p.y,ink,8);seg(u.x,u.y,p.x,p.y,copper,3);
  oval(u.x*.63+p.x*.37,u.y*.63+p.y*.37,4,4,gold,ink,1.6);
  c.save();c.translate(u.x,u.y);c.rotate(u.angle);
  box(-15,-12,31,29,ink,5);box(-16,-15,32,27,col,5,ink,2);box(-12,-11,24,19,'#4e4042',3,gold,2);
  for(let i=0;i<8;i++)oval(-8+i*5%18,-6+i*9%14,4,3,ink);
  c.restore();
  c.save();c.translate(p.x,p.y);c.rotate(p.angle);
  if(night){
   let glow=c.createLinearGradient(25,0,115,0);glow.addColorStop(0,'#ffdb7999');glow.addColorStop(1,'#fffec300');
   poly([17,-6,135,-44,135,44,17,6],glow)
  }
  oval(0,4,31,18,'#11333366');poly([21,-17,32,-12,32,13,21,17],copper,ink,2);
  box(-21,-16,46,32,ink,6);
  for(let j=-1;j<=1;j++){
   oval(j*15,14,7,7,copper,ink,2.3);oval(j*15,14,3,3,gold)
  }
  const turn=reducedMotion?0:k.travel/7,dx=cos(turn)*3.3,dy=sin(turn)*3.3;
  seg(-15+dx,14+dy,15+dx,14+dy,ink,4);
  seg(-15+dx,14+dy,15+dx,14+dy,milk,2.2);
  box(-15,-13,42,23,shade(-13,10,col,'#fff0b0',col,col,'#5c3744'),8,ink,2);
  for(let j of [3,18])seg(j,-12,j,8,gold,2);
  box(-27,-19,23,34,ink,5);box(-24,-17,18,29,col,4,gold,2);
  oval(16,-5,8,10,ink,gold,2);oval(16,-7,4,6,'#5c4d42');oval(29,-2,3,5,milk);
  c.restore();c.restore();
  const bx=clamp(p.x-3,99,819),by=p.y-38;
  badge(k.id,bx,by,16);
  if(k.hold){
   const x=bx<750?bx+51:bx-51;
   box(x-29,by-14,58,28,ink,13,gold,2);text('Ⅱ '+Math.ceil(k.hold),x,by+1,18,gold)
  }
 }
 function sign(x,y){
  c.save();c.translate(x,y);poly([-14,-21,14,-21,0,-44],gold,ink,2);text('!',0,-29,16,ink);c.restore()
 }
 function board(){
  box(0,0,W,79,shade(0,80,'#20493e','#102627'));box(0,75,W,5,copper);box(0,74,W,2,gold);
  box(0,577,W,103,shade(577,680,'#23493e','#102627'));box(0,577,W,6,copper);box(0,577,W,2,gold);
  box(19,13,65,49,dark,12,copper,2);text(night?'∞':'0'+(index+1),51,39,29,gold);
  text(night?t('Gece postası','Night mail'):map.name,218,39,26,milk,244);
  text(t('TESLİM','SERVED'),393,40,15,gold,76);
  text(delivered+(night?'':' / '+map.target),486,40,26);
  text(t('PUAN','SCORE'),579,40,16,gold);text(total,662,40,25,milk,85);
  for(let i=0;i<3;i++){const x=772+i*64;oval(x,38,22,22,ink,'#8b754e',2);
   if(i<lives){oval(x,38,15,15,'#eb5046','#ffb778',2);oval(x-4,34,5,5,'#fff7c8aa')}
   else oval(x,38,14,14,'#51473f')
  }
  if(!active){
   function nav(x,d,can){box(x-39,597,78,68,can?'#346554':'#152e2b',14,can?gold:'#365749',2);
    seg(x+7*d,616,x-7*d,631,can?gold:'#617164',5);seg(x+7*d,647,x-7*d,631,can?gold:'#617164',5)}
   if(!night){nav(68,1,index>0);nav(581,-1,index<level)}
   text(night?t('Kesintisiz sefer','Nonstop service'):t('Hat ','Line ')+(index+1)+' / 6',269,612,25);
   if(!night)for(let i=0;i<3;i++)star(381+34*i,612,15,medals[index]>i?gold:'#827152');
   text(index>=3?t('Çift çıkışta bir treni beklet.','Hold one train on twin departures.'):t('Sarı okları makaslara dokunarak çevir.','Tap a switch to change its golden arrow.'),night?333:325,650,21,gold,409);
   box(668,596,270,68,gold,17,'#e69c42',3);text(t('SEFERE BAŞLA','DEPART'),803,632,25,ink,238)
  }else{
   text(t('SIRADA','NEXT'),79,630,20,gold);
   for(let j=0;j<3;j++){
    let ev=arrivals[j],x=175+j*106;
    badge(ev.id,x,628,22);text((ev.src?'B':'A'),x+42,616,19);text(Math.max(0,Math.ceil(ev.at-clock))+'s',x+42,645,18,gold)
   }
   const info=ttl>0?toast:map.src.length===1?[t('Rakamla veya','Tap or press'),t('dokunarak yön ver','a switch number')]:[t('Trene dokun','Tap a train'),t('3 sn beklet','Hold 3 s')];
   text(info[0],585,614,20,milk,232);text(info[1],585,642,20,gold,232);
   box(728,596,211,66,cool>0?'#2b615a':gold,16,gold,2.5);
   text(focus>0?'× 0.23':cool>0?t('Doluyor ','Ready in ')+Math.ceil(cool):t('ODAK','FOCUS'),834,630,24,cool?milk:ink,199);
   if(cool>0)box(740,649,184*(1-cool/14),6,gold,3)
  }
 }
 function draw(){
  c.lineCap='round';c.lineJoin='round';c.drawImage(atlas,0,0,W,H);
  c.save();c.beginPath();c.rect(0,78,W,500);c.clip();
  if(!reducedMotion)for(const {x,y} of ripples){
   const u=(time*.42+y/19)%1;
   c.globalAlpha=sin(pi*u)*.54;
   seg(x-5,y+17*u-8,x+5,y+17*u-8,night?'#82bcdc':'#ecffdd',1.9)
  }
  c.globalAlpha=1;
  if(wind){
   c.save();c.translate(wind.x,wind.y-8);c.rotate(reducedMotion?.37:time*.67);
   for(let i=0;i<4;i++){
    c.rotate(pi/2);seg(0,0,0,39,rail,3);box(-4,14,10,24,milk,2,rail,1.5);seg(-3,25,5,25,copper,2)
   }
   oval(0,0,6,6,copper,rail,2);c.restore()
  }
  if(night&&!reducedMotion)for(let i=0;i<22;i++){
   let x=(i*131)%940+sin(i+time)*13,y=(i*347)%485+83+cos(i+time)*11;
   c.globalAlpha=.5+.46*sin(i+time*2);oval(x,y,4,4,'#ffde7066');oval(x,y,2,2,gold)
  }
  c.globalAlpha=1;
  for(let n of nodes)if(n.input>1)sign(n.x,n.y);
  if(map.cross)sign(353,327);
  for(let n of switches)mark(n);
  if(!reducedMotion)for(let b of smoke){
   c.globalAlpha=.62*(1-b.age/.82);
   const r=4+b.age*11;
   oval(b.x,b.y,r,r*.81,'#d9ceca');
   oval(b.x-r*.27,b.y-r*.35,r*.85,r*.67,'#fff7de')
  }
  c.globalAlpha=1;
  for(let k of trains)if(!k.remove)engine(k);
  for(let p of sparks)star(p.x,p.y,clamp(p.life*3)*6,p.col);
  if(ending){box(263,280,434,88,dark,21,gold,3);text(lives>0?t('Hat tamam!','Line complete!'):t('Sefer sonu','Service over'),480,325,33,gold)}
  c.restore();board()
 }
 setup();
 return {update,draw,pointer,key}
 }
});
})();
