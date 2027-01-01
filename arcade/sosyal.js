import {catalog,start,act,tick,view,render,renderSpectator,shuPortrait} from './games.js?v=19';
import {takeClassic,applyClassic} from './klasik.js';
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
const load=(key,persist=false)=>{try{return JSON.parse((persist?localStorage:sessionStorage).getItem(key))}catch{return null}};
const save=(key,val,persist=false)=>{try{const area=persist?localStorage:sessionStorage;val?area.setItem(key,JSON.stringify(val)):area.removeItem(key);return true}catch{return false}};
const url=new URL(location.href);
let en=url.searchParams.has('lang')?url.searchParams.get('lang')==='en':!!load('ea2.en',true);
let model=null,room=null,selected='party',offline=null,stopGame=null,offset=0,offlineTimer;
const requestedGame=url.searchParams.get('game');
if(Object.hasOwn(catalog,requestedGame))selected=requestedGame;
let sock,connected=false,opening=false,intent=null,loginDraft=null,retry,heartbeat,lastPong,delay=1000,noticeTimer;
const key='ea.social.account.v1';
const validAccount=a=>a&&typeof a.id==='string'&&/^[A-Z2-9]{8}$/.test(a.id)&&typeof a.secret==='string'&&/^[a-f0-9]{48}$/.test(a.secret);
function storedAccount(persist=false){
  const a=load(key,persist);
  return validAccount(a)?a:null;
}
let account=storedAccount(),remembered=false;
if(!account){account=storedAccount(true);remembered=!!account}
let away=false,authTimer,lastRound='';
const now=()=>Date.now()+offset;
const T=(t,e)=>en?e:t;
const title=id=>catalog[id][T('tr','en')];
const info=id=>catalog[id][T('infoTr','infoEn')];
const range=id=>catalog[id].min+'–'+catalog[id].max+T(' oyuncu',' players');
const skins=()=>['SHU',T('Kıvılcım','Spark'),T('Buz','Frost'),T('Güneş','Sun'),T('Prizma','Prism'),T('Gece','Midnight')];
const ranks=()=>T(['Bronz','Gümüş','Altın','Elmas','Usta'],['Bronze','Silver','Gold','Diamond','Master']);
const reactions=()=>['👋','🔥','👏','😂',T('İyi oyunlar!','Good luck!'),T('Hazırım!','Ready!'),T('Tebrikler!','Well played!'),T('Bir tur daha!','One more!')];
const art={
 users:'M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M1 21v-2q1-5 7-5t7 5v2M15 4q7 4 0 8m2 3q5 0 5 6',
 key:'M14 14a6 6 0 1 0-4-4l-8 8v4h4v-3h3v-3zM16 8h.2',
 star:'m12 2 3 6.4 7 1-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 7-1Z',
 copy:'M9 9h12v12H9zM5 15H3V3h12v2',
 plus:'M12 4v16M4 12h16', arrow:'M5 12h14m-6-6 6 6-6 6',
 cup:'M6 3h12v6a6 6 0 0 1-12 0ZM6 5H2q0 6 5 6m11-6h4q0 6-5 6m-5 4v5m-5 1h10',
 game:'M8 6h8q4 0 5 5l1 6q0 4-3 2l-4-4H9l-4 4q-3 2-3-2l1-6q1-5 5-5Zm-2 5h4M8 9v4m7-1h.1M18 10h.1',
 close:'M5 5l14 14M5 19 19 5'
};
const icon=k=>'<svg class="symbol" aria-hidden="true" viewBox="0 0 24 24"><path d="'+art[k]+'"/></svg>';
const btn=(action,label,value='',css='',disabled=false)=>'<button type="button" data-do="'+action+'" data-v="'+esc(value)+'" class="'+css+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
const avatar=(skin=0)=>'<span aria-hidden="true" class="avatar portrait">'+shuPortrait(skin)+'</span>';
const me=()=>model?.me;
const member=id=>room?.members.find(m=>m.id===id);
const host=()=>room?.host===me()?.id && !!room;
const roomLink=()=>location.origin+location.pathname+'#oda='+room.code;
const playerName=id=>esc(member(id)?.name||id);
const dialog=$('sheet');
let latestBoard=null,boardWait=null,inviteTimer;
const alertsKey=()=>key+'.notify.'+account.id;
function canAlert(){
  try{return window.isSecureContext&&typeof window.Notification?.requestPermission==='function'&&typeof navigator.serviceWorker?.getRegistration==='function'&&typeof window.ServiceWorkerRegistration?.prototype?.showNotification==='function'}
  catch{return false}
}
const alertsOn=()=>account&&canAlert()&&Notification.permission==='granted'&&load(alertsKey(),true);
async function toggleAlerts(){
  if(!canAlert())return;
  const k=alertsKey();
  try{
    if(alertsOn()){if(!save(k,null,true))throw Error()}
    else {
      const allowed=await Notification.requestPermission();
      if(!account||alertsKey()!==k)return;
      if(allowed!=='granted')return say(T('Tarayıcı bildirim izni vermedi.','Browser notifications are disabled.'));
      if(!await navigator.serviceWorker.getRegistration()||!account||alertsKey()!==k||!save(k,true,true))throw Error();
    }
    showProfile();
  }catch{say(T('Bu cihazda bildirim açılamadı.','Notifications unavailable on this device.'))}
}
function updateInvites(old){
  clearTimeout(inviteTimer);
  const active=model.invites.filter(i=>i.expires>now());
  if(active.length)inviteTimer=setTimeout(()=>{drawFriends();updateInvites(model.invites)},Math.min(...active.map(i=>i.expires))-now()+100);
  if(!old||!active.some(i=>!old.some(j=>i.code===j.code&&i.expires===j.expires)))return;
  const label=T('Yeni oyun daveti var. Arkadaşlar bölümüne bak.','You have a new game invite. Check Friends.');
  say(label);
  const recipient=account;
  if(document.hidden&&alertsOn())navigator.serviceWorker.getRegistration().then(reg=>{
    if(reg&&account===recipient&&connected&&alertsOn()&&document.hidden)return reg.showNotification('Erashu Arcade',{body:label,tag:'arcade-invite',icon:'arcade-192.png'});
  }).catch(()=>{});
}
const manageLabel=()=>T('Oyuncuları yönet','Manage players');
function manage(){
  const people=new Map();
  for(const p of [...(room?.members||[]),...model.incoming,...model.friends,...model.outgoing,...model.blocked]){
    if(p.id!==me().id)people.set(p.id,p);
  }
  const list=[...people.values()].map(p=>{
    const blocked=model.blocked.some(q=>q.id===p.id);
    return '<div class="person moderation"><div>'+esc(p.name)+'<small>'+esc(p.id)+'</small></div>'+
      btn('report',T('Bildir','Report'),p.id,'text')+(blocked?btn('unblock',T('Engeli kaldır','Unblock'),p.id):btn('block',T('Engelle','Block'),p.id,'danger'))+'</div>';
  }).join('');
  modal(manageLabel(),'<p>'+T('Odadaki oyuncuları, arkadaşlarını, istekleri ve engellediklerini burada görürsün.','Your room, friends, requests and blocked players appear here.')+'</p><section>'+list+'</section>');
}
function reportPrompt(id){
  modal(T('Oyuncuyu bildir','Report player'),'<p>'+T('Nedeni seç. Oyuncu kodları ve neden, inceleme için en fazla 30 gün saklanır.','Choose a reason. Player codes and reason are kept for review for up to 30 days.')+'</p>'+
    ['abuse','cheat','spam','name'].map((reason,i)=>btn('reportReason',T(['Kötü davranış','Hile','İstenmeyen davet','Uygunsuz takma ad'],['Abuse','Cheating','Spam','Inappropriate nickname'])[i],id+'-'+reason)).join(''));
}
function stats(){
  const p=me().progress;
  modal(T('Oyun istatistikleri','Game statistics'),'<p>'+p.plays+T(' maç · ',' matches · ')+p.wins+T(' galibiyet · ',' wins · ')+p.badges+T(' etkinlik rozeti',' event badges')+'</p><section>'+
    Object.keys(catalog).map(id=>{
      const s=p.byGame[id];
      return '<div class="person"><span class="scene stat '+id+'"></span><div>'+title(id)+'<small>'+(s?s.plays+T(' maç · ',' matches · ')+s.wins+T(' galibiyet · ',' wins · ')+Math.round(100*s.wins/Math.max(1,s.plays))+'%<br>'+T('Rekor ','Best ')+s.best+T(' · Seri ',' · Streak ')+s.streak+' / '+s.bestStreak+T(' · Toplam ',' · Total ')+s.total:T('Henüz maç yok','No games yet'))+'</small></div></div>';
    }).join('')+'</section>'+btn('career',T('Kariyere dön','Back to career')));
}
function board(){
  const data=latestBoard;
  modal(T('Dünya sıralaması','Global rankings'),'<p>'+esc(data.season)+' · '+T('İlk 50. Katılırsan sezon puanın olduğunda takma adın, kostümün, ligin, puanın ve galibiyetlerin diğer oyunculara görünür. İstediğin zaman ayrılabilirsin.','Top 50. Join to share your nickname, outfit, tier, points and wins once you score this season. Leave at any time.')+'</p>'+
    btn('ranking',me().ranking?T('Listeden ayrıl','Leave rankings'):T('Listeye katıl','Join rankings'),'','primary')+
    '<section>'+(data.rows.map(r=>'<div class="person'+(r.me?' mine':'')+'"><b>#'+r.place+'</b>'+avatar(r.skin)+'<div>'+esc(r.name)+'<small>'+ranks()[r.rank]+' · '+r.wins+T(' galibiyet',' wins')+'</small></div><b>'+r.points+' '+T('P','pts')+'</b></div>').join('')||'<p>'+T('Bu sezon henüz listelenen oyuncu yok.','No ranked players this season yet.')+'</p>')+'</section>');
}
function weekly(){
  const event=me().progress.event;
  if(!event)return '';
  const date=new Intl.DateTimeFormat(T('tr-TR','en-GB'),{timeZone:'Europe/Istanbul',day:'numeric',month:'long'}).format(event.until);
  return '<div class="quest weekly"><small>'+T('Haftanın oyunu','Game of the week')+' · +'+event.reward+' XP</small><span>'+title(event.game)+' · '+T('Maç bitir','Finish matches')+'</span><b>'+(event.completed?'✓':event.count+'/'+event.goal)+'</b><small>'+T('Bitiş ','Ends ')+date+' · 00.00 TSİ</small></div>';
}
function spectator(){
  $('stage').innerHTML='<div class="split playbar"><h2>'+title(room.game)+'</h2><small>'+T('İzleyici','Spectator')+' · '+room.viewers+'/8</small>'+btn('leave',T('Ayrıl','Leave'),'','text')+'</div>'+
    (room.feed?'<div id="board"></div>':'<div class="lobby"><h3>'+T('Başlaması bekleniyor','Waiting for the match')+'</h3><div class="players">'+room.members.map(p=>'<div class="person">'+avatar(p.skin)+'<div>'+esc(p.name)+'</div></div>').join('')+'</div></div>')+
    tournament()+'<div class="actions">'+btn('manage',manageLabel())+'</div>';
  if(room.feed)stopGame=renderSpectator($('board'),room.feed,{names:names(),skins:Object.fromEntries(room.members.map(m=>[m.id,m.skin])),lang:T('tr','en'),now});
}

function say(msg) {
  const node=dialog.open?$('msg'):$('toast');
  if(!node)return;
  node.textContent=msg;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>{node.textContent='';$('toast').textContent=''},4200);
}
function modal(name,body) {
  $('toast').textContent='';
  dialog.innerHTML='<div class="split"><h2 id="sheet-title">'+name+'</h2><button data-do="close" aria-label="'+T('Kapat','Close')+'">'+icon('close')+'</button></div>'+body+'<p id="msg" role="status"></p>';
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  dialog.querySelector('input:not([type=checkbox])')?.focus();
}
function problems(reason) {
  const map={
    muted:T('Hesabının sosyal erişimi askıya alındı.','Social access suspended.'),blocked:T('Bu oyuncuyla etkileşim kapalı.','Interaction is blocked.'),report:T('Bu oyuncu için bildirim gönderilemedi.','Unable to report this player.'),
    name:T('2–20 karakter kullan. Harf veya rakamla başla.','Use 2–20 characters starting with a letter or number.'),
    auth:T('Oyuncu kodunu ve gizli anahtarı kontrol et.','Check your player code and secret key.'),
    rate:T('Biraz bekleyip tekrar dene.','Wait a moment and retry.'),
    player:T('Bu oyuncu kodu bulunamadı.','Player code not found.'),
    room:T('Oda bulunamadı. Altı haneli kodu kontrol et.','Room not found. Check the six-character code.'),
    lobby:T('Önce açık bir lobi gerekiyor.','An open lobby is required.'),
    full:T('Bu oyun için oda dolu.','The room is full for this game.'),
    ready:T('Tüm oyuncular hazır olmalı.','Everyone needs to be ready.'),
    tournament:T('Turnuva başladı, kadro kilitli.','The tournament roster is locked.'),
    versus:T('Turnuvada SHU Party veya SHU Royale seç.','Choose SHU Party or Royale for a tournament.'),
    group:T('Grupta 1–11 arkadaş olmalı.','Choose 1–11 friends.'),
    capacity:T('Salon kapasitesine ulaştı. Tek kişilik oyunlar açık.','Arcade at capacity. Solo play is available.'),
    quota:T('Bugünün sosyal oyun sınırına ulaşıldı.','Daily social quota reached.'),
    limit:T('Liste sınırına ulaşıldı.','List limit reached.'),
    exists:T('Bu kayıt zaten var.','Already added.'),
    devices:T('Bu hesap 4 cihazda açık.','This account is active on four devices.'),
    playing:T('Tur tamamlandı.','Round has ended.'),
    seated:T('Önce mevcut odadan ayrıl.','Leave your current room first.')
  };
  say(map[reason]||T('İşlem tamamlanamadı. Tekrar dene.','Could not complete. Try again.'));
}
function send(t,fields={}) {
  if(sock?.readyState!==1||(!connected&&t!=='login')){say(T('Bağlantı kurulamadı.','No connection.'));return false}
  sock.send(JSON.stringify({t,...fields}));return true;
}
function disconnect(){
  clearTimeout(retry);clearTimeout(authTimer);clearInterval(heartbeat);
  const old=sock;
  sock=null;connected=opening=false;intent=loginDraft=null;
  old?.close();
}
function forget(){
  clearTimeout(inviteTimer);clearTimeout(boardWait);latestBoard=null;if(account)save(alertsKey(),null,true);
  disconnect();
  save(key,null);
  // Another tab may already have saved a different player's credentials.
  if(remembered&&storedAccount(true)?.id===account?.id)save(key,null,true);
  remembered=false;account=model=room=null;offset=0;
  dialog.close();dialog.replaceChildren();$('emotes').replaceChildren();paint();
}
function checkSharedSession(){
  if(!remembered||storedAccount(true)?.id===account?.id)return;
  forget();say(T('Bu cihazdaki kayıtlı oturum kapandı.','The saved session on this device ended.'));
}
window.addEventListener('storage',event=>{if(event.key===key||event.key===null)checkSharedSession()});
function expectAuth(socket){
  clearTimeout(authTimer);
  authTimer=setTimeout(()=>{if(sock===socket&&!connected)socket.close()},12000);
}
function openSocket(){
  if(away||opening||sock?.readyState===1||(!account&&!loginDraft))return;
  clearTimeout(retry);
  if(!navigator.onLine){paint();return}
  const endpoint=new URL('/arcade/online/social-v1',location.href);
  endpoint.protocol=location.protocol==='https:'?'wss:':'ws:';
  const s=sock=new WebSocket(endpoint);
  opening=true;
  const timeout=setTimeout(()=>{if(s===sock&&opening)s.close()},9000);
  s.onopen=()=>{
    if(s!==sock)return s.close();
    opening=false;clearTimeout(timeout);
    lastPong=Date.now();
    heartbeat=setInterval(()=>{
      if(s!==sock||s.readyState!==1)return;
      if(Date.now()-lastPong>70000)s.close();else s.send('ping');
    },25000);
    expectAuth(s);
    if(account)send('login',{id:account.id,secret:account.secret});
    else if(loginDraft)s.send(JSON.stringify(loginDraft.msg));
  };
  s.onmessage=e=>{
    if(s!==sock)return;
    lastPong=Date.now();
    if(e.data==='pong')return;
    const m=JSON.parse(e.data);
    if(m.t==='auth'){
      clearTimeout(authTimer);connected=true;delay=1000;
      if(loginDraft){
        const {remember,msg}=loginDraft;
        account={id:m.id,secret:m.secret||msg.secret};
        save(key,null);
        const stored=save(key,account,remember);
        remembered=remember&&stored;
        loginDraft=null;dialog.close();
        if(m.secret||!stored) showKey(!stored);
      }
    }else if(m.t==='classic'){
      try{ applyClassic(localStorage,m.data);say(T('Klasik oyun kayıtları eşitlendi.','Classic progress synced.')) }
      catch{say(T('Bu cihazın depolama alanına erişilemedi.','Local storage unavailable.'))}
    }else if(m.t==='social'){

      const old=model;
      model=m;updateInvites(old?.invites);
      if(dialog.open&&dialog.querySelector('[data-do="ranking"]')&&old?.me.ranking!==me().ranking){
        latestBoard.rows=latestBoard.rows.filter(row=>!row.me);
        board();
        clearTimeout(boardWait);boardWait=setTimeout(()=>{if(dialog.open&&dialog.querySelector('[data-do="ranking"]'))send('board')},2700);
      }
      if(me().muted&&dialog.open&&!dialog.querySelector('details'))dialog.close();
      paint();
    }else if(m.t==='reported'){
      say(T('Bildirimin inceleme için gönderildi.','Report submitted for review.'));
    }else if(m.t==='board'){
      latestBoard=m;
      if(!dialog.open||dialog.querySelector('[data-do="ranking"]'))board();
    }else if(m.t==='presence'){
      const friend=model?.friends.find(f=>f.id===m.id);
      if(friend){friend.online=m.online;drawFriends()}
    }else if(m.t==='room'){
      offset=m.now-Date.now();room=m.room;
      // An existing seat is restored after the social profile. Never join a
      // second room or replay a pending invitation after a transport failure.
      const pending=intent;intent=null;
      if(room){
        selected=room.game;if(offline)endSolo();
        if(pending?.afterRoom&&host()&&room.phase==='lobby')send(pending.t,pending.data);
        else if(pending&&!pending.afterRoom&&pending.data.code!==room.code)problems('seated');
      }else if(pending&&!pending.afterRoom&&connected&&!me()?.muted)send(pending.t,pending.data);
      paint();
    }else if(m.t==='react'){
      if(!member(m.id))return;
      const el=document.createElement('div');
      el.textContent=member(m.id).name+'  '+reactions()[m.value];
      $('emotes').append(el);setTimeout(()=>el.remove(),2600);
    }else if(m.t==='sent')say(m.count?T('Davet gönderildi · ','Invited · ')+m.count:T('Yeni davet yok.','No new invitations.'));
    else if(m.t==='bye')forget();
    else if(m.t==='error'){
      if(!connected)clearTimeout(authTimer);
      if(intent?.afterRoom)intent=null;
      if(!connected&&account){
        if(m.reason==='auth'){forget();return problems('auth')}
        delay=60000;sock.close();
      }
      loginDraft=null;problems(m.reason);
    }
  };
  s.onclose=e=>{
    if(s!==sock)return;
    clearTimeout(timeout);clearTimeout(authTimer);clearInterval(heartbeat);
    intent=null;
    opening=connected=false;sock=null;
    if(account&&navigator.onLine&&delay<60000){
      retry=setTimeout(openSocket,delay+Math.random()*500);
      delay=Math.min(60000,delay*2);
    }
    if(loginDraft){loginDraft=null; say(e.code===4003?T('Salon dolu.','Arcade full.'):T('Sosyal sunucuya ulaşılamadı. Tek kişilik oyunları oynayabilirsin.','Server unavailable. Solo games are available.'))}
    paint();
  };
}
window.addEventListener('online',()=>{delay=1000;if(account)openSocket();paint()});
window.addEventListener('offline',()=>{disconnect();paint()});
window.addEventListener('pagehide',()=>{away=true;disconnect()});
window.addEventListener('pageshow',()=>{away=false;checkSharedSession();if(account)openSocket()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden||away)return;
  checkSharedSession();
  if(account&&sock?.readyState===1&&Date.now()-lastPong>70000)disconnect();
  if(account&&navigator.onLine&&delay<60000)openSocket();
});
function requireUser(t,data={}){
  if(me()&&connected)return send(t,data);
  if(account){
    if(!navigator.onLine)return say(T('Bağlantı kurulamadı.','No connection.'));
    intent={t,data};delay=1000;openSocket();say(T('Yeniden bağlanılıyor…','Reconnecting…'));return;
  }
  intent={t,data};access();
}
function access(mode='register'){
  if(mode!=='login')mode='register';
  const login=mode==='login';
  const label=login?T('Giriş yap','Sign in'):T('Hesap oluştur','Create account');
  const fields=login?'<label>'+T('Oyuncu kodu','Player code')+'<input name="id" required maxlength="8" minlength="8" autocomplete="username" autocapitalize="characters"></label><label>'+T('Gizli anahtar','Secret key')+'<input name="secret" type="password" required autocomplete="current-password" minlength="48" maxlength="48"></label>':
    '<label>'+T('Takma ad','Nickname')+'<input name="name" required autocomplete="off" maxlength="20" minlength="2" placeholder="'+T('Örn. Kızıl Panda','e.g. Red Panda')+'"></label><p>'+T('Gerçek adını yazma. Arkadaşların ve odadakiler bu adı görür. Sana özel anahtarı kaydet. Anahtar olmadan hesabı geri alamazsın.','Use a nickname your friends and room members can see. Save the private key. Without it your account cannot be recovered.')+'</p>';
  modal(label,'<form data-form="'+mode+'">'+fields+'<label class="check"><input name="remember" type="checkbox">'+T('Bu özel cihazda oturumumu açık tut','Stay signed in on this private device')+'</label><button class="primary">'+label+'</button></form>'+
    btn('access',login?T('Yeni hesap oluştur','Create account'):T('Anahtarla giriş yap','Sign in with a key'),login?'register':'login','text')+btn('privacy',T('Veri ve gizlilik','Data and privacy'),mode,'text'));
}
function showKey(warning=false){
  modal(T('Hesap anahtarın','Your account key'),'<p>'+T('Tekrar giriş için ikisini de güvenli bir yere kaydet. Oturumu açık tutmadıysan sekmeyi kapatınca anahtar silinir. Arkadaşına yalnızca oyuncu kodunu ver.','Save both securely. Unless you chose to stay signed in, closing this tab clears the key. Only share your player code with friends.')+'</p>'+
    (warning?'<p>'+T('Bu tarayıcı oturumu kaydedemedi.','This browser could not retain your session.')+'</p>':'')+
    '<label>'+T('Oyuncu kodu','Player code')+'<code>'+esc(account.id)+'</code></label><details><summary>'+T('Gizli anahtarı göster','Reveal private key')+'</summary><code>'+esc(account.secret)+'</code>'+btn('copy',T('Anahtarı kopyala','Copy key'),'secret')+'</details>'+btn('close',T('Devam et','Continue'),'','primary'));
}
function privacy(back){
  modal(T('Veri ve gizlilik','Data and privacy'),'<p>'+T('Tek kişilik alıştırmalar hesapsız çalışır. Sosyal oyunlarda sunucu takma adını, kodunu, anahtarın tek yönlü özetini, arkadaşlarını, özel davet listelerini ve ilerlemeni saklar. Davetler 2 dakika geçerli. Odadakiler adını, kostümünü ve maç durumunu, arkadaşların çevrimiçi olduğunu görebilir.','Solo practice needs no account. Social play stores a nickname, code, key digest, friends, private invite lists and progress on the server. Invitations last two minutes. Room members see your nickname, costume and match state. Friends see your availability.')+'</p><p>'+T('Giriş anahtarı bu sekmede tutulur. “Oturumumu açık tut” seçeneği anahtarı bu tarayıcıda kalıcı saklar. Çıkış bu tarayıcıdaki kaydı, Hesabı sil ise sosyal sunucudaki profilini siler. Eski oyunların yerel kayıtları ayrıdır. Kamera ve mikrofon kullanılmaz.','The key stays in this tab unless you choose to remember it. Sign out clears the saved key. Delete account removes your social profile on the server. Classic game progress is separate. No camera or microphone is used.')+'</p>'+
    '<p>'+T('Hızlı eşleşme herkese açık bir oda bulur veya kurar. İzlemeyi açarsan oda kodunu bilenler oyuncuları ve skorları görebilir. Dünya sıralaması ve cihaz bildirimleri isteğe bağlıdır. Şikâyetler en fazla 30 gün saklanır.','Quick match joins or creates a public room. Enable spectating to share players and scores with code holders. Rankings and device alerts are opt-in. Reports are kept for up to 30 days.')+'</p>'+
    '<a href="'+(location.hostname==='erashustudio.com'?'../':'https://erashustudio.com/')+T('gizlilik','privacy')+'.html" target="_blank" rel="noopener noreferrer">'+T('Erashu Studio gizlilik metni','Erashu Studio privacy policy')+'</a>'+(back?btn('access',T('Geri','Back'),back):''));
}

function showProfile(){
  if(!account){intent=null;return access()}
  modal(T('Oyuncu kartı','Player card'),'<div class="person">'+avatar(me()?.skin)+'<b>'+esc(me()?.name)+'</b>'+btn('copy',esc(account.id)+icon('copy'),'id')+'</div><p>'+T('Bu kodu paylaşarak arkadaş ekleyebilirsin.','Share this code to add friends.')+'</p>'+
    (me()&&!me().muted?btn('manage',manageLabel())+btn('stats',T('Oyun istatistikleri','Game statistics')):'')+
    (canAlert()?btn('alerts',alertsOn()?T('Davet bildirimlerini kapat','Turn off invite alerts'):T('Davet bildirimlerini aç','Enable invite alerts'))+'<small>'+T('Yalnızca bu cihazda, salon sekmesi bağlıyken çalışır.','Only on this device while the room tab is connected.')+'</small>':'')+
    btn('secret',icon('key')+T('Cihazlar arası giriş','Sign in on another device'))+
    btn('classicPrompt',T('Klasik oyunları eşitle','Sync classic games'))+
    btn('logout',T('Çıkış yap','Sign out'))+btn('deletePrompt',T('Hesabı sil','Delete account'),'','danger'));
}
function drawFriends(){
  const box=$('friends');
  if(account&&!connected){
    box.innerHTML='<h2>'+icon('users')+T('Arkadaşlar','Friends')+'</h2><p>'+T('Bağlantı geri geldiğinde arkadaşlarının durumları yenilenecek.','Your friends’ status will refresh after reconnecting.')+'</p>'+
      btn('profile',T('Oyuncu kartı','Player card'));
    return;
  }
  if(!me()){
    box.innerHTML='<h2>'+icon('users')+T('Arkadaşlar','Friends')+'</h2><div class="welcome">'+avatar(0)+'<h3>'+T('Ekibini topla','Bring your crew')+'</h3><p>'+T('Tek kodla buluşun. Oyun değişse de odanız açık kalsın.','Meet with one code. Change games and keep the room.')+'</p>'+btn('access',icon('plus')+T('Hesap oluştur','Create account'),'register','primary')+btn('access',T('Giriş yap','Sign in'),'login','text')+'</div>';
    return;
  }
  if(me().muted){box.innerHTML='<p>'+T('Bu hesap için sosyal erişim askıya alındı.','This account’s social access is suspended.')+'</p>'+btn('privacy',T('İletişim ve gizlilik','Contact and privacy'));return}
  const people=model.friends.slice().sort((a,b)=>Number(b.online)-Number(a.online));
  const invitations=model.invites.filter(i=>i.expires>now()&&!room).map(i=>'<div class="person"><div>'+esc(i.name)+'<small>'+title(i.game)+'</small></div>'+btn('join',T('Katıl','Join'),i.code,'primary')+'</div>').join('');
  const requests=model.incoming.map(p=>'<div class="person"><div>'+esc(p.name)+'<small>'+T('Arkadaş isteği','Friend request')+'</small></div>'+btn('accept',T('Kabul','Accept'),p.id)+btn('decline',T('Reddet','Decline'),p.id,'text')+'</div>').join('');
  const friends=people.map(f=>'<div class="person"><span class="initial">'+esc(f.name[0])+'</span><div>'+esc(f.name)+'<small class="'+(f.online?'live':'')+'">'+(f.online?T('Çevrimiçi','Online'):T('Çevrimdışı','Offline'))+'</small></div>'+
    (member(f.id)?'<small>'+T('Odada','In room')+'</small>':btn('invite',T('Davet et','Invite'),f.id,'outline',!connected||!!room&&room.phase!=='lobby'))+'</div>').join('');
  box.innerHTML='<div class="split"><h2>'+T('Arkadaşlar','Friends')+' <small>'+people.filter(f=>f.online).length+'/'+people.length+'</small></h2>'+btn('add',icon('plus')+T('Ekle','Add'))+'</div>'+
   '<div class="list">'+invitations+requests+friends+(!people.length?'<p>'+T('Oyuncu kodunu paylaş veya bir arkadaşının kodunu ekle.','Share your code or enter a friend’s code.')+'</p>'+btn('copy',esc(me().id)+icon('copy'),'id','code'):'')+'</div>'+
   btn('groups',icon('users')+T('Gruplarım','My groups')+' · '+model.groups.length+icon('arrow'),'','wide');
}
function manageFriends(){
  modal(T('Arkadaş ekle','Add friend'),'<p>'+T('Senin kodun','Your code')+'</p>'+btn('copy',me().id+icon('copy'),'id')+
   '<form data-form="add"><label>'+T('Arkadaşının oyuncu kodu','Friend’s player code')+'<input name="id" placeholder="ABCDEFGH" minlength="8" maxlength="8" autocapitalize="characters" autocomplete="off" required></label><button class="primary">'+T('İstek gönder','Send request')+'</button></form>'+
   [...model.outgoing,...model.friends].map(f=>'<div class="person"><div>'+esc(f.name)+'<small>'+esc(f.id)+'</small></div>'+(model.friends.includes(f)?btn('remove',T('Arkadaşlıktan çıkar','Unfriend'),f.id,'text'):btn('decline',T('Geri çek','Cancel'),f.id))+'</div>').join(''));
}
function groups(){
  modal(T('Gruplarım','My groups'),'<p>'+T('Sadece senin gördüğün davet listeleri. En fazla 11 arkadaş seç.','Private invite lists only you can see. Choose up to 11 friends.')+'</p>'+
    model.groups.map(g=>'<div class="person"><div>'+esc(g.name)+'<small>'+g.ids.map(id=>esc(model.friends.find(f=>f.id===id)?.name)).join(', ')+'</small></div>'+btn('inviteGroup',T('Davet et','Invite'),g.id,'outline')+btn('ungroup',T('Sil','Delete'),g.id,'text')+'</div>').join('')+
    (model.friends.length?'<form data-form="group"><label>'+T('Grup adı','Group name')+'<input name="name" minlength="2" maxlength="20" required></label>'+model.friends.map(f=>'<label class="check"><input type="checkbox" value="'+f.id+'" name="ids">'+esc(f.name)+'</label>').join('')+'<button class="primary">'+T('Grup oluştur','Create group')+'</button></form>':btn('add',T('Arkadaş ekle','Add friend'))));
}
function drawJourney(){
  const p=me()?.progress;
  const meter=p?'<progress aria-label="'+T('Lig puanı','League points')+'" max="'+(p.next?p.next-p.start:1)+'" value="'+(p.next?p.points-p.start:1)+'"></progress><b>'+p.points+(p.next?' / '+p.next:'')+'</b>':'';
  const league=p?ranks()[p.rank]:T('Sezon ligi','Season league');
  const tasks=p?[[T('2 maç bitir','Finish 2 matches'),p.today,2,30],[T('Bir maç kazan','Win a match'),p.dayWins,1,20],[T('8 maç bitir','Finish 8 matches'),p.weekly,8,80],[T('3 farklı oyun oyna','Play 3 different games'),p.weeklyGames.length,3,60]]:[];
  const task=(a,i)=>'<div class="quest"><small>'+(i<2?T('Günlük','Daily'):T('Haftalık','Weekly'))+' · '+a[3]+' XP</small><span>'+a[0]+'</span><b>'+(a[1]>=a[2]?'✓':a[1]+'/'+a[2])+'</b></div>';
  $('journey').innerHTML='<div class="season"><span class="medal rank'+(p?.rank||0)+'">'+icon('star')+'</span><div><small>'+(p?T('Sezon ','Season ')+p.season:'ERASHU ARCADE')+'</small><h3>'+league+'</h3></div>'+meter+'</div>'+
    (p?tasks.slice(0,2).map(task).join(''):'<p>'+T('Arkadaşlarınla oyna, görevleri tamamla, SHU kostümlerini aç.','Play together, complete quests and unlock SHU costumes.')+'</p>')+
    '<div class="career-links">'+btn('career',icon('cup')+T('Kariyer','Career')+icon('arrow'))+
      (p&&!me().muted?btn('board',T('Dünya sıralaması','Global rankings')):'')+'</div>';
  if(p) $('journey').dataset.quests=tasks.map(task).join('');
}
function career(){
  if(!me())return access();
  const p=me().progress;
  const prize=p.last?'<p>'+esc(p.last.season)+' · '+ranks()[p.last.rank]+' · '+skins()[p.last.prize]+' +'+(p.last.rank+1)*50+' XP</p>':'';
  modal(T('Kariyer','Career')+' · '+ranks()[p.rank],'<p>'+p.xp+' XP · '+p.plays+T(' maç · ',' matches · ')+p.wins+T(' galibiyet · ',' wins · ')+p.crowns+T(' kupa',' cups')+'</p>'+
    (model.settings?.season===false?'<p>'+T('Lig puanları şu anda duraklatıldı.','League scoring is paused.')+'</p>':'')+
    weekly()+btn('stats',T('Oyun istatistikleri','Game statistics'))+
    '<div class="quests">'+$('journey').dataset.quests+'</div><h3>'+T('SHU kostümleri','SHU costumes')+'</h3><div class="skins">'+skins().map((n,i)=>btn('skin',avatar(i)+n+'<small>'+(me().skin===i?'✓':p.skins.includes(i)?T('Giy','Wear'):T('Kilitli','Locked'))+'</small>',i,'',!p.skins.includes(i)||me().skin===i)).join('')+'</div>'+
    '<p>'+T('Lig eşikleri','League thresholds')+' · '+ranks().map((n,i)=>n+' '+[0,100,300,600,1000][i]).join(' · ')+'</p>'+
    '<p>'+T('Günde en fazla 120 lig puanı. Günler Türkiye saatiyle 00.00’da, haftalar pazartesi başlar. Her ay sıralama yenilenir. Yeni liglerde bir kostüm, sezon bitiminde puanına göre bir sonraki kostüm ve XP kazanırsın.','Up to 120 league points daily. Days start at midnight in Türkiye, weeks on Monday. Monthly reset. Earn a costume for each tier, then the next outfit and XP after a scoring season.')+'</p>'+prize);
}
const names=()=>Object.fromEntries(room.members.map(m=>[m.id,m.name]));
function tournament(){
  const t=room?.tournament;
  if(!t)return '';
  return '<div class="cup">'+icon('cup')+T('Özel turnuva · ','Private cup · ')+t.rounds+'/3 · '+(t.finished?T('Kazanan · ','Winner · ')+(t.winners.map(playerName).join(', ')||'—'):T('Galibiyet 3 puan, katılım 1 puan','Win 3 pts, play 1 pt'))+'<div>'+room.members.slice().sort((a,b)=>(t.points[b.id]||0)-(t.points[a.id]||0)).map(m=>esc(m.name)+' <b>'+(t.points[m.id]||0)+'</b>').join(' &nbsp; ')+'</div></div>';
}
function lobby(){
  const g=catalog[room.game], self=member(me().id);
  const count=room.members.length;
  const all=count>=g.min && room.members.every(m=>m.online&&(m.ready||m.id===room.host));
  const mode=room.tournament && !room.tournament.finished;
  const lead=host()?btn('start',icon('game')+T('Başlat','Start'),'','primary',!connected||!all||mode&&g.coop)+
    (model.settings?.tournaments===false&&!room.tournament?'':btn('tournament',icon('cup')+(room.tournament?T('Turnuvayı kapat','End cup'):T('Turnuva kur','Start cup'))))+
    btn('watchable',room.watchable?T('İzlemeyi kapat','Disable spectating'):T('İzlemeyi aç','Allow spectators')):btn('ready',self?.ready?T('Hazır değilim','Not ready'):T('Hazırım','Ready'),'','primary',!connected);
  return '<div class="lobby"><div class="split"><div><small>'+T('ODA KODU','ROOM CODE')+'</small>'+btn('copy',room.code+icon('copy'),'code','code')+'</div>'+btn('copy',T('Bağlantıyı kopyala','Copy link'),'url')+btn('leave',T('Ayrıl','Leave'),'','text')+'</div>'+
    '<p>'+(room.quick?T('Hızlı eşleşme · Herkese açık','Quick match · Public'):T('Özel oda','Private room'))+' · '+(room.watchable?T('Kodla izleme açık · ','Spectating on · ')+room.viewers+'/8':T('İzleme kapalı','Spectating off'))+'</p>'+
    '<div class="lobbygame"><span class="scene '+room.game+'"></span><div><small>'+range(room.game)+'</small><h2>'+title(room.game)+'</h2><p>'+info(room.game)+'</p></div></div>'+
    '<div class="players">'+room.members.map(m=>'<div class="person">'+avatar(m.skin)+'<div>'+esc(m.name)+'<small class="'+(m.online&&(m.ready||m.id===room.host)?'live':'')+'">'+(!m.online?T('Bağlanıyor','Reconnecting'):m.id===room.host?T('Oda lideri','Host'):m.ready?T('Hazır','Ready'):T('Bekleniyor','Waiting'))+'</small></div></div>').join('')+'</div>'+tournament()+
    '<div class="actions">'+lead+'</div><p>'+(mode&&g.coop?T('Turnuva için SHU Party veya SHU Royale seç.','Select SHU Party or SHU Royale for the cup.'):count<g.min?T('Gereken oyuncu sayısı · ','Players needed · ')+(g.min-count):host()?T('Oyunu aşağıdan değiştirebilirsin. Değişiklikte herkes yeniden hazır olur.','Switch below. Everyone will need to ready up again.'):T('Oyun seçimini oda lideri yapar.','The host chooses the game.'))+'</p></div>';
}
function emoteRow(){
  return '<div class="reactions">'+reactions().map((r,i)=>btn('react',r,i)).join('')+btn('manage',manageLabel(),'','text')+'</div>';
}
function endSolo(){
  clearTimeout(offlineTimer);stopGame?.();stopGame=null;offline=null;
}
function soloStep(action){
  if(!offline)return;
  const stamp=Date.now();
  tick(offline,stamp);
  if(action&&!offline.finished)act(offline,'solo',action,stamp);
  clearTimeout(offlineTimer);
  if(!offline.finished)offlineTimer=setTimeout(()=>soloStep(),Math.max(10,offline.deadline-Date.now()+5));
  paint();
}
function play(){
  const solo=!!offline;
  const g=solo?view(offline,'solo'):room.match;
  const bar='<div class="split playbar"><h2>'+title(g.id)+'</h2><small>'+(solo?T('Antrenman · puansız','Practice · unranked'):room.code)+'</small>'+btn(solo?'soloEnd':'leave',T('Ayrıl','Leave'),'','text')+'</div>';
  let end='';
  if(g.finished){
    const r=me()?.progress?.reward;
    const earned=!solo && r && now()-r.at<20000 && r.at>=g.startAt;
    end='<div class="actions">'+(earned?'<b>+'+r.xp+' XP · +'+r.earned+T(' lig puanı',' league points')+'</b>':'')+(solo?btn('solo',T('Tekrar oyna','Replay'),g.id,'primary'):host()?btn('lobby',T('Lobiye dön','Back to lobby'),'','primary'):'<p>'+T('Liderin lobiye dönmesi bekleniyor.','Waiting for the host.')+'</p>')+'</div>';
  }
  $('stage').innerHTML=bar+'<div id="board"></div>'+end+(solo?'':tournament()+emoteRow());
  stopGame=render($('board'),g,{me:solo?'solo':me().id,names:solo?{solo:me()?.name||'SHU'}:names(),skins:solo?{solo:me()?.skin||0}:Object.fromEntries(room.members.map(m=>[m.id,m.skin])),lang:T('tr','en'),now:solo?Date.now:now,send:action=>solo?soloStep(action):send('act',{action})});
}
function paint(){
  document.documentElement.lang=T('tr','en');
  document.title=T('Arkadaş Odası','Friends Room')+' • Erashu Arcade';
  $('lang').textContent=T('TR','EN');
  $('lang').title=T('English','Türkçe');
  $('nav').innerHTML='<a href="oyunlar.html?lang='+T('tr','en')+'">'+icon('game')+T('Oyunlar','Games')+'</a><span>'+icon('users')+T('Arkadaş Odası','Friends Room')+'</span>';
  document.querySelector('footer button').textContent=T('Veri ve gizlilik','Data and privacy');
  $('profile').innerHTML=avatar(me()?.skin)+'<span>'+esc(me()?.name||T('Giriş','Sign in'))+'</span>';
  $('profile').setAttribute('aria-label',me()?.name||T('Giriş','Sign in'));
  $('network').hidden=navigator.onLine&&(!account||connected);
  $('network').textContent=$('network').hidden?'':!navigator.onLine?T('Çevrimdışısın. Son Tren ve Karanlık Koridor antrenmanları açık.','Offline. Last Train and Dark Corridor practice available.'):T('Sosyal sunucuya yeniden bağlanılıyor…','Reconnecting to the social server…');
  if(account&&!connected&&delay>=60000&&navigator.onLine)$('network').innerHTML= T('Sosyal sunucuya ulaşılamadı. ','Server unavailable. ')+btn('retry',T('Tekrar dene','Retry'));
  stopGame?.();stopGame=null;
  const playing=!!(offline||room?.match||room?.spectating);
  $('app').classList.toggle('playing',playing);
  document.body.classList.toggle('in-match',playing);
  if(room?.spectating) spectator();
  else if(playing) play();
  else if(room) $('stage').innerHTML=lobby()+emoteRow();
  else {
    const party=selected==='party';
    const unavailable=!navigator.onLine||!!me()?.muted;
    const headline=party?'SHU<br>PARTY':title(selected);
    $('stage').innerHTML='<div class="hero '+(party?'main-art':'other')+'">'+(party?'':'<span class="scene '+selected+'"></span>')+
     '<div class="copy"><div class="eyebrow">'+icon('users')+range(selected)+'</div><h1>'+headline+'</h1><p>'+(party?T('Beş mini oyun, tek oda.','Five mini-games, one room.'):info(selected))+'</p>'+
     '<div class="actions">'+btn('create',icon('plus')+T('Oda kur','Create room'),selected,'primary',unavailable)+btn('joinPrompt',icon('key')+T('Kodla katıl','Join with code'),'','',unavailable)+
     btn('quick',T('Hızlı eşleşme','Quick match'),selected,'quick',unavailable)+
     (catalog[selected].min===1?btn('solo',T('Tek oyna','Play solo'),selected,'solo'):'')+'</div></div></div>';
  }
  drawFriends();
  $('catalog').innerHTML=Object.keys(catalog).map(id=>'<button data-do="select" data-v="'+id+'" aria-pressed="'+(id===selected)+'"'+(room&&(!host()||room.members.length>catalog[id].max||room.tournament&&!room.tournament.finished&&catalog[id].coop)?' disabled':'')+'><span class="scene '+id+'"></span><span class="label">'+title(id)+'<small>'+range(id)+'</small></span></button>').join('');
  drawJourney();
  const current=offline||room?.match||room?.feed;
  const round=current&&!current.finished?current.id+'-'+current.startAt+'-'+current.round:'';
  if(round&&round!==lastRound&&innerWidth<=960&&!dialog.open){
    const timer=$('board')?.querySelector('[data-timer]')?.getBoundingClientRect();
    if(timer&&(timer.top<0||timer.bottom>innerHeight))$('board').scrollIntoView({block:'start'});
  }
  lastRound=round;
}

function joinForm(code=''){
  modal(T('Kodla katıl','Join with code'),'<form data-form="join"><label>'+T('6 karakterli oda kodu','Six-character room code')+'<input name="code" required minlength="6" maxlength="6" autocomplete="off" autocapitalize="characters" placeholder="ABC234" value="'+esc(code)+'"></label><label class="check"><input name="watch" type="checkbox">'+T('İzleyici olarak katıl','Join as a spectator')+'</label><button class="primary">'+T('Katıl','Join')+'</button></form>');
}
function promptConfirm(label,body,action,value='') {
  modal(label,'<p>'+body+'</p>'+btn(action,label,value,'primary')+btn('close',T('Vazgeç','Cancel')));
}
document.addEventListener('click',async e=>{
  const node=e.target.closest('[data-do]');if(!node||node.disabled)return;
  const {do:a,v}=node.dataset;
  switch(a){
    case 'close':dialog.close();intent=null;break;
    case 'language':en=!en;save('ea2.en',en,true);url.searchParams.set('lang',T('tr','en'));history.replaceState(null,'',url.pathname+url.search);paint();break;
    case 'access':access(v);break;
    case 'privacy':privacy(v);break;
    case 'profile':showProfile();break;
    case 'retry':delay=1000;openSocket();paint();break;
    case 'secret':showKey();break;
    case 'classicPrompt':
      promptConfirm(T('Klasik oyunları eşitle','Sync classic games'),T('Bu cihazdaki 16 oyunun rekorları, madalyaları, kariyer istatistikleri ve XP’si hesabındaki en iyi değerlerle birleştirilir. Diğer cihazında da bu işlemi yap. Sadece kendi cihazında kullan. Eski lig, harcanabilir bakiye ve ayarlar aktarılmaz.','Merge the best local records, medals, career statistics and XP from 16 games with your account. Repeat on your other device. Only use on your own devices. Legacy league, spendable balances and settings stay local.'),'classic');break;
    case 'classic':
      try{send('classic',{data:takeClassic(localStorage)})}catch{say(T('Depolama alanı açılamadı.','Storage unavailable.'))}
      break;
    case 'logout':promptConfirm(T('Çıkış yap','Sign out'),T('Anahtarını kaydettiğinden emin ol. Bu cihazın kayıtlı anahtarı kaldırılacak.','Save your key first. Signing out removes the saved key from this device.'),'logoutConfirmed');break;
    case 'logoutConfirmed':if(connected)send('logout');forget();break;
    case 'deletePrompt':modal(T('Hesabı sil','Delete account'),'<p>'+T('Arkadaşların, profilin ve tüm sosyal ilerlemen kalıcı olarak silinecek.','Friends, profile and social progress will be permanently deleted.')+'</p><form data-form="delete"><label>'+T('Doğrulamak için gizli anahtarını gir','Enter your secret key to confirm')+'<input type="password" autocomplete="off" required name="secret" minlength="48" maxlength="48"></label><button class="danger">'+T('Kalıcı olarak sil','Delete permanently')+'</button></form>');break;
    case 'add':manageFriends();break;
    case 'groups':groups();break;
    case 'career':career();break;
    case 'skin':send(a,{value:Number(v)});dialog.close();break;
    case 'copy':{
      const val=v==='id'?account.id:v==='secret'?account.secret:v==='code'?room.code:roomLink();
      try{await navigator.clipboard.writeText(val);say(T('Kopyalandı.','Copied.'))}catch{say(T('Metni seçip kopyala.','Select the text to copy it.'))}
      break;
    }
    case 'select':
      if(room)send('switch',{game:v});
      else {selected=v;paint();if(window.innerWidth<800)$('stage').scrollIntoView({block:'nearest'})}
      break;
    case 'create':case 'quick':requireUser(a,{game:v});break;
    case 'watchable':send(a,{value:!room.watchable});break;
    case 'stats':stats();break;
    case 'manage':manage();break;
    case 'report':reportPrompt(v);break;
    case 'reportReason':{const [id,reason]=v.split('-');dialog.close();send('report',{id,reason});break}
    case 'block':promptConfirm(T('Oyuncuyu engelle','Block player'),T('Arkadaşlık ve davetler kaldırılır. Aynı odadaysanız odadan ayrılırsın ve maç iptal olabilir.','Friendship and invites will be removed. You will leave a shared room and the match may be cancelled.'),'blockConfirmed',v);break;
    case 'unblock':case 'blockConfirmed':dialog.close();send(a==='unblock'?a:'block',{id:v});break;
    case 'board':clearTimeout(boardWait);send(a);break;
    case 'ranking':send(a,{value:!me().ranking});break;
    case 'alerts':await toggleAlerts();break;
    case 'joinPrompt':joinForm();break;
    case 'join':requireUser('join',{code:v});break;
    case 'start':case 'lobby':send(a);break;
    case 'ready':send('ready',{value:!member(me().id).ready});break;
    case 'leave':if(room?.spectating)send('leave');else if(room?.phase==='playing'||room?.tournament&&!room.tournament.finished)promptConfirm(T('Odadan ayrıl','Leave room'),T('Ayrılırsan devam eden maç ve varsa turnuva iptal olur.','Leaving cancels the ongoing game and cup.'),'leaveConfirmed');else send('leave');break;
    case 'leaveConfirmed':dialog.close();send('leave');break;
    case 'tournament':
      if(room.tournament)promptConfirm(T('Turnuvayı kapat','End cup'),T('Turnuva tablosu temizlenecek.','The cup standings will be cleared.'),'cupOff');
      else promptConfirm(T('Turnuva başlat','Start cup'),T('Üç maçlık özel seri. SHU Party ve SHU Royale arasında geçiş yapabilirsin. İlk maçtan sonra kadro kilitlenir.','Three private matches. Switch between SHU Party and SHU Royale. The roster locks after the first match.'),'cupOn');
      break;
    case 'cupOn':case 'cupOff':dialog.close();send('tournament',{value:a==='cupOn'});break;
    case 'react':send('react',{value:Number(v)});break;
    case 'inviteGroup':case 'invite':
      dialog.close();
      if(!room){
        intent={t:a,data:{id:v},afterRoom:true};
        if(!send('create',{game:selected}))intent=null;
      }else send(a,{id:v});
      break;
    case 'remove':promptConfirm(T('Arkadaşlıktan çıkar','Unfriend'),T('Bu oyuncu özel gruplarından da çıkarılacak.','This player will also leave your lists.'),'removeConfirmed',v);break;
    case 'removeConfirmed':case 'decline':case 'accept':case 'ungroup':dialog.close();send(a==='removeConfirmed'?'remove':a,{id:v});break;
    case 'solo':intent=null;endSolo();offline=start(v,['solo'],Date.now());soloStep();break;
    case 'soloEnd':endSolo();paint();break;
  }
});
dialog.addEventListener('cancel',()=>{intent=null});
dialog.addEventListener('submit',e=>{
  e.preventDefault();
  const f=new FormData(e.target),t=e.target.dataset.form;
  const read=k=>String(f.get(k)||'').trim();
  const id=read('id').toUpperCase();
  if(t==='login'||t==='register'){
    if(!navigator.onLine)return say(T('Giriş için internet gerekli.','Sign-in requires internet.'));
    if(loginDraft)return;
    const msg=t==='login'?{t,id,secret:read('secret')}:{t,name:read('name')};
    loginDraft={msg,remember:f.has('remember')};say(T('Bağlanıyor…','Connecting…'));
    if(sock?.readyState===1){expectAuth(sock);sock.send(JSON.stringify(msg))}else openSocket();
    return;
  }
  if(t==='delete')return send(t,{secret:read('secret')});
  if(t==='group'&&!f.getAll('ids').length)return problems('group');
  dialog.close();
  if(t==='join')requireUser(f.has('watch')?'watch':t,{code:read('code').toUpperCase()});
  if(t==='add')send(t,{id});
  if(t==='group')send(t,{name:read('name'),ids:f.getAll('ids')});
});
paint();
if(account)openSocket();
function followInvite(){
  if(!/^#oda=/i.test(location.hash))return;
  const code=location.hash.slice(5).toUpperCase();
  history.replaceState(null,'',url.pathname+url.search);
  if(!/^[A-Z2-9]{6}$/.test(code))return problems('room');
  if(room)return room.code===code?undefined:problems('seated');
  if(dialog.open||offline)return say(T('Önce açık işlemi bitir. Oda kodu ','Finish your current action first. Room code ')+code);
  joinForm(code);
}
window.addEventListener('hashchange',followInvite);
followInvite();
