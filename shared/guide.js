/* What every game page shares: the Back button, the progress bar at the top,
   the level cards and the "How to play" tutorial (its steps are in tutorials.js). */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;

  /* The page: { id(), playing(), pause(), resume(), back() } */
  var host = null, box = null, showing = false, steps = [], at = 0;

  function byId(id) { return MG.GAMES.filter(function (g) { return g.id === id; })[0]; }

  /* ---------- Progress bar ---------- */
  MG.bar = function (value, max, text) {
    document.querySelectorAll('.track').forEach(function (track) {
      if (!track.firstChild) {
        track.append(el('b', {}), el('div', { class: 'track-bar', role: 'progressbar', 'aria-valuemin': 0 }, el('i', {})));
      }
      var line = track.lastChild;
      track.firstChild.textContent = text;
      line.setAttribute('aria-valuemax', max);
      line.setAttribute('aria-valuenow', value);
      line.setAttribute('aria-label', text);
      line.firstChild.style.width = Math.max(0, Math.min(100, value / max * 100)) + '%';
    });
  };

  /* Shows the stars earned in one or more games. */
  MG.starBar = function (games) {
    var got = 0, max = 0;
    games.forEach(function (g) { got += MG.progress.total(g); max += g.levels.length * 3; });
    MG.bar(got, max, '★ ' + got + ' of ' + max + ' stars');
  };

  /* ---------- Level cards ---------- */
  function stars(n) {
    var row = el('span', { class: 'stars', role: 'img', 'aria-label': n + ' of 3 stars' });
    for (var i = 0; i < 3; i++) row.appendChild(el('span', { class: i < n ? 'on' : null, 'aria-hidden': 'true' }, '★'));
    return row;
  }

  /* One picture card for each level. The best one to play next is marked. */
  MG.levelCards = function (id, levels, play) {
    var got = levels.map(function (l) { return MG.progress.stars(id, l.id); });
    var next = got.indexOf(0);
    if (next < 0) next = got.findIndex(function (n) { return n < 3; });
    return levels.map(function (level, i) {
      var art = el('span', { class: 'level-art', 'aria-hidden': 'true' });
      art.innerHTML = MG.levelArt(id, level.id);
      return el('li', {}, el('button', {
        type: 'button', 'data-level': level.id, onclick: function () { play(level); },
        class: 'level' + (i === next ? ' is-next' : '')
      }, art,
        i === next ? el('span', { class: 'level-tag' }, got[i] ? 'Win 3 stars' : i ? 'Play next' : 'Start here') : null,
        el('span', { class: 'level-copy' },
          el('small', {}, 'Level ' + (i + 1)), el('b', {}, level.name), el('span', {}, level.about), stars(got[i]))));
    });
  };

  /* ---------- How to play ---------- */
  function close() {
    if (!showing) return;
    showing = false;
    if (box.open) box.close();
    host.resume();
  }

  function drawStep() {
    var step = steps[at], last = at === steps.length - 1;
    $('#guide-art').innerHTML = '<svg viewBox="0 0 320 190" aria-hidden="true">' + step.art() + '</svg>';
    $('#guide-count').textContent = 'Step ' + (at + 1) + ' of ' + steps.length;
    $('#guide-text').replaceChildren(step.text, step.note ? el('small', {}, step.note) : '');
    $('#guide-back').disabled = at === 0;
    $('#guide-next').textContent = last ? 'Let’s play!' : 'Next';
    $('#guide-skip').hidden = last;
    Array.prototype.forEach.call($('#guide-dots').children, function (d, i) { d.className = i <= at ? 'on' : ''; });
  }

  function move(by) {
    if (at + by >= steps.length) { close(); return; }
    at = Math.max(0, at + by);
    drawStep();
    if (at === 0) $('#guide-next').focus(); // Back has just been turned off
  }

  function howTo() {
    if (!host || $('dialog[open]')) return;
    var id = host.id(), game = byId(id);
    showing = true;
    host.pause();
    MG.store.set('tutorial.' + id, true);
    steps = MG.TUTORIALS[id];
    at = 0;
    box.replaceChildren(
      el('header', {}, el('h2', { id: 'guide-title' }, 'How to play ' + (game ? game.name : 'the guitar')),
        el('button', { type: 'button', id: 'guide-skip', onclick: close }, 'Skip')),
      el('div', { id: 'guide-art' }),
      el('div', { class: 'guide-words', role: 'status', 'aria-live': 'polite' },
        el('p', { id: 'guide-count' }), el('p', { id: 'guide-text' })),
      el('footer', {},
        el('button', { type: 'button', id: 'guide-back', class: 'guide-btn', onclick: function () { move(-1); } }, 'Back'),
        el('span', { id: 'guide-dots', 'aria-hidden': 'true' }),
        el('button', { type: 'button', id: 'guide-next', class: 'guide-btn is-main', autofocus: true, onclick: function () { move(1); } }, 'Next')));
    steps.forEach(function () { $('#guide-dots', box).appendChild(el('i')); });
    drawStep();
    box.showModal();
    box.scrollTop = 0;
  }

  function init(page) {
    host = page;
    box = el('dialog', { id: 'guide', 'aria-labelledby': 'guide-title' });
    box.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    // Some browsers close a dialog without asking first.
    box.addEventListener('close', function () { if (!box.open) close(); });
    document.body.appendChild(box);
    document.querySelectorAll('.go-back').forEach(function (b) { b.addEventListener('click', host.back); });
    document.querySelectorAll('.help').forEach(function (b) { b.addEventListener('click', howTo); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !host.playing() || e.target.closest('input, select, textarea') || $('dialog[open]')) return;
      e.preventDefault();
      host.back();
    });
  }

  MG.guide = {
    init: init, close: close, howTo: howTo,
    isOpen: function () { return showing; },
    /* Shows the tutorial the first time a game is opened on this device. */
    firstTime: function () { if (!MG.store.get('tutorial.' + host.id(), false)) howTo(); }
  };
})();
