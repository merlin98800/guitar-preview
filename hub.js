/* The main page. All its content comes from shared/catalog.js. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;

  function byId(id) { return MG.GAMES.filter(function (g) { return g.id === id; })[0]; }

  // Links to the old address of the guitar games
  if (byId(location.hash.slice(1)) && byId(location.hash.slice(1)).group === 'guitar') {
    location.replace('guitar.html' + location.hash);
    return;
  }

  var playHref = MG.playHref;

  /* The first time a game with levels opens, the player chooses where to start. */
  function enter(game, e) {
    if (!MG.difficulty.canChoose(game.id)) return;
    e.preventDefault();
    var box = $('#pick');
    box.replaceChildren(
      el('button', { type: 'button', class: 'btn small close', 'aria-label': 'Close', onclick: function () { box.close(); } }, '✕'),
      el('h2', { id: 'pick-title' }, game.name),
      el('p', {}, 'Where do you want to start? When you finish those levels, the next ones open.'),
      MG.difficulty.picker(game.id, function () { location.href = playHref(game); }));
    box.showModal();
  }

  /* One play-and-learn game is picked for each day, so there is always a clear place to start.
     Games with levels still to win come first. */
  function todayId() {
    var fun = MG.GAMES.filter(function (g) { return g.group === 'fun'; });
    var open = fun.filter(function (g) { return !MG.difficulty.complete(g.id); });
    var list = open.length ? open : fun, now = new Date();
    var day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
    return list.length ? list[day % list.length].id : '';
  }

  /* The one game to play now: the last one while it has levels left, then the game after it,
     then today's game. { game, why } */
  function upNext() {
    var last = byId(MG.store.get('last', ''));
    if (last && MG.difficulty.has(last.id)) {
      if (!MG.difficulty.complete(last.id)) return { game: last, why: 'Keep going' };
      var after = MG.progress.suggest(last.id);
      if (after) return { game: after, why: 'Your next game' };
    }
    var today = byId(todayId());
    return today ? { game: today, why: 'Today’s game' } : null;
  }
  var next = null;

  /* "Level 3 of 6", for a game with levels. */
  function levelText(game) {
    if (!MG.difficulty.has(game.id)) return game.levels.length + ' ways to play';
    if (MG.difficulty.complete(game.id)) return '🏆 Finished! Play for more stars';
    return 'Level ' + MG.difficulty.number(game.id, MG.difficulty.current(game.id)) + ' of ' + game.levels.length;
  }

  function card(game) {
    var stars = MG.progress.total(game), max = game.levels.length * 3;
    var art = el('span', { class: 'art', 'aria-hidden': 'true' });
    art.innerHTML = MG.levelArt(game.id, game.levels[0]);
    var isNext = !!next && game.id === next.game.id;
    var done = MG.difficulty.has(game.id) && MG.difficulty.complete(game.id);
    return el('li', { class: 'tile-card is-' + game.color + (isNext ? ' is-today' : '') + (done ? ' is-done' : ''), 'data-id': game.id },
      el('a', { href: playHref(game), title: game.about, onclick: function (e) { enter(game, e); } },
        art,
        isNext ? el('span', { class: 'today' }, '⭐ ' + next.why) : null,
        done ? el('span', { class: 'badge' }, '🏆') : null,
        el('span', { class: 'copy' },
          el('b', { class: 'title' }, game.name),
          el('span', { class: 'about' }, game.about),
          el('span', { class: 'meter', role: 'img', 'aria-label': stars + ' of ' + max + ' stars' },
            el('i', { style: 'width:' + Math.round(stars / max * 100) + '%' })),
          el('small', {}, levelText(game)))));
  }

  /* ---------- The three kinds of games ---------- */
  var WORLDS = [
    { id: 'fun', icon: '🎈', name: 'Play and learn' },
    { id: 'guitar', icon: '🎸', name: 'Guitar' },
    { id: 'music', icon: '🎵', name: 'Music skills' }
  ];
  var world = MG.store.get('world', '');

  function drawWorlds() {
    if (!WORLDS.some(function (w) { return w.id === world; })) world = next ? next.game.group : 'fun';
    var tabs = WORLDS.map(function (w) {
      var games = MG.GAMES.filter(function (g) { return g.group === w.id; });
      var got = 0, max = 0;
      games.forEach(function (g) { got += MG.progress.total(g); max += g.levels.length * 3; });
      var on = w.id === world;
      var tab = el('button', {
        type: 'button', class: 'world', role: 'tab', id: 'tab-' + w.id, 'data-world': w.id,
        'aria-selected': String(on), 'aria-controls': 'panel-' + w.id, tabindex: on ? '0' : '-1'
      }, el('span', { class: 'w-icon', 'aria-hidden': 'true' }, w.icon), el('b', {}, w.name),
        el('small', {}, games.length + ' games · ★ ' + got));
      tab.addEventListener('click', function () { pickWorld(w.id, false); });
      return tab;
    });
    $('#worlds').replaceChildren.apply($('#worlds'), tabs);
    document.querySelectorAll('.group').forEach(function (g) { g.hidden = g.getAttribute('data-group') !== world; });
  }
  function pickWorld(id, focus) {
    world = id;
    MG.store.set('world', id);
    drawWorlds();
    if (focus) $('#tab-' + id).focus();
  }
  // Arrow keys move between the tabs.
  $('#worlds').addEventListener('keydown', function (e) {
    var i = WORLDS.map(function (w) { return w.id; }).indexOf(world);
    var to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? WORLDS.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    pickWorld(WORLDS[(to + WORLDS.length) % WORLDS.length].id, true);
  });

  function drawGames() {
    document.querySelectorAll('.group').forEach(function (group) {
      var games = MG.GAMES.filter(function (g) { return g.group === group.getAttribute('data-group'); });
      // The game to play next comes first, where it is seen straight away.
      if (next) games.sort(function (a, b) { return (b.id === next.game.id) - (a.id === next.game.id); });
      var list = group.querySelector('.cards');
      list.replaceChildren.apply(list, games.map(card));
    });
    drawWorlds();
  }

  /* The big card at the top. */
  function drawNext() {
    var a = $('#main-action');
    if (!next) {
      a.href = 'guitar.html';
      $('#next-why').textContent = 'Play now';
      $('#next-name').textContent = 'Play the guitar';
      $('#next-level').textContent = '';
      $('#next-art').innerHTML = '';
      a.onclick = null;
      return;
    }
    var game = next.game;
    a.href = playHref(game);
    a.className = 'next-up is-' + game.color;
    a.onclick = function (e) { enter(game, e); };
    $('#next-why').textContent = next.why;
    $('#next-name').textContent = game.name;
    $('#next-level').textContent = levelText(game);
    $('#next-art').innerHTML = MG.levelArt(game.id, MG.difficulty.has(game.id) ? MG.difficulty.current(game.id) : game.levels[0]);
    a.setAttribute('aria-label', next.why + ': ' + game.name + ', ' + levelText(game) + '. Play');
  }

  function drawProgress() {
    var sum = MG.progress.summary(), got = sum.stars, max = sum.maxStars;
    $('#total').textContent = '★ ' + got + ' / ' + max;
    $('#total').setAttribute('aria-label', got + ' of ' + max + ' stars earned');

    $('#path-list').replaceChildren.apply($('#path-list'), MG.PATH.map(function (step, i) {
      var game = byId(step.game);
      var done = MG.progress.stepDone(step);
      var isNext = step === sum.next;
      return el('li', { class: done ? 'is-done' : isNext ? 'is-next' : null }, el('a', {
        href: game.href, 'aria-current': isNext ? 'step' : null, onclick: function (e) { enter(game, e); }
      },
        el('span', { class: 'num', 'aria-hidden': 'true' }, done ? '✓' : i + 1),
        el('span', {}, el('b', {}, step.title), el('small', {}, game.name + (done ? ' · done' : isNext ? ' · next' : '')))));
    }));
    $('#path-title').textContent = sum.next ? 'Guitar first steps' : 'You finished the guitar first steps!';

  }

  /* The sticker book: every level is a sticker, grey until it has a star. */
  function drawStickers() {
    var got = 0, all = 0;
    var pages = MG.GAMES.map(function (game) {
      var row = el('ul', { class: 'sticker-row' });
      game.levels.forEach(function (level) {
        var n = MG.progress.stars(game.id, level);
        all++;
        if (n) got++;
        var art = el('span', { class: 'sticker' + (n === 3 ? ' is-shiny' : n ? '' : ' is-empty'), 'aria-hidden': 'true' });
        if (n) art.innerHTML = MG.levelArt(game.id, level);
        else art.textContent = '?';
        row.appendChild(el('li', { 'aria-label': n ? (n === 3 ? 'Shiny sticker' : 'Sticker') : 'Empty space' }, art));
      });
      return el('section', { class: 'sticker-page is-' + game.color }, el('h3', {}, game.name), row);
    });
    $('#sticker-pages').replaceChildren.apply($('#sticker-pages'), pages);
    $('#sticker-count').textContent = got + ' of ' + all;
    $('#sticker-count').setAttribute('aria-label', got + ' of ' + all + ' stickers');
  }

  function drawAll() {
    next = upNext();
    drawNext();
    drawGames();
    drawProgress();
    drawStickers();
  }

  var sure = false;
  function unsure() {
    sure = false;
    $('#reset').textContent = 'Reset my stars';
  }
  $('#reset').addEventListener('click', function () {
    if (!sure) {
      sure = true;
      $('#reset').textContent = 'Tap again to erase all stars';
      return;
    }
    MG.progress.reset();
    unsure();
    drawAll();
  });
  $('#reset').addEventListener('blur', unsure);

  /* ---------- Grown-ups corner ---------- */
  /* It opens after holding the button for two seconds, so children do not wander in. */
  var HOLD = 2000, holdStart = 0, holdFrame = 0;
  function holdStop() {
    cancelAnimationFrame(holdFrame);
    holdStart = 0;
    $('#grown-ups').style.setProperty('--hold', 0);
    $('#grown-ups').classList.remove('is-holding');
  }
  function holdTick(now) {
    var p = Math.min(1, (now - holdStart) / HOLD);
    $('#grown-ups').style.setProperty('--hold', p);
    if (p >= 1) { holdStop(); openGrown(); return; }
    holdFrame = requestAnimationFrame(holdTick);
  }
  function holdBegin(e) {
    if (holdStart) return;
    if (e && e.preventDefault) e.preventDefault();
    holdStart = performance.now();
    $('#grown-ups').classList.add('is-holding');
    holdFrame = requestAnimationFrame(holdTick);
  }
  var grownBtn = $('#grown-ups');
  grownBtn.addEventListener('pointerdown', holdBegin);
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (t) { grownBtn.addEventListener(t, holdStop); });
  grownBtn.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) holdBegin(e); });
  grownBtn.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') holdStop(); });
  grownBtn.addEventListener('contextmenu', function (e) { e.preventDefault(); }); // a long press on phones
  grownBtn.addEventListener('click', function (e) {
    e.preventDefault();
    if ($('#grown').open) return;
    grownBtn.setAttribute('data-tip', 'Hold for 2 seconds');
    setTimeout(function () { grownBtn.removeAttribute('data-tip'); }, 1800);
  });

  function skillRows() {
    return MG.SKILLS.slice(1).map(function (s) {
      var games = MG.GAMES.filter(function (g) { return g.skills.indexOf(s[0]) >= 0; });
      var got = 0, max = 0;
      games.forEach(function (g) { got += MG.progress.total(g); max += g.levels.length * 3; });
      var pct = max ? Math.round(got / max * 100) : 0;
      return el('li', { class: 'skill-row' },
        el('span', {}, el('b', {}, s[1]), el('small', {}, games.map(function (g) { return g.name; }).join(', '))),
        el('span', { class: 'meter', role: 'img', 'aria-label': pct + '%' }, el('i', { style: 'width:' + pct + '%' })),
        el('small', { class: 'skill-pct' }, got + ' of ' + max + ' ★'));
    });
  }

  function gameRows() {
    return MG.GAMES.map(function (g) {
      var d = MG.difficulty.info(MG.difficulty.get(g.id)), got = MG.progress.total(g), max = g.levels.length * 3;
      return el('tr', {}, el('th', { scope: 'row' }, g.name), el('td', {}, d ? d.face + ' ' + d.name : '–'), el('td', {}, got + ' / ' + max + ' ★'));
    });
  }

  /* A setting with a switch. */
  function toggle(id, label, on, set) {
    var box = el('input', { type: 'checkbox', id: id, role: 'switch', checked: on });
    box.addEventListener('change', function () { set(box.checked); });
    return el('label', { class: 'switch-row', for: id }, box, el('span', {}, label));
  }

  /* The reading voice: the device's English voices, the most natural first. */
  function voicePicker() {
    var list = MG.voice.list(), rec = MG.voice.recorded();
    if (!list.length && !rec) return null;
    var pick = el('select', { id: 'set-voice-name', 'aria-label': 'Reading voice' });
    if (rec) pick.appendChild(el('option', { value: '', selected: MG.voice.name() === '' }, 'Storyteller (most natural)'));
    list.slice(0, 12).forEach(function (v, i) {
      pick.appendChild(el('option', { value: v.name, selected: v.name === MG.voice.name() }, v.name.replace(/^Microsoft |^Google /, '') + (i === 0 && !rec ? ' (most natural)' : ' (this device)')));
    });
    var hear = function () { MG.voice.speak('Hello! Let’s play some music together.'); };
    pick.addEventListener('change', function () { MG.voice.choose(pick.value); hear(); });
    return el('div', { class: 'row reset-one' }, el('span', {}, 'Voice:'), pick,
      el('button', { type: 'button', class: 'btn small', id: 'try-voice', onclick: hear }, '▶ Try it'));
  }

  function resetOne() {
    var pick = el('select', { id: 'reset-game', 'aria-label': 'Game to reset' },
      el('option', { value: '' }, 'Choose a game…'));
    MG.GAMES.forEach(function (g) { pick.appendChild(el('option', { value: g.id }, g.name)); });
    var sure = false, btn = el('button', { type: 'button', class: 'btn small', id: 'reset-game-go' }, 'Reset this game');
    btn.addEventListener('click', function () {
      if (!pick.value) { pick.focus(); return; }
      if (!sure) { sure = true; btn.textContent = 'Tap again to erase its stars'; btn.classList.add('is-sure'); return; }
      MG.progress.resetGame(pick.value);
      sure = false;
      btn.textContent = 'Done!';
      btn.classList.remove('is-sure');
      drawAll();
      fillGrown();
    });
    pick.addEventListener('change', function () { sure = false; btn.textContent = 'Reset this game'; btn.classList.remove('is-sure'); });
    return el('div', { class: 'row reset-one' }, pick, btn);
  }

  function summaryBits() {
    var sum = MG.progress.summary(), stickers = 0, levels = 0;
    MG.GAMES.forEach(function (g) { g.levels.forEach(function (l) { levels++; if (MG.progress.stars(g.id, l)) stickers++; }); });
    var played = MG.GAMES.filter(function (g) { return MG.progress.total(g) > 0; }).length;
    var last = byId(MG.store.get('last', ''));
    return [
      el('div', {}, el('b', {}, sum.stars + ' / ' + sum.maxStars), el('small', {}, 'stars')),
      el('div', {}, el('b', {}, stickers + ' / ' + levels), el('small', {}, 'stickers')),
      el('div', {}, el('b', {}, played + ' / ' + MG.GAMES.length), el('small', {}, 'games with stars')),
      el('div', {}, el('b', {}, last ? last.name : '–'), el('small', {}, 'last played'))
    ];
  }

  function offlineBox() {
    var status = el('p', { id: 'offline-status' }, 'Checking…');
    var install = el('button', { type: 'button', class: 'btn small primary', id: 'install-app', hidden: !MG.app.canInstall() }, '📲 Install the app');
    install.addEventListener('click', function () {
      MG.app.install().then(function (ok) { install.hidden = true; if (ok) status.textContent = 'Installed. Open it from the home screen.'; });
    });
    document.addEventListener('mg-can-install', function () { install.hidden = false; });
    MG.app.saved().then(function (n) {
      status.textContent = MG.app.installed() ? 'Opened as an app. ' : '';
      status.textContent += n
        ? 'Saved for offline use: ' + n + ' files. Games work without the internet; sounds and pictures are saved the first time they are used.'
        : 'Not saved for offline use yet. This needs the website (not a file on this computer), and a moment after the first visit.';
    });
    return el('div', {}, status,
      el('p', { class: 'note' }, 'To add it to a phone or tablet home screen: open the browser menu and choose “Add to Home screen” (on iPhone and iPad, use Share, then “Add to Home Screen”).'),
      install);
  }

  function fillGrown() {
    $('#grown-stats').replaceChildren.apply($('#grown-stats'), summaryBits());
    $('#grown-skills').replaceChildren.apply($('#grown-skills'), skillRows());
    $('#grown-games').replaceChildren.apply($('#grown-games'), gameRows());
  }

  function openGrown() {
    var box = $('#grown');
    box.replaceChildren(
      el('button', { type: 'button', class: 'btn small close', 'aria-label': 'Close', onclick: function () { box.close(); } }, '✕'),
      el('h2', { id: 'grown-title' }, '👪 For grown-ups'),
      el('p', { class: 'note' }, 'What your child is learning, and settings for this device. Progress is saved only in this browser.'),
      el('div', { class: 'grown-stats', id: 'grown-stats' }),
      el('h3', {}, 'Skills'),
      el('ul', { class: 'skill-list', id: 'grown-skills' }),
      el('details', { class: 'grown-games' }, el('summary', {}, 'Every game'),
        el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Game'), el('th', { scope: 'col' }, 'Difficulty'), el('th', { scope: 'col' }, 'Stars'))),
          el('tbody', { id: 'grown-games' }))),
      el('h3', {}, 'Settings'),
      MG.voice.can() ? toggle('set-voice', 'Read words aloud (tutorials and results)', MG.voice.on(), MG.voice.set) : null,
      MG.voice.can() ? voicePicker() : null,
      toggle('set-vibrate', 'Buzz on phones for right and wrong answers', MG.store.get('vibrate', true) !== false, function (on) { MG.store.set('vibrate', on); }),
      el('p', { class: 'note' }, 'Start one game again from the beginning:'),
      resetOne(),
      el('h3', {}, 'Play without the internet'),
      offlineBox(),
      el('div', { class: 'lessons' },
        el('h3', {}, '🎸 Real guitar lessons'),
        el('p', {}, 'These games are a start. Guitarlessonslb teaches children and adults to play for real.'),
        el('a', { class: 'btn primary', id: 'lessons-link', href: MG.LESSONS, target: '_blank', rel: 'noopener' }, 'Find out about lessons')));
    fillGrown();
    box.showModal();
    box.scrollTop = 0;
  }
  // Show new stars when the browser's Back button restores this page.
  window.addEventListener('pageshow', function (e) { if (e.persisted) drawAll(); });

  drawAll();
})();
