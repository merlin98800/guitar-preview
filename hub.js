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
  // Show new stars when the browser's Back button restores this page.
  window.addEventListener('pageshow', function (e) { if (e.persisted) drawAll(); });

  drawFilters();
  drawAll();
})();
