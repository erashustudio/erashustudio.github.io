(()=>{
'use strict';
// Local progression is independent of the optional weekly competition.
const key='ea2.player.v1',keyLeague='ea2.league.v1';
const games={
 kart:['SHU Kart','SHU Kart','Damalı bayrak','Chequered flag'],
 platform:['Son Platform','Last Platform','Gökyüzü hakimi','Sky champion'],
 gece:['Gece Vardiyası','Night Watch','Gün doğumu','Daybreak'],
 kale:['Kale Kuşatması','Castle Siege','Başkomutan','Commander'],
 sabotaj:['Kim Sabotajcı?','Hidden Saboteur','Yörüngedeki sır','Orbital secret'],
 kupa:['Pati Kupası','Paw Cup','Tribünlerin yıldızı','Crowd favourite'],
 tezgah:['Nori Sokağı','Nori Alley','Baş şef','Head chef'],
 resif:['Derin Yankı','Deep Echo','Fener bekçisi','Beacon keeper'],
 okcu:['Rüzgâr Yayı','Windbow','Tam isabet','Bullseye'],
 kovan:['Bal Muhafızı','Honey Guard','Altın kanat','Golden wing'],
 lonca:['Kadim Lonca','Elder Guild','Kart ustası','Card master'],
 ray:['Makas Ustası','Switchmaster','Tam zamanında','On schedule'],
 prizma:['Prizma','Prism','Işık mimarı','Light architect'],
 hisar:['Son Hisar','Last Bastion','Geçilmez','Unbreakable'],
 asfalt:['Gece Vitesi','Night Shift','Gece pilotu','Night racer'],
 'zaman-kapak':['10 Saniye Sonra','10 Seconds Later','Döngü kıran','Loop breaker']
};
const random=()=>Math.floor(Math.random()*256);
const first='Neon Turbo Kozmik Kızıl Altın Gizli Sakin Uçan Mavi Gece Mega Kutup Süper Mini Hızlı Şanslı'.split(' ');
const last='Tilki Panda Kobra Pars Ejder Şimşek Baykuş Kaplan Gezgin Atlas Kuzgun Pilot Kartal Ninja SHU Rakun'.split(' ');
const skins=[['SHU','SHU'],['Pilot','Pilot'],['Dalgıç','Diver'],['Büyücü','Mage'],['Okçu','Archer'],['DJ','DJ'],['Ninja','Ninja'],['Şampiyon','Champion']];
const num=(x,max=1e8)=>Number.isSafeInteger(x)&&x>=0&&x<=max?x:0;
const nickname=i=>first[num(i,255)>>4]+' '+last[num(i,255)%16];
let available=true, memory=null,round=null,lastReward=null,queue=Promise.resolve();
function read(k){
 try{return JSON.parse(localStorage.getItem(k))}catch{return null}
}
function persist(k,v){
 try{if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));return true}
 catch{available=false;return false}
}
function player(){
 const saved=(available?read(key):null)||memory;
 const p={alias:saved?num(saved.alias,255):random(),avatar:num(saved?.avatar,7),xp:num(saved?.xp),history:{},unlocked:{},streak:num(saved?.streak),best:num(saved?.best),plays:0,wins:0,online:0,different:0};
 for(const id of Object.keys(games)){
  const h=saved?.history?.[id],g=p.history[id]={plays:num(h?.plays),wins:num(h?.wins),online:num(h?.online),last:num(h?.last,1e14)};
  p.plays+=g.plays;p.wins+=g.wins;p.online+=g.online;p.different+=Number(g.plays>0)
 }
 for(const b of badges(p))if(num(saved?.unlocked?.[b.id],1e14))p.unlocked[b.id]=saved.unlocked[b.id];
 if(!saved)save(p);
 return p
}
function save(p){memory=p;persist(key,p)}
function level(x){
 let n=1,total=0,cost=100;
 while(x>=total+cost&&n<50){total+=cost;n++;cost+=25}
 return {n,now:n===50?cost:x-total,cost,left:n===50?0:cost+total-x}
}
function badges(p){
 const list=[
 ['first','star','İlk adım','First step','Bir oyun bitir.','Finish a game.',p.plays,1],
 ['tour','compass','Kaşif','Explorer','Üç farklı oyun bitir.','Finish 3 different games.',p.different,3],
 ['duel','bolt','Karşı karşıya','Face to face','Bir çevrimiçi maç bitir.','Complete an online match.',p.online,1],
 ['streak','fire','Seri peşinde','On fire','Üst üste üç kez kazan.','Win 3 in a row.',p.best,3],
 ['ten','medal','Temponu bul','Find your rhythm','10 oyun bitir.','Finish 10 games.',p.plays,10],
 ['online','globe','Uzak bağlantı','Across the map','10 çevrimiçi maç bitir.','Complete 10 online matches.',p.online,10],
 ['all','crown','Tam kadro','Full set','11 farklı oyun bitir.','Finish 11 different games.',p.different,11],
 ['galaxy','globe','Tüm evren','Whole universe','16 oyunun hepsini bitir.','Complete all 16 games.',p.different,16],
 ['circle','medal','Takım ruhu','Team spirit','8 farklı oyunda çevrimiçi maç bitir.','Play 8 different games online.',Object.values(p.history).filter(h=>h.online>0).length,8],
 ['veteran','gem','Salon efsanesi','Arcade legend','50 kez kazan.','Win 50 times.',p.wins,50],
 ...Object.entries(games).map(([id,[tr,en,t,e]])=>[id,'cup',t,e,id==='sabotaj'?'Kim Sabotajcı? oyununda çevrimiçi kazan.':tr+' oyununda kazan.', 'Win in '+en+(id==='sabotaj'?' online.':'.'),p.history[id].wins,1])
 ];
 return list.map(([id,icon,tr,en,desc,eng,n,goal])=>({id,icon,tr,en,desc,eng,n:Math.min(n,goal),goal,date:p.unlocked[id]||0}))
}
const token=()=>{const t=read(keyLeague);return typeof t==='string'&&/^[0-9a-f-]{36}$/i.test(t)?t:null};
function change(){window.dispatchEvent(new Event('arcade-player'))}
window.addEventListener('storage',e=>{if(!e.key||[key,keyLeague].includes(e.key))change()});
function call(action,options={},auth=token()){
 const task=async()=>{
  if(globalThis.navigator?.onLine===false)throw Error('offline');
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),7200);
  try{
   const r=await fetch('/arcade/online/league',{method:'POST',mode:'same-origin',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:ctrl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...options,...(auth?{token:auth}:{})})});
   const json=await r.json();
   if(!r.ok||json?.error)throw Error(json?.error||'unavailable');
   return json
  }finally{clearTimeout(timer)}
 };
 const work=queue.then(task);queue=work.catch(()=>{});return work
}
async function edit(alias,avatar){
 if(!Number.isInteger(alias)||alias<0||alias>255||!Number.isInteger(avatar)||avatar<0||avatar>=skins.length)return;
 if(token())await call('edit',{alias,avatar});
 const p=player();p.alias=alias;p.avatar=avatar;save(p);change()
}
async function enter(){
 if(!available||!crypto.randomUUID)throw Error('storage');
 if(globalThis.navigator?.onLine===false)throw Error('offline');
 const p=player(),auth=token()||crypto.randomUUID();
 // Keep a recovery key even if a successful response gets interrupted.
 if(!persist(keyLeague,auth))throw Error('storage');
 const board=await call('join',{alias:p.alias,avatar:p.avatar},auth);
 change();return board
}
async function quit(){
 const auth=token();
 if(auth)try{await call('leave',{},auth)}catch(e){if(e.message!=='missing')throw e}
 if(auth===token())persist(keyLeague,null);change()
}
async function board(){
 const auth=token(),data=await call('view',{},auth);
 if(auth&&auth===token()&&!data.me){persist(keyLeague,null);change()}
 return data
}
function start(id,online=false,shared=false){
 if(!Object.hasOwn(games,id))return;
 const auth=token();lastReward=null;
 round={id,online,shared,auth,at:performance.now(),ticket:auth?call('start',{game:id},auth).catch(e=>({error:e.message})):null}
}
function finish(won){
 if(!round)return lastReward;
 const r=round;round=null;
 const p=player(),g=p.history[r.id],before=p.xp,stamp=Date.now();
 const success=!!won&&!r.shared;
 g.plays++;p.plays++;g.last=stamp;
 if(g.plays===1)p.different++;
 if(success){p.wins++;g.wins++;p.streak++;p.best=Math.max(p.best,p.streak)}
 else if(!r.shared)p.streak=0;
 if(r.online){p.online++;g.online++}
 const found=badges(p).filter(b=>!b.date&&b.n>=b.goal);
 for(const badge of found)p.unlocked[badge.id]=stamp;
 p.xp+=25+(success?15:0)+found.length*25;
 save(p);
 const reward=lastReward={xp:p.xp-before,found,up:level(p.xp).n>level(before).n,lv:level(p.xp).n,league:r.auth?'waiting':'',seq:stamp};
 change();
 if(r.auth){
  const settle=async()=>{
   const t=await r.ticket;
   if(!t?.ticket)throw Error(t?.error||'unavailable');
   const result=await call('finish',{ticket:t.ticket,won:success},r.auth);
   reward.league=result.earned||'cap'
  };
  settle().catch(e=>{reward.league=['early','missing','expired','ticket','rate'].includes(e.message)?e.message:'offline'})
   .finally(()=>{if(reward===lastReward)renderReceipt()})
 }
 return reward
}
function receipt(en=false){
 const r=lastReward;if(!r)return '';
 const t=(a,b)=>en?b:a;
 const league=typeof r.league==='number'?'+'+r.league+t(' lig puanı',' league points'):({
  cap:t('Günlük lig sınırı','Daily cap reached'),waiting:t('Lig puanı bekleniyor…','Checking league points…'),early:t('Lig için en az 10 sn','10s minimum for league'),missing:t('Lige tekrar katıl','Rejoin the league'),expired:t('Süre doldu','Ticket expired'),ticket:t('Lig oturumu değişti','League session changed'),rate:t('Lig sınırı aşıldı','Too many requests'),offline:t('Lig puanı doğrulanamadı','League points unavailable')
 }[r.league]||'');
 const label=r.found.length?(en?r.found[0].en:r.found[0].tr)+(r.found.length>1?' +'+(r.found.length-1):''):'';
 return '<div class="ea-gain" role="status"><strong>+'+r.xp+' XP</strong>'+(r.up?'<b>'+t('Seviye ','Level ')+r.lv+' ↑</b>':'')+(label?'<span>✦ '+label+'</span>':'')+(league?'<span>'+league+'</span>':'')+'</div>'
}
function renderReceipt(){
 const el=document.querySelector('.ea-gain');if(el)el.outerHTML=receipt(document.documentElement.lang==='en')
}
window.ArcadePlayer={player,level,badges,start,finish,receipt,edit,enter,quit,board,token,first,last,nickname,skins,games,stored:()=>available};
})();
