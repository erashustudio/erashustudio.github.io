'use strict';
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s));
const header=$('header'), hero=$('.hero'), product=$('.product'), viewer=$('#viewer'), detail=$('#detail'), brief=$('#brief');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let english=false, current='pad', scene, openId=0;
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
    if(el.matches('.view-controls button, .choices button, .close, #copy'))el.title=value;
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
  product.style.setProperty('--x',x*12+'px');product.style.setProperty('--y',y*10+'px');
  product.style.setProperty('--rx',-y*5+'deg');product.style.setProperty('--ry',x*6+'deg');
  tick=(Math.abs(targetX-x)+Math.abs(targetY-y)>.003)?requestAnimationFrame(parallax):0;
}
function track(a,b){
 if(motion.matches)return;
 targetX=a;targetY=b;if(!tick)tick=requestAnimationFrame(parallax);
}
hero.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')track(e.clientX/hero.clientWidth*2-1,(e.clientY-hero.getBoundingClientRect().top)/hero.clientHeight*2-1)});
hero.addEventListener('pointerleave',()=>track(0,0));
const models=['pad','key','chip'];
function changeModel(id){
 const different=current!==id;
 current=id;
 for(const button of $$('[data-model]'))button.setAttribute('aria-pressed',String(button.dataset.model===id));
 $('#object-name').textContent=$('[data-model="'+id+'"]').getAttribute('aria-label');
 if(scene&&viewer.open)scene.select(id);
 if(!different)return;
 const img=new Image();img.alt='';img.src='media-'+id+'.webp';
 img.decode().then(()=>{
   if(current!==id)return;
   product.dataset.active=id;
   $('.float').replaceChildren(img);
   if(!motion.matches)img.animate([{opacity:0,scale:.82,rotate:'-6deg'},{opacity:1,scale:1,rotate:'0deg'}],{duration:520,easing:'cubic-bezier(.2,.75,.24,1)'});
 }).catch(()=>{if(id===current){product.dataset.active=id;img.src='media-'+id+'-s.webp';$('.float').replaceChildren(img)}});
}
for(const b of $$('[data-model]'))b.onclick=()=>changeModel(b.dataset.model);
for(const group of $$('.choices'))group.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();const key=models[(models.indexOf(current)+(e.key==='ArrowRight'?1:2))%3];changeModel(key);$('[data-model="'+key+'"]',group).focus();
});
for(const btn of $$('[data-close]'))btn.onclick=()=>btn.closest('dialog').close();
for(const d of [brief,detail]){
 d.onclick=e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}};
}
for(const b of $$('.inspect'))b.onclick=async()=>{
 const op=++openId;viewer.showModal();
 $('#object-name').textContent=$('[data-model="'+current+'"]').getAttribute('aria-label');
 $('#wait').hidden=false;
 try{
   const {makeScene}=window.ErashuScene;
   if(!viewer.open||op!==openId)return;
   if(!scene)scene=makeScene(viewer);
   scene.select(current);
   $('#wait').hidden=true;
 }catch(err){
   console.error(err);
   $('#wait').textContent=tr('3D model yüklenemedi. Sayfayı yenileyip tekrar deneyin.','3D model unavailable. Refresh to try again.');
 }
};
viewer.addEventListener('close',()=>{++openId;scene?.pause()});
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
 for(const film of $$('[data-film]',detail))film.onclick=()=>{
   if(film.getAttribute('aria-pressed')==='false'){
     for(const other of $$('[data-film]',detail))other.setAttribute('aria-pressed',String(other===film));
     video.src='media-'+film.dataset.film+'.mp4';
     video.removeAttribute('poster');video.setAttribute('aria-label',film.textContent);
   }
   video.play().catch(()=>{});
 };
 detail.showModal();detail.scrollTop=0;
};
detail.addEventListener('close',()=>{$('video',detail)?.pause();$('#detail-body').replaceChildren()});
for(const button of $$('.start'))button.onclick=()=>{
 $('#feedback').textContent='';brief.showModal();brief.scrollTop=0;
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
