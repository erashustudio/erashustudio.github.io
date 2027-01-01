(() => {
'use strict';
const $=q=>document.getElementById(q),all=q=>document.querySelectorAll(q);
const ico={
 play:'M5 3v18l16-9z',pause:'M6 4h4v16H6zm8 0h4v16h-4z',left:'M19 12H4m7-7-7 7 7 7',right:'M5 12h15m-7-7 7 7-7 7',up:'M12 20V4m-8 8 8-8 8 8',back:'M20 12H4m7-7-7 7 7 7',down:'M5 9l7 7 7-7',
 undo:'M9 4 3 10l6 6M3 10h12a5 5 0 1 1 0 10h-3',rewind:'M12 4v16L1 12zm11 0v16l-10-8z',
 grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
 fullscreen:'M3 9V3h6M15 3h6v6M3 15v6h6m6 0h6v-6',
 shrink:'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6',
 pad:'M6 5h12q3 0 4 7l1 5q0 5-5 1l-2-2H8l-2 2q-5 4-5-1l1-5q1-7 4-7ZM5 11h5M7.5 8.5v5M15 12h.2M18 9.5h.2',
 volume:'M3 9h4l5-5v16l-5-5H3zm13-1q4 4 0 8m3-11q6 7 0 14',
 mute:'M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6',
 globe:'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM2 12h20M12 2c-6 4-6 16 0 20 6-4 6-16 0-20Z',
 settings:'M10 2h4l.7 2.4 2 .9L19 4l2.2 3.5-1.8 1.9.4 2.4 2.2 1v3.4l-2.8.4-1.4 1.9.5 2-3.3 1.3-1.7-2h-2.6l-1.7 2-3.3-1.3.5-2-1.4-1.9-2.8-.4v-3.4l2.2-1 .4-2.4-1.8-1.9L5 4l2.3 1.3 2-.9z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
 close:'M5 5l14 14M19 5 5 19',ghost:'M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3zM9 10v2m6-2v2',
 timer:'M20.5 13A8.5 8.5 0 1 1 3.5 13a8.5 8.5 0 0 1 17 0ZM9 1.5h6M12 2v2m6 3 2-2m-8 8 3-4',
 gem:'M12 2 4 11l8 11 8-11zM4 11h16M12 2 9 11l3 11 3-11z',
 hint:'M9 18c0-4-4-4-4-9a7 7 0 1 1 14 0c0 5-4 5-4 9zM10 22h4M12 18v-6l2-2m-2 2-2-2',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 5v2',check:'M3 13l6 6L21 5',restart:'M4 10A8.5 8.5 0 1 1 6 18M4 4v6h6',
 home:'M3 10l9-8 9 8v11h-6v-7H9v7H3z'
};
function icon(n){const fill=['play','pause','grid','rewind'].includes(n);return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(fill?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(fill?.5:2.05)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+ico[n]+'"/></svg>'}
const words={
 zoom:['Alanı genişlet','View all'],focus:['Yakınlaş','Zoom in'],play:['Oyna','Play'],again:['Tekrar oyna','Play again'],go:['Devam et','Continue'],levels:['Bölümler','Levels'],help:['Nasıl oynanır?','How to play'],studio:['Oyun salonu','All games'],music:['Müzik','Music'],sfx:['Efektler','Effects'],sound:['Sesi kapat','Mute'],unmute:['Sesi aç','Unmute'],full:['Tam ekran','Fullscreen'],leave:['Tam ekrandan çık','Exit fullscreen'],settings:['Ayarlar','Settings'],close:['Kapat','Close'],move:['Hareket','Move'],jump:['Zıpla','Jump'],rewind:['Geri sar','Rewind'],undo:['Geri al','Undo'],pause:['Duraklat','Pause'],space:['Boşluk','Space'],left:['Sol','Left'],right:['Sağ','Right'],hint:['İpucu','Hint'],home:['Ana menü','Main menu'],reset:['Bölümü tekrarla','Restart level'],next:['Sonraki bölüm','Next level'],time:['Süre','Time'],copy:['Kopya','Echoes'],gem:['Kristal','Shard'],resume:['Oyuna dön','Resume'],level:['Bölüm','Level']
};
let saved=false;
function read(){try{return JSON.parse(localStorage.getItem('erashu.arcade.10.v1'))||{}}catch{return {}}}
const save=read(),prefs=Object.assign({music:.55,sfx:.7,muted:false,reduced:matchMedia('(prefers-reduced-motion:reduce)').matches},save.prefs);
const normal=Array.isArray(save.records)?save.records:[],reflections=Array.isArray(save.mirrored)?save.mirrored:[];
const unlocked=()=>levels.every((_,n)=>normal[n]?.clear&&normal[n]?.gem);
let mirror=false,records=normal,justUnlocked=false;
const langParam=new URL(location.href).searchParams.get('lang');
let en=langParam?langParam==='en':save.lang==='en',touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
const T=(tr,other)=>en?other:tr,wd=n=>words[n]?.[+en]||n,fmt=n=>String(n).padStart(2,'0');
const audio=globalThis.ArcadeSound,levels=EchoEngine.levels;
let scene=null,idx=0,active=false,elapsed=0,delay=0,last=0,lag=0,flash=0,levelTime=0,toastUntil=0,winAt=0,deathCount=0;
let overview=false,panel='',back='',onTouch=false,openAt=0,stageTime=0;
const dialog=$('dialog'),hud=$('hud'),held=new Set(),pointers=new Map(),taps=new Set();
mirror=unlocked()&&!!save.mirror;records=mirror?reflections:normal;
const highest=()=>{const first=levels.findIndex((_,n)=>!records[n]?.clear);return first<0?levels.length-1:first};
const completed=()=>levels.every((_,n)=>records[n]?.clear);
const progress=()=>{const r=mirror?save.altRecent:save.recent;return Math.min(highest(),Math.max(0,Number.isInteger(r)?r:highest()))};
function checkpoint(n){if(mirror)save.altRecent=n;else save.recent=n}
const lamp=()=>records.filter(r=>r?.gem).length;
const name=n=>en?levels[n].en:levels[n].name;
function write(){try{localStorage.setItem('erashu.arcade.10.v1',JSON.stringify({records:normal,mirrored:reflections,mirror,prefs,recent:save.recent,altRecent:save.altRecent,lang:en?'en':'tr'}));saved=true}catch{saved=false}}
function updateSound(){
 audio.set(prefs);const b=document.querySelector('[data-action="sound"]');
 b.innerHTML=icon(prefs.muted?'mute':'volume');b.title=wd(prefs.muted?'unmute':'sound');b.setAttribute('aria-label',b.title);
 b.setAttribute('aria-pressed',String(prefs.muted));document.body.classList.toggle('reduce',prefs.reduced)
}
function updateFull(){
 const b=document.querySelector('[data-action="full"]'),f=document.fullscreenElement||document.webkitFullscreenElement;
 b.hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
 b.innerHTML=icon(f?'shrink':'fullscreen');b.title=wd(f?'leave':'full');b.setAttribute('aria-label',b.title)
}
function localise(){
 document.documentElement.lang=en?'en':'tr';document.title=T('10 Saniye Sonra','10 Seconds Later')+' • Erashu Arcade';
 letterGameTitle($('title'),en);document.body.classList.toggle('reflected',mirror);$('title').textContent=document.title;$('locale').textContent=en?'EN':'TR';
 document.body.classList.toggle('touch',touch);
 all('[data-text]').forEach(x=>x.textContent=wd(x.dataset.text));
 all('[data-icon]').forEach(x=>x.innerHTML=icon(x.dataset.icon));
 all('[data-title]').forEach(x=>{x.title=wd(x.dataset.title);x.setAttribute('aria-label',x.title)});
 all('[data-studio]').forEach(x=>x.href='oyunlar.html?lang='+(en?'en':'tr'));
 $('play').lastElementChild.textContent=wd(completed()?'again':highest()?'go':'play');
 document.querySelector('[data-action=language]').setAttribute('aria-label',T('Dil seç','Select language'));
 updateFull();updateSound();
}
$('track').innerHTML='<b></b>'.repeat(10);
function render(t){
 let portrait=innerHeight>=innerWidth;
 const hand=touch?Math.min(84,innerHeight*.15)+9:0;
 const pad=touch&&!portrait&&innerWidth/innerHeight<2.57?Math.max(24,Math.min(49,hand*.53)):0;
 Valley.render({mirror,overview,state:scene,t,index:idx,reduced:prefs.reduced,top:portrait?innerHeight*.14:0,bottom:portrait?innerHeight*.13:pad,flash,won:scene?.won})
}
function button(action,text,symbol='',hot=false){
 return '<button class="slab'+(hot?' hot':'')+'" data-action="'+action+'">'+(symbol?icon(symbol):'')+text+'</button>'
}
const row=(...items)=>'<div class="row">'+items.join('')+'</div>';
const info=(sym,title,desc)=>'<div class="info">'+icon(sym)+'<p><strong>'+title+'</strong><br>'+desc+'</p></div>';
const percent=n=>Math.round(100*prefs[n]);
function setting(n){return '<label class="setting">'+wd(n)+'<input type="range" aria-label="'+wd(n)+'" data-setting="'+n+'" min="0" max="100" value="'+percent(n)+'"><output>'+percent(n)+'</output></label>'}
function toggle(n,title){return '<label class="line">'+title+'<input type="checkbox" data-setting="'+n+'" '+(prefs[n]?'checked':'')+'></label>'}
const num=n=>(n/60).toFixed(2)+' s';
function clearInput(){held.clear();pointers.clear();taps.clear();all('.held').forEach(x=>x.classList.remove('held'));lag=0}
function sub(view,title,content,tag='ERASHU ARCADE'){
 clearInput();back=panel;panel=view;
 $('eyebrow').textContent=tag;$('dialogTitle').textContent=title;$('panelBody').innerHTML=content;
 $('consent').hidden=view!=='settings';
 $('close').hidden=view==='win'||view==='end';
 if(!dialog.open)dialog.showModal();
 document.querySelector('.panel').scrollTop=0;
 const b=dialog.querySelector('.hot,.tile.now,.chosen');
 if(b)b.focus({preventScroll:true});else $('close').focus({preventScroll:true});
 openAt=performance.now()
}
function dismiss(){
 panel='';back='';if(dialog.open)dialog.close();clearInput();last=0;document.activeElement?.blur()
}
function closeTop(){
 if(panel==='win'||panel==='end')return;
 if(panel==='language'&&back==='settings')settings();
 else if(panel==='levels'&&scene?.won)winPanel();
 else if(panel==='switch')pick();
 else if(scene&&!scene.won&&(panel==='settings'||panel==='levels'||panel==='help'))pauseMenu();
 else dismiss()
}
function pick(){
 let s='<div class="levels">';
 for(let j=0;j<levels.length;j++){
  const done=!!records[j]?.clear,locked=j>highest(),gm=records[j]?.gem;
  const label=fmt(j+1)+' '+name(j)+(locked?' • '+T('Kilitli','Locked'):done?' • '+num(records[j].best)+(gm?' • '+wd('gem'):''):'');
  s+='<button title="'+label+'" aria-label="'+label+'" class="tile '+(done?'done ':'')+(j===progress()?'now':'')+'" '+(locked?'disabled':'')+' data-action="select" data-idx="'+j+'">'+(locked?icon('lock'):'<b>'+fmt(j+1)+'</b>'+(gm?icon('gem'):done?icon('check'):''))+'</button>'
 }
 s+='</div>'+row('<span>'+records.filter(v=>v?.clear).length+' / '+levels.length+' '+T('tamamlandı','cleared')+'</span>','<span class="gemCount">'+icon('gem')+' '+lamp()+' / '+levels.length+'</span>');
 if(!completed())s+='<p class="small">'+T('Sıradaki bölüm','Up next')+' · '+name(highest())+'</p>';
 if(unlocked()&&(!scene||scene.won))s+=button('dimension',mirror?T('Vadiye dön','Return to the valley'):T('Ayna Evreni','Mirror World'),'gem',true);
 if(!unlocked()&&highest()>1)s+='<p class="small">'+T('Bütün kristalleri topla ve gizli evreni aç.','Collect all the shards to unlock a secret world.')+'</p>';
 sub('levels',mirror?T('Ayna Evreni','Mirror World'):wd('levels'),s)
}
function help(){
 sub('help',wd('help'),
 info('right',T('Geçide ulaş','Reach the portal'),touch?T('Sol elinle yürü, sağ elinle zıpla. Yükseğe çıkmak için zıplamayı basılı tut.','Move with your left thumb. Hold jump with your right for a higher leap.'):T('A ve D ya da yön tuşlarıyla ilerle. Yükseğe zıplamak için boşluk tuşunu basılı tut.','Use A/D or the arrow keys. Hold Space for a higher jump.'))+
 info('timer',T('10 saniye, bir kopya','10 seconds, one echo'),T('İlk hareketinle sayaç başlar. Süre dolduğunda başa dönersin. Kopyan aynı hareketleri tekrarlar.','Your first move starts the clock. After ten seconds you return to the start and your echo repeats your moves.'))+
 info('rewind',T('Kendinle takım ol','Team up with yourself'),T('Düğmede durup geri sar. Kopyan orada beklerken sen kapıdan geç.','Stand on a switch and rewind. Your echo stays there while you pass the gate.')+(touch?'':T(' R geri sarar, Z son kopyanı siler.',' R rewinds, Z removes your last echo.')))+
 info('gem',T('Fazladan bir hedef','An extra challenge'),T('12 kristali de toplayabilir misin? Düşersen kopyaların ve kristalin korunur.','Can you collect all 12? Falling preserves your echoes and the shard.'))+
 button(scene?'toPause':'play',scene?T('Geri','Back'):wd(highest()?'go':'play'),'play',true))
}
function settings(){
 sub('settings',wd('settings'),
 setting('music')+setting('sfx')+toggle('muted',T('Tüm sesleri kapat','Mute all audio'))+toggle('reduced',T('Işık ve hareketi azalt','Reduce motion and flashes'))+
 toggle('controls',T('Dokunmatik kontroller','Touch controls'))+
 row(button('language',en?'English':'Türkçe','globe'),button('full',wd(document.fullscreenElement?'leave':'full'),'fullscreen'))+
 '<p class="small">'+T('Bölüm ilerlemen ve ayarların bu tarayıcıda saklanır.','Your progress and settings are saved in this browser.')+'</p>');
 const fs=dialog.querySelector('[data-action=full]');fs.hidden=!(document.fullscreenEnabled||document.webkitFullscreenEnabled);
 const control=dialog.querySelector('[data-setting=controls]');control.checked=touch;
 if(matchMedia('(pointer:coarse)').matches)control.closest('label').hidden=true
}
function language(){
 sub('language',T('Dil seç','Language'),button('tr','Türkçe',en?'':'check',!en)+button('en','English',en?'check':'',en))
}
function tip(){
 const current=scene.level,extra=mirror?T('Ayna Evreni’nde kristali almadan geçit açılmaz.','In Mirror World you must collect the shard to unlock the portal.'):!scene.shard?T('Kristali almadan da geçidi kullanabilirsin.','You can use the portal without the shard.'):'';
 sub('tip',name(idx),'<p>'+(en?current.hintEn:current.hint)+'</p><p class="small">'+extra+'</p>'+button('resume',wd('resume'),'play',true),wd('hint')+'   /   '+fmt(idx+1))
}
function pauseMenu(){
 if(!scene||scene.won)return;
 sub('pause',T('Oyun duraklatıldı','Game paused'),
 button('resume',wd('resume'),'play',true)+
 row(button('tip',wd('hint'),'hint'),button('settings',wd('settings'),'settings'))+
 row(button('levels',wd('levels'),'grid'),button('help',wd('help'),'pad'))+
 button('restart',T('Baştan başla','Restart level'),'restart')+button('home',wd('home'),'home'),fmt(idx+1)+'    /    '+name(idx))
}
function winPanel(){
 const end=idx===levels.length-1;
 let msg=scene.shard?T('Zaman kristalini aldın.','Time shard collected.'):T('Bir dahaki turda kristali de alabilirsin.','Try taking the shard on your next run.');
 if(end)msg=lamp()===levels.length?T('12 kristalin ışığıyla zaman yeniden akıyor. Vadiyi kurtardın!','All 12 shards are shining. Time flows again. You saved the valley!'):T('Geçitler birleşti. Vadiye zaman geri döndü.','The portals are linked. Time has returned to the valley.');
 const stat=(n,v)=>'<div><span>'+n+'</span><b>'+v+'</b></div>';
 if(mirror&&end)msg=T('Her iki evrende de 12 kristali buldun!','All 12 shards in both worlds are yours!');
 if(justUnlocked)msg=T('Ayna Evreni açıldı! Bu kez bölümler ters ve kristaller geçidin anahtarı.','Mirror World unlocked! Each room is reversed. Shards now unlock the portals.');
 sub(end?'end':'win',justUnlocked?T('Ayna Evreni','Mirror World'):end?T('Zaman yeniden akıyor','Time flows again'):T('Geçit açıldı!','Portal cleared!'),
 '<p class="winNote">'+msg+'</p><div class="result">'+stat(wd('time'),num(elapsed))+stat(wd('copy'),scene.loops)+stat(wd('gem'),end?lamp()+' / '+levels.length:scene.shard?'1 / 1':'0 / 1')+'</div>'+
 '<p class="small">'+T('En iyi süre','Best time')+' · '+num(records[idx].best)+(saved?'':' · '+T('Kayıt yapılamadı','Unable to save'))+'</p>'+(window.ArcadePlayer?.receipt(en)||'')+
 (justUnlocked?button('dimension',T('Ayna Evreni’ne gir','Enter Mirror World'),'gem',true):'')+
 (end?button('levels',wd('levels'),'grid',!justUnlocked):button('next',wd('next'),'right',!justUnlocked))+
 row(button('restart',wd('again'),'restart'),button('home',wd('home'),'home')),fmt(idx+1)+'    /    '+name(idx))
}
function home(){
 dismiss();scene=null;active=false;flash=0;delay=0;winAt=0;
 $('home').hidden=false;$('ingame').hidden=true;document.body.classList.add('home');localise()
}
function go(n){
 if(!Number.isInteger(n)||n<0||n>highest())return;
 window.ArcadePlayer?.start('zaman-kapak');
 Valley.clearEffects();
 dismiss();idx=n;scene=EchoEngine.create(n,mirror);justUnlocked=false;elapsed=0;deathCount=0;flash=.4;active=false;stageTime=0;delay=0;winAt=0;
 $('home').hidden=true;$('ingame').hidden=false;document.body.classList.remove('home');
 $('notice').textContent='';toastUntil=0;
 checkpoint(idx);write();setHud();audio.play('start')
}
function toast(msg,life=1.2){$('notice').textContent=msg;toastUntil=stageTime+life}
function guide(){
 if(scene.won||toastUntil>stageTime)return '';

 if(mirror){
  if(scene.hero.x<scene.level.exit.x+28&&scene.hero.x>scene.level.exit.x-28&&!scene.shard)return T('Önce kristali al.','Collect the shard first.');
  if(!active&&scene.loops===0)return T('Ayna Evreni · Geçidi kristalle aç.','Mirror World · The shard unlocks the portal.');
  return ''
 }
 if(idx===0){
  if(scene.loops&&!active)return T('Kopyan aynı yolu izleyecek. Şimdi geçide ulaş.','Your echo will follow your path. Head to the portal.');
  if(!active)return touch?T('Sağa ilerle. Yüksek atlamak için ↑ tuşunu basılı tut.','Go right. Hold ↑ to jump higher.'):T('← → ile ilerle. Yükseğe zıplamak için boşluk tuşunu basılı tut.','Use ← → to move. Hold Space to jump higher.');
  if(scene.hero.x<165&&scene.hero.grounded&&scene.hero.y>232&&stageTime>1.3)return T('Basamağın hemen önünde zıpla.','Jump just before the step.');
  if(scene.shard&&scene.hero.x<320)return T('Son basamağa zıpla.','Jump up the last step.');
  if(scene.hero.x>=165&&scene.hero.x<320)return T('Kristali al, sonra geçide ulaş.','Take the shard and head to the portal.');
  if(scene.hero.x>=320)return T('Işıklı geçide doğru koş!','Run into the glowing portal!');
 }
 if(idx===1){
  if(!scene.loops)return scene.level.plates[0].active?(touch?T('Burada dur. “Geri sar” düğmesine dokun.','Stand here and tap Rewind.'):T('Burada dur ve R ile geri sar.','Stay here and press R to rewind.')):T('Önce soldaki düğmeye bas.','Step on the switch to the left.');
  if(!active||scene.tick<130)return T('Şimdi sağa koş. Kopyan yolu açacak.','Now run right. Your echo will open the gate.');
 }
 if(!active&&scene.loops===0&&idx<6)return [null,null,T('Düğmede geri sar. Dikenlerin üzerinden atla.','Rewind on the switch. Jump over the spikes.'),T('İki düğme, iki kopya.','Two switches. Two echoes.'),T('Hareketli taşla karşıya geç.','Ride the moving stone across.'),T('İlk kopyan ikinciye yol açsın.','Let your first echo help the second.')][idx];
 if(!active&&!scene.loops&&idx>=6)return T('Takılırsan ampule dokun.','Tap the light bulb for a hint.');
 return ''
}
function setHud(){
 $('levelId').textContent=(mirror?T('AYNA','MIRROR'):wd('level').toUpperCase())+' '+fmt(idx+1)+' / '+levels.length;
 $('levelName').textContent=name(idx);$('levelName').parentElement.setAttribute('aria-label',name(idx)+' · '+wd('pause'));
 $('countWrap').title=wd('copy');$('gem').title=wd('gem');
 all('[data-action=undo]').forEach(b=>b.disabled=!scene.loops);
 updateHud()
}
function updateHud(){
 const n=Math.max(0,(600-scene.tick)/60),t=n.toFixed(2);
 if($('seconds').textContent!==t)$('seconds').textContent=t;
 $('clock').classList.toggle('ending',n<=3);
 let a=$('track').children;for(let j=0;j<10;j++)a[j].classList.toggle('off',j>=Math.ceil(n));
 if($('count').textContent!==String(scene.loops))$('count').textContent=String(scene.loops);
 $('gem').classList.toggle('has',scene.shard);
 if(stageTime>=toastUntil&&$('notice').textContent)$('notice').textContent='';
 const g=guide();
 if($('guide').textContent!==g)$('guide').textContent=g
}
function particles(x,y,kind,count){
 if(!prefs.reduced)Valley.burst(x,y,kind,count,levelTime)
}
function event(ev,from){
 if(ev==='release'||ev==='plate'||ev==='jump'||ev==='land'){
  audio.play(ev);
  if(ev==='jump')particles(from.x,from.y,'jump',4);
  if(ev==='land')particles(scene.hero.x,scene.hero.y,'land',8);
  return
 }
 if(ev==='shard'){audio.play('shard');particles(scene.level.shard.x,scene.level.shard.y,'shard',22);return}
 if(ev==='win'){
  window.ArcadePlayer?.finish(true);
  const was=unlocked();checkpoint(idx===levels.length-1?0:Math.max(highest(),idx+1));
  let prior=records[idx];records[idx]={clear:true,gem:!!(prior?.gem||scene.shard),best:Math.min(elapsed,prior?.best||Infinity)};
  justUnlocked=!was&&unlocked();write();audio.play(idx===levels.length-1?'finish':'win');
  particles(from.x,from.y-16,'win',70);clearInput();winAt=stageTime+.69;active=false;flash=.97;return
 }
 const death=ev==='death';if(death)deathCount++;
 clearInput();delay=stageTime+(death?.31:.16);flash=death?.15:.62;active=false;
 audio.play(death?'death':ev==='undo'?'undo':'rewind');
 particles(from.x,from.y-10,ev,28);
 const msg=death?T('Tekrar dene','Try again'):ev==='limit'?T('24 kopya doldu. Geri al ile sonuncuyu sil.','Echo limit. Undo the last echo.'):ev==='undo'?T('Son kopya silindi','Last echo removed'):T('Kopya hazır','Echo ready')+'  × '+scene.loops;
 toast(msg,death?.65:.93);setHud()
}
function special(kind){
 if(!scene||scene.won||panel||!scene[kind]||kind==='undo'&&!scene.loops)return;
 const f={...scene.hero};for(let e of scene[kind]())event(e,f);updateHud()
}
const mapKey={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',KeyA:'left',KeyD:'right',KeyW:'jump',Space:'jump'};
function input(){
 const down=new Set([...Array.from(held,x=>mapKey[x]),...pointers.values(),...taps]);taps.clear();
 return {left:down.has('left'),right:down.has('right'),jump:down.has('jump')}
}
function tick(){
 stageTime+=1/60;
 if(scene.won){
  if(winAt&&stageTime>=winAt){winAt=0;winPanel()}return;
 }
 if(stageTime<delay)return;
 const keys=input();
 if(keys.left||keys.right||keys.jump)active=true;
 if(!active)return;
 const h=scene.hero,f={x:h.x,y:h.y};
 elapsed++;let events=scene.step(keys);
 for(const e of events)event(e,f);
 if(scene.tick>=420&&scene.tick%60===0&&!scene.won)audio.play('tick');
 if(h.grounded&&Math.abs(h.vx)>1.8&&scene.tick%6===0)particles(h.x,h.y,'dust',1)
}
let drawn=0,redraw=true;
function frame(now){
 const dt=Math.max(0,Math.min(.13,(now-(last||now))/1000));last=now;
 if(!document.hidden&&!panel){
  levelTime+=dt;flash=Math.max(0,flash-dt*2.42);
  if(scene){
   lag+=dt;while(lag+1e-10>=1/60&&!panel){lag-=1/60;tick()}
   if(!panel)updateHud()
  }
 }
 const spacing=scene?0:prefs.reduced?140:1000/38;
 if((!panel&&!document.hidden&&now-drawn>=spacing)||redraw){
  render(levelTime);drawn=now;redraw=false
 }
 requestAnimationFrame(frame)
}
function switchControl(value){
 touch=value;document.body.classList.toggle('touch',value);clearInput();redraw=true
}
async function toggleFull(){
 try{
  if(document.fullscreenElement||document.webkitFullscreenElement){
   const exit=document.exitFullscreen||document.webkitExitFullscreen;if(exit)await exit.call(document)
  }else{
   const r=document.documentElement,full=r.requestFullscreen||r.webkitRequestFullscreen;
   if(full)await full.call(r)
  }
 }catch{if(scene)toast(T('Tarayıcı tam ekrana izin vermedi.','Fullscreen unavailable.'))}
 updateFull();if(panel==='settings')settings()
}
const showControls=new Set(['left','right','jump']);
function chooseLang(l){
 const inSettings=back==='settings';
 en=l==='en';write();localise();
 try{let url=new URL(location.href);url.searchParams.set('lang',l);history.replaceState(null,'',url)}catch{}
 if(scene)setHud();redraw=true;
 if(inSettings)settings();else dismiss()
}
function act(action,el){
 if(!action)return;
 if(action!=='sound'&&action!=='rewind'&&action!=='undo')audio.play('click');
 switch(action){
  case 'dimension':if(unlocked()){mirror=!mirror;records=mirror?reflections:normal;write();home();pick()}break;
  case 'play':go(completed()?0:progress());break;
  case 'close':closeTop();break;
  case 'zoom':overview=!overview;el.innerHTML=icon(overview?'fullscreen':'shrink');el.title=wd(overview?'focus':'zoom');el.setAttribute('aria-label',el.title);break;
  case 'pause':case 'toPause':pauseMenu();break;
  case 'restart':go(idx);break;
  case 'next':go(idx+1);break;
  case 'home':home();break;
  case 'resume':dismiss();break;
  case 'rewind':case 'undo':special(action);break;
  case 'sound':prefs.muted=!prefs.muted;updateSound();write();audio.play('click');break;
  case 'settings':settings();break;
  case 'levels':pick();break;
  case 'language':language();break;
  case 'tr':case 'en':chooseLang(action);break;
  case 'tip':tip();break;
  case 'help':help();break;
  case 'full':toggleFull();break;
  case 'select':{
   const level=Number(el.dataset.idx);
   if(!scene||scene.won||elapsed===0){go(level);break}
   sub('switch',name(level),'<p>'+T('Geçerli denemendeki kopyalar silinecek. Tamamladığın bölümler korunur.','This run’s echoes will be lost. Cleared levels stay saved.')+'</p>'+button('confirm',wd('play'),'play',true)+button('levels',wd('levels'),'grid'));
   dialog.querySelector('[data-action=confirm]').dataset.idx=level;break;
  }
  case 'confirm':go(Number(el.dataset.idx));break;
 }
 redraw=true
}
function armAudio(){audio.unlock()}
document.addEventListener('pointerdown',ev=>{
 if(ev.pointerType==='touch'&&!touch)switchControl(true);
 const el=ev.target.closest('[data-hold],[data-action=keyjump],[data-action=keyleft]');
 if(!el||!scene||panel||scene.won||ev.button!==0)return;
 let k=el.dataset.hold||(el.dataset.action==='keyjump'?'jump':ev.clientX-el.getBoundingClientRect().left<el.clientWidth/2?'left':'right');
 if(!showControls.has(k))return;
 ev.preventDefault();armAudio();pointers.set(ev.pointerId,k);taps.add(k);
 el.classList.add('held');el.setPointerCapture(ev.pointerId)
});
document.addEventListener('pointermove',ev=>{
 const k=pointers.get(ev.pointerId);
 if(k!=='left'&&k!=='right')return;
 const dest=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('[data-hold]'),v=dest?.dataset.hold;
 if(v&&v!==k&&v!=='jump'){
  ev.target.closest('[data-hold]')?.classList.remove('held');
  for(let b of all('[data-hold]'))if(b.dataset.hold!=='jump')b.classList.toggle('held',b===dest);
  pointers.set(ev.pointerId,v);
 }
});
function releasePointer(ev){
 if(!pointers.has(ev.pointerId))return;
 pointers.delete(ev.pointerId);
 const down=new Set(pointers.values());
 all('.held').forEach(x=>{if(!down.has(x.dataset.hold))x.classList.remove('held')})
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(ev,releasePointer);
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-action]');
 if(!el||el.disabled)return;
 armAudio();act(el.dataset.action,el);
});
document.addEventListener('input',ev=>{
 let n=ev.target.dataset.setting;if(!n)return;
 let val=ev.target.type==='checkbox'?ev.target.checked:+ev.target.value/100;
 if(n==='controls'){switchControl(val);return}
 prefs[n]=val;
 if(ev.target.type==='range')ev.target.nextElementSibling.textContent=percent(n);
 updateSound();armAudio();write();redraw=true
});
dialog.addEventListener('cancel',e=>{e.preventDefault();closeTop()});
dialog.addEventListener('click',e=>{
 if(e.target===dialog){let b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeTop()}
});
document.addEventListener('keydown',ev=>{
 if(ev.altKey||ev.metaKey||ev.ctrlKey||document.querySelector('dialog[open]:not(#dialog)'))return;
 if(!ev.repeat)armAudio();let key=ev.code;
 if(panel)return;
 if(key==='KeyM'&&!ev.repeat){act('sound');return}
 if(key==='KeyF'&&!ev.repeat){act('full');return}
 if(!scene){
  if(['Enter','Space'].includes(key)&&!ev.repeat&&ev.target===document.body){ev.preventDefault();act('play')}
  return
 }
 if(scene.won)return;
 if(mapKey[key]){
  ev.preventDefault();if(!ev.repeat){held.add(key);taps.add(mapKey[key])}return
 }
 if(ev.repeat)return;
 if(['Escape','KeyP'].includes(key)){ev.preventDefault();pauseMenu()}
 if(key==='KeyR')special('rewind');
 if(key==='KeyZ')special('undo');
 if(key==='KeyH'||key==='KeyI')tip();
});
document.addEventListener('keyup',ev=>held.delete(ev.code));
function lose(){
 clearInput();if(scene&&!scene.won&&!panel)pauseMenu();
}
addEventListener('blur',lose);
document.addEventListener('visibilitychange',()=>{if(document.hidden)lose();last=0;audio.suspend(document.hidden)});
addEventListener('pagehide',()=>{lose();audio.suspend(true)});
addEventListener('pageshow',()=>{audio.suspend(false);last=0;redraw=true});
addEventListener('resize',()=>{redraw=true});
document.addEventListener('fullscreenchange',updateFull);document.addEventListener('webkitfullscreenchange',updateFull);
document.addEventListener('contextmenu',e=>{if(scene&&!panel)e.preventDefault()});
Valley.sky.addEventListener('load',()=>{redraw=true});
localise();requestAnimationFrame(frame);
})();
