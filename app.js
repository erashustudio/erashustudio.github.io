'use strict';
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const header=$('header'), hero=$('.hero'), product=$('.product'), viewer=$('#viewer'), detail=$('#detail'), brief=$('#brief');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let english=false, scene;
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
function language(){
  document.documentElement.lang=tr('tr','en');
  document.title=tr('Erashu Studio — Oyun ve Yazılım Stüdyosu','Erashu Studio — Game & Software Studio');
  $('#lang span').textContent=tr('TR','EN');
  $('#lang').title=tr('English','Türkçe');
  $('#lang').setAttribute('aria-label',tr('Switch to English','Türkçeye geç'));
  translate(document);
  $('#feedback').textContent='';
  scene?.sync();
}
$('#lang').onclick=()=>{english=!english;language();previewLabel()};
language();
function menu(open){
  header.classList.toggle('menu-open',open);
  $('#mobile').setAttribute('aria-expanded',String(open));
}
$('#mobile').onclick=()=>menu(!header.classList.contains('menu-open'));
document.addEventListener('click',e=>{if(!e.target.closest('#mobile, #lang'))menu(false)});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&header.classList.contains('menu-open')){menu(false);$('#mobile').focus()}
});
header.addEventListener('focusout',e=>{if(!header.contains(e.relatedTarget))menu(false)});
const sections=$$('main>section');
function scrollState(){
  header.classList.toggle('stuck',scrollY>34);
  let section=sections.filter(s=>s.getBoundingClientRect().top<innerHeight*.34).at(-1)||sections[0];
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-4)section=sections.at(-1);
  for(const a of $$('nav a')){
   if(a.hash==='#'+section.id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
  }
}
scrollState();
for(let i=0;i<32;i++){
  const e=document.createElement('i');
  e.style.cssText='left:'+(21+Math.random()*78)+'%;top:'+Math.random()*102+'%;--l:'+(1.3+Math.random()*6)+'px;--d:'+(3.3+Math.random()*6)+'s;--delay:-'+Math.random()*9+'s';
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
 if(motion.matches)return;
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
function updateStage({open,autoplay,zoom,progress=0,focus=0}){
 const name=gearName(focus);
 const action=focus?(progress>0?tr('Birleştir','Assemble'):tr('Parçaları ayır','Disassemble')):open?tr('Şarja tak','Dock devices'):tr('Ekipmanları ayır','Release devices');
 const back=tr('İstasyona dön','Back to dock');
 const label=focus?back:action;
 for(const el of [$('#travel'),$('#view-travel')]){
   el.min=0;el.value=Math.round(progress*100);
   el.style.setProperty('--pct',el.value+'%');
   el.setAttribute('aria-valuetext',name+' · '+el.value+'%');
   el.disabled=!focus
 }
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
 $('#in').disabled=zoom>=2.6;
 $('#out').disabled=zoom<=.58;
 for(const [b,text,pressed] of [[$('#explode'),action,focus?progress>0:open],[$('#separate'),label,open]]){
    b.setAttribute('aria-pressed',String(pressed));
    b.setAttribute('aria-label',text);
    $('span',b).textContent=text
 }
}
try{
 scene=window.ErashuScene.makeScene(product,viewer,{onChange:updateStage,onHover:previewName});
 scene.select('dock');
 for(const el of [$('#travel'),$('#view-travel')])el.oninput=()=>scene.seek(Number(el.value)/100);
 for(const b of document.querySelectorAll('[data-subject]'))b.onclick=()=>scene.inspect(Number(b.dataset.subject));
 $('#separate').onclick=()=>{if(hero.classList.contains('solo'))scene.inspect(0);else scene.toggle()};
 $('#explode').onclick=()=>scene.toggle();
 for(const b of [$('#home-reset'),$('#reset')])b.onclick=()=>scene.reset();
 $('#spin').onclick=()=>scene.spin();
 $('#in').onclick=()=>scene.adjust(1.2);
 $('#out').onclick=()=>scene.adjust(1/1.2);
 requestAnimationFrame(()=>product.classList.add('ready'));
}catch(error){
 console.warn('3D',error);
 scene=null;
 $('.inline-tools').hidden=true;
 $('.inspect').hidden=true;
 $('#artifact').hidden=true;
 $('.poster').alt=tr('Erashu şarj istasyonu','Erashu charging station');$('.charge').hidden=true;
}

for(const btn of $$('[data-close]'))btn.onclick=()=>btn.closest('dialog').close();
for(const d of [brief,detail]){
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}};
}
$('.inspect').onclick=()=>{if(!scene)return;viewer.showModal();syncClips();scene.expand(true);};
viewer.addEventListener('close',()=>scene?.expand(false));
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!viewer.open&&!detail.open&&!brief.open&&hero.classList.contains('solo'))scene?.inspect(0)
});
brief.addEventListener('close',()=>scene?.pause(false));
for(const btn of $$('[data-filter]'))btn.onclick=()=>{
 for(const b of $$('[data-filter]'))b.setAttribute('aria-pressed',String(b===btn));
 for(const article of $$('.project')){
  article.hidden=btn.dataset.filter!=='all'&&btn.dataset.filter!==article.dataset.category;
  if(!article.hidden&&!motion.matches)article.animate([{opacity:.2,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:350});
 }
 $('.gallery').classList.toggle('single',['web','mobile'].includes(btn.dataset.filter));
 previewVisibility();scrollState();queueLayout();
};

// Film cards have their own short, silent encodes. The main movies live in
// inert templates until a visitor explicitly opens one.
const clips=$$('.teaser-video'), visible=new Set(), loaded=new Set(), requests=new Map();
const previews=$('#preview-toggle');
const saving=()=>!!window.navigator?.connection?.saveData;
let allow=!motion.matches&&!saving();
function previewLabel(){
 const label=allow?tr('Önizlemeleri duraklat','Pause previews'):tr('Önizlemeleri oynat','Play previews');
 previews.setAttribute('aria-pressed',String(allow));
 previews.setAttribute('aria-label',label);previews.title=label;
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
 const active=allow&&!document.hidden&&!detail.open&&!brief.open&&!viewer.open;
 for(const v of clips){
   const show=active&&visible.has(v)&&!v.closest('.project').hidden;
   if(show)playClip(v);
   else{
     if(!v.paused||requests.has(v))v.pause();
     requests.delete(v)
   }
 }
}
const watch='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const {target:v,isIntersecting,intersectionRatio} of entries){
   if(isIntersecting&&intersectionRatio>=.19)visible.add(v);else visible.delete(v)
 }
 syncClips()
},{threshold:[0,.19,.5,1]}):null;
function visibleByRect(){
 if(watch)return;
 for(const v of clips){
    const box=v.getBoundingClientRect();
    if(box.height&&box.bottom>0&&box.top<innerHeight)visible.add(v);
    else visible.delete(v)
 }
 syncClips()
}
for(const v of clips){
 v.addEventListener('playing',()=>{v.classList.add('running');v.closest('.cover').classList.add('playing')});
 v.addEventListener('pause',()=>v.closest('.cover').classList.remove('playing'));
 v.addEventListener('error',()=>{v.classList.remove('running');v.closest('.cover').classList.remove('playing')});
 v.addEventListener('timeupdate',()=>{
    if(!v.paused&&v.duration>0)v.closest('.cover').style.setProperty('--played',String(v.currentTime/v.duration))
 });
 watch?.observe(v)
}
previews.onclick=()=>{allow=!allow;previewLabel();syncClips()};
document.addEventListener('visibilitychange',syncClips);
addEventListener('pageshow',syncClips);
addEventListener('pagehide',()=>{for(const v of clips)v.pause();$('video',detail)?.pause()});
for(const panel of [brief,viewer])panel.addEventListener('close',syncClips);
previewVisibility();
const filmNames=new Map($$('.project.game .project-open').map(b=>[b.dataset.project,$('strong',b).textContent]));
const films=[...filmNames.keys()], rail=$('.film-rail',detail);
let showing='';
function neighbor(steps){
 const i=films.indexOf(showing);
 return films[(i+steps+films.length)%films.length]
}
function openWork(id,fromUrl=false){
 const tpl=$('#template-'+id);if(!tpl)return;
 if(showing&&detail.open)$('video',detail)?.pause();
 showing=id;
 $('#detail-body').replaceChildren(tpl.content.cloneNode(true));
 $('h2',detail).id='detail-name';
 translate(detail);
 const v=$('video',detail);
 rail.hidden=!v;
 if(v){
   $('#film-prev b').textContent=filmNames.get(neighbor(-1));
   $('#film-next b').textContent=filmNames.get(neighbor(1));
   v.defaultMuted=v.muted=true;
 }
 scene?.pause(true);
 if(!detail.open)detail.showModal();
 detail.scrollTop=0;
 syncClips();
 if(v){
   v.addEventListener('error',()=>{
     if(!detail.open||showing!==id)return;
     const msg=document.createElement('p');
     msg.setAttribute('role','status');
     msg.textContent=tr('Film yüklenemedi. Bağlantını kontrol edip yeniden dene.','The film could not load. Check your connection and try again.');
     $('.detail-text',detail).append(msg)
   },{once:true});
   v.play().catch(()=>{})
 }
 // Fragment links let a copied project URL open the same film on another
 // device. Advance within this single history entry when switching films.
 if(!fromUrl&&window.history?.pushState){
   const state=window.history.state||{},url='#work-'+id;
   try{
     if(state.movie)window.history.replaceState(state,'',url);
     else window.history.pushState({movie:true,previous:location.hash},'',url)
   }catch{}
 }
}
for(const b of $$('.project-open'))b.onclick=()=>openWork(b.dataset.project);
$('#film-prev').onclick=()=>openWork(neighbor(-1));
$('#film-next').onclick=()=>openWork(neighbor(1));
detail.addEventListener('keydown',ev=>{
 if(ev.target?.tagName==='VIDEO'||rail.hidden||ev.altKey||ev.metaKey||ev.ctrlKey)return;
 if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){
   ev.preventDefault();openWork(neighbor(ev.key==='ArrowLeft'?-1:1))
 }
});
function followWork(){
 const id=location.hash?.match(/^#work-([a-z-]+)$/)?.[1];
 if(id&&$$('.project-open').some(b=>b.dataset.project===id)){
   if(!detail.open||id!==showing)openWork(id,true)
 }else if(detail.open)detail.close()
}
detail.addEventListener('close',()=>{
 if(detail.open)return;
 $('video',detail)?.pause();$('#detail-body').replaceChildren();showing='';
 if(window.history&&location.hash?.startsWith('#work-')){
   if(window.history.state?.movie)window.history.back();
   else window.history.replaceState(null,'','#projeler')
 }
 scene?.pause(false);syncClips()
});
addEventListener('hashchange',followWork);
if(location.hash?.startsWith('#work-'))followWork();
for(const button of $$('.start'))button.onclick=()=>{
 $('#feedback').textContent='';scene?.pause(true);brief.showModal();syncClips();brief.scrollTop=0;
};
const email='erashustudio@gmail.com';
$('#idea').oninput=()=>$('#idea').setCustomValidity('');
$('#brief-form').onsubmit=e=>{
 e.preventDefault();
 const text=$('#idea').value.trim();
 if(!text){$('#idea').setCustomValidity(tr('Proje fikrini yaz.','Enter a short project description.'));$('#idea').reportValidity();return}
 const subject='Erashu Studio • '+$('fieldset input:checked + span').textContent+tr(' projesi',' project');
 $('#feedback').textContent=tr('E-posta uygulaması açılmadıysa adresi kopyalayıp bize yazabilirsin.','If your email app did not open, copy our address to contact us.');
 location.href='mailto:'+email+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(text);
};
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(email);$('#feedback').textContent=tr('E-posta adresi kopyalandı.','Email address copied.')}
 catch{const r=document.createRange();r.selectNodeContents($('.copyline a'));getSelection().removeAllRanges();getSelection().addRange(r);$('#feedback').textContent=tr('Adresi seçtim. Şimdi kopyalayabilirsin.','Address selected. You can now copy it.')}
};


// A short sticky camera pass. Native document scrolling drives the pose;
// no page-level wheel handler, synthetic scroll position, or input lock.
const reel=$('.orbit-reel'),studioPic=$('.studio-pic'),keysCanvas=$('#switches'),gallery=$('.gallery');
const clip01=n=>Math.min(1,Math.max(0,n));
let switches,failed=false,layout=0,before=-1;
const set=(node,k,v)=>node.style.setProperty(k,String(v));
function paintLayout(){
 layout=0;
 scrollState();visibleByRect();
 const top=reel.getBoundingClientRect(),stage=hero.getBoundingClientRect();
 const album=gallery.getBoundingClientRect(),bank=studioPic.getBoundingClientRect();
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
 if(!still&&enters&&!failed&&scene){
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
 const fit=!!scene&&!motion.matches&&hero.clientHeight<=innerHeight+5;
 reel.classList.toggle('has-pass',fit);
 before=-1;queueLayout()
}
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
addEventListener('resize',()=>{menu(false);resizePage()});
addEventListener('pageshow',resizePage);
resizePage()
