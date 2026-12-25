(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const tr = document.documentElement.lang === 'tr';
  const text = (turkish, english) => tr ? turkish : english;

  // Let the link open the MP4 directly if native dialogs are unavailable.
  const film = byId('film');
  const video = film.querySelector('video');
  const watch = byId('watch');
  if (film.showModal) {
    watch.setAttribute('aria-haspopup', 'dialog');
    watch.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      event.preventDefault();
      film.showModal();
      video.currentTime = 0;
      video.play().catch(() => { /* Native controls are available if autoplay is blocked. */ });
    });
    byId('close').addEventListener('click', () => film.close());
    film.addEventListener('click', event => {
      const bounds = film.getBoundingClientRect();
      if (event.target === film && (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom)) film.close();
    });
    film.addEventListener('close', () => video.pause());
    window.addEventListener('pagehide', () => video.pause());
  }

  // This example mirrors the app's daily track. Its sample data lives in memory only.
  const phone = byId('phone');
  const preset = byId('preset');
  const hour = byId('hour');
  const advance = byId('advance');
  const add = byId('add');
  const tasks = byId('tasks');
  const mode = byId('mode');
  const defaults = {book:[1200,5], study:[1080,15], meet:[1110,10]};
  const clock = minutes => [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2,'0')).join(':');
  const date = new Intl.DateTimeFormat(text('tr-TR','en-GB'), {weekday:'long', day:'numeric', month:'long'});
  byId('date').textContent = date.format(new Date());
  for (let i = 0; i < 1440; i += 30) hour.add(new Option(clock(i), String(i)));
  let entries, example;

  function render() {
    const complete = entries.filter(item => item.done).length;
    byId('summary').textContent = text(
      entries.length + ' plan · ' + complete + ' tamamlandı',
      entries.length + ' plans · ' + complete + ' complete'
    );
    phone.style.setProperty('--percent', (100 * complete / entries.length) + '%');
    add.classList.toggle('editing', !!example);
    add.textContent = example ? text('Planı düzenle','Edit plan') : text('Plan ekle','Add plan');
    const next = example && !example.done ? example : entries.find(item => !item.done);
    byId('next-label').textContent = next ? text('Bildirim önizlemesi','Alert preview') : text('Bugün','Today');
    if (!next) {
      byId('alert').textContent = text('Tüm planlar tamamlandı.','All plans complete.');
    } else {
      const minutes = next.time - next.advance;
      const prefix = minutes < 0 ? text('Dün ','Yesterday ') : '';
      byId('alert').textContent = prefix + clock((minutes + 1440) % 1440) + ' · ' + next.title;
    }
  }

  function updateTimeline() {
    entries.sort((a,b) => a.time - b.time);
    tasks.replaceChildren();
    entries.forEach(item => {
      const button = document.createElement('button');
      button.className = 'task';
      button.type = 'button';
      button.setAttribute('aria-pressed', String(item.done));
      const title = document.createElement('span');
      title.textContent = item.title;
      const hourLabel = document.createElement('time');
      hourLabel.textContent = clock(item.time);
      const icon = document.createElement('i');
      icon.setAttribute('aria-hidden','true');
      button.append(title, hourLabel, icon);
      button.addEventListener('click', () => {
        item.done = !item.done;
        button.setAttribute('aria-pressed', String(item.done));
        render();
      });
      tasks.append(button);
    });
    render();
  }

  function showEditor(editing) {
    byId('day').hidden = editing;
    byId('editor').hidden = !editing;
    (editing ? byId('editor-title') : add).focus({preventScroll:true});
  }
  function setTemplate() {
    const params = defaults[preset.value];
    hour.value = String(params[0]);
    advance.value = String(params[1]);
  }
  preset.addEventListener('change', setTemplate);
  add.addEventListener('click', () => {
    byId('editor-title').textContent = add.textContent;
    if (example) {
      preset.value = example.template;
      hour.value = String(example.time);
      advance.value = String(example.advance);
    } else {
      preset.value = 'book';
      setTemplate();
    }
    showEditor(true);
  });
  byId('save').addEventListener('click', () => {
    if (example) entries = entries.filter(item => item !== example);
    example = {title:preset.selectedOptions[0].text, template:preset.value, time:Number(hour.value), advance:Number(advance.value), done:false};
    entries.push(example);
    updateTimeline();
    showEditor(false);
  });
  byId('cancel').addEventListener('click', () => showEditor(false));
  byId('editor').addEventListener('keydown', event => {
    if (event.key === 'Escape' && event.target.tagName !== 'SELECT') showEditor(false);
  });
  mode.addEventListener('click', () => {
    mode.setAttribute('aria-pressed', String(phone.classList.toggle('dark')));
  });
  function reset() {
    entries = [
      {title:text('Ders','Class'), time:840, advance:15, done:true},
      {title:text('Su içme','Drink water'), time:1080, advance:5, done:false},
    ];
    example = null;
    byId('editor').hidden = true;
    byId('day').hidden = false;
    phone.classList.remove('dark');
    mode.setAttribute('aria-pressed', 'false');
    updateTimeline();
  }
  byId('reset').addEventListener('click', reset);
  reset();
  byId('demo').hidden = false;
  document.querySelector('.jump').hidden = false;
})();
