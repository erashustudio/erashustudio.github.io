(()=>{
'use strict';
const {sin,cos,abs,min,max,PI,round,floor}=Math,clamp=(x,l,h)=>min(h,max(l,x)),tau=PI*2;
Arcade.register({
 id:'kart',onlineOnly:true,w:960,h:600,title:['SHU Kart','SHU Kart'],genre:['Güçlendirmeli yarış','Power-up racing'],accent:'#ffb769',
 pitch:['SHU ile üç tur, beş rakip. Viraj çizgisini koru, kutuları topla ve doğru anda gücünü kullan.','Three laps, five rivals. Hold your line, collect crates and time your power-ups.'],
 modes:[['Mercan Sahili','Coral Coast'],['Neon Geçidi','Neon Pass']],
 onlineHelp:[
 ['Kurucu pisti seçer. İki kişi, üç tur. Bitiş çizgisini ilk geçen kazanır.','The host chooses a circuit. Two drivers, three laps. Cross the line first to win.'],
 ['A / D veya yön tuşlarıyla dön, S ile frenle. Telefonda ekrandaki düğmeleri kullan.','Steer with A / D or arrows, brake with S. On mobile, tap the on-screen controls.'],
 ['Kutuyu ilk alan güç kazanır. Boşlukla turbo, kalkan veya dalga kullan. Dalga 165 m içinde etkilidir.','Claim a crate before your rival. Space activates boost, shield or a pulse with a 165 m range.']
 ],
 help:[
 ['Gaz otomatik. A / D veya yön tuşlarıyla dön. S tuşuyla fren yap. Dokunmatik ekranı yatay kullan.','Auto throttle. Steer with A / D or arrows. Brake with S. Turn your phone sideways.'],
 ['Işıklı kutular turbo, kalkan veya rakipleri yavaşlatan bir dalga verir. Boşlukla ya da güç düğmesiyle kullan.','Crates hold turbo, a shield or a pulse that slows rivals. Press Space or tap the power button.'],
 ['Şerit okları seni hızlandırır. Çime ve dubalara dikkat et. Üç turun sonunda birinci ol!','Arrow pads boost you. Avoid the grass and traffic cones. Finish 3 laps in first place!']
 ],
 create(a,mode){
 const c=a.ctx,t=a.t,night=mode===1,W=960,H=600,F=505,mid=221,half=7.4;
 const len=night?990:870,finish=len*3,scale=tau/len;
 let z=0,vel=0,x=0,side=0,lean=0,clock=0,race=0,next=0,lap=1,boost=0,shield=0,wave=0,power=0,lastHit=0,flash=0,message='',anim=0,place=6,over=false;
 const touches=new Map(),palette=['#ff5067','#4ae7ce','#ffb040','#ac7aff','#67b9ff','#ef6bd0'];
 const rivals=Array.from({length:5},(_,i)=>({id:i+1,x:((i%3)-1)*4,z:9+6*(i%3)+floor(i/3)*16,base:25.7+i*.97+mode*1.1,slow:0,done:0,hop:0}));
 // Steering uses the exact curvature. The camera looks along a longer chord
 // so small changes in yaw never turn the whole landscape under the driver.
 const centre=s=>{const u=s*scale;return night?15*sin(3*u)+6*sin(7*u+.3)-8*cos(2*u):21*sin(2*u)+10*sin(4*u)+3*sin(7*u)};
 const slope=s=>{const u=s*scale;return scale*(night?45*cos(3*u)+42*cos(7*u+.3)+16*sin(2*u):42*cos(2*u)+40*cos(4*u)+21*cos(7*u))};
 const chase=9.6,height=4,verge=8,roadside=14.6;
 const ease=v=>{const u=clamp(v,0,1);return u*u*(3-2*u)};
 function roadView(distance,follow){
  const origin=centre(distance),heading=(centre(distance+34)-centre(distance-34))/68;
  const amount=a.reducedMotion ? .23 : .37;
  function project(s,l=0,h=0){
   // Project in track distance, not camera-space Z. Every farther cross
   // section is narrower and higher, even at the tightest turn.
   const d=s-distance,f=F/max(.6,d+chase);
   const delta=d<=0?0:centre(s)-origin-heading*d;
   const bend=140*Math.tanh(amount*delta*f/140)*ease(d/24);
   return [W/2+bend+(l-follow)*f,mid+(height-h)*f,f]
  }
  return {project,offset:a.reducedMotion?0:heading*22}
 }
 function track(distance,project){
  // All bands share these cross sections, including the edges used for
  // scenery clearance. End the near section just below the viewport.
  const rows=[],trees=[];
  const near=distance-chase+4.9,far=distance+180;
  function add(s){
   const [x,y,f]=project(s);
   rows.push({x,y,f,s})
  }
  add(near);
  for(let s=(floor(near/3)+1)*3;s<far;s+=3)add(s);
  add(far);
  for(const k of [-1,1]){
   let edge=-Infinity;
   // Check the entire visible bend behind the trunk, not just the road
   // at its base. Include the short shadow below each palm separately.
   for(let i=rows.length-1;i>0;i--){
    const {s,x,y,f}=rows[i];
    edge=max(edge,k*x+verge*f);
    if(s===far||s<=0||s-distance>=115||s%30!==(k<0?15:0))continue;
    if(abs(s-round(s/len)*len)<14)continue;
    const u=x+k*roadside*f;
    let gap=k*u-edge-(night ? .25 : 2.25)*f;
    if(!night){
     const bottom=y+.18*f;
     for(let j=i;j>0&&rows[j].y<bottom;j--){
      const a=rows[j],b=rows[j-1],part=min(1,(bottom-a.y)/(b.y-a.y));
      const curb=k*(a.x+(b.x-a.x)*part)+verge*(a.f+(b.f-a.f)*part);
      gap=min(gap,k*u-curb-1.4*f)
     }
    }
    const alpha=ease((gap-2)/max(20,f*1.35))*ease((115+distance-s)/43);
    if(alpha>0&&u>-5*f&&u<W+5*f)trees.push({s,k,u,v:y,f,alpha})
   }
  }
  return {rows,trees}
 }
 const objects=[];
 for(let lap=0;lap<3;lap++){
  for(let j=0;j<6;j++){
   const d=lap*len+len*(j+.55)/6;
   for(let k=-1;k<=1;k++)if((j%3)-1!==k)objects.push({kind:'crate',x:k*4,z:d,used:false});
   objects.push({kind:'pad',x:(j%3-1)*4,z:d+44,used:false});
   objects.push({kind:'cone',x:((j+1)%3-1)*4,z:d+80,used:false})
  }
 }
 const label=(msg,color='')=>{message=msg;flash=1.25};
 const powerName=()=>[t('GÜÇ','POWER'),t('TURBO','TURBO'),t('KALKAN','SHIELD'),t('DALGA','PULSE')][power];
 // The room owner advances both cars at 120 Hz. A remote driver sends controls
 // only. Compact snapshots carry the full recovery state, including pickups.
 const net=a.net,guest=net?.seat===1;
 const cars=[-1,1].map((s,i)=>({x:s*2.25,z:0,v:0,side:0,dir:0,turn:0,brake:false,
  item:0,boost:0,shield:0,pulse:0,slow:0,hit:0,taken:0,notice:0,code:0}));
 let tick=0,seq=0,seen=0,remoteTick=0,inputAt=-100,nextFrame=0,trigger=false,prior='',snap=null,age=0,hitTime=0,feedback=0;
 const pendingText=[['',''],['Turbo','Turbo'],['Kalkan','Shield'],['Dalga','Pulse'],['Hız şeridi','Speed pad'],['Dalga isabet etti!','Hit by a pulse!'],['Duba!','Cone!'],['Kalkan korudu','Blocked!'],['Son tur','Final lap']];
 function showCarEvent(p,code){p.notice++;p.code=code}
 function activate(i){
  const p=cars[i],q=cars[1-i];if(!p.item||clock<2.8)return;
  if(p.item===1){p.boost=3.2;p.slow=0}
  else if(p.item===2){p.shield=6;p.slow=0}
  else{
   p.pulse=.85;
   if(Math.abs(q.z-p.z)<165){
    if(q.shield>0){showCarEvent(q,7)}
    else{q.slow=2.5;q.boost=0;showCarEvent(q,5)}
   }else p.boost=1.2
  }
  showCarEvent(p,p.item);p.item=0
 }
 function motor(p,dt){
  p.boost-=dt;p.shield-=dt;p.pulse-=dt;p.slow-=dt;p.hit-=dt;
  const target=p.brake?13:p.slow>0?17:p.boost>0?46:p.shield>0?35.4:abs(p.x)>half?16:33.5+sin(race*.4)*.25;
  p.v+=(target-p.v)*(1-Math.exp(-dt*(target>p.v?(p.boost>0?3.6:.68):3.2)));
  const force=(slope(p.z+3)-slope(p.z-3))*p.v*p.v*.29/6;
  p.side+=(p.dir*(9+p.v*.2)-force-p.side)*(1-Math.exp(-dt*6));
  p.turn+=(p.dir*.95-force*.04-p.turn)*(1-Math.exp(-dt*6.9));
  p.x+=p.side*dt;
  if(abs(p.x)>10){p.x=Math.sign(p.x)*10;p.side=-p.x*.48;p.v*=.84}
  p.prevZ=p.z;p.z+=p.v*dt;
  if(p.prevZ<2*len&&p.z>=2*len)showCarEvent(p,8)
 }
 // Resolve both racers on the same frame before awarding a contested crate.
 function collect(){
  const [a,b]=cars;
  const eligible=(p,o)=>o.z>=p.prevZ-1&&o.z<=p.z+1&&abs(p.x-o.x)<=(o.kind==='cone'?1.15:1.85)&&!(o.kind==='crate'&&p.item);
  const contact=(p,o)=>max(0,o.z-1-p.prevZ)/max(.00001,p.z-p.prevZ);
  for(let i=0;i<objects.length;i++){
   const o=objects[i];
   if(o.used)continue;
   if(o.z>max(a.z,b.z)+1)break;
   const first=eligible(a,o),second=eligible(b,o);
   if(!first&&!second)continue;
   let p=first?a:b;
   if(first&&second){
    const diff=contact(a,o)-contact(b,o)||abs(a.x-o.x)-abs(b.x-o.x);
    p=diff?diff<0?a:b:cars[(i+tick+net.seed)&1]
   }
   o.used=true;
   if(o.kind==='crate'){p.item=1+(p.taken++%3);showCarEvent(p,p.item)}
   if(o.kind==='pad'){p.boost=max(p.boost,1.25);showCarEvent(p,4)}
   if(o.kind==='cone'&&p.shield<=0&&p.boost<=0){p.v*=.55;p.hit=.5;showCarEvent(p,6)}
  }
 }
 function encodeCar(p){return [p.z,p.x,p.v,p.side,p.turn,p.boost,p.shield,p.pulse,p.slow,p.item,p.notice,p.code,p.hit].map(n=>round(n*100)/100)}
 function snapshot(final=false,winner=-1){
  const used=[0,0,0];
  objects.forEach((o,i)=>{if(o.used)used[i>>5]|=1<<(i%32)});
  const data={k:'race',s:++seq,time:round(clock*1000),cars:cars.map(encodeCar),used,final,winner};
  net.send(data);nextFrame=tick+14;return data
 }
 // Minimum footprint accounts for the tyres and the wider SHU helmet.
 // Separate on the cross-track axis so contact never gifts lap distance.
 function separate(a,b){
  if(abs(a.z-b.z)>=2.75)return false;
  const gap=2.68;
  if(abs(a.x-b.x)>=gap)return false;
  const mid=clamp((a.x+b.x)/2,-10+gap/2,10-gap/2);
  const sign=a.x<b.x?-1:1;
  a.x=mid+sign*gap/2;b.x=mid-sign*gap/2;
  return true
 }
 function display(me,other){
  z=me[0];x=me[1];vel=me[2];side=me[3];lean=me[4];boost=me[5];shield=me[6];wave=me[7];power=me[9];lastHit=me[12];
  if(feedback!==me[10]){
   feedback=me[10];label(t(...pendingText[me[11]]));a.sfx(me[11]===6||me[11]===5?'hit':power?'coin':'boost')
  }
  lap=Math.min(3,1+floor(z/len));place=z>=other[0]?1:2;
  const r=rivals[0];r.z=other[0];r.x=other[1];r.hop=0;r.glow=other[6];r.nitro=other[5];
  if(guest){
   const car={x,z};separate(car,r);x=car.x
  }
 }
 function finishRace(d){
  if(over)return;over=true;
  const won=d.winner===net.seat,draw=d.winner===-1;
  a.end({won,draw,title:draw?t('Foto finiş','Photo finish'):won?t('Damalı bayrak senin!','You take the flag!'):t('Rakibin önde bitirdi','Rival took the flag'),
   text:(night?t('Neon Geçidi','Neon Pass'):t('Mercan Sahili','Coral Coast'))+'  ·  '+(d.time/1000-2.8).toFixed(2)+' s  ·  '+round(abs(d.cars[0][0]-d.cars[1][0]))+' m'})
 }
 function remoteControl(force=false){
  const mine=cars[1],key=mine.dir+':'+mine.brake;
  if(force||tick-inputAt>=7&&(prior!==key||trigger||tick-inputAt>=38)){
   net.send({k:'drive',s:++seq,dir:mine.dir,brake:mine.brake,power:trigger});
   inputAt=tick;prior=key;trigger=false
  }
 }
 function receive(d){
  if(!net||!d||over||!Number.isSafeInteger(d.s)||d.s<=seen)return;
  if(!guest){
   if(d.k!=='drive'||![-1,0,1].includes(d.dir)||typeof d.brake!=='boolean'||typeof d.power!=='boolean')return;
   seen=d.s;remoteTick=tick;cars[1].dir=d.dir;cars[1].brake=d.brake;
   if(d.power)activate(1);return
  }
  if(d.k!=='race'||!Number.isSafeInteger(d.time)||d.time<0||d.time>1800000||!Array.isArray(d.used)||d.used.length!==3||
   !d.used.every(Number.isSafeInteger)||!Array.isArray(d.cars)||d.cars.length!==2||![-1,0,1].includes(d.winner)||
   !d.cars.every(p=>Array.isArray(p)&&p.length===13&&p.every(v=>Number.isFinite(v)&&abs(v)<5000)&&p[0]>=0&&p[0]<=finish+2&&abs(p[1])<=10.1&&p[2]>=0&&p[2]<55&&[0,1,2,3].includes(p[9])&&Number.isInteger(p[11])&&!!pendingText[p[11]]))return;
  if(d.final&&max(d.cars[0][0],d.cars[1][0])<finish-.1)return;
  seen=d.s;clock=d.time/1000;race=max(0,clock-2.8);age=0;
  objects.forEach((o,i)=>o.used=!!(d.used[i>>5]&(1<<(i%32))));
  const first=!snap;snap=d;
  if(first||d.final)display(d.cars[1],d.cars[0]);
  if(d.final)finishRace(d)
 }
 function resumeNet(){
  touches.clear();trigger=false;
  if(guest){cars[1].dir=0;cars[1].brake=false;remoteControl(true)}
  else{cars[1].dir=0;cars[1].brake=false;snapshot()}
 }
 function duel(dt){
  tick++;anim+=dt;flash-=dt;hitTime-=dt;
  const pressed=[...touches.values()],hold=(name,k,k2)=>a.keys.has(k)||a.keys.has(k2)||pressed.includes(name);
  const driver=cars[net.seat];
  driver.dir=Number(hold('r','KeyD','ArrowRight'))-Number(hold('l','KeyA','ArrowLeft'));driver.brake=hold('brake','KeyS','ArrowDown');
  if(guest){
   remoteControl();if(!snap)return;
   age=Math.min(.16,age+dt);clock=snap.time/1000+age;race=max(0,clock-2.8);
   const q=snap.cars[1].slice(),o=snap.cars[0].slice(),k=1-Math.exp(-dt*21);
   for(const [m,lastZ,lastX] of [[q,z,x],[o,rivals[0].z,rivals[0].x]]){
    const predicted=m[0]+m[2]*age;
    // A late snapshot must not reverse the scenery. Allow a hard reset
    // after reconnection, but bound normal catch-up above turbo speed.
    m[0]=abs(predicted-lastZ)>7?predicted:lastZ+clamp((predicted-lastZ)*k,0,56*dt);
    m[1]=lastX+(clamp(m[1]+m[3]*age+(m===q?driver.dir*.21:0),-10,10)-lastX)*k
   }
   q[4]=lean+(driver.dir-lean)*min(1,dt*7);
   display(q,o);return
  }
  clock+=dt;race=max(0,clock-2.8);
  if(tick-remoteTick>84){cars[1].dir=0;cars[1].brake=false}
  if(clock>=2.8){
   if(trigger){activate(0);trigger=false}
   const [p,q]=cars;
   motor(p,dt);motor(q,dt);
   if(separate(p,q)&&hitTime<0){
    const d=p.x<q.x?-1:1;hitTime=.65;
    for(const r of cars)if(r.shield<=0){r.side=r===p?d*12:-d*12;r.v*=.94}
   }
   collect();display(encodeCar(p),encodeCar(q));
   if(max(p.z,q.z)>=finish){
    const win=abs(p.z-q.z)<.01?-1:p.z>q.z?0:1;
    finishRace(snapshot(true,win));return
   }
  }
  if(tick>=nextFrame)snapshot()
 }
 if(net){
  rivals.splice(1);rivals[0].z=0;rivals[0].x=-cars[net.seat].x;
  x=cars[net.seat].x;place=1
 }

 function use(){
  if(net){if(clock>=2.8&&power)trigger=true;return}
  if(!power||clock<2.8)return;
  label(powerName());
  if(power===1)boost=3.2;
  if(power===2)shield=6;
  if(power===3){wave=.85;for(const r of rivals)if(abs(r.z-z)<160)r.slow=3.1}
  a.sfx(power===3?'laser':'boost');power=0
 }
 const key=(k,down)=>{if(down&&(k==='Space'||k==='Enter'))use()};
 function pointer(kind,px,py,id){
  if(kind==='up'||kind==='cancel'){touches.delete(id);return}
  if(kind!=='down'&&!touches.has(id))return;
  if(px>790&&py>380){if(kind==='down')use();touches.set(id,'power')}
  else touches.set(id,px>655&&py>380?'brake':px<132?'l':px<310?'r':px<480?'l':'r')
 }
 let cameraX=x*.62;
 function update(dt){
  step(dt);
  // Follow lateral movement without copying instantaneous collision impulses.
  cameraX+=clamp((x*.62-cameraX)*(1-Math.exp(-dt*10)),-11*dt,11*dt)
 }
 function step(dt){
  if(over)return;
  if(net)return duel(dt);
  clock+=dt;anim+=dt;
  if(clock<2.8)return;
  race+=dt;flash-=dt;shield-=dt;boost-=dt;wave-=dt;lastHit-=dt;
  const pressed=[...touches.values()],hold=(name,k,k2)=>a.keys.has(k)||a.keys.has(k2)||pressed.includes(name);
  const dir=Number(hold('r','KeyD','ArrowRight'))-Number(hold('l','KeyA','ArrowLeft')),brake=hold('brake','KeyS','ArrowDown');
  const bend=(slope(z+3)-slope(z-3))/6;
  const target=brake?13:boost>0?46:shield>0?35.4:abs(x)>half?16:33.5+sin(race*.4)*.25;
  vel+=(target-vel)*(1-Math.exp(-dt*(target>vel?(boost>0?3.6:.68):3.2)));
  const yaw=bend*vel*vel*.29;
  side+=(dir*(9+vel*.2)-yaw-side)*(1-Math.exp(-dt*6));
  lean+=((dir*.95-yaw*.04)-lean)*(1-Math.exp(-dt*6.9));
  x+=side*dt;
  if(abs(x)>10){x=Math.sign(x)*10;side=-x*.48;vel*=.84}
  const last=z;z+=vel*dt;
  for(const o of objects){
   if(o.used||o.z<last-1||o.z>z+1||abs(x-o.x)>(o.kind==='cone'?1.15:1.85))continue;
   o.used=true;
   if(o.kind==='crate'&&!power){power=1+(next++%3);a.sfx('coin');label(powerName()+'  +')}
   if(o.kind==='pad'){boost=max(boost,1.18);a.sfx('boost')}
   if(o.kind==='cone'&&shield<=0&&boost<=0){vel*=.5;lastHit=.7;a.sfx('hit')}
  }
  for(const r of rivals){
   if(r.done)continue;
   r.slow-=dt;r.hop-=dt;
   const dest=4.9*sin(r.z*.027+r.id*2.8)+.5*cos(r.z*.071);
   r.x+=(dest-r.x)*dt*1.23;
   r.z+=(r.slow>0?12:r.base+sin(race*.83+r.id)*2.4)*(1-Math.exp(-race*.7))*dt;
   if(r.z>=finish)r.done=race
  }
  const hero={x,z},pack=[hero,...rivals.filter(r=>!r.done)];
  for(let pass=0;pass<8;pass++){
   let touching=false;
   for(let i=0;i<pack.length-1;i++)for(let j=i+1;j<pack.length;j++){
    const car=pack[i],r=pack[j];
    if(!separate(car,r))continue;
    touching=true;
    if(car===hero&&lastHit<=0){
     lastHit=.55;r.hop=.44;a.sfx('hit');
     if(boost>0||shield>0)r.slow=1.45;
     else{side=hero.x<r.x?-10:10;vel*=.84}
    }
   }
   if(!touching)break
  }
  x=hero.x;
  place=1+rivals.filter(r=>r.z>z||r.done).length;
  if(z>=finish){
   over=true;
   const best=a.load?.('lap.'+mode,null),record=best==null||race<best;
   if(record)a.save?.('lap.'+mode,race);
   a.end({won:place===1,score:max(0,round(16000-race*85-place*370)),title:place===1?t('Kupa SHU’nun!','SHU wins!'):t('Damalı bayrak','Chequered flag'),text:place+' / 6   ·   '+race.toFixed(2)+' s   ·   '+(record?t('Yeni rekor','New best'):t('En iyi ','Best ')+Number(best).toFixed(2)+' s')})
  }else if(floor(z/len)+1!==lap){lap++;a.sfx('bell');label(t('TUR ','LAP ')+lap+' / 3')}
 }
 function rect(X,Y,w,h,r,f){c.fillStyle=f;c.beginPath();c.roundRect(X,Y,w,h,r);c.fill()}
 function oval(X,Y,r,v,f){c.fillStyle=f;c.beginPath();c.ellipse(X,Y,r,v,0,0,tau);c.fill()}
 function poly(pts,f){c.fillStyle=f;c.beginPath();for(const [x,y]of pts)c.lineTo(x,y);c.closePath();c.fill()}
 function text(s,u,v,size,color='white',align='center',weight=850){
  c.fillStyle=color;c.textBaseline='middle';c.textAlign=align;c.font=weight+' '+size+'px Inter, sans-serif';c.fillText(s,u,v)
 }
 function paint(y,d,...colors){
  const g=c.createLinearGradient(0,y,0,d);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
 }
 function bg(offset){
  const grad=c.createLinearGradient(0,0,0,265);grad.addColorStop(0,night?'#211352':'#1d6bd1');grad.addColorStop(.62,night?'#c338a4':'#64e3fa');grad.addColorStop(1,night?'#ff9362':'#fff5b5');c.fillStyle=grad;c.fillRect(0,0,W,315);
  const xx=730-offset*.5;
  c.save();c.shadowColor=night?'#ff50ae':'#ffe881';c.shadowBlur=38;oval(xx,123,67,67,night?'#ffca87':'#fffbdc');c.restore();
  if(night){
   for(let j=0;j<71;j++)rect((j*317-offset*.3+1920)%960,j*j*11%140,1.8,1.8,1,'#efdcffbb');
   for(let j=0;j<5;j++)rect(xx-68,131+12*j,136,2+j,0,'#f35883')
  }else for(let j=0;j<6;j++){
   const xx=(j*348-offset*.45+2300+(a.reducedMotion?0:anim*2))%1320-200,y=92+j%3*28;
   const vapour=paint(y-26,y+23,'#fffff3','#ecfcff','#d0efff');
   c.beginPath();
   for(let h=0;h<6;h++){
    c.moveTo(xx+h*25+44,y);c.ellipse(xx+h*25,y,44,11+(h*j+1)%3*8,0,0,tau)
   }
   c.fillStyle=vapour;c.fill()
  }
  for(let k=0;k<2;k++){
   const xx=floor(offset/128)*128-offset;
   for(let i=-1;i<12;i++){
    const l=xx+i*128+k*51,Y=72+abs(sin((i+floor(offset/128)+1)*31+k))*105+k*44;
    poly([[l-165,245],[l-22,Y+5],[l+17,Y],[l+140,245]],night?k?'#343063':'#723a89':k?'#22839a':'#649ac2');
    poly([[l-24,Y+4],[l+17,Y],[l+140,245],[l-4,245],[l-43,Y+69]],night?k?'#251847':'#4b316c':k?'#1a657b':'#457aaa')
   }
  }
  c.fillStyle=night?'#432952':'#27c9cb';c.fillRect(0,227,W,H);
  for(let j=0;j<95;j++){
   const v=227+(j*j*13.17+(a.reducedMotion?0:z*.65))%400,u=(j*183.8-offset+1100)%1100;
   rect(u,v,(7+j%12)*(v-185)*.012,1+(v-227)*.006,1,night?'#eb51cd33':'#beffef55')
  }
 }
 function draw(){
  const {project,offset}=roadView(z,cameraX),cz=z-chase;
  bg(offset);
  const q=(s,l,h)=>{let [u,v]=project(s,l,h);return [u,v]};
  function strip(s,e,l,r,col){
   poly([q(s,l),q(e,l),q(e,r),q(s,r)],col)
  }
  function cube(s,l,h,w,d,height,face,top,side){
   const a=s-d/2,b=s+d/2,L=l-w/2,R=l+w/2,H=h+height;
   for(const k of [L,R])poly([q(a,k,h),q(b,k,h),q(b,k,H),q(a,k,H)],side);
   poly([q(a,L,H),q(b,L,H),q(b,R,H),q(a,R,H)],top);
   poly([q(a,L,h),q(a,L,H),q(a,R,H),q(a,R,h)],face)
  }
  const entries=[];
  function driver(s,l,i,h=0){
   const [u,v,f]=project(s,l),color=palette[net?(i?1-net.seat:net.seat):i],hero=!i,Y=h+.04;
   oval(u,v,1.26*f,.28*f,'#110f294c');
   oval(u,v+.04*f,1.04*f,.19*f,'#110f297f');
   const bounce=a.reducedMotion?0:.015*sin(anim*7+i);
   const body=Y+.02+bounce;
   if(hero?boost>0:net&&rivals[0].nitro>0){
    for(let d of [-1,1]){
     const [X,T]=q(s-.8,l+.53*d,Y+.29),L=f*(.94+(a.reducedMotion?0:.12*sin(anim*18+d)));
     poly([[X-.17*f,T],[X+.17*f,T],[X+d*.27*f,T+L]],paint(T,T+L,'#ffffff','#5cf8ff','#007aff00'));
     poly([[X-.09*f,T],[X+.09*f,T],[X+d*.16*f,T+L*.63]],'white')
    }
   }
   for(const d of [-1,1])for(const k of [-1,1]){
    const X=l+d*.89,Z=s+k*.68;
    cube(Z,X,Y,.48,.77,.62,paint(v-.7*f,v,'#3b3852','#16132d','#070921'),'#403e5c','#252340');
    if(f>9)for(let j=0;j<3;j++){
     const h=((s*3+j/3)%1)*.54;
     cube(Z-.39,X,Y+h,.42,.02,.055,'#46435d','#56526a','#252340')
    }
   }
   cube(s,l,body+.22,1.8,1.88,.39,paint(v-.55*f,v,'#fff1e1',color,'#441d53'),color,'#462342');
   cube(s-.93,l,body+.2,1.7,.26,.18,'#17132b','#3c3854','#273054');
   for(const d of [-1,1]){
    cube(s-1,l+d*.54,body+.46,.37,.12,.12,'#ffeeac','#fffbce','#ce3854');
    const [X,V]=q(s-1.07,l+.52*d,body+.26);
    oval(X,V,.11*f,.085*f,'#817a92');oval(X,V,.082*f,.062*f,'#1b1836')
   }
   const p=project(s+.13,l,body+1.18),r=f*.62;
   c.save();c.translate(p[0],p[1]);c.rotate(hero?lean*.1:sin(i+s*.1)*.048);
   if(hero||net)for(const d of [-1,1])for(let j=-1;j<=1;j++){
    c.save();c.rotate(j*.51);rect(r*.6*d-(d<0?r*.79:0),-r*.15,r*.79,r*.3,r*.13,color);oval(r*1.36*d,0,r*.23,r*.23,'#242137');c.restore()
   }
   const g=c.createRadialGradient(-r*.34,-r*.52,r*.1,0,0,r*1.1);g.addColorStop(0,'#ffebd6');g.addColorStop(.24,color);g.addColorStop(1,'#571940');
   oval(0,0,r,r,g);rect(-r,-r*.2,r*2,r*.33,r*.08,'#1a1931');rect(-r*.39,-r*.18,r*.78,r*.28,r*.07,'#a6ebff');
   oval(-.22*r,-.64*r,r*.44,r*.11,'#ffffff70');c.restore();
   cube(s-.9,l,body+.7,2.04,.32,.12,'#322344',color,'#140e28');
   if(hero?shield>0:net&&rivals[0].glow>0){
    c.strokeStyle='#8dfdff';c.lineWidth=max(1,.047*f);c.beginPath();c.arc(u,v-f,1.7*f,0,tau);c.stroke();
    oval(u,v-f,1.69*f,1.69*f,paint(v-2.7*f,v+.7*f,'#beffff63','#8afcfe0a','#32d7ff66'));
    c.lineWidth=max(1,.075*f);c.strokeStyle='white';
    for(let j=0;j<3;j++){
     const angle=j*tau/3+(a.reducedMotion?0:anim*2);
     c.beginPath();c.arc(u,v-f,1.61*f,angle,angle+.34);c.stroke()
    }
   }
  }
  function prop(s,k,u,v,f){
   if(night){
    const top=4+sin(s)*2;rect(u-f*.08,v-top*f,f*.16,top*f,.01,'#12112d');
    rect(u-f*.21,v-(top+1.5)*f,.42*f,f*2,f*.1,k>0?'#ff7beb':'#58fff2')
   }else{
    const X=u+k*1.1*f,Y=v-5*f;
    oval(u,v,1.4*f,.18*f,'#1248525c');
    poly([[u-.29*f,v],[u+.29*f,v],[X+.12*f,Y],[X-.16*f,Y]],paint(Y,v,'#633a30','#b27543','#764735'));
    if(f>7)for(let j=1;j<=8;j++){
     const x=u+(X-u)*j/10,y=v-j*.5*f,r=(.28-j*.014)*f;
     poly([[x-r,y],[x+r,y-.08*f],[x+r,y],[x-r,y+.09*f]],'#59302388')
    }
    for(let j=0;j<9;j++){
     const angle=j*tau/9+sin(s)+(a.reducedMotion?0:.04*sin(anim*2+j));
     const dx=3.3*f*cos(angle),dy=1.8*f*sin(angle);
     c.beginPath();c.moveTo(X,Y);
     c.quadraticCurveTo(X+dx*.44,Y+dy*.38-f*1.6,X+dx,Y+dy);
     c.quadraticCurveTo(X+dx*.65,Y+dy*.68-f*.44,X,Y);
     c.fillStyle=['#145447','#19a871','#45b867'][j%3];c.fill()
    }
    oval(X,Y+.1*f,.27*f,.27*f,'#8c532b');oval(X-.4*f,Y+.19*f,.23*f,.23*f,'#743842')
   }
  }
  for(const r of rivals)if(!r.done&&r.z>z-5&&r.z<z+175)entries.push([r.z,()=>driver(r.z,r.x,r.id,max(0,r.hop)*.4)]);
  entries.push([z,()=>driver(z,x,0)]);
  for(const o of objects)if(!o.used&&o.z>cz+2&&o.z<z+166)entries.push([o.z,()=>{
   const p=project(o.z,o.x,.91),f=p[2];
   if(o.kind==='crate'){
    const h=.66+sin(anim*3+o.z)*.15;
    const [U,V]=project(o.z,o.x);
    oval(U,V,.85*f,.21*f,'#130c3159');
    cube(o.z,o.x,h,1.38,1.38,1.38,paint(V-(h+1.38)*f,V-h*f,'#fff4ab','#ffbd36','#f27614'),'#fff8af','#e47621');
    const [u,v,F]=project(o.z-.69,o.x,h+.65);
    if(F>8){
     const tint=paint(v-.58*F,v+.58*F,'#fffce3','#ffe16c','#ffb030');
     rect(u-.56*F,v-.58*F,1.12*F,1.12*F,.13*F,tint);
     for(const d of [-1,1])oval(u+d*.43*F,v-.43*F,.048*F,.048*F,'#a55c26')
    }
    text('?',u,v,F*1.13,'#632e33')
   }else if(o.kind==='pad'){
    strip(o.z-1.6,o.z+1.6,o.x-1.68,o.x+1.68,'#146f97');
    for(let j=-1;j<2;j++){const s=o.z+j;poly([q(s,o.x-1.61),q(s+.68,o.x),q(s,o.x+1.61),q(s-.4,o.x+1.61),q(s+.28,o.x),q(s-.4,o.x-1.61)],(floor(anim*7)%3===j+1)?'#ffffff':'#67fffa')}
   }else{
    const [u,v]=project(o.z,o.x);oval(u,v,f*.66,f*.18,'#1b1631aa');
    poly([[u-f*.49,v],[u,v-f*1.33],[u+f*.49,v]],'#ff5838');
    rect(u-f*.33,v-f*.72,f*.66,f*.24,0,'#fff8d7')
   }
  }]);
  for(let i=1;i<=3;i++){
   const s=len*i;
   if(s>cz+4&&s<z+180)entries.push([s,()=>{
    for(let j=-7;j<7;j++)strip(s,s+1,j,j+1,j%2?'#fff':'#16172c');
    // Leave the shoulder drivable all the way out to the steering limit.
    for(const d of [-1,1])cube(s,d*11.65,0,.47,.48,6,'#332652','#332652','#443974');
    cube(s,0,5.6,23.9,.55,1.5,'#231b48','#8278a4','#362355');
    const [u,v,f]=project(s,0,6.32);text(i===3?'FINISH':'SHU  /  KART',u,v,f,'#ffde91')
   }])
  }
  const {rows,trees}=track(z,project);
  // Continuous ribbons have no transverse seams or pulsing asphalt tiles.
  function band(l,r,color){
   c.fillStyle=color;c.beginPath();
   for(const p of rows)c.lineTo(p.x+l*p.f,p.y);
   for(let i=rows.length-1;i>=0;i--){const p=rows[i];c.lineTo(p.x+r*p.f,p.y)}
   c.closePath();c.fill()
  }
  band(-20,20,night?'#694184':'#ffda90');
  band(-18.5,18.5,night?'#29275a':paint(mid,H,'#99d574','#60ba64','#4f9654'));
  band(-9.6,9.6,night?'#242148':'#559e58');
  band(-verge,verge,night?'#ee528c':'#ea655b');
  band(-7.22,7.22,night?paint(mid,H,'#524266','#2c2b51','#1e203e'):paint(mid,H,'#726d86','#4d506c','#41455e'));
  for(const k of [-1,1]){
   band(k*6.9,k*7.04,night?'#57ffe5':'#fff2ca');
   band(k*6.12,k*6.9,night?k<0?'#49eeff13':'#ff49af13':'#23203f25');
   band(k*8.05,k*8.24,night?'#150e39':'#3e8258');
  }
  for(let i=1;i<rows.length;i++){
   const p=rows[i-1],q=rows[i],step=floor((p.s+q.s)/6);
   function section(l,r,color){
    c.fillStyle=color;c.beginPath();c.moveTo(p.x+p.f*l,p.y);c.lineTo(q.x+q.f*l,q.y);
    c.lineTo(q.x+q.f*r,q.y);c.lineTo(p.x+p.f*r,p.y);c.closePath();c.fill()
   }
   for(const k of [-1,1]){
    if((step&3)<2)section(k*7.22,k*verge,night?'#ebe3fa':'#fff4dd');
    if(step%5===1)section(k*2.31,k*2.44,'#e0e2edc9')
   }
  }
  // Blend the far edge into the water instead of ending in a flat cut.
  const mist=night?'#432952':'#27c9cb';
  c.fillStyle=paint(mid+10,mid+24,mist,mist+'00');c.fillRect(0,mid+10,W,14);
  for(const p of trees)entries.push([p.s,()=>{
   c.save();c.globalAlpha=p.alpha;prop(p.s,p.k,p.u,p.v,p.f);c.restore()
  }]);
  entries.sort((a,b)=>b[0]-a[0]);for(const [,paint] of entries)paint();
  if(wave>0){c.lineWidth=12*wave;c.strokeStyle='#75fcef';c.beginPath();c.ellipse(W/2,430,(1-wave)*600,(1-wave)*225,0,0,tau);c.stroke()}
  if(boost>0&&!a.reducedMotion)for(const k of [-1,1])for(let i=0;i<5;i++){
   const phase=(anim*1.15+i*.37)%1,r=345+phase*165,dy=(i-1.6)*.21;
   c.globalAlpha=.35*sin(phase*PI)*min(1,boost*4);
   poly([[480+k*r,259+dy*r],[480+k*(r+62),259+dy*(r+62)],[480+k*(r+63),261+dy*(r+62)]],'#d6fcff');
   c.globalAlpha=1
  }
  if(a.preview)return;
  if(net){
   const delta=round(z-rivals[0].z);
   rect(20,93,133,31,13,panelColor());
   text((delta>0?'+':'')+delta+' m',86,109,17,delta<0?'#ffc3ab':'#62ffdb');
   if(rivals[0].z>z+3&&rivals[0].z<z+85){
    const [u,v]=project(rivals[0].z,rivals[0].x,2.55);
    if(u>48&&u<912&&v>105){rect(u-40,v-12,80,24,10,panelColor());text(t('RAKİP','RIVAL'),u,v,13)}
   }
  }
  function panelColor(){return '#101834e0'}
  if(abs(x)>half&&clock>2.8){
   const left=x<0?0:W;
   const fog=c.createLinearGradient(left,0,left+(left?-165:165),0);fog.addColorStop(0,'#ff583659');fog.addColorStop(1,'#ff412100');
   c.fillStyle=fog;c.fillRect(0,0,W,H)
  }
  if(boost>0||shield>0){
   const d=boost>0?boost:shield;
   rect(765,93,175,32,15,panelColor());
   rect(775,118,clamp(d/(boost>0?3.2:6),0,1)*155,3,2,'#62ffe1');
   text((boost>0?'TURBO':t('KALKAN','SHIELD'))+'   '+d.toFixed(1)+' s',852,108,16,'#98ffea')
  }
  const panel='#0d1230dc';
  rect(20,18,133,67,18,panel);text(place+(net?' / 2':' / 6'),86,52,32,'#fff7da');
  rect(177,30,589,36,16,panel);text(t('TUR ','LAP ')+lap+'/3',233,49,16);
  rect(295,45,442,7,4,'#524b68');for(const r of rivals)oval(295+442*min(1,r.z/finish),49,5,5,palette[net?1-net.seat:r.id]);oval(295+442*min(1,z/finish),49,8,8,'white');
  rect(792,18,148,67,18,panel);text(round(vel*3.6)+' km/h',866,52,23,'#78ffda');
  if(clock<2.8||flash>0){const v=clock<2.8?Math.ceil(2.8-clock):message;rect(356,108,248,58,18,panel);text(v,480,138,31,'#ffdc6f')}
  const key=(X,label,color=panel)=>{rect(X,498,103,80,23,color);text(label,X+51,538,label.length>3?17:34,'#fff')};
  key(20,'◀');key(138,'▶');key(673,t('FREN','BRAKE'));
  rect(793,498,147,80,23,power?'#da3d61':panel);text(powerName(),866,528,21,power?'white':'#acaac3');text(a.touch?t('DOKUN','TAP'):t('BOŞLUK','SPACE'),866,554,12);
  rect(391,532,178,38,18,panel);text(race.toFixed(2)+' s',480,552,19);
 }
 return {draw,update,key,pointer,receive,resumeNet}
 }
});
})();
