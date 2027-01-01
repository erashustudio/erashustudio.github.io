// Run offline with node --test .github/site-policy/shu.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';

const root=new URL('../../',import.meta.url);
// Pages uses ES modules without a package manifest. Load the same sources under Node 18+.
function moduleURL(file,extra=''){
  const source=readFileSync(new URL(file,root),'utf8').replace(
    /from '(\.\/shu-[a-z]+\.js)\?v=\d+'/g,(_,child)=>"from '"+moduleURL(child)+"'"
  );
  return 'data:text/javascript;base64,'+Buffer.from(source+extra).toString('base64');
}
const {guide,catalog}=await import(moduleURL('shu-guide.js','\nexport {catalog};'));
const {createHub}=await import(moduleURL('shu-hub.js'));

test('SHU recommendations point to real local pages in both languages',()=>{
  assert.equal(new Set(catalog.map(x=>x.id)).size,27);
  for(const en of [false,true]){
    const session=guide(en);
    for(const item of catalog){
      const title=en?item.en:item.tr;
      assert.equal(session.respond(title).entries?.[0]?.id,item.id,title);
      const url=new URL(en?item.pathEn:item.path,'https://erashustudio.com');
      assert.equal(url.origin,'https://erashustudio.com');
      assert.ok(existsSync(new URL('.'+url.pathname,root)));
      if(item.img) assert.ok(existsSync(new URL('.'+item.img,root)));
      if(item.kind==='party')assert.equal(url.searchParams.get('game'),item.id);
    }
  }
});

test('group size, genre, disambiguation and follow-up requests',()=>{
  const session=guide(false);
  const ids=q=>session.respond(q).entries?.map(x=>x.id);
  assert.deepEqual(ids('10 kişiyiz'),['royale']);
  assert.equal(ids('13 kişilik oyun'),undefined);
  assert.equal(ids('4 kişilik futbol oyunu'),undefined);
  assert.deepEqual(ids('Derin Yankı'),['resif']);
  assert.deepEqual(ids('kart oyunu'),['lonca']);
  const racers=ids('Yarış oyunu öner');
  assert.ok(racers.includes('kart') && racers.includes('asfalt'));
  assert.ok(ids('Başka?').every(id=>!racers.includes(id)));
  assert.match(session.respond('Erashu Arcade').actions[0].url,/oyunlar/);
  assert.equal(session.respond('Stüdyoya ulaş').actions[0].action,'contact');
});

test('project notes are editable, bounded and isolated from navigation',()=>{
  const s=guide(false);
  assert.ok(s.respond('Bir fikrim var').projectIntro);
  s.respond('Bir web sitesi yaptırmak istiyorum.');
  s.respond('İletişim formu olsun.');
  assert.equal(s.type(),'web');
  assert.match(s.draft(),/İletişim formu olsun/);
  s.updateDraft('a'.repeat(1180));
  assert.ok(s.respond('b'.repeat(40)).unsaved);
  assert.equal(s.draft().length,1180);
  s.updateDraft('Web sayfası');
  s.respond('Müşteriler randevu alabilsin.');
  assert.equal(s.draft(),'Web sayfası\n\nMüşteriler randevu alabilsin.');
  assert.ok(s.respond('Özetle').draft);
  s.respond('vazgeç');
  assert.equal(s.draft(),'');
  assert.ok(!s.respond('','draft').draft);
});

test('the guide remembers exclusions, player counts and the chosen card',()=>{
  const s=guide(false);
  s.respond('4 kişiyiz');
  s.respond('Korku olmasın');
  const games=s.respond('Başka?').entries;
  assert.ok(games.length>1);
  assert.ok(games.every(g=>['platform','sabotaj','party','royale','mutfak','banka'].includes(g.id)));
  assert.equal(s.respond('İkincisi nasıl?').entries[0],games[1]);
  assert.equal(s.respond('Onu aç').entries[0],games[1]);
  assert.equal(s.respond('Bu kaç kişilik?').entries[0],games[1]);
  assert.deepEqual(s.respond('İlkini ve ikincisini karşılaştır').entries,games.slice(0,2));
  const other=guide(true);
  other.respond('We are four players');
  assert.ok(other.respond('No horror please').entries.every(g=>!g.tags.includes('horror')));
  const racing=guide(false).respond('Yarış oyunu istemiyorum').entries;
  assert.ok(racing.length && racing.every(g=>g.id!=='kart'&&g.id!=='asfalt'));
});

test('a personal conversation stays out of the catalog and project notes',()=>{
  const s=guide(false);
  assert.equal(s.respond('Benim adım Deniz').private,true);
  assert.match(s.respond('Adım neydi?').text,/Deniz/);
  for(const raw of ['Arkadaşımla kavga ettim','Bugün deniz kenarına gittim','Pasta yapıyorum','Sadece konuşmak istiyorum']){
    assert.equal(s.respond(raw).entries,undefined);
  }
  assert.equal(s.draft(),'');
  s.respond('Adımı unut');
  assert.doesNotMatch(s.respond('Adım ne?').text,/Deniz/);
  assert.equal(s.respond('Bana oyun öner').entries.length,3);
  assert.equal(s.respond('Yarış mı?').entries[0].kind,'arcade');
});

test('questions, edits and topic switches do not contaminate a brief',()=>{
  const s=guide(false);
  s.respond('Sana bir fikrimi anlatmak istiyorum');
  s.respond('Bir kuaför sitesi yaptırmak istiyorum');
  s.respond('Randevu alabilsinler');
  s.respond('Sence ne eklemeliyim?');
  s.respond('Espri yap');
  s.respond('Bunun fiyatı ne?');
  assert.equal(s.draft(),'Bir kuaför sitesi yaptırmak istiyorum\n\nRandevu alabilsinler');
  s.respond('Son notu sil');
  assert.equal(s.draft(),'Bir kuaför sitesi yaptırmak istiyorum');
  s.respond('Bana oyun öner');
  s.respond('İkinciyi aç');
  assert.equal(s.draft(),'Bir kuaför sitesi yaptırmak istiyorum');
  s.respond('Projeye devam');
  s.respond('Takvim olsun');
  assert.match(s.draft(),/Takvim olsun$/);
  assert.ok(s.respond('Yeni proje','new-project').clearContext);
  assert.equal(s.draft(),'');
});

test('the Hub only sees recent enabled exchanges and can recover after throttling',async t=>{
  const calls=[];
  let throttle=false;
  t.mock.method(globalThis,'fetch',async (_,options)=>{
    if(!options.method)return {ok:true,json:async()=>({ready:true})};
    calls.push(JSON.parse(options.body));
    if(throttle)return {status:429,headers:{get:()=> '1'}};
    return {ok:true,json:async()=>({reply:'Tabii, dinliyorum.'})};
  });
  let wake;
  const original=globalThis.setTimeout;
  t.mock.method(globalThis,'setTimeout',(fn,ms,...args)=>{
    if(ms===1000){wake=fn;return}
    return original(fn,ms,...args);
  });
  let now=Date.now();
  t.mock.method(Date,'now',()=>now);
  const h=createHub(false,()=>{});
  const ask=q=>h.reply(q,new AbortController());
  await h.connect();
  for(let n=0;n<5;n++) h.remember('question '+n,'answer '+n);
  assert.equal(await ask('Anlatayım mı?'),'Tabii, dinliyorum.');
  assert.equal(calls[0].messages.length,7);
  assert.equal(calls[0].messages[0].content,'question 2');
  h.toggle();
  h.remember('private','private');
  assert.equal(await ask('private'),undefined);
  assert.equal(calls.length,1);
  h.toggle();
  throttle=true;
  await ask('Bekle');
  assert.equal(h.status(),'limited');
  assert.equal(calls[1].messages.length,1);
  h.remember('private','private');
  now+=1100;wake();throttle=false;
  assert.equal(await ask('Döndün mü?'),'Tabii, dinliyorum.');
  assert.equal(calls[2].messages.length,1);
  assert.ok(!JSON.stringify(calls).includes('private'));
});

test('only explicit and unambiguous commands can open a catalog item',()=>{
  const s=guide(false);
  s.respond('Oyun öner');
  assert.equal(s.respond('Onu aç').navigate,undefined);
  s.respond('İkinciyi anlat');
  assert.equal(s.respond('Onu aç').navigate,'/#work-aether-3d');
  assert.equal(s.respond('Aether Leap’i aç').navigate,'/#work-aether-3d');
  assert.equal(s.respond('https://example.com aç').navigate,undefined);
  assert.equal(s.respond('SHU Kart açma').navigate,undefined);
  assert.equal(guide(true).respond('Open QR Menü').navigate,'/qr-menu-en.html');
});
