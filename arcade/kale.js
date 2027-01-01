(() => {
'use strict';
Arcade.register({
 id:'kale',w:960,h:600,title:['Kale Kuşatması','Castle Siege'],genre:['Gerçek zamanlı strateji','Real-time strategy'],accent:'#ffcd72',
 pitch:['İki köprü, tek sancak. Süvariyi öne sür, koçbaşını koru ve rakip kalenin kapılarını kır.','Two bridges, one banner. Send cavalry ahead and escort your battering ram to the enemy gate.'],
 modes:[['Meydan savaşı','Skirmish'],['Son savunma','Last stand'],['Başkomutan','Commander']],
 onlineOnly:true,
 onlineHelp:[
 ['Odayı kuran soldaki mavi, arkadaşı sağdaki kızıl kaleyi yönetir. Geri sayım bitince iki taraf da 85 altınla başlar.','The host holds the blue keep on the left. Their friend commands the red keep on the right. Both start with 85 gold after the countdown.'],
 ['Köprüyü seçip bir karta dokun veya kartı köprüye sürükle. Klavyede Q / E ile köprü seç, 1–4 ile birlik çıkar.','Tap a bridge then a card, or drag a card onto the bridge. On a keyboard choose Q / E then train a unit with 1–4.'],
 ['Kalkanlılarla okçularını ve koçbaşını koru. Süvari hücum eder. Her sancak altın sağlar ve 6 saniyede bir düşman kalesini vurur.','Shield the archers and ram with guards. Riders charge. Each banner pays extra gold and strikes the enemy keep every 6 seconds.'],
 ['Gücün dolunca Boşluk ile seçili köprüye ateş aç veya F ile onar. Rakibin kalesini yık ya da süre biterken daha çok canın kalsın.','At full power use Space for a volley on the selected bridge or F to repair. Break the other castle or finish with more health.']
 ],
 help:[
 ['Mavi kale senin. Üst veya alt köprüye dokun ya da Q / E ile seç. İlk birliğini gönderdiğinde savaş başlar.','Defend the blue castle. Tap a bridge or select it with Q / E. Your first deployment starts the battle.'],
 ['Altınla birlik al. 1–4 tuşlarını kullan, kartlara dokun veya kartı köprüye sürükle. Kalkanlılar okları keser, atlılar hücum eder.','Spend gold with 1–4, tap a card or drag it to a bridge. Shields block arrows and riders charge.'],
 ['Okçuları koru. Koçbaşı kapıları kırar. Ortadaki sancağı geçince altın kazanırsın ve sancaktan düşman kalesine ateş açılır.','Screen your archers. Rams crush gates. Capture a banner to earn extra gold and fire on the enemy keep.'],
 ['Güç dolunca Boşluk seçili köprüye yaylım ateşi açar. F ile kaleni onarıp korumayı da seçebilirsin.','At full power press Space for a volley on the selected bridge, or F to repair and shield your keep.'],
 ['Kaleyi yık veya süre sonunda daha çok canın kalsın. Son savunmada süre dolana kadar ayakta kalman yeterli.','Destroy the enemy castle or lead on health at time. In Last Stand you only need to survive.']
 ],
 create(a,mode){
 const {t}=a,W=960,H=600,pi=Math.PI,sn=Math.sin,cs=Math.cos,min=Math.min,max=Math.max,abs=Math.abs;
 const net=a.net,guest=net?.seat===1,host=!!net&&!guest,seat=guest?1:0;
 const hard=!net&&mode===2,hold=!net&&mode===1,duration=hold?85:hard?120:105;
 const ground=[254,391],gates=[121,839],sgn=i=>1-i*2;
 const black='#171831',paper='#fff6dd',gold='#ffcc68',ice='#83f8fd',bright=['#55e8f5','#ff7764'],mid=['#2072bf','#c63c48'],dark=['#143b68','#722848'];
 const titles=[t('Kalkan','Guard'),t('Okçu','Archer'),t('Süvari','Rider'),t('Koçbaşı','Ram'),t('Yaylım','Volley'),t('Onar','Repair')];
 const units=[
  {cost:26,hp:155,spd:43,range:39,cool:2.5,atk:21,delay:1.06},
  {cost:32,hp:72,spd:52,range:175,cool:3.4,atk:24,delay:1.08},
  {cost:42,hp:140,spd:94,range:55,cool:4,atk:29,delay:.87},
  {cost:55,hp:277,spd:36,range:56,cool:7,atk:19,delay:1.58}
 ];
 // Half-widths include helmets, wheels and bows. Weapon tips may reach a rival.
 const radius=[22,25,33,29];
 const spacing=(k,j)=>radius[k]+radius[j]+3;
 const fort=[0,1].map(i=>({i,x:gates[i],hp:760,max:760,base:true,cash:i&&!net?(hold?119:hard?80:65):85,mana:45,ward:0,fire:[.6,.6],hurt:0,cd:[0,0,0,0],kills:0,flags:0}));
 const laneOwner=[-1,-1],captureTime=[0,0],army=[],bolts=[],debris=[],ripples=[];
 const sky=document.createElement('canvas');sky.width=1920;sky.height=1200;let c=sky.getContext('2d');c.scale(2,2);
 let seed=127+mode,pr=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const rnd=()=>Math.random(),clamp=(n,l,h)=>min(h,max(l,n)),mix=(x,y,q)=>x+(y-x)*q;
 let time=0,age=0,lane=0,over=false,delay=0,active=false,ai=.9,wave=0,shiver=0,red=0,serial=0,down=null,toast='',fade=0;
 let countdown=net?3:0,seq=0,seen=0,sendIn=0,frameAge=0,lastOrder=-1,feedback=0;
 const clashes=[],shine=[0,0,0,0,0,0];
 function col(x,y,x2,y2,...colors){const g=c.createLinearGradient(x,y,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
 function fill(f){c.fillStyle=f;c.fill()}
 function stroke(s,n){c.strokeStyle=s;c.lineWidth=n;c.stroke()}
 function box(x,y,w,h,f,r=0,s,n=2){
  if(w<=0||h<=0)return;c.beginPath();c.roundRect(x,y,w,h,r);fill(f);if(s)stroke(s,n)
 }
 function dot(x,y,rx,ry,f,s,n=2){c.beginPath();c.ellipse(x,y,rx,ry,0,0,pi*2);fill(f);if(s)stroke(s,n)}
 function path(points,f,s,n=2){c.beginPath();for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);if(f){c.closePath();fill(f)}if(s)stroke(s,n)}
 function line(p,s,n=2){path(p,null,s,n)}
 function text(v,x,y,size,f=paper,lim=930,align='center'){
  c.textAlign=align;c.textBaseline='middle';c.font='900 '+size+'px Inter, Arial, sans-serif';c.fillStyle=f;c.fillText(v,x,y,lim)
 }
 function arch(x,y,w,h,f){
  c.beginPath();c.moveTo(x-w,y);c.lineTo(x-w,y-h+w);c.arc(x,y-h+w,w,pi,2*pi);c.lineTo(x+w,y);c.closePath();fill(f)
 }
 function banner(x,y,i,s=1){
  c.save();c.translate(x,y);c.scale(s*(i===1?-1:1),s);
  line([0,29,0,-4],'#292548',3);dot(0,-4,3,3,gold);
  const y1=3*sn(time*5+x),y2=2*sn(time*5+x+1);
  path([0,0,13,y1,33,y2,27,8+y2,35,18+y2,13,16+y1,0,18],i<0?'#9f7346':mid[i],'#302542',1.4);
  path([2,1,13,y1+1,33,1+y2,14,7+y1],i<0?gold:bright[i]);path([11,4,16,9,11,14,6,9],paper);
  c.restore()
 }
 function landscape(){
  c.lineJoin='round';c.lineCap='round';
  const colors=[['#443a83','#df7791','#ffda88','#598ba1','#295270'],['#202856','#497bb5','#a7ebf1','#32659e','#163f73'],['#331f53','#cb4b67','#ffa559','#8c5577','#513664']][mode];
  box(0,0,W,461,col(0,0,0,225,...colors.slice(0,3)));
  const sx=548,sy=126;
  const glow=c.createRadialGradient(sx,sy,20,sx,sy,161);glow.addColorStop(0,hold?'#dfffffc9':'#ffe0a0ce');glow.addColorStop(1,'#fff2b000');
  box(293,0,500,340,glow);dot(sx,sy,42,42,hold?'#e9faff':'#fff4be');
  if(hold)dot(sx+18,sy-19,40,40,'#6c91be');
  for(let i=0;i<65;i++){
   let x=pr()*970,y=36+pr()*104;
   dot(x,y,9+pr()*79,1+pr()*3,'#ffe8be3a');
   if(hold)dot(x,y,1,1,'#fffef1b8')
  }
  for(let l=0;l<3;l++){
   const base=222+l*20,fill=['#a97091','#705e8b','#484876'],shadow=['#694d805c','#382e6b75','#28256183'];
   for(let x=-65;x<1130;x+=41+pr()*50){
    let y=60+pr()*42+l*43+88*Math.exp(-((x-545)**2)/16000),s=111+pr()*124;
    path([x-s,base,x-s*.47,y+41,x-s*.31,y+44,x,y,x+32,y+31,x+49,y+34,x+s,base],hold?['#6898c3','#426b97','#334e7d'][l]:fill[l]);
    path([x,y,x+32,y+31,x+49,y+34,x+s,base,x+s*.26,base,x-6,y+45,x+4,y+36],shadow[l]);
    if(l<2)path([x-47,y+40,x,y,x+29,y+29,x+12,y+23,x+4,y+29,x-4,y+13,x-21,y+32,x-25,y+22],hold?'#e1f8ffcd':'#fbd2b6a6')
   }
  }
  for(let j=0;j<210;j++){
   const x=pr()*W,y=220+pr()*14,h=11+29*pr();
   path([x-6,y,x,y-h,x+7,y],'#30345c')
  }
  box(0,231,960,240,col(0,231,0,470,colors[3],colors[4],'#202544'));
  for(let i=0;i<370;i++){
   let x=pr()*960,y=pr()*247+230;
   box(x,y,pr()*58+3,pr()*2+.5,x>460&&x<622?'#ffe49f61':'#91e6e733',1)
  }
  for(let z=0;z<2;z++){
   let y=ground[z],light=hold?'#bcd6e2':'#e7c391',base=hold?'#718eac':'#a07467';
   for(let j=0;j<7;j++){
    const x=10+j*135;
    box(x,y+10,135,98,'#53435c');
    arch(x+67.5,y+109,53,81,'#242b4a');
    arch(x+67.5,y+110,47,73,col(0,y+40,0,y+105,'#171f39',colors[4]));
    for(let n=0;n<11;n++){
     const q=pi+(n+.5)*pi/11;c.save();c.translate(x+67+cs(q)*57,y+81+sn(q)*57);c.rotate(q+pi*.5);box(-7,-5,14,11,n%2?'#8b7281':'#a48785',1);c.restore()
    }
    box(x-7,y+26,15,69,'#806078');
    for(let n=0;n<5;n++)box(x-8,y+29+n*14,17,2,'#b68c80')
   }
   box(0,y-22,960,44,base);
   for(let j=0;j<18;j++)box(54*j,y-21,52,18,light,1);
   box(0,y-17,960,37,col(0,y-17,0,y+22,'#8e7272',light,'#b3877c'));
   for(let j=0;j<78;j++){
    const x=pr()*960;
    box(x,y+pr()*26-12,5+pr()*21,2,pr()>.5?'#e6dab280':'#6a495341',1)
   }
   box(0,y+20,960,7,'#483951');
   for(let j=0;j<35;j++)box(28*j,y+17,27,7,j%2?'#c29279':'#dbb689',1);
   for(let j=0;j<4;j++){
    let x=207+j*182;
    box(x-4,y-49,8,30,'#5f4560');box(x-6,y-53,12,10,'#ffd983',2,'#6d4261');
    path([x-9,y-54,x,y-62,x+9,y-54],'#45344b');dot(x,y-48,13,13,'#ffaf342e')
   }
  }
  for(let side of [0,1]){
   c.save();c.translate(side*960,0);c.scale(sgn(side),1);
   const stone=hold?'#9db7cb':'#bd93a4',shade=hold?'#5d759b':'#815b79';
   function turret(x,y,w){
    box(x-w,y,w*2,440-y,stone);box(x+w*.35,y,w*.65,440-y,shade);
    for(let h=y+6;h<434;h+=13){
     box(x-w,h,2*w,1,'#2a234731');
     for(let j=0;j<3;j++)box(x-w+pr()*w*1.9,h+1,1.4,11,'#28204131')
    }
    for(let h=y+38;h<424;h+=68){
     arch(x,h,6,22,'#342740');arch(x+1,h-1,3,17,'#ffb34b')
    }
    box(x-w-4,y-6,2*w+8,12,'#604461',1);box(x-w-6,y-9,2*w+12,7,'#e8c8ae',2);
    path([x-w-8,y-10,x,y-68,x+w+8,y-10],mid[side],black);
    path([x,y-68,x+5,y-10,x+w+8,y-10],dark[side]);line([x-w-7,y-10,x-3,y-60],bright[side],2.5);
    for(let j=0;j<3;j++){let ww=(w+8)*(.87-j*.21);line([x-ww,y-17-j*12,x+ww,y-17-j*12],'#e2d2ca5a',2)}
    dot(x,y-68,4,4,gold)
   }
   turret(106,169,21);turret(29,150,33);turret(74,196,35);
   for(let y of ground){
    box(-20,y-50,155,74,shade,3,'#46324b',3);
    box(-12,y-58,150,11,'#e9c09c',2,'#462846');
    for(let j=0;j<7;j++)box(j*21,y-70,14,15,'#cfabb2',1,'#59405c');
    arch(96,y+16,31,64,'#e4bd99');arch(96,y+16,25,59,'#211834');
    for(let j=0;j<6;j++)box(76+j*8,y-28,3,18,'#875751');
    path([20,y-47,56,y-47,56,y-5,38,y+10,20,y-5],mid[side],gold,2);
    path([31,y-32,38,y-40,45,y-32,38,y-23],paper)
   }
   c.restore()
  }
 }
 landscape();c=a.ctx;
 function say(msg){toast=msg;fade=1.45}
 function fx(x,y,color,n=8){
  for(let i=0;i<n;i++){
   const angle=rnd()*2*pi,v=22+rnd()*113;
   debris.push({x,y,color,vx:cs(angle)*v,vy:sn(angle)*v-56,t:.25+rnd()*.5})
  }
 }
 function hurt(target,n,kind,l){
  if(target.hp<=0)return;
  if(target.base&&target.ward>0)n*=.28;
  if(!target.base&&target.k===0&&(kind===1||kind===5))n*=.46;
  target.hp=max(0,target.hp-n);target.hurt=.13;
  const x=target.x,y=ground[l]-31;
  fx(x,y,target.base?gold:'#ffe4a3',target.base?15:4);
  if(target.base){
   shiver=min(5,shiver+1.5);
   fort[target.i].mana=min(100,fort[target.i].mana+3);
   if(target.i===seat)red=.24
  }
  if(target.hp<=0&&!target.base){
   let f=fort[1-target.i];f.mana=min(100,f.mana+6);f.cash=min(160,f.cash+4);
   f.kills++;
   fx(x,y,bright[target.i],13);
   if(f.i===seat)ripples.push({x,y,s:'+4',t:.65,color:gold})
  }
 }
 function arrow(i,l,x,y,q,pow,k){
  const d=abs(q.x-x),flight=k===4?.35+rnd()*.41:clamp(d*.002,.2,.52);
  bolts.push({i,l,x,y,q,k,pow,t:0,flight})
 }
 function issue(k){
  if(over||net&&(!active||time-lastOrder<.075))return;
  lastOrder=time;
  if(guest){net.send({k:'order',n:++seq,unit:k,l:lane});shine[k]=.22}
  else invoke(0,k,lane)
 }
 function deny(i,code){
  if(i!==seat){if(host)feedback=code;return}
  say(['',t('Birlik yeniden hazırlanıyor','Unit is training'),t('Altın bekle','Wait for more gold'),t('Kapı dolu','Gate crowded'),t('Güç henüz dolmadı','Power is charging'),t('Bu köprüde düşman yok','No enemies on this bridge')][code]);
  a.sfx('click')
 }
 function invoke(i,k,l){
  if(over||net&&!active)return;
  const f=fort[i];
  if(k<4){
   const u=units[k];
   if(f.cd[k]>0||f.cash<u.cost)return deny(i,f.cd[k]>0?1:2);
   // Reserve the space *before* charging. A moving queue can extend to the
   // mouth of the gate but never through a neighbour or the bridge button.
   const dir=sgn(i);
   let spawn=gates[i];
   for(const o of army)if(o.l===l&&o.hp>0){
    const limit=o.x-dir*spacing(k,o.k);
    if(dir*(spawn-limit)>0)spawn=limit
   }
   if((spawn-gates[i])*dir<radius[k]-66||army.filter(o=>o.i===i).length>=24)return deny(i,3);
   f.cd[k]=u.cool;f.cash-=u.cost;
   army.push({sid:++serial,i,k,l,x:spawn,hp:u.hp,max:u.hp,atk:.18,hit:0,hurt:0,walk:0,charge:0,step:0});
   fx(gates[i],ground[l]-17,bright[i],10);
   if(!active){active=true;say(t('Sancakları ele geçir!','Claim the banners!'))}
   if(i===seat)a.sfx('card',.85+k*.12)
  }else{
   if(f.mana<100)return deny(i,4);
   if(k===4){
    const targets=army.filter(o=>o.l===l&&o.i!==i);
    if(!targets.length)return deny(i,5);
    for(const o of targets)for(let j=0;j<3;j++)arrow(i,l,o.x-sgn(i)*(45+80*rnd()),ground[l]-156-rnd()*28,o,j===0?131:0,4);
    a.sfx('swish');say(i?t('Düşman yaylımı!','Enemy volley!'):t('Ok yağmuru!','Arrow storm!'))
   }else{
    f.hp=min(f.max,f.hp+112);f.ward=6;fx(gates[i],ground[1]-130,ice,22);a.sfx('bell');say(i?t('Düşman kalkanı','Enemy shield'):t('Kale koruma altında','Your castle is shielded'))
   }
   f.mana=0
  }
  if(i===seat)shine[k]=.36
 }
 function think(){
  let f=fort[1];
  const info=[0,1].map(l=>{
   const own=army.filter(o=>o.l===l&&o.i),opp=army.filter(o=>o.l===l&&!o.i);
   let threat=opp.reduce((v,o)=>v+(o.k===3?1.8:1)*(.6+o.x/720),0)-own.length*.95;
   return {l,own,opp,threat,weight:threat+rnd()*(hard?1.1:2.6)}
  });
  const {l,own,opp}=info.sort((a,b)=>b.weight-a.weight)[0];
  if(f.mana>=100){
   if(opp.length>=(hard?2:3)||opp.some(o=>o.x>680&&o.k===3))invoke(1,4,l);
   else if(f.hp<530||opp.some(o=>o.x>690))invoke(1,5,l)
  }
  const guard=own.some(o=>o.k!==1);
  let picks=guard?[1,3,2,0]:opp.some(o=>o.k===1)?[2,0,1,3]:[0,2,3,1];
  const swing=rnd();
  if(swing<.3&&!opp.length)picks=[3,2,0,1];
  if(!hard&&swing>.54)picks=[(rnd()*4)|0,...picks];
  if(hard&&opp.some(o=>o.k===3)&&guard)picks=[2,1,0,3];
  if(f.cash>41||opp.length||age>duration-12){
   let k=picks.find(k=>f.cd[k]<=0&&f.cash>=units[k].cost);
   if(k!==undefined)invoke(1,k,l)
  }
  ai=(hard?1.1:hold?1.6:2.4)+rnd()*1.15
 }
 function fight(o,d){
  if(o.hp<=0)return;
  const u=units[o.k],dir=sgn(o.i);
  o.atk-=d;o.hurt-=d;o.hit-=d;
  let target=fort[1-o.i],gap=(target.x-o.x)*dir,space=1e3;
  for(const e of army){
   if(e===o||e.l!==o.l||e.hp<=0)continue;
   let v=(e.x-o.x)*dir;
   if(e.i===o.i){
    if(v>.01||v>=-.01&&o.sid>e.sid)space=min(space,v-spacing(o.k,e.k))
   }else if(v>-20&&v<gap){target=e;gap=v}
  }
  const reach=target.base?u.range:max(u.range,spacing(o.k,target.k));
  if(gap>reach+.001){
   let advance=max(0,min(space,d*u.spd,gap-reach));
   o.x+=dir*advance;o.walk+=advance*.12;o.charge+=advance;o.step=advance>0?1:0;return
  }
  o.step=0;if(o.atk>0)return;
  o.atk=u.delay;o.hit=.3;
  if(o.k===1){arrow(o.i,o.l,o.x,ground[o.l]-29,target,target.base?13:u.atk,o.k);a.sfx('swish',1.25)}
  else{
   let n=target.base?(o.k===3?125:roundDmg(o.k)):u.atk;
   if(o.k===2&&o.charge>=85){n+=49;fx(o.x+dir*21,ground[o.l]-18,gold,10)}
   // Resolve simultaneous strikes together online, including a double siege.
   if(net)clashes.push([target,n,o.k,o.l]);else hurt(target,n,o.k,o.l);
   o.charge=0;
   a.sfx(o.k===3?'boom':'hit',.72+rnd()*.46)
  }
 }
 function roundDmg(k){return k===2?30:18}
 // Only the host advances combat, spends gold and awards kills. The guest
 // sends an intent and gets a full, self-contained snapshot eight times a second.
 const cent=x=>Math.round(max(0,x)*100),px=x=>Math.round(x*10);
 function post(final=false){
  sendIn=.125;
  net.send({k:'siege',n:++seq,final,over,active,clock:[cent(age),cent(countdown)],hint:feedback,
   flags:[...laneOwner,...captureTime.map(cent)],
   castles:fort.map(b=>[cent(b.hp),cent(b.cash),cent(b.mana),cent(b.ward),b.kills,b.flags,...b.cd.map(cent)]),
   troops:army.map(o=>[o.sid,o.i,o.k,o.l,px(o.x),cent(o.hp),cent(o.hit),o.step,+(o.charge>=85)]),
   arrows:bolts.slice(-24).map(b=>[b.i,b.l,px(b.x),px(b.y),px(b.q.x),b.k,cent(b.t),cent(b.flight)])});
  feedback=0
 }
 const num=(v,hi,lo=0)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 const vec=(v,size)=>Array.isArray(v)&&v.length===size&&v.every(n=>num(n,100000,-10000));
 function valid(m){
  return m.k==='siege'&&typeof m.final==='boolean'&&typeof m.active==='boolean'&&typeof m.over==='boolean'&&
   (!m.final||m.over)&&(!m.over||m.active)&&num(m.hint,5)&&vec(m.clock,2)&&num(m.clock[0],duration*100+10)&&num(m.clock[1],300)&&
   vec(m.flags,4)&&m.flags.every((v,i)=>i<2?num(v,1,-1):num(v,600))&&
   Array.isArray(m.castles)&&m.castles.length===2&&m.castles.every(r=>vec(r,10)&&r.every((v,i)=>num(v,[76000,16000,10000,600,999,999,250,340,400,700][i])))&&
   Array.isArray(m.troops)&&m.troops.length<=48&&m.troops.every(r=>vec(r,9)&&num(r[0],999,1)&&num(r[1],1)&&num(r[2],3)&&num(r[3],1)&&num(r[4],9600)&&num(r[5],units[r[2]].hp*100)&&num(r[6],30)&&num(r[7],1)&&num(r[8],1))&&
   Array.isArray(m.arrows)&&m.arrows.length<=24&&m.arrows.every(b=>vec(b,8)&&num(b[0],1)&&num(b[1],1)&&num(b[2],11000,-1500)&&num(b[3],4500)&&num(b[4],9600)&&num(b[5],6)&&num(b[6],b[7])&&num(b[7],80,1))
 }
 function receive(m){
  if(!net||delay===-1||!m||!Number.isSafeInteger(m.n)||m.n<=seen)return;
  if(host){
   if(m.k!=='order'||!num(m.unit,5)||!num(m.l,1))return;
   seen=m.n;invoke(1,m.unit,m.l);return
  }
  if(!valid(m))return;
  seen=m.n;frameAge=0;
  if(!active&&m.active)a.sfx('bell');
  age=m.clock[0]/100;countdown=m.clock[1]/100;active=m.active;
  for(const b of fort){
   const [hp,cash,mana,ward,kills,flags,...cd]=m.castles[b.i];
   if(hp<b.hp*100-.01){
    b.hurt=.13;shiver=hp?2:10;if(b.i===seat)red=.24;
    fx(b.x,265,gold,15);a.sfx(hp?'hit':'boom',.78);
    if(!hp)for(let i=0;i<4;i++)fx(b.x,148+i*66,gold,35)
   }
   if(b.mana===100&&mana<10000){
    a.sfx(ward?'bell':'swish');
    say(ward?(b.i===seat?t('Kale koruma altında','Your castle is shielded'):t('Düşman kalkanı','Enemy shield')):
      b.i===seat?t('Ok yağmuru!','Arrow storm!'):t('Düşman yaylımı!','Enemy volley!'))
   }
   Object.assign(b,{hp:hp/100,cash:cash/100,mana:mana/100,ward:ward/100,kills,flags,cd:cd.map(x=>x/100)})
  }
  for(let l=0;l<2;l++){
   if(laneOwner[l]!==m.flags[l]&&m.flags[l]>=0){
    fx(480,ground[l]-54,bright[m.flags[l]],10);if(m.flags[l]===seat)a.sfx('coin')
   }
   laneOwner[l]=m.flags[l];captureTime[l]=m.flags[l+2]/100
  }
  const previous=new Map(army.map(o=>[o.sid,o]));
  army.length=0;bolts.length=0;
  let strike=false;
  for(const [sid,i,k,l,x,hp,hit,step,charge] of m.troops){
   let o=previous.get(sid);previous.delete(sid);
   if(!o){
    o={sid,i,k,l,x:x/10,max:units[k].hp,walk:0,hurt:0};
    fx(o.x,ground[l]-17,bright[i],10);
    if(i===seat){shine[k]=.36;a.sfx('card',.85+k*.12)}
   }else if(hp<o.hp*100-.01){
    strike=true;o.hurt=.13;fx(o.x,ground[l]-27,gold,5)
   }
   Object.assign(o,{goal:x/10,hp:hp/100,hit:hit/100,step,charge:charge*85});army.push(o)
  }
  if(strike)a.sfx('hit',.94);
  for(const o of previous.values()){
   const y=ground[o.l]-31;fx(o.x,y,bright[o.i],13);
   if(o.i!==seat)ripples.push({x:o.x,y,s:'+4',t:.65,color:gold})
  }
  for(const [i,l,x,y,q,k,t,fly] of m.arrows)bolts.push({i,l,x:x/10,y:y/10,q:{x:q/10},k,t:t/100,flight:fly/100});
  if(m.hint)deny(1,m.hint);
  over=m.over;
  if(m.final){delay=-1;end()}
 }
 function present(dt){
  frameAge+=dt;
  for(const f of fort)f.hurt-=dt;
  if(over||frameAge>.22)return;
  for(const o of army){
   const travel=o.step*sgn(o.i)*units[o.k].spd,prev=o.x;
   o.x=mix(o.x+travel*dt,o.goal+travel*frameAge,1-Math.exp(-dt*24));
   o.walk+=abs(o.x-prev)*.12;o.hurt-=dt;o.hit-=dt
  }
  // Resolve the front line first, then each queue from front to back.
  // This keeps several following units from piling onto a stopped rider
  // while the guest waits for the next authoritative snapshot.
  for(let l=0;l<2;l++){
   const sides=[0,1].map(i=>army.filter(o=>o.l===l&&o.i===i).sort((a,b)=>sgn(i)*(b.goal-a.goal)));
   const left=sides[0][0],right=sides[1][0];
   if(left&&right){
    const overlap=spacing(left.k,right.k)-(right.x-left.x);
    if(overlap>0){left.x-=overlap/2;right.x+=overlap/2}
   }
   for(const row of sides)for(let j=1;j<row.length;j++){
    const front=row[j-1],follower=row[j],dir=sgn(front.i);
    const overlap=spacing(front.k,follower.k)-dir*(front.x-follower.x);
    if(overlap>0)follower.x-=dir*overlap
   }
  }
  for(let j=bolts.length-1;j>=0;j--)if((bolts[j].t+=dt)>=bolts[j].flight)bolts.splice(j,1)
 }
 function resumeNet(){down=null;if(host&&delay!==-1)post()}
 function end(){
  if(host)post(true);
  const own=fort[seat],foe=fort[1-seat],diff=cent(own.hp)-cent(foe.hp);
  const draw=!hold&&abs(diff)<10,won=!draw&&own.hp>0&&(hold||diff>0);
  const total=Math.round(own.kills*35+(760-foe.hp)*1.5+own.flags*25+(won?650+own.hp+max(0,duration-age)*6:0));
  const bestKey='best'+mode,prev=net?0:a.load(bestKey,0);
  if(!net&&total>prev)a.save(bestKey,total);
  const title=draw?t('Berabere','Draw'):won?hold?t('Surlar dayandı!','Walls held!'):t('Zafer senin!','Victory!'):t('Kuşatma kaybedildi','Siege lost');
  const result=t('Kale canı ','Castle HP ')+Math.ceil(cent(own.hp)/100)+' – '+Math.ceil(cent(foe.hp)/100);
  const report=own.kills?own.kills+t(' birlik yenildi',own.kills===1?' unit defeated':' units defeated'):own.flags+t(' sancak ele geçirildi',own.flags===1?' banner captured':' banners captured');
  a.end({title,text:result+' · '+report+(net?'':' · '+t('En iyi ','Best ')+max(prev,total)),score:total,won,draw})
 }
 function update(dt){
  if(delay===-1)return;
  time+=dt;fade-=dt;shiver=max(0,shiver-16*dt);red-=dt;
  for(let i=0;i<6;i++)shine[i]=max(0,shine[i]-dt);
  for(let j=debris.length-1;j>=0;j--){
   const p=debris[j];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=250*dt;p.t-=dt;if(p.t<=0)debris.splice(j,1)
  }
  for(let j=ripples.length-1;j>=0;j--){
   const p=ripples[j];p.t-=dt;p.y-=dt*44;if(p.t<=0)ripples.splice(j,1)
  }
  if(guest){present(dt);return}
  if(host){
   if(!active&&(countdown-=dt)<=0){active=true;a.sfx('bell')}
   if((sendIn-=dt)<=.00001)post()
  }
  if(over){delay-=dt;if(delay<=0){delay=-1;end()}return}
  if(!active)return;
  age+=dt;ai-=dt;
  if(!net&&ai<=0)think();
  if(hold&&age>=12+wave*14){
   let f=fort[1];f.cash=min(160,f.cash+47);f.cd[2]=0;invoke(1,2,wave%2);wave++;
   say(t('Takviye dalgası ','Enemy wave ')+wave);a.sfx('alert',.78)
  }
  for(let i=0;i<2;i++){
   const b=fort[i],income=i&&!net?(hard?8.25:hold?8.2:6.4):9.2;
   b.cash=min(160,b.cash+dt*(income+.94*laneOwner.filter(o=>o===i).length));
   b.ward-=dt;b.hurt-=dt;b.mana=min(100,b.mana+dt*(i&&!net&&!hard&&!hold?2.6:3.6));
   for(let k=0;k<4;k++)b.cd[k]=max(0,b.cd[k]-dt);
   for(let l=0;l<2;l++){
    b.fire[l]-=dt;if(b.fire[l]>0)continue;
    let gap=196,dest=null;
    for(const o of army)if(o.l===l&&o.i!==i&&abs(o.x-b.x)<gap){gap=abs(o.x-b.x);dest=o}
    if(dest){arrow(i,l,b.x,ground[l]-71,dest,21,5);b.fire[l]=1.6}
   }
  }
  for(let i=bolts.length-1;i>=0;i--){
   const b=bolts[i];b.t+=dt;
   if(b.t>=b.flight){
    if(b.pow>0&&b.q.hp>0){hurt(b.q,b.pow,b.k,b.l);a.sfx('tap',.81)}
    bolts.splice(i,1)
   }
  }
  for(const o of army)fight(o,dt);
  for(const strike of clashes)hurt(...strike);
  clashes.length=0;
  for(let i=army.length-1;i>=0;i--){
   const o=army[i];if(o.hp<=0){army.splice(i,1);continue}
   if((o.x-480)*sgn(o.i)>6&&laneOwner[o.l]!==o.i){
    laneOwner[o.l]=o.i;
    captureTime[o.l]=0;
    fort[o.i].flags++;if(o.i===seat)a.sfx('coin')
    fx(480,ground[o.l]-54,bright[o.i],10)
   }
  }
  for(let l=0;l<2;l++)if(laneOwner[l]>=0){
   captureTime[l]+=dt;
   if(captureTime[l]>=6){
    const team=laneOwner[l];captureTime[l]=0;
    arrow(team,l,479,ground[l]-67,fort[1-team],hold?13:22,6);
    fx(478,ground[l]-69,gold,7);a.sfx('swish',.76)
   }
  }
  if(fort.some(b=>b.hp<=0)||age>=duration){
   over=true;delay=1.15;
   for(const b of fort)if(b.hp<=0){
    for(let i=0;i<4;i++)fx(b.x,148+i*66,gold,35);
    shiver=10;a.sfx('boom',.66)
   }
  }
 }
 function helm(i,archer=false){
  if(archer){
   path([-15,2,-18,-10,-8,-19,4,-17,13,-9,14,5,8,13,-6,12],mid[i],black);
   path([-17,-10,-8,-18,4,-16,8,-12,-4,-11],bright[i]);
   dot(5,1,9,9,'#49354b',black,1.2);dot(8,-2,2,2,'#ffe09c')
  }else{
   path([-3,-10,-2,-20,-13,-25,-21,-18,-25,-9,-16,-13,-6,-12],mid[i],black);
   path([-23,-13,-15,-22,-6,-21,-2,-16,-13,-18],bright[i]);
   dot(0,0,14,13,col(-14,0,14,0,'#536583','#a2b8d2','#e2eff5','#647493'),black,2.2);
   path([-12,-6,-6,-11,4,-13,13,-7,15,-1,-13,-1],'#cedcea');
   path([0,-12,3,-17,5,-12,7,-1,1,-1],gold,'#5c433b',1);
   box(-11,-2,26,6,black,2);box(4,-1,9,2,ice,1);
   path([1,5,15,4,12,12,5,14,1,12],'#bdcde2',black,1.5);
   for(let j=0;j<3;j++)line([4+j*3,6,4+j*3,10],black,1)
  }
 }
 function shield(i){
  path([-15,-15,0,-19,15,-15,14,4,9,13,0,19,-9,13,-14,4],col(-14,-16,11,11,bright[i],mid[i],dark[i]),black,3);
  path([-12,-12,0,-15,12,-12,11,4,6,11,0,15,-6,11,-11,4],null,gold,2);
  path([0,-14,0,13,-9,5,-11,-11],'#fff2');
  path([0,-9,6,-1,0,8,-6,-1],paper)
 }
 function bow(i,draw=0){
  c.beginPath();c.arc(-11,0,23,-1.15,1.15);stroke(black,6);stroke(gold,3);
  const pull=8*draw;
  line([-2,-21,-13-pull,0,-2,21],paper,1.5);
  c.save();c.translate(-pull,0);
  line([-18,0,22,0],paper,3);path([15,-6,27,0,15,6],bright[i],black,1.4);c.restore()
 }
 function horse(i){
  path([-13,7,-15,-5,-6,-21,7,-16,12,-25,17,-17,24,-20,23,-9,32,5,28,12,13,8,11,19,-5,19,-18,16],dark[i],black,3);
  path([-7,0,0,-14,10,-16,17,-12,29,5,23,6,13,4,5,12,-9,10],i?'#dd8555':'#e0b985');
  line([3,-13,12,-4,20,8],mid[i],5);dot(17,-5,2.8,2.8,black);
  for(let j=0;j<3;j++)line([-12-j*3,j*6,-21-j*3,6+j*6],bright[i],2.4)
 }
 function ram(i,bob,thrust=0){
  for(let dx of [-15,15]){
   dot(dx,0,9,9,'#623340',black);dot(dx,0,5,5,'#a86b4d',gold,1.5);
   line([dx-5*cs(bob),-5*sn(bob),dx+5*cs(bob),5*sn(bob)],'#ffc980',2)
  }
  for(let x of [-15,11])box(x,-22,5,19,'#a96040',0,black,1.5);
  c.save();c.translate(11*thrust,0);
  box(-25,-15,52,11,col(0,-15,0,-4,'#ffcf80','#a45c35','#653540'),4,black);
  box(19,-17,12,15,col(19,-17,30,-2,'#f4faff','#89a5bc'),3,black);
  dot(24,-10,2,2,black);c.restore();
  path([-26,-18,-18,-33,14,-33,24,-18],mid[i],black);
  for(let x of [-13,0,13])line([x,-32,x-5,-19],bright[i],3);
  line([-26,-18,24,-18],gold,2)
 }
 function soldier(o){
  const x=o.x,y=ground[o.l]+1,dir=sgn(o.i),i=o.i,k=o.k,walk=o.step?sn(o.walk):0;
  const thrust=max(0,sn(clamp(o.hit/.3,0,1)*pi));
  c.save();c.translate(x,y);c.scale(dir,1);dot(0,3,k>=2?29:20,6,'#27173263');
  if(k===2&&o.charge>=85&&o.step){
   for(let j=0;j<3;j++)line([-20,-12-j*7,-48-9*sn(j+time*20),-10-j*7],j===1?gold:bright[i],2);
   dot(-26,0,6,3,'#f8d5a57d')
  }
  // Anchor the wheels, articulate the hammer and absorb each impact with
  // the upper body. The charge and walk cycles are tied to distance.
  const bob=a.reducedMotion?0:o.step?-abs(walk)*(k===2?3:1.8):sn(time*3+o.sid)*.7;
  c.scale(.9,.9);
  if(k===3){c.translate(0,-9);ram(i,o.walk,thrust)}
  else {
   for(let j of [-1,1]){
    const hoof=j*(k===2?12:5)+j*walk*(k===2?10:6);
    line([j*(k===2?14:5),-12+bob,hoof,-max(0,j*walk*4)],black,5.5)
   }
   c.translate((k===1?-2:3)*thrust,bob);
   if(k===2){
    dot(-3,-16,21,11,'#ab6845',black);
    c.save();c.translate(7,-24);c.scale(.84,.84);horse(i);c.restore();
    c.translate(-8,-15)
   }
   path([-6,-23,-17,-19,-22,-3+walk*3,0,-10],mid[i],black,1.6);
   box(-9,-26,19,19,mid[i],4,black,2);
   line([-7,-13,9,-13],gold,3);
   c.save();c.translate(3,-34);c.scale(.89,.89);helm(i,k===1);c.restore();
   c.save();c.translate(13,-19);
   if(k===1){c.rotate(-.15-.28*thrust);c.scale(.78,.78);bow(i,thrust)}
   else{
    if(thrust>.2){
     c.beginPath();c.arc(0,0,k===2?42:29,-1,.1);stroke('#fff2b36b',5)
    }
    c.rotate(-1.24+1.23*thrust);
    line([0,0,k===2?42:29,0],black,6);line([0,0,k===2?42:29,0],paper,3.5);
    path([k===2?35:23,-4,k===2?50:35,0,k===2?35:23,4],gold,black,1.3)
   }
   c.restore();
   c.save();c.translate(k===1?-6:2,-15);c.scale(.68,.68);if(k!==1)shield(i);c.restore()
  }
  if(o.hurt>0)dot(0,-20,20,20,'#fff6');
  c.restore();
  const top=y-(k===2?79:k===3?49:66);
  box(x-16,top,32,7,black,4);box(x-14,top+2,28*o.hp/o.max,3,bright[i],2)
 }
 function hud(){
  box(0,0,960,66,col(0,0,0,66,'#191a36','#25213ce8'));
  for(let f of fort){
   const x=f.i?588:46,w=326;
   c.save();c.translate(f.i?927:33,32);shield(f.i);c.restore();
   const label=f.i?t('KIZIL KALE','RED KEEP'):t('MAVİ KALE','BLUE KEEP');
   text(label+(net&&f.i===seat?t(' · SEN',' · YOU'):''),x+(f.i?w-15:15),20,18,bright[f.i],179,f.i?'right':'left');
   text(Math.ceil(cent(f.hp)/100)+' / 760',x+(f.i?0:w),20,17,paper,130,f.i?'left':'right');
   box(x,36,w,16,black,8);let len=(w-4)*f.hp/f.max;
   box(x+2+(f.i?w-4-len:0),38,len,12,f.hurt>0?paper:bright[f.i],6);
   for(let j=1;j<8;j++)box(x+j*w/8,38,2,13,'#19153665')
  }
  const left=max(0,Math.ceil(duration-age));
  text((left/60|0)+':'+String(left%60).padStart(2,'0'),480,24,29,left<11?'#ff8674':paper);
  text(net?'1  VS  1':hold?t('DAYAN','HOLD'):hard?t('KOMUTAN','COMMAND'):t('MEYDAN','SKIRMISH'),480,51,14,gold,168);
  let f=fort[seat];box(0,431,960,169,col(0,431,0,600,'#282446','#131329'));
  line([0,431,960,431],'#e4a251',3);
  dot(27,459,12,12,'#b16427',gold,3);dot(27,457,7,7,'#ffee86');
  text(Math.floor(f.cash),51,459,24,gold,65,'left');
  box(116,451,140,16,'#413252',9);box(116,451,140*f.cash/160,16,gold,9);
  text('+'+(9.2+laneOwner.filter(n=>n===seat).length*.94).toFixed(1)+t('/sn','/s'),268,459,17,gold,105,'left');
  box(363,442,234,34,dark[seat],17,bright[seat],1.5);
  text(lane?t('ALT KÖPRÜ','LOWER BRIDGE'):t('ÜST KÖPRÜ','UPPER BRIDGE'),480,459,18,paper,193);
  text(t('GÜÇ','POWER'),669,459,16,ice,84);
  box(717,451,153,16,'#413252',9);box(717,451,153*f.mana*.01,16,ice,9);
  text(Math.floor(f.mana)+'%',913,459,20,ice,75);
  for(let i=0;i<6;i++){
   const x=11+i*157,y=485,k=i<4,unit=units[i],ready=k?f.cash>=unit.cost&&f.cd[i]<=0:f.mana>=100;
   const hue=k?gold:ice;
   box(x,y,149,103,col(x,y,x,y+100,ready?(k?'#51416a':'#16627a'):'#33334c','#242440'),14,down?.k===i?paper:ready?hue:'#464365',2);
   if(shine[i]>0)box(x,y,149,103,'#fff3',14,paper,3);
   if(!k&&ready){
    c.globalAlpha=.5+.35*sn(time*6);box(x+4,y+4,141,95,'#befaff11',11,ice,2);c.globalAlpha=1
   }
   if(!ready)c.globalAlpha=.67;
   if(!a.touch){box(x+9,y+9,i===4?52:25,23,'#191632ba',7);text(i===4?t('Boşluk','Space'):i===5?'F':i+1,x+(i===4?35:21),y+21,i===4?12:15)}
   c.save();c.translate(x+74,y+37);
   if(i===0){c.scale(1.3,1.3);helm(seat)}
   if(i===1)bow(seat);
   if(i===2)horse(seat);
   if(i===3){c.translate(0,12);ram(seat,0)}
   if(i===4){
    c.translate(9,4);for(let j=-1;j<=1;j++){c.save();c.translate(j*13,-j*4);c.rotate(.6);line([0,-21,0,22],ice,3.5);path([-6,14,0,26,6,14],gold);c.restore()}
   }
   if(i===5){shield(seat);line([0,-9,0,7],paper,5);line([-8,-1,8,-1],paper,5)}
   c.restore();
   if(k){
    dot(x+108,y+21,6,6,gold);text(unit.cost,x+129,y+21,16,gold,30);
    if(f.cd[i]>0){
     box(x+9,y+61,131,6,'#141325',3);
     box(x+9,y+61,131*(1-f.cd[i]/unit.cool),6,ice,3);
     text(Math.ceil(f.cd[i]),x+127,y+47,17)
    }
   }
   text(titles[i],x+74,y+83,18,ready?paper:'#cbc4e5',134);
   c.globalAlpha=1
  }
 }
 function draw(){
  c.lineCap='round';c.lineJoin='round';
  c.save();if(shiver>0&&!a.reducedMotion)c.translate(sn(time*153)*shiver,cs(time*100)*shiver);
  c.drawImage(sky,0,0,W,H);
  for(let j=0;j<44;j++){
   const x=143+(j*271+time*(hold?11:18))%685,y=hold?68+(j*67+time*30)%350:420-(j*69+time*21)%350;
   dot(x+sn(j+time)*12,y,1.2+j%3*.4,hold?2.1:1.25,hold?'#e6fcffb0':'#ffeb9aab')
  }
  for(let j=0;j<7;j++){
   let x=175+(j*113+time*13)%610,y=84+sn(j)*17+3*cs(time*2+j);
   let d=sn(time*5+j)*4;line([x-7,y+d,x,y+2,x+7,y+d],'#432449ab',1.8)
  }
  for(let i=0;i<2;i++){
   const x=i?854:106;
   banner(x,73,i,1.13);
   if(fort[i].ward>0){
    c.save();c.translate(gates[i],296);c.scale(sgn(i),1);c.beginPath();c.ellipse(0,0,41+sn(time*8)*3,132,0,-pi/2,pi/2);
    fill('#66edff55');stroke(ice,5);c.restore();
    box(gates[i]-23,281,46,25,black,12,ice,2);
    text(Math.ceil(fort[i].ward)+t(' sn',' s'),gates[i],294,15,ice,38)
   }
   if(fort[i].hp<=250)for(let j=0;j<6;j++){
    let x1=x+22*sn(j);dot(x1,165+(j%2)*139-(time*30+21*j)%72,7+j,9+j,'#45314379');
    path([x1-9,165+(j%2)*139,x1,135+(j%2)*139+8*sn(time*8+j),x1+9,165+(j%2)*139],'#ff814cdd')
   }
  }
  for(let l=0;l<2;l++){
   let y=ground[l];
   for(let j=0;j<4;j++){
    let x=207+j*182;
    dot(x,y-48,19+sn(j+time*7),20,'#ffc5551f');
    dot(x,y-48,4,4+sn(time*10+j),'#fff4b6')
   }
   if(l===lane){
    box(118,y-15,724,32,'#ffc93435');line([122,y+15,837,y+15],'#ffd677',3);
    for(let i=0;i<4;i++){const x=gates[seat]+sgn(seat)*(15+i*19+(time*24)%19);line([x,y-10,x+sgn(seat)*7,y-3,x,y+4],'#fff7b1',3)}
   }
   banner(477,y-89,laneOwner[l],1.3);
   line([477,y-51,477,y-17],black,3);
   if(laneOwner[l]>=0){
    box(467,y-62,55,7,black,4);box(469,y-60,51*captureTime[l]/6,3,gold,2)
   }
   const left=guest?898:16;
   if(army.some(o=>o.i!==seat&&o.l===l&&abs(o.x-gates[seat])<196)){
    box(left-5,y-50,56,56,'#ff4c3677',16,sn(time*9)>0?'#ff8065':gold,3)
   }
   box(left,y-45,46,46,lane===l?gold:black,13,lane===l?paper:bright[seat],2);
   text(a.touch?(l?'↓':'↑'):(l?'E':'Q'),left+23,y-22,24,lane===l?black:paper);
   for(let u of army)if(u.l===l)soldier(u);
  }
  for(let b of bolts){
   let r=b.t/b.flight,x=mix(b.x,b.q.x,r),y=mix(b.y,ground[b.l]-25,r)-sn(pi*r)*39;
   let ang=Math.atan2(ground[b.l]-25-b.y-123*cs(r*pi),b.q.x-b.x);
   c.save();c.translate(x,y);c.rotate(ang);
   if(b.k===6){
    path([-75,0,-7,-7,4,0,-7,7],col(-75,0,0,0,'#ffe58900',gold));
    dot(0,0,13,13,'#ffb55655');dot(0,0,7,7,paper,gold)
   }
   if(!a.reducedMotion)line([-48,0,-8,0],col(-48,0,-8,0,'#fff6bf00',b.k===4?'#ffe279aa':bright[b.i]+'77'),2);
   line([-27,0,0,0],black,4);line([-25,0,0,0],b.k===4?gold:bright[b.i],2.5);path([-7,-4,3,0,-7,4],paper);c.restore()
  }
  for(let p of debris){c.globalAlpha=min(1,p.t*4);dot(p.x,p.y,2.8,2.8,p.color)}
  c.globalAlpha=1;
  for(let p of ripples){box(p.x-19,p.y-12,38,23,'#211934c4',6);text(p.s,p.x,p.y,16,p.color)}
  if(red>0)box(0,0,W,H,'#ff52451c');
  c.restore();
  if(!a.preview&&(!active||fade>0||over)){
   let msg=!active?t('Köprü seç ve ilk birliğini gönder','Select a bridge, then deploy a unit'):over?t('Savaş sona erdi','Battle over'):toast;
   if(net&&!active)msg=(guest?t('Sağdaki kızıl kale senin','You defend the red keep on the right'):t('Soldaki mavi kale senin','You defend the blue keep on the left'))+'  ·  '+max(1,Math.ceil(countdown));
   box(240,93,480,41,'#201b38e6',21,gold,1.5);text(msg,480,114,20,paper,452)
  }
  hud();
  if(down&&down.y<431){
   let y=ground[down.y<296?0:1];box(125,y-37,710,57,'#94fff733',15,ice,2);text(titles[down.k],clamp(down.x,181,775),y-11,20,black,122)
  }
 }
 function pointer(type,x,y,id){
  if(over)return;
  if(type==='down'){
   if(y>=478&&x>6&&x<954&&!down)down={k:clamp(Math.floor((x-6)/157),0,5),x,y,id};
   else if(y>=431&&y<478&&x>=360&&x<=600){lane=1-lane;a.sfx('tap')}
   else if(y<431&&y>65){lane=y<296?0:1;a.sfx('tap')}
  }else if(down?.id===id){
   if(type==='move'){down.x=x;down.y=y;return}
   const k=down.k;down=null;
   if(type==='up'&&x>=0&&x<=960&&y>65&&y<600){
    if(y<431)lane=y<296?0:1;
    else if(y<478||Math.floor((x-6)/157)!==k)return;
    issue(k)
   }
  }
 }
 function key(code,pressed){
  if(!pressed||over)return;
  if(['KeyQ','ArrowUp'].includes(code)){lane=0;a.sfx('tap')}
  if(['KeyE','ArrowDown'].includes(code)){lane=1;a.sfx('tap')}
  if(/^(Digit|Numpad)[1-4]$/.test(code))issue(Number(code.slice(-1))-1);
  if(code==='Space')issue(4);
  if(code==='KeyF')issue(5)
 }
 if(a.preview){
  // A staged clash in the catalogue. It never touches the player's run or records.
  for(const [i,l,k,x] of [[0,0,0,405],[0,0,2,482],[0,0,3,335],[0,0,1,238],
    [1,0,0,547],[1,0,2,623],[1,0,1,709],[0,1,2,305],[0,1,0,236],[1,1,3,430],[1,1,1,514],[1,1,0,369]]){
   army.push({i,l,k,x,sid:++serial,walk:x,step:1,hit:.12,hp:units[k].hp,max:units[k].hp});
  }
  laneOwner[0]=0;laneOwner[1]=1;fort[0].mana=100;
  for(let i=0;i<5;i++){
   arrow(0,0,313,125,army[4],0,4);bolts[i].t=bolts[i].flight*(i+1)*.15
  }
 }
 return {draw,update,pointer,key,receive,resumeNet}
 }
});
})();
