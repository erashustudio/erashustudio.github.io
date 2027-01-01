(()=>{
'use strict';
Arcade.register({
 id:'tezgah',w:720,h:900,title:['Nori Sokağı','Nori Alley'],genre:['Mutfak','Cooking'],accent:'#ffab66',
 pitch:['Minik suşi dükkânını aç. Kedilerin tabaklarını hazırla, bahşişlerle tezgâhını büyüt.','Run a tiny sushi bar. Serve your feline regulars and spend tips on better equipment.'],
 modes:[['Altı akşam','Six evenings'],['Sakin servis','Easy shift']],
 help:[
 ['Fişteki küçük resimleri takip et. Malzemelere istediğin sırada dokun veya 1–6 tuşlarını kullan.','Read the little pictures on each ticket. Tap the ingredients in any order or press 1–6.'],
 ['Tabağın hazır olunca adisyonu yeşile dönen kediye dokun. Klavyede soldan sağa Q, W, E ile servis et.','Tap a cat when its ticket turns green. On a keyboard use Q, W, E from left to right.'],
 ['Yanlış malzemeyi geri al ya da tabağı boşalt. Klavyede Backspace ve Delete kullanabilirsin.','Undo a misplaced ingredient or clear the plate. Backspace and Delete work too.'],
 ['Üç kedi ayrılmadan ve süre dolmadan hedefi tuttur. Hızlı servis daha çok bahşiş kazandırır.','Meet your goal before closing time or losing three customers. Faster service earns bigger tips.'],
 ['Yeni güne başlamadan dükkânını geliştir. Sakin serviste süre yok, bütün tarifler açık.','Upgrade your shop before the next shift. Easy shift has no timer and unlocks every recipe.']
 ],
 create(a,mode){
 const {w:W,h:H,t,reducedMotion}=a,zen=!!mode,canvas=document.createElement('canvas');
 canvas.width=1080;canvas.height=1350;
 let c=canvas.getContext('2d');c.scale(1.5,1.5);
 const cream='#fff5d6',red='#cc3945',ink='#462430',teal='#11796d',gold='#ffce5e',tau=6.283185;
 const {sin,cos,random:rnd}=Math;
 const lim=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x));
 function shape(col,s,n=2){c.fillStyle=col;c.fill();if(s){c.strokeStyle=s;c.lineWidth=n;c.stroke()}}
 function rect(x,y,w,h,col,r=0,s,n){c.beginPath();c.roundRect(x,y,w,h,r);shape(col,s,n)}
 function oval(x,y,w,h,col,s,n){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);shape(col,s,n)}
 function poly(arr,f,s,n){c.beginPath();c.moveTo(arr[0],arr[1]);for(let i=2;i<arr.length;i+=2)c.lineTo(arr[i],arr[i+1]);c.closePath();shape(f,s,n)}
 function line(x,y,X,Y,col,n=2){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=n;c.stroke()}
 function arc(x,y,r,start,end,col,width){c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=col;c.lineWidth=width;c.stroke()}
 function txt(s,x,y,sz,col=ink,max=695){
  c.textAlign='center';c.textBaseline='middle';c.font='bold '+sz+'px Arial,sans-serif';c.fillStyle=col;c.fillText(s,x,y,max)
 }
 function grad(top,bottom,...colors){let g=c.createLinearGradient(0,top,0,bottom);colors.forEach((f,i)=>g.addColorStop(i/(colors.length-1),f));return g}
 const foodNames=[t('Pirinç','Rice'),t('Somon','Salmon'),t('Yosun','Nori'),t('Avokado','Avocado'),t('Karides','Shrimp'),t('Yumurta','Egg')];
 const colors=['#ece5cf','#ff8b69','#4f9b83','#c5dd72','#f2ad85','#facc55'];
 const recipes=[
  [[0,1],t('Somon','Salmon')],[[0,4],t('Karides','Shrimp')],[[0,5],t('Yumurta','Egg')],
  [[0,2,3],t('Yeşil rulo','Green roll')],[[0,1,2],t('Somon rulo','Salmon roll')],[[0,2,4],t('Deniz rulo','Sea roll')],
  [[0,2,5],t('Altın rulo','Gold roll')],[[0,1,2,3],t('Gün batımı','Sunset')],[[0,2,3,4],t('Kıyı','Coast')],
  [[0,1,2,5],t('Ateş','Ember')],[[0,2,4,5],t('Fener','Lantern')],[[0,2,3,5],t('Bambu','Bamboo')]
 ];
 function food(k,x,y,s=1){
  c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';c.lineCap='round';
  if(k===0){
   rect(-27,-12,54,28,'#d8c6aa',12,ink,2.5);rect(-27,-16,54,26,cream,12,ink,2.5);
   for(let i=0;i<11;i++){let u=-19+(i*31)%38,v=-10+i*17%16;line(u,v,u+4,v-2,i%4?'#ead8b9':'white',3)}
  }else if(k===1){
   c.rotate(-.17);rect(-30,-12,60,29,'#d24039',9,ink,2.6);rect(-30,-16,60,26,'#ff7b60',9,ink,2.6);
   for(let j=-19;j<=15;j+=11){line(j,-14,j-3,-4,'#ffdfb5',3);line(j-3,-4,j+4,8,'#ffcaa4',3)}
   line(-16,-11,18,-11,'#ffede788',2)
  }else if(k===2){
   c.rotate(.17);rect(-22,-22,44,44,'#477965',3,ink,3);
   for(let i=0;i<4;i++)line(-16+9*i,-16,-16+9*i,15,'#315853',4);
   c.rotate(-.32);rect(-28,-13,52,33,'#194744',4,ink,2.3);
   for(let i=0;i<6;i++)line(-22+8*i,-9,-22+8*i,15,'#337164',2)
  }else if(k===3){
   c.rotate(.5);c.beginPath();c.moveTo(-16,-24);c.bezierCurveTo(6,-27,32,3,20,19);c.bezierCurveTo(0,34,-31,-11,-16,-24);shape('#97cb4c','#245841',4);
   oval(4,4,12,14,'#ffed98');oval(6,7,9,10,'#ac4a2d',ink);oval(3,3,3,3,'#dc9866')
  }else if(k===4){
   poly([14,4,30,-8,33,13,17,11],'#fa5847',ink,2);
   arc(-4,4,14,.42,5.98,ink,20);arc(-4,4,14,.42,5.98,'#ffe8cc',15);
   for(const v of [.82,2.06,3.45,4.85])arc(-4,4,14,v,v+.2,'#ff8665',13)
  }else{
   c.rotate(-.13);rect(-27,-12,54,29,'#e99137',8,ink,2.5);
   rect(-27,-17,54,27,'#ffdf57',8,ink,2.5);rect(-9,-17,17,33,'#275451',3);line(-20,-10,-15,-10,cream,4)
  }
  c.restore()
 }
 function sushi(id,x,y,k=1){
  c.save();c.translate(x,y);c.scale(k,k);
  const list=recipes[id][0];
  if(id<3){food(0,0,6,1);food(list[1],0,-6,1.07)}
  else{
   rect(-24,-9,48,30,grad(-9,21,'#4b8469','#203b38'),12,ink,2.2);
   oval(0,-8,24,16,'#203b38',ink,2);oval(0,-9,20,13,cream);
   const filling=list.filter(k=>k!==0&&k!==2);
   filling.forEach((k,j)=>{
    const x=filling.length===1?0:(j?7:-7);
    oval(x,-9,filling.length===1?13:6.5,8,colors[k],ink,1.4);
    line(x-3,-11,x,-13,'#fff4b9',1.6)
   });
   for(let j=0;j<4;j++)line(-15+9*j,10,-14+9*j,14,'#81af8855',2)
  }
  c.restore()
 }
 let seed=127;
 const noise=()=>((seed=seed*16807%2147483647)/2147483647);
 function set(){
  c.lineJoin='round';c.lineCap='round';
  rect(0,0,W,H,grad(10,370,'#211f43','#5a4462','#ed7966'));
  for(let i=0;i<13;i++){
   let x=i*61,y=151+noise()*85;
   rect(x,y,63,192,i%2?'#533052':'#382b4a');
   for(let j=0;j<24;j++)rect(x+6+(j%4)*13,y+8+Math.floor(j/4)*21,9,15,noise()>.65?'#ffc364':'#241d3c')
  }
  for(let x=0;x<730;x+=113){
   rect(x-9,67,18,309,'#432331');rect(x-3,67,6,309,'#6d3940');
   rect(x+7,64,94,84,grad(64,147,'#812738','#cc4044'),[0,0,21,21],ink,3);
   line(x+16,128,x+90,128,'#fd8c6b',3)
  }
  for(let j=0;j<10;j++)rect(0,302+j*9,720,7,'#7b3b3c');
  for(let i=0;i<2;i++){
   let x=21+i*678;c.save();c.translate(x,195);
   rect(-5,-130,10,221,ink);c.shadowColor='#ff993c';c.shadowBlur=48;
   rect(-25,-50,50,100,'#ff553e',24,ink,3);c.shadowBlur=0;
   for(let j=-37;j<=37;j+=9)line(-19,j,19,j,'#ff8654',4);
   for(let y of [-50,40])rect(-14,y,28,13,ink,4);oval(0,-1,5,27,'#ffdc85');c.restore()
  }
  rect(0,349,720,551,'#723733');
  for(let i=0;i<8;i++){
   let y=353+i*71;
   rect(0,y,720,68,grad(y,y+68,'#eda45e','#bc6541'));
   for(let j=0;j<40;j++){let x=noise()*W;line(x,y+6+j*13%58,x+8+noise()*88,y+6+j*13%58,'#8633262d',2)}
  }
  rect(0,350,720,17,'#9b4c38');rect(0,350,720,6,'#ffcd82');
  rect(0,386,720,120,'#c267281a');
  rect(0,555,720,345,'#451f2e');
  for(let j=0;j<22;j++)line(0,565+j*17,720,565+j*17,'#693238',6);
  rect(0,0,W,81,'#3a2232');rect(0,76,W,6,'#a55242');rect(0,79,W,4,'#ffb75a')
 }
 set();c=a.ctx;
 const goals=[5,7,9,11,13,15],seconds=[77,81,84,88,92,96],unlocked=[3,5,7,9,11,12];
 let level=lim(Math.floor(+a.load('day',0)||0),0,5),day=level;
 let coins=lim(Math.floor(+a.load('bank',0)||0),0,9999),upgrades=[0,1,2].map(i=>lim(Math.floor(+a.load('up'+i,0)||0),0,3));
 let medals=Array.from({length:6},(_,i)=>lim(Math.floor(+a.load('stars'+i,0)||0),0,3));
 const positions=[135,360,585],cards=[],cats=[],bits=[];
 for(let i=0;i<6;i++)cards.push({x:130+i%3*230,y:630+(i>2?136:0),pulse:0});
 let scene='',time=0,clock=0,combo=0,lives=3,made=0,goal=0,score=0,earn=0,marketMsg='',plate=[],active=false,stars=0,conclusion=0,pending=false;
 let hint='',hintTime=0,next=0,guests=0,loss=false,plated=0;
 const current=()=>recipes.findIndex(q=>q[0].length===plate.length&&q[0].every(k=>plate.includes(k)));
 function burst(x,y,n){
  if(reducedMotion)return;
  for(let i=0;i<n;i++)bits.push({x,y,vx:(rnd()-.5)*250,vy:-125-rnd()*160,ttl:.6+rnd()*.35,col:i%2?gold:'#fff7c7'})
 }
 function notice(msg){hint=msg;hintTime=1.35}
 function addCat(pos){
  let max=zen?12:unlocked[day],id=(!zen&&guests<2&&day===0)?guests:Math.floor(rnd()*max);
  if(guests>0)for(let i=0;i<max&&cats.some(q=>q&&q.id===id);i++)id=(id+1)%max;
  const ttl=25-day*1.72+(recipes[id][0].length-2)*1.8+(zen?0:upgrades[0]*3);
  cats[pos]={id,ttl,left:ttl,style:(guests+day)%6,age:0,leaving:0,happy:false};
  guests++;a.sfx('pop',.92+.08*pos)
 }
 function open(){
  scene='bar';pending=false;loss=false;active=zen||day>0;guests=made=score=earn=combo=hintTime=0;
  lives=3;goal=zen?10:goals[day];clock=seconds[day]+upgrades[1]*6;
  plate=[];cats.length=bits.length=0;next=3;addCat(0);if(zen||day>0)addCat(1);if(zen||day>2)addCat(2)
 }
 function shop(){
  scene='shop';day=level;marketMsg=t('Seçtiğin akşamın vardiyasını başlat.','Select an evening to start your shift.')
 }
 function wrap(bad){
  loss=bad;pending=true;conclusion=1.25;
  if(!bad&&zen)return;
  coins=Math.min(9999,coins+earn);a.save('bank',coins);
  if(!bad){
   stars=1+(lives===3?1:0)+(clock>seconds[day]*.25?1:0);
   level=Math.max(level,Math.min(day+1,5));a.save('day',level);
   medals[day]=Math.max(medals[day],stars);a.save('stars'+day,medals[day])
  }
 }
 function done(){
  scene='finished';
  const value=made+' / '+goal+(zen?'':'    •    +'+earn+' '+t('altın','gold'));
  const text=value+(!zen&&!loss?'    •    '+stars+'/3 '+t('yıldız','stars'):'');
  a.end({won:!loss,title:loss?t('Servis bitti','Shift over'):zen?t('Afiyet olsun!','Bon appétit!'):day===5?t('Sokağın yıldızı!','Star of the alley!'):t('Akşam tamam!','Shift complete!'),score,text})
 }
 function add(k){
  if(plate.includes(k)||plate.length>=4){notice(t('Son malzemeyi geri alabilirsin.','Undo the last ingredient.'));a.sfx('click');return}
  const hasMatch=cats.some(q=>q&&!q.leaving&&[...plate,k].every(u=>recipes[q.id][0].includes(u)));
  plate.push(k);plated=cards[k].pulse=.19;a.sfx('card',.93+k*.09);
  if(!hasMatch)notice(t('Bu tabak fişlere uymuyor. Geri al.','No match yet. Undo an ingredient.'));
  else hintTime=0
 }
 function serve(i){
  let q=cats[i];if(!q||q.leaving)return;
  if(current()!==q.id){a.sfx('click');notice(t('Fişteki malzemelerin hepsi tabakta olmalı.','Check all the ingredients on the ticket.'));return}
  q.leaving=.81;q.happy=true;plate=[];active=true;made++;combo++;hintTime=0;
  const fast=q.left>q.ttl*.65,gratuity=1+(fast?1:0)+(!zen&&combo%3===0?1+upgrades[2]:0);
  const gain=100+(fast?35:0)+lim(combo-1,0,8)*10;score+=gain;earn+=gratuity;
  q.tip='+'+(zen?gain:gratuity);
  burst(positions[i],192,12);a.sfx('coin',1+Math.min(combo,6)*.05);
  if(made===goal)wrap(false);
  else if(!cats.some(q=>q&&!q.leaving))next=.25
 }
 function clear(all){
  if(all)plate=[];else plate.pop();
  a.sfx('slide');hintTime=0
 }
 const upgradePrice=i=>6+upgrades[i]*8;
 function buy(i){
  if(upgrades[i]>=3)return;
  if(coins<upgradePrice(i)){marketMsg=t('Biraz daha bahşiş biriktir.','Earn a few more tips.');a.sfx('click');return}
  coins-=upgradePrice(i);upgrades[i]++;a.save('bank',coins);a.save('up'+i,upgrades[i]);
  marketMsg=t('Dükkânın gelişti!','Shop upgraded!');a.sfx('coin')
 }
 function pointer(type,x,y){
  if(type!=='down'||pending)return;
  if(scene==='shop'){
   if(y>=208&&y<398&&x>=57&&x<663){
    const i=Math.floor((x-57)/202)+(y>=303?3:0);if(i<=level){day=i;a.sfx('tap')}
   }
   const row=Math.floor((y-441)/90);
   if(row>=0&&row<3&&x>=490&&x<=646&&Math.abs(y-(486+row*90))<=35)buy(row);
   if(y>=752&&y<829&&x>91&&x<629)open();return
  }
  if(y>88&&y<374){
   const i=positions.findIndex(u=>Math.abs(x-u)<(y>217?93:110));
   if(i>=0)serve(i);return
  }
  if(y>388&&y<512){if(Math.abs(x-84)<70)clear(false);if(Math.abs(x-636)<70)clear(true)}
  cards.forEach(({x:u,y:v},i)=>{if(Math.abs(x-u)<108&&Math.abs(y-v)<65)add(i)})
 }
 function key(code,down){
  if(!down||pending)return;
  if(scene==='shop'){
   if(code==='Enter'||code==='Space')open();
   if(code==='ArrowRight')day=Math.min(level,day+1);
   if(code==='ArrowLeft')day=Math.max(0,day-1);
   return
  }
  if(/^Digit[1-6]$/.test(code))add(Number(code.slice(-1))-1);
  if(['KeyQ','KeyW','KeyE'].includes(code))serve(['KeyQ','KeyW','KeyE'].indexOf(code));
  if(['Backspace','Delete'].includes(code))clear(code==='Delete');
 }
 if(!zen&&(level||coins||medals[0]))shop();else open();
 function update(dt){
  if(!reducedMotion)time+=dt;
  if(scene!=='bar')return;
  plated=Math.max(0,plated-dt);
  hintTime-=dt;
  for(let b of cards)b.pulse=Math.max(0,b.pulse-dt);
  for(let i=bits.length-1;i>=0;i--){
   const b=bits[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=366*dt;b.ttl-=dt;if(b.ttl<0)bits.splice(i,1)
  }
  if(pending){
   for(let i=0;i<cats.length;i++)if(cats[i]?.leaving&&(cats[i].leaving-=dt)<=0)cats[i]=null;
   conclusion-=dt;if(conclusion<=0)done();return
  }
  if(!active){cats[0].age+=dt;return}
  if(!zen){
   clock=Math.max(0,clock-dt);
   if(clock<=0){wrap(true);return}
  }
  for(let i=0;i<3;i++){
   let q=cats[i];if(!q)continue;
   q.age+=dt;
   if(q.leaving){
    q.leaving-=dt;
    if(q.leaving<=0){cats[i]=null;next=Math.min(next,zen?.05:1.5)}
   }else if(!zen){
    q.left-=dt;
    if(q.left<=0){
     q.leaving=.9;lives--;combo=0;a.sfx('alert');notice(t('Bir misafir ayrıldı.','A guest left.'));
     if(!lives){wrap(true);return}
    }
   }
  }
  next-=dt;
  if(next<=0){
   const slot=[0,1,2].find(i=>!cats[i]);
   if(slot!==undefined){addCat(slot);next=zen?.2:3.4-day*.36}
  }
 }
 function paw(x,y,sz,color){
  c.save();c.translate(x,y);c.scale(sz,sz);oval(0,3,10,7,color);
  for(let i=0;i<3;i++)oval(i*9-9,-5-(i===1?4:0),4,5,color);
  c.restore()
 }
 function sparkle(x,y,size,color){
  c.beginPath();c.moveTo(x,y-size);c.quadraticCurveTo(x+1,y-1,x+size,y);c.quadraticCurveTo(x+1,y+1,x,y+size);c.quadraticCurveTo(x-1,y+1,x-size,y);c.quadraticCurveTo(x-1,y-1,x,y-size);shape(color)
 }
 function client(q,i){
  const [fur,patch,ears]=[['#fff1cf','#f69f54','#613748'],['#e79a51','#993e39','#863731'],['#8887aa','#53486a','#433355'],['#ffedc3','#ae6650','#ad5744'],['#45384f','#322638','#312431'],['#ffe0c1','#da7754','#964e43']][q.style];
  const col=q.style===4?cream:ink;
  const x=positions[i],bob=sin(time*3+i)*2;
  const enter=reducedMotion?0:(1-lim(q.age/.42))**3;
  const leave=q.leaving&&!reducedMotion?lim(1-q.leaving/.45)**2:0;
  const joy=q.happy&&!reducedMotion?sin(lim((.81-q.leaving)/.38)*Math.PI):0;
  c.save();c.beginPath();c.rect(x-109,211,218,139);c.clip();
  c.translate(x,293+bob+(enter+leave)*165-joy*6);
  c.rotate(sin(time*2.1+i)*.021);
  oval(0,64,69,38,fur,ink,4);
  rect(-51,35,102,23,q.style%2?teal:red,10,ink,3);oval(0,53,11,11,gold,ink,2);
  for(let s of [-1,1]){
   c.save();c.scale(s,1);
   poly([25,-32,59,-76,71,-4],s>0?ears:patch,ink,4);
   poly([43,-37,57,-62,63,-26],'#ffaca3');
   c.restore()
  }
  oval(0,0,75,55,fur,ink,4);
  c.save();c.beginPath();c.ellipse(0,0,74,54,0,0,tau);c.clip();
  rect(-75,-55,150,110,grad(-55,55,'#fffbd939','#fffadd00','#92343633'));
  if(q.style%2===0){oval(-47,-45,49,38,patch);oval(53,-43,44,36,ears)}
  else for(let j=-1;j<=1;j++)poly([j*22-9,-55,j*22+8,-55,j*20,-26+(j===0?10:0)],patch);
  c.restore();
  const blink=!reducedMotion&&(time+i*.68)%3.86<.14;
  for(let s of [-1,1]){
   if(q.happy||blink)arc(s*32,-2,10,Math.PI,tau,col,4);
   else if(q.leaving){line(s*23,-9,s*39,-2,col,4);line(s*23,3,s*39,-2,col,4)}
   else {oval(s*32,-4,7,10,col);oval(s*32-2,-9,2,3,q.style===4?ink:cream)}
   oval(s*48,11,11,6,'#fc9587');
   for(let j=0;j<2;j++)line(s*56,14+j*6,s*86,7+j*15,ink,2.6);
   arc(s*7,9,7,0,Math.PI,col,2.7)
  }
  poly([-5,4,5,4,0,10],'#ff9580',col,1.6);
  c.restore();
  // The counter occludes the body. Only the paws rest on its front ledge.
  if(enter+leave<.12)for(let s of [-1,1]){
   const py=351-joy*(s>0?17:3),px=x+42*s;
   c.save();c.translate(px,py);const scale=1-(enter+leave)/.12;c.scale(scale,scale);
   oval(2,10,19,7,'#74273851');oval(0,0,19,14,fur,ink,3);
   for(let j of [-1,1])line(j*5,4,j*5,12,ink,2)
   c.restore()
  }
  if(q.happy){
   // Use the vacated ticket space, keeping the cat's expression visible.
   c.save();c.translate(x,159-joy*7);c.globalAlpha=lim(q.leaving/.23);
   rect(-92,-42,184,84,grad(-42,42,'#258875','#0c5a57'),23,ink,3);
   oval(-40,16,41,13,'#ffc986',ink,2);oval(-40,11,41,13,cream,ink,2);
   sushi(q.id,-40,-2,.91);txt(q.tip,42,1,27,gold,77);
   c.restore()
  }else if(!q.leaving||q.leaving>.53){
   c.save();c.translate(x,153-11*enter);c.globalAlpha=1-enter;
   const [list,name]=recipes[q.id],ready=current()===q.id;
   const paper=ready?'#acffbb':cream;
   rect(-106,-54,212,112,'#40142da6',17);rect(-106,-60,212,111,paper,17,ready?teal:ink,4);
   poly([-13,48,0,61,13,48],paper);
   rect(-99,-53,34,28,ready?teal:red,9);txt(['Q','W','E'][i],-82,-38,18,cream);
   txt(ready?t('SERVİS','SERVE'):name,16,-38,21,ready?teal:ink,142);
   list.forEach((k,j)=>{let xx=(j-(list.length-1)/2)*48;oval(xx,6,22,20,plate.includes(k)?'#70d19c':'#ecd9b0');food(k,xx,5,.61)});
   if(!zen){
    const pct=lim(q.left/q.ttl);
    rect(-90,33,180,9,'#ebcaaa',6);rect(-90,33,180*pct,9,pct<.28?red:teal,6)
   }else line(-76,37,76,37,'#daa155',3);
   c.restore()
  }
 }
 function top(){
  if(!zen){
   rect(14,12,123,53,'#683441',20);
   txt(t('GÜN ','DAY ')+(day+1),75,40,24,gold);
   for(let j=0;j<3;j++)paw(165+j*34,41,1,j<lives?'#ff9280':'#6d4047');
   txt(Math.ceil(clock)+' '+t('sn','s'),347,40,33,clock>12?cream:'#ff8374');
  }else{txt(t('SAKİN SERVİS','EASY SHIFT'),131,40,26,gold);txt(score,347,40,31,cream)}
  rect(427,12,135,53,'#10756b',20);txt(made+' / '+goal,494,40,28,cream);
  oval(597,39,16,16,'#f69748','#ffda70',3);paw(597,40,.72,cream);
  txt(zen?'×'+combo:pending?coins:Math.min(9999,coins+earn),663,40,26,gold,76)
 }
 function kitchen(){
  const id=current(),ready=cats.some(q=>q&&!q.leaving&&q.id===id);
  oval(360,465,193,63,'#52252f5c');
  oval(360,452,195,66,grad(386,518,cream,ready?'#9deec1':'#fff4ca',ready?'#65bd98':'#dfac70'),ink,4);
  oval(360,447,177,53,'#f6deaa',ready?teal:'#cf864d',4);
  oval(360,447,165,47,'#ffefd1');
  const bounce=reducedMotion?0:sin(plated/.19*Math.PI);
  if(!plate.length) {paw(360,441,1.8,'#d6a479');txt(t('Hazırlık tabağı','Prep plate'),360,477,21,'#905141')}
  else if(ready){
   oval(360,466,47-bounce*5,12,'#75372436');sushi(id,360,441-6*bounce,1.46+.05*bounce);
   sparkle(293,428,8+sin(time*7)*4,teal);sparkle(427,447,10+cos(time*9)*4,teal)
  }else plate.forEach((k,j)=>{
   const x=360+(j-(plate.length-1)/2)*77;
   oval(x,465,29,8,'#75372424');food(k,x,447-(j===plate.length-1?bounce*10:0),1)
  });
  for(let b=0;b<2;b++){
   let x=b?636:84;rect(x-65,399,130,109,ink,20);rect(x-65,393,130,108,b?'#a13c3f':'#1d6d66',20,ink,3);
   if(!b){arc(x,432,16,-Math.PI*.94,Math.PI*.64,cream,5);poly([x-25,420,x-7,425,x-19,439],cream)}
   else {
    rect(x-13,421,26,30,cream,5);rect(x-18,415,36,5,cream,2);rect(x-6,410,12,7,cream,3);
    for(let j of [-1,1])line(x+j*5,429,x+j*5,444,red,3)
   }
   txt(b?t('Temizle','Clear'):t('Geri al','Undo'),x,477,21,cream,112)
  }
  const missing=!active&&!ready?recipes[0][0].find(k=>!plate.includes(k)):null;
  cards.forEach(({x,y,pulse},k)=>{
   c.save();c.translate(x,y+(reducedMotion?0:Math.sin(pulse/.19*3.14)*3));
   let selected=plate.includes(k),border=selected?'#65dcad':missing===k?gold:ink;
   rect(-107,-58,214,124,'#7d3f35',19);
   rect(-107,-61,214,123,grad(-60,60,'#ffefd0','#f2c389'),19,border,selected||missing===k?6:3);
   rect(-98,-52,34,32,selected?teal:'#824635',10);txt(k+1,-81,-35,20,cream);
   oval(1,8,50,14,'#b8683140');food(k,0,-15,1.30);
   if(selected){oval(80,-33,14,14,teal);line(73,-33,79,-27,cream,3);line(79,-27,88,-39,cream,3)}
   txt(foodNames[k],0,39,23,ink);c.restore()
  });
  const message=hintTime>0?hint:ready?t('Yeşil fişe dokun ve servis et!','Tap the green ticket to serve!'):!active?t('Fişteki malzemeleri tek tek seç.','Choose the ingredients on the ticket.'):combo>=3?t('Seri ','Combo ')+combo+'   •   '+t('Puan ','Score ')+score:t('Fişe bak, tabağı hazırla, kediye dokun.','Read the ticket, prepare the plate, tap the cat.');
  txt(message,360,869,24,hintTime>0?'#ffac99':ready?'#9fffa7':cream,678)
 }
 function market(){
  rect(0,0,W,H,'#26183195');rect(41,47,638,803,ink,35);rect(47,44,626,794,'#ffe7ba',30,'#f5a75f',4);
  rect(47,44,626,91,red,[29,29,0,0]);
  paw(102,90,1.8,gold);txt(t('Nori Sokağı','Nori Alley'),301,92,36,cream);
  oval(519,90,21,21,'#e48b41',gold,4);paw(519,91,.87,cream);
  txt(coins,594,91,30,gold,85);
  txt(t('AKŞAM SEÇ','PICK A SHIFT'),360,174,25);
  for(let i=0;i<6;i++){
   let x=158+i%3*202,y=253+(i>2?95:0),selected=i===day,available=i<=level;
   rect(x-91,y-41,182,82,selected?teal:available?'#ffc36c':'#d0af8a',14,ink,2);
   txt(t('Gün ','Day ')+(i+1),x,y-13,23,selected?cream:ink);
   if(available){for(let j=0;j<3;j++)sparkle(x-28+j*28,y+17,11,j<medals[i]?selected?gold:red:'#986747')}
   else txt(t('Kilitli','Locked'),x,y+17,18,'#6e5040')
  }
  txt(t('DÜKKÂNI GELİŞTİR','SHOP UPGRADES'),360,423,25);
  const upgradesDesc=[[t('Demlik','Tea pot'),t('Sabır +3 sn','Patience +3 s')],[t('Fener','Lantern'),t('Servis +6 sn','Shift +6 s')],[t('Kumbara','Tip jar'),t('3’lü seride +1 altın','+1 gold per triple')]];
  for(let j=0;j<3;j++){
   let y=486+j*90;rect(65,y-39,590,80,'#f4c683',16);
   txt(upgradesDesc[j][0],174,y-9,25);txt(upgrades[j]+'/3',174,y+18,18,red);
   txt(upgradesDesc[j][1],363,y,21,ink,235);
   rect(496,y-29,144,58,upgrades[j]>=3?'#a27864':teal,16);txt(upgrades[j]>=3?t('Tam','Max'):upgradePrice(j)+' '+t('altın','gold'),568,y,22,cream)
  }
  txt(marketMsg,360,731,21,ink,560);rect(91,759,538,62,red,19,ink,3);txt(t('Gün ','Day ')+(day+1)+'  •  '+t('Dükkânı aç','Open shop'),360,791,26,cream)
 }
 function draw(){
  c.lineCap='round';c.lineJoin='round';c.drawImage(canvas,0,0,W,H);
  for(const x of [21,699]){
   const glow=c.createRadialGradient(x,200,10,x,200,113);
   glow.addColorStop(0,'#ffca6977');glow.addColorStop(1,'#ff721200');
   c.globalAlpha=.8+sin(time*3+x)*.15;rect(x-115,85,230,230,glow)
  }
  c.globalAlpha=1;
  for(let j=0;j<24;j++){let x=(j*97+time*9)%W,y=342-(j*37+time*13)%198;oval(x,y,2,2,'#ffcb7070')}
  if(scene==='shop'){market();return}
  top();cats.forEach((q,i)=>{if(q)client(q,i)});kitchen();
  for(let b of bits)if(b.y>94&&b.y<208&&Math.abs(b.x-positions[lim(Math.floor((b.x-22.5)/225),0,2)])>76)
   sparkle(b.x,b.y,lim(b.ttl*6)*5,b.col);
  if(pending){
   rect(87,395,546,116,ink,31);txt(loss?t('Dükkân kapandı','Shop closed'):t('Teşekkürler!','Thank you!'),360,454,42,cream,510)
  }
 }
 return {update,draw,pointer,key}
 }
});
})();
