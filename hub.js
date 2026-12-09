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

  var skill = 'all';

  /* A game with difficulties starts its next level right away, with no level list first. */
  function playHref(game) {
    return game.href.indexOf('#') < 0 && MG.difficulty.has(game.id) ? game.href + '#go' : game.href;
  }

  /* Before a game opens, the player chooses a difficulty, unless one is chosen already. */
  function enter(game, e) {
    if (!MG.difficulty.canChoose(game.id)) return;
    e.preventDefault();
    var box = $('#pick'), chosen = MG.difficulty.info(MG.difficulty.get(game.id));
    box.replaceChildren(
      el('button', { type: 'button', class: 'btn small close', 'aria-label': 'Close', onclick: function () { box.close(); } }, '✕'),
      el('h2', { id: 'pick-title' }, chosen ? 'You finished ' + chosen.name + '! ' + chosen.face : game.name),
      el('p', {}, chosen ? 'Choose a difficulty for your next adventure.' : 'How good are you? You keep this difficulty until you finish all its levels.'),
      MG.difficulty.picker(game.id, function () { location.href = playHref(game); }));
    box.showModal();
  }

  /* One play-and-learn game is picked for each day, so there is always a clear place to start.
     Games with stars still to win come first. */
  function todayId() {
    var fun = MG.GAMES.filter(function (g) { return g.group === 'fun'; });
    var open = fun.filter(function (g) { return MG.progress.total(g) < g.levels.length * 3; });
    var list = open.length ? open : fun, now = new Date();
    var day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
    return list.length ? list[day % list.length].id : '';
  }
  var today = '';

  function card(game) {
    var stars = MG.progress.total(game), max = game.levels.length * 3;
    var art = el('span', { class: 'art', 'aria-hidden': 'true' });
    art.innerHTML = MG.levelArt(game.id, game.levels[0]);
    var d = MG.difficulty.info(MG.difficulty.get(game.id));
    var isToday = game.id === today;
    return el('li', { class: 'tile-card is-' + game.color + (isToday ? ' is-today' : ''), 'data-id': game.id }, el('a', { href: playHref(game), onclick: function (e) { enter(game, e); } },
      art,
      isToday ? el('span', { class: 'today' }, '⭐ Today’s game') : null,
      d ? el('span', { class: 'badge' }, d.face + ' ' + d.name) : null,
      el('span', { class: 'copy' },
        el('b', { class: 'title' }, game.name),
        el('span', { class: 'about' }, game.about),
        el('span', { class: 'meter', role: 'img', 'aria-label': stars + ' of ' + max + ' stars' },
          el('i', { style: 'width:' + Math.round(stars / max * 100) + '%' })),
        el('small', { 'aria-hidden': 'true' }, stars ? stars + ' of ' + max + ' ★' : game.levels.length + ' levels'))));
  }

  function drawGames() {
    var shown = 0;
    today = todayId();
    document.querySelectorAll('.group').forEach(function (group) {
      var games = MG.GAMES.filter(function (g) {
        return g.group === group.getAttribute('data-group') && (skill === 'all' || g.skills.indexOf(skill) >= 0);
      });
      // Today's game comes first, where it is seen straight away.
      if (skill === 'all') games.sort(function (a, b) { return (b.id === today) - (a.id === today); });
      group.hidden = !games.length;
      shown += games.length;
      var list = group.querySelector('.cards');
      list.replaceChildren.apply(list, games.map(card));
    });
    $('#shown').textContent = shown + ' game' + (shown === 1 ? '' : 's') + ' shown';
  }

  function drawFilters() {
    $('#filters').replaceChildren.apply($('#filters'), MG.SKILLS.map(function (s) {
      var chip = el('button', { type: 'button', class: 'chip', 'aria-pressed': String(s[0] === skill) }, s[1]);
      chip.addEventListener('click', function () {
        skill = s[0];
        Array.prototype.forEach.call($('#filters').children, function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
        drawGames();
      });
      return chip;
    }));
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
    $('#path-title').textContent = sum.next ? (got ? 'Your next step' : 'New here? Follow these five steps.') : 'You finished all five first steps!';

    var last = byId(MG.store.get('last', ''));
    $('#main-action').textContent = last ? '▶ Continue: ' + last.name : '🎸 Play the guitar';
    $('#main-action').href = last ? last.href : 'guitar.html';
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

  drawFilters();
  drawAll();
})();
