import {guide} from './shu-guide.js?v=2';

const en = document.documentElement.lang === 'en';
const t = (tr,eng) => en ? eng : tr;
const $ = selector => document.querySelector(selector);
const host = $('.product .shu');
const newNode = (parent,tag,cls,text) => {
  const el=document.createElement(tag);
  if (cls) el.className=cls;
  if (text) el.textContent=text;
  parent.append(el);
  return el;
};
const paths = {
  chat:'M20 11a8 8 0 0 1-8 8H4l1.6-3A8 8 0 1 1 20 11ZM9 11h.1M12 11h.1M15 11h.1',
  games:'M8 6h8c3 0 4 3 5 9 .7 5-2 6-5 2l-1-1H9l-1 1c-3 4-5.7 3-5-2C4 9 5 6 8 6ZM6 11h4m-2-2v4m7-1h.1M17 10h.1',
  project:'M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM10 21h4M12 17v-5l-2-2m2 2 2-2',
  pages:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM16 8l-2.5 5.5L8 16l2.5-5.5Z',
  next:'m9 6 6 6-6 6', link:'M5 12h14m-6-6 6 6-6 6',
  close:'M6 6l12 12M6 18 18 6', reset:'M3 5v5h5M3 10a9 9 0 1 1 1 7',
  send:'M12 20V4m-7 7 7-7 7 7'
};
function icon(node,name) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',paths[name]);
  svg.append(path);
  node.append(svg);
}
function button(parent,cls,label,symbol) {
  const btn=newNode(parent,'button',cls);
  btn.type='button';
  if(symbol) {
    btn.title=label;
    btn.setAttribute('aria-label',label);
    icon(btn,symbol);
  } else btn.textContent=label;
  return btn;
}
const openLabel=t('SHU ile sohbet et','Chat with SHU');
const launcher=button(document.body,'',openLabel);
launcher.id='shu-launch';
const portrait=newNode(launcher,'img');
portrait.src='/shu.webp';
portrait.alt='';
launcher.prepend(portrait);
icon(launcher,'chat');
const speech=$('.shu .hello');
speech.textContent=t('Selam, ben SHU! Konuşalım mı?','Hi, I’m SHU! Let’s chat');
icon(speech,'chat');
host.classList.add('can-chat');
host.setAttribute('aria-label',openLabel);
const panel=newNode(document.body,'dialog');
panel.id='shu-chat';
panel.setAttribute('aria-label',openLabel);
const bar=newNode(panel,'div','sc-top');
const logo=newNode(bar,'img');
logo.src='/media-logo.svg';
logo.alt='Erashu Studio';
newNode(bar,'strong','',t('SHU ile sohbet','Chat with SHU'));
const reset=button(bar,'sc-icon',t('Sohbeti temizle','Clear conversation'),'reset');
const close=button(bar,'sc-icon',t('Kapat','Close'),'close');
const feed=newNode(panel,'div','sc-feed');
feed.setAttribute('role','log');
feed.setAttribute('aria-label',t('Sohbet','Conversation'));
feed.tabIndex=0;
const bottom=newNode(panel,'div','sc-bottom');
const composer=newNode(bottom,'div','sc-compose');
const input=newNode(composer,'textarea');
input.maxLength=600;
input.rows=1;
input.setAttribute('aria-label',t('SHU’ya mesaj yaz','Message SHU'));
input.placeholder=t('Aklında ne var?','What’s on your mind?');
input.enterKeyHint='send';
input.autocomplete='off';
const send=button(composer,'sc-submit',t('Gönder','Send'),'send');
const foot=newNode(bottom,'div','sc-info');
const switchAI=button(foot,'sc-mode','');
const note=newNode(foot,'span');
const privacy=newNode(foot,'a','',t('Gizlilik','Privacy'));
privacy.href=t('/gizlilik.html#shu','/privacy.html#shu');
privacy.target='_blank';
privacy.rel='noopener noreferrer';

let brain, historyAI=[], pending, ready=false, local=false, checking=false, lastCheck=0;
function mode(){
  const active=ready&&!local;
  switchAI.disabled=!!pending||checking;
  switchAI.textContent=checking?t('Bağlanıyor…','Connecting…'):active?t('AI Hub açık','AI Hub on'):t('Yerel mod','Local mode');
  switchAI.setAttribute('aria-pressed',String(active));
  switchAI.title=active?t('Yalnız bu cihazda konuş','Switch to local replies'):t('AI Hub’a bağlan','Connect to AI Hub');
  note.textContent=active?t('Özel bilgi paylaşma.','Keep private details out.'):t('Sohbet bu sayfada kalır.','Chat stays on this page.');
}
async function checkHub(){
  if(ready||local||checking||Date.now()-lastCheck<60000) return;
  lastCheck=Date.now();
  checking=true;mode();
  try{
    const res=await fetch('/api/shu',{credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(4000)});
    ready=res.ok && (await res.json()).ready===true;
  }catch{ready=false}
  checking=false;mode();
}
switchAI.onclick=async()=>{
  if(ready) local=!local;
  else {lastCheck=0;local=false;await checkHub()}
  historyAI=[];
  mode();
  if(!ready) note.textContent=t('AI Hub şu an kapalı.','AI Hub unavailable.');
};
function sync(){
  send.disabled=!!pending||!input.value.trim();
  switchAI.disabled=!!pending||checking;
  input.rows=Math.min(4,Math.max(1,input.value.split('\n').length,Math.ceil(input.value.length/38)));
}
function welcome(){
  pending?.abort();
  pending=null;
  brain=guide(en);
  historyAI=[];
  feed.replaceChildren();
  input.value='';
  sync();
  reset.hidden=true;
  const intro=newNode(feed,'div','sc-intro');
  newNode(intro,'strong','',t('Selam,\nben SHU!','Hey,\nI’m SHU!'));
  newNode(intro,'span','',t('Stüdyo rehberin','Your studio guide'));
  newNode(feed,'p','sc-lead',t('Birlikte oyun seçelim mi? Aklında bir proje varsa onu da dinlemek isterim.','Let’s find a game together. Or tell me about that project you’ve been thinking of.'));
  const menu=newNode(feed,'div','sc-menu');
  for(const [action,label] of [['games',t('Bana oyun öner','Find me a game')],['project',t('Bir fikrim var','I have an idea')],['pages',t('Siteyi gezdir','Show me around')]]){
    const btn=button(menu,'',label);
    icon(btn,action);btn.prepend(btn.lastChild);
    icon(btn,'next');
    btn.onclick=()=>talk(label,action);
  }
}
function bubble(who,text){
  return newNode(feed,'p','sc-bubble sc-'+who,text);
}
function end(){
  feed.scrollTop=feed.scrollHeight;
}
function presentDraft(result){
  const box=newNode(feed,'div','sc-edit');
  const label=newNode(box,'label','',t('Proje taslağın','Your project draft'));
  const edit=newNode(label,'textarea');
  edit.rows=4;
  edit.maxLength=1200;
  edit.value=brain.draft();
  const msg=newNode(box,'p','',t('Taslağı düzenleyebilirsin. Stüdyoya henüz gönderilmedi.','Edit your draft here. It hasn’t been sent to the studio.'));
  const apply=button(box,'sc-apply',t('İletişim formuna aktar','Move to contact form'));
  edit.oninput=()=>{
    brain.updateDraft(edit.value);
    apply.disabled=!edit.value.trim();
  };
  apply.onclick=()=>{
    const idea=$('#idea');
    const draft=edit.value.trim();
    if(!draft)return;
    const existing=idea.value.trim();
    const combined=existing&&!existing.endsWith(draft)?existing+'\n\n'+draft:existing||draft;
    if(combined.length>idea.maxLength||$('#send').disabled){
      msg.textContent=t('Formdaki mevcut mesajı korudum. Taslağı kısalt veya formu kontrol et.','Your existing message is safe. Shorten the draft or check the form.');
      return;
    }
    panel.close();
    document.dispatchEvent(new CustomEvent('shu:brief',{detail:{type:brain.type(),text:combined}}));
  };
  if(result.unsaved){input.value=result.unsaved;sync()}
}
function render(result) {
  if(result.text) bubble('bot',result.text);
  if(result.draft) presentDraft(result);
  for(const item of result.entries||[]){
    const a=newNode(feed,'a','sc-card');
    a.href=en?item.pathEn:item.path;
    if(item.img){
      const img=newNode(a,'img');
      img.src=item.img;
      img.alt='';
    }else{
      newNode(a,'span','sc-scene sc-'+item.id).setAttribute('aria-hidden','true');
    }
    const copy=newNode(a,'span');
    newNode(copy,'strong','',en?item.en:item.tr);
    newNode(copy,'span','',en?item.aboutEn:item.aboutTr);
    icon(a,'link');
  }
  if(result.actions?.length){
    const links=newNode(feed,'div','sc-links');
    for (const {label,url,action} of result.actions){
      if(url){
        const a=newNode(links,'a','',label);
        a.href=url;icon(a,'link');
      }else{
        const b=button(links,'',label);
        b.onclick=()=>{
          if(action==='contact'||action==='film'){
            panel.close();
            $(action==='film'?'.play-reel':'.start').click();
          }else talk(label,action);
        };
      }
    }
  }
}
// Only turns written while AI is on are sent. Never send drafts, form data or page URLs.
async function ask(raw,controller) {
  const messages=[...historyAI.slice(-6),{role:'user',content:raw}];
  const timeout=setTimeout(()=>controller.abort(),16000);
  try{
    const response=await fetch('/api/shu',{method:'POST',mode:'same-origin',referrerPolicy:'origin',credentials:'omit',cache:'no-store',redirect:'error',
      signal:controller.signal,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({lang:en?'en':'tr',messages})});
    if(!response.ok) throw Error();
    const {reply}=await response.json();
    if(typeof reply!=='string'||!reply.trim()||/https?:\/\/|www\./i.test(reply)) throw Error();
    const answer=reply.trim().slice(0,600);
    const text=historyAI.length ? answer.replace(/^(?:(?:selam|merhaba|hey|hello|hi)[!,.\s]+)?(?:ben |i(?:’|'| a)m )SHU[.!]+\s+/i,'')||answer : answer;
    if(pending===controller) historyAI=[...messages,{role:'assistant',content:text}].slice(-6);
    return text;
  }finally{clearTimeout(timeout)}
}
async function talk(raw,action){
  if(pending||!raw) return;
  if(!action) input.value='';
  if(reset.hidden){feed.replaceChildren();reset.hidden=false}
  feed.querySelector('.sc-edit')?.remove();
  const start=bubble('me',raw);
  const sensitive=/\S+@\S+\.\S+|(?:\d[\s.()-]*){10,}|(?:^|[^\p{L}])(?:password|şifre|sifre|parola|sk-|bearer)\S*/iu.test(raw);
  const result=sensitive ? {text:t('Özel bilgileri sohbete yazmana gerek yok. İletişim adresini yalnızca formda paylaşabilirsin.','Keep personal details out of chat. You can enter your email in the contact form.'),actions:[{label:t('Formu aç','Open form'),action:'contact'}]} : brain.respond(raw,action);
  if(sensitive) start.textContent=t('Özel bilgi gizlendi','Private details hidden');
  if(result.clearContext)historyAI=[];
  // Give the model the actual opening exchange, without charging a turn for the preset.
  if(result.projectIntro && !local && (ready || (checking && action==='project'))){
    historyAI=[{role:'user',content:raw},{role:'assistant',content:result.text}];
  }
  if(result.ai&&ready&&!local&&!checking){
    const controller=pending=new AbortController();
    sync();
    const waiting=bubble('wait',t('SHU yazıyor…','SHU is typing…'));
    end();
    try{
      result.text=await ask(raw,controller);
      if(!brain.draft())result.actions=[];
    }catch{
      if(pending!==controller)return;
      ready=false;historyAI=[];mode();
      note.textContent=t('AI Hub yanıt vermedi.','AI Hub unavailable.');
    }finally{waiting.remove()}
    if(pending!==controller)return;
    pending=null;
  }
  render(result);
  sync();
  feed.scrollTop=Math.min(feed.scrollHeight-feed.clientHeight,start.offsetTop-12);
  while(feed.childElementCount>80) feed.firstElementChild.remove();
  if(panel.open&&matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
}
input.oninput=()=>{
  // Do not upgrade a message started in local mode to a remote request.
  if(input.value&&!ready&&!local){local=true;mode()}
  sync();
};
send.onclick=()=>talk(input.value.trim());
panel.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.target===input&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
    e.preventDefault();send.click();
  }
});
feed.addEventListener('click',e=>{
  if(e.target.closest('a'))panel.close();
});
reset.onclick=()=>{welcome();close.focus()};
close.onclick=()=>panel.close();
panel.onclick=e=>{
  const rect=panel.getBoundingClientRect();
  if(e.target===panel&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))panel.close();
};
function open(){
  if(document.querySelector('dialog[open]'))return;
  panel.showModal();
  document.dispatchEvent(new Event('shu:visibility'));
  if(matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
  else close.focus({preventScroll:true});
  checkHub();
}
panel.addEventListener('close',()=>document.dispatchEvent(new Event('shu:visibility')));
for(const btn of [host,launcher]){
  btn.setAttribute('aria-haspopup','dialog');
  btn.setAttribute('aria-controls',panel.id);
  btn.addEventListener('click',open);
}
function fromLink(){
  if(location.hash!=='#shu')return;
  history.replaceState(history.state,'',location.pathname+location.search);
  open();
}
function floating(){
  const r=host.getBoundingClientRect();
  launcher.hidden=!host.inert && getComputedStyle(host).visibility!=='hidden' && r.bottom>80 && r.top<innerHeight;
}
new IntersectionObserver(floating,{threshold:[0,.25,.5,1],rootMargin:'-80px 0px 0px'}).observe(host);
new MutationObserver(floating).observe(host,{attributes:true,attributeFilter:['class','inert']});
new MutationObserver(floating).observe($('.product'),{attributes:true,attributeFilter:['class']});
addEventListener('hashchange',fromLink);
welcome();mode();floating();fromLink();
