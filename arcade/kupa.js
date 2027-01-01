(() => {
'use strict';
Arcade.register({
 id:'kupa',w:960,h:580,title:['Pati Kupası','Paw Cup'],genre:['Futbol','Football'],duo:true,accent:'#39ffdc',
 pitch:['Tilki ve rakun sahada! Şutunu alevlendir, son saniyeye kadar kaleni savun.','Fox vs raccoon! Charge your super shot and defend your goal to the final whistle.'],
 modes:[['Kupa turu','Cup run'],['İki kişi','2 players']],
 onlineHelp:[
 ['Odayı açan soldaki tilki, katılan sağdaki rakun. Kendi oyuncun SEN etiketiyle işaretli.','The host plays the fox on the left. The guest plays the raccoon on the right. Look for YOU.'],
 ['Ekrandaki oklarla koş ve zıpla, şuta dokun. Klavyede A / D veya ← → ile koş, W veya ↑ ile zıpla. Boşluk veya Enter ile vur.','Use the on-screen arrows and kick button. On a keyboard, move with A / D or ← →, jump with W or ↑ and kick with Space or Enter.'],
 ['Havadayken şut çekerek topu yere çak. Enerjin dolunca sonraki isabetli şut alev alır.','Kick in midair to spike the ball. A full energy bar sets your next clean shot on fire.'],
 ['60 saniye sonunda önde ol veya 5 gole ulaş. Eşitlikte ilk golü atan kazanır.','Lead after 60 seconds or be the first to five goals. If tied, the next goal wins.']
 ],
 help:[
 ['Soldaki tilki sensin. A / D ile koş, W ile zıpla, boşlukla şut çek. Telefonda yön ve hareket tuşlarını kullan.','Control the fox on the left. A / D to run, W to jump, Space to shoot. On mobile use the on-screen controls.'],
 ['İki kişilik maçta sağdaki rakun için ← → ↑ ve Enter kullan. Tek ekranda iki taraftaki tuşlarla da oynayabilirsin.','In a local duel use ← → ↑ and Enter for the raccoon. You can also use the on-screen buttons on each side.'],
 ['Topa yaklaşınca şuta dokun. Havada vurursan top aşağı gider. Enerjin dolunca bir sonraki isabetli şut alev alır.','Tap shoot near the ball. Jump and strike to spike it down. A full meter ignites your next successful shot.'],
 ['60 saniyede önde ol veya 5 gol at. Eşitlikte ilk gol kazanır. Kupa turunda üç rakibi art arda yenmeye çalış.','Lead after 60 seconds or score 5. A tie triggers sudden death. Win all three stages of the cup.']
 ],
 create(a,mode) {
 const {w:W,h:H,t}=a, duel=!!mode, floor=437, R=21, post=302, line=72;
 const net=duel&&a.net,seat=net?net.seat:0,guest=seat===1,host=!!net&&!guest;
 const edge=line+48,ceiling=96; // Clear the crossbar and the score panel.
 const rank=duel?0:Math.min(2,Math.max(0,Number(a.load('stage',0))||0))|0;
 const cups=Number(a.load('cups',0))||0, stage=[t('Çeyrek final','Quarterfinal'),t('Yarı final','Semifinal'),t('Final','Final')][rank];
 const art=document.createElement('canvas'); art.width=W*2;art.height=H*2;
 let c=art.getContext('2d');c.scale(2,2);
 const ink='#131132',white='#fff9f3',aqua='#4bffe5',pink='#ff628e',gold='#ffdf60',tau=6.283185;
 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), rand=Math.random, sin=Math.sin, cos=Math.cos;
 const fill=f=>{c.fillStyle=f;c.fill()},stroke=(f,n)=>{c.strokeStyle=f;c.lineWidth=n;c.stroke()};
 function box(x,y,w,h,f,r=0,s,n=2){c.beginPath();c.roundRect(x,y,w,h,r);fill(f);if(s)stroke(s,n)}
 function oval(x,y,w,h,f,s,n=2){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);fill(f);if(s)stroke(s,n)}
 function poly(p,f,s,n=2){c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();fill(f);if(s)stroke(s,n)}
 function segment(x,y,X,Y,col,b){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);stroke(col,b)}
 function label(s,x,y,size,f=white,edge=0,max=900){
 c.font='900 '+size+'px Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
 if(edge){c.strokeStyle=ink;c.lineWidth=edge;c.strokeText(s,x,y,max)}c.fillStyle=f;c.fillText(s,x,y,max)}
 function grad(y,y2,...colors){const g=c.createLinearGradient(0,y,0,y2);colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g}
 let seed=8;
 const rng=()=>((seed=seed*16807%2147483647)/2147483647);
 function stadium(){
 box(0,0,W,H,grad(0,265,'#100c36','#49237e','#fa759f'));
 for(let i=0;i<135;i++)oval(rng()*960,rng()*170,1,1,'#fff6');
 for(let i=0;i<36;i++){
 let x=i*30-30,y=124+rng()*58;
 box(x,y,34,90,'#492b74');
 for(let j=0;j<10;j++)box(x+(j%3)*9+3,y+(j/3|0)*10+5,4,5,rng()<.5?'#ff94aa77':'#7c69b6');
 }
 for(let side of [-1,1]){
 c.save();c.translate(480,0);c.scale(side,1);
 segment(387,104,393,249,'#191949',15);
 c.translate(365,113);c.rotate(.25);
 box(-66,-23,132,46,ink,7,'#b6b4ff',4);
 c.shadowBlur=30;c.shadowColor='#afefff';
 for(let i=0;i<18;i++)box(-61+i%9*14,-17+Math.floor(i/9)*19,11,15,white,2);
 c.restore()
 }
 for(let tier=0;tier<2;tier++){
 const h=tier===0?186:279;
 for(let i=-1;i<=100;i++){
 let x=i*10,y=h-40*((x-480)/480)**2;
 box(x,y,11,103,tier?'#191347':'#26175a');
 box(x,y,11,4,tier?'#e574ff':'#94edff');
 box(x,y+4,11,7,tier?'#643ca7':'#9a4eaf');
 for(let j=0;j<6;j++){
 const u=x+rng()*5-2,v=y+22+j*13+rng()*4;
 const jersey=[aqua,pink,'#ffb774','#786cdd','#fffeff','#6655ba'][rng()*6|0];
 box(u-4,v,10,8,jersey,2);oval(u,v,5,5,rng()<.3?'#ffcaf2':'#3c3279');
 if(rng()>.76)box(u-5,v-5,11,3,jersey,1)
 }
 }
 }
 box(0,137,960,260,grad(143,388,'#1319441a','#201355b8'));
 box(0,217,960,139,grad(217,354,'#2515660a','#190e4aad'));box(0,343,960,52,'#09082c');
 for(let i=0;i<8;i++){
 box(i*120+1,347,118,36,i%2?'#2c1a5b':'#291443',4);
 label(i%2?'ARCADE':'ERASHU',60+i*120,365,20,i%2?pink:aqua);
 }
 box(0,388,W,99,grad(388,484,'#238173','#32cb95','#15997a'));
 for(let i=-6;i<=6;i+=2)poly([480+i*76,388,480+(i+1)*76,388,480+(i+1)*106,482,480+i*106,482],'#08464933');
 oval(480,433,114,31,'#28a27744','#b0ffdc99',3);
 segment(480,388,480,481,'#d0ffff99',3);oval(480,433,5,3,white);
 for(let s of [-1,1]){
 let x=s===1?0:960;segment(x,405,x+s*155,405,'#d1ffdbbb',3);
 segment(x+s*155,405,x+s*200,463,'#d1ffdbbb',3);segment(x,463,x+s*200,463,'#d1ffdbbb',3);
 }
 for(let i=0;i<700;i++)box(rng()*W,390+rng()*80,4,1,'#ebffdc33');
 box(0,474,W,106,grad(474,580,'#28194e','#100d29'));
 box(0,474,W,4,'#96ffce');box(0,478,W,4,'#5495b5');
 }
 stadium();c=a.ctx;
 let time=0,remain=60,freeze=2.1,phase='kickoff',lead=-1,overtime=false,shake=0,flash=0,goalPulse=0,hitDelay=0;
 const P=[0,1].map(i=>({i,dir:1-2*i,col:i?pink:aqua,x:0,y:0,vx:0,vy:0,kick:0,cool:0,energy:18,goals:0,wind:0,jump:0,step:0}));
 const B={x:480,y:180,vx:0,vy:0,rot:0,hot:0};
 const trail=[],fx=[],pressed=new Map();
 const names=[t('TİLKİ','FOX'),t('RAKUN','RACCOON')];
 let think=0,target=480,steps=0,rest=0;
 // Only seat 0 resolves collisions, the clock and random ball launches.
 // The other device sends its controls, never scores, coordinates or elapsed time.
 const cues=['swish','jump','boost','hit','bounce','bell','alert'];
 const queued=[];
 let ticks=0,lastPost=-15,seq=0,seen=-1,remoteDir=0,expiry=0,sendActions=0,previousDir=0;
 let targetFrame=null,frameAge=0,jumpSeq=0,kickSeq=0;
 let adaptive=false,sentPhase='',sentDirection=0;
 function sound(name,pitch=1){
  a.sfx(name,pitch);
  if(host&&queued.length<16)queued.push([cues.indexOf(name),pitch])
 }
 function reset(){
  for(const p of P)Object.assign(p,{x:p.i?701:259,y:floor,vx:0,vy:0,kick:0,cool:0,wind:0,jump:0});
  Object.assign(B,{x:480,y:150,vx:0,vy:0,hot:0});trail.length=0;think=0;target=701;rest=0;
 }
 reset();
 const buttons=[];
 function controls(base,i){
  ['left','right','up','kick'].forEach((act,j)=>buttons.push({x:base+j*101,y:530,r:40,i,act}))
 }
 if(duel&&!net){controls(59,0);controls(598,1)}
 else {controls(69,seat);buttons[2].x=789;buttons[3].x=891}
 const held=(p,act)=>[...pressed.values()].some(b=>b.i===p.i&&b.act===act);
 function action(p,act){
  if(guest){
   // Only queue an action the host can use. Direction changes and releases
   // are independent, so an ineligible shot never interferes with steering.
   if(phase==='goal')return;
   if(act==='kick'&&p.cool>0)return;
   if(act==='up'&&p.y<floor-75&&p.vy<0)return;
   if(act==='up'){sendActions|=1;jumpSeq=seq+1}
   if(act==='kick'){sendActions|=2;kickSeq=seq+1}
  }
  if(act==='up')p.jump=.14;
  if(act==='kick'&&p.cool<=0){p.kick=.23;p.cool=.4;if(phase==='play'&&!guest)sound('swish',.9)}
 }
 function pointer(type,x,y,id){
  if(type==='up'||type==='cancel'){pressed.delete(id);return}
  if(type!=='down'&&!pressed.has(id))return;
  const b=buttons.find(u=>Math.hypot(u.x-x,u.y-y)<51);
  if(!b){if(type==='move')pressed.delete(id);return;}
  if(pressed.get(id)!==b){pressed.set(id,b);action(P[b.i],b.act)}
 }
 function key(code,down){
  if(!down)return;
  const p=P[net?seat:duel&&['ArrowUp','Enter','NumpadEnter'].includes(code)?1:0];
  if(code==='KeyW'||code==='ArrowUp')action(p,'up');
  if(code==='Space'||code==='Enter'||code==='NumpadEnter')action(p,'kick');
 }
 function movement(p){
  const K=a.keys;
  if(net){
   if(p.i!==seat)return remoteDir;
   const left=held(p,'left')||K.has('KeyA')||K.has('ArrowLeft');
   const right=held(p,'right')||K.has('KeyD')||K.has('ArrowRight');
   return Number(right)-Number(left)
  }
  let l=held(p,'left')||(!p.i&&K.has('KeyA'))||((p.i||!duel)&&K.has('ArrowLeft'));
  let r=held(p,'right')||(!p.i&&K.has('KeyD'))||((p.i||!duel)&&K.has('ArrowRight'));
  return Number(!!r)-Number(!!l);
 }
 function brain(p,dt){
  think-=dt;
  if(think<=0){
   think=.18-rank*.04+rand()*.09;
   const future=B.x+clamp(B.vx*.24,-130,130);
   const error=(rand()-.5)*(105-rank*32);
   target=clamp(future+(B.vx>135?88:48)+error,165-rank*42,894);
   if(B.x<180&&P[0].x<B.x&&B.vx>0)target=505;
   if(B.y<337&&B.y>110&&Math.abs(B.x-p.x)<145&&rand()<.47+.18*rank)p.jump=.18;
   if(Math.abs(B.x-p.x+44)<86&&Math.abs(B.y-p.y+49)<95&&rand()<.48+.15*rank)action(p,'kick')
  }
  return Math.abs(target-p.x)>18?Math.sign(target-p.x):0;
 }
 function playerStep(p,dt){
  const bot=p.i&&!duel;
  const dir=bot?brain(p,dt):movement(p);
  p.kick-=dt;p.cool-=dt;p.wind-=dt;p.jump-=dt;
  const speed=bot?224+44*rank:342;
  p.vx+=clamp(dir*speed-p.vx,-2250*dt,2250*dt);
  p.x=clamp(p.x+p.vx*dt,edge,W-edge);p.step+=Math.abs(p.vx)*dt*.067;
  if(p.jump>0&&p.y>=floor){p.vy=-745;p.jump=0;sound('jump',1.13)}
  p.vy+=1890*dt;p.y+=p.vy*dt;
  if(p.y>floor){if(p.vy>210)p.land=.14;p.y=floor;p.vy=0}
  p.energy=Math.min(100,p.energy+2.6*dt)
 }
 function burst(x,y,col,n,k=1,conf=false){
  for(let i=0;i<n;i++){
   const u=rand()*tau,s=(45+rand()*270)*k;
   fx.push({x,y,vx:cos(u)*s,vy:sin(u)*s-75,ttl:.15+rand()*(conf?1.5:.25),col,conf,angle:u})
  }
 }
 function hit(p){
  const d=p.dir,dx=(B.x-p.x)*d,dy=B.y-p.y;
  if(p.kick>0&&p.wind<=0&&dx>-23&&dx<99&&dy>-115&&dy<19){
   p.wind=.25;
   const hot=p.energy>=100,air=p.y<floor-30;
   B.vx=d*((hot?970:675)+Math.max(0,p.vx*d)*.34);
   B.vy=air?clamp((350-B.y)*2.3,80,420):dy<-72?-240:-425;
   B.hot=hot?1.25:0;p.energy=hot?0:Math.min(100,p.energy+23);
   sound(hot?'boost':'hit',hot?.82:1.14);shake=hot?8:3;flash=hot?.13:0;
   burst(B.x,B.y,hot?gold:p.col,17)
  }
 }
 // Match the head and shirt silhouettes. When two players contest a low
 // ball, reserve its width too, so no impulse can squeeze it into a body.
 const parts=[[65,40],[24,29]];
 function clearance(p){
  let gap=0;
  for(const [offset,r] of parts){
   const dy=B.y-p.y+offset;
   if(Math.abs(dy)<r+R)gap=Math.max(gap,Math.sqrt((r+R)**2-dy*dy))
  }
  return gap
 }
 function separate(){
  const [l,r]=P[0].x<P[1].x?P:[P[1],P[0]];
  const dy=Math.abs(l.y-r.y);
  let gap=dy>=105?0:dy<=68?84:84*Math.sqrt(1-((dy-68)/37)**2);
  if(l.x<=B.x&&B.x<=r.x)gap=Math.max(gap,clearance(l)+clearance(r)+1);
  if(r.x-l.x<gap){
   const middle=clamp((r.x+l.x)/2,edge+gap/2,W-edge-gap/2);
   l.x=middle-gap/2;r.x=middle+gap/2
  }
 }
 function resolve(p,impulse){
  for(const [offset,r] of parts){
   const x=B.x-p.x,b=B.y-p.y+offset,dist=Math.hypot(x,b);
   if(dist>=r+R)continue;
   const nx=dist?x/dist:p.dir,ny=dist?b/dist:0;
   B.x+=nx*(r+R-dist);B.y+=ny*(r+R-dist);
   if(!impulse)continue;
   let rel=(B.vx-p.vx*.8)*nx+(B.vy-p.vy*.62)*ny;
   if(rel<0){
    const impulse=Math.max(100,-1.71*rel);
    B.vx+=impulse*nx;B.vy+=impulse*ny;
    if(ny>.12&&B.y>floor-40)B.vy=Math.min(-178,B.vy);
    if(hitDelay<=0&&rel<-70){sound('bounce',1.12);hitDelay=.1;p.energy=Math.min(100,p.energy+7)}
   }
  }
 }
 // At a three-way pinch (e.g. goalkeeper, ball, crossbar) iterative
 // correction can oscillate. Project onto the nearest clear edge of the
 // occupied intervals along either axis, without applying a second impulse.
 function unpin(){
  const invalid=(x,y)=>y<ceiling||y>floor-R||
   (y<=post&&(x<line||x>W-line))||
   Math.hypot(x-line,y-post)<R+7.999||Math.hypot(x-W+line,y-post)<R+7.999||
   P.some(p=>parts.some(([h,r])=>Math.hypot(x-p.x,y-p.y+h)<R+r-.001));
  if(!invalid(B.x,B.y))return;
  let distance=Infinity,X=B.x,Y=B.y;
  function tryPoint(x,y){
   const d=Math.abs(x-B.x)+Math.abs(y-B.y);
   if(d<distance&&!invalid(x,y)){distance=d;X=x;Y=y}
  }
  function edges(x,y,r){
   const dx=Math.sqrt(Math.max(0,r*r-(B.y-y)**2));
   const dy=Math.sqrt(Math.max(0,r*r-(B.x-x)**2));
   for(const s of [-1,1]){
    tryPoint(x+s*dx,B.y);
    tryPoint(B.x,y+s*dy)
   }
  }
  for(const p of P)for(const [h,r] of parts)edges(p.x,p.y-h,r+R);
  edges(line,post,R+8);edges(W-line,post,R+8);
  B.x=X;B.y=Y
 }
 // Resolve goal posts, floor and players as a set. Guest-side projection
 // corrects geometry without inventing a bounce, reward, sound or goal.
 function constrain(physical){
  if(physical){
   if(B.y>floor-R&&B.vy>0){
    B.vy=-B.vy*.765;B.vx*=.965;
    if(B.vy<-145&&hitDelay<=0){sound('bounce',.8);hitDelay=.1}
   }
   if(B.y<ceiling)B.vy=Math.abs(B.vy)*.85
  }
  B.y=clamp(B.y,ceiling,floor-R);
  separate();
  for(let k=0;k<4;k++){
   for(const p of P)resolve(p,physical&&k===0);
   if(B.y>floor-R){
    B.y=floor-R;
    for(const p of P){
     const dx=B.x-p.x,gap=clearance(p);
     if(Math.abs(dx)<gap)B.x=p.x+(dx<0?-gap:gap)
    }
   }
   if(B.y<ceiling)B.y=ceiling;
   for(const right of [0,1]){
    const X=right?W-line:line,d=right?-1:1;
    const bx=B.x-X,by=B.y-post,dst=Math.hypot(bx,by);
    if(dst<R+8){
     const nx=dst?bx/dst:d,ny=dst?by/dst:0,s=B.vx*nx+B.vy*ny;
     B.x=X+nx*(R+8);B.y=post+ny*(R+8);
     if(physical&&s<0){
      B.vx-=1.85*s*nx;B.vy-=1.85*s*ny;
      if(hitDelay<=0){sound('bell',1.15);hitDelay=.2}
     }
    }
    if(B.y<=post&&d*(B.x-X)<0){
     B.x=X;if(physical)B.vx=d*Math.max(185,Math.abs(B.vx)*.83)
    }
   }
  }
  unpin()
 }
 function goal(i){
  lead=i;P[i].goals++;P[1-i].energy=Math.min(100,P[1-i].energy+27);phase='goal';freeze=1.85;celebrate()
 }
 function celebrate(){
  shake=6;goalPulse=1;a.sfx('score');
  for(const col of [gold,aqua,pink,white])for(let x of [180,780])burst(x,221,col,16,1.55,true);
 }
 function finish(){
  phase='end';const i=P[0].goals>P[1].goals?0:1;
  if(host)postState();
  const win=net?i===seat:duel||i===0;
  if(!duel&&win){a.save('stage',(rank+1)%3);if(rank===2)a.save('cups',cups+1)}
  const result=P[0].goals+' – '+P[1].goals;
  if(net){
   a.end({won:win,title:win?t('Kazandın!','You won!'):t('Rakibin kazandı','Your rival won'),
    text:names[0]+'   '+result+'   '+names[1]+(overtime?t('  ·  Altın gol','  ·  Golden goal'):'')});
   return
  }
  const title=duel?names[i]+t(' KAZANDI!',' WINS!'):win?(rank===2?t('Kupa senin!','Cup champion!'):t('Tur atladın!','Stage clear!')):t('Rövanş vakti','Rematch?');
  const txt=duel?t('Aynı sahada yeni bir düello?','Another local derby?'):win?(rank===2?t('Toplam kupa ','Cups won ')+(cups+1):t('Tekrar oyna ve sıradaki maça çık.','Play again for the next stage.')):t('Bu turdan devam edebilirsin.','Try again from this stage.');
  a.end({won:win,title,text:result+'  ·  '+txt})
 }
 function updateEffects(dt){
  for(const p of P)p.land=Math.max(0,(p.land||0)-dt);
  time+=dt;shake=Math.max(0,shake-dt*26);flash=Math.max(0,flash-dt);goalPulse=Math.max(0,goalPulse-dt);
  for(let i=fx.length-1;i>=0;i--){
   let f=fx[i];f.x+=f.vx*dt;f.y+=f.vy*dt;f.vy+=500*dt;f.ttl-=dt;f.angle+=dt*9;
   if(f.ttl<=0)fx.splice(i,1)
  }
 }
 function physics(dt){
  if(phase!=='play'){
   freeze-=dt;if(freeze>0)return;
   if(phase==='goal'){
    if(overtime||P[lead].goals===5||(remain<=0&&P[0].goals!==P[1].goals))return finish();
    reset();phase='kickoff';freeze=1.1;return
   }
   phase='play';B.vx=(rand()<.5?1:-1)*(45+rand()*40);sound('bell')
  }
  if(!overtime){
   remain=Math.max(0,remain-dt);
   if(remain===0){
    if(P[0].goals!==P[1].goals)return finish();
    overtime=true;sound('alert')
   }
  }
  hitDelay-=dt;B.hot-=dt;
  for(const p of P)playerStep(p,dt);
  separate();
  B.vy+=1260*dt;B.vx*=.9986;B.rot+=B.vx*dt/R;
  B.x+=B.vx*dt;B.y+=B.vy*dt;
  for(const p of P)hit(p);
  constrain(true);
  if(B.y>post&&B.x<line-9)return goal(1);
  if(B.y>post&&B.x>W-line+9)return goal(0);
  rest=Math.abs(B.vx)<27&&B.y>floor-42?rest+dt:0;
  if(rest>1.5){
   B.vy=-756;B.vx=(rand()<.5?1:-1)*290;B.hot=1;rest=0;
   burst(B.x,B.y,gold,12);sound('boost',1.18);
  }
  B.vx=clamp(B.vx,-1110,1110);B.vy=clamp(B.vy,-940,940);
  if(++steps%2===0){trail.push({x:B.x,y:B.y});if(trail.length>11)trail.shift()}
 }
 // Prefer full snapshots on contact or a change of direction. In open play the
 // listener can project the same arcs locally. A v1 guest still needs 120/7 Hz.
 function due(impact){
  const elapsed=ticks-lastPost;
  if(phase!==sentPhase)return true;
  if(!adaptive)return elapsed>=7;
  if(phase!=='play')return elapsed>=48;
  if(impact&&elapsed>=3)return true;
  if(queued.length&&elapsed>=5)return true;
  if(elapsed>=8&&sentDirection!==movement(P[0]))return true;
  return elapsed>=(Math.abs(B.vx)>440||Math.abs(B.vy)>535?9:13)
 }
 function postState(){
  const tenth=x=>Math.round(x*10)/10,cent=x=>Math.round(x*100)/100;
  lastPost=ticks;sentPhase=phase;sentDirection=movement(P[0]);
  net.send({k:'f',n:++seq,ack:seen,phase,lead,ot:overtime,
   dir:sentDirection,clock:[cent(remain),cent(Math.max(freeze,0))],
   p:P.map(o=>[tenth(o.x),tenth(o.y),tenth(o.vx),tenth(o.vy),cent(Math.max(0,o.kick)),tenth(o.energy),o.goals,cent(o.step)]),
   b:[tenth(B.x),tenth(B.y),tenth(B.vx),tenth(B.vy),cent(B.rot),cent(Math.max(0,B.hot))],cues:queued.splice(0)})
 }
 function postInput(force=false){
  const dir=movement(P[1]),since=ticks-lastPost;
  if(seq&&!force){
   if(phase==='goal'||phase==='kickoff'&&freeze>.22)return;
   // Both host versions expire held inputs after 84 ticks.
   if(since<7||(!sendActions&&dir===previousDir&&(!dir||since<48)))return
  }
  net.send({k:'i',n:++seq,dir,act:sendActions,v:2});
  sendActions=0;previousDir=dir;lastPost=ticks
 }
 function validVec(v,n){return Array.isArray(v)&&v.length===n&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<1000000)}
 function receive(m){
  if(!net||phase==='end'||!m||!Number.isSafeInteger(m.n)||m.n<=seen)return;
  if(host){
   if(m.k!=='i'||![-1,0,1].includes(m.dir)||!Number.isInteger(m.act)||m.act<0||m.act>3)return;
   seen=m.n;remoteDir=m.dir;expiry=ticks+84;adaptive=m.v===2;
   if(m.act&1)action(P[1],'up');
   if(m.act&2)action(P[1],'kick');
   return
  }
  if(m.k!=='f'||!['kickoff','play','goal','end'].includes(m.phase)||
   !Number.isSafeInteger(m.ack)||![-1,0,1].includes(m.lead)||typeof m.ot!=='boolean'||
   !validVec(m.clock,2)||!validVec(m.b,6)||!Array.isArray(m.p)||m.p.length!==2||
   !Array.isArray(m.cues)||m.cues.length>16||m.p.some(o=>!validVec(o,8)||o[0]<60||o[0]>900||
    o[1]<120||o[1]>floor||o[5]<0||o[5]>100||!Number.isInteger(o[6])||o[6]<0||o[6]>5)||
   m.clock[0]<0||m.clock[0]>60||m.phase==='goal'&&m.lead<0)return;
  const entering=m.phase!==phase||!targetFrame;
  if(entering){sendActions=0;jumpSeq=kickSeq=0}
  seen=m.n;targetFrame=m;frameAge=0;
  phase=m.phase;lead=m.lead;overtime=m.ot;[remain,freeze]=m.clock;
  if(entering)trail.length=0;
  for(const o of P){
   const [x,y,vx,vy,kick,energy,goals,step]=m.p[o.i];
   if(entering)Object.assign(o,{x,y,vx,vy,jump:0,cool:0});
   if(o.i===0||kickSeq<=m.ack||entering)o.kick=kick;
   o.energy=energy;o.goals=goals;o.step=step
  }
  const [x,y,vx,vy,rot,hot]=m.b;
  if(entering)Object.assign(B,{x,y,rot});
  Object.assign(B,{vx,vy,hot});
  if(entering&&phase==='goal')celebrate();
  for(const event of m.cues){
   if(!validVec(event,2)||!Number.isInteger(event[0]))continue;
   const [j,rate]=event;if(j<0||j>=cues.length)continue;
   a.sfx(cues[j],clamp(rate,.5,2));
   if(cues[j]==='boost'||cues[j]==='hit'){
    const spicy=cues[j]==='boost';
    shake=spicy?8:3;flash=spicy?.13:0;
    burst(x,y,spicy?gold:vx>0?aqua:pink,17)
   }
  }
  if(phase==='end')finish()
 }
 function present(dt){
  // Smooth between states and coast briefly through jitter, never predict a goal.
  // The guest avatar alone responds immediately to its own direction and jump.
  if(!targetFrame)return;
  if(phase!=='play'){freeze=Math.max(0,freeze-dt);return}
  const f=targetFrame;
  frameAge+=dt;
  const age=Math.min(.26,frameAge),coast=frameAge<=.26?dt:0;
  remain=Math.max(0,remain-coast);
  const blend=(n,v,to,r=34)=>Math.abs(n-to)>100?to:n+v*coast+(to-n-v*coast)*(1-Math.exp(-dt*r));
  for(const o of P){
   const [x,y,vx,vy]=f.p[o.i];
   o.kick-=dt;o.cool-=dt;o.step+=Math.abs(o.vx)*coast*.067;
   if(o.i===0){
    // Predict acceleration up to the host's target speed. Older snapshots
    // lack a direction, so continue at the observed velocity for those.
    const delta=[-1,0,1].includes(f.dir)?342*f.dir-vx:0;
    const ramp=Math.min(age,Math.abs(delta)/2250);
    o.vx=vx+Math.sign(delta)*2250*ramp;
    const predictedX=x+vx*age+(o.vx-vx)*(age-ramp*.5);
    o.vy=vy+1890*age;
    o.x=clamp(blend(o.x,o.vx,predictedX),edge,W-edge);
    o.y=Math.min(floor,blend(o.y,o.vy,y+vy*age+945*age*age));
   }else{
    const goalV=342*movement(o);
    o.vx+=clamp(goalV-o.vx,-2250*dt,2250*dt);
    o.x=clamp(blend(o.x,o.vx,x+vx*age,12),edge,W-edge);
    if(o.jump>0&&o.y>=floor-2){o.jump=0;o.vy=-745}
    o.jump-=dt;
    if(jumpSeq>f.ack){
     o.vy+=1890*coast;o.y=Math.min(floor,o.y+o.vy*coast)
    }else{
     o.vy=vy+1890*age;
     const to=Math.min(floor,y+vy*age+945*age*age);
     o.y=Math.min(floor,blend(o.y,o.vy,to,19))
    }
   }
  }
  const [x,y,vx,vy,rot]=f.b;
  const travel=vx*age*(1-.084*age);
  B.x=clamp(blend(B.x,vx,x+travel),line-8,W-line+8);
  B.y=clamp(blend(B.y,vy+1260*age,y+vy*age+630*age*age),86,floor-R);
  constrain(false);
  B.rot=blend(B.rot,vx/R,rot+travel/R);
  B.hot=Math.max(0,B.hot-coast);
  if(coast&&++steps%2===0){trail.push({x:B.x,y:B.y});if(trail.length>11)trail.shift()}
 }
 function resumeNet(){
  if(!net)return;
  remoteDir=previousDir=0;sendActions=0;pressed.clear();
  for(const p of P)p.jump=0;
  if(host)postState();
  else{targetFrame=null;jumpSeq=kickSeq=0;postInput(true)}
 }
 function update(dt){
  if(phase==='end')return;
  updateEffects(dt);ticks++;
  if(guest){postInput();present(dt);return}
  if(host&&ticks>=expiry)remoteDir=0;
  const vx=B.vx,vy=B.vy;
  physics(dt);
  if(host&&phase!=='end'&&due(Math.abs(B.vx-vx)+Math.abs(B.vy-vy)>190))postState()
 }
 function kit(p){
  const fox=!p.i,col=p.col,f=fox?'#fe8833':'#8583b9',shade=fox?'#b73932':'#403365',mask=fox?'#ffc056':'#241f47';
  const walk=sin(p.step),run=Math.abs(p.vx)>45&&p.y>=floor,k=p.kick>0?Math.sin(p.kick/.23*2.65):0;
  c.save();c.translate(p.x,p.y);c.scale(p.dir,1);
  const landing=a.reducedMotion?0:(p.land||0)*.65;
  c.scale(1+landing*.35,1-landing);
  c.save();c.translate(-9,-17);
  if(P[1-p.i].x*p.dir<p.x*p.dir&&Math.abs(P[1-p.i].x-p.x)<115)c.scale(.47,1);
  c.rotate(sin(time*6+p.i)*.12-clamp(p.vy*.00028,-.2,.2));
  c.beginPath();c.moveTo(0,-3);c.bezierCurveTo(-45,15,-42,-10,-56,-21);c.bezierCurveTo(-27,-27,-27,-15,-5,-24);c.closePath();fill(f);stroke(ink,3);
  if(fox)poly([-53,-20,-43,-10,-37,-13,-34,-9,-33,-19],white);
  else for(let i=0;i<2;i++)segment(-36+i*13,-18,-39+i*14,-5+i*4,shade,6);
  c.restore();
  if(k>.08&&!a.reducedMotion){
   c.save();c.globalAlpha=k*.86;
   c.beginPath();c.arc(8,-42,40,-.32,1.27);stroke('#fff8cd',3);
   c.beginPath();c.arc(8,-42,45,.36,1.29);stroke(col,2);
   c.restore()
  }
  for(let j of [-1,1]){
   let x=9*j+(run?walk*9*j:0)+(j===1?k*31:-k*3),y=-6-(run?Math.max(0,-j*walk)*8:0)-(j===1?k*26:0)-(p.y<floor?5:0);
   segment(6*j,-22,x,y,ink,12);segment(6*j,-22,x,y,white,7);
   box(x-7,y-5,20,11,ink,5,ink);box(x-6,y,18,4,col,3)
  }
  c.translate(0,-(run?Math.abs(walk)*3:1.5*sin(time*4)));
  for(const j of [-1,1]){
   const x=j*24+(run?walk*5*j:0),y=-19-(p.y<floor?16:0);
   segment(10*j,-36,x,y,ink,16);segment(10*j,-36,x,y,col,11);oval(x,y,7,7,white,ink,3);
  }
  box(-18,-48,37,35,grad(-48,-14,'#fff6e6',col,col,fox?'#11798a':'#983367'),12,ink,3);
  box(-15,-22,31,7,'#322c65',4);segment(-12,-30,-12,-24,'#fff8d8',2);
  c.save();c.scale(p.dir,1);label(fox?'7':'9',2,-28,13,ink);c.restore();
  c.translate(0,-64);c.rotate((p.vx*p.dir*.0003)+k*.13);
  for(const side of [-1,1]){
   c.save();c.scale(side,1);
   if(fox){
    poly([9,-23,31,-41,31,-6],f,ink,4);poly([18,-22,28,-33,28,-12],'#a92a47')
   }else{oval(23,-23,13,14,shade,ink,3);oval(23,-22,8,8,'#ffa19a')}
   c.restore()
  }
  oval(0,0,34,31,grad(-31,31,fox?'#ffc568':'#c8bdeb',f,f,shade),ink,3);
  if(!fox)for(let i=-1;i<=1;i++)segment(4+i*8,-28,4+i*6,-20,mask,4);
  if(fox)poly([-33,0,-23,6,-14,6,22,7,35,0,33,12,38,14,22,23,-24,23,-39,14,-33,13],white,ink,2);
  oval(3,13,27,15,white);
  for(let x of [-10,21]){
   oval(x,-2,14,13,mask);oval(x+1,-1,8,10,white);
   const blink=(time+p.i*1.3)%3.7<.1;
   oval(x+3,0,4.7,blink?1:7,ink);if(!blink)oval(x+4,-3,1.7,2,white);
   if(p.kick>0)segment(x-7,-13-(x>0?0:5),x+7,-13-(x>0?5:0),ink,4)
  }
  oval(6,8,6,4,ink);
  c.beginPath();c.moveTo(-2,15);c.quadraticCurveTo(6,22,13,14);stroke(ink,2.8);
  if(fox)oval(-18,12,5,3,'#ff9972');
  c.restore();
  if(p.energy>=100){label('⚡',p.x,p.y-117+sin(time*4)*4,24,gold,4)}
 }
 function ballTrail(){
  for(let i=0;i<trail.length;i++){
   c.globalAlpha=i*.038;oval(trail[i].x,trail[i].y,i*1.88+1,i*1.88+1,B.hot>0?i<5?'#ff2646':gold:white)
  }
  c.globalAlpha=1
 }
 function ball(){
  c.save();c.translate(B.x,B.y);
  if(phase==='goal'&&!a.reducedMotion)c.translate((lead?1:-1)*16*goalPulse,0);
  c.rotate(B.rot);
  if(B.hot>0){c.shadowColor='#ff5d25';c.shadowBlur=30;oval(0,0,27,gold);c.shadowBlur=0}
  oval(0,0,R,grad(-19,20,'#fff','#fff7ea','#a5a0e1'),ink,3);
  for(let i=0;i<5;i++){
   c.rotate(tau/5);segment(0,0,0,-17,'#67739a',1);
   poly([-6,-19,0,-21,6,-19,5,-15,-4,-14],ink)
  }
  poly([0,-9,9,-2,5,8,-5,8,-9,-2],ink);
  c.rotate(-B.rot);
  const gloss=c.createRadialGradient(-8,-10,1,-8,-10,30);
  gloss.addColorStop(0,'#ffffff79');gloss.addColorStop(.55,'#ffffff00');gloss.addColorStop(1,'#20104244');
  oval(0,0,R-1,R-1,gloss);oval(-9,-10,4,2,white);c.restore()
 }
 function goals(){
  for(let i of [0,1]){
   c.save();c.translate(i*W,0);c.scale(i?-1:1,1);
   const col=P[i].col;
   box(0,post,line,137,'#1b154888');
   const wave=phase==='goal'&&i!==lead&&!a.reducedMotion?goalPulse*Math.sin(time*26):0;
   for(let j=0;j<6;j++){
    const x=6+j*13;
    c.beginPath();c.moveTo(x,post);c.quadraticCurveTo(x+wave*22,366,x,floor);stroke('#bfbbf799',1.7)
   }
   for(let j=0;j<11;j++){
    const y=306+j*13;
    c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(line/2,y+wave*10,line,y);stroke('#bfbbf799',1.7)
   }
   segment(5,post,5,floor,ink,11);segment(5,post,5,floor,col,6);
   segment(2,post,line,post,ink,16);segment(2,post,line,post,white,10);
   oval(line,post,7,7,col,ink,2);
   segment(0,floor,line,floor,col,5);c.restore()
  }
 }
 function hud(){
  box(329,8,302,62,ink,22,'#c39cf9',2);
  for(let i=0;i<2;i++){
   let p=P[i],x=i?668:38;
   box(x,13,254,54,ink,17,p.col,2);label(names[i],x+57,31,18,p.col);
   label(net?(i===seat?t('SEN','YOU'):t('RAKİP','RIVAL')):i?(duel?'P2':'CPU'):'P1',x+220,31,17,white,0,58);
   box(x+17,47,218,9,'#4e4476',4);box(x+17,47,2+216*p.energy/100,9,p.energy===100?gold:p.col,4);
   if(p.energy>=100)label('SUPER',x+149,31,17,gold);
   label(p.goals,i?588:372,40,38,p.col);
  }
  box(413,15,134,48,'#292355',15);
  label(overtime?t('ALTIN GOL','GOLDEN'):('0'+Math.floor(Math.ceil(remain)/60)+':'+String(Math.ceil(remain)%60).padStart(2,'0')),480,40,overtime?19:31,remain<=10?gold:white);
  for(const b of buttons){
   const p=P[b.i],color=b.act==='kick'&&p.energy>=100?gold:p.col,down=held(p,b.act)||((b.act==='left'||b.act==='right')&&(!p.i||duel)&&movement(p)===(b.act==='left'?-1:1));
   c.save();c.translate(b.x,b.y+(down?4:0));
   const act=b.act==='up'||b.act==='kick';
   oval(0,5,42,42,ink);
   oval(0,0,40,40,act||down?color:'#2b2455',color,2.5);
   oval(0,-8,35,26,'#ffffff11');
   if(b.act==='kick')label(t('ŞUT','KICK'),0,2,20,ink);
   else{
    if(b.act==='left')c.rotate(-tau/4);if(b.act==='right')c.rotate(tau/4);
    const f=act||down?ink:color;
    segment(0,-15,0,16,f,7);segment(-15,-2,0,-17,f,7);segment(15,-2,0,-17,f,7)
   }
   c.restore()
  }
  if(net){
   label(t('SEN  ·  ','YOU  ·  ')+names[seat],480,513,23,P[seat].col);
   label(a.touch?t('Yönler  /  Zıpla  /  Şut','Move  /  Jump  /  Kick'):t('A D   •   W   •   BOŞLUK','A D   •   W   •   SPACE'),480,549,19,white)
  }else if(!duel){
   label(stage.toUpperCase()+'  ·  '+(rank+1)+'/3',480,513,22,gold);
   label(a.touch?t('Yönler  /  Zıpla  /  Şut','Move  /  Jump  /  Kick'):t('A D   •   W   •   BOŞLUK','A D   •   W   •   SPACE'),480,549,19,white)
  }else{label('VS',480,518,25,gold);label('1  /  2',480,548,17,white)}
 }
 function draw(){
  c.lineJoin='round';c.lineCap='round';c.drawImage(art,0,0,W,H);
  for(let d of [-1,1]){
   c.save();c.translate(480,0);c.scale(d,1);
   const sweep=70*sin(time*.7+d);
   poly([319,87,413,109,160+sweep,342,-140+sweep,342],grad(100,344,'#afffff39','#cfcfff01'));
   for(let i=0;i<6;i++){
    const x=130+i*59,y=192-37*(x/480)**2;
    segment(x,y,x,y-32,'#e9ddff',2);
    poly([x,y-33,x+27,y-31+sin(i+time*4)*5,x+27,y-16+sin(i+time*4)*5,x,y-18],i%2?pink:aqua)
   }
   c.restore()
  }
  c.save();if(!a.reducedMotion)c.translate(shake*sin(time*117),shake*cos(time*143));goals();
  for(let p of P)oval(p.x,438,36-(floor-p.y)*.08,7,'#0d384a66');
  oval(B.x,439,11+B.y/36,5,'#0d384a66');
  if(!a.reducedMotion)ballTrail();
  kit(P[0]);kit(P[1]);ball();
  if(flash>0&&!a.reducedMotion)box(0,0,W,475,'#ffe59733');
  for(let f of fx){c.save();c.translate(f.x,f.y);c.globalAlpha=Math.min(f.ttl*5,1);c.rotate(f.angle);box(-4,-2,f.conf?13:7,f.conf?7:4,f.col,1);c.restore()}
  c.restore();
  hud();
  if(phase==='kickoff'||phase==='goal'){
   const scored=phase==='goal';
   let word=scored?t('GOOOL!','GOAL!'):freeze>1.25?(duel?t('DERBİ','DERBY'):stage):freeze>.45?t('HAZIR?','READY?'):t('BAŞLA!','GO!');
   c.save();c.translate(480,236);c.rotate(-.048);
   const k=scored?1+.11*goalPulse:.9;c.scale(k,k);
   poly([-187,-37,210,-37,187,37,-210,37],ink);
   poly([-184,-42,209,-42,214,-50,-179,-50],scored?P[lead].col:gold);
   label(word,0,3,56,scored?P[lead].col:white,0,342);c.restore()
  }
 }
 return {update,draw,pointer,key,receive,resumeNet};
 }
});
})();
