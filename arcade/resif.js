(() => {
'use strict';
Arcade.register({
 id:'resif',w:960,h:600,title:['Derin Yankı','Deep Echo'],genre:['Keşif','Exploration'],
 pitch:['Mini denizaltınla ışık kristallerini topla. Oksijenin bitmeden deniz fenerine dön.','Pilot a tiny submarine through luminous reefs. Recover the crystals and get back before you run out of air.'],
 help:[
 ['WASD, yön tuşları veya sol alttaki kumandayla yüz. Haritada beyaz nokta sensin.','Swim with WASD, arrows or the bottom-left stick. Your marker is white on the map.'],
 ['Tüm mor kristalleri topla. Sonra sarı fenere dön. Yeşil hava tüpleri oksijenini yeniler.','Recover all purple crystals, then return to the yellow beacon. Green tanks replenish oxygen.'],
 ['Boşluk veya sağdaki sonarla yakın tehlikeleri sersemlet. Mayınlar yaklaştığında patlar.','Use Space or the right sonar button to stun nearby threats. Mines detonate when approached.'],
 ['Krakenin gözleri parladığında uzaklaş. Hasar almadan ve 20 saniye hava kalarak üç yıldız kazan.','Flee when the Kraken’s eyes light up. Finish unhurt with 20 seconds of air for three stars.']
 ],
 modes:[['Sefer haritası','Expeditions']],accent:'#59efff',
 create(a){
 const {ctx:c,w,h,t}=a,{hypot,cos,sin,PI,abs,max,min,atan2,round,floor,ceil}=Math;
 const tau=PI*2,clamp=(v,l,r)=>max(l,min(v,r)),dist=(p,q)=>hypot(p.x-q.x,p.y-q.y);
 let seed=481;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const cyan='#6af9ff',ice='#c7fbff',air='#79ffc0',gold='#ffd46b',ink='#03162f',pink='#f4acff',red='#ff7c8d';
 function path(...p){c.beginPath();c.moveTo(p[0],p[1]);for(let j=2;j<p.length;j+=2)c.lineTo(p[j],p[j+1])}
 function poly(k,...p){path(...p);c.closePath();c.fillStyle=k;c.fill()}
 function line(k,d,...p){path(...p);c.lineWidth=d;c.strokeStyle=k;c.stroke()}
 function box(x,y,b,d,k){c.fillStyle=k;c.fillRect(x,y,b,d)}
 function panel(x,y,b,d,r,k){c.beginPath();c.roundRect(x,y,b,d,r);c.fillStyle=k;c.fill()}
 function oval(x,y,rx,ry,k,rotation=0){c.beginPath();c.ellipse(x,y,rx,ry,rotation,0,tau);c.fillStyle=k;c.fill()}
 function dot(x,y,r,k){oval(x,y,r,r,k)}
 function ring(x,y,r,k,d=2){c.beginPath();c.arc(x,y,r,0,tau);c.lineWidth=d;c.strokeStyle=k;c.stroke()}
 function text(str,x,y,size=20,color='#fff',align='center'){c.fillStyle=color;c.font='bold '+size+'px Arial,sans-serif';c.textAlign=align;c.fillText(str,x,y)}
 function grad(y,to,...colors){const g=c.createLinearGradient(0,y,0,to);colors.forEach((v,j)=>g.addColorStop(j/(colors.length-1),v));return g}
 function glow(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');box(x-r,y-r,2*r,2*r,g)
 }
 // Propeller, periscope and bow must fit the same channels as the hull.
 const hull=56,radii=[39,58,36,102];
 const maps=[
  {name:t('Sığ Işık','First Light'),o:72,gems:[[765,364],[1332,818]],rocks:[[438,598,140],[985,537,126],[1292,336,108],[791,1034,175]],tanks:[[475,847]],creatures:[[0,667,701],[0,1260,588]]},
  {name:t('Mavi Kemer','Blue Arch'),o:72,gems:[[430,860],[1360,240],[1080,881]],rocks:[[762,278,182],[785,664,132],[218,703,108],[1340,595,142],[1511,932,114]],tanks:[[982,542]],creatures:[[1,419,517],[0,1000,317],[0,1128,774],[1,638,900]]},
  {name:t('Batık Hat','Sunken Cable'),o:68,gems:[[690,180],[1420,562],[690,927],[168,789]],rocks:[[520,410,122],[861,610,184],[1220,148,137],[1334,931,148],[292,995,110]],tanks:[[1042,258],[468,830]],creatures:[[2,550,233],[2,1227,514],[2,930,924],[2,355,634],[1,1235,733],[0,740,363],[0,295,830]]},
  {name:t('Gece Akışı','Night Current'),o:61,gems:[[241,913],[1473,256],[1310,902],[824,557]],rocks:[[533,321,141],[512,739,140],[1103,375,138],[1097,870,145]],tanks:[[787,908],[1467,537]],flow:[[284,478,1084,144,-109],[655,194,274,102,86]],creatures:[[0,361,484],[1,772,797],[0,1348,418],[1,1368,715],[2,605,921],[2,1016,563],[0,767,341]]},
  {name:t('Sis Labirenti','Mist Maze'),o:58,gems:[[812,238],[1458,208],[1285,911],[680,873],[166,682]],rocks:[[468,189,125],[514,416,99],[995,388,92],[1074,175,83],[766,641,77],[918,885,112],[1036,1067,90],[312,982,155],[1332,616,124],[1514,483,92]],tanks:[[358,571],[1173,761]],creatures:[[1,514,648],[0,1155,485],[0,720,344],[2,574,841],[2,1326,252],[2,683,1000],[2,193,450],[1,1190,888]]},
  {name:t('Son Muhafız','The Guardian'),o:66,gems:[[814,192],[1429,242],[1442,856],[820,933],[235,858]],rocks:[[557,388,117],[1190,403,111],[1147,717,102],[571,732,87]],tanks:[[992,298],[391,685]],creatures:[[2,394,262],[2,663,908],[0,1354,601],[1,614,175],[1,1095,870],[3,860,547]]}
 ];
 const W=1660,H=1100,home={x:201,y:245},stick={x:126,y:473},sonar={x:846,y:482};
 let stars=a.load('stars',[]);if(!Array.isArray(stars))stars=[];
 let unlocked=0;while(unlocked<5&&stars[unlocked]>0)unlocked++;
 let tide=0;
 let area=floor(clamp(Number(a.load('next',unlocked))||0,0,unlocked)),state='chart',clock=0;
 let map,sub,camera,solid,wheel=null,drops=[],puffs=[],targets=[],tanks=[],enemies=[],rocks=[],goal,flow=[];
 let oxygen=0,sonic=0,wave=null,hulls=3,guard=0,hurt=0,score=0,remaining=0,msg='',msgTime=0;
 const motes=Array.from({length:158},()=>({x:rand()*1150,y:rand()*750,r:rand()**2*2.6+.4,z:rand()*.7+.2}));
 const plants=Array.from({length:55},()=>({x:rand()*1700,d:rand()*110,z:rand()}));
 const dots=[[134,253],[281,362],[417,236],[561,351],[710,221],[837,335]];
 const mapAt=i=>maps[i]||maps[0];
 function toast(str){msg=str;msgTime=1.56}
 function dive(k){
  if(k>unlocked)return;
  clock=0;area=k;map=mapAt(area);state='go';oxygen=map.o;sub={...home,r:hull,vx:0,vy:0,face:1,pitch:0};camera={x:-184,y:-55};
  targets=map.gems.map(([x,y])=>({x,y,r:35,pickup:true}));remaining=targets.length;
  tanks=map.tanks.map(([x,y])=>({x,y,r:29,pickup:true}));
  enemies=map.creatures.map(([kind,x,y],i)=>({x,y,r:radii[kind],ox:x,oy:y,kind,face:1,offset:i*4.67,stun:0,burn:0,phase:0,attack:null,phaseTime:2,cool:0}));
  rocks=map.rocks.map(([x,y,r])=>({x,y,r}));flow=map.flow||[];
  solid=[...rocks,...enemies,...targets,...tanks,sub];
  wave=null;wheel=null;guard=0;hurt=0;hulls=3;sonic=0;score=0;puffs=[];drops=[];goal=targets[0];
  toast(t('Kristalleri topla','Collect the crystals'));a.sfx('splash')
 }
 function finish(won){
  if(state!=='go')return;
  state='ended';wheel=null;
  let count=won?1+Number(hulls===3)+Number(oxygen>=20):0;
  if(won){
   stars[area]=max(stars[area]||0,count);a.save('stars',stars);a.save('next',min(5,area+1));
   score+=count*200+floor(oxygen)*8+area*100
  }else a.save('next',area);
  const done=won&&area===5;
  a.end({won,score,title:done?t('Derinlerin sırrı','Mystery of the deep'):won?t('Fener yanıyor','Beacon lit'):hulls?t('Oksijen bitti','Out of air'):t('Gövde hasarlı','Hull breached'),
   text:map.name+'  •  '+(won?count+' / 3 '+t('yıldız','stars')+(done?'  •  '+stars.reduce((x,y)=>x+y,0)+' / 18':area<5?'  •  '+t('Sırada ','Next up ')+maps[area+1].name:''):(targets.length-remaining)+' / '+targets.length+t(' kristal',' crystals'))})
 }
 function ping(){
  if(state!=='go'||sonic>0)return;
  wave={x:sub.x,y:sub.y,r:0,hits:new Set()};sonic=4.3;a.sfx('bell',.85)
 }
 function key(code,down){
  if(!down)return;
  if(state==='chart'){
   if(code==='Space'||code==='Enter')dive(area);
   if(code==='ArrowLeft'||code==='KeyA')area=max(0,area-1);
   if(code==='ArrowRight'||code==='KeyD')area=min(unlocked,area+1);
   if(/^Digit[1-6]$/.test(code)&&Number(code[5])-1<=unlocked)dive(Number(code[5])-1)
  }else if(code==='Space'||code==='KeyE')ping()
 }
 function pointer(type,x,y,id){
  if(state==='chart'&&type==='down'){
   for(let i=0;i<dots.length;i++)if(hypot(x-dots[i][0],y-dots[i][1])<68){if(i<=unlocked)dive(i);else a.sfx('tap',.55);return}
   if(x>270&&x<690&&y>463)dive(area);
   return
  }
  if(state!=='go')return;
  if(type==='down'&&hypot(x-sonar.x,y-sonar.y)<82){ping();return}
  if(type==='down'&&!wheel)wheel={id,x,y,fixed:hypot(x-stick.x,y-stick.y)<112};
  if(!wheel||wheel.id!==id)return;
  if(type==='cancel'||type==='up')wheel=null;else Object.assign(wheel,{x,y})
 }
 function input(){
  const k=a.keys;
  let dx=Number(k.has('ArrowRight')||k.has('KeyD'))-Number(k.has('ArrowLeft')||k.has('KeyA')),
   dy=Number(k.has('ArrowDown')||k.has('KeyS'))-Number(k.has('ArrowUp')||k.has('KeyW'));
  if(wheel){
   dx=wheel.x-(wheel.fixed?stick.x:sub.x-camera.x);dy=wheel.y-(wheel.fixed?stick.y:sub.y-camera.y);
   const range=wheel.fixed?56:80;
   if(hypot(dx,dy)<10)return {x:0,y:0};
   dx/=range;dy/=range
  }
  const l=max(1,hypot(dx,dy));return {x:dx/l,y:dy/l}
 }
 function effect(p,color,n){
  for(let i=0;i<n;i++)puffs.push({x:p.x,y:p.y,dx:rand()*220-110,dy:rand()*220-135,r:rand()*4+2,l:.42+rand()*.48,color})
 }
 function damage(p){
  if(guard>0)return;
  hulls--;hurt=.33;guard=2.45;
  let d=max(.1,dist(sub,p));sub.vx+=360*(sub.x-p.x)/d;sub.vy+=360*(sub.y-p.y)/d;
  effect(sub,red,19);a.sfx('hit',.67);
  toast(t('Gövde hasar aldı','Hull damage'));
  if(hulls===0)finish(false)
 }
 // Resolve against every neighbour, including the map edge. Never accept a
 // correction into a second obstacle in a narrow channel or a crowded corner.
 function moveBody(p,dx,dy){
  const x=p.x,y=p.y;
  p.x+=dx;p.y+=dy;
  for(let pass=0;pass<7;pass++){
   let clear=true;
   p.x=clamp(p.x,65,W-65);p.y=clamp(p.y,111,H-88);
   for(const b of solid){
    if(p===b||b.dead||b.done||p===sub&&b.pickup)continue;
    const safe=p.r+b.r+(b.kind==null&&b!==sub?4:0),d=dist(p,b);
    if(d>=safe-.001)continue;
    const nx=d?(p.x-b.x)/d:1,ny=d?(p.y-b.y)/d:0;
    p.x=b.x+nx*safe;p.y=b.y+ny*safe;
    if(p===sub){
     const force=min(0,p.vx*nx+p.vy*ny);p.vx-=force*nx;p.vy-=force*ny
    }
    clear=false
   }
   if(clear)return
  }
  p.x=x;p.y=y
 }
 function threat(q,dt){
  if(q.dead)return;
  const d=dist(q,sub),u=clock+q.offset;
  q.stun-=dt;
  if(wave&&dist(wave,q)<=wave.r+15&&!wave.hits.has(q)){
   wave.hits.add(q);q.stun=q.kind===3?2.26:3.32;q.burn=0;q.phaseTime=2.7;q.phase=0;effect(q,cyan,10)
  }
  if(q.stun>0)return;
  if(q.kind===0){
   const dx=q.ox+43*cos(u*.61)-q.x,dy=q.oy+77*sin(u*.9)-q.y;
   const k=min(1,dt*90/max(.01,hypot(dx,dy)));
   moveBody(q,dx*k,dy*k);
   if(dist(q,sub)<=q.r+hull+1)damage(q)
  }else if(q.kind===1){
   let chase=d<268&&guard<.5,tx=chase?sub.x:q.ox+136*cos(u*.65),ty=chase?sub.y:q.oy+64*sin(u*.6);
   const speed=chase?125:85,dx=tx-q.x,dy=ty-q.y,l=max(1,hypot(dx,dy));
   if(abs(dx)>2)q.face=dx>0?1:-1;
   moveBody(q,speed*dx*dt/l,speed*dy*dt/l);
   if(dist(q,sub)<=q.r+hull+1)damage(q)
  }else if(q.kind===2){
   if(d<112&&q.burn===0){q.burn=.95;a.sfx('alert',.88)}
   if(q.burn>0&&(q.burn-=dt)<=0){
    q.dead=true;effect(q,'#ffaf6a',29);a.sfx('boom',.72);if(d<132)damage(q)
   }
  }else{
   if(d<=q.r+hull+1)damage(q);
   q.phaseTime-=dt;
   if(q.phaseTime<=0){
    if(q.phase===0){q.phase=1;q.attack={x:sub.x,y:sub.y};q.phaseTime=1.42;a.sfx('alert',.72)}
    else{
     if(dist(sub,q.attack)<106)damage(q.attack);
     q.phase=0;q.phaseTime=3.27;effect(q.attack,'#fc82db',26);a.sfx('splash',.61)
    }
   }
  }
 }
 function update(dt){
  if(!a.reducedMotion)tide+=dt;
  if(state!=='go')return
  clock+=dt;
  hurt-=dt;guard-=dt;msgTime-=dt;sonic-=dt;oxygen-=dt;
  if(oxygen<=0){finish(false);return}
  if(oxygen<11&&floor(oxygen+dt)>floor(oxygen))a.sfx('alert',1.23);
  let move=input(),current=0;
  for(const [x,y,b,d,r] of flow)if(sub.x>=x&&sub.x<=x+b&&sub.y>=y&&sub.y<=y+d)current+=r;
  if(abs(move.x)>.1)sub.face=move.x>0?1:-1;
  sub.vx+=(move.x*204+current-sub.vx)*dt*5.8;sub.vy+=(move.y*191-sub.vy)*dt*5.8;
  moveBody(sub,sub.vx*dt,sub.vy*dt);
  sub.pitch+=(clamp(sub.vy/190,-1,1)-sub.pitch)*(1-Math.exp(-dt*9));
  if(wave){wave.r+=550*dt;if(wave.r>357)wave=null}
  for(let m of enemies){threat(m,dt);if(state!=='go')return}
  for(const b of tanks)if(!b.done&&dist(b,sub)<50&&oxygen<map.o-4){
   b.done=true;oxygen=min(map.o,oxygen+21);a.sfx('splash',1.18);effect(b,air,16);toast(t('Oksijen yenilendi','Oxygen restored'))
  }
  let near=null;
  for(const b of targets)if(!b.done){
   if(dist(b,sub)<55){b.done=true;score+=300;remaining--;a.sfx('coin',.85+(targets.length-remaining)*.1);effect(b,pink,24);
    if(remaining===0)toast(t('Fenere dön!','Back to the beacon!'))
   }else if(!near||dist(b,sub)<dist(near,sub))near=b
  }
  goal=near||home;
  if(!remaining&&dist(sub,home)<65){finish(true);return}
  const pan=a.reducedMotion?1:1-Math.exp(-dt*8);
  camera.x+=(clamp(sub.x-480,-184,W-784)-camera.x)*pan;
  camera.y+=(clamp(sub.y-300,-66,H-482)-camera.y)*pan;
  if(!a.reducedMotion&&rand()<dt*(5+hypot(sub.vx,sub.vy)*.063))drops.push({x:sub.x-sub.face*45,y:sub.y+rand()*12,dx:-sub.face*(12+rand()*32),dy:rand()*29+17,l:1.1,r:rand()*4+.7});
  for(let i=drops.length-1;i>=0;i--){
   let b=drops[i];b.x+=b.dx*dt;b.y-=b.dy*dt;b.l-=dt;if(b.l<=0)drops.splice(i,1)
  }
  for(let i=puffs.length-1;i>=0;i--){
   const b=puffs[i];b.x+=b.dx*dt;b.y+=b.dy*dt;b.l-=dt;if(b.l<=0)puffs.splice(i,1)
  }
 }

 function water(dx,dy){
  const deep=dy/540;
  box(-8,-8,w+16,h+16,grad(-dy*.6,620,'#087d9f','#123475','#0d1749','#070f2c'));
  glow(287-dx*.15,-62-deep*70,577,'#46f9f784');
  for(let i=0;i<12;i++){
   const x=i*104+cos(tide*.41+i)*34-dx*.2;
   poly(i%3===0?'#8ffefa19':'#7cd4ff0e',x,-7,x+22,-7,x+223,607,x+51,607)
  }
  // Long pools of refracted light drift behind the reef.
  for(let i=0;i<11;i++){
   const x=(i*317+980-dx*.22)%1090-75,y=106+i*29-dy*.17;
   const shift=a.reducedMotion?0:sin(tide*.91+i)*17;
   c.beginPath();c.moveTo(x-37,y+shift);c.bezierCurveTo(x+11,y-14,x+42,y+17,x+125,y-shift*.7);
   c.strokeStyle='#a9fff52b';c.lineWidth=1.4;c.stroke()
  }
  for(let j=0;j<3;j++){
   c.beginPath();c.moveTo(-4,610);
   for(let x=-5;x<990;x+=14){
    let a=x+dx*(.22+j*.1),y=384+j*77-dy*.09+58*cos(a/74+j)+32*sin(a/19+j)+18*sin(a/12);
    c.lineTo(x,y)
   }
   c.lineTo(987,612);c.fillStyle=['#0e336475','#061f4ac2','#080f32'][j];c.fill()
  }
  for(let n=0;n<3;n++){
   for(let j=0;j<8;j++){
    const x=(tide*22+114*j*.22+420*n+1440-dx*.45)%1250-80,y=182+n*123+sin(j*4)*34+sin(tide+j)*6-dy*.19;
    oval(x,y,12,5,'#07255286');poly('#07255292',x-7,y,x-16,y-5,x-16,y+5)
   }
  }
  for(const p of motes){
   const x=(p.x-dx*p.z+1800+cos(tide*.72+p.r*5)*8)%1150-75;
   const y=(p.y-dy*p.z-tide*p.z*28+150000)%750-75;
   dot(x,y,p.r,'#a9fbff60')
  }
  if(dy<65)for(let k=0;k<22;k++){
   const x=k*55-dx%82,y=26+sin(k+tide)*11-dy;
   line('#c8ffff51',3,x,y,x+19,y-5,x+42,y+3,x+82,y-8)
  }
 }
 function coral(x,y,d,hue){
  c.save();c.translate(x,y);c.scale(d,d);c.lineCap='round';
  for(let k=-1;k<=1;k++){
   const m=k*16+sin(tide*1.6+k+x)*3;
   line(hue,5,0,0,k*7,-13,m,-26,m*1.35,-40+6*k);
   line(hue,3,k*7,-13,k*17+8,-21,k*17+8,-31);
   dot(m*1.35,-40+6*k,3,'#e5ffff');dot(k*17+8,-31,2,'#ffffff');
  }
  c.restore()
 }
 function reef(){
  const dx=camera.x,dy=camera.y;
  for(const [x,y,b,d,q] of flow){
   box(x,y,b,d,'#54e3ed18');
   for(let j=0;j<29;j++){
    const px=x+(clock*q+j*104+b*500)%b,py=y+11+j*51%(d-22),s=q<0?-1:1;
    line('#84ffff61',2,px,py-6,px+9*s,py,px,py+6);line('#c4ffff6e',1,px-35*s,py,px+7*s,py)
   }
  }
  for(const b of rocks){
   const {x,y,r}=b;
   if(x+r<dx||x-r>dx+w||y+r<dy-70||y-r>dy+h+70)continue;
   for(let j=0;j<7;j++){
    let angle=j*.33-2.6;
    coral(x+(r-8)*cos(angle),y+(r-8)*sin(angle),.6+.4*cos(j+x),j%2?'#bf5ed4':'#36d4be')
   }
   dot(x,y,r+3,'#293d78');dot(x,y,r,grad(y-r,y+r,'#38658c','#132450','#0a1535'));
   for(let j=0;j<14;j++){
    const m=tau*j/14;
    poly(j%3===0?'#08183888':'#06153933',x+cos(m)*r,y+sin(m)*r,x+cos(m+.5)*r,y+sin(m+.5)*r,x+cos(m+.24)*r*(.46+sin(j)*.17),y+sin(m+.24)*r*.48)
   }
   for(let j=0;j<24;j++){
    let l=j*.124+.15;
    dot(x+cos(l)*r*.96,y-sin(l)*r*.96,7+5*sin(j),j%2?'#18698b':'#2996a9')
   }
  }
  box(-195,H-43,2050,230,'#050d29');
  for(const p of plants)if(p.x>dx-70&&p.x<dx+1030){
   coral(p.x,H-31,.6+p.z*1.5,p.z>.48?'#b55ae9':'#28d2c2');
   oval(p.x,H-17,32+p.z*32,22+p.z*16,'#101743')
  }
  for(const x of [0,W]){
   box(x?x:-175,-82,175,H+231,grad(0,H,'#082e4c','#0a1c3c','#040a23'));
   for(let j=0;j<14;j++){oval(x,j*90,sin(j)*11+21,70,'#0b1d42');if(j%2===1)coral(x+(x?-1:1)*23,j*90,1.2,'#308db8')}
  }
 }
 function pilot(x,y,face,v,size){
  c.save();c.translate(x,y+(a.reducedMotion?0:sin(tide*3.2)*1.6));c.scale(size*face,size);c.rotate(v*.28);
  const beam=c.createLinearGradient(28,0,236,0);beam.addColorStop(0,'#fff6b9a4');beam.addColorStop(1,'#ffe48a00');
  c.save();
  if(state!=='chart'){
   // Keep the lamp out of opaque rock, even on a steep dive.
   c.beginPath();c.rect(-70,-110,340,255);
   for(const b of rocks){
    const dx=(b.x-x)*face,dy=b.y-y;
    if(abs(dx)>b.r+260||abs(dy)>b.r+170)continue;
    const u=cos(v*.28),z=sin(v*.28),cx=dx*u+dy*z,cy=dy*u-dx*z;
    c.moveTo(cx+b.r+3,cy);c.arc(cx,cy,b.r+3,0,tau)
   }
   c.clip('evenodd')
  }
  poly(beam,32,6,232,-44,230,90,32,23);
  poly(beam,39,13,199,-2,202,50,41,15);
  c.restore();
  for(let j=0;j<3;j++)oval(-48,cos(tide*26+j*2.094)*11,4,7,'#ffc968');
  panel(-50,-8,26,17,7,ink);line('#264155',10,-3,-20,-3,-42,7,-42);line(gold,5,-3,-31,-3,-42,7,-42);
  panel(3,-48,13,12,4,'#244160');oval(14,-42,4,6,cyan);glow(14,-42,16,'#0beaff77');
  poly(gold,-34,-5,-46,-27,-38,-26,-23,-11);
  oval(0,0,40,31,'#765129');oval(1,-2,39,30,grad(-31,27,'#ffef8e','#ffbd27','#ef7c1f','#ad4923'));
  ring(-22,-4,8,'#20375a',3);dot(-22,-4,6,'#45c8ed');dot(-24,-6,2,'#ecffff');
  dot(14,-3,26,'#173858');dot(14,-3,22,grad(-26,24,'#168fbc','#092955'));
  for(let i=0;i<8;i++){
   const a=i*tau/8;dot(14+24*cos(a),-3+24*sin(a),1.1,'#c5f1ff')
  }
  oval(14,3,12,15,'#071a39');oval(17,6,10,11,'#fcf9e0');oval(16,2,2.5,3.7,'#112039');oval(24,2,2,3,ink);
  poly(gold,20,5,27,6,20,10);line(red,4,5,13,21,16,24,13);
  line('#ffe078',2,3,-9,21,-11);for(let i of [8,19]){dot(i,-10,5,gold);dot(i,-10,3.5,'#233d59')}
  oval(15,-20,9,3,'#d1ffffb9',-.22);dot(2,-15,2,'#e1ffffae');
  panel(-34,9,19,8,5,'#c67b26');poly('#ffe26f',-38,13,-14,10,-15,16,-36,18);
  oval(34,13,11,12,'#213757');oval(38,13,8,9,'#e99840');oval(40,13,5.5,7,'#ffffdb');
  glow(42,13,24,'#fff4acb3');c.restore()
 }
 function crystal(x,y,scale){
  c.save();c.translate(x,y);c.scale(scale,scale);
  glow(0,0,69,'#ea9affb0');
  const phase=a.reducedMotion?0:clock*1.7+x;
  for(let j=0;j<3;j++){
   const theta=phase+j*tau/3,px=25*cos(theta),py=32*sin(theta),r=3+2*sin(theta*3+j);
   poly('#fff9fc',px,py-r*1.3,px+1,py-1,px+r,py,px+1,py+1,px,py+r*1.3,px-1,py+1,px-r,py,px-1,py-1)
  }
  for(let i=-1;i<=1;i++){
   c.save();c.rotate(i*.5);let r=i?16:30;
   poly('#98ecff',0,-r,-11,0,0,r,11,0);poly('#fafaff',0,-r,-11,0,0,-5);
   poly('#bb64ee',-11,0,0,r,0,-5);poly('#7d5aff',0,-5,0,r,11,0);c.restore()
  }
  c.restore()
 }
 function beacon(){
  const x=home.x,y=home.y;
  line('#213857',5,x,y-42,x,0);line('#75d4f2',1,x-4,y-42,x-4,0);
  glow(x,y,123,'#ffe27660');ring(x,y,62,gold,4);ring(x,y,56,'#ffe67596',2);
  for(let i=0;i<12;i++)dot(x+62*cos(tau*i/12),y+62*sin(tau*i/12),4,'#fffcc1');
  panel(x-22,y-89,44,24,9,'#725630');panel(x-17,y-85,34,16,6,gold);
  glow(x,y-76,41+10*sin(clock*4),'#fff48e99');
  text(t('FENER','BEACON'),x,y-100,17,gold)
 }
 function beast(q){
  const u=clock+q.offset,X=q.x,Y=q.y;
  c.save();c.translate(X,Y);
  if(q.stun>0){ring(0,0,38+sin(clock*9)*4,cyan);c.globalAlpha=.55}
  if(q.kind===0){
   glow(0,0,63,'#db64ff8e');
   for(let j=-3;j<=3;j++){
    c.beginPath();c.moveTo(j*7,0);
    c.bezierCurveTo(j*5+sin(j+u*3)*9,14,j*7+cos(u*3+j)*7,21,j*5+sin(j+u*4)*6,31+cos(j)*6);
    c.strokeStyle='#ffadffbf';c.lineWidth=2.6;c.stroke()
   }
   oval(0,-4,30+3*sin(u*4),23,grad(-27,20,'#f9c8ff','#b569fa','#873cda65'));
   oval(0,4,27,9,'#6132af88');oval(-7,-19,12,4,'#fff5fe95',-.37);
   for(let j=-3;j<=3;j++)dot(j*7,4+sin(j+u)*3,2,'#ffddff')
  }else if(q.kind===1){
   c.scale(q.face*.87,.87);const tail=sin(u*9)*6;
   poly('#465a9a',-29,-7,-59,-24+tail,-52,0,-60,20+tail,-22,7);
   poly('#564682',-27,-8,-37,-32,4,-13);oval(0,0,43,23,grad(-21,23,'#655092','#201446','#5d3575'));
   oval(28,7,16,12,'#180e24');for(let j=0;j<4;j++)poly('#fff3ba',18+j*6,1,21+j*6,7,24+j*6,1);
   dot(17,-9,6,'#ff9944');dot(18,-9,3,ink);line('#9657ba',3,5,-16,13,-37,35,-41,41,-30);
   glow(41,-30,38,'#ff7b54bf');dot(41,-30,7,'#ffe288');
   for(let j=0;j<4;j++)dot(-21+j*7,-2,2,'#c193ff')
  }else if(q.kind===2){
   if(q.burn>0){dot(0,0,132,'#ff494428');ring(0,0,132,'#ff6b72aa',2);ring(0,0,q.burn*130,red)}
   for(let j=0;j<8;j++){
    const f=j*PI/4+clock*.3;line('#bf5676',5,0,0,32*cos(f),32*sin(f))
   }
   dot(0,0,23,'#421d48');ring(0,0,20,red);dot(0,0,8+sin(clock*9)*3,q.stun>0?cyan:'#ff5959');glow(0,0,37,'#ff55556f')
  }else{
   for(let j=0;j<8;j++){
    let side=j<4?-1:1,angle=j%4*.79-1.19;
    let px=0,py=7;
    for(let k=1;k<14;k++){
     const x=side*13*k*cos(angle+sin(clock*1.54+k*.3+j)*.32),y=13*k*sin(angle+sin(clock+k*.47+j)*.36)+20;
     line('#381964',30-k*2,px,py,x,y);dot(x,y,(30-k*2)/2,'#381964');dot(x,y+4,5-k*.3,'#49bee4');
     px=x;py=y
    }
   }
   oval(0,-15,78,84,grad(-90,76,'#762eaa','#36226e','#150a37'));
   for(let k of [-1,1]){
    glow(k*32,-18,q.phase?54:22,'#ff99269a');oval(k*32,-18,18,9,q.phase?'#fff286':'#ff973d',-k*.45);oval(k*32,-18,3,8,ink)
   }
  }
  c.restore()
 }
 function chart(){
  water(180,70);text(t('SEFER HARİTASI','EXPEDITIONS'),480,76,38);
  text(a.touch?t('Açık bir rotaya dokun','Tap an unlocked route'):t('Bir rota seç  •  ← →  +  Boşluk','Select a route  •  ← →  +  Space'),480,115,21,ice);
  c.setLineDash([6,9]);line('#8cedffb0',3,...dots.flat());c.setLineDash([]);
  dots.forEach(([x,y],i)=>{
   let selected=area===i,ok=i<=unlocked;
   glow(x,y,84,selected?'#ffcf54aa':'#07e3ff55');dot(x,y,42,ok?'#085986':'#111d42');
   ring(x,y,43,selected?gold:ok?cyan:'#405982',4);if(selected)ring(x,y,56+3*cos(tide*3),'#ffdf937e');
   if(ok)text('0'+(i+1),x,y+10,30,selected?gold:'#fff');
   else{ring(x,y-4,11,'#7992be',5);panel(x-15,y-4,30,22,5,'#7992be');dot(x,y+6,3,ink)}
   text(maps[i].name,x,y+82,19,ok?ice:'#96aece');
   if(stars[i])text('★'.repeat(stars[i]),x,y-61,22,gold)
  });
  panel(290,488,380,76,24,gold);text(t('DALIŞA GEÇ','DIVE')+'  •  0'+(area+1),480,536,25,ink);
  pilot(157,507,1,0,1.2);crystal(803,513+sin(tide*2)*4,1.35)
 }

 function hud(){
  panel(17,16,292,78,18,'#041633d6');
  text('O₂',39,48,22,air,'left');text(ceil(oxygen)+' s',283,47,21,oxygen>11?'#fff':red,'right');
  panel(80,33,143,12,6,'#214566');panel(80,33,max(1,143*oxygen/map.o),12,6,oxygen>11?air:red);
  for(let i=0;i<3;i++)panel(39+i*34,62,28,12,6,i<hulls?gold:'#2a4462');
  crystal(197,68,.48);text((targets.length-remaining)+' / '+targets.length,283,76,22,'#fff','right');
  // Live sonar chart. Map icons use the same colors as the cave.
  const x=761,y=16,scale=.098;panel(x,y,182,124,14,'#051a39d9');
  c.save();c.translate(x+9,y+7);
  const pin=(b,k,r=4)=>dot(b.x*scale,b.y*scale,r,k);
  for(const b of rocks)pin(b,'#305371',b.r*scale);
  for(const b of tanks)if(!b.done)pin(b,air,3);
  for(const b of targets)if(!b.done)pin(b,pink);
  pin(home,gold,5);pin(sub,'#ffffff',4);ring(sub.x*scale,sub.y*scale,7,cyan,1.4);c.restore();
  if(msgTime>0){panel(324,23,312,47,14,'#03152fde');text(msg,480,54,20,remaining?ice:gold)}
  const sx=sub.x-camera.x,sy=sub.y-camera.y;
  const dx=goal.x-sub.x,dy=goal.y-sub.y,rotation=atan2(dy,dx),d=hypot(dx,dy);
  if(d>167){
   c.save();c.translate(sx,sy);c.rotate(rotation);
   const k=remaining?pink:gold;
   poly(k,78,-12,103,0,78,12,84,0);c.restore()
  }
  const move=input(),X=stick.x,Y=stick.y;
  c.save();c.globalAlpha=(a.touch||wheel?.fixed) ? .95 : .62;
  dot(X,Y,80,'#041637ae');ring(X,Y,80,'#8cf1ff86',3);
  for(let i=0;i<4;i++){
   c.save();c.translate(X,Y);c.rotate(i*PI*.5);line(ice,3,56,-8,65,0,56,8);c.restore()
  }
  dot(X+move.x*51,Y+move.y*51,31,'#3583a5');ring(X+move.x*51,Y+move.y*51,31,cyan,2.5);
  if(!a.touch)text('WASD',X,581,16,ice);
  c.restore();
  const {x:px,y:py}=sonar;
  dot(px,py,65,'#031a37df');ring(px,py,65,'#40839a',4);c.beginPath();c.arc(px,py,65,-PI/2,-PI/2+tau*clamp(1-sonic/4.3,0,1));c.lineWidth=5;c.strokeStyle=cyan;c.stroke();
  if(sonic<=0){ring(px,py-11,12,cyan);ring(px,py-11,21,'#7cf8ff91');dot(px,py-11,5,ice)}
  else text(sonic.toFixed(1),px,py,26,ice);
  text('SONAR',px,py+34,17,ice);
  if(!a.touch)text(t('BOŞLUK','SPACE'),px,581,16,ice);
  if(hurt>0){c.strokeStyle='#ff676780';c.lineWidth=hurt*64;c.strokeRect(0,0,w,h)}
 }
 function draw(){
  if(state==='chart'){chart();return}
  const {x,y}=camera;
  water(x,y);
  c.save();c.translate(-x+(a.reducedMotion?0:max(0,hurt)*11*sin(clock*113)),-y);
  reef();beacon();
  for(const t of tanks)if(!t.done){
   const {x,y}=t;glow(x,y,62,'#7afdc67d');panel(x-16,y-23,32,47,10,'#148385');panel(x-10,y-27,20,8,3,air);
   panel(x-13,y-17,26,31,6,air);text('O₂',x,y+5,17,ink)
  }
  for(const p of targets)if(!p.done)crystal(p.x,p.y+sin(tide*2.7+p.x)*4,1.04);
  for(const q of enemies)if(!q.dead){
   if(q.kind===3&&q.phase){
    dot(q.attack.x,q.attack.y,106,'#ef55bf55');ring(q.attack.x,q.attack.y,q.phaseTime*75,'#ffe7df',3);
    ring(q.attack.x,q.attack.y,106,red,3)
   }
   if(q.x>x-200&&q.x<x+w+200&&q.y>y-200&&q.y<y+h+200)beast(q)
  }
  for(const b of drops){
   c.globalAlpha=min(1,b.l*3);ring(b.x,b.y,b.r,'#befbff8f',1.4);
   dot(b.x-b.r*.3,b.y-b.r*.4,b.r*.26,'#f7ffff')
  }
  c.globalAlpha=1;
  if(wave){ring(wave.x,wave.y,wave.r,cyan,3);ring(wave.x,wave.y,wave.r*.8,'#b5faff8c',1.5)}
  if(guard>0)ring(sub.x,sub.y,55+sin(clock*10)*3,'#83ffebb5');
  pilot(sub.x,sub.y,sub.face,a.reducedMotion?0:sub.pitch,1);
  for(const v of puffs){c.globalAlpha=min(1,v.l*3);dot(v.x,v.y,v.r,v.color)}
  c.restore();hud()
 }
 return {update,draw,pointer,key}
 }
});
})();
