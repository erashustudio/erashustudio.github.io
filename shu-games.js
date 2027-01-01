// Player ranges include solo modes as well as the rooms in arcade/salon.js and arcade/games.js.
const ranges = {
  kart:[1,2], platform:[1,8], gece:[1,2], kale:[1,2], sabotaj:[4,8], kupa:[1,2], okcu:[1,2], lonca:[1,2],
  party:[2,8], royale:[2,12], banka:[2,4], tren:[1,4], mutfak:[2,4], koridor:[1,4]
};
const fold = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
  .replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();
const counts = ['sifir bir iki uc dort bes alti yedi sekiz dokuz on onbir oniki','zero one two three four five six seven eight nine ten eleven twelve'].map(s=>s.split(' '));
function players(q) {
  const numbered = q.replace(/\bon (bir|iki)\b/g,'on$1').replace(/\b[a-z]+\b/g,w=>{
    const n = Math.max(...counts.map(list=>list.indexOf(w)));
    return n<0 ? w : String(n);
  });
  const m = numbered.match(/\b(\d+) *(?:kisi\w*|oyuncu\w*|players?|people|of us|arkadasiz)\b|\b(?:for|we are|we re|group of) (\d+)\b/);
  if (m) return Number(m[1]||m[2]);
  if (/\b(tek (basima|kisilik|oyunculu)|solo|alone|single player|by myself)\b/.test(q)) return 1;
  if (/\b(ikimiz|iki miz|arkadasimla|sevgilimle|esimle|bir arkadasla|with (a|my) friend)\b/.test(q)) return 2;
  if (/\b(arkadaslar\w*la|birlikte oyna\w*|cok oyunculu|multiplayer|multi player|with friends|together)\b/.test(q)) return 'group';
  return null;
}

function normalize(s) {
  return fold(s).replace(/\b(co op|is birligi|isbirligi|takim oyunu)\b/g,'coop')
    .replace(/\bgo kart\b/g,'gokart').replace(/\b(shu )?kart (oyun|duel)/g,(m,shu)=>shu?m:m.replace('kart','deste'))
    .replace(/\b(on saniye|ten seconds|10 saniye|10 seconds)\b/g,'10 saniye sonra')
    .replace(/\bzaman bulmaca\w*\b/g,'time puzzle').replace(/\bhayatta kal\w*\b/g,'survival')
    .replace(/\b(chill|relax|rahatlatici|huzurlu|kafa dagit\w*|stressiz)\b/g,'sakin')
    .replace(/\b(gerilim|korkunc|korkutucu|urkutucu|scary|spooky|horr?or|kork[u]+|korkulu)\b/g,'korku')
    .replace(/\b(yaris+|yarisci|araba sur\w*|yarismak)\b/g,'yaris')
    .replace(/\b(bulmca|bulmaca+|bulmacha|puz+le)\b/g,'bulmaca').replace(/\b(strateji+|stratejik|stratejiik)\b/g,'strateji')
    .replace(/\b(a[e]?ther|eter) (leap|lip|leep)\b/g,'aether leap').replace(/\byankii+\b/g,'yanki');
}

// Short or ambiguous words shouldn't turn normal conversations into game requests.
const ignore = new Set('ok on 10 lot son cok arkadas friends multiplayer oda alarm konak ortak fark saniye seconds zaman gecmis dikkat hayatta kalma time gar ekip grup bal team match change bank'.split(' '));
const suffix = '(?:yi|yu|ya|ye|i|u|in|un|si|su|nin|nun|dan|den|da|de|dir|dur|li|lu|lar|ler|lari|leri|s)?';
const phrase = word => new RegExp('\\b'+word+suffix+'\\b');
const negative = (q,hit) => /\b(no|not|nothing|avoid|without|dont want|don t (want|like)|anything but|haric) (?:a |any )?$/.test(q.slice(0,hit.index))
  || /^ (?:oyun\w* |games? )?(?:olmasin|istemem|istemiyor\w*|sevmiyor\w*|haric|degil|olmadan|disinda|yok)\b/.test(q.slice(hit.index+hit[0].length));

// Short contrasts complement the instructions already shown on each card.
const appeal = {
  parazit:['hikâye ve keşif','a story to explore'], aether:['hassas zamanlama','precise jumps'], jam:['evrim ve hayatta kalma','evolution and survival'],
  kart:['güçlendirmeli yarışlar','power-up racing'], platform:['son kalan olma heyecanı','last-cat-standing action'], gece:['karanlıkta iş birliği','cooperative suspense'],
  kale:['anlık taktik kararlar','real-time tactics'], sabotaj:['blöf ve dedektiflik','bluffing and deduction'], kupa:['hızlı futbol maçları','quick football matches'],
  tezgah:['sevimli kedi müşteriler','adorable feline customers'], resif:['su altı keşfi','underwater exploration'], okcu:['okçuluk düelloları','archery duels'],
  asfalt:['otoyolda hız','highway racing'], kovan:['dalga dalga gelen düşmanlar','waves of enemies'], lonca:['kart stratejisi','strategic card play'],
  ray:['hızlı rota kararları','quick routing decisions'], prizma:['ışık bulmacaları','light puzzles'], hisar:['kule savunması','tower defense'],
  'zaman-kapak':['zaman döngüleri','time loops'], party:['kısa mini oyunlar','quick mini-games'], royale:['kalabalık bir arena','a crowded arena'],
  banka:['ekipçe plan yapma','team planning'], tren:['zombilere karşı savunma','fighting zombies'], mutfak:['mutfakta ekip çalışması','kitchen teamwork'],
  koridor:['karanlıkta dikkat sınavı','a test of observation in the dark']
};
export function createGames(catalog,en) {
  const t = (tr,eng)=>en?eng:tr;
  const title = g=>t(g.tr,g.en);
  const reason = g=>t(...appeal[g.id]);
  const games = catalog.filter(g=>['game','arcade','party'].includes(g.kind));
  const names = games.flatMap(g=>[...new Set([g.tr,g.en].map(fold))].map(name=>({g,name,re:phrase(name)})))
    .sort((a,b)=>b.name.length-a.name.length);
  const tags = new Map(games.map(g=>[g,new Set(fold(g.tags).split(' ').filter(w=>!ignore.has(w)))]));
  const words = [...new Set([...tags.values()].flatMap(s=>[...s]))].map(w=>[w,phrase(w)]);
  const supports = (g,n)=>{
    const [min,max] = ranges[g.id]||[1,1];
    return n===null || (n==='group' ? max>1 : min<=n && n<=max);
  };
  const capacity = g=>{
    const [min,max] = ranges[g.id]||[1,1];
    return max===1 ? t('tek kişilik','solo') : t(min+'–'+max+' kişilik',min+'–'+max+' players');
  };
  let count=null, wanted=[], avoided=new Set(), shown=[], focus, seen=new Set();
  function detail(g,q) {
    focus=g;
    const step = g.kind==='party'
      ? t('Karttan lobiye geçip oda kurabilir, kodu arkadaşlarınla paylaşabilirsin.','Open the lobby from the card, create a room and share its code.')
      : g.kind==='game' ? t('Karttan doğrudan 3D denemeyi açabilirsin.','The card opens the 3D demo.')
      : t('Oynamak için aşağıdaki karta dokun.','Tap the card to play.');
    if (/\b(niye|neden|why)\b/.test(q))
      return {text:t(title(g)+' önerdim çünkü burada '+reason(g)+' öne çıkıyor. Üstelik '+capacity(g)+'.',
        'I picked '+title(g)+' for '+reason(g)+'. It works for '+capacity(g)+'.'),entries:[g]};
    if (/\b(kac kisi\w*|how many|number of players)\b/.test(q))
      return {text:title(g)+' '+capacity(g)+'.',entries:[g]};
    const askAI = /\b(taktik\w*|ipucu\w*|stratejisi|nasil kazan\w*|hikayesi|why|tips|advice|story|how to win)\b/.test(q);
    return {text:title(g)+' · '+capacity(g)+'. '+step,entries:[g],askAI};
  }
  function compare(pair) {
    const [a,b]=pair;
    const text=t('Ben '+reason(a)+' için '+title(a)+', '+reason(b)+' için '+title(b)+' öneririm.',
      'I’d pick '+title(a)+' for '+reason(a)+' and '+title(b)+' for '+reason(b)+'.');
    return {text,entries:pair};
  }
  return (raw,action)=>{
    const q=action==='games'?'oyun oner':normalize(raw);
    if (!q || /\b(konuyu degistir|baska bir sey konusalim|baska konu|change the subject|projem\w*|fikrim\w*|yapiyorum|yapmak istiyorum|gelistiriyor\w*|gelistirmek istiyorum|tasarliyorum|i am building|i m making|my project|my idea)\b/.test(q)) return null;
    const more = shown.length && /\b(baska\w*|bir tane daha|daha fazla|bir oneri daha|another|more|others?|what else)\b/.test(q);
    const direct=[], excluded=new Set();
    let rest=q;
    for(const {g,re} of names){
      const hit=re.exec(rest);
      if(!hit) continue;
      if(negative(rest,hit)) excluded.add(g);
      else direct.push(g);
      rest=rest.replace(re,' '.repeat(hit[0].length));
    }
    if(direct.length){
      direct.sort((a,b)=>q.indexOf(fold(title(a)))-q.indexOf(fold(title(b))));
      count=null;wanted=[];avoided.clear();shown=direct;seen=new Set(direct);focus=direct[0];
      return direct.length>1?compare(direct.slice(0,2)):detail(focus,q);
    }
    const ordinal = [/\b(ilkini|ilki|birinci\w*|first)\b/,/\b(ikinci\w*|second)\b/,/\b(ucuncu\w*|third)\b/].findIndex(r=>r.test(q));
    if(shown.length>=2 && /\b(karsilastir\w*|farklari|aralarindaki fark|kiyasla|compare|difference)\b/.test(q)) return compare(shown.slice(0,2));
    if(shown.length>1 && /^(?:peki )?(?:oteki|digeri|the other one)\b/.test(q))return detail(shown.find(g=>g!==focus),q);
    if(shown.length && ordinal>=0 && shown[ordinal]) return detail(shown[ordinal],q);
    if(shown.length>=2 && /\b(hangisini|which one)\b/.test(q)) return compare(shown.slice(0,2));
    if(focus && /^(?:(?:peki|bu|bunu|onu|o|bu oyun|o oyun|peki bu) )?(neden|niye|ac|oyna|nasil oyn\w*|kac kisi\w*|how many|why this one|open it|play it|how do i play|tell me more about it|ipucu|taktik|nasil kazan)\b/.test(q)) return detail(focus,q);

    const size=players(q), positive=[];
    for(const [w,re] of words){
      const hit=re.exec(rest);
      if(!hit) continue;
      if(negative(rest,hit)) {
        for(const g of games) if(tags.get(g).has(w)) excluded.add(g);
      } else positive.push(w);
    }
    const generic=/\b(oyun|oyuna|oyunu|oyunlar\w*|oyna\w*|games?|play|ne oynasam|ne onerirsin)\b/.test(q);
    // A single incidental keyword ("I argued with my friend") is not a recommendation request.
    const request=/\b(oner\w*|seviyorum|istiyor\w*|olsun|ariyorum|oyuncu\w*|kisilik|kisiyiz|recommend\w*|suggest\w*|players?|people|prefer|want|like)\b/.test(q);
    if (!generic&&!more&&!request&&!excluded.size && q.split(' ').length>2) return null;
    if (!generic&&!more&&!request&&!excluded.size && /\b(bugun|dun|ben|uzuldum|konustum|gittim|kavga|yorgunum|yesterday|today|upset)\b/.test(q)) return null;
    if(!more && !generic && size===null && !positive.length && !excluded.size) return null;
    if(action==='games' || (generic && !more && !positive.length && !excluded.size && size===null && !focus)) {
      count=null; wanted=[]; avoided.clear();
    }
    if(size!==null) count=size;
    if(positive.length) {
      wanted=positive;
      // A new genre may overlap a previously rejected one. Only an explicit reversal lifts the exclusion.
      if(positive.includes('korku')||/\b(fikrimi degistirdim|actually|changed my mind)\b/.test(q))
        for(const g of avoided) if(positive.some(w=>tags.get(g).has(w))) avoided.delete(g);
    }
    for(const g of excluded) avoided.add(g);
    if(excluded.size && !positive.length && !games.some(g=>!avoided.has(g)&&supports(g,count)&&wanted.some(w=>tags.get(g).has(w)))) wanted=[];
    if(!more) seen.clear();
    const candidates=games.filter(g=>!avoided.has(g)&&!seen.has(g)&&supports(g,count));
    const score = g=>wanted.filter(w=>tags.get(g).has(w)).length;
    const pool=candidates.filter(g=>!wanted.length||score(g));
    const preferRooms = count==='group'||count>1;
    const rank = g=>score(g)*10+(preferRooms && g.kind==='party'?2:0);
    pool.sort((a,b)=>rank(b)-rank(a));
    if(!pool.length){
      if(more) return {text:t('Bu tercihlere uyanları gösterdim. Başka bir tür deneyelim mi?','That covers these preferences. Want to try another genre?'),entries:[]};
      shown=[];focus=null;
      const text=count>12 ? t('Bir odaya en fazla 12 kişi sığıyor. İki grup halinde oynamak ister misiniz?','Rooms fit at most 12 players. Could you split into two groups?')
        : t('Bu tercihlere uyan bir oyun bulamadım. Oyuncu sayısını ya da türü değiştirelim mi?','I couldn’t find that combination. Want a different genre or group size?');
      return {text};
    }
    shown=pool.slice(0,3); focus=shown[0];
    shown.forEach(g=>seen.add(g));
    const ack=excluded.size ? t('Peki, o seçeneği eledim. ','Got it, I’ve ruled that out. ') : '';
    const lead=preferRooms && count!=='group'?t(count+' kişiyseniz ', 'For '+count+' players, '):'';
    const pick=t((lead?'ben ':'Ben ')+reason(focus)+' için '+title(focus)+' derim.', 'I’d pick '+title(focus)+' for '+reason(focus)+'.');
    const text = !wanted.length && !count && !more && !avoided.size
      ? t('Hikâye seviyorsan Yankı, parkur seviyorsan Aether Leap derim. Tek başına mı oynuyorsun, arkadaşlarınla mı?','Try Yankı for its story or Aether Leap for platforming. Playing solo or with friends?')
      : lead+pick+' '+(shown.length>1?t('Hangisini yakından tanıyalım?','Which would you like to explore?'):t('Karttan açabilirsin.','Tap the card to play.'));
    return {text:ack+text,entries:shown};
  };
}
