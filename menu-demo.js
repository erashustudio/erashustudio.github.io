(() => {
  'use strict';

  // This walkthrough has no server connection and keeps only item counts in memory.
  const get = s => document.querySelector(s);
  const filmLink = get('.teaser');
  const modal = get('dialog');
  const film = modal.querySelector('video');
  if (typeof modal.showModal === 'function') {
    filmLink.setAttribute('aria-haspopup', 'dialog');
    filmLink.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      modal.showModal();
      film.play().catch(() => { /* native controls remain available */ });
    });
    modal.querySelector('button').addEventListener('click', () => modal.close());
    modal.addEventListener('click', event => {
      if (event.target !== modal) return;
      const { top, left, right, bottom } = modal.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) modal.close();
    });
    modal.addEventListener('close', () => {
      film.pause();
      film.currentTime = 0;
      filmLink.focus({ preventScroll: true });
    });
  }

  const en = document.documentElement.lang === 'en';
  const demo = get('#demo');
  const device = get('.device');
  const heading = get('.screen-head h3');
  const primary = get('.primary');
  const back = get('.back');
  const total = get('#total');
  const counter = get('#announcement');
  const steps = [...document.querySelectorAll('.journey li')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const bill = get('#receipt');
  const items = [...document.querySelectorAll('.dishes li')].map(row => ({
    row,
    name: row.querySelector('strong').textContent,
    price: Number(row.dataset.price),
    initial: Number(row.dataset.quantity),
    controls: [...row.querySelectorAll('button')],
    value: row.querySelector('.qty')
  }));

  let stage;
  let guest;
  let counts;
  const currency = amount => en ? '₺' + amount : amount + ' ₺';
  const describe = (i, n) => n + ' × ' + items[i].name;
  function update() {
    let sum = 0;
    items.forEach(({ row, value, controls, name, price }, index) => {
      const n = counts[index];
      sum += n * price;
      value.textContent = n;
      row.hidden = stage === 'team' && !guest[index];
      row.classList.toggle('selected', n > 0);
      controls[0].disabled = n === 0;
      controls[1].disabled = n === 9;
      if (stage === 'team' || stage === 'guest' || !n) return;
      const line = document.createElement('li');
      const amount = document.createElement('strong');
      amount.textContent = currency(n * price);
      line.append(describe(index, n), amount);
      bill.append(line);
    });
    total.textContent = currency(sum);
    primary.disabled = !sum;
  }

  function show(next, initial = false) {
    stage = next;
    device.dataset.stage = stage;
    const guestView = stage === 'guest';
    const service = stage === 'team';
    const index = guestView ? 0 : service ? 1 : 2;
    steps.forEach((step, i) => {
      if (i === index) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    heading.textContent = heading.dataset[stage];
    primary.querySelector('span').textContent = primary.dataset[stage];
    get('#hint-guest').hidden = !guestView;
    get('#hint-team').hidden = !service;
    get('#summary').hidden = !service;
    get('.dishes').hidden = !guestView && !service;
    get('#check').hidden = guestView || service;
    get('.paid').hidden = stage !== 'done';
    back.hidden = !service;
    counter.textContent = '';
    bill.replaceChildren();
    update();
    if (initial) return;
    heading.focus({ preventScroll: true });
    const rect = device.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      device.scrollIntoView({ block: 'start', behavior: reduce.matches ? 'instant' : 'smooth' });
    }
    if (!reduce.matches && typeof device.animate === 'function') {
      device.animate([{ transform: 'translateY(6px)', opacity: .85 }, { transform: 'translateY(0)', opacity: 1 }], { duration: 240, easing: 'ease-out' });
    }
  }

  function reset(initial = false) {
    counts = items.map(item => item.initial);
    guest = null;
    get('#request').textContent = '';
    show('guest', initial);
  }

  items.forEach(({ controls, name }, i) => {
    controls.forEach(button => button.addEventListener('click', () => {
      counts[i] = Math.max(0, Math.min(9, counts[i] + Number(button.dataset.change)));
      update();
      counter.textContent = name + ' × ' + counts[i] + (en ? '. Total ' : '. Toplam ') + total.textContent;
      if (button.disabled) controls.find(b => !b.disabled).focus({ preventScroll: true });
    }));
  });
  primary.addEventListener('click', () => {
    switch (stage) {
      case 'guest':
        guest = counts.slice();
        get('#request').textContent = guest.map((n,i) => n && describe(i,n)).filter(Boolean).join(', ');
        show('team');
        break;
      case 'team': show('bill'); break;
      case 'bill': show('done'); break;
      case 'done': reset(); break;
    }
  });
  back.addEventListener('click', () => {
    counts = guest.slice();
    show('guest');
  });
  get('#restart').addEventListener('click', () => reset());
  reset(true);
  demo.hidden = false;
  get('.try').hidden = false;
  if (location.hash === '#demo') demo.scrollIntoView();
})();
