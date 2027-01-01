(()=>{
'use strict';
const crew=['#6eeedd','#ba9bff','#ffbd68','#63c8ff','#ff83b7','#e7f578','#ff9076','#98b1ff'];
const W=720,H=940;
function world(c,k){
 const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#25183f');g.addColorStop(.5,'#0d1026');g.addColorStop(1,'#091e30');c.fillStyle=g;c.fillRect(0,0,W,H);
 const mist=c.createRadialGradient(49,243,0,49,243,480);
 mist.addColorStop(0,'#b362e639');mist.addColorStop(1,'#6d46cd00');c.fillStyle=mist;c.fillRect(0,0,W,H);
 for(let i=0;i<180;i++){
  const x=i*237.23%W,y=(i*i*29.11+k*(i%8?3:8))%H;
  c.fillStyle=i%8?'#bdcfff62':'#fff';c.fillRect(x,y,i%8?1:2,2);
  if(i%12===0){
   const r=2+Math.sin(i+k*2);c.fillStyle='#91dcff91';c.fillRect(x-r,y,r*2,1);c.fillRect(x,y-r,1,r*2)
  }
 }
 const horizon=c.createRadialGradient(620,1512,531,620,1512,857);
 horizon.addColorStop(0,'#151336');horizon.addColorStop(.67,'#25356d');
 horizon.addColorStop(.7,'#76f1ff94');horizon.addColorStop(.71,'#258dcc4a');horizon.addColorStop(1,'#6a9dff00');
 c.fillStyle=horizon;c.fillRect(0,655,W,H-655);
 c.strokeStyle='#87c7ff38';c.lineWidth=1.6;
 for(let i=0;i<3;i++){
  c.beginPath();c.ellipse(610,1170,910,451+i*15,-.12,3.65,5.13);c.stroke()
 }
}
function visor(c,x,y,r,color,bad=false,phase=0){
 c.save();c.translate(x,y);c.scale(r/100,r/100);c.lineWidth=5;
 const rect=(x,y,w,h,r,f)=>{c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
 const ring=(r,f)=>{c.fillStyle=f;c.beginPath();c.arc(0,0,r,0,6.284);c.fill()};
 ring(104,'#070e27');ring(100,color);ring(95,'#24304d');ring(90,'#12162a');
 for(let i=0;i<8;i++){
  const angle=phase*.32+i*Math.PI/4;
  c.beginPath();c.arc(0,0,97,angle,angle+.37);c.strokeStyle='#ffffffb0';c.lineWidth=2;c.stroke()
 }
 const g=c.createLinearGradient(0,-82,0,80);g.addColorStop(0,'#fafcff');g.addColorStop(.24,color);g.addColorStop(1,'#2d2b55');
 rect(-90,-18,180,40,13,color);rect(-74,-78,148,150,63,g);rect(-68,-47,136,102,43,'#101328');rect(-57,-38,114,75,34,bad?'#52132d':'#213457');
 const glass=c.createLinearGradient(-41,-31,40,31);
 glass.addColorStop(0,'#f1feff88');glass.addColorStop(.4,'#aff4ff08');glass.addColorStop(1,color+'75');
 rect(-55,-36,110,71,31,glass);
 rect(-37,-28,52,5,3,'#e5fdff84');rect(19,-28,11,5,3,'#e5fdff7a');
 if(r>=55){
  c.save();c.beginPath();c.roundRect(-54,-35,108,68,30);c.clip();
  c.translate((phase*51)%335-94,0);c.rotate(.36);
  rect(-7,-74,13,148,2,'#ffffff30');rect(11,-74,3,148,2,'#ffffff4e');c.restore()
 }
 for(const d of [-1,1]){
  c.save();c.translate(24*d,1);if(bad)c.rotate(-d*.45);else if(phase)c.scale(1,Math.max(.1,Math.min(1,14*Math.abs(Math.sin(phase*.96+x*.5)))));c.shadowBlur=r>=55?10:0;c.shadowColor=bad?'#ff415b':color;
  rect(bad?-17:-7,-8,bad?32:14,bad?11:25,9,bad?'#ff536c':color);c.restore()
 }
 rect(-25,57,50,10,4,'#14172a');
 for(let i=-2;i<=2;i++)rect(i*8-2,60,4,4,2,i>1?'#324059':color);
 for(let d of [-1,1])rect(82*d-3,-9,6,21,3,'#17172d');
 c.restore()
}
function cover(c){
 world(c,0);
 const g=c.createRadialGradient(322,479,17,322,479,360);g.addColorStop(0,'#de365f');g.addColorStop(1,'#34195300');c.fillStyle=g;c.fillRect(0,0,W,H);
 c.strokeStyle='#e2bfff55';c.lineWidth=2;
 for(let i=0;i<5;i++){c.beginPath();c.ellipse(360,470,180+i*37,120+i*22,-.38,0,7);c.stroke()}
 visor(c,107,464,81,crew[0]);visor(c,613,491,81,crew[2]);visor(c,360,463,140,'#ff738f',true);
 c.fillStyle='#fff2b0';c.font='900 118px Inter';c.textAlign='center';c.fillText('?',542,348)
}
Arcade.register({
 id:'sabotaj',title:['Kim Sabotajcı?','Hidden Saboteur'],genre:['Sosyal çıkarım','Social deduction'],w:W,h:H,accent:'#ff8eac',cover,
 pitch:['İstasyonda birileri sistemleri sabote ediyor. Ekip arkadaşlarına güvenebilir misin?','Someone is disabling the station. Can you trust your crew?'],
 onlineOnly:true,
 onlineHelp:[
 ['Herkes kendi gizli rolünü görür. Sırayla kaptan olun, göreve giden oyuncuları birlikte değerlendirin.','Only your role appears on your device. Take turns as captain and choose a team.'],
 ['Kaptan listedeki isimlere dokunarak görev ekibini seçer. Diğerleri şüphelendikleri kişiyi işaretleyebilir.','The captain taps names to pick a team. Others can mark a suspect.'],
 ['Göreve gidenlerden biri bile sabotaj yaparsa görev başarısız olur. İlk üç onarım veya üç arıza maçı bitirir.','One sabotage spoils a mission. First to three repairs or three failures wins.']
 ],
 modes:[4,5,6,7,8].map(i=>[i+' kişi',i+' players']),
 help:[
 ['Tek cihazı sırayla elden ele verin. Herkes rolüne gizlice baksın. Ekranı başkalarına göstermeyin.','Pass one device around. Check your role in private, then hide it.'],
 ['Kaptan ekibini seçer. Göreve gidenler gizlice karar verir. Tek sabotaj turu bozar.','The captain chooses the team. Each member secretly acts. One sabotage breaks the mission.'],
 ['Sonuçları tartışın. Üç başarılı görevde ekip, üç arızada sabotajcılar kazanır.','Discuss the evidence. Crew wins at 3 repairs. Saboteurs win at 3 failures.']
 ],
 create(a,mode){
 const c=a.ctx,t=a.t,n=4+mode,badCount=n>=7?2:1,ids=Array.from({length:n},(_,i)=>i);
 const pool=ids.slice();for(let i=n-1;i;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 const bad=pool.slice(0,badCount).sort((a,b)=>a-b);
 const names=['Atlas','Nova','Orion','Luna','Vega','Karo','Mira','Ares'],missions=[['Oksijen','Oxygen'],['İletişim','Comms'],['Soğutma','Cooling'],['Kalkan','Shield'],['Reaktör','Reactor']];
 let round=0,leader=Math.floor(Math.random()*n),member=0,time=0,state='pass',route='role',history=[],squad=[],faults=0,repaired=0,broke=0,buttons=[],focus=0,guard=0,discussion=0;
 const teamSize=()=>Math.min(n-1,2+(n>=7?1:0)+(a.net?round%2:[0,1,0,1,1][round]));
 const curr=()=>route==='role'?member:squad[member];
 let transition=0;
 const portrait=(x,y,r,col,evil=false)=>visor(c,x,y,r,col,evil,time);
 const change=next=>{state=next;transition=.25;guard=.23;focus=0;buttons=[]};
 function dispatch(sabotage){
  if(sabotage&&bad.includes(curr()))faults++;
  if(++member<squad.length)change('pass');
  else{
   if(faults)broke++;else repaired++;
   history.push({group:[...squad],faults});discussion=55;change('report');a.sfx(faults?'fail':'bell')
  }
 }
 function next(){
  if(broke===3||repaired===3){change('reveal');return}
  leader=(leader+1)%n;round++;faults=member=0;squad=[];change('pick')
 }
 const fg='#faf9ff',dim='#b2bddb',mint='#62f6ce',red='#ff708f';
 const rect=(x,y,w,h,r,f,s)=>{c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();if(s){c.lineWidth=2;c.strokeStyle=s;c.stroke()}};
 const text=(s,x,y,size,col=fg,weight=750,align='center',max=628)=>{
  c.font=weight+' '+size+'px Inter, Arial';c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y,max)
 };
 function button(s,x,y,w,h,color,fn,enabled=true){
  const i=buttons.length;
  if(enabled)buttons.push({x,y,w,h,fn});
  if(enabled)rect(x,y+5,w,h,19,'#080e20');
  rect(x,y,w,h,19,enabled?color:'#242940',enabled&&i===focus&&!a.touch?'#fff':null);
  if(enabled){
   rect(x+10,y+3,w-20,4,2,'#ffffff39');
   if(i===focus&&!a.touch)rect(x+15,y+h/2-8,4,16,2,color==='#262945'?mint:'#182444')
  }
  text(s,x+w/2,y+h/2,25,enabled?color==='#262945'?fg:'#141428':'#7884a7',820,'center',w-24)
 }
 const me=a.net?.seat;
 let m=null,suspect=false,endIn=0,ended=false,signalWait=0;
 const send=(op,fields={})=>a.net.send({turn:m.turn,stage:m.stage,op,...fields});
 function receive(v){
  if(!a.net||!v||!Array.isArray(v.checked)||v.checked.length!==n)return;
  if(!m||m.stage!==v.stage||m.turn!==v.turn){
   transition=.28;focus=0;guard=.28;buttons=[];squad=[];suspect=false;signalWait=0;
   if(v.stage==='report'||v.stage==='reveal')a.sfx(v.history.at(-1)?.faults?'fail':'bell');
   if(v.stage==='reveal')endIn=4.5;
  }
  m=v;round=m.turn;leader=m.captain;
  history=m.history;broke=history.filter(h=>h.faults).length;repaired=history.length-broke;
 }
 function complete(){
  if(ended||!m?.roles)return;
  ended=true;
  const won=(broke===3)===m.evil;
  a.end({won,title:broke===3?t('Sabotajcılar kazandı','Saboteurs win'):t('Mürettebat kazandı','Crew wins'),text:t('Onarım / Arıza   ','Repairs / Faults   ')+repaired+' – '+broke+t('  ·  Sabotaj: ','  ·  Sabotage: ')+m.roles.map(i=>names[i]).join(' + ')})
 }
 function online(){
  if(!m){text(t('Görev bekleniyor…','Awaiting mission…'),360,470,28);return}
  const captain=me===leader,team=m.team.includes(me),checked=m.checked[me],confirmed=m.checked.filter(Boolean).length;
  const role=m.evil?t('Sabotajcı','Saboteur'):t('Mürettebat','Crew');
  const myColor=m.evil?red:mint;
  const teamLine=m.team.map(i=>names[i]).join(' + ');
  const portraits=(ids,y)=>{
   const dx=Math.min(125,610/ids.length);
   for(const [k,i]of ids.entries()){
    const x=360+(k-(ids.length-1)/2)*dx;
    portrait(x,y,dx*.31,crew[i]);text(names[i],x,y+dx*.46,Math.min(21,dx*.24),i===me?mint:fg,750,'center',dx*.91);
    if(m.checked[i]){ovalCheck(x+dx*.24,y-dx*.22)}
   }
  };
  function ovalCheck(x,y){rect(x-13,y-13,26,26,13,mint);text('✓',x,y,17,'#1c2141')}
  if(m.stage==='role'){
   rect(40,184,640,470,36,'#171932eb',myColor);text(t('GİZLİ ROLÜN','YOUR SECRET ROLE'),360,237,20,dim);
   portrait(360,371,96+Math.sin(time*2)*3,crew[me],m.evil);
   text(role,360,524,44,myColor,880);
   text(m.evil?t('Üç görevi gizlice boz.','Secretly ruin 3 missions.'):t('Üç sistemi onar.','Help repair 3 systems.'),360,580,26);
   text(m.partner!==undefined?t('Ortağın  ·  ','Partner  ·  ')+names[m.partner]:t('Sabotajcı sayısı  ·  ','Saboteurs  ·  ')+badCount,360,618,21,dim);
   portraits(ids,704);
   button(checked?t('Hazır  ','Ready  ')+confirmed+' / '+n:t('Rolümü anladım','I know my role'),52,788,616,86,mint,()=>send('ok'),!checked)
  }else if(m.stage==='pick'){
   text(t(...missions[round]),360,214,44,fg,885);
   text(t('Kaptan  ·  ','Captain  ·  ')+names[leader]+(captain?t('  (sen)','  (you)'):''),360,266,25,crew[leader]);
   text(captain&&!suspect?t('Ekibini seç  ','Choose your team  ')+squad.length+'/'+teamSize():t('Şüphelendiğin kişiyi işaretle.','Tap a player to mark your suspicion.'),360,310,23);
   for(let i=0;i<n;i++){
    const x=45+i%2*324,y=346+Math.floor(i/2)*91,on=squad.includes(i),k=buttons.length,tagged=m.signals[me]===i;
    const votes=m.signals.filter(q=>q===i).length;
    rect(x,y,303,78,19,on?'#234549':tagged?'#492240':'#1b1d36',k===focus&&!a.touch?'white':on?mint:tagged?red:'#35395c');
    portrait(x+41,y+39,on?29:26,crew[i]);text(names[i],x+82,y+38,24,on?mint:fg,730,'left');
    if(votes)text('! '+votes,x+223,y+39,18,red);
    text(captain&&!suspect?(on?'✓':'+'):tagged?'!':i===me?'★':'·',x+270,y+39,27,on?mint:dim);
    buttons.push({x,y,w:303,h:78,fn(){
     if(captain&&!suspect){if(on)squad=squad.filter(x=>x!==i);else if(squad.length<teamSize())squad.push(i)}
     else if(me!==i&&signalWait<=0){send('signal',{target:tagged?null:i});signalWait=1}
    }})
   }
   const prev=m.history.at(-1);
   text(prev?(prev.faults?t('Arıza: ','Fault: '):t('Temiz: ','Clear: '))+prev.group.map(i=>names[i]).join(' + '):t('Kırmızı sayılar kaç kişinin şüphelendiğini gösterir.','Red counts show how many players suspect each person.'),360,735,21,prev?.faults?red:dim);
   if(captain){
    button(suspect?t('Ekip seç','Pick team'):t('Şüphe bildir','Suspect'),45,786,250,88,'#262945',()=>{suspect=!suspect});
    button(t('Görevi başlat','Dispatch'),311,786,363,88,mint,()=>send('pick',{team:squad}),squad.length===teamSize()&&!suspect)
   }else text(signalWait>0?t('İşaretin iletildi','Signal sent'):t('Kaptanın seçimi bekleniyor…','Waiting for the captain…'),360,823,26,mint)
  }else if(m.stage==='job'){
   text(t(...missions[round]),360,235,43);text(teamLine,360,292,24,mint);
   portraits(m.team,422);
   text(confirmed+' / '+m.team.length+t(' karar verildi',' actions submitted'),360,569,26,dim);
   text(!team?t('Bu görevde gözlemcisin.','You are watching this mission.'):checked?t('Kararın kaydedildi.','Action locked in.'):m.evil?t('Gizlen veya sistemi sabote et.','Blend in or sabotage.'):t('Sistemi onar.','Repair this system.'),360,648,28);
   if(team&&!checked){
    button(t('Onar','Repair'),48,769,296,96,mint,()=>send('act',{break:false}));
    button(t('Sabote et','Sabotage'),373,769,296,96,red,()=>send('act',{break:true}),m.evil)
   }else text(t('Ekibin kararı bekleniyor…','Waiting for the crew…'),360,811,23,dim)
  }else{
   const final=m.stage==='reveal',success=final?repaired===3:!history.at(-1).faults;
   text(final?success?t('Mürettebat kazandı','Crew wins'):t('Sabotajcılar kazandı','Saboteurs win'):success?t('Sistem çalışıyor','System online'):t('Sabotaj!','Sabotage!'),360,222,42,success?mint:red);
   text(final?t('Sabotaj  ·  ','Sabotage  ·  ')+m.roles.map(i=>names[i]).join(' + '):t('Sıradaki kaptan  ·  ','Next captain  ·  ')+names[(leader+1)%n],360,289,25);
   for(const [i,h] of history.entries()){
    const y=339+i*79;rect(43,y,634,69,16,'#20213a');
    text((i+1)+'. '+h.group.map(j=>names[j]).join(' + '),64,y+35,22,fg,690,'left',442);
    text(h.faults?h.faults+t(' sabotaj',' faults'):t('Temiz','Clear'),650,y+35,22,h.faults?red:mint,760,'right')
   }
   if(final)text(t('Maç sonucu  ·  ','Results  ·  ')+Math.ceil(endIn),360,816,25,dim);
   else button(checked?t('Hazır  ','Ready  ')+confirmed+' / '+n:t('Sonraki görev','Next mission'),52,790,616,90,mint,()=>send('ok'),!checked)
  }
  text(names[me]+'  ·  '+role+'   /   '+(me+1)+'  '+t('NUMARA','SEAT'),360,912,20,myColor,790)
 }
 function draw(){
  world(c,time);buttons=[];
  c.save();
  if(transition>0&&!a.reducedMotion){
   const k=Math.min(1,transition/.28);
   c.globalAlpha=1-.72*k*k;c.translate(0,15*k*k)
  }
  scene();c.restore();
  // An incoming checkmark can remove the focused action.
  if(focus>=buttons.length)focus=0
 }
 function scene(){
  text('E R A S H U    /    O R B I T   0 7',44,52,18,mint,790,'left');
  text(t('TUR ','ROUND ')+(round+1)+' / 5',673,52,21,'#cabce9',820,'right');
  for(let i=0;i<5;i++){
   const h=history[i],x=44+i*128;rect(x,92,118,10,5,h?h.faults?red:mint:i===round?'#a893dc':'#333655');
   if(!h&&i===round)rect(x+4+42*(1+Math.sin(time*2.5)),94,26,6,3,'#fff')
  }
  text(t('Onarım  ','Repaired  ')+repaired+' / 3',44,142,23,mint,760,'left');
  text(t('Arıza  ','Faults  ')+broke+' / 3',675,142,23,red,760,'right');
  if(a.net){online();return}
  if(state==='pass'||state==='role'||state==='job'){
   const p=curr(),secret=state!=='pass',evil=bad.includes(p);
   rect(40,191,640,538,34,'#191c36ed',secret&&evil?red:'#404769');
   text(route==='role'?t('GİZLİ ROL','SECRET ROLE'):t('GÖREV  /  ','MISSION  /  ')+t(...missions[round]),360,240,23,dim);
   portrait(360,392,102+Math.sin(time*2)*3,crew[p],secret&&evil);
   text(state==='pass'?names[p]+'  •  '+t('Oyuncu ','Player ')+(p+1):evil?t('Sabotajcı','Saboteur'):t('Mürettebat','Crew'),360,552,45,secret&&evil?red:crew[p],880);
   if(!secret){
    text(t('Cihazı bu oyuncuya ver.','Pass the device to this player.'),360,627,27);
    text(t('Ekranı yalnızca sen görüyorsan devam et.','Continue when only you can see the screen.'),360,674,21,dim,520);
    button(route==='role'?t('Rolümü göster','Reveal my role'):t('Karar ver','Act in secret'),52,775,616,94,crew[p],()=>change(route))
   }else if(state==='role'){
    text(evil?t('Üç görevde arızaya yol aç.','Cause three failures.'):t('Üç sistemi onar.','Restore three systems.'),360,623,27);
    text(evil&&badCount>1?t('Ortağın  ·  ','Partner  ·  ')+names[bad.find(i=>i!==p)]:t('Sabotajcı sayısı  ·  ','Saboteurs  ·  ')+badCount,360,671,23,dim);
    button(t('Rolü gizle ve geç','Hide and pass'),52,775,616,94,mint,()=>{if(++member===n){member=0;change('pick')}else change('pass')})
   }else{
    text(evil?t('Gizlen veya sistemi sabote et.','Blend in or break the system.'):t('Sistemi onar.','Repair this system.'),360,626,27);
    text(t('Diğerlerinin ne seçtiği gizli kalır.','Everyone’s decisions are private.'),360,672,21,dim);
    button(t('Onar','Repair'),48,775,296,94,mint,()=>dispatch(false));
    button(t('Sabote et','Sabotage'),373,775,296,94,red,()=>dispatch(true),evil)
   }
  }else if(state==='pick'){
   text(t(...missions[round]),360,220,41,fg,870);
   text(t('Kaptan ','Captain ')+names[leader]+t('  ·  Ekibini seç  ','  ·  Choose a team  ')+squad.length+'/'+teamSize(),360,287,24,crew[leader]);
   for(let i=0;i<n;i++){
    const x=45+i%2*324,y=334+Math.floor(i/2)*96,on=squad.includes(i),k=buttons.length;
    rect(x,y,303,82,21,on?'#234549':'#1b1d36',k===focus&&!a.touch?'white':on?mint:'#35395c');portrait(x+43,y+41,on?31:28,crew[i]);
    text(names[i],x+87,y+42,24,on?mint:fg,710,'left');text(on?'✓':'+',x+266,y+40,28,on?mint:dim);
    buttons.push({x,y,w:303,h:82,fn(){if(on)squad=squad.filter(x=>x!==i);else if(squad.length<teamSize())squad.push(i)}})
   }
   text(t('Kaptan kendini de seçebilir.','The captain may join the team.'),360,751,22,dim,540);
   button(t('Görevi başlat','Dispatch crew'),52,789,616,88,mint,()=>{route='job';member=0;change('pass')},squad.length===teamSize())
  }else{
   const final=state==='reveal';
   const won=final?repaired===3:!faults;
   text(final?won?t('Mürettebat kazandı','Crew wins'):t('Sabotajcılar kazandı','Saboteurs win'):won?t('Sistem çalışıyor','System online'):t('Sabotaj!','Sabotage!'),360,226,43,won?mint:red,860);
   if(final)text(t('Sabotaj  ·  ','Sabotage  ·  ')+bad.map(i=>names[i]).join(' + '),360,292,26,fg);
   else text(t('Tartışma  ·  ','Discuss  ·  ')+Math.ceil(discussion)+' s',360,292,23,dim);
   for(let [i,h] of history.entries()){
    const y=340+i*79;rect(43,y,634,69,16,'#20213a');
    text((i+1)+'. '+h.group.map(j=>names[j]).join(' + '),64,y+35,22,fg,690,'left',442);
    text(h.faults?h.faults+t(' sabotaj',' faults'):t('Temiz','Clear'),650,y+35,22,h.faults?red:mint,760,'right')
   }
   button(final?t('Oyunu bitir','Finish'):broke===3||repaired===3?t('Rolleri aç','Reveal roles'):t('Sonraki kaptan','Next captain'),52,792,616,90,mint,()=>final?a.end({won,title:won?t('İstasyon kurtuldu','Station saved'):t('Bağlantı kesildi','Signal lost'),text:t('Onarım / Arıza   ','Repairs / Faults   ')+repaired+' – '+broke}):next())
  }
  text(t('TEK CİHAZ   /   GİZLİ GÖREV','PASS & PLAY   /   COVERT OPS'),360,913,15,'#8e95ba')
 }
 const choose=i=>{if(guard<=0&&buttons[i]){buttons[i].fn();guard=Math.max(.12,guard);a.sfx('tap')}};
 function key(k,d){if(!d||!buttons.length)return;if(k==='Space'||k==='Enter')choose(focus);else if(k.startsWith('Arrow'))focus=(focus+buttons.length+(['ArrowLeft','ArrowUp'].includes(k)?-1:1))%buttons.length}
 function pointer(kind,x,y){if(kind==='down')choose(buttons.findIndex(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h))}
 return {update(dt){if(!a.reducedMotion)time+=dt;transition-=dt;guard-=dt;signalWait-=dt;if(m?.stage==='reveal'&&(endIn-=dt)<=0)complete();if(state==='report')discussion=Math.max(0,discussion-dt)},draw,key,pointer,receive,resumeNet(){guard=.25}}
 }
});
})();
