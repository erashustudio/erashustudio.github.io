(()=>{
'use strict';
const A=window.ArcadePlayer,nav=document.querySelector('.mast nav');
if(!A||!nav)return;
const $=sel=>document.querySelector(sel),tr=()=>document.documentElement.lang!=='en',T=(a,b)=>tr()?a:b;
const safe=s=>String(s).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const paths={
 cup:'M6 4h12v5a6 6 0 0 1-12 0z M6 6H2c0 4 2 6 5 6 M18 6h4c0 4-2 6-5 6 M12 15v5 M7 21h10',
 person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2',
 star:'M12 2l3.1 6.45 7.15 1-5.1 5.05 1.2 7-6.35-3.3L5.65 21.5l1.2-7-5.1-5.05 7.15-1z',
 fire:'M12 2c1 5-5 7-3 11-1 0-3-1-3-4-6 9 4 16 10 12 6-3 5-11 0-15 1 3 0 4-1 5 0-4-1-6-3-9Z',
 crown:'M3 6l5 5 4-7 4 7 5-5-2 12H5z M6 21h12',
 medal:'M5 3h14l-2 6-5 3-5-3z M12 11a5.5 5.5 0 1 0 .01 0 M9 3l3 8 3-8',
 globe:'M12 2a10 10 0 1 0 .01 0 M12 2c-6 4-6 16 0 20 6-4 6-16 0-20 M2 12h20',
 compass:'M12 2a10 10 0 1 0 .01 0 M17 7l-3 7-7 3 3-7z',
 gem:'M2 9l5-6h10l5 6-10 12z M2 9h20M12 3L8 9l4 12 4-12z',
 bolt:'M13 2 4 14h7l-1 8 10-13h-7z',
 close:'M5 5l14 14M19 5 5 19', edit:'M4 16 17 3l4 4-13 13-5 1z M14 6l4 4',
 right:'m9 6 6 6-6 6',sync:'M20 10a8 8 0 1 0-1 7 M20 4v6h-6',
 check:'m4 12 5 5L20 6',bars:'M4 20v-9h4v9m2 0V4h4v16m2 0v-6h4v6',
 dice:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2 M8 8h.01 M12 12h.01 M16 16h.01 M16 8h.01 M8 16h.01'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
const face=n=>'<i aria-hidden="true" class="ea-face ea-s'+(Number(n)&7)+'"></i>';
const progress=(v,max,label='XP')=>'<progress aria-label="'+label+'" max="'+max+'" value="'+v+'"></progress>';
const small=(cmd,k,label)=>'<button class="ea-icon" data-ea="'+cmd+'" title="'+label+'" aria-label="'+label+'">'+icon(k)+'</button>';
const button=(cmd,name,cls='soft')=>'<button class="'+cls+'" data-ea="'+cmd+'">'+name+'</button>';
const hub=document.createElement('dialog');hub.id='ea-hub';hub.setAttribute('aria-label',T('Oyuncu merkezi','Player hub'));
document.body.append(hub);
const menu=document.createElement('div');menu.id='ea-menu';nav.insertBefore(menu,$('#language'));
let page='',seq=0,draft=null,busy=false;
function header(){
 const p=A.player(),lv=A.level(p.xp);
 menu.innerHTML='<button class="ea-league" data-ea="league" aria-label="'+T('Haftalık lig','Weekly league')+'">'+icon('cup')+'<span>'+T('Haftalık lig','Weekly league')+'</span></button>'+
 '<button class="ea-me" data-ea="player" aria-label="'+T('Oyuncu profili','Player profile')+'">'+face(p.avatar)+'<span><b>'+A.nickname(p.alias)+'</b><small>'+T('Seviye ','Level ')+lv.n+progress(lv.now,lv.cost)+'</small></span></button>';
}
function reward(b){
 const title=T(b.tr,b.en),desc=T(b.desc,b.eng);
 return '<article class="ea-badge'+(b.date?' lit':'')+'"><i>'+icon(b.icon)+'</i><div><strong>'+title+'</strong><p>'+desc+'</p>'+
 (b.date?'<small>'+icon('check')+new Date(b.date).toLocaleDateString(T('tr-TR','en-GB'),{day:'numeric',month:'short',year:'numeric'})+'</small>':'<small>'+progress(b.n,b.goal,title)+' '+b.n+'/'+b.goal+'</small>')+'</div></article>'
}
function career(){
 const p=A.player(),lv=A.level(p.xp),alias=A.nickname(p.alias),count=Object.keys(p.unlocked).length;
 const stat=(n,label)=>'<div><b>'+n+'</b><span>'+label+'</span></div>';
 const list=A.badges(p),next=list.filter(x=>!x.date).sort((a,b)=>b.n/b.goal-a.n/a.goal)[0];
 const recent=Object.entries(p.history).filter(q=>q[1].plays).sort((a,b)=>b[1].last-a[1].last).slice(0,4);
 const rank=['Çaylak','Kaşif','Maceracı','Usta','Yıldız','Efsane'];
 const r=[0,3,6,12,25,40].filter(x=>lv.n>=x).length-1;
 return '<section class="ea-card"><div class="ea-orbit">'+face(p.avatar)+'<b>'+lv.n+'</b></div><div class="ea-id"><small>'+T('SEVİYE ','LEVEL ')+lv.n+'  /  '+T(rank[r],['Rookie','Explorer','Adventurer','Master','Star','Legend'][r])+'</small><h2>'+alias+'</h2>'+
 '<div class="ea-progress">'+progress(lv.now,lv.cost)+'<b>'+lv.now+' / '+lv.cost+' XP</b></div><p>'+(lv.left?T('Sonraki seviyeye '+lv.left+' XP kaldı.',lv.left+' XP to the next level.'):T('En yüksek seviye','Max level'))+'</p></div>'+small('edit','edit',T('Profili düzenle','Edit profile'))+'</section>'+
 '<div class="ea-stats">'+stat(p.plays,T('Oyun','Plays'))+stat(p.wins,T('Zafer','Wins'))+stat(p.best,T('En iyi seri','Best streak'))+stat(count+'/'+list.length,T('Başarı','Badges'))+'</div>'+
 (next?'<div class="ea-section"><h3>'+T('Sıradaki hedef','Next goal')+'</h3>'+button('badges',T('Tüm başarılar','All badges')+icon('right'),'ea-link')+'</div>'+reward(next):'')+
 (recent.length?'<div class="ea-section"><h3>'+T('Son oyunların','Recently played')+'</h3><small>'+p.xp+' XP</small></div>'+recent.map(([id,g])=>'<div class="ea-history"><img src="'+id+'.webp" alt=""><b>'+A.games[id][tr()?0:1]+'</b><small>'+g.plays+T(' oyun · ',' games · ')+g.wins+T(' zafer',' wins')+'</small></div>').join(''):
 '<div class="ea-welcome">'+icon('bolt')+'<p>'+T('Oyun bitirerek 25 XP, kazanarak 15 ek XP kazan. Açtığın her başarı 25 XP daha kazandırır.','Finish a game for 25 XP, add 15 XP for a win and earn 25 XP per new badge.')+'</p>'+button('close',T('Oyna','Play'),'soft')+'</div>')+
 '<p class="ea-note">'+(A.stored()?T('Profil, XP ve başarılar bu tarayıcıda saklanır.','Profile, XP and badges are saved in this browser.'):T('Kayıt kapalı. Bu sekme kapanınca ilerlemen silinecek.','Storage unavailable. Progress will be lost when this tab closes.'))+'</p>'
}
function medals(){
 const p=A.player(),all=A.badges(p),n=Object.keys(p.unlocked).length;
 return '<div class="ea-heading"><small>'+T('KOLEKSİYON','COLLECTION')+'</small><h2>'+T('Başarılar','Badges')+' <em>'+n+'/'+all.length+'</em></h2>'+progress(n,all.length,T('Açılan başarılar','Badges earned'))+'<p>'+T('Her yeni başarı +25 XP. Bir oyunu bitirince +25 XP, kazanırsan +15 XP daha alırsın.','Earn 25 XP per badge, 25 XP per finish and an extra 15 XP per win.')+'</p></div><div class="ea-grid">'+all.sort((x,y)=>y.date-x.date).map(reward).join('')+'</div>'
}
function editor(){
 const {alias,avatar}=draft;
 const select=(id,opts,n)=>'<select id="'+id+'" aria-label="'+T('Takma ad','Nickname')+' '+id.slice(-1)+'">'+opts.map((v,i)=>'<option value="'+i+'" '+(n===i?'selected':'')+'>'+v+'</option>').join('')+'</select>';
 return '<div class="ea-edit"><div class="ea-facepick">'+face(avatar)+'<div><small>'+T('OYUNCU KARTI','PLAYER CARD')+'</small><h2>'+A.nickname(alias)+'</h2></div></div><h3>'+T('Takma ad','Nickname')+'</h3><div class="ea-choose">'+select('ea-word1',A.first,alias>>4)+select('ea-word2',A.last,alias%16)+small('random','dice',T('Karıştır','Shuffle'))+'</div>'+
 '<h3>'+T('SHU avatarın','Your SHU avatar')+'</h3><div class="ea-skins">'+A.skins.map((s,i)=>'<button data-ea="skin" data-val="'+i+'" aria-label="'+T(...s)+'" title="'+T(...s)+'" aria-pressed="'+(i===avatar)+'">'+face(i)+'</button>').join('')+'</div><p class="ea-note">'+(A.token()?T('Takma adın ve avatarın haftalık ligde de güncellenir.','Your weekly league identity will also change.'):T('Takma adını ve avatarını istediğin zaman değiştirebilirsin.','Change your nickname and avatar at any time.'))+'</p><div class="ea-buttons">'+button('player',T('İptal','Cancel'))+button('save',icon('check')+T('Kaydet','Save'),'primary')+'</div></div>'
}
function refreshDraft(){
 draft.alias=Number($('#ea-word1').value)*16+Number($('#ea-word2').value);
 $('.ea-facepick h2').textContent=A.nickname(draft.alias);
 $('.ea-facepick i').className='ea-face ea-s'+draft.avatar;
 for(const b of hub.querySelectorAll('[data-ea="skin"]'))b.setAttribute('aria-pressed',String(Number(b.dataset.val)===draft.avatar))
}
function leagueRow(r,me){
 return '<div class="ea-row'+(me?' mine':'')+'"><i class="ea-pos">'+(r.rank?'#'+Number(r.rank):'—')+'</i>'+face(r.avatar)+'<div><b>'+A.nickname(r.alias)+(me?' · '+T('Sen','You'):'')+'</b><small>#'+safe(r.tag)+' · '+Number(r.wins)+'/'+Number(r.plays)+T(' zafer',' wins')+'</small></div><strong>'+Number(r.points)+' <small>'+T('P','pts')+'</small></strong></div>'
}
function rules(){
 return '<details class="ea-rules"><summary>'+T('Lig nasıl işliyor?','How does it work?')+'</summary><p>'+T('Her oyunda günün ilk 5 geçerli sonucu sayılır. 10 saniye ile 40 dakika arasındaki bir turu bitirmek 10, kazanmak 5 ek puan getirir. Aynı ekran modunda yalnızca bitirme puanı alınır. Prizma ve 10 Saniye Sonra’da her bölüm bir turdur.','The first 5 eligible results per game each day count. Finish a round lasting 10 seconds to 40 minutes for 10 points. A win adds 5. Shared-screen games award completion points only. Each Prism or 10 Seconds Later level counts as a round.')+'</p><p>'+T('Her gün 03.00’te yeni hakların açılır. Puanlar pazartesi 03.00’te sıfırlanır (Türkiye saati). Eşitlikte puana önce ulaşan öndedir. Yalnızca en son başlattığın tur sayılır. Yerel XP ayrı hesaplanır.','Daily limits reset at 00:00 UTC. The week starts Monday at 00:00 UTC. Earlier scores win ties. Only your latest active round counts. Local XP is separate.')+'</p></details>'
}
function boardBody(d){
 const date=new Date(d.resetAt).toLocaleDateString(T('tr-TR','en-GB'),{timeZone:'UTC',day:'numeric',month:'long'});
 const heading='<div class="ea-lead"><div><small>'+T('HAFTALIK LİG','WEEKLY LEAGUE')+'</small><h2>'+T('Liderlik tablosu','Leaderboard')+'</h2><p>'+Number(d.total)+T(' oyuncu · Yeni hafta ',' players · New week ')+date+'</p></div>'+small('league','sync',T('Yenile','Refresh'))+'</div>';
 const me=d.me;
 const join=me?(me.rank&&me.rank<=3?'':leagueRow(me,true)):'<div class="ea-invite"><p>'+T('Puan topla, ilk 50 arasına gir. Katılım isteğe bağlı.','Collect points and climb into the top 50. Joining is optional.')+'</p>'+button('confirm',T('Lige katıl','Join league'),'primary')+'</div>';
 return heading+join+rules()+(d.top.length?'<div class="ea-section"><h3>'+T('Bu haftanın en iyileri','This week’s leaders')+'</h3></div>'+d.top.slice(0,50).map(r=>leagueRow(r,me?.tag===r.tag)).join(''):'<div class="ea-empty">'+icon('cup')+'<h3>'+T('İlk sıra seni bekliyor','Take the first spot')+'</h3><p>'+T('Bu hafta henüz puan alan olmadı.','No points have been scored this week.')+'</p></div>')+
 (me?button('remove',T('Lig kaydımı sil','Delete my league entry'),'ea-danger'):'')
}
function confirm(remove){
 const p=A.player();
 return '<div class="ea-confirm">'+face(p.avatar)+'<h2>'+(remove?T('Ligden ayrıl?','Leave the league?'):A.nickname(p.alias))+'</h2><p>'+(remove?T('Lig kaydın ve haftalık puanların silinir. Cihazındaki XP ve başarılar kalır. Bu işlem geri alınamaz.','This permanently deletes your league entry and weekly points. Local XP and badges remain.'):
 T('Katılırsan takma adın, SHU avatarın, oyuncu kodun, haftalık puanın, oyun ve zafer sayın sıralamada herkese görünür. Süre ve sonuç bilgileri Cloudflare üzerinden işlenir.','Joining makes your nickname, SHU avatar, tag, weekly points, plays and wins public in the league. Cloudflare processes timing and results.'))+'</p>'+
 (remove?'':'<p>'+T('Hesap gerekmez. Bu tarayıcıdaki anahtarı silersen lig kaydına tekrar erişemezsin. Ligden istediğin an ayrılabilirsin. 30 gün etkinlik olmazsa lig kaydın silinir.','No account needed. Clearing browser data removes access to your entry. Leave at any time. Inactive entries expire after 30 days.')+' <a href="../'+T('gizlilik','privacy')+'.html" target="_blank" rel="noopener noreferrer">'+T('Gizlilik','Privacy')+'</a></p>')+
 '<div class="ea-buttons">'+button('league',T('Vazgeç','Cancel'))+button(remove?'leave':'join',remove?T('Kaydı sil','Delete entry'):T('Katıl','Join'),'primary')+'</div></div>'
}
function error(e){
 const msg=({rate:T('Çok sık deneme yaptın. Bir dakika bekle.','Please wait a minute and retry.'),storage:T('Lig için tarayıcı kaydı gerekli.','Browser storage is needed to join.'),missing:T('Lig kaydının süresi doldu. Lig sekmesini açıp tekrar katılabilirsin.','Your entry expired. Rejoin from the league tab.')})[e.message]||T('Lig bağlantısı kurulamadı. Yerel ilerlemen güvende.','League unavailable. Local progress is safe.');
 $('#ea-error').textContent=msg
}
async function show(name,data){
 const id=++seq;
 page=name;
 if(name==='edit'){const p=A.player();draft={alias:p.alias,avatar:p.avatar}}
 const nav=[['player','person',T('Profil','Profile')],['badges','medal',T('Başarılar','Badges')],['league','cup',T('Lig','League')]];
 const tab=['confirm','remove'].includes(page)?'league':page==='edit'?'player':page;
 hub.innerHTML='<div class="ea-top"><nav aria-label="'+T('Oyuncu merkezi','Player hub')+'">'+nav.map(([key,k,label])=>'<button data-ea="'+key+'" aria-pressed="'+(key===tab)+'">'+icon(k)+label+'</button>').join('')+'</nav>'+small('close','close',T('Kapat','Close'))+'</div><div id="ea-inner"></div><div id="ea-error" role="alert"></div>';
 const body=$('#ea-inner');
 body.innerHTML=({player:career,badges:medals,edit:editor,confirm:()=>confirm(false),remove:()=>confirm(true),league:()=>'<div class="ea-empty" role="status">'+icon('cup')+'<p>'+T('Sıralama yükleniyor…','Loading the league…')+'</p></div>'})[name]();
 if(!hub.open)hub.showModal();
 hub.scrollTop=0;hub.querySelector('[aria-pressed=true]').focus({preventScroll:true});
 if(name==='league')try{
  const d=data||await A.board();
  if(id===seq)body.innerHTML=boardBody(d)
 }catch(e){
  if(id===seq){body.innerHTML='<div class="ea-empty">'+button('league',icon('sync')+T('Tekrar dene','Try again'))+'</div>';error(e)}
 }
}
async function act(e){
 const b=e.target.closest('button[data-ea]');if(!b||busy)return;
 const v=b.dataset.ea;
 if(v==='close'){hub.close();return}
 if(v==='skin'){draft.avatar=Number(b.dataset.val);refreshDraft();return}
 if(v==='random'){for(const el of hub.querySelectorAll('select'))el.selectedIndex=Math.floor(Math.random()*16);refreshDraft();return}
 if(!['save','join','leave'].includes(v)){show(v);return}
 busy=true;hub.setAttribute('aria-busy','true');b.disabled=true;
 try{
  if(v==='save'){await A.edit(draft.alias,draft.avatar);show('player')}
  if(v==='join')show('league',await A.enter());
  if(v==='leave'){await A.quit();show('league')}
 }catch(e){error(e)}finally{b.disabled=false;busy=false;hub.removeAttribute('aria-busy')}
}
hub.addEventListener('change',refreshDraft);
hub.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
hub.addEventListener('click',e=>{
 if(e.target===hub&&!busy){const r=hub.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hub.close()}
 else act(e)
});
hub.addEventListener('close',()=>{seq++;page=''});
menu.addEventListener('click',act);
window.addEventListener('arcade-player',header);
new MutationObserver(header).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
header();
document.addEventListener('DOMContentLoaded',()=>{
 const q=new URLSearchParams(location.search);
 if(!q.has('game')&&['player','badges','league'].includes(q.get('tab')))show(q.get('tab'))
});
})();
