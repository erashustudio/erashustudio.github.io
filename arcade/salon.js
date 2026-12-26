(()=>{
'use strict';
const $=s=>document.querySelector(s), qs=new URLSearchParams(location.search);
const vault={};
function get(k,f){try{const s=localStorage.getItem('ea2.'+k);if(s!==null)return JSON.parse(s)}catch{}return vault[k]??f}
function set(k,v){vault[k]=v;try{localStorage.setItem('ea2.'+k,JSON.stringify(v))}catch{}}
let en=qs.has('lang')?qs.get('lang')==='en':get('en',false),T=(tr,english)=>en?english:tr,L=q=>T(...q);
document.documentElement.lang=en?'en':'tr';
const games=new Map(), fav=new Set(get('favorites',[])), audioPrefs={music:.45,sound:.6,mute:false,...get('volume',{})};
window.Arcade={register(game){games.set(game.id,game)}};
const icons={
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
function playTrack(id){if(id!==musicId){stopTrack();song=new Audio(id+'.mp3');song.loop=true;musicId=id}volume();song.play().catch(()=>{})}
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
const order=['kupa','tezgah','resif','okcu','asfalt','kovan','lonca','ray','prizma','hisar','zaman-kapak'];
const gallery=()=>order.map(i=>games.get(i)).filter(Boolean);
const featureIds=()=>['asfalt','kupa','resif','okcu','kovan'].filter(i=>games.has(i));
const old=id=>id==='zaman-kapak';
const path=id=>old(id)?'index.html?lang='+(en?'en':'tr'):'oyunlar.html'+(id?'?game='+id+(en?'&lang=en':''):(en?'?lang=en':''));
const linkStudio=()=>location.protocol==='file:'?'https://erashustudio.com/'+(en?'en.html':''):'../'+(en?'en':'index')+'.html';
const uName=()=>T('Oyun salonu','Arcade');
function mainHeader(){
 document.documentElement.lang=en?'en':'tr';
 document.title='Erashu Arcade • '+uName();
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
 const all=gallery(),filters=[['all','grid',T('Tümü','All')],['duo','people',T('İki kişilik','Two players')],['fav','heart',T('Favoriler','Favorites')]];
 current=all.filter(g=>filter==='all'||(filter==='duo'?g.duo:fav.has(g.id)));
 $('h1').innerHTML=T('Oyunlar','Games')+' <span>'+current.length+'</span>';
 $('#filter').innerHTML=filters.map(([v,i,n])=>'<button data-filter="'+v+'" aria-pressed="'+(filter===v)+'">'+icon(i)+n+'</button>').join('')+'<button class="roll ico" id="roll" title="'+T('Rastgele oyna','Surprise me')+'" aria-label="'+T('Rastgele oyna','Surprise me')+'">'+icon('random')+'</button>';
 $('#tiles').innerHTML=current.map(g=>'<article class="tile"><a href="'+path(g.id)+'" data-open="'+g.id+'"><div class="art"><img src="'+g.id+'.webp" alt="" loading="lazy">'+(g.duo?'<span class="duo">'+icon('people')+T('2 KİŞİ','2P')+'</span>':'')+'<div class="hoverplay">'+icon('play')+'</div></div><div class="legend"><div><h2>'+L(g.title)+'</h2><small>'+L(g.genre)+'</small></div>'+icon('right')+'</div></a>'+favBtn(g)+'</article>').join('')||'<div class="empty">'+icon('heart')+'<p>'+T('Sevdiğin oyunları kalbe dokunarak buraya ekle.','Tap a heart on a game to keep it here.')+'</p><button class="soft" data-filter="all">'+T('Oyunlara dön','Browse games')+'</button></div>'
}
function box(html,kind='compact'){
 page.innerHTML=html;panel.className=kind;
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;(page.querySelector('.primary')||page.querySelector('button'))?.focus({preventScroll:true})
}
const closeBtn=()=>'<button class="ico close" data-do="back" aria-label="'+T('Kapat','Close')+'">'+icon('close')+'</button>';
const steps=()=>'<ol>'+selected.help.map(item=>'<li>'+escape(L(item))+'</li>').join('')+'</ol>';
const act=(key,i,s,primary=false)=>'<button class="'+(primary?'primary':'soft')+'" data-do="'+key+'">'+icon(i)+s+'</button>';
function detail(g,push=true){
 if(old(g.id)){location.href=path(g.id);return}
 if(push){previous=document.activeElement;scrollYHome=window.scrollY;history.pushState({ea:true},'',path(g.id))}
 state='detail';selected=g;
 document.title=L(g.title)+' • Erashu Arcade';
 const best=get('top.'+g.id,null);
 box('<div class="jacket"><img src="'+g.id+'.webp" alt=""><div><span>'+L(g.genre)+(g.duo?T(' · 1–2 kişi',' · 1–2 players'):'')+'</span><h2 id="panel-title">'+L(g.title)+'</h2></div></div>'+closeBtn()+
 '<div class="copy">'+(best===null?'':'<div class="best">'+icon('cup')+T('Rekor','Best')+' '+best+'</div>')+'<p>'+escape(L(g.pitch))+'</p>'+steps()+'<div class="modes">'+g.modes.map((m,i)=>'<button class="'+(i?'soft':'primary')+'" data-mode="'+i+'">'+icon(i&&g.duo&&i===g.modes.length-1?'people':'play')+escape(L(m))+'</button>').join('')+'</div></div>','detail')
}
function settings(){
 box(closeBtn()+'<div class="copy"><h2 id="panel-title">'+T('Ses ayarları','Sound settings')+'</h2>'+['music','sound'].map((k,i)=>'<label class="volume"><span>'+(i?T('Efektler','Effects'):T('Müzik','Music'))+'</span><input type="range" min="0" max="100" value="'+Math.round(100*audioPrefs[k])+'" data-slider="'+k+'"></label>').join('')+'<div class="modes">'+act('silent',audioPrefs.mute?'mute':'sound',audioPrefs.mute?T('Sesi aç','Unmute'):T('Sessize al','Mute'))+act('back','left',T('Geri','Back'),true)+'</div></div>','audio')
}
function silent(){audioPrefs.mute=!audioPrefs.mute;volume();set('volume',audioPrefs);if(panel.open)settings()}
function pause(leave=false){
 if(state==='run'){state='pause';resetInput();song?.pause()}
 if(state!=='pause')return;
 box(closeBtn()+'<div class="copy"><span class="eyebrow">'+L(selected.title)+'</span><h2 id="panel-title">'+(leave?T('Oyundan çıkılsın mı?','Leave game?'):T('Mola','Paused'))+'</h2>'+(leave?'<p>'+T('Bu turdaki ilerlemen kaybolur.','The current round will be lost.')+'</p>':steps())+'<div class="actions">'+act('resume','play',T('Devam et','Resume'),true)+
 (leave?'':act('retry','restart',T('Baştan başla','Restart'))+act('settings','gear',T('Ses ayarları','Sound settings')))+act('home','grid',T('Salona dön','Exit to arcade'))+'</div></div>')
}
function resume(){
 state='run';panel.close();unlock();playTrack(selected.id);canvas.focus({preventScroll:true});last=0;remain=0;
}
function end({title,text,score,won=true}){
 if(state!=='run')return;state='result';song?.pause();held.clear();contacts.clear();
 let top='';if(Number.isFinite(score)){
 const key='top.'+selected.id,best=Math.max(get(key,score),score);set(key,best);
 top='<div class="best">'+icon('cup')+T('Puan','Score')+' '+score+' · '+T('Rekor','Best')+' '+best+'</div>'
 }
 sfx(won?'win':'fail');
 box('<div class="copy"><span class="eyebrow">'+L(selected.title)+'</span><h2 id="panel-title">'+escape(title)+'</h2>'+top+'<p>'+escape(text)+'</p><div class="actions">'+act('retry','restart',T('Tekrar oyna','Play again'),true)+act('modes','left',T('Oyun menüsü','Game menu'))+act('home','grid',T('Salona dön','Arcade'))+'</div></div>')
}
let last=0,remain=0;
function fit(){
 if(stage.hidden||!selected)return;
 const r=$('#screen').getBoundingClientRect(),w=selected.w,h=selected.h;
 const scale=Math.min(r.width/w,r.height/h);
 canvas.style.width=(scale*w)+'px';canvas.style.height=(scale*h)+'px';
 const ratio=Math.max(1,Math.min(scale*(devicePixelRatio||1),2.2,2048/Math.max(w,h)));
 const width=Math.ceil(w*ratio),height=Math.ceil(h*ratio);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 ctx.setTransform(width/w,0,0,height/h,0,0);
 $('#turn').hidden=!(matchMedia('(pointer:coarse)').matches&&(w/h>1.2&&r.height/r.width>1.2||h/w>1.15&&r.width/r.height>1.3));
 paint()
}
function paint(){if(!instance)return;ctx.save();ctx.font='16px Arial';ctx.textBaseline='alphabetic';instance.draw();ctx.restore()}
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
function start(m){
 if(!selected)return;
 instance=null;resetInput();mode=m;const {id,w,h}=selected;
 state='run';panel.close();library.hidden=true;stage.hidden=false;document.body.classList.add('ingame');
 document.documentElement.style.setProperty('--glow',selected.accent);
 $('#now').textContent=L(selected.title);$('#turn').textContent=orientationPrompt();canvas.setAttribute('aria-label',L(selected.title));canvas.width=w;canvas.height=h;
 unlock();playTrack(id);fit();
 const ns='game.'+id+'.';
 instance=selected.create({ctx,w,h,t:T,en,sfx,keys:held,touch:matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0,
 load:(k,f)=>get(ns+k,f),save:(k,v)=>set(ns+k,v),end},mode);
 canvas.focus({preventScroll:true});last=0;remain=0;paint()
}
function leave(menu=false,pop=false){
 if(!menu&&!pop&&history.state?.ea){state='closing';history.back();return}
 state='home';resetInput();instance=null;stopTrack();panel.close();library.hidden=false;stage.hidden=true;document.body.classList.remove('ingame');
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 window.scrollTo(0,scrollYHome);
 if(menu){detail(selected,false);return}
 selected=null;if(!pop)history.replaceState(null,'',path());
 document.title='Erashu Arcade • '+uName();previous?.focus?.({preventScroll:true})
}
function back(){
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
 if(state==='pause'&&down&&code==='KeyP'&&!e.repeat&&panel.className!=='audio'){resume();return}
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
window.addEventListener('pagehide',()=>{if(state==='run')pause()});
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
 mainHeader();const id=qs.get('game');if(games.has(id)){
  if(!history.state?.ea){history.replaceState(null,'',path());history.pushState({ea:true},'',path(id))}
  detail(games.get(id),false)
 }
 requestAnimationFrame(tick)
})
})();
