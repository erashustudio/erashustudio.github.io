'use strict';
// Backward compatibility for shared links. Do not forward query text to the new page.
const requestedLocale=new URLSearchParams(location.search).get('lang');
if(requestedLocale==='en'||requestedLocale==='tr'){
 location.replace((requestedLocale==='en'?'/en.html':'/')+location.hash);
}else{
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const header=$('header'), hero=$('.hero'), product=$('.product'), viewer=$('#viewer'), detail=$('#detail'), brief=$('#brief');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
// Let touch devices scroll the document without driving either WebGL scene.
const mobile=matchMedia('(pointer:coarse), (max-width:900px), (max-width:1050px) and (orientation:portrait)');
const english=document.documentElement.lang==='en';
const cinema=$('#cinema'), shu=$('.shu');
let scene;
const tr=(a,b)=>english?b:a;
function translate(root){
  for(const el of $$('[data-en]',root)){
    if(!el.dataset.tr)el.dataset.tr=el.textContent;
    el.textContent=tr(el.dataset.tr,el.dataset.en);
  }
  for(const el of $$('[data-label]',root)){
    if(!el.dataset.original)el.dataset.original=el.getAttribute('aria-label');
    const value=tr(el.dataset.original,el.dataset.label);
    el.setAttribute('aria-label',value);
    if(el.matches('.view-controls button, .choices button, .close, #copy, #home-reset'))el.title=value;
  }
}
// Each language owns its URL and metadata. Keep a section link when switching.
const localeLink=$('#lang'),otherHome=localeLink.getAttribute('href');
function keepSection(){localeLink.href=otherHome+location.hash}
addEventListener('hashchange',keepSection);
keepSection();
localeLink.addEventListener('click',keepSection);
translate(document);
// On narrow screens the revealed links follow their trigger in the Tab order.
const nav=$('#nav'),toggleMenu=$('#mobile'),compact=matchMedia('(max-width:900px)');
function menu(open){
 header.classList.toggle('menu-open',open);
 toggleMenu.setAttribute('aria-expanded',String(open));
 if(open)nav.scrollTop=0
}
function placeNav(){
 menu(false);
 if(compact.matches)header.append(nav);
 else header.insertBefore(nav,$('.tools',header))
}
placeNav();
compact.addEventListener?.('change',placeNav);
toggleMenu.onclick=()=>menu(!header.classList.contains('menu-open'));
document.addEventListener('click',e=>{if(!e.target.closest('#mobile, #lang'))menu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&header.classList.contains('menu-open')){
  e.preventDefault();menu(false);toggleMenu.focus({preventScroll:true})
 }
});
document.addEventListener('focusin',e=>{
 if(header.classList.contains('menu-open')&&!header.contains(e.target))menu(false)
});

const sections=$$('main>section');
const sectionLinks=$$('nav a');
let activeSection;
function scrollState(){
  const height=innerHeight;
  const atEnd=scrollY+height>=document.documentElement.scrollHeight-4;
  let section=atEnd?sections.at(-1):sections[0];
  if(!atEnd){
    for(const item of sections){
      if(item.getBoundingClientRect().top>=height*.34)break;
      section=item
    }
  }
  header.classList.toggle('stuck',scrollY>34);
  if(activeSection===section)return;
  activeSection=section;
  for(const a of sectionLinks){
   if(a.hash==='#'+section.id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
}
scrollState();
for(let i=0;i<32;i++){
  const e=document.createElement('i');
  e.style.left=(21+Math.random()*78)+'%';
  e.style.top=Math.random()*102+'%';
  e.style.setProperty('--l',(1.3+Math.random()*6)+'px');
  e.style.setProperty('--d',(3.3+Math.random()*6)+'s');
  e.style.setProperty('--delay',-Math.random()*9+'s');
  $('.embers').append(e);
}
let targetX=0,targetY=0,x=0,y=0,tick=0;
function parallax(){
  x+=(targetX-x)*.085;y+=(targetY-y)*.085;
  hero.style.setProperty('--bgx',-x*10+'px');hero.style.setProperty('--bgy',-y*8+'px');
  scene?.aim(x,y);
  tick=(Math.abs(targetX-x)+Math.abs(targetY-y)>.003)?requestAnimationFrame(parallax):0;
}
function track(a,b){
 if(motion.matches||mobile.matches)return;
 targetX=a;targetY=b;if(!tick)tick=requestAnimationFrame(parallax);
}
hero.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')track(e.clientX/hero.clientWidth*2-1,(e.clientY-hero.getBoundingClientRect().top)/hero.clientHeight*2-1)});
hero.addEventListener('pointerleave',()=>track(0,0));

function gearName(n){
 return [tr('Şarj istasyonu','Charging station'),tr('Oyun kumandası','Gamepad'),tr('Mekanik klavye','Mechanical keyboard'),tr('Oyuncu faresi','Gaming mouse'),tr('Oyuncu kulaklığı','Gaming headset')][n]
}
function previewName(n){
 const tag=$('#pick-name');
 tag.textContent=n?gearName(n):tr('Bir ekipman seç','Select a device');
 tag.classList.toggle('previewing',n>0)
}
function showZoom(zoom){
 viewer.classList.toggle('zoomed',zoom>1);
 const button=$('#zoom-home'),value=Math.round(zoom*100)+'%';
 if(button.textContent!==value){
   button.textContent=value;
   button.setAttribute('aria-label',value+' · '+button.title)
 }
 $('#in').disabled=zoom>=2.6;
 $('#out').disabled=zoom<=.58;
}
const sliders=[$('#travel'),$('#view-travel')];
let lastStage;
function showProgress(focus,value){
 const amount=Math.round(value*100);
 for(const el of sliders){
   const label=gearName(focus)+' · '+amount+'%';
   if(el.getAttribute('aria-valuetext')===label)continue;
   el.value=amount;
   $('#'+el.id+'-value').textContent=amount+'%';
   el.style.setProperty('--pct',amount+'%');
   el.setAttribute('aria-valuetext',label);
   el.disabled=!focus
 }
}
function updateStage({open,autoplay,view,zoom,progress=0,display,focus=0}){
 const name=gearName(focus);
 const action=focus?(progress>0?tr('Birleştir','Assemble'):tr('Parçaları ayır','Disassemble')):open?tr('Şarja tak','Dock devices'):tr('Ekipmanları ayır','Release devices');
 const back=tr('İstasyona dön','Back to dock');
 const label=focus?back:action;
 showProgress(focus,display);
 showZoom(zoom);
 const stage=[open,autoplay,view,focus,progress>0].join('/');
 if(stage===lastStage)return;
 lastStage=stage;
 for(const b of $$('[data-view]'))b.setAttribute('aria-pressed',String(Number(b.dataset.view)===view));
 for(const b of document.querySelectorAll('[data-subject]'))b.setAttribute('aria-pressed',String(Number(b.dataset.subject)===focus));
 viewer.classList.toggle('solo',!!focus);hero.classList.toggle('solo',!!focus);
 for(const s of document.querySelectorAll('.charge')){
   s.classList.toggle('released',open);
   const status=focus?name:open?tr('Bağlantı kesildi','Undocked'):tr('Şarj oluyor','Charging');
   if($('.status',s).textContent!==status)s.title=$('.status',s).textContent=status
 }
 $('#separate').dataset.short=focus?tr('Geri dön','Return'):open?tr('Şarja tak','Dock'):tr('Ayır','Release');
 $('#object-name').textContent=name;
 $('#focus-name').textContent=focus?tr(['','Kumanda','Klavye','Fare','Kulaklık'][focus],['','Gamepad','Keyboard','Mouse','Headset'][focus]):'';
 previewName(0);
 $('#artifact').setAttribute('aria-label',name+' · '+label);
 $('#spin').setAttribute('aria-pressed',String(autoplay));
 for(const [b,text,pressed] of [[$('#explode'),action,focus?progress>0:open],[$('#separate'),label,open]]){
    b.setAttribute('aria-pressed',String(pressed));
    b.setAttribute('aria-label',text);
    $('span',b).textContent=text
 }
}
// The hardware scene is independent from the games and their silent films.
// A direct project visit does not need to download, compile or mount it.
let loadingDock,sceneLibrary;
function loadSceneLibrary(){
 return window.ErashuScene?Promise.resolve(window.ErashuScene):
  sceneLibrary||=(import('./viewer.js?v=orbit2').then(()=>window.ErashuScene))
}
function startDock(){
 if(!loadingDock)loadingDock=loadDock();
 return loadingDock
}
async function loadDock(){
 product.setAttribute('aria-busy','true');
 try{
  await loadSceneLibrary();
  const model=mobile.matches?await window.ErashuScene.prepareDock():null;
  mountDock(model);
  if(detail.open||brief.open||cinema.open||$('#shu-chat')?.open)scene?.pause(true)
 }catch(e){
  console.warn('Equipment viewer',e);
  $('.inline-tools').hidden=$('.inspect').hidden=$('#artifact').hidden=$('.charge').hidden=true;
  $('.poster').alt=tr('Erashu şarj istasyonu','Erashu charging station');
  scene=null
 }finally{
  product.removeAttribute('aria-busy');resizePage()
 }
}

function mountDock(model){
try{
 scene=window.ErashuScene.makeScene(product,viewer,{onChange:updateStage,onZoom:showZoom,onProgress:showProgress,onHover:previewName,onHost:positionHost,mobile});
 scene.select('dock',model);
 for(const b of $$('[data-view]'))b.onclick=()=>scene.look(Number(b.dataset.view));
 $('#zoom-home').onclick=()=>scene.center();
 for(const el of sliders)el.oninput=()=>scene.seek(Number(el.value)/100);
 for(const b of document.querySelectorAll('[data-subject]'))b.onclick=()=>scene.inspect(Number(b.dataset.subject));
 $('#explode').onclick=()=>scene.toggle();
 for(const b of [$('#home-reset'),$('#reset')])b.onclick=()=>scene.reset();
 $('#spin').onclick=()=>scene.spin();
 $('#in').onclick=()=>scene.adjust(1.2);
 $('#out').onclick=()=>scene.adjust(1/1.2);
}catch(error){
 console.warn('3D',error);
 scene=null;
 $('.inline-tools').hidden=true;
 $('.inspect').hidden=true;
 $('#artifact').hidden=true;
 $('.poster').alt=tr('Erashu şarj istasyonu','Erashu charging station');$('.charge').hidden=true;
}

}
for(const btn of $$('[data-close]'))btn.onclick=()=>btn.closest('dialog').close();
for(const d of [brief,detail,cinema]){
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}};
}
// A tap on the poster can arrive while the worker is building the model.
// Wait for the first projection, and ignore a tap if the page has moved on.
product.addEventListener('click',async e=>{
 if(scene||e.target.id!=='artifact'||!e.detail)return;
 const y=scrollY;
 await startDock();
 requestAnimationFrame(()=>{
   if(!document.querySelector('dialog[open]')&&Math.abs(scrollY-y)<8)scene?.pickAt(e.clientX,e.clientY)
 })
});
$('#separate').onclick=async()=>{
 if(!scene)await startDock();
 if(!scene||document.querySelector('dialog[open]'))return;
 if(hero.classList.contains('solo'))scene.inspect(0);else scene.toggle()
};
$('.inspect').onclick=async()=>{
 if(!scene)await startDock();
 if(!scene||detail.open||brief.open||viewer.open||cinema.open)return;viewer.showModal();syncClips();scene.expand(true);};
viewer.addEventListener('close',()=>{scene?.expand(false);queueLayout()});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!viewer.open&&!detail.open&&!brief.open&&!cinema.open&&hero.classList.contains('solo'))scene?.inspect(0)
});
brief.addEventListener('close',()=>{scene?.pause(false);queueLayout()});
for(const btn of $$('[data-filter]'))btn.onclick=()=>{
 for(const b of $$('[data-filter]'))b.setAttribute('aria-pressed',String(b===btn));
 for(const article of $$('.project')){
  article.hidden=btn.dataset.filter!=='all'&&btn.dataset.filter!==article.dataset.category;
  if(!article.hidden&&!motion.matches)article.animate([{opacity:.2,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:350});
 }
 $('.gallery').classList.toggle('single',['web','mobile'].includes(btn.dataset.filter));
 previewVisibility();queueLayout();
};

// Film cards have their own short, silent encodes. The main movies live in
// inert templates until a visitor explicitly opens one.
const clips=$$('.teaser-video'), visible=new Map(), loaded=new Set(), requests=new Map();
const previews=$('#preview-toggle');
const saving=()=>!!window.navigator?.connection?.saveData;
let allow=!motion.matches&&!saving();
function previewLabel(){
 const label=allow?tr('Önizlemeleri duraklat','Pause previews'):tr('Önizlemeleri oynat','Play previews');
 previews.setAttribute('aria-pressed',String(allow));
 // A toggle keeps a stable spoken name; aria-pressed conveys its state.
 previews.title=label;
}
function previewVisibility(){
 previews.hidden=!clips.some(v=>!v.closest('.project').hidden);
 previewLabel();syncClips()
}
function playClip(v){
 if(!loaded.has(v)){
   loaded.add(v);
   v.defaultMuted=v.muted=v.playsInline=true;
   v.src=v.dataset.preview
 }
 if(!v.paused||requests.has(v))return;
 const p=v.play();
 if(!p)return;
 requests.set(v,p);
 p.catch(()=>{
    // The local poster stays visible if autoplay or decoding is blocked.
    if(v.paused)v.classList.remove('running')
 }).finally(()=>{
    if(requests.get(v)===p)requests.delete(v)
 })
}
function syncClips(){
 const active=allow&&!document.hidden&&!detail.open&&!brief.open&&!viewer.open&&!cinema.open&&!$('#shu-chat')?.open;
 // Only one decoder is needed for stacked mobile previews. Keep the
 // current clip on equal visibility to avoid switching back and forth.
 let lead;
 if(active&&mobile.matches){
   for(const [v,ratio] of visible){
     if(v.closest('.project').hidden)continue;
     if(!lead||ratio>visible.get(lead)||(ratio===visible.get(lead)&&!v.paused))lead=v
   }
 }
 for(const v of clips){
   const show=active&&visible.has(v)&&(!lead||v===lead)&&!v.closest('.project').hidden;
   if(show)playClip(v);
   else{
     if(!v.paused||requests.has(v))v.pause();
     requests.delete(v)
   }
 }
}
const watch='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const {target:v,isIntersecting,intersectionRatio} of entries){
   if(isIntersecting&&intersectionRatio>=.19)visible.set(v,intersectionRatio);else visible.delete(v)
 }
 syncClips()
},{threshold:[0,.19,.5,.85,1]}):null;
function visibleByRect(){
 if(watch)return;
 for(const v of clips){
    const box=v.getBoundingClientRect();
    if(box.height&&box.bottom>0&&box.top<innerHeight)visible.set(v,1);
    else visible.delete(v)
 }
 syncClips()
}
for(const v of clips){
 v.addEventListener('playing',()=>{v.classList.add('running');v.closest('.cover').classList.add('playing')});
 v.addEventListener('pause',()=>v.closest('.cover').classList.remove('playing'));
 v.addEventListener('error',()=>{loaded.delete(v);requests.delete(v);v.classList.remove('running');v.closest('.cover').classList.remove('playing')});
 v.addEventListener('timeupdate',()=>{
    if(!v.paused&&v.duration>0)v.closest('.cover').style.setProperty('--played',String(v.currentTime/v.duration))
 });
 watch?.observe(v)
}
previews.onclick=()=>{allow=!allow;previewLabel();syncClips()};
document.addEventListener('visibilitychange',syncClips);
addEventListener('pageshow',syncClips);
addEventListener('online',syncClips);
addEventListener('pagehide',()=>{for(const v of clips)v.pause()});
for(const panel of [brief,viewer])panel.addEventListener('close',syncClips);
previewVisibility();
const filmNames=new Map($$('.project.game .project-open').map(b=>[b.dataset.project,$('strong',b).textContent]));
const films=[...filmNames.keys()], rail=$('.film-rail',detail);
// One controller per open game. Hold on to the simulation while watching the
// film, but cancel animation, requests for old views and listeners on close.
let showing='',experience=null,in3d=false,swapMode=null;
// Keep only plain data until the dialog closes. No WebGL resources or
// credentials persist between visits, and a jump never resumes mid-flight.
const progressByGame=new Map(),failedModules=new Map();
let suspendedVideo=null;
let expanded=false;
function expandScene(open,focus=true){
 if(expanded===open)return;
 const button=$('.expand-scene',detail);
 if(open&&(!in3d||!button||button.disabled))return;
 expanded=open;
 detail.classList.toggle('scene-focus',open);
 detail.scrollTop=0;
 if(button){
   button.setAttribute('aria-label',open?tr('Sahneyi küçült','Collapse scene'):tr('Sahneyi büyüt','Expand scene'));
   button.title=button.getAttribute('aria-label')+(open?' (Esc)':' (F)');
   if(focus)$('canvas',detail).focus({preventScroll:true})
 }
}
detail.addEventListener('cancel',e=>{
 if(expanded){e.preventDefault();expandScene(false)}
});
function releaseGame(){
 expandScene(false,false);
 const previous=experience;experience=swapMode=null;in3d=false;
 suspendedVideo=null;
 previous?.dispose();
 const old=showing&&$('video',detail);
 if(old){
   old.pause();
   // Stop a pending large download as soon as its game leaves the dialog.
   if(old.currentSrc){old.removeAttribute('src');old.load()}
 }
 detail.classList.remove('game-screen','is-3d');
}
function suspendMovie(){
 if(!detail.open||in3d)return;
 const v=$('video',detail);
 if(v&&!v.paused&&!v.ended){suspendedVideo=v;v.pause()}
}
function resumeMovie(){
 if(document.hidden||!suspendedVideo)return;
 const v=suspendedVideo;suspendedVideo=null;
 if(detail.open&&!in3d&&v===$('video',detail)&&!v.ended&&v.paused)v.play().catch(()=>{})
}
document.addEventListener('visibilitychange',()=>document.hidden?suspendMovie():resumeMovie());
addEventListener('pagehide',suspendMovie);
addEventListener('pageshow',resumeMovie);
function bindHosts(panel){
 const buttons=$$('[data-host]',panel),heading=$('.identity h3',panel),copy=$('.identity p',panel);
 const lines=[
   tr('Güçlü arka bacaklarıyla yarığı tek sıçrayışta aşar.','Powerful hind legs carry the deer across the ravine in one leap.'),
   tr('Suya dalar, köklerin arasındaki dar geçitlere sığar.','It dives underwater and slips through gaps between roots.'),
   tr('Yükselen hava akımlarında kanat çırpmadan süzülür.','It rides rising air currents without beating its wings.')
 ];
 const display=({index,visited})=>{
   progressByGame.set('parazit',{index,visited:visited.slice()});
   heading.textContent=$('span',buttons[index]).textContent;
   copy.textContent=lines[index];
   $('.host-count',panel).textContent='0'+(index+1)+' / 03';
   for(const [i,btn] of buttons.entries())btn.setAttribute('aria-pressed',String(i===index));
   $('.visited',panel).textContent=visited.length===3?tr('Üç konak keşfedildi','All hosts discovered'):'';
 };
 for(const b of buttons)b.disabled=true;
 display(progressByGame.get('parazit')||{index:0,visited:[0]});
 return {display,connect(view){buttons.forEach((btn,i)=>{btn.disabled=false;btn.onclick=()=>view.select(i)})}}
}
function bindLeap(panel){
 const power=$('.power',panel),num=$('.bar-label b',panel),assist=$('.assist',panel);
 const phase=$('.run-status',panel),attempts=$('.attempts',panel),count=$('.ring-count',panel);
 const tip=$('.aim-tip',panel),initial=tip.textContent,overlay=$('.pool-label span',panel);
 const saved=progressByGame.get('aether');
 let last='',tried=saved?.attempts||0,cleared=saved?.rings||0,helped=saved?.helped||0;
 const display=s=>{
   const {rings,total,phase:mode,good,target,tolerance}=s;
   const won=mode==='won';
   const state=mode+'-'+(good?1:0)+'-'+rings+'-'+s.attempts;
   const pct=s.power+'%';
   num.textContent=pct;power.style.setProperty('--power',pct);
   if(last===state)return;
   last=state;
   power.style.setProperty('--low',(target-tolerance)+'%');
   power.style.setProperty('--window',tolerance*2+'%');
   power.classList.toggle('on-target',good);
   count.textContent='0'+rings+' / 0'+total;
   attempts.textContent=tr('Deneme ','Attempts ')+s.attempts;
   const short=mode==='charging'?(good?tr('Şimdi bırak','Release now'):tr('Basılı tut','Keep holding')):tr('Basılı tut ve bırak','Hold and release');
   overlay.textContent=won?tr('Yeniden oyna','Play again'):short;
   $('.pool-label',panel).classList.toggle('gold',mode==='charging'&&good);
   $('.pool-label',panel).hidden=mode==='flying'||mode==='miss';
   const missed=s.power<target?tr('Kısa kaldı','Too short'):tr('Fazla güçlü','Too far');
   let status='';
   if(mode==='charging')status=good?tr('Bırak!','Release!'):tr('Nişan al','Aim');
   else if(mode==='flying')status=tr('Havada','In flight');
   else if(mode==='miss')status=missed;
   else if(won)status=tr('Tamamlandı','Finished');
   else if(s.attempts>tried&&rings===cleared)status=tr('Tekrar dene','Try again');
   else status=rings?tr('İsabet','On target'):tr('Hazır','Ready');
   if(mode==='ready'||won){tried=s.attempts;cleared=rings;if(!tried)helped=0}
   progressByGame.set('aether',{rings,attempts:s.attempts,helped});
   if(phase.textContent!==status)phase.textContent=status;
   const instruction=won?(helped?tr('Altı halkayı da geçtin. Şimdi yardımsız deneyebilirsin.','All six rings cleared. Try again without assistance.'):tr('Altı halkanın hepsinden geçtin.','You cleared all six rings.')):initial;
   if(tip.textContent!==instruction)tip.textContent=instruction;
   assist.setAttribute('aria-disabled',String(!won&&mode!=='ready'));
   $('span',assist).textContent=won?tr('Yeniden oyna','Play again'):tr('Yardımlı atla','Assisted jump')
 };
 return {display,connect(view){
   assist.onclick=()=>{if(assist.getAttribute('aria-disabled')==='true')return;helped++;view.jump()}
 }}
}
function bindLimbs(panel){
 const data={"walk":383.5,"atk":30,"health":100,"scale":0.5,"parts":[5,5,35,35,10]},on=new Set(progressByGame.get('jam')||[1,2,3,4,5]),items=$$('[data-limb]',panel);
 const bars=$$('.rates>div',panel),clear=$('.remove-parts',panel);
 const active=i=>on.has(i)?data.parts[i-1]:0;
 const fmt=new Intl.NumberFormat(english?'en-US':'tr-TR',{maximumFractionDigits:1});
 let view;
 const refresh=()=>{
   progressByGame.set('jam',[...on]);
   const delta=[active(1)+active(2),(active(3)+active(4))*data.scale,active(5)];
   const base=[data.atk,data.walk,data.health],max=[data.parts[0]+data.parts[1],(data.parts[2]+data.parts[3])*data.scale,data.parts[4]];
   bars.forEach((bar,i)=>{
     $('b',bar).textContent=fmt.format(base[i]+delta[i]);
     $('i',bar).style.setProperty('--bonus',delta[i]/max[i]);
     $('i',bar).style.setProperty('--base',100*base[i]/(max[i]+base[i])+'%')
   });
   for(const b of items)b.setAttribute('aria-pressed',String(on.has(+b.dataset.limb)));
   $('.limb-count',panel).textContent=on.size+' / 5';
   clear.disabled=!on.size;
   view?.queue();
 };
 items.forEach(b=>b.onclick=()=>{
   const i=+b.dataset.limb;
   if(on.has(i))on.delete(i);else on.add(i);
   refresh()
 });
 clear.onclick=()=>{on.clear();refresh()};
 refresh();
 return {display:on,connect(v){view=v},onLimb(i){if(on.delete(i))refresh()},reset(){for(let i=1;i<=5;i++)on.add(i);refresh()}}
}
function buildGame(panel,id){
 const canvas=$('canvas',panel),wait=$('.pond-wait',panel),reset=$('.renew',panel);
 const expand=$('.expand-scene',panel);
 expand.disabled=true;
 expand.title=expand.getAttribute('aria-label')+' (F)';
 expand.onclick=()=>expandScene(!expanded);
 const ui=({jam:bindLimbs,parazit:bindHosts,aether:bindLeap})[id](panel);
 let dead=false,view=null,failed=false;
 const fail=()=>{
   if(dead||failed)return;
   failed=true;
   const refocus=!panel.hidden&&panel.contains?.(document.activeElement);
   expandScene(false,false);
   expand.disabled=true;
   wait.hidden=false;canvas.hidden=true;$('.pool-label',panel).hidden=true;
   panel.classList.add('unavailable');
   wait.textContent=id==='jam'?tr('3D görüntülenemiyor. Uzuvların etkisini karşılaştırabilirsin.','3D unavailable. You can still compare limb bonuses.'):tr('3D sahne açılamadı. Filmi izleyebilir veya yeniden deneyebilirsin.','Unable to load 3D. Try again or watch the film.');
   if(id==='jam'){
     const retry=document.createElement('button');
     retry.type='button';retry.className='retry-gl';
     retry.textContent=tr('3D’yi dene','Retry 3D');
     retry.onclick=()=>openWork(id,true,true);
     $('.pool-actions',panel).append(retry);
     if(refocus)retry.focus()
   }else{
     for(const b of $$('button',panel))b.disabled=b!==reset;
     $('span',reset).textContent=tr('Yeniden dene','Retry');
     reset.onclick=()=>openWork(id,true,true);
     if(refocus)reset.focus()
   }
 };
 reset.onclick=()=>{ui.reset?.();view?.reset()};
 wait.textContent=tr('Sahne yükleniyor…','Loading scene…');
 const load={
   jam:()=>import('./pond.js?v=orbit2').then(m=>m.mountPond),
   aether:()=>import('./leap.js?v=studio17').then(m=>m.mountLeap),
   parazit:()=>import('./hosts.js?v=orbit2').then(m=>m.mountHosts)
 };
 const attempt=failedModules.get(id)||0;
 const [file,entry]=({jam:['pond','mountPond'],aether:['leap','mountLeap'],parazit:['hosts','mountHosts']})[id];
 const module=attempt?import('./'+file+'.js?v=studio17&retry='+attempt).then(m=>m[entry]):load[id]();
 module.catch(()=>failedModules.set(id,attempt+1));
 module.then(mount=>{
   if(dead)return;
   view=mount(canvas,ui.display,motion,fail,ui.onLimb,progressByGame.get(id));
   if(failed)return;
   ui.connect(view);wait.hidden=true;expand.disabled=false;
   if(panel.hidden)view.pause?.(true);
 }).catch(e=>{if(!dead){console.warn('3D',e);fail()}});
 return {pause(flag){view?.pause?.(flag)},dispose(){dead=true;view?.dispose()}}
}
function filmTools(id,v){
 const panel=$('.pond',detail),film=$('.cinema',detail),btn=$('.swap',detail);
 const copy=$('.copy-film',detail),note=$('.film-toast',detail);
 const recovery=$('.video-recovery',film),retry=$('.retry-video',film);
 function playFilm(){
   if(v.error){recovery.hidden=true;v.load()}
   if(document.hidden){suspendedVideo=v;return}
   v.play().catch(()=>{})
 }
 v.addEventListener('error',()=>{
   if(!detail.open||!v.isConnected||!v.error)return;
   recovery.hidden=false;
   if(document.activeElement===v)retry.focus({preventScroll:true})
 });
 v.addEventListener('playing',()=>{recovery.hidden=true});
 retry.onclick=()=>{playFilm();v.focus({preventScroll:true})};
 let timer;
 copy.title=copy.getAttribute('aria-label');
 copy.onclick=async()=>{
   const url=in3d?location.origin+tr('/','/en.html')+'#work-'+id+'-3d':$('.project-open[data-project="'+id+'"]').href;
   let done=false;
   try{await navigator.clipboard.writeText(url);done=true}catch{}
   if(!copy.isConnected)return;
   note.hidden=false;
   note.textContent=done?tr('Bağlantı kopyalandı','Link copied'):url;
   clearTimeout(timer);
   timer=setTimeout(()=>{note.hidden=true},done?2100:9000)
 };
 swapMode=(open,link)=>{
   if(!open)expandScene(false,false);
   suspendedVideo=null;
   in3d=open;
   document.title=filmNames.get(id)+(open?' · 3D':tr(' · Tanıtım filmi',' · Trailer'))+' — Erashu Studio';
   panel.hidden=!open;film.hidden=open;
   detail.classList.toggle('is-3d',open);
   note.hidden=true;
   detail.scrollTop=0;
   if(open){
     v.pause();
     if(!experience)experience=buildGame(panel,id);
     else experience.pause(false);
     const canvas=$('canvas',panel);
     if(canvas.hidden)($('.retry-gl',panel)||$('.renew',panel)).focus();
     else canvas.focus({preventScroll:true})
   }else{
     experience?.pause(true);
     if(v.ended)v.currentTime=0;
     playFilm()
   }
   if(link)try{history.replaceState(history.state,'','#work-'+id+(open?'-3d':''))}catch{}
 };
 btn.onclick=()=>swapMode(!in3d,true);
 $('.try-feature',detail).onclick=()=>swapMode(true,true);
}
function neighbor(step){return films[(films.indexOf(showing)+step+films.length)%films.length]}
// A fragment such as #projeler can otherwise pull the page back to the
// section heading when leaving a film. Keep the card in place for this
// traversal only, including when the visitor uses the browser Back button.
let movieOrigin;
addEventListener('popstate',({state})=>{
 const returning=movieOrigin===location.hash;
 movieOrigin=state?.movie?state.previous:undefined;
 if(!returning||history.scrollRestoration!=='auto')return;
 history.scrollRestoration='manual';
 addEventListener('hashchange',()=>{history.scrollRestoration='auto'},{once:true})
});
function openWork(id,fromUrl=false,direct=false){
 const tpl=$('#template-'+id);if(!tpl)return;
 releaseGame();
 showing=id;
 $('#detail-body').replaceChildren(tpl.content.cloneNode(true));
 $('h2',detail).id='detail-name';
 translate(detail);
 const v=$('video',detail);
 rail.hidden=!v;
 if(!v)document.title=$('h2',detail).textContent+' — Erashu Studio';
 if(v){
   detail.classList.add('game-screen');
   $('#film-prev b').textContent=filmNames.get(neighbor(-1));
   $('#film-next b').textContent=filmNames.get(neighbor(1));
   v.defaultMuted=v.muted=true;
   filmTools(id,v);
 }
 scene?.pause(true);
 if(!detail.open)detail.showModal();
 else if(!direct&&!detail.contains?.(document.activeElement))$('.close',detail).focus({preventScroll:true});
 detail.scrollTop=0;
 syncClips();
 if(v)swapMode(direct,false);
 if(!fromUrl&&window.history?.pushState){
   const state=history.state||{},url='#work-'+id+(direct?'-3d':'');
   try{
     if(state.movie||location.hash.startsWith('#work-'))history.replaceState(state,'',url);
     else{
       const previous=location.hash;
       history.pushState({movie:true,previous},'',url);
       movieOrigin=previous
     }
   }catch{}
 }
}
for(const b of $$('.project.game .project-open'))b.onclick=e=>{
 if(e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return;
 e.preventDefault();
 openWork(b.dataset.project)
};
for(const b of $$('[data-try]'))b.onclick=()=>openWork(b.dataset.try,false,true);
$('#film-prev').onclick=()=>openWork(neighbor(-1),false,in3d);
$('#film-next').onclick=()=>openWork(neighbor(1),false,in3d);
detail.addEventListener('keydown',ev=>{
 if(ev.defaultPrevented||rail.hidden||ev.altKey||ev.metaKey||ev.ctrlKey)return;
 if(in3d&&!ev.repeat&&(ev.key==='f'||ev.key==='F')){
   ev.preventDefault();expandScene(!expanded);return
 }
 if(['VIDEO','CANVAS'].includes(ev.target?.tagName)||expanded)return;
 if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){
   ev.preventDefault();openWork(neighbor(ev.key==='ArrowLeft'?-1:1),false,in3d)
 }
});
function followWork(){
 const parts=location.hash.match(/^#work-([a-z-]+?)(-3d)?$/);
 const id=parts?.[1],direct=!!parts?.[2];
 if(id==='menu'||id==='reminder'){
   location.replace($('.project-open[data-project="'+id+'"]').href);
   return;
 }
 if(id&&$$('.project-open').some(b=>b.dataset.project===id)&&(!direct||filmNames.has(id))){
   if(!detail.open||id!==showing)openWork(id,true,direct);
   else if(direct!==in3d)swapMode?.(direct,false)
 }else if(detail.open)detail.close()
}
detail.addEventListener('close',()=>{
 if(detail.open)return;
 releaseGame();
 progressByGame.clear();
 document.title=tr('Erashu Studio — Oyun ve Yazılım Stüdyosu','Erashu Studio — Game & Software Studio');
 $('#detail-body').replaceChildren();showing='';
 if(window.history&&location.hash.startsWith('#work-')){
   if(history.state?.movie)history.back();
   else {history.replaceState(null,'','#projeler');$('#projeler')?.scrollIntoView?.({behavior:'instant'})}
 }
 scene?.pause(false);syncClips();queueLayout()
});
addEventListener('hashchange',followWork);
if(location.hash.startsWith('#work-'))followWork();

// The welcome uses a single playthrough of the studio's rig animation.
function positionHost(point){
 const hide=!point;
 if(shu.classList.contains('offstage')!==hide){
   shu.classList.toggle('offstage',hide);shu.inert=hide;
 }
 if(hide)return;
 const [x,y,w]=point;
 shu.style.left=(100*x).toFixed(3)+'%';shu.style.top=(100*y).toFixed(3)+'%';
 shu.style.width=(100*w).toFixed(3)+'%';
}
const portrait=$('img',shu);
const hitArea=document.createElement('span');
hitArea.className='tap';hitArea.setAttribute('aria-hidden','true');shu.append(hitArea);
let waveBlob, greetingTimer, waving=false;
async function greet(reply=false){
 if(shu.inert||cinema.open||document.hidden)return;
 if(reply){
   clearTimeout(greetingTimer);shu.classList.add('speak');
   greetingTimer=setTimeout(()=>shu.classList.remove('speak'),2350)
 }
 if(waving||motion.matches||(!reply&&saving()))return;
 waving=true;
 let url;
 try{
   if(!waveBlob){
     const res=await fetch('hello.webp');
     if(!res.ok)throw Error();
     waveBlob=await res.blob()
   }
   if(shu.inert||motion.matches)return;
   url=URL.createObjectURL(waveBlob);
   portrait.src=url;
   await new Promise(resolve=>setTimeout(resolve,2650));
 }catch{}finally{
   portrait.src='shu.webp';if(url)URL.revokeObjectURL(url);waving=false
 }
}
shu.onclick=()=>greet(true);
shu.onpointerenter=e=>{if(e.pointerType==='mouse')greet(true)};
shu.onfocus=()=>{if(shu.matches(':focus-visible'))greet(true)};
if(!location.hash||location.hash==='#ana-sayfa')setTimeout(()=>{
 if(scrollY<60&&!brief.open&&!detail.open&&!viewer.open)greet()
},1000);

// Download the full film only on explicit playback. Shut down media on exit.
const reelPlayer=$('#cinema video'), chapters=$$('[data-cue]'), backup=$('.film-backup');
function chapter(){
 const current=chapters.filter(b=>+b.dataset.cue<=reelPlayer.currentTime).at(-1);
 if(!current||current.getAttribute('aria-current')==='true')return;
 for(const b of chapters)b.setAttribute('aria-current',String(b===current))
 const row=current.parentElement;
 if(row.scrollWidth>row.clientWidth)row.scrollTo({left:current.offsetLeft-(row.clientWidth-current.offsetWidth)/2,behavior:motion.matches?'instant':'smooth'})
}
reelPlayer.addEventListener('timeupdate',chapter);
reelPlayer.addEventListener('error',()=>{if(cinema.open&&reelPlayer.hasAttribute('src'))backup.hidden=false});
function playStudio(){
 reelPlayer.play()?.catch(e=>{if(e.name==='NotSupportedError'&&cinema.open)backup.hidden=false})
}
function showFilm(start){
 if(cinema.open||brief.open||viewer.open||detail.open||!cinema.showModal)return;
 backup.hidden=true;cinema.showModal();
 scene?.pause(true);syncClips();reelPlayer.src=$('.play-reel').href;
 chapter();if(start)playStudio()
}
$('.play-reel').onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||!cinema.showModal)return;
 e.preventDefault();showFilm(true)
};
function visitFilm(){
 if(location.hash==='#film')showFilm(false);
 else if(cinema.open)cinema.close()
}
addEventListener('hashchange',visitFilm);
for(const button of chapters)button.onclick=()=>{
 reelPlayer.currentTime=+button.dataset.cue;chapter();playStudio()
};
cinema.addEventListener('close',()=>{
 reelPlayer.pause();reelPlayer.removeAttribute('src');reelPlayer.load();
 if(location.hash==='#film'){history.replaceState(null,'',location.pathname);keepSection()}
 if(!brief.open&&!detail.open)scene?.pause(false);
 syncClips();queueLayout()
});
addEventListener('pagehide',()=>reelPlayer.pause());

const email='info@erashustudio.com',form=$('#brief-form'),idea=$('#idea'),reply=$('#reply'),
 feedback=$('#feedback'),send=$('#send'),fallback=$('.fallback');
function showBrief(category){
 if(cinema.open)cinema.close();
 if(!send.disabled&&!idea.value){
   const key=category||$('[data-filter][aria-pressed=true]')?.dataset.filter;
   const i={game:0,web:1,mobile:2,mobil:2}[key];
   if(i!==undefined)form.elements.type[i].checked=true;
 }
 scene?.pause(true);brief.showModal();syncClips();brief.scrollTop=0
}
document.addEventListener('shu:visibility',()=>{
 scene?.pause(!!document.querySelector('dialog[open]'));
 syncClips();
 queueLayout()
});
// Only a visitor's explicit transfer opens a populated draft. Submission stays manual.
document.addEventListener('shu:brief',({detail})=>{
 if(send.disabled||!detail?.text||detail.text.length>idea.maxLength)return;
 showBrief(detail.type||'general');
 idea.value=detail.text;
 idea.dispatchEvent(new Event('input',{bubbles:true}));
});
for(const button of $$('.start'))button.onclick=()=>showBrief();
function contactLink(){
 const category=location.hash.match(/^#(?:iletisim|teklif)-(web|mobil)$/)?.[1];
 if(!category)return;
 history.replaceState(null,'',location.pathname+'#iletisim');
 $('#iletisim').scrollIntoView({behavior:'instant'});keepSection();showBrief(category)
}
addEventListener('hashchange',contactLink);
const projectName=()=>$('fieldset input:checked + span',form).textContent;
function draftLink(){
 $('#draft').href='mailto:'+email+'?subject='+encodeURIComponent('Erashu Studio • '+projectName())+'&body='+encodeURIComponent(idea.value.trim())
}
form.addEventListener('input',()=>{
 idea.setCustomValidity('');
 if(!fallback.hidden)draftLink();
 if(feedback.dataset.kind==='ok'){feedback.textContent='';feedback.dataset.kind=''}
});
function signal(message,kind=''){
 feedback.dataset.kind=kind;feedback.textContent=message;
 if(brief.open)feedback.scrollIntoView({block:'nearest',behavior:'instant'})
}
form.onsubmit=async e=>{
 e.preventDefault();
 if(send.disabled||form.elements._honey.value)return;
 const text=idea.value.trim();
 if(!text){
   idea.setCustomValidity(tr('Mesajını yaz.','Enter your message.'));
   idea.reportValidity();return
 }
 const project=projectName(), control=new AbortController();
 const body=new URLSearchParams({email:reply.value.trim(),topic:project,message:text,
   _subject:'Erashu Studio • '+project+' • '+tr('İletişim','Contact'),_template:'table',_honey:''});
 const timeout=setTimeout(()=>control.abort(),18000);
 const fields=[send,reply,idea,...form.elements.type];
 fields.forEach(el=>el.disabled=true);
 form.setAttribute('aria-busy','true');fallback.hidden=true;
 signal(tr('Gönderiliyor…','Sending…'));
 try{
   const response=await fetch('https://formsubmit.co/ajax/'+email,{
     method:'POST',credentials:'omit',referrerPolicy:'origin',redirect:'error',
     headers:{Accept:'application/json'},body,signal:control.signal
   });
   const result=await response.json();
   if(!response.ok||!(result.success===true||result.success==='true'))throw Error();
   form.reset();
   signal(tr('Mesajın gönderildi. Teşekkürler!','Message sent. Thank you!'),'ok')
 }catch{
   draftLink();fallback.hidden=false;
   signal(tr('Gönderimi doğrulayamadık. Mesajını kopyalayıp e-posta veya Instagram ile iletebilirsin.','We couldn’t confirm delivery. Copy your message and send it by email or Instagram.'),'error')
 }finally{
   clearTimeout(timeout);form.removeAttribute('aria-busy');
   fields.forEach(el=>el.disabled=false)
 }
};
async function copyText(msg,node){
 try{await navigator.clipboard.writeText(msg);signal(tr('Kopyalandı.','Copied.'))}
 catch{
   if(node===idea)idea.select();
   else{const r=document.createRange();r.selectNodeContents(node);getSelection().removeAllRanges();getSelection().addRange(r)}
   signal(tr('Metni seçtim. Şimdi kopyalayabilirsin.','Text selected. You can now copy it.'))
 }
}
$('#copy').onclick=()=>copyText(email,$('.copyline a'));
$('#copy-idea').onclick=()=>copyText(idea.value,idea);


// A short sticky camera pass. Native document scrolling drives the pose;
// no page-level wheel handler, synthetic scroll position, or input lock.
const reel=$('.orbit-reel'),studioPic=$('.studio-pic'),keysCanvas=$('#switches'),gallery=$('.gallery');
const clip01=n=>Math.min(1,Math.max(0,n));
let switches,failed=false,switchesLoading=false,layout=0,before=-1;
// Keep deep section links and game dialogs lightweight. Return to the hero
// to create the equipment context; the studio illustration loads separately.
let dockDeferred=detail.open||['#projeler','#studyo','#iletisim','#film','#iletisim-web','#iletisim-mobil'].includes(location.hash);
let dockCanStart=!dockDeferred||document.readyState==='complete';
function tryDeferredDock(){
 if(!dockDeferred||!dockCanStart||detail.open||brief.open||viewer.open||cinema.open)return;
 const r=product.getBoundingClientRect();
 if(!r.width||!r.height||r.bottom<=0||r.top>=innerHeight)return;
 dockDeferred=false;startDock()
}
const set=(node,k,v)=>node.style.setProperty(k,String(v));
function paintLayout(){
 layout=0;
 visibleByRect();tryDeferredDock();
 if(mobile.matches){scrollState();return}
 const top=reel.getBoundingClientRect(),stage=hero.getBoundingClientRect();
 const album=gallery.getBoundingClientRect(),bank=studioPic.getBoundingClientRect();
 scrollState();
 const still=motion.matches, height=innerHeight;
 const span=Math.max(1,top.height-stage.height+stage.height*.43);
 const t=still?0:clip01(-top.top/span);
 if(Number.isFinite(t)&&Math.abs(t-before)>.00008){
   scene?.travel(t);
   const q=Math.sin(t*Math.PI);
   set(hero,'--pass',t.toFixed(4));
   set(hero,'--peak',q.toFixed(4));before=t
 }
 const opening=still?1:clip01((height-album.top)/Math.max(120,Math.min(420,height*.42)));
 const eased=1-opening;
 if(Number.isFinite(eased))set(gallery,'--unfold',(eased*eased).toFixed(4));
 const enters=bank.top<=height+160&&bank.bottom>=-160;
 if(!still&&enters&&!failed&&(!dockDeferred||dockCanStart)&&!detail.open&&!brief.open&&!viewer.open&&!cinema.open){
   if(!window.ErashuScene){
     if(!switchesLoading){
       switchesLoading=true;
       loadSceneLibrary().then(()=>queueLayout(),()=>{failed=true});
     }
     return
   }
   const f=clip01((height-bank.top)/(height+bank.height));
   if(!switches){
     try{switches=window.ErashuScene.makeSwitches(keysCanvas)}catch{failed=true}
     if(!switches){failed=true;return}
   }
   try{
     switches(f);
     studioPic.classList.add('has-keys')
   }catch{failed=true;studioPic.classList.remove('has-keys')}
 }
}
function queueLayout(){if(!layout)layout=requestAnimationFrame(paintLayout)}
function resizePage(){
 const fit=!mobile.matches&&scene!==null&&!motion.matches&&hero.clientHeight<=innerHeight+5;
 reel.classList.toggle('has-pass',fit);
 before=-1;queueLayout()
}
mobile.addEventListener('change',()=>{
 if(mobile.matches){
   scene?.travel(0);
   for(const key of ['--pass','--peak','--bgx','--bgy'])hero.style.removeProperty(key);
   gallery.style.removeProperty('--unfold');
   studioPic.classList.remove('has-keys')
 }
 syncClips();resizePage()
});
motion.addEventListener?.('change',()=>{
 allow=!motion.matches&&!saving();previewLabel();syncClips();
 if(motion.matches)studioPic.classList.remove('has-keys');
 resizePage()
});
if('ResizeObserver' in window){
 const sizeWatch=new ResizeObserver(queueLayout);
 for(const panel of [hero,studioPic,gallery])sizeWatch.observe(panel)
}
keysCanvas.addEventListener('webglcontextlost',()=>studioPic.classList.remove('has-keys'));
keysCanvas.addEventListener('webglcontextrestored',queueLayout);
addEventListener('scroll',queueLayout,{passive:true});
addEventListener('resize',resizePage);
addEventListener('pageshow',resizePage);
if(!dockDeferred)startDock();
else{
 // Wait for native fragment scrolling before checking the viewport.
 const permitDock=()=>{dockCanStart=true;queueLayout()};
 if(document.readyState!=='complete')addEventListener('load',permitDock,{once:true});
 for(const panel of [detail,brief,viewer,cinema])panel.addEventListener('close',permitDock);
 addEventListener('hashchange',()=>{
   if(!location.hash||location.hash==='#ana-sayfa')dockCanStart=true;
   queueLayout()
 });
 // Keyboard focus and pointer activity are explicit intent to use hardware.
 for(const node of [product,$('.inspect'),$('.inline-tools')]){
   for(const event of ['pointerdown','focusin'])node?.addEventListener(event,()=>{
     dockCanStart=true;tryDeferredDock()
   })
 }
}
resizePage();
contactLink();
visitFilm()

}
