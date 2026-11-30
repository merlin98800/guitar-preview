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

  function card(game) {
    var stars = MG.progress.total(game), max = game.levels.length * 3;
    return el('li', { class: 'tile-card', 'data-id': game.id }, el('a', { href: game.href },
      el('img', { src: 'assets/covers/' + game.id + '.jpg', alt: '', width: 800, height: 500, loading: 'lazy' }),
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
      var done = MG.progress.stars(step.game, step.level) > 0;
      var isNext = step === sum.next;
      return el('li', { class: done ? 'is-done' : isNext ? 'is-next' : null }, el('a', { href: game.href, 'aria-current': isNext ? 'step' : null },
        el('span', { class: 'num', 'aria-hidden': 'true' }, done ? '✓' : i + 1),
        el('span', {}, el('b', {}, step.title), el('small', {}, game.name + (done ? ' · done' : isNext ? ' · next' : '')))));
    }));
    $('#path-title').textContent = sum.next ? (got ? 'Your next step' : 'New here? Follow these five steps.') : 'You finished all five first steps!';

    var last = byId(MG.store.get('last', ''));
    $('#main-action').textContent = last ? 'Continue: ' + last.name : 'Play the guitar';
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
