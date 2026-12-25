(() => {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const gallery = document.querySelector('.gallery');
  const peeks = [];
  const visible = new Set();
  let active, enterTimer, animation, url;

  function createPeek(host) {
    const peek = document.createElement('span');
    peek.className = 'shu-peek';
    peek.setAttribute('aria-hidden', 'true');
    const image = new Image(352, 210);
    image.alt = '';
    image.decoding = 'async';
    image.fetchPriority = 'low';
    image.src = 'peek.webp';
    peek.append(image);
    host.append(peek);
    // When two sections fit on a tall screen, give the lower ledge priority.
    peeks.unshift(peek);
    return peek;
  }

  // Share one download. A fresh local URL restarts the single glance on each visit.
  function canAnimate() {
    return !reduce.matches && !navigator.connection?.saveData;
  }
  function loadAnimation() {
    return animation ??= fetch('peek-look.webp', {priority: 'low'})
      .then(response => response.ok ? response.blob() : null)
      .catch(() => null);
  }
  function reset() {
    clearTimeout(enterTimer);
    if (url) {
      active.querySelector('img').src = 'peek.webp';
      URL.revokeObjectURL(url);
      url = null;
    }
  }
  function update() {
    const next = !document.hidden && !document.querySelector('dialog[open]')
      ? peeks.find(peek => visible.has(peek)) : null;
    if (active === next) return;
    reset();
    active?.classList.remove('up');
    active = next;
    if (!next) return;
    next.classList.add('up');
    if (!canAnimate()) return;
    loadAnimation();
    enterTimer = setTimeout(async () => {
      const data = await loadAnimation();
      if (!data || active !== next || !canAnimate() || url) return;
      url = URL.createObjectURL(data);
      next.querySelector('img').src = url;
    }, 700);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .65) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    update();
  }, {threshold: .65, rootMargin: '-72px 0px 0px'});

  if (gallery) {
    const desktop = matchMedia('(min-width: 1000px)');
    const cardPeek = createPeek(gallery);
    function placeOnCard() {
      const cards = gallery.querySelectorAll('.project:not([hidden])');
      const card = desktop.matches && cards.length > 1 ? cards[1] : cards[0];
      if (!card || card === cardPeek.parentElement) return;
      visible.delete(cardPeek);
      update();
      observer.unobserve(cardPeek);
      card.append(cardPeek);
      observer.observe(cardPeek);
    }
    placeOnCard();
    desktop.addEventListener('change', placeOnCard);
    new MutationObserver(placeOnCard).observe(gallery, {
      subtree: true, attributeFilter: ['hidden']
    });
  }
  document.querySelectorAll('.studio, .contact, .talk, .cta').forEach(host => {
    observer.observe(createPeek(host));
  });
  const dialogs = new MutationObserver(update);
  document.querySelectorAll('dialog').forEach(dialog =>
    dialogs.observe(dialog, {attributeFilter: ['open']}));
  document.addEventListener('visibilitychange', update);
  reduce.addEventListener('change', () => { if (reduce.matches) reset() });
})();
