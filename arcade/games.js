// A match is plain JSON. Only the server (or the offline solo host) advances it.
// Keep votes, timing targets, credentials and unpublished moves out of broadcasts.
const entries = [
  ['party',2,8,false,'SHU Party','SHU Party',
    'Beş mini oyunda refleksini, hafızanı ve sezgini sına. En yüksek toplam puan kazanır.',
    'Five rounds of timing, memory and intuition. Highest total wins.'],
  ['royale',2,12,false,'SHU Royale','SHU Royale',
    'Daralan arenada fırtınadan kaç. Kalkan, hücum ve ikmali doğru zamanda kullan.',
    'Survive a shrinking arena. Time your shields, attacks and supply runs.'],
  ['banka',2,4,true,'Banka Soygunu','Vault Crew',
    'Ekibinle görevleri paylaş. Üç alarm çalmadan kasaya ulaş ve ganimeti kaçır.',
    'Divide up the jobs. Empty the vault and escape before the third alarm.'],
  ['tren',1,4,true,'Son Tren','Last Train',
    'Sekiz durak boyunca vagonları zombilerden koru. Mermilerini ve tamir zamanını iyi seç.',
    'Defend three carriages against zombies for eight stops. Reload and repair wisely.'],
  ['mutfak',2,4,true,'Kaos Mutfağı','Kitchen Chaos',
    'Kendi tabağını sırayla hazırla. Beş serviste ekibinle siparişlerin en az %75’ini yetiştir.',
    'Build your plate in order. Complete at least 75% of team tickets across five services.'],
  ['koridor',1,4,true,'Karanlık Koridor','Dark Corridor',
    'Işık geri geldiğinde değişen ayrıntıyı bul. Üç hata yapmadan beş kapıyı aç. Mikrofon gerekmez.',
    'Spot the change when the light returns. Open five doors before three mistakes. No mic needed.']
];
export const catalog = Object.freeze(Object.fromEntries(entries.map(([id,min,max,coop,tr,en,infoTr,infoEn]) =>
  [id,Object.freeze({min,max,coop,tr,en,infoTr,infoEn})])));
const times = {party:[9600,13000,10500,10000,10200],royale:12500,banka:19000,tren:12000,mutfak:12500,koridor:16500};
const rounds = {party:5,royale:9,banka:7,tren:8,mutfak:5,koridor:7};
const pick = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const list = (n,f) => Array.from({length:n},(_,i)=>f(i));
function shuffle(a) {
  for (let i=a.length-1;i>0;i--) {
    const j=pick(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
const byPlayer = (g,f) => Object.fromEntries(g.players.map((p,i)=>[p,f(p,i)]));
const sum = a => a.reduce((x,y)=>x+y,0);
const distance = (a,b) => Math.max(Math.abs(a%7-b%7), Math.abs(Math.floor(a/7)-Math.floor(b/7)));
const radius = r => r<3?3:r<6?2:r<9?1:0;
const alive = (g,p) => g.id!=='royale'||g.hp[p]>0;
const targetPlayer = (g,p) => g.players.filter(q=>q!==p && alive(g,q) && distance(g.pos[q],g.pos[p])<=2)
  .sort((a,b)=>distance(g.pos[a],g.pos[p])-distance(g.pos[b],g.pos[p])||g.hp[a]-g.hp[b])[0];
const memoryTime = 3600;
const lightTime = 4500;

export function start(id, playerIds, now=Date.now()) {
  if (typeof id!=='string'||!Object.hasOwn(catalog,id)||!Number.isFinite(now)) throw Error('game');
  const {min,max}=catalog[id];
  if (!Array.isArray(playerIds)||playerIds.length<min||playerIds.length>max||
      new Set(playerIds).size!==playerIds.length||playerIds.some(p=>typeof p!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(p)||p in Object.prototype)) throw Error('players');
  const g={id,players:playerIds.slice(),round:0,finished:false,winners:[],cleared:0,mistakes:0};
  g.scores=byPlayer(g,()=>0);
  g.participated=byPlayer(g,()=>0);
  if(id==='royale') {
    const edge=[0,1,2,3,4,5,6,13,20,27,34,41,48,47,46,45,44,43,42,35,28,21,14,7];
    const offset=pick(24);
    g.pos=byPlayer(g,(_,i)=>edge[(offset+Math.floor(24*i/g.players.length))%24]);
    g.hp=byPlayer(g,()=>5);
  }
  if(id==='tren') {
    g.ammo=byPlayer(g,()=>3);
    g.hull=g.maxHull=9+g.players.length*3;
    g.kits=byPlayer(g,()=>1);
    g.horde=[0,0,0];
  }
  prepare(g,now);
  return g;
}

function prepare(g,now) {
  const n=g.players.length, r=++g.round;
  g.startAt=now+(r===1?1800:2200);
  g.deadline=g.startAt+(g.id==='party'?times.party[r-1]:times[g.id]);
  g.moves={}; g.ready=[];
  switch(g.id) {
    case 'party':
      // A completed puzzle never needs to travel with the following round.
      delete g.pattern; delete g.loot; delete g.arrows; delete g.secret;
      if(r===2) g.pattern=list(4,()=>pick(4));
      if(r===3) g.loot=shuffle([70,100,140]);
      if(r===4) {
        const odd=pick(12), dir=pick(4);
        g.arrows=list(12,i=>i===odd?(dir+1)%4:dir);
        g.secret=odd;
      }
      if(r===5) g.secret=3200+pick(6000);
      break;
    case 'royale': {
      g.radius=radius(r);
      const safe=list(49,i=>i).filter(i=>distance(24,i)<=g.radius&&!Object.values(g.pos).includes(i));
      g.drop=g.radius&&safe.length?safe[pick(safe.length)]:-1;
      break;
    }
    case 'banka': {
      // At least one valid simultaneous assignment always exists.
      g.jobs=shuffle([0,1,2,3]).slice(0,n);
      const solution=shuffle(g.jobs.slice());
      g.tools=byPlayer(g,(_,i)=>shuffle([solution[i],solution[(i+1+pick(n-1))%n]]));
      g.picks={};
      break;
    }
    case 'tren':
      for(let i=0;i<n*2+(r>=5?1:0);i++) g.horde[pick(3)]++;
      break;
    case 'mutfak':
      g.recipes=byPlayer(g,()=>shuffle([0,1,2,3,4,5]).slice(0,3+Math.floor((r-1)/2)));
      g.menu=shuffle([0,1,2,3,4,5]);
      g.goal=Math.ceil(5*n*.75);
      break;
    case 'koridor':
      g.ref=list(4,()=>pick(3));
      g.scene=g.ref.slice();
      g.secret=pick(5);
      if(g.secret!==4) g.scene[g.secret]=(g.scene[g.secret]+1+pick(2))%3;
      break;
  }
}

// One accepted move locks the turn. Exceptions are role planning and entering
// bounded sequences. Never trust the client clock, player index or score.
export function act(g,p,a,now=Date.now()) {
  if(!Number.isFinite(now)||g.finished||!g.players.includes(p)||g.ready.includes(p)||!alive(g,p)||
      now<g.startAt||now>=g.deadline||!a||a.round!==g.round||!Number.isInteger(a.choice)||a.choice<0) return false;
  const k=a.choice, elapsed=now-g.startAt, r=g.round;
  let lock=true, move=k;
  switch(g.id) {
    case 'party':
      if(k>=[1,4,3,12,1][r-1]) return false;
      if(r===1||r===5) move=elapsed;
      if(r===2) {
        if(elapsed<memoryTime) return false;
        move=[...(g.moves[p]||[]),k];
        lock=move.length===g.pattern.length;
      }
      break;
    case 'royale':
      if(k===49 ? !targetPlayer(g,p) : k>48||distance(g.pos[p],k)>1) return false;
      break;
    case 'banka':
      if(k===4) {
        if(g.moves[p]===undefined) return false;
        move=g.moves[p];
      } else {
        if(!g.tools[p].includes(k)||g.moves[p]===k||(g.picks[p]||0)>=6) return false;
        g.picks[p]=(g.picks[p]||0)+1;
        lock=false;
      }
      break;
    case 'tren':
      if(k>4 || (k<3 && (!g.ammo[p]||!g.horde[k])) || (k===3 && g.ammo[p]===3) || (k===4 && (!g.kits[p]||g.hull===g.maxHull))) return false;
      break;
    case 'mutfak':
      if(k>5) return false;
      move=[...(g.moves[p]||[]),k];
      lock=move.length===g.recipes[p].length || k!==g.recipes[p][move.length-1];
      break;
    case 'koridor':
      if(elapsed<lightTime||k>4) return false;
      break;
    default: return false;
  }
  g.moves[p]=move;
  if(lock) {
    g.ready.push(p);
    g.participated[p]++;
  }
  if(g.players.every(q=>!alive(g,q)||g.ready.includes(q))) resolve(g,now);
  return true;
}

// Advancing from the scheduled instant keeps simultaneous deadlines fair on
// delayed wake-ups. A game has at most nine turns, including empty ones.
export function tick(g,now=Date.now()) {
  if(g.finished||now<g.deadline||!Number.isFinite(now)) return false;
  while(!g.finished && now>=g.deadline) resolve(g,g.deadline);
  return true;
}
const marker = t => Math.abs((t%3600)-1800)/18;
function partyScore(g,k) {
  switch(g.round) {
    case 1: return Math.max(0,Math.round(100-Math.abs(marker(k)-50)*2.5));
    case 2: return sum(g.pattern.map((v,i)=>v===k[i]?25:0));
    case 3: return Math.floor(g.loot[k]/Object.values(g.moves).filter(i=>i===k).length);
    case 4: return k===g.secret?100:0;
    case 5: return k<g.secret?Math.floor(k/70):0;
  }
}
function resolveRoyale(g) {
  const players=g.players.filter(p=>alive(g,p)), hurt=byPlayer(g,()=>0), next={...g.pos};
  for(const p of players) {
    const k=g.moves[p];
    if(k===49) {
      const target=targetPlayer(g,p);
      if(target) hurt[target]+=2;
    } else if(k!==undefined) next[p]=k;
  }
  for(const p of players) {
    const square=next[p];
    if(players.some(q=>q!==p&&next[q]===square)) hurt[p]+=1;
    const shield=g.moves[p]===g.pos[p]?2:0;
    const damage=Math.max(0,hurt[p]-shield)+(distance(square,24)>g.radius?2:0);
    g.hp[p]=Math.max(0,Math.min(5,g.hp[p]+(square===g.drop?2:0))-damage);
    g.scores[p]=g.round*10+g.hp[p];
  }
  g.pos=next;
}
function resolveTrain(g) {
  let repair=0;
  const shooters=[[],[],[]];
  for(const p of g.players) {
    const k=g.moves[p];
    if(k===undefined) continue;
    if(k<3) {
      shooters[k].push(p);
      g.ammo[p]--;
    } else if(k===3) {
      g.ammo[p]=3;
      g.scores[p]+=5;
    } else {
      g.kits[p]--;
      repair+=3;
      g.scores[p]+=10;
    }
  }
  // The shots are simultaneous. Sharing the hits on a carriage prevents
  // identical actions from rewarding only the seat closest to the host.
  for(const [car,crew] of shooters.entries()) {
    if(!crew.length) continue;
    const hits=Math.min(3*crew.length,g.horde[car]);
    g.horde[car]-=hits;
    for(const p of crew) g.scores[p]+=Math.floor(10*hits/crew.length);
  }
  g.hull=Math.max(0,Math.min(g.hull+repair,g.maxHull)-sum(g.horde));
  // Zombies outside a carriage strike once, then fall off the moving train.
  g.horde=[0,0,0];
  if(g.hull) g.cleared++;
}
function resolve(g,now) {
  const before={...g.scores}, r=g.round, {players,moves}=g, hull=g.hull;
  let done=r===rounds[g.id], won=false, solved=false;
  switch(g.id) {
    case 'party':
      for(const p of g.ready) g.scores[p]+=partyScore(g,moves[p]);
      break;
    case 'royale':
      resolveRoyale(g);
      done ||= players.filter(p=>alive(g,p)).length<=1;
      break;
    case 'banka':
    case 'koridor':
      solved=g.id==='banka'
        ? g.ready.length===players.length && new Set(Object.values(moves)).size===players.length
        : players.filter(p=>moves[p]===g.secret).length>players.length/2;
      solved?g.cleared++:g.mistakes++;
      for(const p of g.ready) {
        if(g.id==='banka'?solved:moves[p]===g.secret) g.scores[p]+=100;
      }
      won=g.cleared>=5; done ||= won||g.mistakes>=3;
      break;
    case 'tren':
      resolveTrain(g);
      done ||= !g.hull; won=g.hull>0;
      break;
    case 'mutfak':
      for(const p of g.ready) {
        if(g.recipes[p].every((k,i)=>moves[p][i]===k)) {
          g.scores[p]+=100;
          g.cleared++;
        }
      }
      won=g.cleared>=g.goal;
      break;
  }
  g.last={round:r,points:byPlayer(g,p=>g.scores[p]-before[p]),solved};
  if(g.id==='tren') g.last.net=g.hull-hull;
  if(g.id==='party'&&r===5) g.last.burst=g.secret;
  if(g.id==='koridor') g.last.answer=g.secret;
  if(!done) {
    prepare(g,now);
    return;
  }
  g.finished=true; g.deadline=0;
  const active=players.filter(p=>g.participated[p]);
  if(catalog[g.id].coop) g.winners=won?active:[];
  else {
    // In Royale, a player eliminated before an idle survivor cannot win.
    const ranking=g.id==='royale'?players:active;
    const best=Math.max(...ranking.map(p=>g.scores[p]));
    g.winners=active.filter(p=>g.scores[p]===best);
  }
}
export function view(g,p) {
  if(!g.players.includes(p)) throw Error('player');
  const {secret,recipes,picks,moves,participated,...v}=g;
  if(g.id==='mutfak') v.recipe=recipes[p];
  if(g.id==='banka'||g.id==='tren') v.plan=moves;
  if(g.id==='banka') v.editsLeft=6-(picks[p]||0);
  v.mine=moves[p]??null;
  return structuredClone(v);
}

// Select fields positively. Never spread the player view or a room record into
// a spectator message. A new game mechanic stays private until reviewed here.
export function spectatorView(g) {
  if (!g) return null;
  const {id,players,round,finished,startAt,deadline,winners,ready,cleared,mistakes}=g;
  const safe={id,players,round,finished,startAt,deadline,winners,ready,cleared,mistakes,
    scores:byPlayer(g,p=>g.scores[p])};
  if(id==='royale') Object.assign(safe,{radius:g.radius,drop:g.drop,
    pos:byPlayer(g,p=>g.pos[p]),hp:byPlayer(g,p=>g.hp[p])});
  if(id==='tren') Object.assign(safe,{hull:g.hull,maxHull:g.maxHull,horde:g.horde.slice(0,3)});
  if(id==='mutfak') safe.goal=g.goal;
  return structuredClone(safe);
}

// Presentation only. All strings from the room pass through esc before reaching HTML.
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svg = (w,h,art,cls='') => `<svg class="sq-pic ${cls}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${art}</svg>`;
const repeat = (n,f)=>list(n,f).join('');
const button = (choice,label,css='',disabled=false,aria='') =>
  `<button type="button" class="sq-btn ${css}" data-sq="${choice}" ${disabled?'disabled data-off':''} ${aria?'aria-label="'+esc(aria)+'"':''}>${label}</button>`;
const row = (body,extra='')=>`<div class="sq-row ${extra}">${body}</div>`;
const note = label=>`<div class="sq-note">${label}</div>`;
const pill = label=>`<span class="sq-pill">${label}</span>`;
const palette=['#ff615f','#58e2ce','#ffce60','#b18cff'];
const coats=['#ff3349','#ff8d3c','#57deec','#ffcf53','#b48aff','#858993'];
const shape = i => svg(40,40,`<g fill="${palette[i]}">${[
  '<circle cx="20" cy="20" r="15"/>',
  '<path d="M20 2 38 35H2Z"/>',
  '<path d="M20 1 39 20 20 39 1 20Z"/>',
  '<path d="M20 1 26 13 39 15 29 24 31 38 20 31 9 38 11 24 1 15 14 13Z"/>'
][i]}</g>`,'sq-glyph');
// Each costume has its own silhouette as well as a palette. Local fills keep
// the same SVG usable in 12 small arena seats without duplicate SVG ids.
const palettes=[
  ['#ff3349','#c30927','#541320','#ffafb2','#140f17'],
  ['#ff7331','#cc3420','#632315','#ffda83','#3b171c'],
  ['#33c9e7','#1f8acc','#154981','#b1fbff','#162552'],
  ['#ffc436','#eb7033','#83351b','#fff1bc','#451e1b'],
  ['#a179fb','#6648b9','#382467','#e6d8ff','#1b1544'],
  ['#57596c','#35384b','#171726','#eae5ff','#11101a']
];
const stars='<path d="M0 -5Q0 -1 4 0Q0 1 0 5Q0 1 -4 0Q0 -1 0 -5Z"/>';
function crown(i){
  switch(i) {
  case 1:return `<g class="sq-flare">
    <path d="M40 30Q33 18 44 13L43 21Q49 18 46 4Q55 6 57 17L62 11Q69 25 60 30Z" fill="#ff8b24" stroke="#602018" stroke-width="2"/>
    <path d="M45 29Q39 25 45 22Q51 22 52 14Q57 18 56 23L60 22Q62 26 58 29Z" fill="#fff177"/></g>
    <path d="M29 34Q48 25 72 33L70 29Q60 24 52 25L47 29L44 26Q33 27 29 34Z" fill="#521822"/>
    <path d="M47 26L55 26L50 33L51 30L46 30Z" fill="#ffed74"/>`;
  case 2:return `<path d="M32 28L26 13L39 19L40 8L47 16L52 2L59 17L66 10L65 20L76 16L68 30Z" fill="#e3fdff" stroke="#194980" stroke-width="2"/>
    <path d="M32 27L28 16L40 24L41 11L47 23L52 5L58 23L65 13L62 25L73 18L67 29Z" fill="#55e7ff"/>
    <path d="M35 28L28 16L40 24L41 12L47 23L52 5L51 28Z" fill="#3381bd"/>
    <path d="M31 26Q50 22 69 27L69 32Q50 27 31 32Z" fill="#145c9c"/>
    <path d="M50 21L56 27L50 34L44 27Z" fill="white"/>
    <g transform="translate(59 16)" fill="white"><g class="sq-shine">${stars}</g></g>`;
  case 3:return `<path d="M29 27L25 14L37 19L36 7L45 14L50 1L55 14L64 7L63 19L75 14L71 28Z" fill="#ff9f24" stroke="#8a3120" stroke-width="2"/>
    <circle cx="50" cy="22" r="14" fill="#fce471" stroke="#a14826" stroke-width="2"/>
    <circle cx="50" cy="22" r="10" fill="#fe9a29" stroke="#fffcc2" stroke-width="2"/>
    <path d="M27 32Q50 25 73 32L71 27Q50 20 29 27Z" fill="#50191a"/>
    <g fill="#ffef94" transform="translate(50 23)"><g class="sq-shine">${stars}</g></g>`;
  case 4:return `<path d="M27 28L34 15L49 21L67 14L73 29L64 25L49 32L34 25Z" fill="#332654" stroke="#181025" stroke-width="2"/>
    <path d="M29 25L35 16L50 22L67 15L71 26L65 21L49 28L34 21Z" fill="#69f5ff"/>
    <g class="sq-gem">
    <path d="M50 1L63 17L50 32L37 17Z" fill="#edc3ff" stroke="#2f174b" stroke-width="2"/>
    <path d="M50 3L43 18H39ZM50 3L61 17L54 18Z" fill="#69fbff"/>
    <path d="M43 18L50 3L54 18Z" fill="#ffeaff"/>
    <path d="M39 18H54L50 30Z" fill="#ed46ce"/>
    <path d="M54 18L61 17L50 30Z" fill="#6c59f4"/></g>`;
  case 5:return `<path d="M18 31Q26 12 43 18Q50 21 57 18Q78 10 82 32L65 29L58 37L49 32L42 37L35 30Z" fill="#10111c" stroke="#252334" stroke-width="2"/>
    <path d="M22 28Q30 16 41 22L37 23Q34 20 22 28M79 28Q71 16 60 22L64 23Q68 20 79 28" fill="#8c87bb"/>
    <path d="M53 11A10 10 0 1 0 60 24Q46 26 53 11" fill="#ffe799"/>
    <g fill="#fff" transform="translate(58 15)"><g class="sq-shine">${stars}</g></g>`;
  default:return '';
  }
}

export function shuPortrait(skinIndex=0) {
  const i=Number.isInteger(skinIndex)&&palettes[skinIndex]?skinIndex:0;
  const [body,shadow,edge,shine,tip]=palettes[i];
  const gills=`<g class="sq-gills">
    <path d="M22 40Q5 40 8 18Q13 32 28 32M22 48Q4 54 2 35Q6 42 23 39M24 56Q10 69 3 51Q13 57 22 46Z" fill="${body}" stroke="${edge}" stroke-width="1.5"/>
    <path d="M12 31Q4 26 7 15Q10 7 13 19Q15 12 17 18L19 25L21 22Q25 23 20 30ZM6 46Q0 43 1 34Q2 30 5 34L8 37Q8 29 11 32L15 39L13 46ZM15 59Q7 63 2 54Q-1 48 6 50Q3 44 10 47L15 51Z" fill="${tip}"/>
    <path d="M10 17L10 23M4 36L6 39M5 52L8 55" stroke="${shine}" stroke-width="1.6" stroke-linecap="round" opacity=".65"/>
    </g>`;
  const eyes=`<path d="M27 34Q29 29 42 43Q45 47 38 49Q24 51 27 34Z" fill="#fff7e2"/>
    <ellipse cx="37.5" cy="42.5" rx="3.6" ry="5.1" fill="#191321" transform="rotate(-20 37.5 42.5)"/>
    <circle cx="36.4" cy="40.9" r="1.1" fill="white"/>`;
  const mirror=body=>`<g transform="translate(100 0) scale(-1 1)">${body}</g>`;
  const face=`<path d="M15 45Q15 17 50 17Q85 17 85 45Q85 66 50 66Q15 66 15 45Z" fill="${shadow}" stroke="${edge}" stroke-width="2"/>
    <path d="M16 42Q18 17 50 17Q81 17 84 42Q82 60 50 60Q18 58 16 42Z" fill="${body}"/>
    <path d="M21 33Q27 20 47 21Q32 24 28 30Z" fill="${shine}" opacity=".65"/>
    <path d="M26 52L31 53M74 52L69 53" stroke="${shine}" stroke-width="2" stroke-linecap="round" opacity=".55"/>
    <g class="sq-blink">${eyes}${mirror(eyes)}</g>
    <path d="M41 54Q52 57 61 50" stroke="${i===3?'#491923':'#fff2bd'}" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${crown(i)}`;
  const sparkle=i===0?'':`<g fill="${shine}"><g transform="translate(82 10)"><g class="sq-shine">${stars}</g></g><g transform="translate(20 61)"><g class="sq-shine sq-late">${stars}</g></g></g>`;
  return svg(100,70,gills+mirror(gills)+face+sparkle,'sq-shu sq-coat-'+i);
}
const shu=color=>shuPortrait(coats.indexOf(color));
const chest = i => svg(108,80,`<ellipse cx="54" cy="71" rx="46" ry="6" fill="#0d0e1a"/>
  <path d="M15 38V28Q15 12 31 12H77Q93 12 93 28V38Z M15 44H93V63Q93 69 86 69H22Q15 69 15 63Z" fill="${palette[i+1]}" stroke="#fff" stroke-opacity=".4" stroke-width="2"/>
  <path d="M24 17H34V68H24ZM74 17H84V68H74Z" fill="#13132e" opacity=".45"/>
  <rect x="43" y="29" width="22" height="23" rx="4" fill="#fff3bd"/><path d="M54 35A4 4 0 1 0 55 35L57 47H51L53 35Z" fill="#27223d"/>`,'sq-box');
const arrow = i => svg(44,44,`<path d="M22 4 39 22 32 29 27 23V40H17V23L12 29 5 22Z" fill="#7eead4" transform="rotate(${i*90} 22 22)"/>`,'sq-glyph');
const hazardNames = t=>[t('Saat','Clock'),t('Tablo','Portrait'),t('Kapı','Door'),t('Mumlar','Candles'),t('Aynı','No change')];
function party(g,t,coat) {
  switch(g.round) {
    case 1: return [t('Tam isabet','Bullseye'),t('İbre ortadaki çizgiden geçerken durdur. Merkeze ne kadar yakınsan o kadar çok puan alırsın.','Stop the needle as it crosses the middle. The closer you are, the more points you earn.'),
      `<div class="sq-dial">${shu(coat)}<div class="sq-meter"><svg class="sq-needle" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect data-needle x="0" width=".8" y="0" height="10" fill="white"/></svg></div>
      <div class="sq-scale"><span>0</span><b>100</b><span>0</span></div></div>`+
      row(button(0,t('Durdur','Stop'),'sq-primary'))];
    case 2: {
      const labels=[t('Daire','Circle'),t('Üçgen','Triangle'),t('Baklava','Diamond'),t('Yıldız','Star')];
      return [t('Işık dizisi','Afterglow'),t('Dört simgeyi ezberle. Kaybolduklarında aynı sırayla seç. Her doğru konum 25 puan.','Memorise four symbols, then repeat them after they disappear. Earn 25 points per correct position.'),
        `<div class="sq-preview" data-preview hidden>${g.pattern.map((k,i)=>`<span data-flash="${i}" role="img" aria-label="${labels[k]}">${shape(k)}</span>`).join('')}</div>
        <div class="sq-preview" data-input>${repeat(4,i=>`<span>${g.mine?.[i]!=null?shape(g.mine[i]):'·'}</span>`)}</div>`+
        row(repeat(4,i=>button(i,shape(i),'',false,labels[i])))];
    }
    case 3: return [t('Ganimet savaşı','Treasure split'),t('Bir sandık seç. Diğerleri de aynı sandığı seçerse puan aranızda bölünür.','Claim a chest. Split its points with everyone who makes the same choice.'),
      row(g.loot.map((value,i)=>button(i,chest(i)+`<b>${value}</b>`,'sq-stack')).join(''))];
    case 4: return [t('Ters köşe','Odd one out'),t('Farklı yöne bakan oku bul. Tek seçim hakkın var.','Find the arrow facing a different way. One guess only.'),
      row(g.arrows.map((k,i)=>button(i,arrow(k),'',false,[t('Yukarı','Up'),t('Sağ','Right'),t('Aşağı','Down'),t('Sol','Left')][k]+' '+(i+1))).join(''),'sq-grid4')];
    case 5: return [t('Son kıvılcım','Last spark'),t('Puan yükselirken zamanında çekil. Balon 3,2–9,2 saniye içinde patlar. Geç kalırsan sıfır alırsın.','Bank your points before the balloon pops between 3.2 and 9.2 seconds. Wait too long and you get zero.'),
      `<div class="sq-orbit"><div data-balloon>${shu(coat)}</div><b data-risk>0</b></div>`+
      row(button(0,t('Puanı al','Bank points'),'sq-primary'))];
  }
}

// Sharing a square causes damage by design. A single chip represents a
// group, leaving space for the count without covering a player's face.
function occupant(g,who,portrait,me){
  if(!who.length)return '';
  const face=portrait(who.includes(me)?me:who[0]);
  const label=who.length>1?'×'+who.length:String(g.players.indexOf(who[0])+1);
  return face+'<span>'+label+'</span>';
}
function royale(g,p,t,coatsFor) {
  const out=!g.hp[p], me=g.players.indexOf(p), target=targetPlayer(g,p);
  return [t('Fırtına çemberi','Storm ring'),out?t('Elendin. Kalan oyuncuları izliyorsun.','Eliminated. Watch the survivors.'):
    t('Bir kare ilerle veya en yakın rakibe ateş et (menzil 2). Kalkan 2 hasarı önler. Fırtına kalkanı aşar (−2). Çarpışma −1, ikmal +2.',
      'Move one square or shoot the nearest rival within two squares. Shield blocks 2 damage. Storms bypass shields (−2). Collision −1, supply +2.'),
    row(pill(t('Sen','You')+' #'+(me+1)) + pill('♥ '+g.hp[p]+'/5') +
      pill(g.radius===radius(g.round+1)?t('Çember sabit','Ring holds'):t('Sonraki tur daralır','Shrinks next turn')))+
    `<div class="sq-field">${repeat(49,i=>{
      const who=g.players.filter(q=>g.hp[q]&&g.pos[q]===i);
      const mine=who.includes(p), danger=distance(i,24)>g.radius;
      const symbol=who.length?occupant(g,who,q=>shu(coatsFor(q)),p):g.drop===i?'✚':'';
      const label=[i%7+1,Math.floor(i/7)+1,danger?t('Fırtına','Storm'):'',g.drop===i?t('İkmal','Supply'):'',who.map(q=>g.players.indexOf(q)+1).join(' ')].join(' ');
      return button(i,symbol,'sq-cell '+(mine?'sq-self ':'')+(danger?'sq-storm ':'')+(i===g.drop?'sq-drop ':'')+
        (who.includes(target)&&!out?'sq-target ':'')+(g.mine===i?'sq-picked':''),out||distance(g.pos[p],i)>1,label);
    })}</div>`+
    (!out?row(button(g.pos[p],t('Kalkan','Shield'))+button(49,target?t('Atış · ','Shoot · ')+'#'+(g.players.indexOf(target)+1)+' −2':t('Hedef yok','Out of range'),'sq-primary',!target,
      target?t('Atış · ','Shoot · ')+t('Oyuncu ','Player ')+(g.players.indexOf(target)+1):'')):'')];
}
// Both the preview and the live puzzle can exist in the same document.
// Give each illustration private paint servers, including spectator boards.
let illustration=0;
function poster(w,h,colors,paint) {
  const prefix='sq-art-'+(++illustration)+'-';
  const ink=key=>'url(#'+prefix+key+')';
  const defs=Object.entries(colors).map(([key,stops])=>
    `<linearGradient id="${prefix+key}" x2="0%" y2="100%">${stops.map((c,i)=>
      `<stop offset="${i/(stops.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('');
  return svg(w,h,'<defs>'+defs+'</defs>'+paint(ink),'sq-poster');
}
function vault(step) {
  return poster(520,144,{
    wall:['#0d1429','#2e4054','#151622'],steel:['#f2f3f0','#79899d','#344056','#93a7bd'],
    door:['#748396','#263047','#11192d'],brass:['#fff8b2','#f9b048','#c5702f','#ffd460']
  },ink=>`<rect width="520" height="144" fill="${ink('wall')}"/>
  ${repeat(20,i=>`<g transform="translate(${i%10*53-4} ${Math.floor(i/10)*61+12})">
    <rect width="49" height="57" rx="4" fill="${ink('door')}" stroke="#0b1628" stroke-width="2"/>
    <path d="M5 4H44M5 51H44" stroke="#bce4ff" opacity=".23"/>
    <rect x="9" y="18" width="30" height="10" rx="3" fill="#171d2e"/>
    <path d="M14 23H34" stroke="#9aabba" stroke-width="2"/>
    <circle cx="24" cy="40" r="6" fill="${ink('brass')}"/><path d="M24 38V42" stroke="#53382d" stroke-width="3"/></g>`)}
  <path d="M0 5H520M0 139H520" stroke="#080f22" stroke-width="7"/>
  <path d="M4 6H163M357 6H516" stroke="#9fd8fa" stroke-width="2"/>
  <rect x="163" y="3" width="182" height="138" rx="17" fill="#0e1727" stroke="#4e6479" stroke-width="2"/>
  ${repeat(2,i=>`<rect x="155" y="${27+62*i}" width="46" height="29" rx="7" fill="${ink('steel')}" stroke="#152236" stroke-width="3"/>`)}
  <circle cx="260" cy="72" r="67" fill="${ink('steel')}"/><circle cx="260" cy="72" r="59" stroke="#101a30" stroke-width="4" fill="${ink('door')}"/>
  ${repeat(24,i=>`<g transform="rotate(${15*i} 260 72)"><path d="M260 17V${i%3?21:25}" stroke="${i%3?'#94abbe':'#ffdf94'}" stroke-width="${i%3?1:3}"/></g>`)}
  <circle cx="260" cy="72" r="39" fill="#172136" stroke="#242739" stroke-width="12"/>
  <circle cx="260" cy="72" r="39" fill="none" stroke="${ink('brass')}" stroke-width="6"/>
  <g class="sq-wheel">${repeat(5,i=>`<g transform="rotate(${72*i} 260 72)"><path d="M260 72V34" stroke="#412b2c" stroke-width="11" stroke-linecap="round"/><path d="M260 72V34" stroke="#f8bd61" stroke-width="7" stroke-linecap="round"/><circle cx="260" cy="34" r="3" fill="#fff2a9"/></g>`)}</g>
  <circle cx="260" cy="72" r="17" fill="${ink('brass')}"/><circle cx="260" cy="72" r="11" fill="#10172a"/>
  <path d="M260 69V77" stroke="#f8d77f" stroke-width="4" stroke-linecap="round"/>
  <rect x="354" y="46" rx="8" width="110" height="52" fill="#0e1424" stroke="#556377" stroke-width="3"/>
  ${repeat(5,i=>`<rect x="${364+i*19}" y="57" width="14" height="28" rx="3" fill="${i<step?'#5beecb':'#304055'}"/>
    <path class="${i===step?'sq-light':''}" d="M${367+i*19} 61h8" stroke="${i<step?'#edfffb':i===step?'#ffbe63':'#566583'}" stroke-width="3"/>`)}`);
}

const jobNames=t=>[t('İzci','Scout'),t('Pilot','Pilot'),t('Kurye','Courier'),t('Usta','Engineer')];
function bank(g,p,t,name) {
  const roles=jobNames(t);
  const stages=[t('Çatıya iniş','Rooftop landing'),t('Büyük salon','Grand hall'),t('Zırhlı kasa','Steel vault'),t('Altın kargo','Gold shipment'),t('Kaçış','The escape')];
  const plan=Object.values(g.plan);
  const conflict=plan.filter(k=>k===g.mine).length>1;
  return [stages[g.cleared],t('Her göreve bir kişi gerek. İki seçeneğinden birini işaretle. Herkes farklı bir rol alınca seçimini kilitle.','Assign one person per job. Pick one of your two roles. Lock in once everyone has a different job.'),
    vault(g.cleared)+row(pill(t('Aşama ','Stage ')+g.cleared+'/5')+pill(t('Alarm ','Alarm ')+g.mistakes+'/3'))+
    row(g.jobs.map(k=>{
      const filled=plan.filter(j=>j===k).length;
      return button(k,shape(k)+`<b>${roles[k]}</b><small>${g.mine===k?'✓ ':''}${filled}/1</small>`,
        'sq-stack '+(filled>1?'sq-bad ':filled?'sq-good ':'')+(g.mine===k?'sq-picked':''),
        !g.editsLeft||!g.tools[p].includes(k)||g.mine===k);
    }).join(''))+
    `<div class="sq-crew">${g.players.map(q=>`<span><b>${q===p?t('Sen','You'):name(q)}</b>${roles[g.plan[q]]||'…'}${g.ready.includes(q)?' ✓':''}</span>`).join('')}</div>`+
    note(conflict?t('Aynı rolü seçtiniz. Biriniz rolünü değiştirmeli.','Shared role. One of you needs to switch jobs.'):
      t('Kalan seçim hakkın ','Choices left ')+g.editsLeft+'/6')+
    row(button(4,t('Rolü kilitle','Lock role'),'sq-primary',g.mine===null||conflict))];
}



function roofCrew(n){
  // The last stops can put all nine attackers on a single carriage.
  // Keep boots planted; only the torso and arms sway with the carriage.
  const scale=Math.min(1,154/(26*Math.max(1,n)));
  return repeat(n,k=>`<g transform="translate(${84+(k-(n-1)/2)*26*scale} 66) scale(${scale})">
    <path d="M-7 -2 -2 -13 6 -2" stroke="#203044" stroke-width="6" fill="none"/>
    <path d="M-10 -1H-4M3 -1H9" stroke="#152639" stroke-width="3"/>
    <g transform="translate(0 -12)"><g class="sq-undead ${k%2?'sq-late':''}">
      <path d="M-7 -9 -10 0M3 -7 9 -3 10 -10" fill="none" stroke="#81d79a" stroke-width="4" stroke-linecap="round"/>
      <path d="M-6 1 -5 -13H3L5 1Z" fill="${k%2?'#804960':'#276966'}" stroke="#12314a" stroke-width="1.6"/>
      <rect x="-8" y="-27" width="17" height="16" rx="6" fill="#a0efae" stroke="#1f3b44" stroke-width="2"/>
      <path d="M-7 -23Q-4 -31 8 -25L3 -24 1 -22 -2 -24Z" fill="#2c5256"/>
      <path d="M-1 -19h2m4 0h2M1 -15h5" stroke="#23172e" stroke-width="2.5"/>
    </g></g></g>`);
}
function express(g) {
  return poster(540,164,{
    dusk:['#262456','#a95e83','#ffa96c'],shell:['#fff9dc','#e5eafa','#a6b3d3'],
    glass:['#142041','#486599'],stripe:['#ff685e','#b12445']
  },ink=>`<rect width="540" height="164" fill="${ink('dusk')}"/>
    <circle cx="411" cy="38" r="34" fill="#ffad80" opacity=".15"/><circle cx="411" cy="38" r="23" fill="#ffe3a3"/>
    ${repeat(28,i=>`<path d="M${i*19} ${4+(i*17)%36}h${i%6===0?14:2}" stroke="#ffe6bc" opacity=".68"/>`)}
    <g class="sq-horizon">${repeat(24,i=>`<path d="M${i*34} 100v-${44+(i%6*13)%37}h33V100Z" fill="#523966"/>`)}</g>
    <g class="sq-city">${repeat(28,i=>`<g transform="translate(${i*33} ${31+(i%10*7)%31})"><path d="M0 0h31v94H0Z" fill="#181c39"/>
      <path d="M4 7h5m6 0h5M4 16h5M19 24h6" stroke="#ffcb8e" stroke-opacity=".7" stroke-width="3"/></g>`)}</g>
    <path d="M0 119H540V164H0Z" fill="#15152a"/>
    <path d="M0 156H540" stroke="#4e4967" stroke-width="11" stroke-dasharray="10 15" class="sq-rails"/>
    <path d="M0 149H540" stroke="#b4a1bb" stroke-width="3"/>
    ${repeat(3,i=>`<g transform="translate(${i*174+11} 0)">
      ${i<2?'<path d="M164 115H178" stroke="#7d849d" stroke-width="7"/>':''}
      <rect x="11" y="123" width="146" height="14" rx="4" fill="#121329"/>
      ${[27,57,111,141].map(x=>`<g transform="translate(${x} 136)">
        <circle r="11" fill="#14182b" stroke="#9392ab" stroke-width="2"/>
        <path class="sq-spokes" d="M-7 0H7M0 -7V7" stroke="#636482" stroke-width="3"/>
        <circle r="3" fill="#b7c1dd"/></g>`).join('')}
      <rect x="2" y="66" width="164" height="63" rx="9" fill="${ink('shell')}" stroke="#27263d" stroke-width="2"/>
      <rect x="3" y="99" width="162" height="16" fill="${ink('stripe')}"/>
      <path d="M3 100H165M8 69H160" stroke="#fff3c4" stroke-width="2"/>
      ${repeat(4,k=>`<g transform="translate(${k*30+(k>1?40:10)} 75)">
        <rect width="26" height="20" rx="4" fill="${k===((i+1)%4)?'#ffdb98':ink('glass')}"/>
        <path d="M3 15 14 3H20L9 15Z" fill="#fff" opacity=".16"/></g>`)}
      <rect x="70" y="73" width="28" height="52" rx="4" fill="#828fac" stroke="#57627c" stroke-width="1.8"/>
      <path d="M84 74V125M74 118H94" stroke="#455575" stroke-width="2"/>
      <path d="M78 78V97M90 78V97" stroke="#18314f" stroke-width="7"/>
      <path d="M13 121H42M127 121H156" stroke="#637490" stroke-width="3" stroke-dasharray="3 2"/>
      ${roofCrew(g.horde[i])}
    </g>`)}`);
}

function train(g,p,t) {
  const plans=Object.values(g.plan);
  return [t('Vagon savunması','Carriage defence'),t('Bir atış en fazla üç zombiyi indirir. Kalan her zombi trene 1 hasar verir. Kişi başına bir tamir kiti var.','One shot stops up to three zombies. Every survivor deals 1 damage. One repair kit per player.'),
    express(g)+row(pill(t('Gövde ','Hull ')+g.hull+'/'+g.maxHull)+pill(t('Mermi ','Ammo ')+g.ammo[p]+'/3'))+
    row(g.horde.map((n,i)=>{
      const aiming=plans.filter(x=>x===i).length, needed=Math.ceil(n/3);
      const covered=n>0&&aiming>=needed;
      return button(i,`<b>${t('Vagon ','Car ')}${i+1}</b><span>${n} ${t('zombi',n===1?'zombie':'zombies')}</span><small>${covered?'✓ ':''}${aiming}/${needed} ${t('atış','shots')}</small>`,
        'sq-stack '+(covered?'sq-good ':'')+(g.mine===i?'sq-picked':''),!n||!g.ammo[p]);
    }).join(''))+
    row(button(3,t('Şarjör doldur','Reload'),'',g.ammo[p]===3)+button(4,g.kits[p]?t('Onar +3','Repair +3'):t('Kit bitti','Kit used'),'',!g.kits[p]||g.hull===g.maxHull))];
}
const ingredients=[
  '<path d="M3 12Q11 -3 23 8T42 7T62 6T83 9T105 7L110 15Q100 28 83 19T62 18T42 17T20 18T3 12Z" fill="#8dd45a" stroke="#439342" stroke-width="2"/>',
  '<path d="M3 5H108V16H86L74 23 50 16 34 24 24 16H3Z" fill="#ffcc48" stroke="#db8527" stroke-width="2"/>',
  '<rect x="3" y="4" width="106" height="18" rx="9" fill="#fc564b"/><path d="M11 9H93" stroke="#ff9571" stroke-width="3" stroke-linecap="round"/>',
  '<rect x="2" y="2" width="108" height="22" rx="10" fill="#97503a"/><path d="M11 8H97" stroke="#612e22" stroke-dasharray="12 6" stroke-width="5"/>',
  '<g stroke="#d499e9" stroke-width="5" fill="none"><ellipse cx="34" cy="13" rx="28" ry="8"/><ellipse cx="77" cy="13" rx="28" ry="8"/></g>',
  '<g fill="#5aae6c" stroke="#236547" stroke-width="2"><ellipse cx="21" cy="13" rx="17" ry="9"/><ellipse cx="56" cy="13" rx="17" ry="9"/><ellipse cx="91" cy="13" rx="17" ry="9"/></g><path d="M13 13H98" stroke="#bff489" stroke-dasharray="4 12" stroke-width="4"/>'
];
function sandwich(layers) {
  // One slot per ingredient. Keep the decorative cheese tips and lettuce
  // folds, but avoid hiding the onion or leaving gaps under the bun.
  const stride=17, base=123, top=base-layers.length*stride;
  return svg(156,158,`<ellipse cx="78" cy="143" rx="75" ry="12" fill="#9495af"/>
  <ellipse cx="78" cy="140" rx="74" ry="11" fill="#e5ebfa"/>
  <ellipse cx="78" cy="140" rx="60" ry="8" fill="#76738b"/>
  <path d="M21 121H135Q135 142 116 142H40Q21 142 21 121" fill="#b95624"/>
  <path d="M21 121H135Q135 136 116 136H40Q21 136 21 121" fill="#f49c42"/>
  <path d="M26 125H130" stroke="#ffd079" stroke-width="5" stroke-linecap="round"/>
  ${layers.map((k,i)=>`<g transform="translate(22 ${base-(i+1)*stride-2}) scale(1 .91)">
    <g class="${i===layers.length-1?'sq-stack-in':''}">${ingredients[k]}</g></g>`).join('')}
  <g transform="translate(0 ${top})"><g class="${layers.length?'sq-bun':''}">
    <path d="M21 0Q21 -33 78 -33T135 0Q82 5 21 0Z" fill="#c36327"/>
    <path d="M22 -4Q26 -33 78 -33T134 -4Z" fill="#ffae4d"/>
    <path d="M29 -14Q44 -33 91 -29Q45 -28 29 -14" fill="#ffdf86"/>
    <path d="M45 -18h2m10 -5h2m15 9h2m11-9h2m16 8h2M58 -10h2m35 0h2" stroke="#fff1c2" stroke-width="3" stroke-linecap="round"/>
  </g></g>`,'sq-burger');
}
function kitchen(g,t) {
  const labels=[t('Marul','Lettuce'),t('Peynir','Cheese'),t('Domates','Tomato'),t('Köfte','Patty'),t('Soğan','Onion'),t('Turşu','Pickle')];
  const layers=g.mine||[], miss=layers.some((k,i)=>g.recipe[i]!==k);
  return [t('Servis zamanı','Service rush'),t('Fişini yukarıdan aşağıya takip et. Yanlış malzeme o tabağı bozar. Ekip hedefi tüm siparişlerin en az %75’i.','Follow your ticket from top to bottom. A wrong ingredient spoils this plate. Finish at least 75% as a team.'),
    row(pill(t('Ekip hedefi ','Team target ')+g.cleared+'/'+g.goal)+pill(miss?t('Tabak bozuldu','Spoiled'):layers.length===g.recipe.length?t('Servis edildi','Served'):t('Hazırlanıyor','Preparing')))+
    `<div class="sq-counter">${sandwich(layers)}<ol class="sq-ticket">${g.recipe.map((k,i)=>`<li class="${layers[i]===k?'sq-cross':layers[i]!=null?'sq-miss':''}">${labels[k]}</li>`).join('')}</ol></div>`+
    row(g.menu.map(k=>button(k,svg(112,26,ingredients[k],'sq-food')+labels[k],
      layers.includes(k)?'sq-stack sq-added':'sq-stack',layers.includes(k))).join(''),'sq-grid3')];
}
function corridor([clock,portrait,door,candles],t) {
  const hour=[12,3,6][clock], code=[13,31,17][door];
  const values=[hour+'.00', [t('Daire','Circle'),t('Üçgen','Triangle'),t('Kare','Square')][portrait],code,candles+1];
  const alt=values.map((value,i)=>hazardNames(t)[i]+' '+value).join(' · ');
  const art=poster(560,235,{
    depth:['#090f1b','#342735','#161625'],wood:['#65413b','#321f2b','#1b1621'],
    brass:['#f9d893','#966041','#583d36','#e5af69'],wax:['#fff0bb','#c7a978','#80584c']
  },ink=>`<path d="M0 0H560V235H0Z" fill="${ink('depth')}"/>
    <path d="M0 0 200 58H360L560 0Z" fill="#090c16"/>
    <path d="M0 235 198 177H362L560 235Z" fill="#292231"/>
    <path d="M0 0 200 58V177L0 235ZM560 0 360 58V177L560 235Z" fill="${ink('depth')}"/>
    <g stroke="#0c111d" fill="none" stroke-width="4">
    ${repeat(5,i=>`<path d="M${140*i} 235L${200+40*i} 177"/>`)}
    <path d="M157 190H403M87 210H473M0 170 200 150H360L560 170M0 32 200 76H360L560 32"/></g>
    <g fill="#0c101a">${repeat(4,i=>`<rect x="${i<2?i*170:375+(i-2)*170}" width="15" height="235"/>`)}</g>
    <path d="M203 172V66H357V172" fill="none" stroke="#513946" stroke-width="3"/>
    <path d="M211 172V75M349 172V75M269 183L249 235M291 183L311 235" stroke="#ca935b" stroke-width="2" opacity=".45"/>
    <path d="M225 179H335L404 235H156Z" fill="#6c2b3e" opacity=".82"/>
    <path d="M231 180L170 235M329 180L390 235" stroke="#d29662" stroke-width="2" opacity=".65"/>
    <g class="sq-light"><ellipse cx="280" cy="126" rx="120" ry="95" fill="#ffcd8c" fill-opacity=".055"/>
    <path d="M280 0V39" stroke="#81715b" stroke-width="2"/>
    <path d="M266 44L208 178H352L294 44Z" fill="#ffbc5e" opacity=".066"/>
    <path d="M250 44L269 29H291L310 44Z" fill="${ink('brass')}"/>
    <ellipse cx="280" cy="45" rx="16" ry="7" fill="#f9ce88"/></g>
    <path d="M237 176V65H323V176Z" fill="#120e17" stroke="#766058" stroke-width="6"/>
    <rect x="245" y="71" width="70" height="105" fill="${ink('wood')}"/>
    <path d="M255 135V168H296V135Z" fill="none" stroke="#825349" stroke-width="2"/>
    <rect x="254" y="88" width="52" height="40" fill="#1b161e" stroke="#aa8562"/>
    <text x="280" y="117" text-anchor="middle" fill="#ffd599" font-family="monospace" font-size="30" font-weight="bold">${code}</text>
    <circle cx="306" cy="143" r="4" fill="#fcd080"/><path d="M248 176H313" stroke="#fda07b" stroke-width="3"/>
    <circle cx="95" cy="101" r="56" fill="#0c101a"/><circle cx="95" cy="99" r="48" stroke="${ink('brass')}" stroke-width="6" fill="#d0c4ac"/>
    ${repeat(12,i=>`<path d="M95 56V62" transform="rotate(${i*30} 95 99)" stroke="#453d39" stroke-width="3"/>`)}
    <path d="M95 99V71" transform="rotate(${clock*90} 95 99)" stroke="#2b1f27" stroke-width="9" stroke-linecap="round"/>
    <circle cx="95" cy="99" r="7" fill="#8b3931"/>
    <rect x="410" y="30" width="110" height="100" fill="#0f121c" stroke="${ink('brass')}" stroke-width="6"/>
    <path d="M418 38H512V122H418Z" fill="none" stroke="#6b533f" stroke-width="2"/>
    <g fill="#ceb494">${['<circle cx="465" cy="79" r="31"/>','<path d="M465 43 503 111H427Z"/>','<rect x="434" y="48" width="62" height="62"/>'][portrait]}</g>
    <path d="M401 189H533" stroke="#10151c" stroke-width="16"/>
    ${repeat(candles+1,i=>`<g transform="translate(${428+38*i} 0)"><rect x="-7" y="155" width="14" height="28" fill="${ink('wax')}"/>
    <path d="M-7 156H7M-4 157V165M3 157V161" stroke="#ffeec4" stroke-width="3"/>
    <circle class="sq-light" cy="146" r="19" fill="#ff9649" opacity=".09" fill-opacity=".1"/>
    <path class="sq-flame" d="M0 135Q13 151 0 155Q-12 152 0 135Z" fill="#ffc467"/><ellipse cy="151" rx="3" ry="4" fill="#fff4c8"/></g>`)}
    <path d="M0 0H560V235H0Z" fill="none" stroke="#0b0c16" stroke-width="17"/>`);
  return `<span role="img" aria-label="${alt}">${art}</span>`;
}
function horror(g,t) {
  return [t('Yankı katı','Echo floor'),t('İlk görüntüyü 4,5 saniye incele. Işık geri geldiğinde değişeni seç. Doğru cevap için ekibin yarısından fazlası aynı doğru oyu vermeli.','Study the first scene for 4.5 seconds. Spot the change when the light returns. More than half the team must answer correctly.'),
    row(pill(t('Kapı ','Door ')+g.cleared+'/5')+pill(t('Hata ','Mistakes ')+g.mistakes+'/3'))+
    `<div class="sq-scene"><div data-preview hidden>${corridor(g.ref,t)}</div><div data-input hidden>${corridor(g.scene,t)}</div></div>`+
    row(hazardNames(t).map((label,i)=>button(i,label)).join(''),'sq-answer')];
}




const cleanup = new WeakMap();
// Room broadcasts replace the board. Keep ambient loops in phase instead
// of restarting wheels, lights and scenery whenever somebody plays a move.
function syncLoops(el,elapsed) {
  if(!el.getAnimations)return;
  for(const anim of el.getAnimations({subtree:true})) {
    if(anim.effect?.getTiming().iterations===Infinity)
      anim.currentTime=Math.max(0,elapsed);
  }
}
function summary(g,p,t) {
  if(!g.last) return '';
  const prev=g.last;
  if(g.id==='banka') return prev.solved?t('Plan başarılı','Plan succeeded'):t('Alarm çaldı','Alarm triggered');
  if(g.id==='koridor') return (prev.solved?'✓ ':'× ')+hazardNames(t)[prev.answer];
  if(g.id==='tren') return t('Gövde ','Hull ')+(prev.net>0?'+':'')+prev.net;
  const pts=prev.points[p];
  return (pts>=0?'+':'')+pts+t(' puan',' points')+(prev.burst?' · '+(prev.burst/1000).toFixed(2)+' s':'');
}
function scoreline(g,p,t,name) {
  const ids=g.players.slice();
  if(g.finished) ids.sort((a,b)=>g.scores[b]-g.scores[a]);
  return `<div class="sq-scores">${ids.map(q=>{
    const marker=g.finished?(g.winners.includes(q)?'★ ':''):g.ready.includes(q)?'✓ ':'';
    const place=g.id==='royale'||(p===null&&g.id==='party')?`<small>#${g.players.indexOf(q)+1}</small>`:'';
    const value=g.id==='royale'&&!g.finished?'♥ '+g.hp[q]:g.scores[q];
    return `<div class="sq-score ${p===q?'sq-you':''}">${place}<span>${marker}${name(q)}</span><b>${value}</b></div>`;
  }).join('')}</div>`;
}
function outcome(g,p,t,name,coat) {
  const team=catalog[g.id].coop, won=g.winners.includes(p);
  const title=team?(g.winners.length?t('Başardınız!','Mission complete!'):t('Görev başarısız','Mission failed')):
    (won?(g.winners.length>1?t('Birinciliği paylaştın!','Tied for first!'):t('Kazandın!','You won!')):t('Oyun bitti','Game over'));
  const goals={
    tren:t('Geçilen durak','Stops survived')+' · '+g.cleared+'/8',
    banka:t('Tamamlanan aşama','Stages cleared')+' · '+g.cleared+'/5',
    koridor:t('Açılan kapı','Doors opened')+' · '+g.cleared+'/5',
    mutfak:t('Hazır tabak','Plates served')+' · '+g.cleared+'/'+g.goal
  };
  return `<div class="sq-final">${shu(coat)}<h3>${title}</h3>
    <p>${goals[g.id]??g.winners.map(name).join(' · ')}</p>${note(summary(g,p,t))}</div>`;
}
function scene(g,p,t,name,coatsFor) {
  switch(g.id) {
    case 'party': return party(g,t,coatsFor(p));
    case 'royale': return royale(g,p,t,coatsFor);
    case 'banka': return bank(g,p,t,name);
    case 'tren': return train(g,p,t);
    case 'mutfak': return kitchen(g,t);
    case 'koridor': return horror(g,t);
  }
}
/** Draw one redacted view, zero network polling. Re-render on state updates.
 *  Call the returned disposer when leaving the scene. now() uses server time.
 */
export function render(el,g,{me:p,names={},skins={},lang='tr',send,now=Date.now}) {
  cleanup.get(el)?.();
  const t=(tr,en)=>lang==='en'?en:tr;
  const name=q=>esc(names[q]||q);
  const coatsFor=q=>Number.isInteger(skins[q])&&coats[skins[q]]||coats[0];
  const score=scoreline(g,p,t,name);
  if(g.finished) {
    el.innerHTML=`<section class="sq-game">${outcome(g,p,t,name,coatsFor(p))}${score}</section>`;
    return ()=>{};
  }
  const [title,info,board]=scene(g,p,t,name,coatsFor);
  const current=el.ownerDocument?.activeElement;
  const focus=current&&el.contains(current)?current.dataset?.sq:null;
  const memory=g.id==='party'&&g.round===2, horror=g.id==='koridor';
  const peek=memory?memoryTime:horror?lightTime:0;
  const locked=g.ready.includes(p)||!alive(g,p);
  const previous=summary(g,p,t);
  el.innerHTML=`<section class="sq-game sq-${g.id}">
    <header class="sq-head"><div><span>${t('TUR','ROUND')} ${g.round}/${rounds[g.id]} ${previous?' · '+previous:''}</span><h3>${title}</h3></div>
    <strong class="sq-clock" data-timer></strong></header>
    <div class="sq-track"><progress max="${g.deadline-g.startAt}" value="${g.deadline-g.startAt}" aria-label="${t('Kalan süre','Time left')}"></progress></div>
    <p class="sq-info">${info}</p>
    <div class="sq-stage">${board}</div>
    <div class="sq-status" role="status"></div>${score}</section>`;
  const find=q=>el.querySelector(q);
  const buttons=Array.from(el.querySelectorAll('[data-sq]:not([data-off])'));
  const time=find('[data-timer]'), bar=find('progress'), status=find('.sq-status');
  const preview=find('[data-preview]'), input=find('[data-input]'), flashes=el.querySelectorAll('[data-flash]');
  const needle=find('[data-needle]'), balloon=find('[data-balloon]'), risk=find('[data-risk]');
  if(horror&&now()-g.startAt>=peek) input?.classList?.add('sq-visible');
  let stopped=false, id, lastTick=-Infinity, enabled, phase='';
  const frame=stamp=>{
    if(stopped) return;
    if(!needle&&stamp-lastTick<50) {
      id=requestAnimationFrame(frame);
      return;
    }
    lastTick=stamp;
    const n=now(), ms=g.deadline-n, elapsed=n-g.startAt;
    const live=elapsed>=peek && ms>0 && !locked;
    const next=ms<=0?t('Tur tamamlanıyor…','Resolving round…'):
      elapsed<0?t('Hazırlan…','Get ready…'):
      elapsed<peek?t('Dikkatle bak','Look closely'):
      !alive(g,p)?t('İzleyici','Spectating'):
      locked?t('Seçim tamam. Diğer oyuncular bekleniyor.','Locked in. Waiting for others.'):
      memory?t('Diziyi tekrarla','Repeat the sequence'):
      horror?t('Ne değişti?','What changed?'):
      t('Hamleni yap','Make your move');
    const label=(Math.max(0,elapsed<0?-elapsed:ms)/1000).toFixed(1)+' s';
    if(time.textContent!==label)time.textContent=label;
    bar.value=Math.max(0,Math.min(bar.max,ms));
    if(next!==phase) {
      status.textContent=next;
      phase=next;
    }
    if(live!==enabled) {
      enabled=live;
      for(const btn of buttons) btn.disabled=!live;
    }
    if(preview) {
      preview.hidden=elapsed<0||elapsed>=peek;
      input.hidden=elapsed<peek&&(horror||elapsed>=0);
      flashes.forEach((f,i)=>f.classList.toggle('sq-on',Math.floor(elapsed/900)===i));
    }
    const sampled=Math.max(0,Math.min(g.deadline-g.startAt,locked?g.mine:elapsed));
    if(needle)needle.setAttribute('x',String(marker(sampled)-.4));
    if(balloon) {
      // The real burst is a secret until the round resolves. Past the
      // maximum possible burst time no player can bank more points.
      const popped=sampled>=9200;
      balloon.dataset.size=popped?'burst':String(Math.min(4,Math.floor(sampled/1900)));
      risk.textContent=popped?t('Patladı!','Pop!'):String(Math.floor(sampled/70));
    }
    if(ms>0) id=requestAnimationFrame(frame);
  };
  function click(event) {
    const btn=event.target.closest('button[data-sq]');
    const n=now();
    if(!enabled||!btn||btn.disabled||!el.contains(btn)||n<g.startAt+peek||n>=g.deadline) return;
    // No ticket repeats a layer. Ignore accidental double taps while
    // awaiting the server. Memory sequences may repeat symbols.
    if(g.id==='mutfak')btn.disabled=true;
    send({round:g.round,choice:Number(btn.dataset.sq)});
  }
  el.addEventListener('click',click);
  frame(0);
  syncLoops(el,now()-g.startAt+2200);
  if(focus!=null) buttons.find(b=>b.dataset.sq===focus)?.focus({preventScroll:true});
  const dispose=()=>{
    if(stopped) return;
    stopped=true;
    cancelAnimationFrame(id);
    el.removeEventListener('click',click);
    cleanup.delete(el);
  };
  cleanup.set(el,dispose);
  return dispose;
}

const partyNames=t=>[
  t('Tam isabet','Bullseye'),t('Işık dizisi','Afterglow'),t('Ganimet savaşı','Treasure split'),
  t('Ters köşe','Odd one out'),t('Son kıvılcım','Last spark')
];
function publicScene(g,t,skins){
  const group=g.players, pose=p=>shuPortrait(skins[p]);
  switch(g.id){
    case 'party':{
      const limit=Math.max(100,...Object.values(g.scores));
      return [partyNames(t)[g.round-1],
        `<div class="sq-race">${group.map((p,i)=>`<div>
          <b>#${i+1}</b>${pose(p)}<progress max="${limit}" value="${g.scores[p]}" aria-label="${t('Puan','Score')} ${i+1}"></progress>
          <strong>${g.scores[p]}</strong></div>`).join('')}</div>`];
    }
    case 'royale':{
      const aliveCount=group.filter(p=>g.hp[p]>0).length;
      return [t('Fırtına çemberi','Storm ring'),
        row(pill(t('Hayatta ','Alive ')+aliveCount+'/'+group.length)+pill(t('Güvenli alan ','Safe zone ')+(g.radius*2+1)+' × '+(g.radius*2+1)))+
        `<div class="sq-field" role="img" aria-label="${t('Arena','Arena')}">${repeat(49,i=>{
          const who=group.filter(q=>g.hp[q]&&g.pos[q]===i);
          const storm=distance(i,24)>g.radius, drop=g.drop===i;
          return `<div class="sq-cell ${storm?'sq-storm':''} ${drop?'sq-drop':''}">${who.length?
            occupant(g,who,pose):drop?'✚':''}</div>`;
        })}</div>`];
    }
    case 'banka':return [t('Kasa kapısı','Vault door'),
      vault(g.cleared)+row(pill(t('Aşama ','Stage ')+g.cleared+'/5')+pill(t('Alarm ','Alarms ')+g.mistakes+'/3'))];
    case 'tren':return [t('Vagon savunması','Carriage defence'),
      express(g)+row(pill(t('Gövde ','Hull ')+g.hull+'/'+g.maxHull)+pill(t('Zombi ','Zombies ')+sum(g.horde)))];
    case 'mutfak':return [t('Servis zamanı','Service rush'),
      `<div class="sq-counter">${sandwich([0,1,2,3,4].slice(0,Math.floor(g.cleared*5/g.goal)))}<div class="sq-ticket">${t('Servis','Service')}<br><strong>${g.cleared} / ${g.goal}</strong></div></div>`];
    case 'koridor':return [t('Yankı katı','Echo floor'),
      svg(520,190,`<path fill="#120e12" d="M0 0H520V190H0Z"/><path fill="#221a22" d="M0 0L155 45H365L520 0V190L365 154H155L0 190Z"/>
      <path d="M0 185L154 153H366L520 185M0 6L154 45H366L520 6M0 56L154 74H366L520 56" stroke="#61313b" stroke-width="3" fill="none"/>
      ${repeat(5,i=>`<g transform="translate(${101+i*67} 58)">
        <path d="M0 96V0H50V96Z" fill="#120e16" stroke="#5a434a" stroke-width="4"/>
        <path d="M6 90V5H44V90Z" fill="${i<g.cleared?'#1e5e53':'#401620'}"/>
        <circle class="sq-light" cx="25" cy="-13" r="5" fill="${i<g.cleared?'#65f8c8':'#ff3349'}"/>
        <path d="M25 18V39" stroke="${i<g.cleared?'#b3fee8':'#f28878'}" stroke-width="6"/>
        <circle cx="39" cy="57" r="3" fill="#e3bc64"/>
        <path d="M0 95H50L65 132H-15Z" fill="${i<g.cleared?'#6cfeca':'#ff3349'}" opacity=".12"/>
      </g>`)}`,'sq-poster')+row(pill(t('Kapı ','Doors ')+g.cleared+'/5')+pill(t('Hata ','Mistakes ')+g.mistakes+'/3'))];
  }
}

/** A read-only broadcast. Only pass spectatorView(g), never a seat view. */
export function renderSpectator(el,g,{names={},skins={},lang='tr',now=Date.now}={}){
  cleanup.get(el)?.();
  const t=(tr,en)=>lang==='en'?en:tr;
  const name=p=>esc(names[p]||p);
  if(!g){el.innerHTML='';return ()=>{}}
  const score=scoreline(g,null,t,name);
  if(g.finished){
    const result=g.winners.length?g.winners.map(name).join(' · '):t('Kazanan yok','No winners');
    el.innerHTML=`<section class="sq-game sq-audience">
      <div class="sq-final">${shuPortrait(skins[g.winners[0]])}<h3>${t('Maç sonucu','Final results')}</h3><p>${result}</p></div>
      ${score}</section>`;
    return ()=>{};
  }
  const [title,board]=publicScene(g,t,skins);
  const total=g.players.filter(p=>alive(g,p)).length;
  el.innerHTML=`<section class="sq-game sq-audience">
    <header class="sq-head"><div><span>${t('SEYİRCİ','SPECTATOR')} · ${t('TUR','ROUND')} ${g.round}/${rounds[g.id]}</span><h3>${title}</h3></div>
    <strong class="sq-clock" data-timer></strong></header>
    <div class="sq-track"><progress value="${g.deadline-g.startAt}" max="${g.deadline-g.startAt}" aria-label="${t('Kalan süre','Time left')}"></progress></div>
    <div class="sq-stage">${board}</div>
    <div class="sq-status" role="status">${g.ready.length} / ${total} ${t('oyuncu seçimini yaptı','players locked in')}</div>${score}</section>`;
  const time=el.querySelector('[data-timer]'), bar=el.querySelector('.sq-track progress');
  let handle=0, stopped=false, last=-Infinity;
  const update=stamp=>{
    if(stopped)return;
    if(stamp-last>=100){
      last=stamp;
      const n=now(), left=g.deadline-n;
      bar.value=Math.max(0,Math.min(bar.max,left));
      time.textContent=n<g.startAt?t('Hazırlık','Ready'):Math.max(0,left/1000).toFixed(1)+' s';
      if(left<=0)return;
    }
    handle=requestAnimationFrame(update);
  };
  update(0);
  syncLoops(el,now()-g.startAt+2200);
  const dispose=()=>{
    if(stopped)return;
    stopped=true;cancelAnimationFrame(handle);
    cleanup.delete(el);
  };
  cleanup.set(el,dispose);
  return dispose;
}
