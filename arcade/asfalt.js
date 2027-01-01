(() => {
'use strict';
Arcade.register({
 id:'asfalt',w:960,h:600,title:['Gece Vitesi','Night Shift'],genre:['Yarış','Racing'],
 pitch:['Gün batımından şafağa, kıyı otoyolunda trafiği yar ve turboyu son viraja sakla.','Outrun traffic on a coastal highway from sunset to dawn. Save some boost for the final bend.'],
 help:[
 ['Gaz otomatik. A / D, yön tuşları veya sol alttaki oklarla sür. Viraj içlerine yönel.','You accelerate automatically. Steer into bends with A / D, arrow keys or the arrows on the left.'],
 ['S, ↓ veya fren düğmesiyle yavaşla. Boşluk veya şimşekle turboyu basılı tut.','Brake with S, ↓ or the brake pedal. Hold Space or the lightning pedal to boost.'],
 ['Mavi şeritlerden geç. Araçları sürtünmeden yakın geçerek turbo ve puan kazan.','Drive over blue pads. Pass cars at close range without hitting them to earn boost and points.'],
 ['Zamana karşı üç kapıya ulaş. Grand Prix’de çizgiyi ilk geçen ol.','Beat the clock through three gates or be first across the line in the Grand Prix.']
 ],
 modes:[['Zamana karşı','Time trial'],['Grand Prix','Grand Prix']],accent:'#ff9a72',
 create(a,mode){
 const {ctx:c,w,h,t}=a, gp=mode===1, {sin,cos,PI,abs,floor,min,max,round}=Math;
 const clamp=(n,l,r)=>max(l,min(r,n)), lerp=(u,v,k)=>u+(v-u)*k;
 let seed=7013;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const gates=[1180,2540,4060],finish=gates[2], names=[t('PALMİYE KIYISI','PALM COAST'),t('MOR GEÇİT','VIOLET PASS'),t('ŞAFAK KÖRFEZİ','DAWN BAY')];
 const paint=['#ff2448','#43e6ff','#ffbc32','#c997ff','#82ffbe','#e6eafa','#fe8263','#f253c3','#738ef5'];
 const tau=PI*2;
 const box=(x,y,b,d,col)=>{c.fillStyle=col;c.fillRect(x,y,b,d)};
 function path(...v){c.beginPath();c.moveTo(v[0],v[1]);for(let i=2;i<v.length;i+=2)c.lineTo(v[i],v[i+1])}
 function poly(col,...v){path(...v);c.closePath();c.fillStyle=col;c.fill()}
 function stroke(color,width,...v){path(...v);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 function disc(x,y,r,col){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
 function label(msg,x,y,size=20,color='#fff',align='center',italic=false){
  c.font=(italic?'italic ':'')+'900 '+size+'px Arial,sans-serif';c.fillStyle=color;c.textAlign=align;c.fillText(msg,x,y)
 }
 function grad(y,d,...colors){
  const g=c.createLinearGradient(0,y,0,d); colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
 }
 function glow(x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');box(x-r,y-r,2*r,2*r,g)
 }
 // Bake a panoramic skyline and two layers of scenery for each coast.
 function bitmap(b,d,fn){
  const source=document.createElement('canvas');source.width=b;source.height=d;fn(source.getContext('2d'));return source
 }
 const palettes=[
 ['#220d56','#753799','#e8589a','#ff9458','#ffd678','#72195d','#241048','#160d39','#f762a1'],
 ['#070b31','#19276a','#55379a','#9b4cbb','#f17cc7','#3a307b','#18164d','#090c2b','#9759f9'],
 ['#11265b','#287db2','#e28caa','#ffa785','#ffe799','#6b3b7e','#332359','#1b1844','#ff9ec9']
 ];
 const sky=palettes.map((p,i)=>bitmap(1200,360,q=>{
  const band=q.createLinearGradient(0,0,0,261);
  p.slice(0,5).forEach((col,j)=>band.addColorStop(j/4,col));q.fillStyle=band;q.fillRect(0,0,1200,360);
  for(let j=0;j<260;j++){
   q.globalAlpha=.2+rand()*.64;q.fillStyle='#fff';const size=rand()*1.7;
   q.fillRect(rand()*1200,rand()*158,size,size)
  }
  q.globalAlpha=1;const x=670,y=148,r=i===1?52:94;
  const g=q.createRadialGradient(x,y,0,x,y,265);
  g.addColorStop(0,i===1?'#c5fbffdd':'#ffc661f8');g.addColorStop(1,i===1?'#928eff00':'#fc594700');
  q.fillStyle=g;q.fillRect(330,0,680,320);q.save();q.beginPath();q.arc(x,y,r,0,tau);q.clip();
  let sun=q.createLinearGradient(0,y-r,0,y+r);
  sun.addColorStop(0,i===1?'#ffffff':'#fffba9');sun.addColorStop(1,i===1?'#bba5ff':'#ff4363');
  q.fillStyle=sun;q.fillRect(x-r,0,r*2,y);
  for(let j=0;j<r;j+=11)q.fillRect(x-r,y+j,r*2,i===1?11:10-j*.08);
  q.restore();for(let j=0;j<72;j++){
   q.fillStyle='#ffd8b8';q.globalAlpha=.08+rand()*.25;q.fillRect(rand()*1200,97+rand()*151,14+rand()*155,rand()*3)
  }q.globalAlpha=1
 }));
 const hills=palettes.map((p,i)=>bitmap(1400,350,q=>{
  for(let tier=0;tier<2;tier++){
   const y0=200+tier*36; q.fillStyle=p[5+tier];q.beginPath();q.moveTo(0,350);
   for(let j=0;j<=1400;j+=7){
    const yy=y0+23*cos(j*tau/350)+11*sin(j*tau/140)+4*sin(j*tau/70)-rand()*6;
    q.lineTo(j,yy)
   }
   q.lineTo(1400,350);q.fill()
  }
  for(let j=0;j<135;j++){
   const x=floor(rand()*1400),b=floor(11+rand()*36),top=round(250-((cos((x-220)*tau/700)+1.2)*.5)*(25+rand()*100));
   q.fillStyle=j<67?p[6]:p[7];q.fillRect(x,top,b,330-top);
   if(j%4===0){q.fillRect(x+4,top-7,b-8,9);q.fillRect(x+b/2,top-22,1,22);q.fillStyle='#ff8a99';q.fillRect(x+b/2-1,top-23,3,3)}
   q.fillStyle=j%3===0?'#fd77eb66':'#d4bdf638';q.fillRect(x,top,2,330-top);q.fillRect(x,top,b,1);
   for(let yy=top+5;yy<276;yy+=5)for(let xx=3;xx<b-3;xx+=6)if(rand()<.45){
    q.fillStyle=rand()<.6?'#5fd7ef73':'#ffcb897b';q.fillRect(x+xx,yy,j%3===0?4:2,2)
   }
  }
 }));
 const palm=bitmap(240,380,q=>{
  q.translate(117,376);q.fillStyle='#150c31';q.beginPath();q.moveTo(-10,0);q.quadraticCurveTo(21,-150,-13,-267);q.lineTo(-6,-267);q.quadraticCurveTo(34,-142,11,0);q.fill();
  q.translate(-10,-264);q.lineCap='round';
  for(let j=0;j<12;j++){
   q.save();q.rotate(j*2.4);q.scale(.76+rand()*.26,.88);q.strokeStyle=j%3===1?'#331348':'#1c0c37';q.lineWidth=6;
   q.beginPath();q.moveTo(0,0);q.quadraticCurveTo(57,-36,114,14);q.stroke();
   for(let k=6;k<107;k+=3){
    const yy=-.66*k+.007*k*k;q.lineWidth=3;q.beginPath();q.moveTo(k,yy-3);q.lineTo(k+14,yy+13+17*sin(k/112*PI));q.stroke()
   }
   q.restore()
  }
 });
 const sea=palettes.map((p,i)=>bitmap(980,390,q=>{
  const water=q.createLinearGradient(0,0,0,360);water.addColorStop(0,p[6]);water.addColorStop(.34,'#1c2247');water.addColorStop(1,'#0d1031');q.fillStyle=water;q.fillRect(0,0,980,390);
  for(let d=0;d<1250;d++){
   const x=rand()*980,y=rand()**2*380;
   q.fillStyle=(abs(x-570)<90+y*.7?p[8]:d%2===0?'#bea9ff':'#76f0ff')+(x>435&&x<650?'73':'33');
   q.fillRect(x,y,2+rand()*(y*.45+16),1+y*.005)
  }
 }));
 const route=gp?1.08:1;
 let x=0,s=0,v=0,lean=0,steer=0,gate=0,time=0,clock=28,start=2.7,heading=0,boost=53,boosting=false;
 let points=0,msg='',note=0,bump=0,finished=false,ending=0,won=false,place=8,passes=0,shake=0;
 let boostView=0,braking=false;
 const touches=new Map(),sparks=[];
 const curve=z=>(.00192*sin(z/125)+.00125*sin(z/64+.6)+.00073*sin(z/268))*min(1,max(0,(z-130)/200))*route;
 const elev=z=>11*sin(z/238-1)+4.2*sin(z/77+1.4);
 const traffic=[];
 function addCar(z,lane,spd,i,rival=false){traffic.push({z,lane,x:lane*3.33,spd,cruise:spd,i,rival,collided:false,phase:rand()*tau,passed:false})}
 for(let j=0;j<7&&gp;j++)addCar(19+floor(j/2)*24,j%2===0?-1:1,49+j*1.64,j+1,true);
 for(let z=135;z<finish-150;z+=67+rand()*103){
  const lane=floor(rand()*3)-1;
  addCar(z,lane,13+rand()*15,1+floor(rand()*8));
  if(rand()<.4)addCar(z+rand()*20,lane===1?0:lane+1,21,1+floor(rand()*8))
 }
 const pads=[];for(let i=0;i<16;i++)pads.push({z:176+i*246,x:[0,-3.33,3.33,0,3.33,-3.33][i%6],taken:false});
 // The full width includes mirrors. Resolve traffic front to back at each
 // fixed step. A damage cooldown should never disable the physical body.
 const carWidth=2.39,carLength=4.4,player={},order=[player,...traffic];
 function advanceTraffic(dt,oldX){
  Object.assign(player,{x:oldX,z:s,spd:v});
  order.sort((a,b)=>b.z-a.z);
  for(const car of order)car.previous=car.z;
  const contact=car=>{
   car.collided=true;
   if(bump>0)return;
   bump=1.35;shake=.42;a.sfx('hit',.72);explode(18,'#ffb849')
  };
  for(let j=0;j<order.length;j++){
   const car=order[j];
   let desired=x;
   if(car!==player){
    const pace=car.rival?48+car.i*1.56+3*sin(time*.35+car.phase):car.cruise;
    car.spd=lerp(car.spd,pace,dt);
    // Rivals overtake only when a complete lane change is possible.
    if(car.rival&&abs(car.x-car.lane*3.33)<.18){
     for(let i=j-1;i>=0;i--){
      const front=order[i],dist=front.z-car.z;
      if(dist>34)break;
      if(dist<7||front.spd>=pace-4||abs(front.x-car.x)>=carWidth)continue;
      const lane=[0,-1,1].find(l=>abs(l-car.lane)===1&&order.every(q=>q===car||abs(q.z-car.z)>29||abs(q.x-l*3.33)>carWidth));
      if(lane!==undefined)car.lane=lane;
      break
     }
    }
    desired=car.x+clamp(car.lane*3.33-car.x,-5.5*dt,5.5*dt)
   }
   // Side contact constrains steering rather than teleporting either car.
   if(desired!==car.x){
    for(const q of order){
     if(q===car||abs(q.previous-car.z)>=carLength-1e-6||abs(desired-q.x)>=carWidth-1e-6)continue;
     if(q===player||car===player)contact(q===player?car:q);
     desired=q.x+(car.x<q.x?-carWidth:carWidth)
    }
   }
   car.x=desired;
   let target=car.z+car.spd*dt;
   for(let i=j-1;i>=0;i--){
    const front=order[i];
    if(front.previous-target>=carLength)break;
    if(front.z-target>=carLength)continue;
    if(abs(front.x-car.x)>=carWidth-1e-6)continue;
    if(car===player){
     if(bump<=0)car.spd=max(11,min(car.spd*.48,front.spd*.86));
     contact(front)
    }
    car.spd=min(car.spd,front.spd);
    target=min(target,front.z-carLength)
   }
   car.z=target
  }
  x=player.x;s=player.z;v=player.spd
 }
 const keys=a.keys, pressed=(...codes)=>codes.some(k=>keys.has(k));
 function say(str,sec=1.3){note=sec;msg=str}
 function explode(n,color){
  for(let j=0;j<n;j++)sparks.push({x:480+(rand()-.5)*118,y:485,vx:rand()*600-300,vy:-rand()*300,color,l:.25+rand()*.27})
 }
 const best=Number(a.load('best'+mode,0))||0;
 function update(dt){
  time+=dt;note-=dt;bump-=dt;shake-=dt;
  for(let i=sparks.length-1;i>=0;i--){
   const p=sparks[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=650*dt;if((p.l-=dt)<0)sparks.splice(i,1)
  }
  if(finished){
   if((ending-=dt)<=0){
    const old=best>0?t('  •  Rekor ','  •  Best ')+max(best,floor(points)):'';
    a.save('best'+mode,max(best,floor(points)));
    a.end({won,title:won?t('Kıyının kralı','King of the coast'):gp?t('Yarış bitti','Race complete'):t('Süre doldu','Out of time'),
    text:(gp?place+' / 8  •  ':'')+floor(s)+' m  •  '+passes+t(' sollama',' passes')+old,score:floor(points)})
   }return
  }
  if(start>0){let prev=Math.ceil(start);start-=dt;if(prev!==Math.ceil(start))a.sfx(start<=0?'bell':'tap',start<=0?1.5:1);return}
  let direction=Number(pressed('KeyD','ArrowRight'))-Number(pressed('KeyA','ArrowLeft'));
  let gas=pressed('Space','ArrowUp','KeyW'),brake=pressed('ArrowDown','KeyS');
  for(const key of touches.values()){if(key==='boost')gas=true;else if(key==='brake')brake=true;else direction+=key}
  const turf=abs(x)>4.8;
  const turbo=gas&&!brake&&!turf&&boost>(boosting?.05:5)&&bump<0;
  if(turbo&&!boosting)a.sfx('boost');boosting=turbo;braking=brake;
  boostView=lerp(boostView,turbo?1:0,1-Math.exp(-dt*8));
  boost=clamp(boost+dt*(boosting?-31:1.15),0,100);
  const speed=turf?28:boosting?91:66;
  v=brake?max(16*min(1,v/16),v-42*dt):v<speed?min(speed,v+dt*(boosting?26:18-11*v/66)):max(speed,v-(turf?32:12)*dt);
  const k=curve(s);
  steer=lerp(steer,clamp(direction,-1,1),dt*11);
  lean=lerp(lean,steer*.6+k*v*2.5,dt*6);
  const oldX=x,oldS=s;
  x=clamp(x+(steer*(5.9+.052*v)-k*v*v*.34)*min(1,v/14)*dt,-5.55,5.55);
  if(turf&&bump<0&&rand()<.16)explode(1,'#ffc78b');
  advanceTraffic(dt,oldX);
  heading+=(s-oldS)*k;clock-=dt;points+=(s-oldS)*.45;
  for(const car of traffic){
   const d=car.z-s,dx=abs(x-car.x);
   if(!car.passed&&d<-3.6){
    car.passed=true;
    if(!car.collided){passes++;points+=100;
     if(dx<2.85&&bump<0){points+=250;boost=min(100,boost+18);say(t('KIL PAYI','CLOSE CALL')+'  +350',.85);a.sfx('coin',1.16)}
    }
   }
  }
  place=1+traffic.filter(q=>q.rival&&q.z>s).length;
  for(const pad of pads)if(!pad.taken&&abs(pad.z-s)<3.3&&abs(pad.x-x)<1.36){
   pad.taken=true;v=max(v,75);boost=min(100,boost+30);points+=250;explode(10,'#52faff');say(t('TURBO +30','BOOST +30'),.9);a.sfx('boost',1.15)
  }
  if(s>=gates[gate]){
   gate++;if(gate<3){
    clock+=gate===1?23:25;points+=600;say(names[gate]+(gp?'':gate===1?'   +23 s':'   +25 s'),2);a.sfx('score')
   }
  }
  if((!gp&&clock<=0)||gate===3){
   finished=true;won=gate===3&&(!gp||place===1);ending=1.3;boosting=false;s=min(s,finish);
   if(gate===3){points+=gp?(9-place)*500:round(max(0,clock)*100);explode(32,'#ffe782')}
  }else if(!gp&&clock<5&&floor(clock+dt)>floor(clock))a.sfx('alert',1.12);
 }
 function pointer(type,px,py,id){
  if(type==='up'||type==='cancel'){touches.delete(id);return}
  if(type==='down'||touches.has(id))touches.set(id,px<480?(px<134?-1:1):px<820?'brake':'boost')
 }

 // Perspective in metres. The camera follows the road tangent, never the car's steering.
 function carArt(px,py,size,i,tilt,rival,hero){
  if(size<2||px-size>w||px+size<0||py-size>h)return;
  c.save();c.translate(px,py);c.scale(size/200,size/200);c.rotate(tilt*.055);
  const color=paint[i];c.fillStyle='#0a061eaf';c.beginPath();c.ellipse(0,-1,119,12,0,0,tau);c.fill();
  if(hero||size>51){
   // Short pools of tail light reflected on the wet asphalt.
   for(const k of [-1,1]){
    const tint=hero&&braking?'#ff3536ac':'#ee245355';
    poly(grad(-9,40,tint,'#ff153100'),k*40,-9,k*91,-9,k*105,40,k*52,40)
   }
   const lamp=c.createRadialGradient(0,1,2,0,1,104);lamp.addColorStop(0,hero?(boosting?'#28ffff':'#5abfff'):'#ff6d6d');lamp.addColorStop(1,'#11002800');
   c.save();c.scale(1,.22);box(-108,-99,216,209,lamp);c.restore()
  }
  for(const side of [-1,1]){
   box(side*81-13,-45,26,48,'#0c081c');box(side*81-13,-10,26,3,'#211328')
  }
  const dx=tilt*22;
  poly(color,-97,-38,-93,-66,-77,-75,dx-56,-103,dx-40,-108,dx+40,-108,dx+56,-103,77,-75,95,-65,97,-38);
  poly('#ffecce88',dx-53,-104,dx-41,-109,dx+41,-109,dx+50,-105);
  poly(grad(-102,-66,'#6e4487','#211638','#100d23'),-72,-72,dx-52,-102,dx+52,-102,72,-72);
  for(let j=0;j<4;j++)stroke('#ca92ca5c',1.5,dx*(1-j/4)-51-j*4,-97+j*6,dx*(1-j/4)+51+j*4,-97+j*6);
  for(const k of [1,-1]){
   poly(color,68*k,-73,104*k,-78,106*k,-68,83*k,-65);
   poly('#240d3b99',k*72,-73,k*105,-73,k*105,-68,k*85,-67)
  }
  poly(color,-101,-62,-79,-71,79,-71,101,-62,97,-19,83,-10,-83,-10,-97,-19);
  poly('#ffe0bd88',-99,-61,-81,-73,82,-73,99,-61,85,-68,-84,-68);
  poly(grad(-43,-10,'#2503313d','#24072b99'),-101,-43,101,-43,97,-19,83,-10,-83,-10,-97,-19);
  if(size>65){
   const shine=(time*.79+i*.62)%1*132-61;
   poly('#ffeadb55',shine-20,-67,shine,-67,shine+21,-60,shine+8,-60);
   for(const d of [-1,1])stroke('#ffebd880',2,d*97,-54,d*94,-24,d*84,-17)
  }
  poly('#180f28',-96,-58,96,-58,89,-36,45,-36,31,-44,-31,-44,-45,-36,-89,-36);
  poly('#090923',-93,-20,-47,-24,47,-24,93,-20,83,-8,-83,-8);
  for(const k of [-1,1]){
   if(size>50){c.shadowColor=boosting&&hero?'#66eaff':'#ff2146';c.shadowBlur=hero&&braking?24:10}
   for(let j=0;j<3;j++)poly('#ff445a',k*(41+j*17),-54,k*(55+j*17),-54,k*(52+j*17),-41,k*(38+j*17),-41);
   stroke(hero&&braking?'#fffceb':'#ffe3b9',hero&&braking?6:3,k*41,-51,k*88,-51);c.shadowBlur=0;
   disc(k*65,-16,8,'#a497b2');disc(k*65,-16,6,'#111023');
   if(hero&&boosting){
    const len=28+10*sin(time*50+k);
    poly('#1dd5ffb4',k*65-9,-16,k*65+9,-16,k*67,len);poly('#f8ffff',k*65-4,-16,k*65+4,-16,k*65,len*.73)
   }
  }
  if(hero&&braking)box(-24,-87,48,4,'#ff6950');
  box(-24,-39,48,15,'#f5e6d7');
  if(size>48)label('ERA '+(i?i:'01'),0,-27,12,'#291234');
  if(hero||rival){box(-70,-76,7,12,'#1a1030');box(63,-76,7,12,'#1a1030');box(-97,-81,194,8,'#140c28');box(-97,-81,194,2,color)}
  if(rival&&size>22){poly('#ffe26b',-12,-140,12,-140,0,-125)}
  c.restore()
 }
 function draw(){
  const phase=s>2350?2:s>980?1:0;
  const mix=phase?clamp((s-(phase===1?980:2350))/400,0,1):1;
  const horizon=234+5*sin(s/65),F=a.reducedMotion?488:488-53*boostView;
  const jitter=a.reducedMotion?0:max(0,shake)*7+max(0,abs(x)-4.85)*2;
  c.save();c.translate(cos(time*114)*jitter,sin(time*132)*jitter);
  box(-8,-8,976,616,'#130e2b');
  function scene(i,alpha){
   c.globalAlpha=alpha;c.drawImage(sky[i],-120-85*sin(heading*3),-6);
   const shift=(-heading*406+4200)%1400;
   c.drawImage(hills[i],shift-1400,horizon-265);c.drawImage(hills[i],shift,horizon-265);
   c.globalAlpha=1
  }
  if(mix<1)scene(phase-1,1);scene(phase,mix);
  const p=palettes[phase],e=elev(s),slope=(elev(s+4)-e)/4;
  if(mix<1)c.drawImage(sea[phase-1],-10,horizon-3);
  c.globalAlpha=mix;c.drawImage(sea[phase],-10,horizon-3);c.globalAlpha=1;
  const road=[];
  let offset=0,theta=0;
  const ds=s%2,base=floor(s/2);
  const objects=Array.from({length:166},()=>[]);
  function add(z,data){const slot=round((z-s+ds)/2);if(slot>=-2&&slot<156)objects[slot+4].push(data)}
  for(const car of traffic)if(car.z>s-4&&car.z<s+310)add(car.z,{kind:0,v:car});
  for(const pad of pads)if(!pad.taken)add(pad.z,{kind:1,v:pad});
  for(let j=0;j<3;j++)add(gates[j],{kind:2,v:j});
  for(let j=-2;j<=156;j++){
   let z=j*2-ds;
   if(z>0){theta+=curve(s+z)*2;offset+=theta*2}
   const d=max(.6,6.4+z),u=F/d;
   road[j+4]={x:480+(offset-x)*u,y:horizon+(3.6+e-elev(s+z)+slope*z)*u,u}
  }
  for(let j=155;j>=-2;j--){
   const n=j+base,near=road[j+4],far=road[j+5];
   const {x:b,y:y0,u:l}=near,{x:d,y:y1,u:r}=far;
   if(y1>h+32&&!objects[j+4].length)continue;
   const lane=(u,v,color)=>poly(color,b+u*l,y0+1,b+v*l,y0+1,d+v*r,y1-.5,d+u*r,y1-.5);
   if(y0>=y1){
    if(phase===1)box(-6,y1-.5,972,y0-y1+1.5,n%3===0?'#261b4655':'#22183855');
    lane(-7.3,7.3,'#362654');lane(-5.39,5.39,n%6<3?'#231f39':'#211e36');
    if(l>5)for(const k of [-1,1]){
     const edge=k<0?'#42deff':'#ff4baa';
     for(let m=0;m<3;m++)lane(k*(4.84-.27*m),k*(4.58-.27*m),edge+['26','15','0c'][m]);
     if(n%10<4){
      const shift=.12*sin(2*n),color=edge+['2b','20','17','0d'][n%10];
      lane(k*(2.6+shift),k*(4.38+shift),color)
     }
    }
    for(let k of [-1,1]){
     lane(k*5,k*5.36,n%4<2?p[8]:'#f2cfee');lane(k*4.86,k*4.92,'#ffd9f5');
     lane(k*6.9,k*7.18,'#120c2e');if(n%6<3)lane(k*1.6,k*1.69,'#edcce9');
     if(n%4===0)lane(k*6.5,k*24,'#65598825')
    }
    lane(-.3,.3,'#56445622');if(n%7===3)lane(2.36,2.39,'#ffffee26');
   }
   if(j<120)for(let k of [-1,1]){
    const x0=b+k*7.04*l,x1=d+k*7.04*r;
    if(n%3===0)box(x0-.07*l,y0-.81*l,.14*l,.84*l,'#b664b5');
    poly('#5b3e88',x0,y0-.78*l,x1,y1-.78*r,x1,y1-.48*r,x0,y0-.48*l);
    stroke(k===1?'#fd7acf':'#69efff',max(.5,.047*l),x0,y0-.78*l,x1,y1-.78*r);
    if(n%10===0){
     let px=b+k*8*l;
     if(phase!==1&&n%20===0)c.drawImage(palm,px-4*l,y0-12*l,8*l,12*l);
     else{
      box(px-.08*l,y0-6*l,.16*l,6*l,'#0a1230');stroke('#170e36',max(1,.15*l),px,y0-5.9*l,px-k*1.3*l,y0-6.34*l,px-k*2.34*l,y0-6.34*l);
      stroke('#bcefff',max(.85,.1*l),px-k*1.3*l,y0-6.25*l,px-k*2.34*l,y0-6.25*l);
      if(l>4)glow(px-k*2*l,y0-6.25*l,2*l,'#5adcff66')
     }
    }
    const bend=curve(n*2);
    if(n%8===3&&bend*k<-.001){
     const px=b+k*7.6*l;box(px-l*.65,y0-l*2.3,1.3*l,1.3*l,'#ffcd42');
     stroke('#301d40',max(.6,.27*l),px+k*l*.22,y0-l*2.14,px-k*l*.26,y0-l*1.65,px+k*l*.22,y0-l*1.14)
    }
   }
   const group=objects[j+4];
   if(group.length>1)group.sort((p,q)=>q.kind-p.kind||(p.kind===0?q.v.z-p.v.z:0));
   for(const {kind,v:item} of group){
    if(kind===0){
     const z=item.z-s,u=F/(6.4+z);
     if(z>0||abs(x-item.x)>1.28)carArt(b+x*l+(item.x-x)*u,horizon+(3.6+e-elev(item.z)+slope*z)*u,2.07*u,item.i,0,item.rival,false)
    }else if(kind===1){
     const middle=b+item.x*l;
     poly('#04d0ff5e',middle-l,y0+1.1*l,middle+l,y0+1.1*l,middle+l*.68,y0-.4*l,middle-l*.68,y0-.4*l);
     for(let q=0;q<3;q++)stroke('#70ffff',max(1,l*.09),middle-.68*l,y0+q*.38*l,middle,y0+q*.38*l-.22*l,middle+.68*l,y0+q*.38*l)
    }else{
     for(let k of [-1,1])box(b+k*7.1*l-.18*l,y0-5.5*l,l*.36,5.5*l,'#ffd17b');
     box(b-7.28*l,y0-5.6*l,14.56*l,1.4*l,'#391f59');box(b-7.28*l,y0-5.6*l,14.56*l,.11*l,'#ffd373');
     if(l>4)label(item===2?t('FİNİŞ','FINISH'):t('KAPI ','GATE ')+(item+1),b,y0-4.56*l,l*.93,'#fff','center',true)
    }
   }
  }
  c.restore();
  if(boosting&&!a.reducedMotion){
   for(let j=0;j<31;j++){
    const k=j%2?1:-1,m=(j*.773+time*1.7)%1,yy=(j*133)%655;
    stroke('#d7edff88',j%4+1,480+k*(220+m*310),yy,480+k*(232+m*394),yy+(yy-260)*m*.21)
   }
  }
  carArt(480,horizon+3.6*F/6.4+(a.reducedMotion?0:sin(time*23)*.7),2.29*F/6.4,0,lean,false,true);
  for(const p of sparks)box(p.x,p.y,4,6,p.color);
  hud()
 }
 function hud(){
  box(0,0,960,105,grad(0,105,'#0e0a27eb','#100b2500'));
  const mint='#87ffff',amber='#ffcf71';
  label(String(round(v*3.6)).padStart(3,'0'),25,62,49,'#fff','left',true);
  label('KM/H',130,59,17,mint,'left',true);
  label(gp?place+' / 8':max(0,clock).toFixed(1)+' s',480,56,40,!gp&&clock<5?'#ff777d':'#fff','center',true);
  label(String(floor(points)).padStart(6,'0'),935,53,34,amber,'right',true);
  box(235,75,490,6,'#201632');box(235,75,s/finish*490,6,mint);
  for(let g of gates)box(235+g/finish*490-3,71,6,14,amber);
  disc(235+s/finish*490,78,7,'#fff');
  label((gate+1>3?3:gate+1)+' / 3  •  '+max(0,round((gates[min(gate,2)]-s)))+' m',935,81,18,'#fff','right');
  if(start>0||time<3.35||note>0||finished){
   const large=start>0||time<3.35;
   const txt=finished?(won?t('ZAFER','VICTORY'):gp?t('FİNİŞ','FINISH'):t('SÜRE DOLDU','TIME UP')):start>0?Math.ceil(start):large?t('GAZLA!','GO!'):msg;
   const y=large?196:151;
   poly('#150929df',290,y+15,313,y-(large?52:30),670,y-(large?52:30),648,y+15);
   label(txt,480,y,large?50:23,amber,'center',true);
   if(start>0){box(356,90,248,34,'#140d33af');label(names[0],480,115,20,'#fff','center',true)}
  }
  box(0,528,960,72,grad(528,600,'#0c092200','#0c0922ec'));
  label('TURBO',338,570,17,mint,'left',true);
  for(let j=0;j<16;j++){
   const u=410+j*13.5;
   poly(j<floor(boost*.16)?mint:'#4e4369',u,576,u+6,555,u+16,555,u+10,576)
  }
  const holds=[...touches.values()];
  for(const [px,id,key] of [[73,-1,'A'],[192,1,'D'],[762,'brake','S'],[881,'boost',t('BOŞLUK','SPACE')]]){
   const active=holds.includes(id)||(id==='boost'?boosting:id==='brake'?pressed('KeyS','ArrowDown'):id*steer>.3);
   const col=id==='brake'?'#ff9a96':id==='boost'?mint:'#f0e6ff';
   c.save();c.translate(px,526);c.beginPath();c.roundRect(-53,-47,106,100,22);c.fillStyle=active?'#6655abae':'#140d33a8';c.fill();c.lineWidth=2;c.strokeStyle=col;c.stroke();
   const y=a.touch?3:-7;
   if(id==='boost')poly(mint,-3,y-22,16,y-22,5,y-4,18,y-4,-14,y+25,-4,y+6,-19,y+6);
   else if(id==='brake'){box(-15,y-16,10,32,col);box(5,y-16,10,32,col)}
   else stroke(col,7,-id*8,y-18,id*11,y,-id*8,y+18);
   if(!a.touch)label(key,0,38,17,col);c.restore()
  }
 }
 return {update,draw,pointer}
 }
});
})();
