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

  function card(game) {
    var stars = MG.progress.total(game), max = game.levels.length * 3;
    var art = el('span', { class: 'art', 'aria-hidden': 'true' });
    art.innerHTML = MG.levelArt(game.id, game.levels[0]);
    var d = MG.difficulty.info(MG.difficulty.get(game.id));
    return el('li', { class: 'tile-card is-' + game.color, 'data-id': game.id }, el('a', { href: playHref(game), onclick: function (e) { enter(game, e); } },
      art,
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
    document.querySelectorAll('.group').forEach(function (group) {
      var games = MG.GAMES.filter(function (g) {
        return g.group === group.getAttribute('data-group') && (skill === 'all' || g.skills.indexOf(skill) >= 0);
      });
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

  function drawAll() {
    drawGames();
    drawProgress();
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
