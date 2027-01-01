// A local check. Never import the account client, record scores or send a report.
import {catalog,start,act,view,render} from './games.js?v=19';
const $=id=>document.getElementById(id);
const root=document.documentElement;
const en=new URLSearchParams(location.search).get('lang')==='en';
const t=(tr,english)=>en?english:tr;
const lang=root.lang=t('tr','en');
const title=t('Cihaz testi','Device check');
const page='sosyal.html?lang='+lang;
document.title=title+' • Erashu Arcade';
$('profile').remove();
$('lang').textContent=t('EN','TR');
$('lang').onclick=()=>location.replace('sosyal.html?cihaz=1&lang='+t('en','tr'));
$('nav').remove();
$('app').className='playing';
document.querySelector('footer button').remove();
$('device-check').textContent=t('Arkadaş odasına dön','Back to the room');
$('device-check').href=page;
const offlineStart=!navigator.onLine;
const rows={
  cache:t('Çevrimdışı dosyalar','Offline files'),
  offline:t('İnternetsiz açılış','Offline launch'),
  storage:t('Yerel kayıt','Local saving'),
  touch:t('Dokunma','Touch'),
  portrait:t('Dikey görünüm','Portrait'),
  landscape:t('Yatay görünüm','Landscape'),
  screen:t('Tam ekran veya uygulama','Fullscreen or app'),
  tren:catalog.tren[lang],
  koridor:catalog.koridor[lang]
};
const stage=$('stage');
stage.innerHTML=`<section class="ea-device" id="checks">
  <div class="ea-check-head"><div><div class="eyebrow">ERASHU ARCADE</div>
  <h1>${title}</h1></div><img src="shu.webp" width="112" height="100" alt=""></div>
  <p>${t('Telefonu yan çevirip geri döndür. İki oyunda da birer hamle yap. Tam ekranı üst menüden veya ana ekrana eklediğin uygulamada dene.','Rotate your phone and turn it back. Make one move in each game. Try fullscreen in the top bar or open the installed app.')}</p>
  <div class="ea-check-actions">${['tren','koridor'].map((id,i)=>`<button data-try="${id}" class="${i?'outline':'primary'}">${catalog[id][lang]}</button>`).join('')}</div>
  <dl>${Object.entries(rows).map(([id,label])=>`<div><dt>${label}</dt><dd id="test-${id}"></dd></div>`).join('')}</dl>
  <p id="ea-hint"></p><p>${t('Test puanını değiştirmez. Sonuçları yalnızca sen görürsün. Sayfa yenilenince test sıfırlanır.','This check does not affect your score. Results are private and reset on reload.')}</p>
  <div class="ea-check-actions"><button id="copy">${t('Sonuçları kopyala','Copy results')}</button>
  <a href="${page}">${t('Odaya dön','Back to room')}</a></div>
  <p id="outcome" role="status"></p><textarea hidden readonly id="manual" aria-label="${t('Test sonuçları','Results')}"></textarea>
  </section>
  <div id="trial" hidden><div class="playbar split"><h2 id="test-title"></h2><button id="return">${t('Geri','Back')}</button></div>
  <div id="board"></div></div>`;
const pending=t('Bekliyor','Pending');
const ready=t('Geçti','Passed');
const fail=t('Kullanılamıyor','Unavailable');
function set(id,status,detail) {
  const el=$('test-'+id);
  el.dataset.result=status;
  el.textContent=detail||({pass:ready,fail,wait:pending})[status];
}
for(const id in rows)set(id,'wait');
set('offline',offlineStart?'pass':'wait',offlineStart?ready:t('Çevrimiçi açıldı','Started online'));
function checkCache(){
  const state=root.dataset.eaCache;
  const ok=state==='ready';
  set('cache',ok?'pass':state?'fail':'wait');
  $('ea-hint').textContent= !state?t('Çevrimdışı dosyalar kontrol ediliyor…','Checking offline files…'):
    !ok?t('İnternete bağlan. Tarayıcıda depolama iznini kontrol edip tüm Arcade sekmelerini kapat ve tekrar aç.','Connect to the internet, check storage access and reopen all Arcade tabs.'):
    offlineStart?t('Sayfa internetsiz açıldı. İki oyunu da bu şekilde deneyebilirsin.','Page opened offline. Try both games while disconnected.'):
    t('İnternetsiz açılışı denemek için önce sonuçlarını kopyala. Sonra Wi-Fi ve mobil veriyi kapatıp bu sayfayı yenile.','Copy your results first. Turn off Wi-Fi and mobile data and reload this page to check offline launch.');
}
window.addEventListener('arcade-cache',checkCache);
checkCache();
try {
  const key='ea.device.test.'+crypto.randomUUID();
  localStorage.setItem(key,'1');
  const valid=localStorage.getItem(key)==='1';
  localStorage.removeItem(key);
  set('storage',valid?'pass':'fail');
} catch {set('storage','fail')}
addEventListener('pointerup',e=>{if(e.isTrusted&&e.pointerType==='touch')set('touch','pass')},{passive:true});
function measure(){
  const w=root.clientWidth,h=root.clientHeight;
  const fits=root.scrollWidth<=w+1 && stage.scrollWidth<=stage.clientWidth+1;
  const id=w>h?'landscape':'portrait';
  set(id,fits?'pass':'fail',w+' × '+h+' · '+(fits?ready:t('Taşma','Overflow')));
  if(document.fullscreenElement||navigator.standalone||matchMedia('(display-mode: standalone)').matches)set('screen','pass');
  else if(!document.fullscreenEnabled&&$('test-screen').dataset.result!=='pass')set('screen','wait',t('Ana ekrandan dene','Try home screen'));
}
for(const name of ['resize','pageshow','fullscreenchange'])window.addEventListener(name,()=>requestAnimationFrame(measure));
requestAnimationFrame(measure);
let dispose,expiry,origin;
function end(note=''){
  clearTimeout(expiry);dispose?.();dispose=null;
  $('board').replaceChildren();
  $('trial').hidden=true;$('checks').hidden=false;
  document.body.classList.remove('in-match');
  $('outcome').textContent=note;
  origin?.focus({preventScroll:true});
  measure();
  $('test-'+origin.dataset.try).scrollIntoView({block:'center'});
}
$('return').onclick=()=>end();
for(const button of stage.querySelectorAll('[data-try]')) button.onclick=()=>{
  origin=button;
  const id=button.dataset.try;
  const game=start(id,['self']);
  $('checks').hidden=true;$('trial').hidden=false;
  $('test-title').textContent=catalog[id][lang];
  document.body.classList.add('in-match');
  dispose=render($('board'),view(game,'self'),{me:'self',names:{self:'SHU'},lang,send:a=>{
    if(!act(game,'self',a))return;
    set(id,'pass',offlineStart&&!navigator.onLine?t('Geçti · çevrimdışı','Passed · offline'):ready);
    end(t('Hamle algılandı.','Move registered.'));
  }});
  expiry=setTimeout(()=>end(t('Süre doldu. Bir kez daha dene.','Time is up. Please try again.')),Math.max(0,game.deadline-Date.now()));
  $('board').scrollIntoView({block:'start'});
};
$('copy').onclick=async()=>{
  const summary=['Erashu Arcade • '+title,...Object.entries(rows).map(([id,label])=>label+' — '+$('test-'+id).textContent)].join('\n');
  try {
    await navigator.clipboard.writeText(summary);
    $('manual').hidden=true;
    $('outcome').textContent=t('Sonuçlar kopyalandı.','Results copied.');
  }catch{
    $('outcome').textContent=t('Metni seçip kopyala.','Select and copy the text.');
    $('manual').value=summary;$('manual').hidden=false;$('manual').select();
  }
};
