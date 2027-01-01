// Transient state for one open page. Never read the form, a draft or browser storage.
export function createHub(en, notify) {
  const lang=en?'en':'tr';
  const endpoint='/api/shu';
  const options={mode:'same-origin',credentials:'omit',redirect:'error',cache:'no-store'};
  let history=[], local=false, state='idle', check=null, retryAt=0, timer, epoch=0;

  function clear(){
    epoch++;
    history=[];
  }
  function status(){
    return local?'local':state;
  }
  function wait(reason,seconds){
    retryAt=Date.now()+seconds*1000;
    state=reason;
    clearTimeout(timer);
    timer=setTimeout(()=>{
      state='idle';
      notify();
    },seconds*1000);
    notify();
  }
  function connect(){
    if(local||state==='ready'||Date.now()<retryAt)return;
    if(check)return check;
    state='checking';
    notify();
    check=(async()=>{
      const controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),4500);
      try{
        const res=await fetch(endpoint,{...options,signal:controller.signal});
        if(!res.ok||!(await res.json()).ready)throw Error();
        state='ready';
      }catch{
        wait('offline',15);
      }finally{
        clearTimeout(timeout);
        check=null;
        notify();
      }
    })();
    return check;
  }
  function toggle(){
    local=!local;
    clear();
    notify();
    if(!local) connect();
  }
  function canAsk(){
    return !local && ['idle','checking','ready'].includes(state);
  }
  function remember(user,assistant){
    if(!canAsk()||!user||!assistant)return;
    history=[...history.slice(-4),{role:'user',content:user.slice(0,600)},
      {role:'assistant',content:assistant.slice(0,600)}];
  }
  async function reply(raw,controller) {
    const generation=epoch;
    await connect();
    if(status()!=='ready'||generation!==epoch||controller.signal.aborted)return;
    const messages=[...history,{role:'user',content:raw}];
    const timeout=setTimeout(()=>controller.abort(),20000);
    try{
      const response=await fetch(endpoint,{...options,method:'POST',referrerPolicy:'origin',
        headers:{'Content-Type':'application/json'},signal:controller.signal,
        body:JSON.stringify({lang,messages})});
      if(generation!==epoch)return;
      if(response.status===429){
        const delay=Number(response.headers.get('Retry-After'));
        wait('limited',delay>0?Math.min(delay,86400):60);
        return;
      }
      if(!response.ok){
        if(response.status>=500)wait('offline',15);
        return;
      }
      const {reply}=await response.json();
      if(generation!==epoch||typeof reply!=='string'||!reply.trim()||/https?:\/\/|www\./i.test(reply))return;
      const answer=reply.trim().slice(0,600);
      // Avoid introducing SHU twice, including after a locally answered hello.
      const text=history.length ? answer.replace(/^(?:(?:selam|merhaba|hey|hello|hi)[!,.\s]+)?(?:ben |i(?:’|'| a)m )SHU[.!]+\s+/i,'')||answer : answer;
      remember(raw,text);
      return text;
    }catch{
      if(generation===epoch)wait('offline',15);
    }finally{clearTimeout(timeout)}
  }
  return {clear,status,connect,toggle,canAsk,remember,reply};
}
