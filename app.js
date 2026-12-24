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
$('#lang').onclick=()=>{english=!english;language()};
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
addEventListener('scroll',scrollState,{passive:true});addEventListener('resize',()=>{menu(false);scrollState()});scrollState();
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

function updateStage({id,open,autoplay,zoom,progress=0,focus=0}){
 const label=focus?(progress>.4?tr('Birleştir','Assemble'):tr('Parçaları ayır','Disassemble')):open?tr('Şarja tak','Dock devices'):tr('Ekipmanları ayır','Release devices');
 const name=[tr('Şarj istasyonu','Charging station'),tr('Oyun kumandası','Gamepad'),tr('Mekanik klavye','Mechanical keyboard'),tr('Oyuncu faresi','Gaming mouse'),tr('Oyuncu kulaklığı','Gaming headset')][focus];
 for(const el of [$('#travel'),$('#view-travel')]){
   const low=el.id==='view-travel'&&focus?40:0;
   el.min=low;el.value=Math.round(progress*100);
   el.style.setProperty('--pct',100*(el.value-low)/(100-low)+'%');
   el.setAttribute('aria-valuetext',progress===0?tr('Şarjda','Docked'):progress<.4?tr('İstasyondan ayrılıyor','Releasing'):progress===.4?tr('Ekipmanlar ayrıldı','Undocked'):tr('Parçalar ayrıldı ','Disassembly ')+Math.round((progress-.4)/.6*100)+'%')
 }
 for(const b of document.querySelectorAll('[data-subject]'))b.setAttribute('aria-pressed',String(Number(b.dataset.subject)===focus));
 viewer.classList.toggle('solo',!!focus);
 for(const s of document.querySelectorAll('.charge')){s.classList.toggle('released',open);s.title=$('.status',s).textContent=open?tr('Bağlantı kesildi','Undocked'):tr('Şarj oluyor','Charging')}
 $('#separate').dataset.short=open?tr('Şarja tak','Dock'):tr('Ayır','Release');
 $('#object-name').textContent=name;
 $('#artifact').setAttribute('aria-label',name+' · '+label);
 $('#spin').setAttribute('aria-pressed',String(autoplay));
 $('#in').disabled=zoom>=2.6;
 $('#out').disabled=zoom<=.58;
 for(const b of [$('#explode'),$('#separate')]){
    b.setAttribute('aria-pressed',String(focus?progress>.4:open));
    b.setAttribute('aria-label',label);
    $('span',b).textContent=label;
 }
}
try{
 scene=window.ErashuScene.makeScene(product,viewer,{onChange:updateStage});
 scene.select('dock');
 for(const el of [$('#travel'),$('#view-travel')])el.oninput=()=>scene.seek(Number(el.value)/100);
 for(const b of document.querySelectorAll('[data-subject]'))b.onclick=()=>scene.inspect(Number(b.dataset.subject));
 for(const b of [$('#separate'),$('#explode')])b.onclick=()=>scene.toggle();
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
$('.inspect').onclick=()=>{if(!scene)return;viewer.showModal();scene.expand(true);};
viewer.addEventListener('close',()=>scene?.expand(false));
for(const panel of [detail,brief])panel.addEventListener('close',()=>scene?.pause(false));
for(const btn of $$('[data-filter]'))btn.onclick=()=>{
 for(const b of $$('[data-filter]'))b.setAttribute('aria-pressed',String(b===btn));
 for(const article of $$('.project')){
  article.hidden=btn.dataset.filter!=='all'&&btn.dataset.filter!==article.dataset.category;
  if(!article.hidden&&!motion.matches)article.animate([{opacity:.2,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:350});
 }
 scrollState();
};
for(const b of $$('.project-open'))b.onclick=()=>{
 const template=$('#template-'+b.dataset.project);
 $('#detail-body').replaceChildren(template.content.cloneNode(true));
 $('h2',detail).id='detail-name';
 translate(detail);
 const video=$('video',detail);
 scene?.pause(true);detail.showModal();detail.scrollTop=0;
 if(video){video.play().catch(()=>{})}
};
detail.addEventListener('close',()=>{$('video',detail)?.pause();$('#detail-body').replaceChildren()});
for(const button of $$('.start'))button.onclick=()=>{
 $('#feedback').textContent='';scene?.pause(true);brief.showModal();brief.scrollTop=0;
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
