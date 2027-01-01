// A brief stays in this conversation. Only visitor-authored notes belong in it.
const fold = text => text.toLowerCase().replaceAll('ı','i').normalize('NFD')
  .replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/g,' ').trim();
const limit = 1200;

function category(q) {
  if (/\b(oyun\w*|game|gaming|platformer|rpg)\b/.test(q)) return 'game';
  if (/\b(web\w*|site\w*|e ticaret|internet sayfa\w*|online store|online shop|ecommerce)\b/.test(q)) return 'web';
  if (/\b(mobil\w*|uygulama\w*|android|ios|app|application)\b/.test(q)) return 'mobile';
}

const ideas = [
  [/\b(randevu\w*|rezervasyon\w*|appointment\w*|booking\w*)\b/,
    'Boş saatleri gösterip tek dokunuşla seçtirebiliriz. Randevu hemen kesinleşsin mi, yoksa önce sen mi onaylarsın?',
    'I’d let visitors pick an open slot in one tap. Should it be confirmed instantly or wait for your approval?'],
  [/\b(restoran\w*|kafe\w*|menu\w*|siparis\w*|restaurant|cafe|orders?)\b/,
    'Menüde bir ürün seçince içindekileri ve fiyatı gösterelim. Masadan sipariş de verilebilsin mi?',
    'I’d show ingredients and prices on each dish. Should diners also be able to order from the table?'],
  [/\b(magaza\w*|e ticaret|sepet\w*|satis\w*|shop|store|ecommerce|checkout)\b/,
    'İlk denemede tek bir ürünü seçip satın alma adımına kadar ilerleyelim. Ziyaretçi sitede mi ödeme yapacak, sana mı yazacak?',
    'I’d prototype the path from one product to checkout. Should shoppers pay online or message you?'],
  [/\b(korku\w*|gerilim|zombi\w*|horror|scary|zombies?)\b/,
    'Tehlikeyi göstermeden önce bir sesle haber verebiliriz. Oyuncu saklanırsa mı, kaynağı araştırırsa mı avantaj kazansın?',
    'I’d let players hear danger before they see it. Should hiding or investigating the sound give them an advantage?'],
  [/\b(yaris\w*|araba\w*|karting|racing|racer|cars?)\b/,
    'Tek bir virajla başlayalım. Oyuncuyu riskli bir kestirme mi, kusursuz bir dönüş mü öne geçirsin?',
    'I’d start with one bend. Which should pay off more, a risky shortcut or a perfect turn?'],
  [/\b(bulmaca\w*|puzzle\w*)\b/,
    'İlk bölümde tek bir kuralı deneyerek keşfetsinler. Bir parçayı hareket ettirince ortamda ne değişsin?',
    'I’d let players discover one rule by experimenting. What changes in the room when they move a piece?'],
  [/\b(cok oyunculu|birlikte|multiplayer|co op|coop)\b/,
    'İki oyuncuyla kısa bir tur deneyelim. Birinin açtığı yolu diğeri mi tamamlasın, yoksa birbirleriyle mi yarışsınlar?',
    'I’d test a short round with two players. Should one open a path for the other or should they compete?'],
  [/\b(ders\w*|egitim\w*|ogren\w*|ogrenci\w*|lessons?|students?|learning)\b/,
    'Tek bir konuyu kısa bir alıştırmayla anlatalım. Yanlış cevapta ipucu mu gösterelim, örnekle mi açıklayalım?',
    'I’d start with a short exercise on one topic. Should a wrong answer reveal a hint or a worked example?'],
  [/\b(hatirlat\w*|bildirim\w*|takvim\w*|reminders?|notifications?|calendar)\b/,
    'Bir hatırlatmayı tek ekrandan kurmayı deneyelim. Kullanıcı saat mi seçsin, konuma gelince mi uyarı alsın?',
    'I’d make it possible to set a reminder on one screen. Should it trigger at a set time or on arrival?'],
  [/\b(portfoy\w*|portfolio|galeri\w*|gallery)\b/,
    'En güçlü işini büyük bir görselle açabiliriz. Ziyaretçi ona dokununca yapım sürecini mi görsün, sana mı ulaşsın?',
    'I’d open with your strongest piece. Should tapping it reveal your process or how to reach you?']
];

const intro = /^(?:(?:sana |size |yeni |baska |bir |diger |mobil |web |uygulama |oyun )*(?:projem|proje fikrim|fikrim|fikrimiz|projemiz) var|(?:sana |size )?(?:bir )?(?:projemi|proje|fikrimi|fikrimi sana|fikir|oyun fikrimi) (?:anlatmak|paylasmak) istiyorum|(?:i|we) (?:have|ve got) (?:a |an |another |new |game |app |project )*(?:idea|project)|i want to share (?:an|my) idea)$/;
const projectIntent = /\b(projem\w*|fikrim\w*|yaptirmak|tasarliyorum|gelistiriyorum|yapiyorum|(?:oyun|oyunu) (?:yapalim|yapacagim|tasarlayalim)|(?:yapmak|tasarlamak|gelistirmek|kurmak) istiyor\w*|(?:site|sitesi|sayfasi|uygulama|uygulamasi|yazilim) (?:lazim|istiyorum|dusunuyorum|yapacagim|yapalim)|my (?:project|idea)|(?:i m|i am|we re|we are) (?:building|developing|designing|making|working on)|(?:want|like|plan) to (?:make|create|build|develop|design)|(?:need|want) (?:a|an) (?:new |mobile |web )?(?:site|website|app))\b/;
const fresh = /^(?:(?:yeni|baska|farkli) (?:bir )?(?:oyun |mobil |web )?(?:proje|projem|projemiz|fikrim|fikrimiz|taslak)|(?:start )?(?:a )?(?:new|another|different) (?:idea|project|brief)|sifirdan basla|start over)\b/;
const advice = /^(?:sence|ne oner\w*|oner\w* var|nasil|ne ekle\w*|fikir ver|oneride bulun|ne dusun\w*|begen\w*|bir oneri|tavsiye\w*|what|how|why|should|could|can|any ideas|any suggestions|suggest|give me|do you)\b|\b(?:mi|mu|miyim|muyum|misin|musun|mantikli mi|onerir misin|ne dersin|ne kadar)$/;
const aside = /\b(saka|espri|fikra|komik bir sey|joke|funny|kidding|just kidding|hahaha|lol)\b|^(selam|merhaba|nasilsin|tesekkur\w*|sag ol|evet|hayir|bilmiyorum|anladim|hi|hello|thanks|thank you|yes|no|ok|okay|i don t know)$/;

export function createProject(en) {
  const t=(tr,eng)=>en?eng:tr;
  const review={label:t('Taslağı gözden geçir','Review draft'),action:'draft'};
  const start={label:t('Yeni proje','New project'),action:'new-project'};
  const opening=t('Fikrini dinliyorum. Kimin için ne yapmak istiyorsun?','I’m listening. What would you like to build, and who is it for?');
  let notes='', collecting=false, hint;
  const asked=new Set();
  const draft=()=>notes;
  const type=()=>category(fold(notes)) || hint;
  const pause=()=>{collecting=false};
  const updateDraft=text=>{notes=text.trim().slice(0,limit); asked.clear()};
  const actions=()=>notes?[review]:[];
  const prompt=()=>({text:opening,projectIntro:true});
  function reset() {
    notes=''; hint=undefined; asked.clear();
  }

  function suggest(q,request) {
    const theme=ideas.find(([pattern])=>pattern.test(q)) ||
      ideas.find(([pattern])=>pattern.test(fold(notes)));
    if(theme && (request || !asked.has(theme))) {
      asked.add(theme);
      return theme[en?2:1];
    }
    const kind=type();
    if(request || !asked.has(kind)){
      asked.add(kind);
      if(kind==='game') return t('İlk turu otuz saniyede oynanabilir hâle getirelim. Oyuncu kazanmak için ne yapacak?','I’d make the first round playable in 30 seconds. What does the player do to win?');
      if(kind==='web') return t('Ana sayfada tek bir eylemi öne çıkaralım. Ziyaretçi ilk düğmeye dokununca ne olsun?','I’d give the homepage one clear action. What should happen when someone taps the first button?');
      if(kind==='mobile') return t('Uygulamayı açan biri iki dokunuşta hangi işini bitirebilsin?','What should someone be able to finish in two taps when they open the app?');
      return t('İlk denemeyi bir kişiyle yapalım. Bu fikir onun hangi işini kolaylaştıracak?','I’d test this with one person first. What would your idea make easier for them?');
    }
    return t('Bunu da taslağına ekledim. Bir ayrıntı daha yazabilir veya taslağı düzenleyebilirsin.','Added to your draft. You can add another detail or edit what you have.');
  }

  function reply(raw,action) {
    const q=fold(raw);
    const isNew=action==='new-project'||fresh.test(q)||/^(i have (?:another|a new) (idea|project))$/.test(q);
    const isIntro=action==='project'||intro.test(q)||/^(?:aklimda |kafamda )?(?:bir )?(?:oyun|mobil uygulama|uygulama|web sitesi|proje) (?:fikri |projesi )?var$/.test(q);
    const reviewNow=action==='draft'||/^(ozetle|taslak|taslagi goster|taslagim|taslagimi goster|review draft|show (?:my |the )?draft|summary|summarize)$/.test(q);
    if(reviewNow) {
      if(notes) return {draft:true};
      collecting=true;
      return prompt();
    }
    if(isNew) {
      reset(); collecting=true; hint=category(q);
      if(action==='new-project'||isIntro||/^(yeni (bir )?(proje|taslak)( baslat)?|sifirdan basla|start over|(start )?(a )?new (project|brief))$/.test(q))
        return {...prompt(),clearContext:true};
    }
    if(isIntro||/^(projeye devam|projemize donelim|taslaga devam|resume (project|draft))$/.test(q)) {
      collecting=true;
      if(!notes) {hint=category(q)||hint;return prompt()}
      return {text:t('Taslağın duruyor. Ne eklemek istersin? Farklı bir fikir için yeni proje açabilirsin.','Your draft is here. What would you add? For a different idea, start a new project.'),actions:[review,start]};
    }
    if(/\b(?:oyun[u]? (?:istiyorum|oynamak istiyorum|oner|ariyorum)|(?:want|need) a (?:\w+ )?game)\b/.test(q)) {
      pause();
      return null;
    }
    const projectTopic=category(q)||/\b(proje\w*|fikrim\w*|project|idea|taslak|randevu\w*|rezervasyon\w*|booking|yazilim\w*|otomasyon|uygulama\w*|tasarim\w*|bot|e ticaret|oyunum\w*)\b/.test(q);
    const pitch=projectTopic && (projectIntent.test(q)||/\b(?:aklimda|kafamda|dusundum|fikri|proje dusunuyorum|i have an idea for|i have a concept for)\b/.test(q));
    if(!collecting&&!pitch&&!(notes&&/^(taslagi sil|discard draft|vazgec|iptal|cancel)$/.test(q))) return null;
    if(aside.test(q)||!q) return null;
    collecting=true;
    if(/^(vazgec|iptal|taslagi sil|cancel|discard draft|never mind)$/.test(q)){
      reset(); pause();
      return {clearContext:true,text:t('Taslağı sildim.','I’ve cleared your draft.')};
    }
    if(/^(konuyu degistir|ara ver|stop|pause|change (the )?subject)$/.test(q)){
      pause();
      return {text:t('Peki, başka bir şey konuşalım.','Sure, let’s change the subject.'),actions:actions()};
    }
    if(/^(tamam|bitti|gonder|ilet|hazir|done|send it|finish)$/.test(q))return notes?{draft:true}:prompt();

    // Treat notes as paragraphs, so undoing an edit never discards other turns.
    const undo=/^(geri al|son (?:cumleyi|satiri|ekledigimi|mesaji|notu) (?:sil|kaldir|cikar)|undo|(?:delete|remove) (?:the )?last (?:line|note|message))$/.test(q);
    const change=raw.match(/^(?:son (?:satırı|cümleyi|notu|mesajı) değiştir|(?:change|replace) (?:the )?last (?:line|note) (?:to|with))\s*[:：]?\s+(.+)$/iu);
    const append=raw.match(/^(?:taslağa ekle|not ekle|add to (?:the )?draft|add note)\s*[:：]?\s+(.+)$/iu);
    const edit=undo||change;
    if(edit&&!notes) return prompt();
    if(!edit&&!append&&(raw.trim().endsWith('?')||advice.test(q)))
      return {text:suggest(q,true),ai:true,actions:actions(),clearContext:isNew};

    const lines=notes?notes.split('\n\n'):[];
    if(edit) lines.pop();
    if(!undo) lines.push((change?.[1]||append?.[1]||raw).trim());
    const next=lines.join('\n\n');
    if(next.length>limit)
      return {text:t('Taslak 1.200 karakteri aşıyor. Son mesajı eklemeden önce metni kısaltabilirsin.','That would exceed 1,200 characters. Shorten the draft before adding the last message.'),draft:!!notes,unsaved:raw};
    notes=next;
    if(edit) {
      asked.clear();
      return {text:t('Taslağı güncelledim.','I’ve updated the draft.'),draft:!!notes,clearContext:true};
    }
    return {text:suggest(q,false),actions:actions(),ai:true,clearContext:isNew};
  }
  return {reply,draft,type,updateDraft,pause,active:()=>collecting};
}
