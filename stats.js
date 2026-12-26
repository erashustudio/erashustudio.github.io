(() => {
  'use strict';
  const key='studioAnalytics', id='G-G8SHN9Y3F2', days=90*86400;
  const social=/^\/arcade\/sosyal(?:\.html)?$/.test(location.pathname);
  // The offline device self-test must never send statistics.
  if(social&&new URLSearchParams(location.search).get('cihaz')==='1')return;
  function read(){
    try{
      const choice=JSON.parse(localStorage.getItem(key));
      if(choice && Number.isFinite(choice.until) && choice.until>Date.now())
        return {ga:choice.allow===true, studio:choice.studio===true};
    }catch{}
    return {ga:false,studio:false};
  }
  function clear(){
    for(const part of document.cookie.split(';')){
      const name=part.trim().split('=')[0];
      if(name==='_ga'||name==='_ga_G8SHN9Y3F2')document.cookie=name+'=; Max-Age=0; Path=/; Secure';
    }
  }
  function node(tag,parent,style={}){
    const el=document.createElement(tag);
    Object.assign(el.style,style);
    parent.append(el);
    return el;
  }
  const arcade=location.pathname.startsWith('/arcade/');
  // Keep the existing settings slot in 10 Saniye Sonra and leave the social
  // footer's original privacy action first (it is localized by the game).
  const footer=document.querySelector('#consent')||document.querySelector('footer .wrap')||document.querySelector('footer');
  if(arcade&&footer&&footer.id!=='consent')Object.assign(footer.style,{flexWrap:'wrap',columnGap:'14px',rowGap:'8px'});
  const open=node('button',footer||document.body,
    {font:'inherit',color:'inherit',background:'none',border:'none',textDecoration:'underline',textUnderlineOffset:'3px',cursor:'pointer',
      padding:'6px',minHeight:arcade?'36px':'auto',whiteSpace:'nowrap',flex:'0 0 auto',maxWidth:'100%'});
  open.type='button';
  const box=node('dialog',document.body,{position:'fixed',inset:'0',margin:'auto',boxSizing:'border-box',width:'min(470px,92vw)',maxHeight:'86dvh',overflow:'auto',overscrollBehavior:'contain',padding:'clamp(16px,5vw,24px)',borderRadius:'16px',background:'#161517',color:'#fafafa',border:'1px solid #454044',font:'16px/1.55 Inter,system-ui',textAlign:'left'});
  if(arcade)for(const type of ['keydown','keyup','click','pointerdown'])box.addEventListener(type,e=>e.stopPropagation());
  const heading=node('strong',box,{fontSize:'20px'}), intro=node('p',box,{margin:'10px 0',color:'#ddd9df'});
  function option(){
    const label=node('label',box,{display:'flex',gap:'12px',alignItems:'flex-start',cursor:'pointer',marginTop:'16px'});
    const input=node('input',label,{accentColor:'#d10c29',flex:'0 0 19px',width:'19px',height:'19px',margin:'3px 0 0'});
    input.type='checkbox';
    const text=node('span',label);
    return {input,title:node('strong',text),detail:node('small',text,{display:'block',fontSize:'14px',color:'#ddd9df'})};
  }
  const studio=option(),google=option();
  const policy=node('a',box,{display:'block',color:'#ffc1c6',textDecoration:'underline',margin:'16px 0'});
  const error=node('span',box,{color:'#ffc1c6',display:'block'});
  error.setAttribute('role','alert');
  const buttons=node('div',box,{display:'flex',gap:'8px',flexWrap:'wrap'});
  let tr;
  function localize(){
    tr=document.documentElement.lang.startsWith('tr');
    open.textContent=heading.textContent=tr?'Analiz tercihi':'Analytics preferences';
    box.setAttribute('aria-label',open.textContent);
    intro.textContent=tr?'Her ölçüm isteğe bağlıdır. Tercihini bu tarayıcıda 90 gün saklarız. İstediğin zaman değiştirebilirsin.':'Each measurement is optional. Your choice stays in this browser for 90 days. You can change it at any time.';
    studio.title.textContent=tr?'Erashu Studio istatistikleri':'Erashu Studio statistics';
    studio.detail.textContent=tr?'Sayfa, cihaz türü, ülke, oyun açılışı ve etkin sekme sayıları Cloudflare üzerinden toplanır. Günlük toplamları 30 gün tutarız. Bu ölçüm çerez kullanmaz.':'Cloudflare processes page, device class, country, game opens and active tabs. We keep daily totals for 30 days. This measurement uses no cookies.';
    google.title.textContent='Google Analytics';
    google.detail.textContent=(social?(tr?'Bu ayar diğer sayfalarda geçerlidir. ':'This setting applies to other pages. '):'')+
      (tr?'Google ziyaretleri ölçmek için sayfa, cihaz ve bağlantı bilgilerini işler ve en fazla 90 günlük çerezler kullanır.':'Google processes page, device and connection information to measure visits and uses cookies for up to 90 days.');
    policy.href=tr?'/gizlilik.html':'/privacy.html';
    policy.textContent=tr?'Veriler yurt dışında işlenebilir. Gizlilik metni':'Data may be processed abroad. Privacy notice';
    decline.textContent=tr?'Tümünü reddet':'Decline all';
    save.textContent=tr?'Seçimleri kaydet':'Save choices';
  }
  function apply(ga,studio){
    try{localStorage.setItem(key,JSON.stringify({allow:ga,studio,until:Date.now()+days*1000}))}
    catch{error.textContent=tr?'Tercih kaydedilemedi.':'Could not save preferences.';return}
    box.close();sync();
  }
  const [decline,save]=[0,1].map(()=>{
    const btn=node('button',buttons,{flex:'1 1 155px',background:'#27252b',color:'white',border:'1px solid #625c64',borderRadius:'9px',padding:'11px',font:'inherit',fontSize:'14px',cursor:'pointer'});
    btn.type='button';return btn;
  });
  decline.onclick=()=>apply(false,false);
  save.onclick=()=>apply(google.input.checked,studio.input.checked);
  open.onclick=()=>{
    const pref=read();studio.input.checked=pref.studio;google.input.checked=pref.ga;error.textContent='';box.showModal();
  };
  localize();
  new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  let googleLoaded=false,stopStudio=null,total=0;
  addEventListener('storage',e=>{if(e.key===key||!e.key)sync()});
  addEventListener('pageshow',e=>{if(e.persisted)sync()});
  sync();
  function sync(){
    const choice=read();
    const live=location.origin==='https://erashustudio.com';
    if(box.open){
      google.input.checked=choice.ga;
      studio.input.checked=choice.studio;
    }
    if(!live||!choice.studio){stopStudio?.();stopStudio=null}
    else if(!stopStudio)stopStudio=measure();
    // The Social Arcade permits only its own scripts and connections.
    window['ga-disable-'+id]=!choice.ga||!live||social;
    if(!choice.ga){
      if(googleLoaded)tag('consent','update',{analytics_storage:'denied'});
      clear();
    }else if(live&&!social){
      if(!googleLoaded)enableGoogle();
      else tag('consent','update',{analytics_storage:'granted'});
    }
  }
  function tag(){window.dataLayer.push(arguments)}
  function enableGoogle(){
    googleLoaded=true;
    window.dataLayer=window.dataLayer||[];
    tag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
    tag('js',new Date());
    tag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false,cookie_domain:'none',cookie_expires:days,cookie_update:false,page_location:location.origin+location.pathname,page_referrer:''});
    const script=document.createElement('script');
    script.async=true;script.src='https://www.googletagmanager.com/gtag/js?id='+id;
    document.head.append(script);
  }

  function measure(){
    const path=location.pathname.replace(/\.html$/,'');
    const page=path==='/'||path==='/index'?'home':path==='/arcade/'||path==='/arcade/index'?'zaman':
      /^\/arcade\/(oyunlar|sosyal)$/.test(path)?path.slice(8):
      /^\/(?:en|privacy|gizlilik|(?:parazit-yeni|aether-leap|aks-a-lot|qr-menu|hatirlatici)(?:-en)?)$/.test(path)?path.slice(1):'';
    if(!page)return;
    const touch=matchMedia('(pointer:coarse)').matches;
    const device=touch?(Math.min(screen.width,screen.height)<650?'phone':'tablet'):'desktop';
    let last=0,activity=Date.now(),stopped=false,observer;
    function send(event){
      if(stopped||total>=24||document.hidden||navigator.onLine===false||!read().studio)return false;
      total++;
      fetch('/_studio/metrics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify([page,device,event]),
        credentials:'omit',mode:'same-origin',referrerPolicy:'origin',cache:'no-store',redirect:'error',keepalive:true})
        .then(r=>{if(!r.ok)stopped=true}).catch(()=>{stopped=true});
      return true;
    }
    function pulse(){
      if(!document.hidden && Date.now()-last>=180000 && Date.now()-activity<300000 && send(last?'pulse':'view'))last=Date.now();
    }
    pulse();
    const signal=new AbortController();
    for(const type of ['keydown','pointerdown','scroll'])addEventListener(type,()=>{activity=Date.now()},{passive:true,signal:signal.signal});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){activity=Date.now();pulse()}},{signal:signal.signal});
    const timer=setInterval(pulse,60000);
    function stop(){stopped=true;clearInterval(timer);signal.abort();observer?.disconnect()}
    const classic='kart platform gece kale sabotaj kupa tezgah resif okcu asfalt kovan lonca ray prizma hisar'.split(' ');
    const social=new Map([['SHU Party','party'],['SHU Royale','royale'],['Banka Soygunu','banka'],['Vault Crew','banka'],['Son Tren','tren'],['Last Train','tren'],['Kaos Mutfağı','mutfak'],['Kitchen Chaos','mutfak'],['Karanlık Koridor','koridor'],['Dark Corridor','koridor']]);
    const stage=document.getElementById(({oyunlar:'cabinet',zaman:'ingame',sosyal:'stage'})[page]);
    if(!stage)return stop;
    let previous='';
    function game(){
      let current='';
      if(page==='sosyal'){
        const title=stage.querySelector('.playbar h2')?.textContent;
        if(!/^(İzleyici|Spectator)/.test(stage.querySelector('.playbar small')?.textContent||''))current=social.get(title)||'';
      }else if(!stage.hidden){
        const id=new URLSearchParams(location.search).get('game');
        current=page==='zaman'?'zaman':classic.includes(id)?id:'klasik';
      }
      if(current && current!==previous)send(current);
      previous=current;
    }
    observer=new MutationObserver(game);
    observer.observe(stage,page==='sosyal'?{childList:true}:{attributes:true,attributeFilter:['hidden']});
    game();
    return stop;
  }
})();
