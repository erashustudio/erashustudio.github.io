// Keep the device check independent of account, room and invitation handlers.
const params=new URLSearchParams(location.search);
const testing=params.get('cihaz')==='1';
const link=document.getElementById('device-check');
const lang=()=>{
  const en=document.documentElement.lang==='en';
  link.textContent=en?'Device check':'Cihaz testi';
  link.href='sosyal.html?cihaz=1&lang='+(en?'en':'tr');
};
if(!testing){
  new MutationObserver(lang).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  lang();
}
const load=testing?import('./cihaz.js?v=19'):import('./sosyal.js?v=19');
load.catch(()=>{
  const stage=document.getElementById('stage');
  const en=params.get('lang')==='en';
  stage.textContent=en?'The game files could not be loaded.':'Oyun dosyaları yüklenemedi.';
  const button=document.createElement('button');
  button.textContent=en?'Retry':'Tekrar dene';
  button.onclick=()=>location.reload();
  stage.append(button);
});
