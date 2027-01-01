// Run offline with node --test .github/site-policy/shu.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';

const root=new URL('../../',import.meta.url);
const source=readFileSync(new URL('shu-guide.js',root),'utf8');
const {guide,catalog}=await import('data:text/javascript;base64,'+
  Buffer.from(source+'\nexport {catalog};').toString('base64'));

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
