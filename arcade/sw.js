/* Increment the release on any change to the offline shell. Do not take over a
   running match on update. The previous worker lives until its last tab closes. */
'use strict';
const prefix = 'erashu-arcade:';
const edition = 'arcade-21';
const release = prefix + edition;
const scope = self.registration.scope;
const absolute = path => new URL(path, scope).href;
self.addEventListener('notificationclick', event => {
  if (event.notification.tag !== 'arcade-invite') return;
  event.notification.close();
  event.waitUntil((async () => {
    const target = absolute('sosyal.html');
    const tabs = await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const tab = tabs.find(client => client.url.split(/[?#]/,1)[0] === target);
    if (tab) return tab.focus();
    return self.clients.openWindow(target);
  })());
});
const games = [
  'kart', 'platform', 'gece', 'kale', 'sabotaj', 'asfalt', 'kupa', 'tezgah',
  'resif', 'okcu', 'kovan', 'lonca', 'ray', 'prizma', 'hisar'
];
const pages = new Set(['oyunlar.html', 'index.html', 'sosyal.html'].map(absolute));
const shell = new Set([
  ...pages, 'arcade.webmanifest', 'icon.svg', 'arcade-180.png', 'arcade-192.png',
  'arcade-512.png', 'pwa.css', 'pwa.js', 'salon.css', 'salon.js', 'oyuncu.js',
  'kariyer.css', 'kariyer.js', 'odalar.js', 'arcade.css', 'engine.js', 'scene.js',
  'audio.js', 'title.js', 'game.js', 'basla.js', 'cihaz.js', 'sosyal.js', 'sosyal.css', 'games.js', 'games.css',
  'zaman.webp', 'shu.webp', 'scenes.webp', 'shu-rozet.svg',
  'klasik.js', ...games.map(game => game + '.js')
].map(absolute));
// No crawling. Store posters only as they are seen and never cache music, statistics,
// room traffic, API results, user-provided URLs or arbitrary same-origin assets.
const artwork = new Set([
  ...games.map(game => game + '.webp'), 'zaman-kapak.webp', '../media-Inter.woff2'
].map(absolute));

async function publicAsset(url, cacheMode = 'no-cache') {
  // The edge may serve an older unversioned file for hours. Pin shell
  // downloads to this release, using only the worker's own version.
  // Keep canonical cache keys for offline links and old launch URLs.
  const source = shell.has(url) ? url + '?v=' + edition : url;
  const response = await fetch(source, {
    credentials: 'omit', redirect: 'error', mode: 'same-origin', referrerPolicy: 'no-referrer',
    cache: cacheMode
  });
  const type = response.headers.get('content-type') || '';
  if (response.status !== 200 || response.redirected ||
      /private|no-store/i.test(response.headers.get('cache-control') || '') ||
      /cookie|authorization|\*/i.test(response.headers.get('vary') || '') ||
      pages.has(url) !== /^text\/html/i.test(type) ||
      (url.endsWith('.js') && !/javascript|ecmascript/i.test(type)) ||
      (url.endsWith('.css') && !/^text\/css/i.test(type)) ||
      (url.endsWith('.webp') && !/^image\/webp/i.test(type))) {
    throw new Error('Uncacheable Arcade asset');
  }
  return response;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(release);
    // Avoid queueing the entire collection ahead of the user's other requests.
    const pending = [...shell];
    const load = async () => {
      while (pending.length) {
        const url = pending.shift();
        await cache.put(url, await publicAsset(url));
      }
    };
    await Promise.all(Array.from({length: 4}, load));
    // Pick up the gallery images from the first, uncontrolled page. Never make a
    // network request here. An unsupported cache mode is safe to ignore.
    await Promise.all([...artwork].map(async url => {
      try { await cache.put(url, await publicAsset(url, 'only-if-cached')); }
      catch { /* A poster not yet viewed remains optional. */ }
    }));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== release)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Report the active version only. A waiting worker's partial cache is not a
// guarantee that this tab can reopen offline.
self.addEventListener('message', event => {
  if (event.data !== 'arcade:ready' || !event.ports?.[0]) return;
  const reply = ok => event.ports[0].postMessage(ok);
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(release);
      const keys = new Set((await cache.keys()).map(request => request.url));
      reply([...shell].every(path => keys.has(path)));
    } catch { reply(false); }
  })());
});

async function serve(url, request) {
  const cache = await caches.open(release);
  const hit = await cache.match(url);
  if (hit) return hit;
  if (shell.has(url)) {
    // Recover a browser-evicted public resource when it is next used.
    // Never write a personalized request or an error page to the offline shell.
    const response = await publicAsset(url);
    await cache.put(url, response.clone()).catch(() => {});
    return response;
  }
  try {
    const response = await publicAsset(url);
    await cache.put(url, response.clone()).catch(() => {});
    return response;
  } catch {
    if (url.endsWith('.webp')) {
      return await cache.match(absolute('arcade-192.png')) || Response.error();
    }
    return Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('authorization') ||
      request.headers.has('range') || request.cache === 'no-store') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const key = url.href.split(/[?#]/, 1)[0];
  const path = key === scope ? absolute('index.html') : key;
  if (!shell.has(path) && !artwork.has(path)) return;
  // Navigation state stays in the address bar. User-specific query strings
  // never become cache keys, nor are they passed to the warm-up requests.
  if (url.search && !pages.has(path) && !/^\?v=[a-z\d._-]{1,32}$/i.test(url.search)) return;
  event.respondWith(serve(path, request));
});
