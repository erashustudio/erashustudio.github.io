(() => {
'use strict';
// S = [tile, direction, channel], T = crystals, M = mirrors, F = splitters, P = linked gates, B = absorbers.
// Each board was exhaustively solved. Starting masks leave all crystals dark.
const boards = [
  {"S":[[43,1,0]],"T":{"18":0},"M":[15],"F":[],"P":[],"B":[47,31],"mask":0,"par":1},
  {"S":[[27,2,0]],"T":{"41":0},"M":[21,35],"F":[],"P":[],"B":[15,31,18],"mask":2,"par":2},
  {"S":[[0,3,0]],"T":{"1":0},"M":[3,28,31],"F":[],"P":[],"B":[40,19],"mask":2,"par":2},
  {"S":[[13,2,0]],"T":{"19":0},"M":[10,34,45,47],"F":[],"P":[],"B":[16,9,7],"mask":6,"par":3},
  {"S":[[34,2,0]],"T":{"41":0},"M":[3,5,14,33,38],"F":[],"P":[],"B":[23,22,6,27],"mask":27,"par":3},
  {"S":[[7,0,0]],"T":{"47":0},"M":[1,5,9,22,23,30],"F":[],"P":[],"B":[6,10,20],"mask":62,"par":4},
  {"S":[[48,2,0],[44,1,1]],"T":{"3":0,"14":1},"M":[12,16,45],"F":[],"P":[],"B":[32,43,42,27],"mask":6,"par":2},
  {"S":[[27,2,0],[43,1,1]],"T":{"0":1,"41":0},"M":[4,7,8,23,37],"F":[],"P":[],"B":[14,46,16,31],"mask":20,"par":3},
  {"S":[[14,0,0],[3,3,1]],"T":{"13":0,"35":1},"M":[0,12,19,24,27,41,44],"F":[],"P":[],"B":[43,9,30,20,28],"mask":27,"par":4},
  {"S":[[48,1,0],[6,2,1]],"T":{"14":0,"43":1},"M":[2,12,13,19,36,37,39,45],"F":[],"P":[],"B":[40,29,0,28,35],"mask":13,"par":4},
  {"S":[[28,0,0],[41,2,1]],"T":{"9":0,"35":1},"M":[2,5,33,36,42,43,45,48],"F":[],"P":[],"B":[21,24,6,27,16,14],"mask":83,"par":5},
  {"S":[[27,2,0],[6,3,1]],"T":{"42":1,"44":0},"M":[0,1,2,4,15,20,22,25,36],"F":[],"P":[],"B":[41,46,12,39],"mask":490,"par":5},
  {"S":[[28,0,0]],"T":{"0":0,"6":0},"M":[5,33,34],"F":[33],"P":[],"B":[45,42],"mask":0,"par":2},
  {"S":[[2,3,0]],"T":{"41":0,"43":0},"M":[27,28,30,37,42],"F":[30],"P":[],"B":[19,47,48],"mask":27,"par":3},
  {"S":[[44,1,0]],"T":{"2":0,"21":0},"M":[16,20,23,30,34,47],"F":[30],"P":[],"B":[42,43,39,38,12],"mask":6,"par":4},
  {"S":[[48,1,0]],"T":{"7":0,"14":0},"M":[10,20,23,35,39,41,45,46],"F":[41],"P":[],"B":[2,12,33,42,1],"mask":83,"par":4},
  {"S":[[3,3,0],[20,2,1]],"T":{"1":0,"43":0,"46":1},"M":[4,5,16,19,36,38,41,45],"F":[38],"P":[],"B":[42,26,23,6,30,9],"mask":15,"par":4},
  {"S":[[14,0,0],[46,1,1]],"T":{"43":0,"44":1,"48":0},"M":[16,20,22,23,24,25,37,40,45],"F":[16],"P":[],"B":[0,6,8,26,4],"mask":55,"par":5},
  {"S":[[3,3,0]],"T":{"2":0},"M":[37,41],"F":[],"P":[24,34],"B":[1,35,6,12],"mask":1,"par":2},
  {"S":[[35,0,0]],"T":{"42":0},"M":[2,19,30,34,48],"F":[],"P":[36,0],"B":[17,38,3],"mask":9,"par":3},
  {"S":[[28,0,0]],"T":{"45":0},"M":[1,6,12,15,19,38,41],"F":[],"P":[30,14],"B":[33,11,36,44,37,0],"mask":21,"par":3},
  {"S":[[2,3,0],[35,0,1]],"T":{"6":0,"23":1},"M":[11,12,36,43,44,45,48],"F":[],"P":[16,38],"B":[40,25,32,8],"mask":37,"par":4},
  {"S":[[6,3,0],[47,1,1]],"T":{"36":1,"43":0},"M":[12,18,28,33,35,37,39,46],"F":[],"P":[48,2],"B":[21,42,25,14],"mask":232,"par":4},
  {"S":[[42,0,0],[0,3,1]],"T":{"8":0,"36":1},"M":[1,6,14,16,20,22,23,33,38],"F":[],"P":[45,17],"B":[26,28,30,39,9,48],"mask":263,"par":5},
  {"S":[[47,1,0],[46,1,1],[43,1,2]],"T":{"6":2,"14":1,"21":0},"M":[3,7,11,15,20,26,27],"F":[],"P":[],"B":[42,34,12,2],"mask":32,"par":4},
  {"S":[[27,2,0],[5,3,1]],"T":{"0":0,"15":1,"23":0},"M":[1,18,22,39,40,42,43],"F":[43],"P":[24,44],"B":[2,20,46],"mask":102,"par":4},
  {"S":[[48,2,0],[6,3,1]],"T":{"0":0,"17":0,"42":1},"M":[1,3,7,8,12,28,37,41,44],"F":[8],"P":[45,9],"B":[21,16,19,23],"mask":45,"par":5},
  {"S":[[5,3,0],[14,0,1],[28,0,2]],"T":{"1":1,"6":0,"35":2},"M":[3,8,11,18,29,33,34,42,43,45],"F":[],"P":[],"B":[40,4,48,37],"mask":699,"par":6},
  {"S":[[4,3,0],[5,3,1]],"T":{"0":0,"22":0,"47":1},"M":[3,12,13,19,23,26,27,42,44,45],"F":[44],"P":[46,24],"B":[36,1,17,34,9,15],"mask":463,"par":6},
  {"S":[[42,0,0],[6,3,1],[2,3,2]],"T":{"5":1,"38":2,"44":0,"47":0},"M":[4,12,14,16,18,20,25,26,27,35,46],"F":[25],"P":[43,24],"B":[34,22,30,0],"mask":2034,"par":7}
];
const colors=['#57edff','#ff708d','#ffd060'], D=[1,0,-1,0,1];
const X=p=>68+(p%7)*84, Y=p=>165+Math.floor(p/7)*84;
const between=(n,a,b)=>Math.max(a,Math.min(b,n));
const step=(p,d)=> (d===0&&p%7===6)||(d===2&&p%7===0)?-1:p+D[d]+7*D[d+1];
const bits=n=>{let b=0;for(;n;n&=n-1)b++;return b};
function trace(A,mask){
 const lines=[],lit=new Set(),seen=new Set(),queue=A.S.slice();
 for(let [p,d,ch] of queue){
   while(true){
     const k=p*16+d*4+ch;if(seen.has(k))break;seen.add(k);
     const q=step(p,d);
     lines.push({p,q,d,ch,key:k});
     if(q<0||q>=49||A.B.includes(q)||A.S.some(s=>s[0]===q))break;
     if(q in A.T){if(A.T[q]===ch)lit.add(q);break}
     p=q;
     if(A.P.includes(p)){p=A.P[1-A.P.indexOf(p)];continue}
     const m=A.M.indexOf(p);
     if(m>=0){if(A.F.includes(p))queue.push([p,d,ch]);d^=mask>>m&1?1:3}
   }
 }
 return {lines,lit,won:lit.size===Object.keys(A.T).length}
}
// Avoid additive white streaks when several colours share an edge. Assign
// small parallel channels, rejoining at the centre of every turning mirror.
function beams(A,route,prev){
 const shared=new Map(),old=new Set(prev?.lines.map(l=>l.key));
 for(const l of route.lines){
   const {p,q}=l;
   l.edge=q<0||q>=49?-(l.key+1):Math.min(p,q)*49+Math.max(p,q);
   if(!shared.has(l.edge))shared.set(l.edge,new Set());
   shared.get(l.edge).add(l.ch)
 }
 let delay=0;
 for(const l of route.lines){
   const {p,q,ch,d}=l,lanes=[...shared.get(l.edge)].sort();
   const offset=(lanes.indexOf(ch)-(lanes.length-1)/2)*8;
   const emitter=u=>A.S.some(s=>s[0]===u);
   const start=emitter(p)?34:A.P.includes(p)?29:0;
   const end=q<0||q>=49?41:A.B.includes(q)?52:q in A.T?51:A.P.includes(q)?55:emitter(q)?57:84;
   const dx=D[d],dy=D[d+1],x=X(p),y=Y(p);
   const point=(v,r=0)=>[x+v*dx+r*Math.abs(dy),y+v*dy+r*Math.abs(dx)];
   const turnIn=A.M.includes(p),turnOut=A.M.includes(q);
   const drawPath=point(start,turnIn?0:offset);
   if(offset&&turnIn)drawPath.push(...point(start+8,offset));
   if(offset&&turnOut)drawPath.push(...point(end-8,offset));
   drawPath.push(...point(end,turnOut?0:offset));
   l.points=drawPath;l.start=start;l.end=end;l.offset=offset;
   l.delay=!prev||old.has(l.key)?-1:Math.min(.24,delay+=.018)
 }
 return route
}
Arcade.register({
 id:'prizma',w:640,h:850,title:['Prizma','Prism'],genre:['Optik bulmaca','Light puzzle'],accent:'#63efff',
 pitch:['Işığı aynalarla yönlendir. 30 odada ışınları böl, geçitleri bağla, kristalleri uyandır.','Bend beams through mirrors, splitters and portals to light the crystals in 30 chambers.'],
 help:[
 ['Aynalara dokunarak ışınları kendi renklerindeki kristallere taşı. Ok tuşları ve boşluk da çalışır.','Tap mirrors to direct each beam to crystals of its color. You can also use arrows and Space.'],
 ['Mor halkalı aynalar ışığı hem yansıtır hem geçirir. Altın geçitler ışığı aynı yönde taşır.','Violet mirrors both transmit and reflect. Golden gates teleport light without changing direction.'],
 ['Üç yıldız için sol üstteki hamle hedefini tuttur. Geri al hamle sayısını da azaltır.','Meet the move target for three stars. Undo restores your move count.'],
 ['İpucu, çözümde döndürmen gereken bir aynayı işaretler. Bölümlerden dilediğin odaya dön.','Hint highlights a mirror to rotate. Revisit unlocked rooms via Levels.']
 ],modes:[['Işık yolculuğu','Journey']],
 create(a){
 const {ctx:c,t,w,h,reducedMotion}=a,PI=Math.PI,TAU=PI*2;
 const chapters=[t('İlk ışık','First light'),t('İkili tayf','Dual spectrum'),t('Ayrışma','Splitting'),t('Solucan deliği','Wormhole'),t('Süpernova','Supernova')];
 const rec=a.load('stars',[]), stars=boards.map((_,i)=>between(+rec?.[i]||0,0,3)),total=()=>stars.reduce((i,j)=>i+j,0);
 const num=n=>String(n).padStart(2,'0');
 let time=0,idx,A,mask,route,angles,undo,cursor=-1,focus=false,hint=-1,flash=0,phase='play',result=0,dust=[],next=0;
 let reward=null,rayAge=0;
 function select(n){
   reward=null;a.progress?.start('prizma');
   idx=n;A=boards[idx];mask=A.mask;route=beams(A,trace(A,mask));undo=[];phase='play';focus=false;cursor=hint=-1;flash=0;dust=[];result=0;
   angles=A.M.map((_,i)=>PI/4-(mask>>i&1)*PI/2);a.save('room',n);
 }
 const highest=()=>stars.indexOf(0)<0?29:stars.indexOf(0);
 select(between(Math.floor(+a.load('room',0))||0,0,highest()));
 function burst(x,y,k,n=12){
   if(reducedMotion)return;
   for(let i=0;i<n;i++){
     let u=TAU*i/n,v=25+Math.random()*90;
     dust.push({x,y,vx:Math.cos(u)*v,vy:Math.sin(u)*v,k,l:1});
   }
 }
 function flip(m,back=false){
   if(m<0||phase!=='play')return;
   if(!back)undo.push(m);
   mask^=1<<m;hint=-1;const prev=route;route=beams(A,trace(A,mask),prev);rayAge=0;
   a.sfx('click',1+m*.06);burst(X(A.M[m]),Y(A.M[m]),'#8cbdff',6);
   for(const q of route.lit)if(!prev.lit.has(q)){burst(X(q),Y(q),colors[A.T[q]],24);a.sfx('bell',.85+A.T[q]*.2)}
   if(route.won){
     phase='solved';next=idx===29?0.98:1.26;
     result=undo.length<=A.par?3:undo.length<=A.par+2?2:1;
     stars[idx]=Math.max(stars[idx],result);a.save('stars',stars);reward=a.progress?.finish(true);
     a.save('room',idx<29?idx+1:0);
   }
 }
 function showHint(){
   let best=50,change=0;
   for(let m=0;m<(1<<A.M.length);m++){
     const n=bits(mask^m);if(n<best&&trace(A,m).won){best=n;change=mask^m}
   }
   hint=A.M.findIndex((q,i)=>change>>i&1);flash=2.7;a.sfx('tap');
 }
 function action(i){
   if(i===0){phase='map';cursor=idx;a.sfx('tap')}
   if(i===1&&undo.length)flip(undo.pop(),true);
   if(i===2){select(idx);a.sfx('swish')}
   if(i===3)showHint();
 }
 function advance(){
   if(idx<29){select(idx+1);a.sfx('swish')}
   else{phase='done';a.end({won:true,title:t('Tayf tamamlandı','Spectrum complete'),text:t('30 odanın tamamı aydınlandı. ','All 30 chambers lit. ')+total()+' / 90 '+t('yıldız','stars'),score:total()})}
 }
 function pointer(type,x,y){
   if(type!=='down')return;
   focus=false;
   if(phase==='map'){
     const u=x-20,v=y-119,i=Math.floor(u/100)+6*Math.floor(v/117);
     if(y>=744&&y<=830&&x>=55&&x<=585){phase='play';a.sfx('tap');return}
     if(u>=0&&u<600&&v>=0&&v<585&&v%117>=22&&v%117<111&&i<=highest()){a.sfx('swish');select(i)}
   }else if(phase==='result'){
     if(y>=446&&y<540&&x>103&&x<537){
       if(x<230){select(idx);a.sfx('swish')}else advance()
     }
   }else if(phase==='play'){
     if(y>=756&&y<=840&&x>=15&&x<625){action(Math.floor((x-15)*4/610));return}
     if(x<26||x>=614||y<123||y>=711)return;
     const q=Math.floor((x-26)/84)+7*Math.floor((y-123)/84);
     flip(A.M.indexOf(q));
   }
 }
 function key(code,down){
   if(!down)return;
   const move={ArrowLeft:-1,ArrowRight:1,ArrowUp:phase==='map'?-6:-7,ArrowDown:phase==='map'?6:7}[code];
   const ok=code==='Space'||code==='Enter';
   if(phase==='play'){
     if(move||ok){
       if(!focus){focus=true;cursor=A.M[0];if(ok)return}
       if(move)cursor=between(cursor+move,0,48);else flip(A.M.indexOf(cursor))
     }
     const i=['KeyM','KeyZ','KeyR','KeyH'].indexOf(code);if(i>=0)action(i)
   }else if(phase==='result'){if(ok)advance();else if(code==='KeyR')select(idx)}
   else if(phase==='map'){
     if(move){cursor=between(cursor+move,0,highest());focus=true}
     if(ok)select(cursor);
     if(code==='KeyM'){focus=false;phase='play'}
   }
 }
 function update(dt){
   if(!reducedMotion)time+=dt;
   rayAge+=dt;flash=Math.max(0,flash-dt);
   const turn=reducedMotion?1:1-Math.exp(-dt*28);
   angles.forEach((v,i)=>angles[i]+=(PI/4-(mask>>i&1)*PI/2-v)*turn);
   dust=dust.filter(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*65;p.l-=dt*1.5;return p.l>0});
   if(phase==='solved'&&(next-=dt)<=0){phase='result';a.sfx('win')}
 }
 function rect(x,y,W,H,r,f,s=null,l=1){
   c.beginPath();c.roundRect(x,y,W,H,r);if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=l;c.strokeStyle=s;c.stroke()}
 }
 function path(pts,f,s=null,b=1){
   c.beginPath();for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);if(f){c.closePath();c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=b;c.stroke()}
 }
 function circle(x,y,r,f,s=null,b=1){
   c.beginPath();c.arc(x,y,r,0,TAU);if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=b;c.strokeStyle=s;c.stroke()}
 }
 function glow(x,y,r,k,val=.52){
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,k);g.addColorStop(1,k+'00');c.save();c.globalAlpha*=val;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
 }
 function txt(s,x,y,size,color='#f4faff',align='center',max=w){
   c.fillStyle=color;c.font='bold '+size+'px Arial';c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y,max)
 }
 function star(x,y,r,on){
   let v=[];for(let i=0;i<10;i++){let a=(i-2.5)*PI/5,n=r*(i%2?.48:1);v.push(x+n*Math.cos(a),y+n*Math.sin(a))}
   path(v,on?'#ffda70':'#334260',on?'#fff3af':'#627396',1.2)
 }
 function logo(x,y,n,k){
   for(let i=0;i<=n;i++)rect(x+i*7-3.5*n-2,y-4,4,8,2,k)
 }
 function backdrop(){
   c.fillStyle='#070e20';c.fillRect(0,0,w,h);
   glow(100,0,530,colors[idx%3],.16);glow(570,780,505,'#8754ff',.15);
   for(let i=0;i<88;i++){c.globalAlpha=.35+.18*Math.sin(i+time);circle(i*239%641,(time*(1+i%8)+i*i*13)%865,i%2+.4,'#84beff')}
   c.globalAlpha=1;
 }
 function crystal(x,y,ch,lit){
   const k=colors[ch];if(lit)glow(x,y,72,k,.9);
   c.save();c.translate(x,y);const pulse=1+.06*Math.sin(time*4+ch);c.scale(pulse,pulse);
   circle(0,0,33,'#07162e',k+(lit?'ff':'71'),1.5);
   path([0,-28,23,-4,0,27,-23,-4],lit?k:k+'37',k,2);
   path([-23,-4,-7,-7,0,-28],lit?'#fcffff':k+'9c');
   path([-23,-4,-7,-7,0,27],k+(lit?'ca':'62'));
   path([0,-28,-7,-7,10,-4],lit?'#fff':k+'55');
   path([0,27,10,-4,23,-4],lit?'#ffffffc0':k+'90');
   path([0,27,-7,-7,10,-4],lit?'#fff':k+'29',k,1);
   if(lit){
     const gleam=2+Math.sin(time*5+ch)*1.6;
     path([11,-18-gleam*2,13,-14,17+gleam,-12,13,-11,11,-7+gleam,10,-11,6-gleam,-12,10,-14],'#fff');
     for(let r of [-1,1]){
       c.beginPath();const start=time*1.6+r*PI/2;
       c.arc(0,0,36,start,start+1.1);c.strokeStyle=k;c.lineWidth=2;c.stroke()
     }
   }
   rect(-14,10,28,14,6,'#09172e');logo(0,17,ch,k);c.restore()
 }
 function tile(p,surface){
   const x=X(p),y=Y(p);
   rect(x-40,y-40,80,80,11,surface,'#213557');
   path([x-29,y-38,x+29,y-38],null,'#5679a045',1.6);
   for(let u of [-1,1])for(let v of [-1,1])circle(x+u*31,y+v*31,1.25,'#385575');
   if(A.B.includes(p)){
     rect(x-31,y-29,62,62,11,'#030a19');rect(x-30,y-32,60,58,10,'#273953','#4b6081',2);
     for(let i=-1;i<=1;i++)path([x-12+11*i,y+9,x+8+11*i,y-13],null,'#101d36',5)
   }
 }
 function mirror(q,i){
   const x=X(q),y=Y(q),split=A.F.includes(q),k=split?'#d690ff':'#8edcff';
   const hintMe=(hint===i&&flash>0)||(idx===0&&undo.length===0);
   if(hintMe){glow(x,y,82,'#ffe590');circle(x,y,35+4*Math.sin(time*5),null,'#ffdc78',3.5)}
   c.save();c.translate(x,y);c.rotate(angles[i]);
   circle(0,0,28,'#09162988',k+(split?'dd':'62'),split?4:1.5);
   for(let s of [-1,1]){
     path([-12*s,20*s,-19*s,19*s,-16*s,12*s],k);
     c.beginPath();c.arc(0,0,25,s>0?.6:PI+.6,s>0?2.34:PI+2.34);c.strokeStyle=k+'99';c.lineWidth=2;c.stroke()
   }
   rect(-39,-4,78,16,6,'#060c1c');
   const glass=c.createLinearGradient(0,-7,0,7);
   glass.addColorStop(0,'#efffff');glass.addColorStop(.33,k);
   glass.addColorStop(.55,split?'#8652eb':'#4176a4');glass.addColorStop(1,'#182451');
   rect(-38,-8,76,15,5,glass,k,2);
   rect(-34,-6,68,3,2,'#efffff');
   const gleam=Math.sin(time*1.66+q*2)*17;
   path([gleam-9,6,gleam,-7,gleam+7,-7,gleam-2,6],'#ffffff84');
   if(split)for(let j=-2;j<=2;j++)rect(8*j-2,-8,4,15,1,'#6530a9');
   for(let d of [-32,32])circle(d,0,5,'#dfefff','#fff',1.5);
   c.restore()
 }
 function board(){
   rect(20,117,600,600,20,'#040c1e','#455478',2);
   const surface=c.createLinearGradient(0,123,0,711);
   surface.addColorStop(0,'#112846');surface.addColorStop(1,'#0b1730');
   for(let q=0;q<49;q++)tile(q,surface);
   c.save();c.beginPath();c.rect(26,123,588,588);c.clip();c.lineCap='butt';
   for(const [width,alpha] of [[19,'1a'],[10,'47'],[5,'ff'],[1.5,null]]){
     for(const {points,ch,delay} of route.lines){
       c.globalAlpha=reducedMotion?1:between((rayAge-delay)*12,0,1);
       path(points,null,alpha?colors[ch]+alpha:'#fff',width)
     }
   }
   if(!reducedMotion)for(const {p,q,d,ch,start,end,offset,delay} of route.lines){
     const dx=D[d],dy=D[d+1],pos=(time*154+ch*21)%84;
     if(rayAge<delay||pos<start+3||pos>end-3)continue;
     const r=offset*Math.min(1,A.M.includes(p)?(pos-start)/8:1,A.M.includes(q)?(end-pos)/8:1);
     c.globalAlpha=1;
     circle(X(p)+dx*pos+r*Math.abs(dy),Y(p)+dy*pos+r*Math.abs(dx),3.4,'#fff',colors[ch],1)
   }
   c.restore();
   for(const [q,d,ch] of A.S){
     c.save();const x=X(q),y=Y(q),k=colors[ch];
     glow(x,y,58,k,.55);c.translate(x,y);c.rotate(-d*PI/2);
     rect(-29,-23,53,46,13,'#0a1931',k,3);rect(-23,-17,35,34,8,k+'37');
     path([5,-16,26,0,5,16],k);rect(30,-11,4,22,2,k);
     logo(-9,0,ch,'#fff');c.restore()
   }
   for(const q of A.P){
     c.save();c.translate(X(q),Y(q));c.rotate(time*1.5);
     circle(0,0,29,'#3c244a','#ffb049',2);
     for(let j=0;j<5;j++){
       c.rotate(TAU/5);path([3,0,16,10,26,-1,12,4],'#ffb738','#ffe190');
       circle(34,0,3,'#ffdf85')
     }
     circle(0,0,8,'#160e31','#fff1be',2);c.restore()
   }
   A.M.forEach(mirror);
   for(const p of Object.keys(A.T))crystal(X(+p),Y(+p),A.T[p],route.lit.has(+p));
   if(focus)rect(X(cursor)-40,Y(cursor)-40,80,80,12,null,'#fff49a',3);
   for(const p of dust){c.globalAlpha=p.l;circle(p.x,p.y,p.l*3,p.k)}c.globalAlpha=1
 }
 function draw(){
   c.lineCap=c.lineJoin='round';backdrop();
   if(phase==='map'){
     txt(t('Işık odaları','Light chambers'),28,50,36,'#fff','left');star(468,50,17,true);txt(total()+' / 90',606,51,26,'#ffda70','right');
     chapters.forEach((ch,i)=>{
       const y=119+i*117;txt(ch.toUpperCase(),26,y+6,18,'#8dc4ef','left');
       for(let j=0;j<6;j++){
         const n=i*6+j,x=70+j*100,active=n<=highest(),sel=n===(focus?cursor:idx);
         rect(x-44,y+26,88,81,15,sel?'#1d4565':active?'#162a45':'#101e34',sel?'#8af2ff':'#2c4262',sel?3:1);
         txt(num(n+1),x,y+51,27,active?'#fff':'#60708a');if(active)for(let z=-1;z<=1;z++)star(x+z*21,y+85,9,stars[n]>z+1)
       }
     });
     rect(60,749,520,76,20,'#62eeff');txt(t('Oyuna dön','Back to game'),320,788,25,'#071d35');return
   }
   const ch=Math.floor(idx/6),msg=A.P.length&&idx<24?t('Altın geçitler aynı yönde bağlı.','Gold gates preserve direction.'):A.F.length&&idx<18?t('Mor ayna ışığı ikiye böler.','Violet mirrors split the beam.'):idx>=6?t('Her kristali kendi rengiyle yak.','Match each crystal to its beam.'):t('Aynayı çevir, ışığı kristale taşı.','Rotate mirrors to light the crystal.');
   txt(num(idx+1)+'   '+chapters[ch],28,38,31,'#f3fbff','left',382);
   txt(t('Hedef ','Target ')+A.par+'   ·   '+t('Hamle ','Moves ')+undo.length,28,84,22,'#96c6e8','left',322);
   for(let j=0;j<3;j++)star(510+37*j,38,15,j<stars[idx]);
   txt(route.lit.size+' / '+Object.keys(A.T).length+'   '+t('kristal','crystals'),607,84,22,'#8cf6ff','right');
   board();
   txt(msg,320,736,20,'#c5d5f2');
   [t('Odalar','Levels'),t('Geri al','Undo'),t('Sıfırla','Reset'),t('İpucu','Hint')].forEach((s,i)=>{
     const x=91+i*152.5,k=i===3?'#ffe385':i===1&&!undo.length?'#7184a2':'#e1f4ff';
     rect(x-70,761,140,74,19,i===3?'#352943':'#142846',i===3?'#81693c':'#3c547a',2);
     txt(s,x,799,23,k)
   });
   if(phase==='result'){
     rect(0,0,w,h,0,'#040920aa');
     rect(85,269,470,304,35,'#112741','#7ee7fe',2.2);
     txt(t('Oda aydınlandı','Chamber lit'),320,320,34);
       if(reward)txt('+'+reward.xp+' XP'+(typeof reward.league==='number'?'   ·   +'+reward.league+t(' lig puanı',' league points'):''),320,549,17,'#8bffcd');
     for(let i=0;i<3;i++){if(i<result)glow(258+62*i,378,50,'#ffb627',.36);star(258+62*i,378,26,result>i)}
     txt(t('Hamle ','Moves ')+undo.length+'   ·   '+t('Hedef ','Target ')+A.par,320,427,22,'#bcd5f8');
     rect(112,458,112,70,18,'#2a406a');txt(t('Tekrar','Retry'),168,494,21);
     rect(240,458,288,70,18,'#7ceeff');txt(idx===29?t('Bitir','Finish'):t('Sonraki oda','Next chamber'),384,494,25,'#0b2043')
   }
 }
 return {draw,update,pointer,key}
 }
});
})();
