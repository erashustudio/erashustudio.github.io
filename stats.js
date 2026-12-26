(() => {
  const id = 'G-G8SHN9Y3F2', key = 'studioAnalytics', days = 90 * 86400;
  let tr;
  function read() {
    try {
      const {until, allow} = JSON.parse(localStorage.getItem(key));
      return until > Date.now() && allow === true;
    } catch { return false; }
  }
  function clear() {
    for (const part of document.cookie.split(';')) {
      const name = part.trim().split('=')[0];
      if (name === '_ga' || name === '_ga_G8SHN9Y3F2')
        document.cookie = name + '=; Max-Age=0; Path=/; Secure';
    }
  }
  const open = document.createElement('button');
  open.type = 'button';
  Object.assign(open.style, {
    font: 'inherit',
    color: 'inherit',
    background: 'none',
    border: 'none',
    textDecoration: 'underline',
    cursor: 'pointer',
    padding: '6px'
  });
  (document.querySelector('footer .wrap,footer:not(:has(.wrap))') || document.body).append(open);
  const box = document.createElement('dialog');
  Object.assign(box.style, {
    position: 'fixed',
    inset: '0',
    margin: 'auto',
    width: 'min(410px,92vw)',
    height: 'fit-content',
    padding: '24px',
    background: '#171527',
    color: 'white',
    border: '1px solid #77748a',
    borderRadius: '20px',
    font: '16px/1.55 system-ui'
  });
  document.body.append(box);
  const status = document.createElement('strong');
  const info = document.createElement('p');
  const link = document.createElement('a');
  Object.assign(link.style, {
    display: 'block',
    color: '#cfc3ff',
    textDecoration: 'underline',
    margin: '12px 0'
  });
  box.append(status, info, link);
  open.onclick = () => {
    status.textContent = 'Google Analytics · ' + (read() ? (tr?'Açık':'On') : (tr?'Kapalı':'Off'));
    box.showModal();
  };
  for (const allow of [false,true]) {
    const button = document.createElement('button');
    button.type = 'button';
    Object.assign(button.style, {
      width: '48%',
      margin: '1%',
      padding: '12px',
      color: '#171527',
      background: 'white',
      border: '0',
      borderRadius: '10px',
      cursor: 'pointer'
    });
    button.onclick = () => {
      if (!allow) { window['ga-disable-'+id] = true; clear(); }
      try { localStorage.setItem(key,JSON.stringify({allow,until:Date.now()+days*1000})); }
      catch { status.textContent = tr?'Tercih kaydedilemedi':'Could not save preference'; return; }
      box.close();
      location.reload();
    };
    box.append(button);
  }
  function localize() {
    tr = document.documentElement.lang.startsWith('tr');
    open.textContent = tr ? 'Analiz tercihi' : 'Analytics preferences';
    box.setAttribute('aria-label',open.textContent);
    info.textContent = tr ? 'İzin verirsen Google Analytics, ziyaretleri ölçmek için 90 günlük çerezler kullanır. Sayfa ve cihaz bilgileri Google’a iletilir ve yurt dışında işlenebilir. Tercihini buradan değiştirebilirsin.' : 'With consent, Google Analytics uses 90-day cookies to measure visits. Page and device details go to Google and may be processed abroad. Change your choice here anytime.';
    link.href = tr ? '/gizlilik.html' : '/privacy.html';
    link.textContent = tr ? 'Gizlilik' : 'Privacy';
    const [decline,allow] = box.querySelectorAll('button');
    decline.textContent = tr ? 'Reddet' : 'Decline';
    allow.textContent = tr ? 'İzin ver' : 'Allow';
  }
  localize();
  new MutationObserver(localize).observe(document.documentElement, {attributes:true,attributeFilter:['lang']});
  addEventListener('storage',e=>{if(e.key===key || !e.key) location.reload()});
  addEventListener('pageshow',e=>{if(e.persisted) location.reload()});
  if (!read()) {clear();return;}
  if (location.hostname !== 'erashustudio.com') return;
  window.dataLayer = window.dataLayer || [];
  function tag(){window.dataLayer.push(arguments)}
  tag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
  tag('js',new Date());
  tag('config',id,{allow_google_signals:false,allow_ad_personalization_signals:false,cookie_domain:'none',cookie_expires:days,cookie_update:false,page_location:location.origin+location.pathname,page_referrer:''});
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id='+id;
  document.head.append(script);
})();
