(() => {
  'use strict';
  const supported = isSecureContext && 'serviceWorker' in navigator && location.protocol !== 'file:';

  const root = document.documentElement;
  const footer = document.querySelector('#library footer');
  const mount = document.querySelector('[data-pwa]') || (footer && document.createElement('span'));
  let cached = false;
  let promptEvent;
  let installed = !!navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const t = (tr, en) => root.lang === 'en' ? en : tr;
  const install = document.createElement('button');
  const full = document.createElement('button');
  const status = document.createElement('span');
  const notice = document.createElement('p');

  function update() {
    root.toggleAttribute('data-ea-offline', !navigator.onLine);
    if (!mount) return;
    install.hidden = installed || !supported;
    install.title = t('Ana ekrana ekle', 'Add to home screen');
    install.setAttribute('aria-label', install.title);
    install.lastChild.textContent = t('Uygulamayı yükle', 'Install app');
    full.hidden = !root.requestFullscreen || document.fullscreenEnabled === false;
    full.title = document.fullscreenElement ?
      t('Tam ekrandan çık', 'Exit fullscreen') : t('Tam ekran', 'Fullscreen');
    full.setAttribute('aria-label', full.title);
    full.setAttribute('aria-pressed', String(!!document.fullscreenElement));
    status.textContent = !navigator.onLine ? t('Çevrimdışı', 'Offline')
      : cached ? t('Çevrimdışı oyuna hazır', 'Offline play ready') : '';
    status.title = t('Tek kişilik oyunlar çevrimdışı çalışır. Odalar ve eşitleme internet gerektirir.',
      'Solo games work offline. Rooms and syncing require an internet connection.');
    notice.hidden = navigator.onLine;
    notice.textContent = !navigator.onLine ?
      t('Çevrimdışısın. Tek kişilik oyunlara devam edebilirsin. Odalar ve eşitleme için internete bağlan.',
        'You’re offline. Keep playing solo games or reconnect to use rooms and sync progress.') : '';
  }

  function explain(message) {
    const dialog = document.createElement('dialog');
    const copy = document.createElement('p');
    const close = document.createElement('button');
    dialog.className = 'ea-install';
    dialog.setAttribute('aria-label', t('Erashu Arcade uygulaması', 'Erashu Arcade app'));
    copy.textContent = message;
    close.type = 'button';
    close.textContent = t('Tamam', 'OK');
    close.onclick = () => dialog.close();
    dialog.addEventListener('close', () => dialog.remove(), {once: true});
    dialog.append(copy, close);
    document.body.append(dialog);
    dialog.showModal();
  }

  if (mount) {
    const button = (node, path) => {
      node.type = 'button';
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      const shape = document.createElementNS(ns, 'path');
      shape.setAttribute('d', path);
      svg.append(shape);
      node.append(svg);
    };
    button(install, 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5');
    install.append(document.createElement('span'));
    button(full, 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5');
    status.setAttribute('role', 'status');
    status.className = 'ea-offline-ready';
    notice.setAttribute('role', 'status');
    notice.className = 'ea-offline-note';
    document.querySelector('#library main')?.prepend(notice);
    mount.setAttribute('data-pwa', '');
    mount.append(status, install, full);
    if (!mount.isConnected) footer.append(mount);

    window.addEventListener('beforeinstallprompt', event => {
      event.preventDefault();
      promptEvent = event;
    });
    window.addEventListener('appinstalled', () => {
      installed = true;
      promptEvent = null;
      update();
    });
    install.onclick = async () => {
      if (promptEvent) {
        const event = promptEvent;
        promptEvent = null;
        try {
          await event.prompt();
          if ((await event.userChoice).outcome === 'accepted') installed = true;
          update();
          return;
        } catch { /* The native prompt expired. Fall back to the browser menu. */ }
      }
      const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      explain(apple ? t('Safari’de Paylaş menüsünden “Ana Ekrana Ekle”yi seç. Ardından Ekle’ye dokun.',
        'In Safari, open Share, choose “Add to Home Screen”, then tap Add.') :
        t('Tarayıcının menüsünde “Uygulamayı yükle” veya “Ana ekrana ekle”yi seç. Seçenek görünmüyorsa sayfayı güncel bir tarayıcıda aç.',
          'Choose “Install app” or “Add to Home screen” from your browser menu. If neither is available, open this page in a supported browser.'));
    };
    full.onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await root.requestFullscreen();
      } catch {
        explain(t('Bu pencerede tam ekran kullanılamıyor. Arcade’i ana ekrandan açabilirsin.',
          'Fullscreen is unavailable in this window. Try launching Arcade from the home screen.'));
      }
    };
    document.addEventListener('fullscreenchange', update);
    new MutationObserver(update).observe(root, {attributes: true, attributeFilter: ['lang']});
  }
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  update();

  function announce(ok) {
    cached = ok === true;
    root.dataset.eaCache = cached ? 'ready' : 'unavailable';
    update();
    window.dispatchEvent(new Event('arcade-cache'));
  }
  function check(worker) {
    if (!worker) return announce(false);
    const channel = new MessageChannel();
    const timer = setTimeout(() => { channel.port1.close(); announce(false); }, 6000);
    channel.port1.onmessage = event => {
      clearTimeout(timer);
      channel.port1.close();
      announce(event.data);
    };
    worker.postMessage('arcade:ready', [channel.port2]);
  }
  async function register() {
    if (!supported) return announce(false);
    try {
      const sw = navigator.serviceWorker;
      if (navigator.onLine) await sw.register('./sw.js?v=20', {scope: './', updateViaCache: 'none'});
      const reg = await sw.getRegistration('./');
      if (!reg) return announce(false);
      if (reg.waiting || reg.active) return check(reg.active);
      const limit = new Promise(resolve => setTimeout(resolve, 25000));
      check((await Promise.race([sw.ready, limit]))?.active);
    } catch {
      // Storage limits, private browsing and a missing network should never block play.
      announce(false);
    }
  }
  window.addEventListener('online', () => { if (!cached) register(); });
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, {once: true});
})();
