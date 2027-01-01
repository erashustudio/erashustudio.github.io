import {createGames} from './shu-games.js?v=3';
import {createProject} from './shu-project.js?v=3';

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

const fold = s => s.toLowerCase().replaceAll('ı','i').normalize('NFD')
  .replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const byId = id => catalog.find(x=>x.id===id);
const brand = /^(?:(?:hey|selam|merhaba|hi|hello|sayin) )?shu /;
const gameRequest = /\b(oyun oner\w*|oyun oyna\w*|oyunlari\w*|ne oyn\w*|oyunlara|recommend a game|play a game|your games|show me games|birlikte oyn\w*|oyun bul\w*)\b/;
const notGames = /\b(oyun (?:onerme\w*|istemiyorum|istemem|oynamak istemiyorum|olmasin)|oyundan bahsetme|sadece sohbet|muhabbet edelim|sohbet edelim|konusalim|just (?:talk|chat)|no games|don t (?:suggest|want) games)\b/;
const contactRequest = /\b(iletisim\w*|ulasabilirim|eposta|e posta|mail adres\w*|contact|talk to the studio|studyoya ulas\w*|size ulas\w*|teklif al\w*)\b/;
const projectAction = new Set(['project','new-project','draft']);

function smallTalk(en) {
  const t=(tr,eng)=>en?eng:tr;
  let name='', greeted=false, chatting=false;
  return (raw,q)=>{
    if (/^(?:benim )?(?:adimi|ismimi) unut$|^forget my name$/.test(q)) {
      name='';
      return {clearContext:true,text:t('Tamam, bundan sonra adını kullanmayacağım.','Okay, I won’t use your name anymore.')};
    }
    if (/\b(adim ne\w*|ismim ne\w*|adimi hatirliyor musun|adimi unuttun mu|adimi biliyor musun|what (?:was|is) my name|what s my name|remember my name)\b/.test(q))
      return {private:true,text:name?t('Adın '+name+'.','Your name is '+name+'.'):t('Henüz adını bilmiyorum. Sana nasıl hitap edeyim?','I don’t know yet. What should I call you?')};
    // Keep names in the current guide instance. A name like Deniz is not a genre.
    const match=raw.trim().match(/^(?:(?:merhaba|selam|hi|hello|hey)[\s,!]+)?(?:(?:benim\s+)?(?:ad[ıi]m|ismim)|my name is)\s+([\p{L}]{2,26})[!. ]*$/iu)
      ||raw.trim().match(/^(?:bana|call me)\s+([\p{L}]{2,26})\s+(?:de|diye hitap et)[!. ]*$/iu)
      ||raw.trim().match(/^call me\s+([\p{L}]{2,26})[!. ]*$/iu)
      ||raw.trim().match(/^(?:merhaba|selam|hi|hello|hey)[\s,!]+(?:ben|i am|i['’]m)\s+([\p{L}]{2,26})[.! ]*$/iu)
      ||raw.trim().match(/^(?:[Bb]en|[Ii] am|[Ii]['’]m)\s+(\p{Lu}\p{L}{1,25})[.! ]*$/u);
    if(match && !/^(iyi\w*|kotu\w*|mutlu\w*|yorgun\w*|happy|fine|tired|sad|ok|bored|alone|solo|kim|ne|nedir|olur)$/.test(fold(match[1]))){
      name=match[1].slice(0,1).toLocaleUpperCase(en?'en':'tr')+match[1].slice(1);
      return {private:true,text:t('Memnun oldum '+name+'! Bugün neler yapıyorsun?','Nice to meet you, '+name+'! How’s your day going?')};
    }
    if (/^(selam\w*|merhaba+|meraba|hey|slm|sa|s a|hello|hi|gunaydin|iyi aksamlar|iyi gunler)( shu)?$/.test(q)){
      const who=name?' '+name:'';
      const text=greeted?t('Buradayım'+who+', seni dinliyorum.','Still here'+who+'. I’m listening.'):
        t('Selam'+who+'! Bugün nasıl gidiyor?','Hey'+who+'! How’s your day going?');
      greeted=true;
      return {text,private:!!name};
    }
    if (/^(?:sen |senin )?(kimsin|nesin|adin ne|adin neydi|ismin ne|gercek misin|insan misin|yapay zeka misin|who are you|what s your name|are you real|are you human)$/.test(q))
      return {text:t('Ben SHU, Erashu Studio’nun sanal rehberiyim. Klavyenin üstünde duran kırmızı arkadaş benim.','I’m SHU, the virtual guide at Erashu Studio. I’m the little red one on the keyboard.')};
    if (/^(?:selam |merhaba |ben de iyiyim |iyiyim |hey )?(?:sen |shu )?(?:nasilsin\w*|naberr*|nbr|napion|napiyon|ne haber|nasil gidiyor|how are you|what s up)(?: shu| sen)?$/.test(q)){
      const again=chatting;
      chatting=true;
      return {text:again?t('İyiyim, sağ ol. Senin gündeminde neler var?','Doing well, thanks. What’s on your mind?'):
        t('İyiyim, klavyenin üstünde takılıyorum. Sen nasılsın?','Doing well, hanging out on the keyboard. How about you?')};
    }
    if (/^(?:ben de |ben )?(?:cok )?(?:iyi|iyiyim|iyim|iyiyiz|fena degil|guzel|harika|i m good|great|good|doing well|fine)(?: sag ol| tesekkurler| thanks)?$/.test(q))
      return {text:t('Sevindim! Bugün seni en çok ne keyiflendirdi?','Glad to hear it! What was the best part of your day?')};
    if (/^(?:cok )?(?:tesekkur\w*(?: ederim)?|sag ol\w*|sagol\w*|eyv\w*|thanks|thank you)(?: shu)?$/.test(q))
      return {text:t('Rica ederim!','You’re welcome!')};
    if (/^(gorusuruz|hosca kal|bay bay|bye|goodbye|see you)$/.test(q))
      return {text:t('Görüşürüz, yine uğra!','See you next time!')};
    if (/^(?:shu )?(?:sohbet|muhabbet|konusalim|sadece sohbet|sohbet edelim|let s chat|just chat)$/.test(q))
      return {text:t('Olur, dinliyorum. Bugün aklında en çok ne var?','Sure, I’m listening. What’s on your mind today?')};
    if ((notGames.test(q)&&!/\b(korku|yaris|savas|futbol|bulmaca|strateji|horror|racing)\b/.test(q))||/\b(moralim|canim sikkin|uzgunum|yalnizim|dertles\w*|icimi dok\w*|kotu hissediyorum|i feel|feeling down|just listen)\b/.test(q))
      return {ai:true,text:t('Buradayım. İstersen seni dinleyebilirim.','I’m here. I can just listen if you like.')};
    if (/^(?:sen )?(?:malsin|salak\w*|aptal\w*|anlamiyorsun|anlamadin|beni anlamadin|hic anlamadin|yanlis anladin|you got it wrong|you misunderstood|you re dumb)$/.test(q))
      return {ai:true,text:t('Seni yanlış anlamış olabilirim. Hangi kısmı kaçırdım?','I may have misunderstood. What did I miss?')};
  };
}

export function guide(en) {
  const t=(tr,eng)=>en?eng:tr;
  const home=t('/','/en.html');
  const link=(label,url)=>({label,url});
  const all=link(t('16 klasiği gör','Browse 16 classics'),'/arcade/oyunlar.html?lang='+t('tr','en'));
  const rooms=link(t('Arkadaş odasına git','Visit the game lobby'),'/arcade/sosyal.html?lang='+t('tr','en'));
  const contact={label:t('İletişim formunu aç','Open contact form'),action:'contact'};
  const projects=link(t('Tüm projeler','See all projects'),home+'#projeler');
  const studio=link(t('Stüdyoyu tanı','Meet the studio'),home+'#studyo');
  const explore={label:t('Oyun bul','Find a game'),action:'games'};
  const start={label:t('Projeni anlat','Share your idea'),action:'project'};
  const project=createProject(en);
  const chat=smallTalk(en);
  const games=createGames(catalog,en);
  let lastPage, riddle=false;
  function page(text,actions,entries=[]){
    project.pause();
    lastPage=entries.length===1?entries[0]:null;
    return {text,actions,entries};
  }
  function recommend(raw,action){
    const result=games(raw,action);
    if(!result)return;
    project.pause();
    lastPage=null;
    const {askAI,...data}=result;
    return {...data,ai:!!askAI,actions:result.entries?.some(x=>x.kind==='party')?[rooms]:[all,rooms]};
  }
  function software(item){
    const text=item.id==='menu'
      ? t('Masadaki QR kodla menüyü açıp garsona not bırakıyorsun. Servis ekibi notu kontrol edip ürünleri adisyona ekliyor.',
        'Guests scan a code at their table and leave a note for the server. Staff review it and add items to the bill.')
      : t('Derslerini, buluşmalarını ve alışkanlıklarını tek bir zaman çizelgesinde görüyorsun. Android pilot sürümüne de buradan ulaşabilirsin.',
        'Classes, meetups and habits share one timeline. The Android pilot is available from the project page.');
    return page(text,[link(t('Demoyu aç','Try the demo'),(en?item.pathEn:item.path)+'#demo')],[item]);
  }
  function route(raw,action) {
    const q=fold(raw).replace(brand,'');
    if(projectAction.has(action))return project.reply(raw,action);
    if(action==='games')return recommend(raw,action);
    if(action==='pages'||/^(?:siteyi gezdir|neler yapabiliyorsun|ne yapabilirsin|yardim|show me around|help|what can you do)$/.test(q))
      return page(t('Buradan bir demo seçebilir, oyunlara geçebilir ya da bana fikrini anlatabilirsin.','Try a demo, browse games or tell me about your idea.'),
        [projects,all,rooms,studio,contact,start],[byId('menu'),byId('reminder')]);
    if(riddle){
      riddle=false;
      if(/\b(cukur|delik|hole|kuyu)\b/.test(q))return {text:t('Bildin! Toprağı aldıkça çukur büyür.','Exactly! The more you dig out, the bigger the hole.')};
      if(/^(ipucu|hint|bir ipucu|yardim)$/.test(q)){
        riddle=true;
        return {text:t('Bir kürek düşün.','Imagine you have a shovel.')};
      }
      if(/^(ne|bilmem|cevap|cevabi ne|bilmiyorum|pes|what|i give up|i don t know)$/.test(q))
        return {text:t('Çukur! İçinden toprak aldıkça büyür.','A hole! The more soil you take out, the bigger it gets.')};
    }
    const casual=chat(raw,q);
    if(casual){
      if(notGames.test(q))project.pause();
      return casual;
    }
    if (/\b(benimle|seninle)\b.*\b(oynar misin|oynayalim mi|oynayabilir miyiz)\b|\b(play with me|play with you)\b/.test(q))
    {
      project.pause();riddle=true;
      return {text:t('Bir oyun odasına katılamıyorum ama burada bilmece oynayabiliriz. Ne kadar çok alırsan o kadar büyüyen şey nedir?', 'I can’t join a game room, but we can try a riddle here. What gets bigger the more you take away?')};
    }
    if (/\b(kim kurdu|kurucusu kim|sahibi kim|kime ait|who founded|who owns)\b/.test(q) && /\b(erashu|studyo\w*|studio)\b/.test(q))
      return page(t('Stüdyo sayfasında kurucunun adı yazmıyor. İstersen doğrudan stüdyoya sorabilirsin.','The studio page doesn’t name a founder. You can ask the studio directly.'),[studio,contact]);
    if(gameRequest.test(q)||/^(oyunlar|oyun|games|arcade oyunlari)$/.test(q)){
      const result=recommend(raw);
      if(result)return result;
    }
    const asksForSite=/\b(goster\w*|ac|git\w*|gotur\w*|yonlendir\w*|gec\w*|ulas\w*|sayfa\w*|nerede|nerden|nereden|formunu|open|show me|take me|where|how do i contact)\b/.test(q);
    const projectFeature=/\b(olsun|ozelligi|tasarliyorum|yapmak|ekle\w*|yapiyorum|yaptirmak|gelistir\w*|icermeli|include|should have|making|building)\b/.test(q);
    if(!projectFeature&&/\b(sosyal medya|instagram|tiktok|youtube|github|social media)\b/.test(q) &&
       (!project.active()||asksForSite) && !/\b(benim|kendi|ben|my|api|kanalim|hesabim)\b/.test(q))
      return page(t('Erashu Studio’yu bu hesaplardan takip edebilirsin.','Here are Erashu Studio’s official profiles.'),
        [link('Instagram','https://www.instagram.com/erashustudio/'),link('YouTube','https://www.youtube.com/@erashustudio'),link('TikTok','https://www.tiktok.com/@erashu.studio'),link('GitHub','https://github.com/erashustudio')]);
    if (!projectFeature && (asksForSite||!project.active()||/^(iletisim|contact|gizlilik|privacy|projeler|projects|studyo|studio|arcade)$/.test(q))){
      if(contactRequest.test(q))
        return page(t('info@erashustudio.com adresine yazabilir veya iletişim formunu kullanabilirsin.','Email info@erashustudio.com or use the contact form.'),
          [...(project.draft()?[{label:t('Taslağımı aç','Review draft'),action:'draft'}]:[]),contact,link(t('İletişim bilgileri','Contact details'),home+'#iletisim')]);
      if (/\b(gizlilik|privacy|kvkk|cerez|cookies)\b/.test(q))
        return page(t('Sohbeti üstteki sıfırlama düğmesiyle temizleyebilirsin.','Use the reset button above to clear the conversation.'),[link(t('Gizlilik','Privacy'),t('/gizlilik.html#shu','/privacy.html#shu'))]);
      if (/\b(projeler\w*|referans\w*|portfoy\w*|portfolio|your projects|all projects|projects)\b/.test(q))
        return page(t('Projeleri doğrudan tarayıcında deneyebilirsin.','You can try these projects in your browser.'),[projects,explore],[byId('menu'),byId('reminder')]);
      if (/\b(tanitim film|showreel|studio film|studio reel|bir dokunus)/.test(q))
        return page(t('Bir Dokunuş’ta benimle stüdyoyu gezebilirsin.','Take a tour of the studio in our short film.'),[{action:'film',label:t('Filmi izle','Watch the film')}]);
      if (/\b(ana sayfa\w*|home page|anasayfa\w*)\b/.test(q)||q==='home')
        return page(t('Başa dönelim.','Back to the start.'),[link(t('Ana sayfa','Home'),home+'#ana-sayfa')]);
      if (/^(?:beni )?(?:erashu )?(arcade|oyun salonu\w*|klasikler|klasik oyunlar|arkadas odasi\w*|lobi\w*|lobby|friend rooms?)$/.test(q) ||
          (asksForSite && /\b(arcade|arkadas odasi\w*|lobi\w*|lobby|oyun salonu\w*)\b/.test(q)))
        return page(t('16 klasiği keşfet veya arkadaşlarınla bir oda kur. Aynı odada altı oyun arasında geçiş yapabilirsin.','Explore 16 classics, or switch between six games in one room with friends.'),
          /oda|lob/.test(q)?[rooms,all]:[all,rooms]);
      if (/^(siz kimsiniz|hakk(inizda|inda)|studyo|studio|about|erashu studio|neler yapiyorsunuz|ne yapiyorsunuz|who are you guys)\b/.test(q)||/^(erashu|erashu nedir|what is erashu)$/.test(q)||(asksForSite&&/\b(studyo\w*|studio)\b/.test(q)))
        return page(t('Erashu Studio kişisel bir portföy. Burada Unreal Engine ile geliştirilen oyunları, web projelerini ve mobil uygulamaları deneyebilirsin.',
          'Erashu Studio is a personal portfolio featuring Unreal Engine games, web projects and mobile apps.'),[studio,projects,explore]);
    }
    if (/\b(fiyat\w*|teklif|kac tl|butce\w*|kac para|kac gunde|price|budget|how much)\b/.test(q)&&
        (raw.includes('?')||/\b(nedir|ne|kac|soru|price|how much|ne kadar|kac para|kac tl|kac gunde)\b/.test(q)))
      return {text:t('Kesin fiyat veya süre veremem. Projenin kapsamını netleştirip stüdyoya sorabiliriz.','I can’t quote a price or deadline. We can outline the scope for the studio.'),actions:project.draft()?[{label:t('Taslağımı aç','Review draft'),action:'draft'},contact]:[start,contact]};
    const note=project.reply(raw);
    if(note){lastPage=null;return note}
    if ((asksForSite&&/\b(uygulama\w*|app)\b/.test(q))||/\b(hatirlatici\w*|reminder|android uygulama\w*|mobil uygulama\w*|mobile app|qr|karekod\w*|restoran menu\w*|restaurant menu)\b/.test(q))
      return software(byId(/qr|menu|karekod/.test(q)?'menu':'reminder'));
    if(lastPage && /^(?:peki )?(?:(?:bu|o|bunu|onu|it) )?(ne ise yar\w*|nasil calis\w*|ne yapiyor|ac|demoyu ac|open it|how does it work|what does it do)\b/.test(q))
      return page(lastPage.id==='menu'
        ? t('Demoda bir ürün seç, masaya not yaz ve servis ekranına geç. Notu adisyona nasıl eklediğini orada görebilirsin.',
          'In the demo, choose an item, write a table note and switch to the staff view to put it on the bill.')
        : t('Demoda “Plan ekle”ye dokun. Saati, konumu ve hatırlatma zamanını seçip kaydedebilirsin.',
          'Choose “Add plan” in the demo. Pick a time, location and reminder, then save.'),
        [link(t('Demoyu aç','Try the demo'),(en?lastPage.pathEn:lastPage.path)+'#demo')],[lastPage]);
    const game=recommend(raw);
    if(game)return game;
    return {ai:true,text:t('Biraz daha açar mısın? Neyi merak ettiğini anlamak istiyorum.','Could you tell me a little more about what you have in mind?')};
  }
  // Only explicit commands with a unique, catalog-backed destination can navigate.
  let choices=[];
  function respond(raw,action){
    const q=fold(raw);
    if(!action){
      const pointer=/^(?:lutfen )?(?:onu ac|bunu ac|oyunu ac|ac|open it|play it|open this one)$/.test(q);
      const ordinal=['ilkini ac|birinciyi ac|open (?:the )?first(?: one)?','ikinciyi ac|ikincisini ac|open (?:the )?second(?: one)?','ucuncuyu ac|ucuncusunu ac|open (?:the )?third(?: one)?']
        .findIndex(s=>new RegExp('^(?:'+s+')$').test(q));
      let item;
      if(choices.length&&(pointer||ordinal>=0)){
        item=pointer ? (choices.length===1?choices[0]:null) : choices[ordinal];
        if(!item)return {text:t('Hangisini açayım?','Which one should I open?'),
          actions:choices.map(c=>link(en?c.en:c.tr,en?c.pathEn:c.path))};
      }else{
        const named=q.match(/^(?:lutfen )?(.+?) (?:ac|oyna|sayfasini ac)$|^(?:please )?(?:open|play) (.+)$/);
        if(named){
          const name=(named[1]||named[2]).replace(/ (yi|yu|i|u)$/,'');
          item=catalog.find(c=>[fold(c.tr),fold(c.en)].includes(name));
        }
      }
      if(item){
        project.pause();
        choices=[item];
        const title=en?item.en:item.tr;
        const target=en?item.pathEn:item.path;
        return {navigate:target,text:t('Seçtiğin oyun veya proje hazır.','Your selection is ready.'),
          entries:[item],actions:[link(title+t(' · Aç',' · Open'),target)]};
      }
    }
    const result=route(raw,action);
    choices=result.entries||[];
    return result;
  }
  return {respond,draft:project.draft,type:project.type,updateDraft:project.updateDraft};
}
