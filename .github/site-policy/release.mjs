import fs from 'node:fs';
import { join, resolve } from 'node:path';

// Yalnızca yayımlanacak ağacı denetler. Dosya içeriğini açmaz.
const rules = [
  ['RELEASE_ENV', 'error', /^(?:\.env(?:[.-].*|rc)?|\.dev\.vars(?:\..*)?|\.netrc|\.npmrc|\.pypirc|\.git-credentials|credentials\.json|secrets?\.(?:json|ya?ml|toml))$/,
    'Yerel ortam ve kimlik bilgisi dosyalarını yayın klasöründen çıkarın.'],
  ['RELEASE_KEY', 'error', /(?:\.(?:key|pem|p12|pfx|ppk|keystore|jks|kdbx)|^id_(?:dsa|ecdsa|ed25519|rsa)(?:_sk)?|^\.ssh)$/,
    'Anahtar veya anahtar deposu olabilecek bu yolu yayın paketine eklemeyin.'],
  ['RELEASE_VCS', 'error', /^(?:\.git(?:ignore|modules|attributes|hub)?|\.svn|\.hg|\.bzr|\.gitlab(?:-ci\.yml)?)$/,
    'Sürüm kontrolü ve otomasyon dosyalarını yayın paketinden çıkarın.'],
  ['RELEASE_BACKUP', 'error', /(?:~$|\.(?:bak|backup|old|orig|rej|save|sw[op]|tmp|temp|sql|dump|sqlite3?|db|log)(?:\.|$)|(?:^|[._-])(?:backups?|dumps?)(?:[._-]|$))/,
    'Yedekleri, veritabanlarını, günlükleri ve geçici dosyaları yayın dışında tutun.'],
  ['RELEASE_ARCHIVE', 'error', /\.(?:zip|tar|tgz|gz|bz2|xz|rar|7z|zst|war|jar)$/,
    'Arşivi paket dışında tutun. İndirme amacıyla sunulacaksa içeriğini ayrıca onaylayın.'],
  ['RELEASE_CONFIG', 'error', /^(?:\.idea|\.vscode|\.aws|\.wrangler|\.openai|\.codex|\.agents|\.htaccess|\.htpasswd|node_modules|package(?:-lock)?\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|composer\.(?:json|lock)|dockerfile(?:\..*)?|(?:docker-)?compose(?:\..*)?\.ya?ml|wrangler\.(?:jsonc?|toml)|web\.config|nginx\.conf|agents\.md|tsconfig(?:\..*)?\.json|(?:vite|webpack|next|eslint)\.config\.[cm]?[jt]s)$/,
    'Proje ve sunucu yönetim dosyalarını herkese açık yayın ağacından ayırın.'],
  ['RELEASE_MAP', 'warn', /\.map$/,
    'Kaynak haritasının herkese açık olması gerektiğini doğrulayın.'],
  ['RELEASE_HIDDEN', 'warn', /^\.(?!well-known$)/,
    'Gizli dosya veya dizinin yayında gerekli olduğunu doğrulayın.'],
];

/** @returns {Array<{id:string, level:'error'|'warn', file:string, detail:string}>} */
export function checkRelease(root, {repository = false} = {}) {
  const findings = [];
  const report = (id, level, file, detail) => findings.push({id, level, file, detail});
  const invalidRoot = () => [{
    id: 'RELEASE_ROOT', level: 'error', file: '.',
    detail: 'Yayın klasörünü okunabilir bir dizin olarak belirtin.',
  }];
  if (typeof root !== 'string' || !root.trim()) return invalidRoot();
  const pending = [{path: resolve(root), file: '.', name: ''}];
  while (pending.length) {
    const {path, file, name} = pending.pop();
    try {
      const stat = fs.lstatSync(path);
      if (stat.isSymbolicLink()) {
        report('RELEASE_LINK', 'error', file, 'Sembolik bağlantıyı kaldırın. Hedefi denetlenmedi.');
        continue;
      }
      if (!name && !stat.isDirectory()) return invalidRoot();
      if (!stat.isFile() && !stat.isDirectory()) {
        report('RELEASE_SPECIAL', 'error', file, 'Paket yalnızca normal dosya ve dizin içermelidir.');
        continue;
      }
      if (repository && (file === '.git' || file === '.github') && stat.isDirectory()) continue;
      const normalized = name.toLowerCase().replace(/[. ]+$/, '');
      const rule = rules.find(([, , pattern]) => pattern.test(normalized));
      if (rule) {
        const [id, level, , detail] = rule;
        report(id, level, file, detail);
        if (level === 'error') continue;
      }
      if (stat.isDirectory()) {
        for (const child of fs.readdirSync(path).sort().reverse()) {
          const safeName = child.replace(/[\x00-\x1f\x7f-\x9f\u2028\u2029\u202a-\u202e\u2066-\u2069]/gu, '�');
          pending.push({path: join(path, child), file: name ? file + '/' + safeName : safeName, name: child});
        }
      }
    } catch {
      report('RELEASE_ACCESS', 'error', file, 'Yol okunamadığı için paket denetimi tamamlanamadı.');
    }
  }
  return findings;
}
