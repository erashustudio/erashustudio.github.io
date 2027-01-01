(()=>{
'use strict';
const $=s=>document.querySelector(s), qs=new URLSearchParams(location.search);
const vault={};
function get(k,f){try{const s=localStorage.getItem('ea2.'+k);if(s!==null)return JSON.parse(s)}catch{}return vault[k]??f}
function set(k,v){vault[k]=v;try{localStorage.setItem('ea2.'+k,JSON.stringify(v))}catch{}}
let en=qs.has('lang')?qs.get('lang')==='en':get('en',false),T=(tr,english)=>en?english:tr,L=q=>T(...q);
document.documentElement.lang=en?'en':'tr';
const favorites=get('favorites',[]),prefs=get('volume',null);
const level=(v,fallback)=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):fallback;
const games=new Map(), fav=new Set(Array.isArray(favorites)?favorites:[]);
const audioPrefs={music:level(prefs?.music,.45),sound:level(prefs?.sound,.6),mute:prefs?.mute===true};
function bestScore(id){const score=get('top.'+id,null);return Number.isFinite(score)?score:null}
window.Arcade={register(game){games.set(game.id,game)}};
const icons={
 copy:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M5 16H4q-2 0-2-2V5q0-3 3-3h9q2 0 2 2v1"/>',
 play:'<path d="M6 4.6v14.8c0 1.3 1 1.8 2 1.2l12-7.4c.9-.6.9-1.8 0-2.4L8 3.4c-1-.6-2 0-2 1.2Z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M6 5h3v14H6zM15 5h3v14h-3z" fill="currentColor"/>',
 gear:'<path d="M10 2h4l.8 2.8 2 .9 2.7-1.1 2 3.5-2.2 2v3.8l2.2 2-2 3.5-2.7-1.1-2 .9L14 22h-4l-.8-2.8-2-.9-2.7 1.1-2-3.5 2.2-2v-3.8l-2.2-2 2-3.5 2.7 1.1 2-.9Z"/><circle cx="12" cy="12" r="3.2"/>',
 heart:'<path d="M20.1 5.8a5.4 5.4 0 0 0-7.6 0l-.5.6-.6-.6a5.4 5.4 0 0 0-7.6 7.7L12 21l8.1-7.5a5.4 5.4 0 0 0 0-7.7Z"/>',
 people:'<circle cx="9" cy="8" r="3.6"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1m0-15a3 3 0 0 1 0 6m3 4q3 1 3 5"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/><path d="M3 12h18"/>',
 left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
 arrow:'<path d="M20 12H4m7-7-7 7 7 7"/>',ext:'<path d="M5 19 19 5H7m12 0v12"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6"/>',
 full:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5"/>',restart:'<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>',
 cup:'<path d="M6 3h12v5q0 8-6 8T6 8ZM6 5H2q0 6 5 6m11-6h4q0 6-5 6m-5 5v5m-5 0h10"/>',
 random:'<path d="M3 6h3c5 0 6 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 3-2m6-8q1-2 3-2h3m-3-3 3 3-3 3"/>',
 star:'<path fill="currentColor" stroke="none" d="M12 0q1 11 12 12-11 1-12 12Q11 13 0 12 11 11 12 0"/>'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
function label(el,name,text){el.innerHTML=icon(name);el.setAttribute('aria-label',text);el.title=text}
const escape=s=>String(s??'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
let ac,bus,noise,song,musicId='',lastSfx={};
function unlock(){try{
 if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();bus=ac.createGain();bus.connect(ac.destination);noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.45),ac.sampleRate);
 const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1}
 if(ac.state==='suspended')ac.resume().catch(()=>{});volume()
}catch{}}
function volume(){
 if(bus)bus.gain.setTargetAtTime(audioPrefs.mute?0:audioPrefs.sound*.54,ac.currentTime,.02);
 if(song){song.volume=audioPrefs.music*.88;song.muted=audioPrefs.mute||!audioPrefs.music}
 label($('#mute'),audioPrefs.mute?'mute':'sound',audioPrefs.mute?T('Sesi aç','Unmute'):T('Sesi kapat','Mute'))
}
function playTrack(id){
 if(audioPrefs.mute||!audioPrefs.music||navigator.onLine===false){song?.pause();return}
 if(id!==musicId){stopTrack();const theme={kart:'asfalt',platform:'kovan',sabotaj:'lonca',gece:'resif',kale:'hisar'}[id]||id;song=new Audio(theme+'.mp3');song.loop=true;musicId=id}
 volume();song.play().catch(()=>{})
}
function stopTrack(){if(song){song.pause();song.removeAttribute('src');song.load();song=null;musicId=''}}
const sounds={tap:[480,295,.06],pop:[390,730,.105],hit:[186,53,.13,'triangle',.2],boom:[124,32,.34,'sine',.38],score:[465,895,.21],coin:[898,1320,.125],win:[338,1024,.48],fail:[340,83,.45,'triangle'],step:[120,65,.055,'sine',.16],jump:[233,644,.16],swish:[500,130,.18,'noise',.18],laser:[775,160,.107,'triangle'],bell:[908,900,.37],bounce:[214,441,.13],splash:[448,121,.29,'noise',.35],slide:[330,128,.22,'noise',.24],boost:[87,313,.26,'triangle',.27],card:[780,298,.13,'noise',.3],click:[980,503,.034],alert:[536,460,.17,'triangle']};
function sfx(name,pitch=1){
 if(!ac||audioPrefs.mute||!audioPrefs.sound||document.hidden)return;
 let t=ac.currentTime;if(t-(lastSfx[name]??-2)<.052)return;lastSfx[name]=t;pitch=Math.max(.4,Math.min(2.2,pitch||1));
 let [lo,hi,d,w='sine',n]=sounds[name]||sounds.tap;
 function envelope(v,src){let env=ac.createGain();env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(v,t+.009);env.gain.exponentialRampToValueAtTime(.0001,t+d);src.connect(env);env.connect(bus)}
 if(w!=='noise'){let osc=ac.createOscillator();osc.type=w;osc.frequency.setValueAtTime(lo*pitch,t);osc.frequency.exponentialRampToValueAtTime(hi*pitch,t+d*.85);envelope(lo>700?.15:.25,osc);osc.start(t);osc.stop(t+d)}
 if(n){let src=ac.createBufferSource(),f=ac.createBiquadFilter();src.buffer=noise;f.type='lowpass';f.frequency.setValueAtTime(lo*4*pitch,t);f.frequency.exponentialRampToValueAtTime(hi*2*pitch,t+d);src.connect(f);envelope(n,f);src.start(t);src.stop(t+d)}
}
let selected=null,mode=0,instance=null,state='home',feature=0,filter='all',scrollYHome=0,previous=null,current=[];
const panel=$('#panel'),page=$('#page'),stage=$('#cabinet'),library=$('#library'),canvas=$('#surface'),ctx=canvas.getContext('2d',{alpha:false}),held=new Set(),contacts=new Map();
const order=['kart','platform','gece','kale','sabotaj','kupa','tezgah','resif','okcu','asfalt','kovan','lonca','ray','prizma','hisar','zaman-kapak'];
const onlineGame=g=>!!(g?.duo||g?.onlineOnly||g?.id==='sabotaj');
const groupSize=g=>g.id==='platform'?'2–8':g.id==='sabotaj'?'4–8':'2';
const gallery=()=>order.map(i=>games.get(i)).filter(Boolean);
const featureIds=()=>['kart','platform','gece','kale','sabotaj'].filter(i=>games.has(i));
const old=id=>id==='zaman-kapak';
const path=id=>old(id)?'index.html?lang='+(en?'en':'tr'):'oyunlar.html'+(id?'?game='+id+(en?'&lang=en':''):(en?'?lang=en':''));
const linkStudio=()=>location.protocol==='file:'?'https://erashustudio.com/'+(en?'en.html':''):'../'+(en?'en':'index')+'.html';
const uName=()=>T('Oyun salonu','Arcade');
function socialLink(){
 const social=$('#social-link');
 social.href='sosyal.html?lang='+(en?'en':'tr');
 if(navigator.onLine===false){
  social.querySelector('strong').textContent=T('Çevrimdışı oyunlar','Offline games');
  social.querySelector('small').textContent=T('Son Tren ve Karanlık Koridor','Last Train and Dark Corridor');
  social.querySelector('b span').textContent=T('Oyunları aç','Open games');
  return
 }
 social.querySelector('strong').textContent=T('Arkadaş odaları','Friend rooms');
 social.querySelector('small').textContent=T('SHU Party ve 5 oyun daha aynı odada.','Play SHU Party and 5 more games in one room.');
 social.querySelector('b span').textContent=T('Lobiye gir','Open lobby');
}
window.addEventListener('online',socialLink);
window.addEventListener('offline',socialLink);
function mainHeader(){
 document.documentElement.lang=en?'en':'tr';
 document.title='Erashu Arcade • '+uName();
 socialLink();
 const description=T('Erashu Arcade’de ücretsiz oyna. Arkadaşlarınla özel oda kur, SHU Party’den SHU Royale’e aynı odada geç veya tek kişilik oyunlara çevrimdışı devam et.',
   'Play for free on Erashu Arcade. Invite friends to a private room, switch from SHU Party to SHU Royale together, or keep playing solo games offline.');
 $('meta[name="description"]').content=$('meta[property="og:description"]').content=description;
 $('meta[property="og:title"]').content=document.title;
 $('#studio').innerHTML='Erashu Studio '+icon('ext');$('#studio').href=linkStudio();$('#back').innerHTML=icon('arrow')+' Erashu Studio';$('#back').href=linkStudio();
 $('#brand').href=path();$('#language').innerHTML=icon('globe')+(en?'EN':'TR');$('#language').title=T('Switch to English','Türkçeye geç');
 label($('#options'),'gear',T('Ses ayarları','Sound settings'));label($('#exit'),'arrow',uName());label($('#pause'),'pause',T('Duraklat','Pause'));label($('#expand'),'full',T('Tam ekran','Fullscreen'));
 $('#expand').hidden=!document.documentElement.requestFullscreen;volume();
 $('#turn').textContent=orientationPrompt();
 renderFeature();renderTiles()
}
function orientationPrompt(){return selected&&selected.w<selected.h?T('Daha büyük görüntü için telefonu dik tut.','Turn upright for a larger view.'):T('Daha büyük görüntü için telefonu yatay tut.','Turn sideways for a larger view.')}
const favBtn=g=>'<button data-heart="'+g.id+'" aria-pressed="'+fav.has(g.id)+'" class="heart ico" aria-label="'+L(g.title)+' · '+T('Favoriler','Favorites')+'">'+icon('heart')+'</button>';
function renderFeature(){
 let a=featureIds();if(!a.length)return;feature=(feature+a.length)%a.length;
 const game=games.get(a[feature]),parts=L(game.title).toLocaleUpperCase(en?'en':'tr').split(' ');
 const featured=$('#spot');featured.dataset.name=game.id;featured.style.setProperty('--tint',game.accent);
 featured.innerHTML='<img id="featured-art" src="'+game.id+'.webp" alt="" fetchpriority="high"><div class="hero-copy"><span class="flag">'+icon('star')+T('ÖNE ÇIKAN','SPOTLIGHT')+'</span><h2 id="feature-title">'+parts.shift()+' <span>'+parts.join(' ')+'</span></h2><p>'+escape(L(game.pitch))+'</p><div class="hero-cta"><a class="primary" href="'+path(game.id)+'" data-open="'+game.id+'">'+icon('play')+T('Hemen oyna','Play now')+'</a>'+favBtn(game)+'</div></div><div class="pager"><button data-dir="-1" aria-label="'+T('Önceki','Previous')+'">'+icon('left')+'</button>'+a.map((id,i)=>'<button class="dot" aria-label="'+L(games.get(id).title)+'" data-at="'+i+'" aria-pressed="'+(feature===i)+'"></button>').join('')+'<button data-dir="1" aria-label="'+T('Sonraki','Next')+'">'+icon('right')+'</button></div>'
}
function renderTiles(){
 const all=gallery(),filters=[['all','grid',T('Tümü','All')],['duo','people',T('Çok oyunculu','Multiplayer')],['fav','heart',T('Favoriler','Favorites')]];
 current=all.filter(g=>filter==='all'||(filter==='duo'?onlineGame(g):fav.has(g.id)));
 $('h1').innerHTML=T('Oyunlar','Games')+' <span>'+current.length+'</span>';
 $('#filter').innerHTML=filters.map(([v,i,n])=>'<button data-filter="'+v+'" aria-pressed="'+(filter===v)+'">'+icon(i)+n+'</button>').join('')+'<button class="roll ico" id="roll" title="'+T('Rastgele oyna','Surprise me')+'" aria-label="'+T('Rastgele oyna','Surprise me')+'">'+icon('random')+'</button>';
 $('#tiles').innerHTML=current.map(g=>'<article class="tile"><a href="'+path(g.id)+'" data-open="'+g.id+'"><div class="art"><img src="'+g.id+'.webp" alt="" loading="lazy">'+(onlineGame(g)?'<span class="duo">'+icon('people')+groupSize(g)+T(' KİŞİ','P')+(location.protocol==='file:'?'':' · ONLINE')+'</span>':'')+'<div class="hoverplay">'+icon('play')+'</div></div><div class="legend"><div><h2>'+L(g.title)+'</h2><small>'+L(g.genre)+'</small></div>'+icon('right')+'</div></a>'+favBtn(g)+'</article>').join('')||'<div class="empty">'+icon('heart')+'<p>'+T('Sevdiğin oyunları kalbe dokunarak buraya ekle.','Tap a heart on a game to keep it here.')+'</p><button class="soft" data-filter="all">'+T('Oyunlara dön','Browse games')+'</button></div>'
}
function box(html,kind='compact'){
 page.innerHTML=html;panel.className=kind;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;(page.querySelector('.primary')||page.querySelector('button'))?.focus({preventScroll:true})
}
const closeBtn=()=>'<button class="ico close" data-do="back" aria-label="'+T('Kapat','Close')+'">'+icon('close')+'</button>';
const steps=()=>'<ol>'+selected.help.map(item=>'<li>'+escape(L(item))+'</li>').join('')+'</ol>';
const act=(key,i,s,primary=false)=>'<button class="'+(primary?'primary':'soft')+'" data-do="'+key+'">'+icon(i)+s+'</button>';
// Friends-only sessions use the same origin. Invitations contain the code, never a seat token.
let room=null,played=0,netResult=null,invite='',askingExit=false,waitAction=false,latestControl=0;
const supportsRooms=()=>location.protocol!=='file:'&&window.MatchRoom&&onlineGame(selected);
const validInvite=code=>/^[A-HJ-NP-Z2-9]{8}$/.test(code);
const cleanCode=v=>String(v).toUpperCase().replace(/[\s-]/g,'');
const paired=()=>room?.status?.online.every(Boolean);
function onlineDoor(g){
 if(!onlineGame(g)||location.protocol==='file:'||!window.MatchRoom)return '';
 return '<button class="net-door" data-do="online">'+icon('globe')+'<span>'+T('Çevrimiçi oyna','Play online')+'<small>'+groupSize(g)+T(' kişi · Arkadaşlarını davet et',' players · Invite friends')+'</small></span>'+icon('right')+'</button>'
}
function roomBox(title,body,closable=true){
 box((closable?closeBtn():'')+'<div class="copy"><span class="eyebrow">'+icon('globe')+L(selected.title)+'</span><h2 id="panel-title">'+title+'</h2>'+body+'</div>','netbox')
}
function roomMenu(code='',message=''){
 if(!supportsRooms())return;
 releaseRoom();state='lobby';
 const join=validInvite(code),group=['platform','sabotaj'].includes(selected.id),first=selected.id==='sabotaj'?4:2;
 const chooser=join?'':group?'<label class="room-choice">'+T('Odada kaç kişi olacaksınız?','How many players?')+'<select id="roomSize">'+Array.from({length:9-first},(_,i)=>'<option value="'+(i+first)+'">'+(i+first)+T(' kişi',' players')+'</option>').join('')+'</select></label>':selected.id==='kart'?'<label class="room-choice">'+T('Pist','Track')+'<select id="trackChoice">'+selected.modes.map((q,i)=>'<option value="'+i+'">'+L(q)+'</option>').join('')+'</select></label>':'';
 roomBox(join?T('Maça davetlisin','Match invitation'):T('Arkadaşlarla oyna','Play with friends'),
 (message?'<p class="problem" role="alert">'+escape(message)+'</p>':'')+
 '<p>'+T('Oda kodunu yalnızca birlikte oynayacağın kişilerle paylaş.','Only share your room code with the people you want to play with.')+'</p>'+chooser+
 (join?'':'<div class="actions">'+act('createRoom','people',T('Oda oluştur','Create room'),true)+'</div>')+
 '<label class="entry-label" for="roomNumber">'+(join?T('Davet kodun','Invite code'):T('veya bir odaya katıl','or join a room'))+'</label>'+
 '<div class="entry"><input id="roomNumber" type="text" aria-label="'+T('Oda kodu','Room code')+'" autocapitalize="characters" spellcheck="false" autocomplete="off" placeholder="ABCD 2345" maxlength="12" value="'+(join?code:'')+'">'+act('joinRoom','play',T('Katıl','Join'),join)+'</div>'+
 '<p class="error-line" id="codeStatus" aria-live="polite"></p>'+
 '<details class="rules"><summary>'+T('Çevrimiçi nasıl oynanır?','How to play online')+'</summary>'+matchHelp()+'</details>'+
 '<small class="data-note">'+T('Bağlantı ve oyun hamleleri Cloudflare üzerinden iletilir. Sayfayı yenilersen maçtan ayrılırsın.','Connections and moves go via Cloudflare. Reloading the page ends your match.')+'</small>')
}
const matchHelp=()=>'<ol>'+(selected.onlineHelp||selected.help).map(q=>'<li>'+escape(L(q))+'</li>').join('')+'</ol>';
function joinEntered(){
 const code=cleanCode($('#roomNumber').value);
 if(!validInvite(code)){$('#codeStatus').textContent=T('Kodu kontrol et. 8 karakter kullan, I, O, 0 ve 1 yok.','Use 8 characters, excluding I, O, 0 and 1.');return}
 connectRoom(code)
}
function inviteURL(){return new URL(path(selected.id)+'#oda='+room.code,location.href).href}
async function shareRoom(kind){
 if(!room||!room.code)return;
 const url=inviteURL(),text=kind==='code'?room.code:url,feedback=$('#copied');
 try{
  if(kind==='share'&&navigator.share){await navigator.share({title:L(selected.title)+' · Erashu Arcade',url});return}
  await navigator.clipboard.writeText(text);
  feedback.textContent=T('Kopyalandı','Copied')
 }catch(e){
  if(e.name==='AbortError')return;
  const field=document.createElement('input');field.className='manual';field.value=text;field.readOnly=true;
  feedback.replaceChildren(field);field.focus();field.select()
 }
}
function waiting(m){
 const s=room.seat,mine=m.ready[s],both=m.online.every(Boolean),n=m.online.length;
 const suffix=selected.id==='kart'?' · '+L(selected.modes[m.track||0]):selected.id==='platform'&&n<8?' · '+(8-n)+T(' bot',' bots'):'';
 const labels=m.online.map((online,i)=>'<li class="'+(online?'joined':'')+'"><b>'+icon('people')+(n>2?(i+1)+' · ':'')+(i===s?T('Sen','You'):i===0&&n>2?T('Kurucu','Host'):n>2?T('Oyuncu','Player'):T('Arkadaşın','Friend'))+'</b><span>'+(online?m.ready[i]?T('Hazır','Ready'):T('Odada','Here'):T('Bekleniyor','Waiting'))+'</span></li>').join('');
 roomBox(T('Özel oda','Private room')+' · '+m.online.filter(Boolean).length+'/'+n+suffix,
 '<div class="code-box"><small>'+T('ODA KODU','ROOM CODE')+'</small><button id="roomCode" data-do="copyCode" title="'+T('Kodu kopyala','Copy code')+'">'+room.code.slice(0,4)+' '+room.code.slice(4)+icon('copy')+'</button></div>'+
 '<div class="invite-actions">'+act('copyLink','copy',T('Davet linkini kopyala','Copy invite link'))+(navigator.share?act('share','ext',T('Paylaş','Share')):'')+'</div><div id="copied" role="status"></div>'+
 '<ul class="seats'+(n>2?' group-seats':'')+'">'+labels+'</ul>'+
 (mine?'<div class="pending">'+T('Herkes hazır olunca maç başlar.','Waiting for all players to get ready.')+'</div>':'<div class="actions">'+act('readyRoom','play',T('Hazırım','Ready'),true)+'</div>')+
 '<p class="data-note">'+(both?T('Herkes hazır olduğunda maç başlar.','The match starts when everyone is ready.'):T('Maça 5 dakika içinde başlayın. Bu sekmeyi açık tut.','Start within 5 minutes. Keep this tab open.'))+'</p>'+
 '<details class="rules"><summary>'+T('Kontroller','Controls')+'</summary>'+matchHelp()+'</details>'+
 '<button class="quit" data-do="modes">'+T('Odadan ayrıl','Leave room')+'</button>',true)
}
function releaseRoom(){
 if(room)room.close();room=null;played=0;netResult=null;askingExit=waitAction=false;
 $('#latency').hidden=true;$('#latency').textContent=''
}
function netError(reason){
 const msg={
  full:T('Oda dolu. Yeni bir oda oluştur.','This room is full. Create a new room.'),
  missing:T('Oda bulunamadı. Kodu kontrol et veya yeni bir oda aç.','Room not found. Check the code or start a new room.'),
  token:T('Bu maça yeniden bağlanılamadı.','Could not restore your seat.'),
  game:T('Kod başka bir oyuna ait. Arkadaşınla aynı oyunu seç.','Code belongs to another game. Select the same game as your friend.'),
  timeout:T('Bağlantı veya işlem süresi doldu.','Connection or inactivity timeout.'),
  expired:T('Odanın süresi doldu.','This room expired.'),
  left:T('Arkadaşın odadan ayrıldı.','Your friend left the room.'),
  rate:T('Çok sık deneme yapıldı. Bir dakika sonra tekrar dene.','Too many attempts. Wait one minute and try again.'),
  invalid:T('Oda bilgisi geçersiz.','Invalid room details.')
 }[reason]||T('Odaya bağlanılamadı. İnternetini kontrol et ve tekrar dene.','Could not connect. Check your network and try again.');
 if(!played){roomMenu('',msg);return}
 let result=netResult;
 releaseRoom();state='result';resetInput();song?.pause();
 roomBox(result?escape(result.title):T('Oda kapandı','Room closed'),
 '<p>'+(result?escape(result.text)+'<br>':'')+msg+'</p><div class="actions">'+act('newRoom','people',T('Yeni oda','New room'),true)+act('home','grid',T('Salona dön','Arcade'))+'</div>',false)
}
function netWaiting(retry=false){
 if(!room)return;
 if(state==='run'){state='pause';resetInput();song?.pause()}
 if(askingExit)return;
 roomBox(retry?T('Yeniden bağlanıyor','Reconnecting'):T('Bağlantı kesildi','Connection lost'),
 '<p class="pending">'+(retry?T('Bağlantın yenileniyor. Bu sekmeyi açık tut.','Restoring your session. Keep this tab open.'):T('Arkadaşının dönmesi için en fazla 40 saniye beklenir.','Waiting up to 40 seconds for your friend.'))+'</p><div class="actions">'+act('home','grid',T('Salona dön','Leave room'))+'</div>',false)
}
function connectRoom(code){
 if(navigator.onLine===false){
  $('#codeStatus').textContent=T('Özel odaya girmek için internete bağlan.','Connect to the internet to join a private room.');
  return
 }
 const count=Number($('#roomSize')?.value||2),track=Number($('#trackChoice')?.value||0);
 unlock();releaseRoom();state='lobby';
 roomBox(T('Bağlanıyor','Connecting'),'<p class="pending">'+T('Oyun odası hazırlanıyor…','Preparing the room…')+'</p>');
 const current=new MatchRoom(selected.id,{
  ping(ms){if(room!==current)return;const ping=$('#latency');ping.textContent=ms+' ms';ping.classList.toggle('slow',ms>190);ping.hidden=false},
  receive(d,from){if(room===current&&played===room.round&&!netResult)instance?.receive?.(d,from)},
  retry(){if(room===current)netWaiting(true)},
  status(m,recovered){if(room===current)roomStatus(m,recovered)},
  error(reason){if(room===current)netError(reason)}
 },count,track);
 room=current;room.connect(code)
}
function roomStatus(m,recovered){
 if(!room)return;
 if(!m.round){waiting(m);return}
 if(m.round!==played){
  played=m.round;netResult=null;askingExit=waitAction=false;
  const current=room,round=played;
  const net={seat:room.seat,count:m.online.length,seed:m.seed,send(d){if(room===current&&room.round===round)current.frame(d)}};
  start(selected.id==='kart'?m.track||0:selected.id==='sabotaj'?m.online.length-4:selected.onlineOnly?0:selected.modes.length-1,net);
  if(document.hidden){pause();return}
 }
 if(m.mission&&!netResult)instance?.receive?.(m.mission);
 if(netResult){showNetResult();return}
 if(!paired()){netWaiting(false);return}
 if(m.phase==='paused'){
  if(state==='run'){state='pause';resetInput();song?.pause()}
  waitAction=false;onlinePaused();return
 }
 if(m.phase==='running'){
  if(askingExit){onlinePaused();return}
  if(state==='pause'||recovered){
   waitAction=false;resume();instance?.resumeNet?.()
  }
 }
}
function onlinePaused(){
 if(!room)return;
 const m=room.status,me=room.seat;
 if(!askingExit&&(room.syncing||!paired())){netWaiting(room.syncing);return}
 const myPause=m.paused[me],theirPause=m.paused.some((v,i)=>v&&i!==me);
 const title=askingExit?T('Maçtan ayrıl?','Leave match?'):theirPause?T('Arkadaşın mola verdi','Friend paused'):T('Mola','Paused');
 const options=askingExit?act('cancelExit','left',T('Maça dön','Back to match'),true):
 (myPause||waitAction?act('unpauseRoom','play',T('Devam et','Resume'),true):'')+act('settings','gear',T('Ses ayarları','Sound settings'));
 roomBox(title,
  (askingExit?'<p>'+T('Ayrılırsan maç herkes için sona erer.','This ends the match for everyone.')+'</p>':
   (theirPause?'<p class="pending">'+T('Arkadaşının devam etmesi bekleniyor.','Waiting for your friend to resume.')+'</p>':'')+matchHelp())+
  '<div class="actions">'+options+act(askingExit?'home':'exit','grid',T('Maçtan ayrıl','Leave match'))+'</div>',false)
}
function pauseRoom(exit){
 if(state!=='run'&&state!=='pause')return;
 askingExit=exit||askingExit;
 if(state==='run'){
  state='pause';resetInput();song?.pause();
  waitAction=true;latestControl=Date.now();room.control('pause')
 }
 onlinePaused()
}
function unpauseRoom(){
 if(!room||netResult)return;
 askingExit=false;
 if(room.syncing||!paired()){netWaiting(room.syncing);return}
 if(!room.status.paused[room.seat]&&!waitAction){
  if(room.status.phase==='running'){resume();instance?.resumeNet?.()}else onlinePaused();
  return
 }
 const current=room;
 setTimeout(()=>{if(current===room&&state==='pause'){waitAction=false;room.control('resume')}},Math.max(0,150-(Date.now()-latestControl)))
}
function showNetResult(){
 const {title,text}=netResult,m=room.status,s=room.seat;
 const voted=room.voted===played||m.votes[s];
 roomBox(escape(title),'<p>'+escape(text)+'</p>'+
  (window.ArcadePlayer?.receipt(en)||'')+
  (m.votes.some((v,i)=>v&&i!==s)?'<div class="best">'+T('Rövanş','Rematch')+' · '+m.votes.filter(Boolean).length+'/'+m.votes.length+'</div>':'')+
  (voted?'<p class="pending">'+T('Tüm oyuncuların onayı bekleniyor.','Waiting for all players to accept.')+'</p>':'')+
  '<div class="actions">'+(voted?'':act('againRoom','restart',T('Rövanş iste','Rematch'),true))+act('home','grid',T('Salona dön','Arcade'))+'</div>',false)
}

function detail(g,push=true){
 if(old(g.id)){location.href=path(g.id);return}
 if(push){previous=document.activeElement;scrollYHome=window.scrollY;history.pushState({ea:true},'',path(g.id))}
 state='detail';selected=g;
 document.title=L(g.title)+' • Erashu Arcade';
 const best=bestScore(g.id);
 box('<div class="jacket"><img src="'+g.id+'.webp" alt=""><div><span>'+L(g.genre)+(onlineGame(g)?' · '+(g.id==='platform'?'1–8':g.id==='sabotaj'?'4–8':'1–2')+T(' kişi',' players'):'')+'</span><h2 id="panel-title">'+L(g.title)+'</h2></div></div>'+closeBtn()+
 '<div class="copy">'+(best===null?'':'<div class="best">'+icon('cup')+T('Rekor','Best')+' '+best+'</div>')+'<p>'+escape(L(g.pitch))+'</p>'+onlineDoor(g)+steps()+'<div class="modes'+(g.modes.length>2?' many-modes':'')+'">'+g.modes.map((m,i)=>'<button class="'+(i?'soft':'primary')+'" data-mode="'+i+'">'+icon(i&&g.duo&&i===g.modes.length-1?'people':'play')+(g.duo&&i===g.modes.length-1?T('Aynı ekran','Local duo'):escape(L(m)))+'</button>').join('')+'</div></div>','detail')
}
function settings(){
 box(closeBtn()+'<div class="copy"><h2 id="panel-title">'+T('Ses ayarları','Sound settings')+'</h2>'+['music','sound'].map((k,i)=>'<label class="volume"><span>'+(i?T('Efektler','Effects'):T('Müzik','Music'))+'</span><input type="range" min="0" max="100" value="'+Math.round(100*audioPrefs[k])+'" data-slider="'+k+'"></label>').join('')+'<div class="modes">'+act('silent',audioPrefs.mute?'mute':'sound',audioPrefs.mute?T('Sesi aç','Unmute'):T('Sessize al','Mute'))+act('back','left',T('Geri','Back'),true)+'</div></div>','audio')
}
function silent(){audioPrefs.mute=!audioPrefs.mute;volume();set('volume',audioPrefs);if(state==='run')playTrack(selected.id);if(panel.open)settings()}
function pause(leave=false){
 if(room){pauseRoom(leave);return}
 if(state==='run'){state='pause';resetInput();song?.pause()}
 if(state!=='pause')return;
 box(closeBtn()+'<div class="copy"><span class="eyebrow">'+L(selected.title)+'</span><h2 id="panel-title">'+(leave?T('Oyundan çıkılsın mı?','Leave game?'):T('Mola','Paused'))+'</h2>'+(leave?'<p>'+T('Bu turdaki ilerlemen kaybolur.','The current round will be lost.')+'</p>':steps())+'<div class="actions">'+act('resume','play',T('Devam et','Resume'),true)+
 (leave?'':act('retry','restart',T('Baştan başla','Restart'))+act('settings','gear',T('Ses ayarları','Sound settings')))+act('home','grid',T('Salona dön','Exit to arcade'))+'</div></div>')
}
function resume(){
 state='run';panel.close();unlock();playTrack(selected.id);canvas.focus({preventScroll:true});last=0;remain=0;
}
function end({title,text,score,won=true,draw=false}){
 if(state!=='run'&&!(room&&state==='pause'))return;state='result';song?.pause();held.clear();contacts.clear();
 window.ArcadePlayer?.finish(won&&!draw);
 if(room){netResult={title,text};askingExit=false;room.control('done');sfx(won?'win':'fail');showNetResult();return}
 let top='';if(Number.isFinite(score)){
 const key='top.'+selected.id,best=Math.max(bestScore(selected.id)??score,score);set(key,best);
 top='<div class="best">'+icon('cup')+T('Puan','Score')+' '+score+' · '+T('Rekor','Best')+' '+best+'</div>'
 }
 sfx(won?'win':'fail');
 box('<div class="copy"><span class="eyebrow">'+L(selected.title)+'</span><h2 id="panel-title">'+escape(title)+'</h2>'+top+'<p>'+escape(text)+'</p>'+(window.ArcadePlayer?.receipt(en)||'')+'<div class="actions">'+act('retry','restart',T('Tekrar oyna','Play again'),true)+act('modes','left',T('Oyun menüsü','Game menu'))+act('home','grid',T('Salona dön','Arcade'))+'</div></div>')
}
let last=0,remain=0;
function fit(){
 if(stage.hidden||!selected)return;
 const r=$('#screen').getBoundingClientRect(),w=selected.w,h=selected.h;
 if(!r.width||!r.height)return;
 const scale=Math.min(r.width/w,r.height/h);
 canvas.style.width=(scale*w)+'px';canvas.style.height=(scale*h)+'px';
 // Match the displayed pixel grid even at fractional zoom. Bound fill rate
 // on high-DPI screens while keeping a full game pixel on small screens.
 const ratio=Math.max(1,Math.min(scale*(devicePixelRatio||1),2560/Math.max(w,h),Math.sqrt(3200000/(w*h))));
 const width=Math.round(w*ratio),height=Math.round(h*ratio);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 ctx.setTransform(width/w,0,0,height/h,0,0);
 const turn=$('#turn'),vertical=h>w;
 const margin=(vertical?r.width-scale*w:r.height-scale*h)/2;
 turn.hidden=!(matchMedia('(pointer:coarse)').matches&&(vertical?h/w>1.15&&r.width/r.height>1.3:w/h>1.2&&r.height/r.width>1.2));
 if(!turn.hidden){
  // Keep the orientation hint entirely within the unoccupied letterbox.
  turn.classList.toggle('side',vertical);
  turn.hidden=margin<(vertical?turn.offsetWidth:turn.offsetHeight)+24;
 }
 paint()
}
function paint(){
 if(!instance)return;
 ctx.save();ctx.beginPath();
 ctx.font='16px Arial';ctx.textBaseline='alphabetic';
 instance.draw();ctx.restore()
}
function tick(ts){
 if(state==='run'){
  if(last)remain+=Math.min(.09,(ts-last)/1000);last=ts;
  while(remain>=1/120&&state==='run'){instance.update(1/120);remain-=1/120}
  paint()
 }
 requestAnimationFrame(tick)
}
function resetInput(){
 const oldInstance=instance;
 const release=[...held],ids=[...contacts];held.clear();contacts.clear();
 for(const code of release)oldInstance?.key?.(code,false);
 for(const [id,{x,y}] of ids)oldInstance?.pointer?.('cancel',x,y,id)
}
function start(m,net=null){
 if(!selected)return;
 instance=null;resetInput();mode=m;const {id,w,h}=selected;
 state='run';panel.close();library.hidden=true;stage.hidden=false;document.body.classList.add('ingame');
 document.documentElement.style.setProperty('--glow',selected.accent);
 $('#now').textContent=L(selected.title);$('#turn').textContent=orientationPrompt();canvas.setAttribute('aria-label',L(selected.title));canvas.width=w;canvas.height=h;
 unlock();playTrack(id);fit();
 const ns='game.'+id+'.';
 if(id!=='prizma')window.ArcadePlayer?.start(id,!!net,!net&&(id==='sabotaj'||selected.duo&&mode===selected.modes.length-1));
 instance=selected.create({net,ctx,w,h,t:T,en,sfx,keys:held,touch:matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0,
 reducedMotion:matchMedia('(prefers-reduced-motion:reduce)').matches,
 progress:window.ArcadePlayer,
 load:(k,f)=>get(ns+k,f),save:(k,v)=>set(ns+k,v),end},mode);
 canvas.focus({preventScroll:true});last=0;remain=0;paint()
}
function leave(menu=false,pop=false){
 releaseRoom();
 if(!menu&&!pop&&history.state?.ea){state='closing';history.back();return}
 state='home';resetInput();instance=null;stopTrack();panel.close();library.hidden=false;stage.hidden=true;document.body.classList.remove('ingame');
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 window.scrollTo(0,scrollYHome);
 if(menu){detail(selected,false);return}
 selected=null;if(!pop)history.replaceState(null,'',path());
 document.title='Erashu Arcade • '+uName();previous?.focus?.({preventScroll:true})
}
function back(){
 if(state==='lobby'){leave(true);return}
 if(state==='pause'&&room){
  if(panel.className==='audio')onlinePaused();else if(!room.syncing&&paired())unpauseRoom();
  return
 }
 if(panel.className==='audio'){if(state==='pause')pause();else panel.close()}
 else if(state==='pause')resume();
 else if(state==='detail'||state==='result')leave()
}
function open(id){const g=games.get(id);if(g)detail(g)}
window.addEventListener('popstate',()=>{
 if(state==='run'||state==='pause'){
  history.pushState({ea:true},'',path(selected.id));pause(true);return
 }
 leave(false,true);
 const id=new URLSearchParams(location.search).get('game');if(games.has(id))detail(games.get(id),false)
});
panel.addEventListener('cancel',e=>{e.preventDefault();back()});
panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back()}});
panel.addEventListener('input',e=>{
 let key=e.target.dataset.slider;if(!key)return;
 audioPrefs[key]=Number(e.target.value)/100;audioPrefs.mute=false;
 set('volume',audioPrefs);volume();if(key==='sound'){unlock();sfx('tap')}
 const muteBtn=panel.querySelector('[data-do="silent"]');if(muteBtn)muteBtn.innerHTML=icon('sound')+T('Sessize al','Mute')
});
function onKey(e){
 if(e.type==='keydown'&&(e.metaKey||e.altKey||e.ctrlKey))return;
 const code=e.code,down=e.type==='keydown';
 if(state==='pause'&&down&&code==='KeyP'&&!e.repeat&&panel.className!=='audio'){if(room)unpauseRoom();else resume();return}
 if(state==='lobby'&&down&&code==='Enter'&&e.target.id==='roomNumber'){e.preventDefault();joinEntered();return}
 if(state!=='run')return;
 if(down&&(code==='Escape'||code==='KeyP')){if(!e.repeat){e.preventDefault();pause()}return}
 if((!down&&!held.has(code))||e.repeat){if(e.repeat)e.preventDefault();return}
 if(['Tab','ShiftLeft','ShiftRight','MetaLeft','MetaRight'].includes(code))return;
 if(down&&document.activeElement?.matches('button')&&(code==='Enter'||code==='Space'))return;
 e.preventDefault();
 if(down)held.add(code);else held.delete(code);
 instance?.key?.(code,down)
}
for(const name of ['keydown','keyup'])window.addEventListener(name,onKey);
for(const type of ['down','move','up','cancel']){
 canvas.addEventListener('pointer'+type,e=>{
  if(state!=='run'||(type==='down'&&e.button!==0))return;
  e.preventDefault();
  const id=e.pointerId,r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*selected.w/r.width,y=(e.clientY-r.top)*selected.h/r.height;
  if(type==='down'){canvas.focus({preventScroll:true});canvas.setPointerCapture(id);contacts.set(id,{x,y})}
  if(type==='move'&&contacts.has(id))contacts.set(id,{x,y});
  if(type==='up'||type==='cancel'){if(!contacts.has(id))return;contacts.delete(id)}
  instance?.pointer?.(type,x,y,id)
 },{passive:false})
}
canvas.onlostpointercapture=e=>{const pt=contacts.get(e.pointerId);if(pt){contacts.delete(e.pointerId);instance?.pointer?.('cancel',pt.x,pt.y,e.pointerId)}};
canvas.oncontextmenu=e=>e.preventDefault();
window.addEventListener('blur',()=>{if(state==='run')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='run')pause()});
window.addEventListener('pagehide',()=>{if(room)releaseRoom();else if(state==='run')pause()});
window.addEventListener('offline',()=>{if(room&&!room.syncing)room.reconnect()});
new ResizeObserver(()=>{if(!stage.hidden)fit()}).observe($('#screen'));
function changeFeature(direction){feature+=direction;renderFeature()}
let swipe=null;
$('#spot').addEventListener('pointerdown',e=>{swipe=e.target.closest('a,button')?null:[e.clientX,e.clientY]});
$('#spot').addEventListener('pointerup',e=>{if(!swipe)return;let d=e.clientX-swipe[0];if(Math.abs(d)>55&&Math.abs(e.clientY-swipe[1])<50)changeFeature(d<0?1:-1);swipe=null});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b||e.ctrlKey||e.metaKey||e.shiftKey)return;const d=b.dataset;
 if(d.open){e.preventDefault();open(d.open);return}
 if(d.heart){
  const id=d.heart;if(fav.has(id))fav.delete(id);else fav.add(id);set('favorites',[...fav]);
  if(filter==='fav')renderTiles();
  document.querySelectorAll('[data-heart="'+id+'"]').forEach(el=>el.setAttribute('aria-pressed',fav.has(id)));
  return
 }
 if(d.filter){filter=d.filter;renderTiles();return}
 if(d.dir){changeFeature(Number(d.dir));return}
 if(d.at!==undefined){feature=Number(d.at);renderFeature();return}
 if(d.mode!==undefined){start(Number(d.mode));return}
 switch(d.do||b.id){
  case 'online':roomMenu();break;
  case 'newRoom':leave(true);roomMenu();break;
  case 'createRoom':connectRoom();break;
  case 'joinRoom':joinEntered();break;
  case 'copyCode':shareRoom('code');break;
  case 'copyLink':shareRoom('url');break;
  case 'share':shareRoom('share');break;
  case 'readyRoom':unlock();room?.control('ready');break;
  case 'unpauseRoom':case 'cancelExit':unpauseRoom();break;
  case 'againRoom':if(room){unlock();room.control('rematch');showNetResult()}break;
  case 'options':case 'settings':settings();break;
  case 'silent':case 'mute':silent();if(state==='run')canvas.focus();break;
  case 'language':en=!en;set('en',en);history.replaceState(null,'',path());mainHeader();break;
  case 'roll':{const a=current.length?current:gallery();open(a[Math.floor(Math.random()*a.length)].id);break}
  case 'back':back();break;
  case 'pause':pause();break;
  case 'exit':pause(true);break;
  case 'resume':resume();break;
  case 'retry':start(mode);break;
  case 'home':leave();break;
  case 'modes':leave(true);break;
  case 'expand':if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen().catch(()=>{$('#expand').hidden=true});canvas.focus();break;
 }
});
document.addEventListener('DOMContentLoaded',()=>{
 games.set('zaman-kapak',{id:'zaman-kapak',title:['10 Saniye Sonra','10 Seconds Later'],genre:['Zaman bulmacası','Time puzzle']});
 mainHeader();const id=qs.get('game');
 invite=cleanCode(new URLSearchParams(location.hash.slice(1)).get('oda')||'');if(games.has(id)){
  if(!history.state?.ea){history.replaceState(null,'',path());history.pushState({ea:true},'',path(id))}
  detail(games.get(id),false);
  if(supportsRooms()&&(validInvite(invite)||qs.get('online')==='1'))roomMenu(invite)
 }
 requestAnimationFrame(tick)
})
})();
