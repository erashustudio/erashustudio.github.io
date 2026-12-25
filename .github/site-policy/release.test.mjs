import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs, { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkRelease } from './release.mjs';

function fixture(t, files = []) {
  const root = mkdtempSync(join(tmpdir(), 'release-test-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  for (const file of files) {
    const path = join(root, file);
    mkdirSync(dirname(path), {recursive: true});
    writeFileSync(path, 'SENTETIK_TEST_VERISI');
  }
  return root;
}

test('Normal dosyalar ve barındırma kuralları kabul edilir', t => {
  const root = fixture(t, ['index.html', 'admin.html', 'images/key.svg', 'img/map.png',
    'bundle.js', 'robots.txt', 'sitemap.xml', '_headers', '_redirects', '.well-known/security.txt']);
  assert.deepEqual(checkRelease(root), []);
});

test('Engellenen dosyalarda yalnızca göreli ad, kural ve güvenli açıklama döner', t => {
  const samples = {
    '.env': 'RELEASE_ENV', '.DEV.vars': 'RELEASE_ENV', 'foo/.env.local': 'RELEASE_ENV',
    '.npmrc': 'RELEASE_ENV', '.git/config': 'RELEASE_VCS', '.github/workflows/test.yml': 'RELEASE_VCS',
    'assets/ID_ED25519': 'RELEASE_KEY', 'keys/app.PeM': 'RELEASE_KEY', 'Cert.pfx': 'RELEASE_KEY',
    'data/old.sqlite3': 'RELEASE_BACKUP', 'cache/dump.sql.gz': 'RELEASE_BACKUP',
    'index.html~': 'RELEASE_BACKUP', 'nested/app.js.bak': 'RELEASE_BACKUP',
    'downloads/project.ZIP': 'RELEASE_ARCHIVE', 'data/test.tar.xz': 'RELEASE_ARCHIVE',
    '.htpasswd': 'RELEASE_CONFIG', 'wrangler.jsonc': 'RELEASE_CONFIG',
    'node_modules/private/index.js': 'RELEASE_CONFIG', 'package-lock.json': 'RELEASE_CONFIG',
  };
  const root = fixture(t, Object.keys(samples));
  const results = checkRelease(root);
  assert.equal(results.length, Object.keys(samples).length);
  for (const [path, id] of Object.entries(samples)) {
    const file = path.replace(/^(\.git|\.github|node_modules)\/.*/, '$1');
    const result = results.find(r => r.file === file);
    assert.equal(result?.id, id, file);
    assert.equal(result.level, 'error');
    assert.ok(result.detail.length > 0);
  }
  assert.equal(JSON.stringify(results).includes('SENTETIK_TEST_VERISI'), false);
  assert.equal(JSON.stringify(results).includes(JSON.stringify(root).slice(1, -1)), false);
  assert.deepEqual(results, checkRelease(root));
});

test('Uyarı verilen gizli klasörün içindeki dosyalar da değerlendirilir', t => {
  const root = fixture(t, ['.cache/app.js.MAP', '.cache/sub/test.key']);
  assert.deepEqual(checkRelease(root).map(r => [r.file, r.id, r.level]), [
    ['.cache', 'RELEASE_HIDDEN', 'warn'], ['.cache/app.js.MAP', 'RELEASE_MAP', 'warn'],
    ['.cache/sub/test.key', 'RELEASE_KEY', 'error'],
  ]);
});

test('Bağlantılar ve kök bağlantısı takip edilmez', t => {
  const root = fixture(t);
  const target = fixture(t, ['outside.key']);
  const link = join(root, 'reference');
  try {
    symlinkSync(target, link, process.platform === 'win32' ? 'junction' : 'dir');
  } catch (err) {
    if (!['EPERM', 'EACCES', 'ENOTSUP'].includes(err.code)) throw err;
    t.diagnostic('Bağlantı oluşturmaya izin verilmedi. lstatSync için sentetik bağlantı kullanılıyor.');
    mkdirSync(link);
    writeFileSync(join(link, 'outside.key'), '');
    const originalStat = fs.lstatSync;
    t.mock.method(fs, 'lstatSync', (path, ...args) =>
      path === link ? {isSymbolicLink: () => true} : originalStat(path, ...args));
  }
  for (const [dir, file] of [[root, 'reference'], [link, '.']]) {
    assert.deepEqual(checkRelease(dir).map(r => [r.id, r.level, r.file]), [['RELEASE_LINK', 'error', file]]);
  }
});

test('Eksik veya geçersiz yayın klasörü başarıyla sonuçlanmaz', t => {
  const root = fixture(t, ['index.html']);
  for (const dir of [undefined, '', '   ', join(root, 'missing'), join(root, 'index.html')]) {
    const [result] = checkRelease(dir);
    assert.equal(result.level, 'error');
    assert.equal(result.file, '.');
    assert.equal(result.detail.includes(root), false);
  }
});

test('Depo modunda yalnızca kök Git ve GitHub yönetim dizinleri ayrılır', t => {
  const root = fixture(t, ['.git/HEAD', '.github/workflows/ok.yml', 'nested/.git/HEAD']);
  const findings = checkRelease(root, {repository: true});
  assert.deepEqual(findings.map(f => f.file), ['nested/.git']);
});
