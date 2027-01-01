import {guide} from './shu-guide.js?v=3';
import {createHub} from './shu-hub.js?v=3';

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

let brain, pending, typedLocally=false;
const hub=createHub(en,mode);
function mode(){
  const state=hub.status();
  const active=hub.canAsk();
  const local=state==='local';
  switchAI.disabled=!!pending;
  switchAI.textContent=local?t('Yerel mod','Local mode'):active?t('AI Hub açık','AI Hub on'):t('AI bekliyor','AI paused');
  switchAI.setAttribute('aria-pressed',String(!local));
  switchAI.dataset.state=state;
  switchAI.title=local?t('AI Hub’a bağlan','Connect to AI Hub'):t('Yalnız bu cihazda konuş','Switch to local replies');
  note.textContent=local?t('Sohbet bu sayfada kalır.','Chat stays on this page.'):
    state==='limited'?t('Kota doldu · Yerel yanıtlar','Limit reached · Local replies'):
    !active?t('Bağlantı yok · Yerel yanıtlar','Offline · Local replies'):
    typedLocally?t('Bu mesaj cihazda kalır.','This reply stays local.'):
    t('Özel bilgi paylaşma.','Keep private details out.');
}
switchAI.onclick=()=>{
  if(input.value)typedLocally=true;
  hub.toggle();
};
function sync(){
  send.disabled=!!pending||!input.value.trim();
  mode();
  input.rows=Math.min(4,Math.max(1,input.value.split('\n').length,Math.ceil(input.value.length/38)));
}
function welcome(){
  pending?.abort();
  pending=null;
  brain=guide(en);
  typedLocally=false;
  hub.clear();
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
  if(result.unsaved){input.value=result.unsaved;typedLocally=true;sync()}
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
    for (const {label,url,action,newTab} of result.actions){
      if(url){
        const a=newNode(links,'a','',label);
        a.href=url;
        if(newTab||a.origin!==location.origin){a.target='_blank';a.rel='noopener noreferrer'}
        icon(a,'link');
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
// Include the on-screen recommendations when a follow-up needs a model.
function contextText(result){
  return [result.text, ...(result.entries||[]).map(item=>
    en ? item.en+' — '+item.aboutEn : item.tr+' — '+item.aboutTr
  )].filter(Boolean).join('\n');
}
async function talk(raw,action){
  if(pending||!raw) return;
  const useAI=hub.canAsk() && (!typedLocally||!!action);
  if(!action){input.value='';typedLocally=false}
  if(reset.hidden){feed.replaceChildren();reset.hidden=false}
  feed.querySelector('.sc-edit')?.remove();
  const start=bubble('me',raw);
  const sensitive=/\S+@\S+\.\S+|(?:\d[\s.()-]*){10,}|(?:^|[^\p{L}])(?:password|şifre|sifre|parola|sk-|bearer)\S*/iu.test(raw);
  const result=sensitive ? {text:t('Özel bilgileri sohbete yazmana gerek yok. İletişim adresini yalnızca formda paylaşabilirsin.','Keep personal details out of chat. You can enter your email in the contact form.'),actions:[{label:t('Formu aç','Open form'),action:'contact'}]} : brain.respond(raw,action);
  if(sensitive) start.textContent=t('Özel bilgi gizlendi','Private details hidden');
  if(result.navigate){
    const target=new URL(result.navigate,location.origin);
    const hasDraft=brain.draft()||$('#idea').value||$('#reply').value||input.value;
    if(target.origin===location.origin && !hasDraft){
      bubble('bot',t('Açıyorum.','Opening it now.'));
      sync();
      panel.close();
      location.assign(target.href);
      return;
    }
    result.text=t('Taslağın burada kalsın diye bağlantıyı yeni sekmede açabilirsin.',
      'Open this link in a new tab to keep your draft here.');
    result.entries=[];
    result.actions[0].newTab=true;
  }
  if(result.clearContext||result.projectIntro)hub.clear();
  if(result.ai&&useAI){
    const controller=pending=new AbortController();
    sync();
    const waiting=bubble('wait',t('SHU yazıyor…','SHU is typing…'));
    end();
    const answer=await hub.reply(raw,controller);
    waiting.remove();
    if(pending!==controller)return;
    pending=null;
    if(answer)result.text=answer;
  }else if(useAI && !sensitive && !result.private && !result.draft && !result.clearContext && result.text){
    hub.remember(raw,contextText(result));
  }
  render(result);
  sync();
  feed.scrollTop=Math.min(feed.scrollHeight-feed.clientHeight,start.offsetTop-12);
  while(feed.childElementCount>80) feed.firstElementChild.remove();
  if(panel.open&&matchMedia('(pointer:fine)').matches)input.focus({preventScroll:true});
}
input.oninput=()=>{
  // Do not upgrade a message started in local mode to a remote request.
  typedLocally=!!input.value && (typedLocally||!hub.canAsk());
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
  if(e.target.closest('a:not([target])'))panel.close();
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
  hub.connect();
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
