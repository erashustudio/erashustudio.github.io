// Optional, user-initiated sync. Only a compact numeric allowlist crosses devices.
// Never copy storage wholesale. In particular, the weekly league UUID stays local.
const ids='kart platform gece kale sabotaj kupa tezgah resif okcu kovan lonca ray prizma hisar asfalt zaman-kapak'.split(' ');
const badges=['first','tour','duel','streak','ten','online','all','galaxy','circle','veteran',...ids];
const stats={
  kale:['best0','best1','best2'],asfalt:['best0','best1','best2'],
  kupa:['cups'],tezgah:['day','up0','up1','up2','stars0','stars1','stars2','stars3','stars4','stars5'],
  okcu:['wins0','wins1','wins2'],kovan:['long','campaign'],ray:['line','m0','m1','m2','m3','m4','m5']
};
const counters=Object.entries(stats).flatMap(([id,keys])=>keys.map(k=>'ea2.game.'+id+'.'+k));
counters.push(...ids.map(id=>'ea2.top.'+id));
const medals={'ea2.game.resif.stars':6,'ea2.game.prizma.stars':30,'ea2.game.hisar.badges':4};
const timeKey='erashu.arcade.10.v1',playerKey='ea2.player.v1';
const safe=(x,max=1e8)=>Number.isSafeInteger(x)&&x>=0&&x<=max?x:0;
const stamp=x=>safe(x,1e14);
const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
function best(a,b){return Math.max(safe(a),safe(b))}
function first(a,b){return stamp(a)&&stamp(b)?Math.min(a,b):stamp(a)||stamp(b)}
export function mergeClassic(a,b) {
  const time=(a,b)=>{
    const t=[a,b].filter(x=>Array.isArray(x)&&safe(x[0],86400000)>0);
    return t.length?[Math.min(...t.map(x=>x[0])),Number(t.some(x=>x[1]===1))]:null;
  };
  return {
    xp:best(a?.xp,b?.xp),best:best(a?.best,b?.best),
    h:list(ids.length,i=>{
      const u=a?.h?.[i],v=b?.h?.[i],plays=best(u?.[0],v?.[0]);
      return [plays,Math.min(plays,best(u?.[1],v?.[1])),Math.min(plays,best(u?.[2],v?.[2])),Math.max(stamp(u?.[3]),stamp(v?.[3]))];
    }),
    b:list(badges.length,i=>first(a?.b?.[i],b?.b?.[i])),
    c:list(counters.length,i=>best(a?.c?.[i],b?.c?.[i])),
    m:Object.values(medals).map((n,j)=>list(n,i=>Math.max(safe(a?.m?.[j]?.[i],3),safe(b?.m?.[j]?.[i],3)))),
    t:list(24,i=>time(a?.t?.[i],b?.t?.[i]))
  };
}
function get(storage,k){
  try{return JSON.parse(storage.getItem(k))}catch{return null}
}
export function takeClassic(storage) {
  const p=get(storage,playerKey)||{},t=get(storage,timeKey)||{};
  return mergeClassic({
    xp:p.xp,best:p.best,
    h:ids.map(id=>{const g=p.history?.[id];return [g?.plays,g?.wins,g?.online,g?.last]}),
    b:badges.map(k=>p.unlocked?.[k]), c:counters.map(k=>get(storage,k)),
    m:Object.keys(medals).map(k=>get(storage,k)),
    t:list(24,i=>{
      const r=t[i<12?'records':'mirrored']?.[i%12];
      return r?.clear?[Math.max(1,Math.round(r.best*1000)),Number(!!r.gem)]:null;
    })
  });
}
export function applyClassic(storage,cloud){
  const before=takeClassic(storage), next=mergeClassic(before,cloud);
  if(JSON.stringify(before)===JSON.stringify(next))return;
  const p=get(storage,playerKey)||{alias:crypto.getRandomValues(new Uint8Array(1))[0],avatar:0};
  p.xp=next.xp;p.best=next.best;p.history={};p.unlocked={};
  ids.forEach((id,i)=>{
    const [plays,wins,online,last]=next.h[i];
    p.history[id]={plays,wins,online,last};
  });
  badges.forEach((key,i)=>{if(next.b[i])p.unlocked[key]=next.b[i]});
  storage.setItem(playerKey,JSON.stringify(p));
  counters.forEach((key,i)=>{if(next.c[i]>before.c[i])storage.setItem(key,JSON.stringify(next.c[i]))});
  Object.keys(medals).forEach((key,i)=>{
    if(next.m[i].some((v,j)=>v>before.m[i][j]))storage.setItem(key,JSON.stringify(next.m[i]));
  });
  const t=get(storage,timeKey)||{};
  let changed=false;
  next.t.forEach((r,i)=>{
    if(!r)return;
    const key=i<12?'records':'mirrored';
    if(!Array.isArray(t[key]))t[key]=[];
    const old=t[key][i%12];
    if(old?.clear&&Math.round(old.best*1000)<=r[0]&&(!r[1]||old.gem))return;
    t[key][i%12]={clear:true,best:r[0]/1000,gem:!!r[1]};changed=true;
  });
  if(changed)storage.setItem(timeKey,JSON.stringify(t));
}
