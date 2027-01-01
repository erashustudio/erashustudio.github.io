/* The Shattered Valley. Everything near the camera is painted on a logical pixel grid. */
(() => {
'use strict';
const sky=new Image(); sky.src="zaman.webp";
const box=(w,h)=>{let a=document.createElement('canvas');a.width=w;a.height=h;return a};
const surface=document.getElementById('world'), screen=surface.getContext('2d',{alpha:false});
let map=box(480,270), ctx=map.getContext('2d'), tileCache=new Map(), stars=[], sparks=[], scale=1, X=0,Y=0;
const tau=Math.PI*2, sin=Math.sin, cos=Math.cos, round=Math.round, floor=Math.floor;
const palette=['#70ffe4','#ffb43f','#fc8cff','#8ec4ff'];
const seed=n=>()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296};
const rand=seed(1213);
for(let i=0;i<145;i++)stars.push([rand(),rand(),rand()*7,rand()]);
const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(round(x),round(y),round(w),round(h))};
function band(top,bottom,stops){
 const g=ctx.createLinearGradient(0,top,0,bottom);
 stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v));return g
}
function glow(x,y,s,hex,a=.5){
 const g=ctx.createRadialGradient(x,y,0,x,y,s);g.addColorStop(0,hex);g.addColorStop(1,hex+'00');
 const old=ctx.globalAlpha;ctx.globalAlpha=old*a;r(x-s,y-s,s*2,s*2,g);ctx.globalAlpha=old;
}
function shine(x,y,c,n=2){
 r(x-n,y,n*2+1,1,c);r(x,y-n,1,2*n+1,c);r(x,y,1,1,'#fff')
}
function shard(x,y,t,s=1){
 ctx.save();ctx.translate(round(x),round(y+sin(t*3)*1.94));ctx.scale(s,s);
 glow(0,0,19+sin(t*3),'#ffc35f',.64);
 for(let i=0;i<5;i++){
  const u=(i*.2+t*.38)%1;
  const xx=(i%2?1:-1)*(7+sin(4*u+i)*2);
  r(xx,9-u*20,1,1,i%2?'#fff8ac':'#ffac54');
 }
 for(let j=-7;j<=7;j++){
  const n=Math.max(0,round(4.9-Math.abs(j)*.647));
  r(-n-1,j,n*2+3,1,'#58285a');r(-n,j,n+1,1,j<0?'#fffdac':'#ffad45');
  r(1,j,n,1,j<0?'#ffba4b':'#fa703f');r(-n,j,1,1,'#ffffc7')
 }
 r(-1,-3,2,6,'#fff9af');r(-2,0,4,1,'#fffbe0');shine(5,-5,'#fff8c3',sin(5*t)>0?2:1);ctx.restore()
}
function flora(x,y,height,flipped=false){
 ctx.save();ctx.translate(round(x),round(y));if(flipped)ctx.scale(-1,1);
 for(let j=0;j<height;j++){
  const off=round(1.2*sin(j*.19));r(off,-j,1,1,'#342957');
  if(j%3===0){
   let s=(j%2===0?1:-1),w=1+round(2.5*(1-j/height));
   r(s===1?1+off:off-w,-j-1,w,1,'#4a3c84');r(off+w*s,-j-2,1,1,'#a576bf')
  }
 }
 ctx.restore()
}
function makeRock(w,h,key,kind){
 const old=ctx,img=box(w,h+19);ctx=img.getContext('2d');ctx.translate(0,14);
 let rnd=seed(6509+key*87+w*31+h),pick=a=>a[floor(a.length*rnd())];
 let main=kind==='cliff',m=kind==='moving';
 const col=main?['#27204c','#161433','#1e1942','#1f1943','#151333']:['#3b315e','#2c2751','#3e3568','#322a59','#483763'];
 r(0,0,w,h,'#120e31');
 for(let y=3;y<h-1;y+=8){
  for(let x=-floor(rnd()*18);x<w;){
   let ww=8+floor(rnd()*17),hh=5+floor(rnd()*3),shade=pick(col);
   r(x+1,y,ww-1,hh,shade);r(x+2,y,ww-3,1,'#59427755');r(x+1,y+1,1,hh-1,'#9361b326');
   r(x+ww-2,y+hh-1,2,1,'#110e31');r(x+2,y+3,3,1,'#20163366');
   x+=ww
  }
 }
 if(h>=26)r(0,10,w,h-10,band(9,Math.min(h,36),['#100a2900','#100a29ac','#0c0a21e5']));
 r(0,0,w,4,m?'#88eeee':'#d3abfe');r(0,1,w,2,m?'#41aaa7':'#8d62cc');r(0,3,w,2,'#50357d');
 for(let x=0;x<w;x++){
  let n=rnd();if(n<.46)r(x,1,2,1,'#ffd5dd83');
  if(n>.59)r(x,3,1+floor(rnd()*3),1+floor(4*rnd()),pick(['#603fa1','#573884','#392463']));
  if(n<.13)r(x,-1,2,1,'#b28af1');
  if(n<.026&&!m){
   let vlen=4+rnd()*Math.min(29,h+2);
   for(let yi=4;yi<vlen;yi++){
    let i=x+round(sin(yi*.4));r(i,yi,1,1,'#503f92');
    if(yi%4===0)r(i-(yi%8===0?1:0),yi,2,2,pick(['#6559b5','#805ac0','#5770a4']))
   }
  }
  if(main||(!m&&rnd()<.089)){
   let u=2+floor(rnd()*3);
   r(x,-u+2,1,u-1,pick(['#9d60c9','#ea93ef','#b987ea','#7451b4']));
   if(n<.06){r(x,-u-1,1,u+1,'#4a3373');r(x-1,-u-2,3,2,pick(['#ef6a97','#ffb074','#dd7dd8']))}
  }
 }
 if(m){r(2,h-3,w-4,2,'#246d89');for(let x=w/2-7;x<=w/2+7;x+=6){r(x,7,3,3,'#79fff1');r(x+1,8,1,1,'#eaffff')}}
 ctx=old;return img
}
function rock(x,y,w,h,k,kind='rock'){
 let id=[w,h,k,kind].join('-');
 if(!tileCache.has(id)){if(tileCache.size>65)tileCache.clear();tileCache.set(id,makeRock(w,h,k,kind))}
 ctx.drawImage(tileCache.get(id),round(x),round(y)-14)
}
function stones(x,y,n,s,t){
 ctx.save();ctx.translate(round(x),round(y));ctx.scale(s,s);
 const colors=['#402969','#7951a1','#b35ebd','#e888cd'];
 for(let i=0;i<n;i++){
  let h=round(7+6*(.5+.5*cos(i*2+3))),xx=i*4;
  for(let a=0;a<h;a++){
   const v=round(a*(i%2?.16:-.21)),ww=Math.min(2,h-a-1);
   r(xx-ww+v,-a,ww+1,1,colors[1]);r(xx+v+1,-a,ww,1,colors[0]);
   if(a>h/2)r(xx-ww+v,-a,1,1,colors[a>h-3?3:2]);
  }
 }
 if(sin(t*2+x)>.63)shine(-2,-12,'#ffebb2',1);ctx.restore()
}
function portal(x,y,t,menu=false){
 if(menu){const save=ctx,sprite=box(82,80);ctx=sprite.getContext("2d");portal(41,64,t);ctx=save;ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,round(x)-56,round(y)-87,112,109);return}
 ctx.save();ctx.translate(round(x),round(y));if(menu)ctx.scale(1.36,1.36);
 glow(0,-20,41,'#45fdfb',.41);
 const arch=band(-40,0,['#82fef8','#2fcfe2','#1d568d','#171b4d','#4dfffb']);
 for(let j=0;j<40;j++){
  let w=j>24?round(Math.sqrt(Math.max(0,15*15-(j-24)**2))):15;
  r(-w,-j,2*w+1,1,arch);r(-w+1,-j,Math.max(1,w*2-1),1,'#10254c77')
 }
 for(let i=0;i<8;i++){
  for(let j=0;j<14;j++){
   let a=t*.88+i*.79+j*.106,rad=3+j*.688;
   r(cos(a)*rad,-18+sin(a)*rad*1.33,1,2,j<5?'#359bbf':'#49e9ef93');
  }
 }
 for(let j=0;j<36;j++){
  let a=t*(.8+(j%7)/17)+j*3.66,w=3+(j*129%9);
  r(cos(a)*w,-20+sin(a)*(w+3),1,j%4?1:2,j%4?'#a7fffa':'#fff')
 }
 glow(0,-19,12,'#48fff3',.77);shine(0,-19,'#b1fffb',3);
 for(let s of [-1,1]){
  ctx.save();ctx.scale(s,1);
  for(let j=0;j<4;j++){
   let yy=-6*(j+1);
   r(15,yy,7,6,'#100e39');r(16,yy,5,5,'#4c4782');r(16,yy,2,5,'#7670a7');
   r(16,yy,5,1,'#a683bf');r(14,yy,1,6,'#75ffed');r(15,yy,1,5,'#25c9cf')
  }
  for(let j=0;j<5;j++){
   let a=(j+.49)*Math.PI/10;
   for(let k=0;k<7;k++){
    let b=(j+(k+.3)/7)*Math.PI/10;
    for(let p=14;p<=21;p++){
     r(cos(b)*p,-24-sin(b)*p,1.6,1.6,p===14?'#8bfffb':(k===6||p===21)?'#231947':p===20?'#b08fd4':p<17?'#5c8db5':j%2?'#585081':'#685692')
    }
   }
   if(j==1||j==3)r(cos(a)*18,-24-sin(a)*18,2,2,'#77ffec');
  }
  for(let j of [0,-23]){r(13,j-4,10,4,'#231b48');r(13,j-4,10,1,'#b6a2df');r(14,j-3,8,2,'#705898')}
  for(let j=0;j<9;j++){let f=(t*9+j*5.32)%46;r(22+sin(j*7+t)*4,-f,1,2,'#76fff8aa')}
  ctx.restore()
 }
 r(-4,-47,9,7,'#2a2154');r(-4,-47,9,1,'#ccafe4');glow(0,-44,9,'#14fff7',.7);
 for(let j=-3;j<=3;j++){let n=3-Math.abs(j);r(-n,-44+j,n*2+1,1,'#97fcfd')}
 r(-12,-1,25,1,'#cbfffa');glow(0,-1,14,'#6affed',.4);ctx.restore()
}
// A stitched, chalk-white hood, a dark visor and a long windblown poppy scarf.
const hood=[
'    #######    ',
'  ##wwwwwww##  ',
' #wwwwwwwwwww# ',
' #wwwwwwwwwww# ',
'#wwwwwwwaaaaaa#',
'#wwwva#########',
'#wwwv#dddddddd#',
'#awwv#ddeddedd#',
'#vaav#ddeddedd#',
' #vva#ddeddedd#',
' #vvva######## ',
'  ##vaaaaaaa#  ',
'    ########   '
];
const cloak=[
'   #rrrrrrrr#  ',
'  #prrrrrrrp#  ',
'   #vaawwwa#   ',
'   #aawwwww#   ',
'  #vawwwwwwa#  ',
'  #vvvaaaav#   ',
'   ########    '
];
const inks={'#':'#201237',d:'#232041',w:'#fff9e7',a:'#f0e3fc',v:'#bfabdf',p:'#ba1f53',r:'#ff4257',e:'#93fffe'};
function actor(a,t,echo=-1,big=false,solids=[],reduced=false){
 const {x,y,dir,grounded:g,vx,vy}=a;
 if(big){const save=ctx,sprite=box(48,28);ctx=sprite.getContext("2d");actor({...a,x:25,y:26},t,echo);ctx=save;ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,round(x)-41,round(y)-43,79,46);return}
 // Link the gait to distance travelled so an echo plants its feet on
 // exactly the same frames as the original run, even after a rewind.
 const moving=g&&Math.abs(vx)>.28, phase=a.stride==null?t*15:a.stride*tau/36;
 const impact=reduced?0:round(2*Math.min(1,(a.landing||0)/5));
 let bob=impact+(moving?-round(Math.abs(sin(phase))):g?round(sin(t*3)):vy<0?-1:0);
 let cx=round(x);
 for(const b of solids){
  if(b.open)continue;
  // Tuck the hood in when hugging a wall or passing under a low ledge.
  if(y>b.y&&y-19<b.y+b.h){
   if(x<=b.x)cx=Math.min(cx,round(b.x)-8);
   else if(x>=b.x+b.w)cx=Math.max(cx,round(b.x+b.w)+8);
  }
  if(cx+8>b.x&&cx-8<b.x+b.w&&y>=b.y+b.h+19)
   bob=Math.max(bob,round(b.y+b.h)-round(y)+22);
 }
 const c=echo<0?inks:echo%2?{'#':'#312252',d:'#271d53',w:'#c096ff',a:'#a179f1',v:'#9a7ee2',p:'#9d59df',r:'#ed8eff',e:'#fff'}:
 {'#':'#21204b',d:'#193e61',w:'#98fff8',a:'#63f5fb',v:'#42bacf',p:'#2393ce',r:'#52f9f9',e:'#fff'};
 ctx.save();ctx.translate(cx,round(y));ctx.scale(dir,1);
 if(echo>=0){glow(0,-12,20,c.w,.35);ctx.globalAlpha*=.69}
 for(const s of [-1,1]){
  const l=g?s*(2+(moving?round(sin(phase)*3):impact)):s*(vy<0?3:4);
  const f=g?(moving?round(Math.max(0,s*cos(phase))*3):0):vy>0?1:s>0?0:3;
  r(l-2,-5-f,5,5,c['#']);r(l-1,-4-f,3,3,c.v);r(l,-3-f,2,2,c.a);
 }
 ctx.translate(0,bob);
 for(let j=0;j<15;j++){
  const drift=g?(moving?-.16:.19):Math.max(-.65,-vy*.09);
  const v=round(-10+sin(t*(moving?11:5)-j*.47)*1.4+j*drift);
  r(-5-j,v,1,4,c['#']);r(-5-j,v,1,j>10?1:3,c.p);r(-5-j,v,1,1,c.r);
 }
 const draw=(bitmap,oy,blink)=>bitmap.forEach((row,i)=>{for(let k=0;k<row.length;k++){let z=row[k];if(z!==' ')r(k-7,oy+i,1,1,c[blink&&z==='e'&&i!==9?'d':z])}});
 draw(cloak,-10);r(-5,-8,3,4,c['#']);r(-5,-8,2,3,c.v);r(-5,-6,2,1,c.a);
 draw(hood,-22,(t+1.8)%4.39<.115);
 r(-4,-10,9,2,c.r);r(-3,-10,5,1,echo<0?'#ff8d70':c.w);r(-6,-10,2,2,c.p);
 ctx.restore()
}
function mark(x,y,i,col){
 switch(i){
 case 0:for(let j=-2;j<=2;j++){const k=2-Math.abs(j);r(x-k,y+j,1,1,col);r(x+k,y+j,1,1,col)}break;
 case 1:r(x-2,y-2,5,5,col);r(x-1,y-1,3,3,'#171534');break;
 case 2:r(x-2,y,5,1,col);r(x,y-2,1,5,col);break;
 default:r(x-1,y-2,3,1,col);r(x-1,y+2,3,1,col);r(x-2,y-1,1,3,col);r(x+2,y-1,1,3,col)
 }
}
function plate(p,t){
 const {x,y,active:b,color:i}=p,c=palette[i],d=b?2:5;
 glow(x,y-2,18,c,b?.8:.3);
 r(x-14,y-2,28,3,'#201635');r(x-10,y-d-1,20,d+1,'#211839');r(x-9,y-d,18,d,c);r(x-8,y-d,16,1,'#fff9df');
 if(!b){let yy=round(y-15+sin(t*4));r(x-4,yy-4,9,9,'#140e34eb');mark(x,yy,i,c)}
 else r(x-11,y,22,1,c)
}
function gate(q,t){
 let {x,y,w,h,open,color:i}=q,c=palette[i],u=x+4;
 if(!open){
  r(x,y,8,h,'#191439dc');r(x+1,y,1,h,c);r(x+6,y,1,h,c);r(x+3,y,2,h,c+'c8');
  for(let j=0;j<h;j+=19)r(x+3,y+(j+t*27)%(h-4),2,4,'#fff');
  for(let j=0;j<h;j+=13)glow(u,y+j,10,c,.25)
 }else{
  for(let j=0;j<h;j+=9)r(u,y+(j+t*18)%h,1,2,c+'85');
 }
 for(let yy of [y,y+h-4]){r(x-3,yy,14,5,'#130f33');r(x-2,yy+1,12,1,'#8263aa');r(x,yy+2,8,2,c)}
 r(u-5,y-5,11,11,'#191337');mark(u,y,i,c)
}
// Confine light spilling onto stone to the ledge below its source.
function spill(platforms,x,y,radius,color,pulse){
 let ledge;
 for(const b of platforms){
  if(b.y>=y&&x>=b.x&&x<b.x+b.w&&(!ledge||b.y<ledge.y))ledge=b;
 }
 if(!ledge||ledge.y-y>52)return;
 ctx.save();ctx.beginPath();ctx.rect(round(ledge.x),round(ledge.y),ledge.w,ledge.h);ctx.clip();
 ctx.globalCompositeOperation='lighter';
 ctx.translate(round(x),round(ledge.y));ctx.scale(1,.42);
 glow(0,0,radius,color,pulse);
 ctx.restore();
}
function paintRoom(s,t,index,reduced){
 const l=s.level;
 if(index>1)r(0,0,480,270,['#45155511','#19105a1e','#00567822','#33002d28'][floor(index/3)]);
 for(let i=0;i<l.platforms.length;i++){
  let b=l.platforms[i],m=b.moving;
  if(m){
   for(let j=0;j<1;j+=.06)r(b.x0+b.w*.5+j*b.dx,b.y0+5+j*b.dy,2,2,'#76eff7a0');
   for(const side of [8,b.w-9]){
    const x=b.x+side,y=b.y+b.h;
    glow(x,y,10,'#70ffe4',.33);
    r(x-2,y,5,1,'#d4fff4');
    r(x-1,y+1,3,2+sin(11*t+side),'#70ffe4b0');
   }
  }
  rock(b.x,b.y,b.w,b.h,i,m?'moving':'rock');
  if(!m&&b.w>60&&b.y>=200){flora(b.x+5,b.y,7);flora(b.x+b.w-7,b.y,5,true)}
 }
 spill(l.platforms,l.exit.x,l.exit.y,33,'#54e9ff',.45+.07*sin(t*3));
 portal(l.exit.x,l.exit.y,t);
 if(s.mirror&&!s.shard){
  const x=l.exit.x,y=l.exit.y;
  r(x-13,y-30,27,29,'#1a1047df');r(x-9,y-36,19,6,'#1a1047d3');
  r(x-5,y-22,11,10,'#ffce68');r(x-3,y-28,7,7,'#ffce68');r(x-2,y-26,5,4,'#241543');r(x-1,y-19,3,4,'#55214c')
 }
 if(!s.shard){
  spill(l.platforms,l.shard.x,l.shard.y,19,'#ff993e',.4+.08*sin(t*3));
  shard(l.shard.x,l.shard.y,t);
 }
 for(const p of l.plates)plate(p,t);
 for(const g of l.gates)gate(g,t);
 for(const p of l.spikes){
  let count=Math.round(p.w/8);
  for(let j=0;j<count;j++){
   let x=round(p.x+(j+.5)*p.w/count);
   for(let k=0;k<9;k++){
    let n=floor(k*.42);
    r(x-n-1,p.y-9+k,2*n+3,1,'#4a1544');
    r(x-n,p.y-9+k,n+1,1,k<4?'#fff4cf':'#ffaf99');r(x+1,p.y-9+k,n,1,'#fc4160')
   }
  }
  r(p.x,p.y-1,p.w,2,'#ff546b')
 }
 const solids=l.platforms.concat(l.gates);
 // Shadows sit on the closest surface. Clip scarves and replay trails
 // against the same solid silhouettes as the physics, including lifts.
 const hero=s.hero;
 let support;
 for(const b of solids){
  if(!b.open&&hero.y<=b.y&&hero.x>=b.x&&hero.x<=b.x+b.w&&(!support||b.y<support.y))support=b;
 }
 if(support&&support.y-hero.y<65){
  const n=round(7-(support.y-hero.y)/15);
  const left=Math.max(support.x,hero.x-n),right=Math.min(support.x+support.w,hero.x+n);
  r(left,support.y,right-left,1,'#201036ae');
  r(left+2,support.y+1,Math.max(0,right-left-4),1,'#2113446e');
  if(!reduced&&hero.landing)spill(l.platforms,hero.x,hero.y,23-hero.landing*2,'#67e9ff',hero.landing*.06);
 }
 ctx.save();ctx.beginPath();ctx.rect(0,0,480,270);
 for(const b of solids)if(!b.open)ctx.rect(round(b.x),round(b.y),b.w,b.h);
 ctx.clip('evenodd');
 for(let i=0;i<s.ghosts.length;i++){
  const g=s.ghosts[i];
  // Frozen recordings may share one pose on a switch. Composite it once.
  if(s.ghosts.some((other,j)=>j<i&&Math.abs(other.x-g.x)<2&&Math.abs(other.y-g.y)<2))continue;
  const d=Math.hypot(g.x-hero.x,g.y-hero.y);
  if(d<2)continue;
  ctx.globalAlpha=Math.min(1,(d-2)/13);
  actor(g,t,i,false,solids,reduced);
 }
 ctx.globalAlpha=1;
 actor(hero,t,-1,false,solids,reduced);
 for(let i=sparks.length-1;i>=0;i--){
  const p=sparks[i],z=Math.max(0,(t-p.time)/p.d);
  if(z>=1){sparks.splice(i,1);continue}
  ctx.globalAlpha=Math.max(0,1-z*z);
  const xx=p.x+p.dx*z,yy=p.y+p.dy*z+z*z*p.g;
  if(p.sz===3)shine(xx,yy,p.c,1);else r(xx,yy,p.sz,p.sz,p.c)
 }
 ctx.restore();
 if(l.plates.some(p=>p.active&&Math.abs(s.hero.x-p.x)<=13&&Math.abs(s.hero.y-p.y)<1)){
  for(let j=0;j<2;j++)for(let k=0;k<5;k++){let n=2-Math.abs(2-k);r(s.hero.x+3+j*4-n,s.hero.y-32+k+sin(t*6),n+1,1,'#86ffec')}
 }
}
function paintMenu(w,h,t){
 const narrow=innerHeight>=innerWidth,compact=!narrow&&(innerWidth<760||w/h<1.54);
 const y=round(h*(narrow?.82:.826)),a=round(w*(narrow?.49:.428)),b=round(w*(narrow?.66:.605));
 const x=round(w*(narrow?.34:compact?.222:.285)),end=round(w*(narrow?.8:compact?.84:.775)),y2=y-(narrow?3:6);
 for(let k=0;k<27;k++){
  let f=k/27,xx=k%2?w-k*2:k*2;
  flora(xx,y-1,3+Math.abs(18*sin(xx*6.357)),k%2===0);
 }
 rock(0,y,a,h-y,42,'cliff');rock(b,y2,w-b,h-y2,43,'cliff');
 for(let j=0;j<6;j++){
  let xx=j*6+3,ht=floor(h*(.08+sin(j*91)*.06));
  flora(xx,y,ht,true);flora(w-xx,y2,ht);
 }
 stones(3,y,4,1.3,t);stones(a-16,y,3,.76,t);stones(b+6,y2,2,.92,t);stones(w-18,y2,4,1.55,t);
 for(let j=0;j<35;j++){
  const off=j%2===1,xp=round((j*1.618%1)*(off?w-b-4:a-4)+(off?b:0)),yp=off?y2:y;
  if(Math.abs(xp-(off?end:x))>14)
   flora(xp,yp,(j*1.73%1)*7+3,off)
 }
 portal(end,y2,t,true);
 const weight=narrow?.7:1, foot={y,dir:1,grounded:true,vx:0,vy:0};
 for(let k=2;k>0;k--){
  ctx.globalAlpha=(k===2?.33:.61)+.084*sin(t*2-k);
  actor({...foot,x:x-(k*weight*26+sin(t*1.7-k)*2)},t-k*.17,k-1,true);
 }
 ctx.globalAlpha=1;actor({...foot,x},t,-1,true);
 for(let j=0;j<38;j++){
  let c=j%3===1?'#fff6ba':'#d89bfa',xx=((j*.7457)%1)*w+sin(j+t)*3;
  const a=(t*.27+j*.433)%1;
  ctx.globalAlpha=.87*sin(a*Math.PI);r(xx,y-a*33-3,1,1,c)
 }
 ctx.globalAlpha=1;
}
function sizeMenu(w,h){
 const landscape=w>h;
 let mh=landscape?Math.max(243,Math.min(325,Math.round(h*.351))):Math.min(438,Math.max(300,Math.round(h*.555)));
 return [Math.round(mh*w/h),mh]
}
const stamps={};
function drawSky(w,h,t,playing,idx,mirror){
 const ar=w/h,aspect=1672/941;
 if(sky.complete&&sky.naturalWidth){
  const b=Math.max(w/sky.naturalWidth,h/sky.naturalHeight),sw=w/b,sh=h/b;
  const left=ar<1?Math.max(0,sky.naturalWidth*.811-sw*.75):(sky.naturalWidth-sw)*.5;
  const sx=Math.min(sky.naturalWidth-sw,left);
  const sy=(sky.naturalHeight-sh)*(playing?.53:.42);
  screen.imageSmoothingEnabled=true;
  if(playing&&idx>=3||mirror){
   const z=floor(idx/3),id=Number(mirror)+'-'+z+'-'+w+'-'+h;
   if(stamps.id!==id){
    let buf=box(w,h),k=buf.getContext('2d');
    if(mirror){k.translate(w,0);k.scale(-1,1)}
    k.filter=mirror?'hue-rotate('+(-80+z*14)+'deg) saturate(1.18)':['none','hue-rotate(-34deg)','hue-rotate(25deg) saturate(.95)','hue-rotate(-60deg)'][z];
    k.drawImage(sky,sx,sy,sw,sh,0,0,w,h);stamps.buf=buf;stamps.id=id
   }
   screen.drawImage(stamps.buf,0,0);
  }else screen.drawImage(sky,sx,sy,sw,sh,0,0,w,h);
 }else{screen.fillStyle='#261052';screen.fillRect(0,0,w,h)}
 const shade=screen.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,playing?'#0e082ce6':'#0c06378c');shade.addColorStop(.24,playing?'#0c07334f':'#180d3900');
 shade.addColorStop(.7,playing?'#15123e6e':'#100c3700');shade.addColorStop(1,playing?'#0a062be6':'#0a062b58');screen.fillStyle=shade;screen.fillRect(0,0,w,h);
}
function render({mirror=false,overview=false,state=null,t=0,index=0,reduced=false,top=0,bottom=0,flash=0,won=false}){
 const ratio=Math.min(devicePixelRatio||1,1.7,2250/Math.max(innerWidth,innerHeight));
 const w=round(innerWidth*ratio),h=round(innerHeight*ratio);
 if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h}
 const [mw,mh]=state?[480,270]:sizeMenu(innerWidth,innerHeight);
 if(map.width!==mw||map.height!==mh){map.width=mw;map.height=mh}
 drawSky(w,h,t,!!state,index,mirror);
 ctx.clearRect(0,0,mw,mh);
 const st=reduced?1:t;
 if(state){
  const focus=!overview&&h>=w&&innerWidth<=690;
  const show=focus?Math.min(480,Math.max(286,617*w/h)):480;
  scale=Math.min(w/show,(h-(top+bottom)*ratio)/270);
  X=focus?round(Math.max(w-480*scale,Math.min(0,w*.5-state.hero.x*scale))):round((w-480*scale)/2);Y=round((h-(bottom-top)*ratio-270*scale)*.5);
  if(X>1){
   let g=screen.createLinearGradient(0,0,w,0);
   const q=X/w;
   g.addColorStop(0,'#0d0928ee');g.addColorStop(q,'#10093771');g.addColorStop(q+.002,'#0c103100');g.addColorStop(1-q-.002,'#0c103100');g.addColorStop(1-q,'#10093771');g.addColorStop(1,'#0d0928ee');
   screen.fillStyle=g;screen.fillRect(0,0,w,h)
  }
  if(Y+270*scale<h-2){
   let y=Y+270*scale;let g=screen.createLinearGradient(0,y,0,h);g.addColorStop(0,'#100c29');g.addColorStop(1,'#110e2799');
   screen.fillStyle=g;screen.fillRect(0,y,w,h-y+1)
  }
 }else{X=0;Y=0;scale=w/mw}
 for(let i=0;i<stars.length;i++){
  let [xx,yy,p,z]=stars[i],a=.46+.44*sin(st*(1+z)+p*4);
  ctx.globalAlpha=a;let l=xx*mw,k=yy*mh*.72;
  if(i%11===0&&a>.46)shine(l,k,'#ffe3ec',1+floor(z*2));else r(l,k,1,1,i%7===0?'#fac27e':'#fff9ff')
 }
 ctx.globalAlpha=1;
 if(!reduced){
  const u=(t+3)%9;
  if(u<1.15)for(let j=0;j<25;j++){
   ctx.globalAlpha=(1-j/25)*.76*Math.sin(Math.PI*u/1.15);
   r(mw*(.65-u*.24)+j,mh*(.04+u*.202)-j*.45,2,1,'#fcdfdf')
  }ctx.globalAlpha=1
 }
 if(reduced)sparks.length=0;
 if(state)paintRoom(state,st,index,reduced);else paintMenu(mw,mh,st);
 if(state&&(X<0||w<480*scale)){
  const px=state.level.exit.x*scale+X;
  if(px<0||px>w){
   const s=px<0?-1:1;
   let xx=round((s>0?w-X:-X)/scale-s*11),yy=state.level.exit.y-18;
   r(xx-9,yy-8,19,17,'#0b0e34c9');
   for(let j=-4;j<=4;j++)r(xx+(4-Math.abs(j))*s,yy+j,2,1,'#74fafa');
   r(xx-5,yy,9,1,'#74fafa')
  }
 }
 screen.imageSmoothingEnabled=false;
 screen.drawImage(map,X,Y,state?round(480*scale):w,state?round(270*scale):h);
 if(flash>0&&!reduced){
  screen.fillStyle=won?'#ffdb96':'#80f7ff';screen.globalAlpha=Math.min(.28,flash*.3);screen.fillRect(0,0,w,h);screen.globalAlpha=1;
  for(let i=0;i<21;i++){
   screen.fillStyle='#befcff';screen.globalAlpha=.19*flash;
   screen.fillRect((i*431%w)-w*flash,i*.05*h,w*flash,1+flash*4)
  }screen.globalAlpha=1
 }
}
function burst(x,y,kind,n,time){
 let col=kind==='death'?['#ff595d','#ffd7ad']:kind==='shard'||kind==='win'?['#ffab44','#fff9a5','#fff']:['#55fff1','#fff','#a2aafa'];
 for(let i=0;i<n;i++){
  let a=rand()*tau,d=8+rand()*(kind==='win'?76:23);
  const ground=kind==='land'||kind==='dust'||kind==='jump';
  sparks.push({x,y,time,d:ground?.22+rand()*.15:.36+rand()*.37,
   dx:ground?(i%2?1:-1)*(4+rand()*11):cos(a)*d,
   dy:ground?-6-rand()*7:sin(a)*d-7,g:ground?12:10+rand()*17,
   sz:ground?1:rand()>.77?3:rand()>.51?1:2,c:col[i%col.length]})
 }
}
globalThis.Valley={render,burst,sky,clearEffects(){sparks.length=0}};
})();
