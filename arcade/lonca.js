(() => {
'use strict';
const book=[
 // name, attack, health, aura, shadow, edge
 ['Köz Tilkisi','Ember Fox',4,2,'#ff7a21','#8e2027','#fff0a0'],
 ['Gelgit','Tidewyrm',3,5,'#28c7e5','#174b86','#acefff'],
 ['Orman Ruhu','Grove Stag',2,5,'#75da87','#114f4c','#d8ffc2'],
 ['Anka','Firebird',4,3,'#fc4c53','#842036','#ffcd6d'],
 ['Gece Gözü','Night Owl',3,3,'#bb8bfa','#4d2d84','#f0caff'],
 ['Kabuk','Shelled One',1,7,'#e8b051','#834b2d','#fff6ae'],
 ['Engerek','Viper',2,4,'#a4e755','#235940','#eaffe4'],
 ['Vaşak','Frost Lynx',5,2,'#aad5f5','#2d6081','#ebfcff']
];
const lineX=i=>150+i*200,handX=i=>95+170*i,TAU=2*Math.PI;
const fresh=id=>({id,p:book[id][2],h:book[id][3],mod:0});
function prepare(o,id,x){
 let {lane}=o,v=fresh(id);if(lane[x])v.h+=2;lane[x]=v;
}
function cast(o,e,id,x){
 prepare(o,id,x);const opposite=e.lane[x];
 switch(id){
   case 0:e.hp-=2;break;
   case 1:if(opposite)opposite.mod-=2;break;
   case 2:o.hp=Math.min(24,o.hp+3);break;
   case 3:o.lane.forEach((v,j)=>{if(v&&Math.abs(j-x)===1)v.mod+=2});break;
   case 4:if(opposite&&(opposite.h-=3)<=0)e.lane[x]=null;break;
   case 5:for(let v of o.lane)if(v&&v.id!==5)v.h+=2;break;
   case 6:e.lane.forEach((v,j)=>{if(v&&Math.abs(j-x)===1&&(v.h-=2)<=0)e.lane[j]=null});break;
   case 7:if(!opposite)e.hp-=1;break
 }
}
const power=v=>v?Math.max(0,v.p+v.mod):0;
function clash(pair,i){
 const [a,b]=pair.map(p=>p.lane[i]),ap=power(a),bp=power(b);
 for(const [j,v,dmg] of [[0,a,bp],[1,b,ap]]){
   const left=dmg-(v?.h||0);pair[j].hp-=Math.max(0,left);
   if(v){v.h-=dmg;v.mod=0;if(v.h<=0)pair[j].lane[i]=null}
 }
}
const score=o=>o.hp*2+(o.hp<=0?-95:0)+o.lane.reduce((n,v)=>n+(v?v.p*1.2+v.h*.7+.6:0),0);
const copy=p=>p.map(o=>({hp:o.hp,lane:o.lane.map(v=>v&&{...v})}));
function simulate(pair){for(let i=0;i<3;i++)clash(pair,i);return score(pair[1])-score(pair[0])}
function brain(pair,first,hard){
 let best=-Infinity,move;
 pair[1].hand.forEach((id,slot)=>{
  for(let x=0;x<3;x++){
   const line=copy(pair);cast(line[1],line[0],id,x);
   let val=simulate(copy(line));
   if(first&&hard){
     let expected=0;
     for(let k=0;k<book.length;k++){
       let least=Infinity;
       for(let y=0;y<3;y++){
         const p=copy(line);cast(p[0],p[1],k,y);least=Math.min(least,simulate(p))
       }
       expected+=least
     }
     val=val*.28+.72*expected/book.length
   }
   val+=Math.random()*(hard?1.7:10);
   if(val>best){best=val;move=[slot,x]}
  }
 });return move
}
function shuffled(){let b=book.map((_,i)=>i);for(let i=b.length-1;i>0;i--){let j=Math.random()*(i+1)|0;[b[j],b[i]]=[b[i],b[j]]}return b}
Arcade.register({
 id:'lonca',w:700,h:900,title:['Kadim Lonca','Elder Guild'],genre:['Kart düellosu','Card duel'],accent:'#fbd082',duo:true,
 pitch:['Üç cepheye efsanevi yaratıklarını çağır. Loncanın kaderini tek kart değiştirebilir.','Summon mythic beasts across three lanes. A single card can change your guild’s fate.'],
 modes:[['Çırak','Apprentice'],['Usta','Master'],['İki kişi','2 players']],
 help:[
 ['Her tur bir kart seç, alttaki üç cepheden birine dokun. İki oyuncu da oynadığında yaratıklar çarpışır.','Pick one card and tap a lower lane. Creatures fight once both players have played.'],
 ['Soldaki sayı güç, sağdaki can. Rakip yaratığın canını aşan hasar loncasına gider.','Left is attack, right is health. Damage beyond the defending creature hits its guild.'],
 ['Dolu cephenin üstüne kart oynarsan önceki yaratık gider, yenisi 2 ek can kazanır.','Replacing your own creature discards it and gives the new one 2 extra health.'],
 ['İlk hamle her tur el değiştirir. Rakibi sıfıra indir veya 12 tur sonunda daha çok cana sahip ol.','First move alternates. Reduce rival guild health to zero or lead after 12 rounds.'],
 ['Klavye için 1–4 ile kart, oklarla cephe seç. Boşluk ile onayla. İki kişilik oyunda cihazı sırayla kullan.','Use 1–4 to pick, arrows to aim and Space to confirm. Pass the device between turns in 2-player.']
 ],
 onlineHelp:[
 ['Senin kartların hep altta. Bir kart seç, sonra kendi sırandaki bir cepheye dokun. Klavyede 1–4, yön tuşları ve boşluk kullan.','Your hand stays at the bottom. Pick a card and tap a lane on your row. Or use 1–4, arrow keys and Space.'],
 ['Her tur iki hamleden sonra yaratıklar çarpışır. Kılıç saldırıyı, kalkan canı gösterir. Fazla hasar loncaya gider.','After both moves creatures clash. Sword means attack, shield means health. Excess damage hits the guild.'],
 ['İlk hamle her tur el değiştirir. Rakibin canını sıfırla veya 12 tur sonunda önde ol. Rakibin düşünürken kartlarını inceleyebilirsin.','First move alternates. Defeat your rival or lead after 12 rounds. Inspect cards while you wait.']
 ],
 create(a,mode){
 const {ctx:c,t,w,h,net,reducedMotion}=a,hot=mode===2;
 const skills=[
   t('Rakip loncaya doğrudan 2 hasar verir.','Deal 2 damage directly to the enemy guild.'),
   t('Karşısındaki yaratık bu tur 2 güç kaybeder.','Weaken the opposite beast by 2 this round.'),
   t('Loncanın 3 canını yeniler. En fazla 24 canın olur.','Heal your guild for 3, up to 24.'),
   t('Yanındaki müttefikler bu tur 2 güç kazanır.','Adjacent allies gain 2 attack this round.'),
   t('Karşısındaki yaratığa anında 3 hasar verir.','Deal 3 damage to the opposite beast now.'),
   t('Diğer türlerden tüm müttefiklere 2 can verir.','Other species on your side gain 2 health.'),
   t('Komşu cephelerdeki düşmanlara 2 hasar verir.','Deal 2 to enemies in both adjacent lanes.'),
   t('Karşısı boşsa rakip loncaya 1 hasar verir.','If unopposed, deal 1 to the enemy guild.')
 ];
 const hero=i=>net?(i===net.seat?t('Sen','You'):t('Rakip','Rival')):hot?t('Oyuncu ','Player ')+(i+1):i?(mode===1?t('Usta','Master'):t('Çırak','Apprentice')):t('Sen','You');
 // Hands and draw piles stay entirely on their owner's device. Only a played
 // creature and its lane are revealed. Both clients resolve the same clashes.
 const pair=[0,1].map(i=>{const deck=net&&i!==net.seat?[]:shuffled();return {deck,hand:deck.splice(0,4),lane:[null,null,null],hp:24}});
 const palette=['#5ee9d9','#ff8467'];
 const rounds=12;
 let round=1,actor=0,view=net?.seat||0,first=true,phase=view?'watch':'play',timer=0,clock=0,slot=-1,lane=-1,blink=[],effect=[],last=null,lunge=-1,inspect=null;
 let serial=0,unacked=null,lastRemote=-1,queued=null,retry=0;
 const opening=new Set();
 function acknowledge(seq){net.send({op:'ack',match:net.seed,seq})}
 function receive(m){
   if(!net||!m||m.match!==net.seed||!Number.isSafeInteger(m.seq)||m.seq<0||phase==='end')return;
   if(m.op==='ack'){
     if(unacked?.seq===m.seq)unacked=null;
     return
   }
   if(m.op!=='cast')return;
   if(m.seq===lastRemote){acknowledge(m.seq);return}
   if(m.seq!==serial||!Number.isInteger(m.id)||m.id<0||m.id>=book.length||
      !Number.isInteger(m.x)||m.x<0||m.x>=3)return;
   if(phase!=='watch'){
     if(phase!=='play'&&!queued)queued=m;
     return
   }
   // The first five summons come from one eight-card deck without repeats.
   if(actor===view||round<=5&&opening.has(m.id))return;
   if(round<=5)opening.add(m.id);
   lastRemote=m.seq;
   play(-1,m.x,m.id);acknowledge(m.seq)
 }
 function resumeNet(){retry=0}
 const name=id=>t(...book[id].slice(0,2));
 function change(){
   slot=lane=-1;inspect=null;last=null;
   if(net){
     phase=actor===view?'play':'watch';
     if(actor===view)a.sfx('bell',1.19);
     const next=queued;queued=null;if(next)receive(next)
   }else if(hot){phase='pass';view=actor;blink=[];effect=[]}
   else if(actor===1){phase='think';timer=.94}
   else phase='play'
 }
 function burst(x,y,k,n=18){
   if(reducedMotion)return;
   for(let i=0;i<n;i++){
     const u=TAU*i/n,v=52+Math.random()*130;
     effect.push({x,y,k,vx:Math.cos(u)*v,vy:Math.sin(u)*v,l:.65})
   }
 }
 const yLane=i=>i===view?391:171;
 function flash(prev){
   pair.forEach((g,i)=>{
     let n=g.hp-prev[i].hp;
     if(n!==0){
       const current=blink.find(v=>v.side===i);
       if(current){current.n+=n;current.l=.86}
       else blink.push({side:i,n,l:.86})
     }
     g.lane.forEach((v,j)=>{const old=prev[i].lane[j];if(old&&!v)burst(lineX(j),yLane(i),book[old.id][4])})
   })
 }
 function play(p,x,revealed){
   const g=pair[actor],remote=net&&actor!==view,id=remote?revealed:g.hand[p],prev=copy(pair);slot=-1;lane=-1;inspect=null;
   if(net){
     const seq=serial++;
     if(!remote){unacked={op:'cast',match:net.seed,seq,id,x};retry=.85;net.send(unacked)}
   }
   last={x,id,actor};phase='cast';timer=.93;
   cast(g,pair[1-actor],id,x);flash(prev);
   if(!remote){
     if(!g.deck.length)g.deck=shuffled();
     let j=g.deck.findIndex(k=>!g.hand.includes(k));if(j<0)j=g.deck.length-1;
     g.hand[p]=g.deck.splice(j,1)[0]
   }
   a.sfx('card',1+id*.04);
   burst(lineX(x),yLane(actor),book[id][4],26)
 }
 function battle(){
   if(lunge>=0){
     let prev=copy(pair);
     if(pair[0].lane[lunge]||pair[1].lane[lunge]){a.sfx('hit',.93+.12*lunge);burst(lineX(lunge),281,'#ffdf83',22)}
     clash(pair,lunge);flash(prev);
   }
   if(++lunge<3){timer=.43;return}
   lunge=-1;phase='settle';timer=.84
 }
 function end(){
   phase='end';let diff=Math.max(0,pair[0].hp)-Math.max(0,pair[1].hp);
   const winner=diff>0?0:1;let title=diff===0?t('Berabere','Draw'):hot?hero(winner)+t(' kazandı',' wins'):diff>0?t('Lonca zaferi','Guild victory'):t('Lonca düştü','Guild defeated');
   if(net&&diff!==0)title=winner===view?t('Lonca zaferi','Guild victory'):t('Rakip kazandı','Rival wins');
   const text=hero(0)+'  '+Math.max(0,pair[0].hp)+'    ·    '+hero(1)+'  '+Math.max(0,pair[1].hp)+'    ·    '+t('Tur ','Round ')+round;
   a.end({title,text,draw:diff===0,won:net?(diff===0||winner===view):hot||diff>=0,score:hot?undefined:diff>0?(mode+1)*(pair[0].hp*10+20*(13-round)):0})
 }
 function update(dt){
   clock+=dt;timer-=dt;
   if(unacked&&(retry-=dt)<=0){retry=.85;net.send(unacked)}
   effect=effect.filter(v=>{v.x+=v.vx*dt;v.y+=v.vy*dt;v.vy+=dt*175;v.l-=dt;return v.l>0});
   blink=blink.filter(v=>(v.l-=dt)>0);
   if(timer>0)return;
   if(phase==='think')play(...brain(pair,first,mode===1));
   else if(phase==='cast'){
     if(unacked){timer=0;return}
     if(first){actor=1-actor;first=false;change()}
     else{phase='clash';last=null;battle()}
   }else if(phase==='clash')battle();
   else if(phase==='settle'){
     if(round>=rounds||pair.some(p=>p.hp<=0))end();
     else{round++;first=true;actor=(round-1)%2;change()}
   }
 }
 function select(i){slot=slot===i?-1:i;lane=-1;inspect=null;a.sfx('tap',1+i*.07)}
 function pointer(type,x,y){
   if(type!=='down')return;
   if(phase==='pass'){if(x>130&&x<570&&y>480&&y<609){phase='play';a.sfx('card')}return}
   if(phase!=='play'&&phase!=='watch')return;
   if(x>=10&&x<690){
     const i=Math.floor((x-10)/170);
     if(Math.abs(x-handX(i))<=(slot===i?83:78)&&y>=(slot===i?667:692)&&y<=890){select(i);return}
   }
   const j=Math.floor((x-50)/200);
   if(j>=0&&j<3&&Math.abs(x-lineX(j))<=84&&Math.abs(y-yLane(y>280?view:1-view))<=101){
     if(phase==='play'&&y>280&&slot>=0){play(slot,j);return}
     const card=pair[y>280?view:1-view].lane[j];
     if(card){inspect=card;slot=-1;a.sfx('tap');return}
   }
   slot=-1;inspect=null
 }
 function key(code,down){
   if(!down)return;
   const ok=code==='Enter'||code==='Space';
   if(phase==='pass'&&ok){pointer('down',355,560);return}
   if(phase!=='play'&&phase!=='watch')return;
   if(/^Digit[1-4]$/.test(code))select(Number(code[5])-1);
   if(slot>=0&&phase==='play'){
     if(code==='ArrowLeft')lane=lane<0?0:(lane+2)%3;
     if(code==='ArrowRight')lane=lane<0?2:(lane+1)%3;
     if(ok)play(slot,lane<0?1:lane)
   }
 }
 function rect(x,y,W,H,r,f,s,b=1){c.beginPath();c.roundRect(x,y,W,H,r);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=b;c.stroke()}}
 function circ(x,y,r,f,s,b=1){c.beginPath();c.arc(x,y,r,0,TAU);if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=b;c.stroke()}}
 function path(a,f,s,b=1){c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);if(f){c.closePath();c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=b;c.stroke()}}
 function label(v,x,y,n,k='#fff5ce',align='center',max=680,serif=false){
   c.font='bold '+n+'px '+(serif?'Georgia,serif':'Arial');c.fillStyle=k;c.textAlign=align;c.textBaseline='middle';
   c.fillText(v,x,y,max)
 }
 function radial(x,y,r,f,k){const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,f);g.addColorStop(1,k);return g}
 function linear(y,H,...ks){let g=c.createLinearGradient(0,y,0,y+H);ks.forEach((k,i)=>g.addColorStop(i/(ks.length-1),k));return g}
 function diamond(x,y,r,k){path([x,y-r,x+r*.72,y,x,y+r,x-r*.72,y],k,'#efc878',1.3);path([x,y-r+1,x,y+1,x-r*.72+1,y],'#fff7bc9c')}
 function beast(id){
   const [,,,,k,s,b]=book[id],ink='#170f24',g=linear(-45,80,b,k,s);
   const flip=f=>{for(let i of [1,-1]){c.save();c.scale(i,1);f(i);c.restore()}};
   const eye=(x,y,d=1)=>{
     c.save();c.translate(x,y);c.scale(d,d);path([0,2,18,-8,13,5,3,6],ink);path([3,3,14,-3,11,4,6,5],'#fff473');circ(8,1,1.9,'#fff');c.restore()
   };
   circ(0,0,58,radial(0,-18,62,b,s),k,2.5);
   for(let i=0;i<20;i++){c.save();c.rotate(i*TAU/20);path([0,51,3,42,0,21,-3,42],b+'40');c.restore()}
   c.translate(0,4+(reducedMotion?0:Math.sin(clock*2+id)*1.5));
   if(id===0||id===7){
     flip(()=>{
       path([8,-18,44,-52,39,-13,47,-16,33,1],g,ink,2);
       path([17,-19,38,-44,31,-14],s);
       if(id===7)path([38,-43,44,-60,44,-31],ink);
       path([10,-3,41,-8,31,3,49,6,26,19,32,23,0,34],b,s,1.5)
     });
     path([-34,-15,-9,-29,0,-39,7,-30,35,-15,25,9,0,32,-25,9],g,ink,1.7);
     flip(()=>{path([0,29,7,11,29,9,44,0,33,15,19,19,22,24,0,33],b);eye(7,0);path([4,23,13,19,5,26],s)});
     path([-8,19,8,19,0,26],ink);diamond(0,-16,10,b)
   }else if(id===1||id===6){
     c.save();c.scale(id===6?-1:1,1);
     path([-36,43,-19,23,8,11,5,-3,-23,4,-46,-7,-32,-20,-5,-25,25,-43,13,-23,39,-28,25,-9,48,-12,33,12,43,18,20,36,17,51],g,ink,2.2);
     for(let j=0;j<5;j++)path([18-j*10,4+j*10,33-j*10,1+j*10,25-j*10,14+j*10],b);
     path([-36,41,-18,19,4,7,5,-2,-18,3,-29,0,-8,-6,17,-7,16,7,5,20,-12,30,-12,45],b,s,1.3);
     if(id===1){
       path([-17,-25,-6,-49,-8,-27,14,-42,5,-20],'#ffcb6e','#603623',1.6);
       path([-19,1,-25,12,-30,0],'#fff')
     }else path([-21,0,-38,11,-48,10,-42,13,-46,18,-37,15,-19,5],'#ff7292');
     eye(-23,-16,.96);circ(-37,-10,2,ink);c.restore()
   }else if(id===2){
     flip(()=>{
       path([9,-17,26,-36,29,-51],null,'#fff2c4',5);
       path([26,-34,40,-36,47,-46],null,'#ffdf87',4);path([22,-28,18,-43],null,'#ffdf87',4);
       path([13,-14,47,-19,32,1,11,2],k,ink,2);path([14,-8,37,-14,25,-2],s)
     });
     path([-23,-14,0,-28,23,-14,10,29,0,40,-10,29],g,ink,2.3);
     flip(()=>{path([0,20,18,0,9,25,0,31],b);eye(5,1,.67)});
     path([-8,27,8,27,0,35],ink);diamond(0,-11,11,'#67ffba')
   }else if(id===3){
     flip(()=>{
       for(let j=0;j<4;j++)path([0,15,10,-6,23+j*9,-54+j*13,24+j*4,10+j*5,8,26+j*5],j%2?k:s,'#ffae61',2.4);
       path([0,4,18,28,8,46],b)
     });
     path([0,31,-12,5,-13,-21,3,-34,17,-42,10,-27,26,-31,11,-11,9,17],g,ink,2);
     path([-19,-12,7,-7,-3,7],'#ffe08d',ink,1.5);eye(-11,-18,.85)
   }else if(id===4){
     flip(()=>path([0,-22,45,-44,38,-4,47,10,27,34,0,42],g,ink,2));
     flip(()=>{circ(19,0,19,b);circ(18,1,14,ink);circ(16,1,8,'#ffb749');circ(16,0,5,ink);circ(14,-2,2,'#fff');path([0,-9,37,-26,22,-11,6,-3],s)});
     path([-7,11,0,5,7,11,0,25],'#ffcc65',ink,2);diamond(0,-18,9,k)
   }else{
     circ(0,-6,43,g,ink,3);
     for(let j=0;j<8;j++){c.save();c.translate(0,-6);c.rotate(TAU*j/8);path([-12,-17,-14,-33,0,-41,14,-34,12,-17],s,'#ffe18b',1.5);c.restore()}
     flip(()=>path([16,4,38,11,48,28,20,27],s,ink,2));
     path([-29,-5,0,-20,29,-5,25,25,0,36,-25,25],g,ink,2);
     flip(()=>eye(6,3,.92));path([-9,20,0,23,9,20],null,ink,2)
   }
 }
 function card(v,x,y,r,selected=false){
   let [,,,,k,s,b]=book[v.id];c.save();c.translate(x,y);c.scale(r,r);
   if(selected){c.shadowBlur=18;c.shadowColor='#fcdb6e'}
   rect(-77,-98,154,196,15,linear(-98,196,s,'#120f21',s),selected?'#ffef8b':'#b6884c',selected?5:3);
   c.shadowBlur=0;rect(-71,-92,142,184,10,null,'#efc875',1.5);rect(-68,-89,136,178,9,null,k+'aa');
   c.save();c.translate(0,-6);c.scale(.92,.92);beast(v.id);c.restore();
   if(selected&&!reducedMotion){
     c.save();c.beginPath();c.roundRect(-69,-89,138,178,9);c.clip();
     const x=clock*163%332-166;
     path([x-45,90,x+18,-90,x+38,-90,x-25,90],'#fff7c736');
     path([x-21,90,x+42,-90,x+48,-90,x-15,90],'#fff7c74a');c.restore()
   }
   for(let d of [-1,1])for(let e of [-1,1]){c.save();c.scale(d,e);path([72,52,60,68,44,92,72,92],s,'#d8b06c',1.3);diamond(63,79,10,k);c.restore()}
   rect(-64,-89,128,28,5,'#1d1727f5');label(name(v.id),0,-75,19,'#fff1be','center',116,true);
   rect(-51,50,102,41,16,'#19182d','#edc275',1.6);
   c.save();c.translate(-42,69);c.rotate(.56);path([0,-15,4,-9,3,6,8,6,8,9,2,9,2,16,-2,16,-2,9,-8,9,-8,6,-3,6,-4,-9],'#fce496');c.restore();
   label(power(v),-18,72,25,v.mod>0?'#83ffb8':v.mod<0?'#adfaff':'#fff6cd');
   path([2,63,13,59,23,63,21,75,13,83,4,74],'#e45f5d','#ffe4ae',1);
   label(v.h,36,72,24,'#ffded4','center',26);c.restore()
 }
 function table(){
   c.fillStyle=radial(339,337,610,'#185956','#061920');c.fillRect(0,0,w,h);
   for(let y=0;y<h;y+=42)for(let x=(y/42%2)*42;x<w;x+=84)path([x,y,x+42,y+42,x,y+84,x-42,y+42],null,'#5ca69a18');
   for(let r of [168,187,191,264,292,301])circ(350,282,r,null,'#cfbe7734',2);
   for(let i=0;i<24;i++){
     c.save();c.translate(350,282);c.rotate(TAU*i/24);path([0,264,22,291,-22,291],null,'#cfbe7734',2);c.restore()
   }
   if(!reducedMotion)for(let i=0;i<88;i++){
     const j=(i*i*27+1600-clock*12%800)%800;c.globalAlpha=.4+.3*Math.sin(i+clock);
     circ(i*277%698,j,.75+i%2,'#ffdb75')
   }
   c.globalAlpha=1
 }
 function stat(i,y){
   const k=palette[i];rect(0,y,700,63,0,'#101723e8');
   for(let b of [y,y+62])path([0,b,700,b],null,'#bb945a',2);
   diamond(30,y+31,17,k);label(hero(i),57,y+32,28,k,'left',158,true);
   rect(222,y+23,210,18,9,'#080c17','#a18b6b');
   const ratio=Math.max(0,pair[i].hp/24);
   rect(223,y+24,ratio*208,16,8,linear(y+24,16,'#fff6bb',k,k));
   const b=blink.find(v=>v.side===i);
   if(b){
     const color=b.n>0?'#91ff9f':'#ff9874';
     if(!reducedMotion&&b.n<0)rect(223+ratio*208,y+24,Math.min(1-ratio,-b.n/24)*208*(b.l/.86)**2,16,5,'#fff4cb');
     rect(299,y+15,56,34,12,'#100f23',color,1.8);
     label((b.n>0?'+':'')+b.n,327,y+33,22,color)
   }
   label(Math.max(0,pair[i].hp),448,y+33,26,k,'left');
   label(i!==view?t('Tur ','Round ')+round+' / '+rounds:phase==='play'?t('Senin hamlen','Your move'):phase==='watch'?t('Rakibin sırası','Rival’s move'):t('Lonca','Guild'),674,y+32,22,'#fff0c5','right',168)
 }
 function draw(){
   c.lineCap=c.lineJoin='round';table();
   if(phase==='pass'){
     rect(68,217,564,456,30,'#0a1e29','#e8b976',3);
     diamond(350,294,43,palette[view]);label(hero(view),350,387,40,palette[view],'center',470,true);
     label(t('Sıra sende. Cihazı al.','Your turn. Take the device.'),350,443,25);
     rect(130,490,440,104,17,'#f6d58b','#ffe7ad',3);label(t('Kartlarımı göster','Show my hand'),350,544,30,'#352532');return
   }
   path([0,281,700,281],null,'#ceae6d78',2);
   for(let i=0;i<3;i++){
     const x=lineX(i);
     for(let v of [1-view,view]){
       const heroSide=v===view,y=yLane(v),be=pair[v].lane[i],choose=phase==='play'&&slot!==-1&&heroSide;
       const attacking=phase==='clash'&&lunge===i;
       const d=attacking&&!reducedMotion?Math.sin(Math.PI*(1-Math.max(0,timer)/.43)):0;
       rect(x-82,y-100,164,200,17,choose?'#4378579d':'#061a2377',choose||attacking?'#ffda71':'#79ae9666',choose?3:1.5);
       if(be){
         const summoned=last&&v===last.actor&&i===last.x;
         let scale=.94;
         if(summoned&&!reducedMotion){
           const u=Math.min(1,(.93-timer)/.35);
           scale=.94-.16*(1-u)**3+.061*Math.sin(u*Math.PI);
           circ(x,y,108,radial(x,y,108,book[be.id][4]+'bd','#00000000'))
         }
         // The centres are 220 px apart. At peak impact keep an 11 px
         // gutter between opposing card faces and draw the flash inside it.
         card(be,x,y+(heroSide?-1:1)*d*12,scale,choose&&lane===i);
       }else{
         diamond(x,y,29,choose?'#ffc946':'#30534f');
         if(choose)label('+',x,y+1,27,'#53332a');
       }
       if(choose){
         if(lane===i)rect(x-87,y-104,174,208,20,null,'#fff5ab',5);
         if(be){rect(x-55,y-23,110,46,15,'#271e29e6','#ecc976');label('+2 '+t('can','HP'),x,y,21,'#ffe295')}
       }
     }
   }
   for(let i=0;i<3;i++){
     const x=lineX(i);
     if(lunge===i&&(pair[0].lane[i]||pair[1].lane[i])){
       const intensity=reducedMotion?1:Math.sin(Math.PI*timer/.43)**2;
       c.save();c.globalAlpha=intensity;
       path([x-94,281,x,277,x+94,281,x,285],'#fff5b8');
       for(let s of [-1,1])diamond(x+s*85,281,6,'#ff9a34');
       c.restore()
     }else diamond(x,281,7,'#ae8848')
   }
   stat(1-view,0);stat(view,500);
   pair[view].hand.forEach((id,i)=>card(fresh(id),handX(i),788+(slot===i?-15:3),slot===i?1.05:.98,slot===i));
   let title='',description='',id=null;
   if(phase==='play'){
     if(slot>=0||inspect){
       id=inspect?inspect.id:pair[view].hand[slot];
       title=name(id)+'   ·   '+(slot>=0?t('Bir cephe seç','Choose a lane'):t('Çağrı etkisi','Summon effect'));description=skills[id]
     }else{
       title=t('Bir kart seç','Choose a card');description=t('Sonra kendi sırandaki üç alandan birine dokun.','Then tap one of the three slots on your row.')
     }
   }else if(phase==='watch'){
     if(slot>=0||inspect){
       id=inspect?inspect.id:pair[view].hand[slot];title=name(id)+'   ·   '+t('Çağrı etkisi','Summon effect');description=skills[id]
     }else{
       title=t('Rakibin hamlesi bekleniyor…','Waiting for your rival…');
       description=t('Etkisini görmek için bir karta dokun.','Tap a card to inspect its ability.')
     }
   }else if(phase==='think'){
     title=t('Rakip düşünüyor…','Opponent is thinking…');description=t('Kalkan canı, kılıç saldırı gücünü gösterir.','Shield is health. Sword is attack.')
   }else if(phase==='cast'){
     id=last.id;title=hero(last.actor)+'   ·   '+name(id);description=unacked&&timer<=0?t('Hamle eşitleniyor…','Syncing move…'):skills[id]
   }else{
     title=t('Cepheler çarpışıyor','Clash');description=t('Savunmayı aşan hasar loncaya yansır.','Excess damage hits the opposing guild.')
   }
   label(title,350,595,27,id==null?'#ffe398':book[id][6],'center',663,true);
   label(description,350,635,23,'#f5efdc','center',662);
   for(let v of effect)if(v.y>69&&v.y<493){
     c.globalAlpha=Math.min(1,v.l*3);
     path([v.x,v.y,v.x-v.vx*.057,v.y-v.vy*.057],null,v.k+'88',2);
     circ(v.x,v.y,1+v.l*2.5,v.k)
   }
   c.globalAlpha=1;
 }
 if(net)return {draw,update,pointer,key,receive,resumeNet};
 return {draw,update,pointer,key}
 }
});
})();
