const catalog = [
  {
    id:'parazit', kind:'game', tr:'Yankı', en:'Yankı',
    aboutTr:'Fareden geyiğe, gekodan kargaya geçerken her birinde kendinden bir parça bırakıyorsun.',
    aboutEn:'Leap from mouse to deer and gecko to crow, leaving a piece of yourself in each host.',
    path:'/#work-parazit-3d', pathEn:'/en.html#work-parazit-3d', img:'/film-parazit.webp',
    tags:'yankı yanki parazit parazitin macera hikâye hikaye konak hayvan karga geyik avcı adventure story parasite host crow deer hunter 3d'
  },
  {
    id:'aether', kind:'game', tr:'Aether Leap', en:'Aether Leap',
    aboutTr:'Altın halkalarla zamanı yavaşlatıp bulutların üstündeki sekiz parkurda çift sıçrayışını dene.',
    aboutEn:'Collect gold rings, slow down time and double-jump across eight courses in the clouds.',
    path:'/#work-aether-3d', pathEn:'/en.html#work-aether-3d', img:'/film-aether.webp',
    tags:'aether leap ether platform parkur bulut atlama zıplama sıçrama halka portal platformer parkour jump clouds rings 3d'
  },
  {
    id:'jam', kind:'game', tr:'Aks a Lot', en:'Aks a Lot',
    aboutTr:'Beş uzuv seçip önce yengece, sonra kurbağaya dönüş ve Gölet Hükümdarı’na meydan oku.',
    aboutEn:'Pick five limbs, evolve from crab to frog and take on the ruler of the pond.',
    path:'/#work-jam-3d', pathEn:'/en.html#work-jam-3d', img:'/film-jam.webp',
    tags:'aks aksalot aksolotl axolotl lot jam evrim gölet hayatta kalma kurbağa yengeç survival evolution frog crab pond 3d'
  },
  {
    id:'menu', kind:'web', tr:'QR Menü', en:'QR Menü',
    aboutTr:'Üniversite Fast Food demosunda masadan bir sipariş notu yazıp adisyona nasıl geçtiğini görebilirsin.',
    aboutEn:'Try the Üniversite Fast Food demo and see how a note from your table ends up on the bill.',
    path:'/qr-menu.html', pathEn:'/qr-menu-en.html', img:'/menu-card.webp',
    tags:'qr karekod menü menu restoran lokanta kafe adisyon masa sipariş garson üniversite fast food restaurant cafe order bill web'
  },
  {
    id:'reminder', kind:'mobile', tr:'Hatırlatıcı', en:'Hatırlatıcı',
    aboutTr:'Android uygulamasının demosunda bir buluşma planla, hatırlatma saatini seç ve haritaya konum ekle.',
    aboutEn:'Plan a meetup, set a reminder and pin a location on the map in this Android app demo.',
    path:'/hatirlatici.html', pathEn:'/hatirlatici-en.html', img:'/rem-card.webp',
    tags:'hatırlatıcı hatirlatici hatırlatma ajanda takvim planlayıcı konum mobil uygulama android reminder calendar planner schedule mobile app'
  },
  {
    id:'kart', kind:'arcade', tr:'SHU Kart', en:'SHU Kart',
    aboutTr:'Üç turluk yarışta kutuları topla ve son virajda rakiplerini geçmek için gücünü sakla.',
    aboutEn:'Collect crates over three laps and save a power-up for a last-corner pass.',
    path:'/arcade/oyunlar.html?game=kart&lang=tr', pathEn:'/arcade/oyunlar.html?game=kart&lang=en', img:'/arcade/kart.webp',
    tags:'kart gokart yarış araba hız pist viraj güçlendirme racing race car karting speed powerups multiplayer'
  },
  {
    id:'platform', kind:'arcade', tr:'Son Platform', en:'Last Platform',
    aboutTr:'Köprüler erirken kedini bulutların üstünde tutabilir misin?',
    aboutEn:'Can your cat be the last one standing as the bridges crumble above the clouds?',
    path:'/arcade/oyunlar.html?game=platform&lang=tr', pathEn:'/arcade/oyunlar.html?game=platform&lang=en', img:'/arcade/platform.webp',
    tags:'platform kedi kediler rekabet hayatta kalma köprü düşme cats survival bridges elimination multiplayer'
  },
  {
    id:'gece', kind:'arcade', tr:'Gece Vardiyası', en:'Night Watch',
    aboutTr:'Karanlık tesiste bir arkadaşınla ya da robotunla üç röleyi onarıp çıkışa ulaş.',
    aboutEn:'Team up with a friend or a robot to fix three relays and escape the dark station.',
    path:'/arcade/oyunlar.html?game=gece&lang=tr', pathEn:'/arcade/oyunlar.html?game=gece&lang=en', img:'/arcade/gece.webp',
    tags:'vardiya vardiyası gerilim korku karanlık röle robot işbirliği ortak korkutucu suspense horror scary coop cooperative robot multiplayer'
  },
  {
    id:'kale', kind:'arcade', tr:'Kale Kuşatması', en:'Castle Siege',
    aboutTr:'Süvariyi hangi köprüye yollayacağına karar verip koçbaşını düşman kapısına ulaştır.',
    aboutEn:'Pick a bridge for your cavalry and escort the battering ram to the enemy gates.',
    path:'/arcade/oyunlar.html?game=kale&lang=tr', pathEn:'/arcade/oyunlar.html?game=kale&lang=en', img:'/arcade/kale.webp',
    tags:'kale kuşatma strateji savaş süvari koçbaşı castle siege strategy rts battle cavalry multiplayer'
  },
  {
    id:'sabotaj', kind:'arcade', tr:'Kim Sabotajcı?', en:'Hidden Saboteur',
    aboutTr:'4–8 kişilik ekibinle istasyonu onarırken aranızdaki sabotajcıyı bulmaya çalış.',
    aboutEn:'Repair the station with a crew of 4–8 while figuring out who is sabotaging it.',
    path:'/arcade/oyunlar.html?game=sabotaj&lang=tr', pathEn:'/arcade/oyunlar.html?game=sabotaj&lang=en', img:'/arcade/sabotaj.webp',
    tags:'sabotaj sabotajcı hain ekip gizem sosyal çıkarım dedektif saboteur sabotage mystery deduction impostor multiplayer'
  },
  {
    id:'kupa', kind:'arcade', tr:'Pati Kupası', en:'Paw Cup',
    aboutTr:'Tilkiyle rakunun maçında süper şutunu hazırla, son düdüğe kadar kaleni koru.',
    aboutEn:'Charge up a super shot in this fox versus raccoon match and guard your goal to the whistle.',
    path:'/arcade/oyunlar.html?game=kupa&lang=tr', pathEn:'/arcade/oyunlar.html?game=kupa&lang=en', img:'/arcade/kupa.webp',
    tags:'futbol pati kupa maç spor şut gol tilki rakun football soccer goal sports fox raccoon multiplayer'
  },
  {
    id:'tezgah', kind:'arcade', tr:'Nori Sokağı', en:'Nori Alley',
    aboutTr:'Kedilere suşi hazırla, bahşişlerle minik dükkânını büyüt.',
    aboutEn:'Serve sushi to your feline regulars and use their tips to upgrade your little shop.',
    path:'/arcade/oyunlar.html?game=tezgah&lang=tr', pathEn:'/arcade/oyunlar.html?game=tezgah&lang=en', img:'/arcade/tezgah.webp',
    tags:'nori tezgah suşi sushi kedi mutfak yemek aşçı işletme sakin cooking cats cozy relaxing shop'
  },
  {
    id:'resif', kind:'arcade', tr:'Derin Yankı', en:'Deep Echo',
    aboutTr:'Mini denizaltınla kristalleri ara ve oksijenin bitmeden fenere dön.',
    aboutEn:'Hunt for crystals in a tiny submarine and return to the lighthouse before you run out of air.',
    path:'/arcade/oyunlar.html?game=resif&lang=tr', pathEn:'/arcade/oyunlar.html?game=resif&lang=en', img:'/arcade/resif.webp',
    tags:'derin resif deniz denizaltı dalış keşif oksijen okyanus deep echo reef underwater submarine exploration ocean diving'
  },
  {
    id:'okcu', kind:'arcade', tr:'Rüzgâr Yayı', en:'Windbow',
    aboutTr:'Sisli vadide rüzgârı hesaba katıp iki tur kazanarak düelloyu al.',
    aboutEn:'Read the wind before you release your arrow and win two rounds to claim the valley.',
    path:'/arcade/oyunlar.html?game=okcu&lang=tr', pathEn:'/arcade/oyunlar.html?game=okcu&lang=en', img:'/arcade/okcu.webp',
    tags:'okçu okçuluk ok yay rüzgâr rüzgar düello nişan archery archer bow arrow aim wind duel multiplayer'
  },
  {
    id:'asfalt', kind:'arcade', tr:'Gece Vitesi', en:'Night Shift',
    aboutTr:'Sahil yolunda gün batımından şafağa kadar trafiği aş, turboyu son viraja sakla.',
    aboutEn:'Weave through coastal traffic from dusk to dawn and save a boost for the final bend.',
    path:'/arcade/oyunlar.html?game=asfalt&lang=tr', pathEn:'/arcade/oyunlar.html?game=asfalt&lang=en', img:'/arcade/asfalt.webp',
    tags:'asfalt vites araba yarış trafik hız otomobil turbo otoyol sürüş racing race driving car highway traffic speed'
  },
  {
    id:'kovan', kind:'arcade', tr:'Bal Muhafızı', en:'Honey Guard',
    aboutTr:'Her dalgada yeni bir güç seçerek eşek arılarına ve kraliçelerine karşı kovanını savun.',
    aboutEn:'Choose a new power after each wave to defend the hive from the hornet queen and her swarm.',
    path:'/arcade/oyunlar.html?game=kovan&lang=tr', pathEn:'/arcade/oyunlar.html?game=kovan&lang=en', img:'/arcade/kovan.webp',
    tags:'kovan bal arı arılar sürü hayatta kalma aksiyon survival swarm honey bee action hornet hive'
  },
  {
    id:'lonca', kind:'arcade', tr:'Kadim Lonca', en:'Elder Guild',
    aboutTr:'Kart düellosunda efsanevi yaratıklarını üç cepheye nasıl dağıtacağını sen seç.',
    aboutEn:'Play your cards to summon mythical beasts across three lanes in a duel.',
    path:'/arcade/oyunlar.html?game=lonca&lang=tr', pathEn:'/arcade/oyunlar.html?game=lonca&lang=en', img:'/arcade/lonca.webp',
    tags:'lonca kadim deste kartlar düello strateji taktik yaratık fantasy cards card deck duel strategy tactics guild multiplayer'
  },
  {
    id:'ray', kind:'arcade', tr:'Makas Ustası', en:'Switchmaster',
    aboutTr:'Makasları zamanında değiştirip buharlı trenleri çarpıştırmadan doğru gara ulaştır.',
    aboutEn:'Flip the switches to steer steam trains safely through crossings to the right stations.',
    path:'/arcade/oyunlar.html?game=ray&lang=tr', pathEn:'/arcade/oyunlar.html?game=ray&lang=en', img:'/arcade/ray.webp',
    tags:'makas gar demiryolu tren ray kavşak bulmaca railway railroad train tracks switches puzzle'
  },
  {
    id:'prizma', kind:'arcade', tr:'Prizma', en:'Prism',
    aboutTr:'30 odada aynaları çevirip ışığı kristallere ulaştırmanın yolunu bul.',
    aboutEn:'Turn mirrors to guide light to the crystals in 30 puzzle rooms.',
    path:'/arcade/oyunlar.html?game=prizma&lang=tr', pathEn:'/arcade/oyunlar.html?game=prizma&lang=en', img:'/arcade/prizma.webp',
    tags:'prizma bulmaca optik zeka zekâ mantık ayna ışık lazer sakin prism puzzle logic light mirror laser relaxing'
  },
  {
    id:'hisar', kind:'arcade', tr:'Son Hisar', en:'Last Bastion',
    aboutTr:'Dört diyarda kulelerini geliştirip büyülerinle boynuzlu devi kapıda durdur.',
    aboutEn:'Upgrade towers and cast spells across four realms to stop the horned ogre at the gate.',
    path:'/arcade/oyunlar.html?game=hisar&lang=tr', pathEn:'/arcade/oyunlar.html?game=hisar&lang=en', img:'/arcade/hisar.webp',
    tags:'hisar kule savunma strateji büyü dev tower defense defence strategy spells magic'
  },
  {
    id:'zaman-kapak', kind:'arcade', tr:'10 Saniye Sonra', en:'10 Seconds Later',
    aboutTr:'Zaman her 10 saniyede başa sararken geçmişteki kopyalarınla 12 bölümün bulmacalarını çöz.',
    aboutEn:'Time rewinds every 10 seconds, so team up with your past selves to solve 12 levels.',
    path:'/arcade/index.html?lang=tr', pathEn:'/arcade/index.html?lang=en', img:'/arcade/zaman-kapak.webp',
    tags:'10 on saniye zaman bulmaca döngü kopya geçmiş platform seconds time loop rewind puzzle clone platformer'
  },
  {
    id:'party', kind:'party', tr:'SHU Party', en:'SHU Party',
    aboutTr:'2–8 kişilik odada beş mini oyunla hafızanı ve reflekslerini arkadaşlarınla yarıştır.',
    aboutEn:'Test your timing and memory in five mini-games for 2–8 players.',
    path:'/arcade/sosyal.html?lang=tr&game=party', pathEn:'/arcade/sosyal.html?lang=en&game=party', img:'/arcade/shu.webp',
    tags:'party parti arkadaş oda lobi mini refleks hafıza çok oyunculu friends room lobby multiplayer minigames memory reflex'
  },
  {
    id:'royale', kind:'party', tr:'SHU Royale', en:'SHU Royale',
    aboutTr:'2–12 oyunculu arenada fırtına yaklaşırken kalkanını mı açarsın, hücuma mı geçersin?',
    aboutEn:'As the storm closes in on 2–12 players, will you raise a shield or attack?',
    path:'/arcade/sosyal.html?lang=tr&game=royale', pathEn:'/arcade/sosyal.html?lang=en&game=royale',
    tags:'royale arena savaş fırtına hayatta kalma kalkan battle survival storm shield multiplayer'
  },
  {
    id:'banka', kind:'party', tr:'Banka Soygunu', en:'Vault Crew',
    aboutTr:'2–4 kişilik ekibinle görevleri paylaş ve üçüncü alarmdan önce kasayı boşaltıp kaç.',
    aboutEn:'Split the jobs among 2–4 players and escape with the loot before the third alarm.',
    path:'/arcade/sosyal.html?lang=tr&game=banka', pathEn:'/arcade/sosyal.html?lang=en&game=banka',
    tags:'banka soygun kasa alarm işbirliği ekip vault crew bank heist coop cooperative team multiplayer'
  },
  {
    id:'tren', kind:'party', tr:'Son Tren', en:'Last Train',
    aboutTr:'Tek başına ya da en fazla üç arkadaşınla vagonları sekiz durak boyunca zombilerden koru.',
    aboutEn:'Defend the carriages from zombies for eight stops, solo or with up to three friends.',
    path:'/arcade/sosyal.html?lang=tr&game=tren', pathEn:'/arcade/sosyal.html?lang=en&game=tren',
    tags:'zombi vagon tren işbirliği korku ekip çevrimdışı zombie zombies train coop horror survival offline multiplayer'
  },
  {
    id:'mutfak', kind:'party', tr:'Kaos Mutfağı', en:'Kitchen Chaos',
    aboutTr:'2–4 kişilik ekibinle beş servis boyunca siparişlerin en az yüzde 75’ini yetiştirmeye çalış.',
    aboutEn:'Work in a team of 2–4 to finish at least 75% of orders over five services.',
    path:'/arcade/sosyal.html?lang=tr&game=mutfak', pathEn:'/arcade/sosyal.html?lang=en&game=mutfak',
    tags:'kaos mutfak yemek aşçı tabak sipariş servis işbirliği kitchen chaos cooking coop cooperative teamwork multiplayer'
  },
  {
    id:'koridor', kind:'party', tr:'Karanlık Koridor', en:'Dark Corridor',
    aboutTr:'Işıklar geri geldiğinde neyin değiştiğini bulup tek başına ya da arkadaşlarınla beş kapıyı aç.',
    aboutEn:'Spot what changed when the lights come back on to open five doors, alone or with up to three friends.',
    path:'/arcade/sosyal.html?lang=tr&game=koridor', pathEn:'/arcade/sosyal.html?lang=en&game=koridor',
    tags:'koridor karanlık gerilim korku fark dikkat hafıza işbirliği çevrimdışı dark corridor spooky changes memory observation coop offline multiplayer'
  }
];
function findGames(raw, previousIds = []) {
  const q = fold(raw).replace(/\bco op\b/g, 'coop').replace(/\bis birlig/g, 'isbirlig')
    .replace(/\bgo kart\b/g, 'gokart')
    .replace(/\b(shu )?kart (oyun|duel)/g, (m, shu) => shu ? m : m.replace('kart','deste'))
    .replace(/\b(on saniye|ten seconds|10 saniye|10 seconds)\b/g, '10 saniye sonra')
    .replace(/\bzaman bulmaca\w*\b/g, 'time puzzle')
    .replace(/\b(hayatta kal\w*|surviv\w*)\b/g,'survival')
    .replace(/\b(chill|relax|rahatlatici|huzurlu)\b/g, 'sakin');
  if (!q || /\b(yapiyorum|yapmak istiyorum|gelistiriyor\w*|gelistirmek istiyorum|tasarliyorum|i am building|i m making|my project)\b/.test(q)) return [];

  const games = catalog.filter(g => ['game','arcade','party'].includes(g.kind));
  const another = previousIds.length && /\b(baska\w*|bir tane daha|bir daha|daha fazla|bir oneri daha|diger\w*|another|more|others?|else)\b/.test(q);
  const available = games.filter(g => !another || !previousIds.includes(g.id));
  // Only normalized catalog strings enter these expressions. Prefer Derin Yankı over Yankı.
  const matches = word => new RegExp('\\b' + word + '(?:yi|yu|ya|ye|i|u|in|un|si|su|nin|nun|dan|den|da|de|dir|dur|li|lu|lar|ler|lari|leri|s)?\\b').test(q);
  let exact, longest = 0;
  for (const game of available) {
    for (const name of [game.tr, game.en].map(fold)) {
      if (name.length > longest && matches(name)) {
        exact = game;
        longest = name.length;
      }
    }
  }
  if (exact) return [exact];

  // Convert number words only in a player-count phrase, never "on" or "one" alone.
  const tr = 'sifir bir iki uc dort bes alti yedi sekiz dokuz on onbir oniki'.split(' ');
  const en = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
  const numbered = q.replace(/\bon (bir|iki)\b/g,'on$1').replace(/\b[a-z]+\b/g, w => {
    const n = Math.max(tr.indexOf(w), en.indexOf(w));
    return n < 0 ? w : String(n);
  });
  const size = numbered.match(/\b(\d+) *(?:kisi\w*|oyuncu\w*|players?|people|of us|arkadasiz)\b|\b(?:for|we are|we re|group of) (\d+)\b/);
  const solo = /\b(tek (?:basima|kisilik|oyunculu)|solo|alone|single player|by myself)\b/.test(q);
  const count = size ? Number(size[1] || size[2]) : solo ? 1 : null;
  const group = /\b(arkadas\w*la|arkadas\w* ile|beraber|birlikte|cok oyunculu|online|multiplayer|multi player|friends|with (?:a |my )?friend|together|coop|isbirligi)\b/.test(q);
  const ranges = {
    kart:[1,2], platform:[1,8], gece:[1,2], kale:[1,2], sabotaj:[4,8], kupa:[1,2], okcu:[1,2], lonca:[1,2],
    party:[2,8], royale:[2,12], banka:[2,4], tren:[1,4], mutfak:[2,4], koridor:[1,4]
  };

  const ignore = new Set('ok on 10 lot son cok arkadas friends multiplayer oda alarm konak ortak fark saniye seconds zaman gecmis dikkat hayatta kalma'.split(' '));
  const tags = g => [...new Set(fold(g.tags).split(' '))].filter(w => !ignore.has(w));
  const last = new Set(games.filter(g => previousIds.includes(g.id)).flatMap(tags));
  const ranked = [];
  let hasTopic = false;
  for (const g of available) {
    const [min,max] = ranges[g.id] || [1,1];
    const words = tags(g);
    const hits = words.filter(matches).length;
    if (hits) hasTopic = true;
    if (count === null ? group && max === 1 : count < min || count > max) continue;
    const related = another ? words.filter(w => last.has(w)).length : 0;
    if (!hits && !another && !group && count === null) continue;
    const room = g.kind === 'party' && (group || count > 1);
    ranked.push({g, hits, related, room});
  }
  ranked.sort((a,b) => b.hits - a.hits || b.related - a.related || b.room - a.room);
  const relevant = r => hasTopic ? r.hits : !ranked[0].related || r.related;
  return ranked.filter(relevant).slice(0,3).map(r => r.g);
}

// All navigation comes from this catalog. Chat responses can only supply plain text.
const fold = s => s.toLowerCase().replaceAll('ı','i').normalize('NFD')
  .replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const byId = id => catalog.find(x => x.id === id);

export function guide(en) {
  const t = (tr,eng) => en ? eng : tr;
  const home = t('/','/en.html');
  const arcade = '/arcade/oyunlar.html?lang='+t('tr','en');
  const room = '/arcade/sosyal.html?lang='+t('tr','en');
  const link = (label,url) => ({label,url});
  const all = link(t('16 klasiği gör','Browse 16 classics'),arcade);
  const rooms = link(t('Arkadaş odasına git','Visit the game lobby'),room);
  const contact = {label:t('İletişim formunu aç','Open contact form'),action:'contact'};
  const projects = link(t('Tüm projeler','See all projects'),home+'#projeler');
  const intro = t('Aklındaki fikri dinleyeyim. Ne yapmak istiyorsun?','I’m listening. What would you like to build?');
  const start = t('Projeni anlat','Share your idea');
  let recent = [], project = null, collecting = false;
  const draft = () => project && project.lines.length ? project.lines.join('\n\n') : '';
  const draftAction = {label:t('Taslağı gözden geçir','Review draft'),action:'draft'};

  function play(items,text) {
    const entries = items.map(x=>typeof x==='string'?byId(x):x).filter(Boolean);
    recent = entries.map(x=>x.id);
    return {text,entries,actions:entries.some(x=>x.kind==='party')?[rooms]:[all,rooms]};
  }
  function projectReply(raw,q) {
    const lines = project.lines;
    if (/^(vazgec|iptal|konuyu degistir|cancel|stop|never mind)$/.test(q)) {
      project=null;collecting=false;
      return {clearContext:true,text:t('Peki, taslağı bıraktım. Bir oyun seçelim mi?','I’ve dropped the draft. Shall we find a game?')};
    }
    if (/^(ozetle|taslak|taslagi goster|tamam|bitti|gonder|ilet|hazir|summary|summarize|done|send it|finish)$/.test(q))
      return lines.length ? {draft:true} : {text:intro};
    if (lines.length && draft().length+raw.length+2>1200) {
      return {text:t('Formda 1.200 karakterlik yer var. Son cümleni eklemeden önce taslağı biraz kısaltalım.','The form takes 1,200 characters. Shorten the draft before adding that last message.'),draft:true,unsaved:raw};
    }
    if (!project.type) {
      if (/oyun|game|platformer/.test(q)) project.type='game';
      else if (/mobil|uygulama|android|ios|\bapp\b/.test(q)) project.type='mobile';
      else if (/web|site|e ticaret|internet sayfa/.test(q)) project.type='web';
    }
    lines.push(raw);
    const first = project.type==='game'
      ? t('Oyuncunun ilk turda ne yapmasını hayal ediyorsun?','What do you picture the player doing in their first round?')
      : project.type==='web'
      ? t('Siteye gelen birinin ilk olarak ne yapabilmesini istersin?','What should a visitor be able to do first?')
      : t('Bunu kim kullanacak ve hangi işini kolaylaştıracak?','Who is it for and what would it help them do?');
    const follow = t('İlk sürümde tek bir özellik seçsen bu ne olurdu?','If you could keep just one feature in the first version, what would it be?');
    const wrap = t('Bunu da taslağına ekledim. Dilersen bir ayrıntı daha anlat ya da yazdıklarını birlikte gözden geçirelim.','I’ve added that to your draft. Tell me more, or take a look at what we have so far.');
    return {text:[first,follow][lines.length-1]||wrap,ai:true,actions:[draftAction]};
  }

  function respond(raw,action) {
    const q=fold(raw);
    const picks=()=>play(['parazit','aether','jam'],t('Hikâye için Yankı, biraz hız için Aether Leap derim. Hangisi sana daha yakın?','I’d pick Yankı for the story or Aether Leap for the rush. Which sounds more like you?'));
    if(action==='games'||action==='pages') collecting=false;
    if(action==='games') return picks();
    if(action==='pages') return {text:t('Nereye gitmek istersin?','Where would you like to go?'),
      actions:[projects,all,rooms,link(t('Stüdyo','Studio'),home+'#studyo'),contact],
      entries:[byId('menu'),byId('reminder')]};
    if(action==='project'||/^(bir |yeni bir |sana bir )?(projem|proje fikrim|oyun fikrim|fikrim|bir fikrim) var$|^(i have an idea|i have a project|projemi anlatmak istiyorum|bir proje anlatmak istiyorum|fikrimi anlatmak istiyorum)$/.test(q)){
      collecting=true;
      project ||= {lines:[]};
      return draft()?{text:t('Dinliyorum, ne ekleyelim?','I’m listening. What would you add?'),actions:[draftAction]}:{text:intro,projectIntro:true};
    }
    if(action==='draft'||(draft()&&/^(ozetle|taslak|taslagi goster|review draft|summary)$/.test(q)))
      return draft()?{draft:true}:{text:intro,actions:[{label:start,action:'project'}]};
    const wantsGame=/\b(oyun oner|oyun oyna\w*|oyunlari goster|oyunlariniz|oyunlara|recommend a game|play a game|your games)\b/.test(q)||q==='oyunlar';
    const wantsProject=/\b(projem|fikrim|yapmak istiyorum|yaptirmak|tasarliyorum|gelistiriyorum|gelistirmek istiyorum|yapiyorum|kurmak istiyorum|i m building|i want to build|my project|my idea|developing|i m making|i need a (site|website|game|app))\b/.test(q)
      ||/\b(site|sitesi|uygulama|yazilim) (lazim|istiyorum|dusunuyorum|yapacagim)\b/.test(q);
    if(wantsGame) collecting=false;
    if(wantsProject || (collecting && /\b(olsun|ekle\w*|istiyorum|icermeli|include|would like|we need|should have)\b/.test(q))){
      collecting=true;
      project ||= {lines:[]};
      return projectReply(raw,q);
    }
    if (/\b(iletisim\w*|contact|mail|eposta|e posta|ulasabilirim|talk to the studio|studyoya ulas)\b/.test(q))
      return {text:t('Stüdyoya buradan yazabilirsin. Göndermeden önce metnini düzenleyebilirsin.','Write to the studio here. You can edit your message before you send it.'),
        actions:draft()?[draftAction,contact]:[contact,link(t('İletişim bilgileri','Contact details'),home+'#iletisim')]};
    if (/\b(gizlilik|privacy|kvkk|cerez|cookies)\b/.test(q))
      return {text:t('Sohbeti üstteki sıfırlama düğmesiyle temizleyebilirsin.','Use the reset button above to clear this conversation.'),actions:[link(t('Gizlilik','Privacy'),t('/gizlilik.html','/privacy.html'))]};
    if (/\b(projeleriniz|projeleri goster|referans|portfoy|portfolio|your projects|all projects|tum projeler|projeler|projects)\b/.test(q))
      return {text:t('Stüdyo projelerinin bazılarını burada deneyebilirsin.','You can try some of the studio’s projects here.'),actions:[projects,all],entries:[byId('menu'),byId('reminder')]};
    if (/\b(tanitim film|showreel|studio film|studio reel)/.test(q))
      return {text:t('Bir Dokunuş’ta benimle stüdyoyu gezebilirsin.','Take a tour of the studio with me in the short film.'),actions:[{action:'film',label:t('Filmi izle','Watch the film')}]};
    if (/^(ana sayfa|home|anasayfa)/.test(q)) return {text:t('Başa dönelim.','Back to the start.'),actions:[link(t('Ana sayfa','Home'),home+'#ana-sayfa')]};
    if (/^(siz kimsiniz|hakk(inizda|inda)|studyo|studio|about|erashu(?! arcade)|neler yapiyorsunuz|ne yapiyorsunuz|who are you guys)/.test(q))
      return {text:t('Erashu Studio’da oyun, web ve mobil uygulama projelerini keşfedebilirsin.','Erashu Studio is home to games, websites and mobile apps.'),actions:[link(t('Stüdyoyu tanı','Meet the studio'),home+'#studyo'),projects]};
    if (collecting) return projectReply(raw,q);
    if (/\b(hatirlatici\w*|hatirlat|reminder|android|mobil uygulama|mobile app|qr|menu\w*|restoran|karekod|restaurant)\b/.test(q)) {
      const item=byId(/qr|menu|restoran|karekod|restaurant/.test(q)?'menu':'reminder');
      return {text:t('Bir göz atmak ister misin? Demoyu tarayıcından deneyebilirsin.','Want to try it? The demo runs right in your browser.'),entries:[item],actions:[projects]};
    }
    if (/\b(arcade|oyun salonu\w*|klasikler|klasik oyunlar|arkadas odasi\w*|lobi|lobby|friend rooms?)\b/.test(q))
      return {text:t('16 klasiği keşfedebilir ya da arkadaşlarınla bir oda kurup altı oyun arasında geçebilirsin.','Explore 16 classics, or set up a room with friends and switch between six games.'),actions:[all,rooms]};
    const games=findGames(raw,recent);
    if(games.length) return play(games,games.length===1?t('Bu tam sana göre olabilir.','This might be your pick.'):t('Şunlara bir bak, hangisini deneyelim?','Take a look. Which one shall we try?'));
    if (/\b(\d+\s*(kisi\w*|oyuncu\w*|players?|people|of us)|kisilik|kisiyiz|players|arkadaslarimla|multiplayer)\b/.test(q))
      return {text:t('Bu kişi sayısı ve türe uygun bir eşleşme bulamadım. Arkadaş odalarında en fazla 12 kişiyle SHU Royale oynanabiliyor.','I couldn’t match that group size and genre. SHU Royale fits up to 12 people in a friend room.'),actions:[rooms,all]};
    if (/\b(oyun\w*|oyna\w*|game\w*|play|arcade|oner\w*|ne oynasam)\b/.test(q)) return picks();
    if (/^(selam|merhaba|hey|slm|sa|hello|hi|gunaydin|iyi aksamlar|iyi gunler)( shu)?$/.test(q))
      return {text:t('Selam! Bugün oyun mu arıyorsun, yoksa aklında bir fikir mi var?','Hey! Are you here to play or do you have something in mind?'),actions:[{label:t('Oyun öner','Pick a game'),action:'games'},{label:start,action:'project'}]};
    if (/tesekkur|sag ol|sagol|thanks|thank you/.test(q)) return {text:t('Rica ederim! İyi eğlenceler.','Anytime! Have fun.')};
    if (/nasilsin|naber|how are you/.test(q)) return {text:t('Keyfim yerinde, az önce klavyenin üstünde bir tur attım. Sen nasılsın?','Pretty good! I just took a stroll across the keyboard. How are you?'),ai:true};
    if (/kimsin|nesin|ne yapabili|who are you|what can you|gercek misin/.test(q))
      return {text:t('Ben SHU, Erashu Studio’nun sanal rehberiyim. Zevkine göre bir oyun bulabilir veya fikrini bir proje taslağına çevirmene yardım edebilirim.','I’m SHU, the virtual guide at Erashu Studio. I can find you a game or help you turn an idea into a project brief.'),actions:[projects,{label:start,action:'project'}]};
    return {text:t('Biraz daha anlatır mısın? Bir oyun türü söyleyebilir ya da fikrini birlikte şekillendirebiliriz.','Tell me a little more. We can find a game by genre or sketch out your idea.'),ai:true,actions:[{label:t('Oyun bul','Find a game'),action:'games'},{label:start,action:'project'}]};
  }
  function updateDraft(value){
    if(project) project.lines=value.trim()?[value.trim()]:[];
  }
  return {respond,draft,updateDraft,type:()=>project?.type};
}
