/* What every game page shares: the Back button, the progress bar at the top,
   the level cards and the "How to play" tutorial (its steps are in tutorials.js). */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;

  /* The page: { id(), playing(), pause(), resume(), back() } */
  var host = null, box = null, showing = false, steps = [], at = 0, after = null;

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

  /* ---------- Banner at the top of a game ---------- */
  /* info is the game's entry in catalog.js. title is its heading; more goes under the words. */
  MG.banner = function (info, title) {
    var art = el('span', { class: 'banner-art', 'aria-hidden': 'true' });
    art.innerHTML = MG.levelArt(info.id, info.levels[0]);
    var copy = el('div', { class: 'banner-copy' }, title, el('p', {}, info.about));
    for (var i = 2; i < arguments.length; i++) copy.appendChild(arguments[i]);
    return el('div', { class: 'banner is-' + info.color }, copy, art);
  };

  /* ---------- Level cards ---------- */
  function stars(n) {
    var row = el('span', { class: 'stars', role: 'img', 'aria-label': n + ' of 3 stars' });
    for (var i = 0; i < 3; i++) row.appendChild(el('span', { class: i < n ? 'on' : null, 'aria-hidden': 'true' }, '★'));
    return row;
  }

  /* One picture card for each level. The best one to play next is marked.
     With lockStep, a level opens once the one before it has a star. */
  MG.levelCards = function (id, levels, play, lockStep) {
    var got = levels.map(function (l) { return MG.progress.stars(id, l.id); });
    var next = got.indexOf(0);
    if (next < 0) next = got.findIndex(function (n) { return n < 3; });
    return levels.map(function (level, i) {
      var locked = lockStep && i > 0 && !got[i - 1];
      var art = el('span', { class: 'level-art', 'aria-hidden': 'true' });
      art.innerHTML = MG.levelArt(id, level.id);
      return el('li', {}, el('button', {
        type: 'button', 'data-level': level.id, onclick: function () { play(level); }, disabled: locked,
        'aria-label': locked ? 'Level ' + (i + 1) + ', ' + level.name + ': locked. Win a star in level ' + i + ' first.' : null,
        class: 'level' + (i === next ? ' is-next' : '') + (locked ? ' is-locked' : '')
      }, art,
        locked ? el('span', { class: 'level-lock', 'aria-hidden': 'true' }, '🔒') : null,
        i === next && !locked ? el('span', { class: 'level-tag' }, got[i] ? 'Win 3 stars' : i ? 'Play next' : 'Start here') : null,
        el('span', { class: 'level-copy' },
          el('small', {}, 'Level ' + (i + 1)), el('b', {}, level.name), el('span', {}, level.about), stars(got[i]))));
    });
  };

  /* Everything under "Choose a level": the difficulty picker, or the chosen
     difficulty's levels. redraw() is called after the player changes the difficulty. */
  MG.levelChooser = function (id, levels, play, redraw, opts) {
    opts = opts || {};
    var D = MG.difficulty, H = opts.tag || 'h2', title = opts.heading || 'Choose a level';
    var box = el('div', { class: 'chooser' });
    if (!D.has(id)) {
      box.append(el(H, {}, title), el('ul', { class: 'levels' }, MG.levelCards(id, levels, play)
        .reduce(function (f, n) { f.appendChild(n); return f; }, document.createDocumentFragment())));
      return box;
    }
    var chosen = D.info(D.get(id)), finished = !!chosen && D.done(id);
    if (D.choosing(id)) {
      box.append(
        el(H, {}, finished ? 'You finished ' + chosen.name + '! ' + chosen.face : 'How good are you?'),
        el('p', { class: 'chooser-note' }, finished
          ? 'Amazing! Choose a difficulty for your next adventure.'
          : 'Choose a difficulty. You keep it until you finish all its levels.'),
        D.picker(id, opts.onPick || redraw));
      return box;
    }
    var ids = D.levels(id);
    var mine = ids.map(function (l) { return levels.filter(function (x) { return x.id === l; })[0]; }).filter(Boolean);
    var sure = false;
    var reset = el('button', { type: 'button', class: 'btn small reset-diff' }, 'Reset ' + chosen.name);
    reset.addEventListener('click', function () {
      if (!sure) {
        sure = true;
        reset.textContent = 'Tap again: erase ' + chosen.name + ' stars';
        reset.classList.add('is-sure');
        return;
      }
      D.reset(id);
      redraw();
    });
    reset.addEventListener('blur', function () {
      sure = false;
      reset.textContent = 'Reset ' + chosen.name;
      reset.classList.remove('is-sure');
    });
    var got = ids.filter(function (l) { return MG.progress.stars(id, l) > 0; }).length;
    // Once every level has a star, the levels stay open for more stars, and the difficulty can change.
    var change = finished ? el('button', {
      type: 'button', class: 'btn small primary change-diff',
      onclick: function () { D.ask(id); redraw(); }
    }, 'Choose another difficulty') : null;
    box.append(
      el('div', { class: 'diff-bar is-' + chosen.color + (finished ? ' is-done' : '') },
        el('span', { class: 'diff-face', 'aria-hidden': 'true' }, chosen.face),
        el('span', { class: 'diff-what' }, el('b', {}, chosen.name), el('small', {}, finished
          ? 'All ' + ids.length + ' done! Play again for more stars, or choose another difficulty.'
          : got + ' of ' + ids.length + ' levels done. Finish them all to change difficulty.')),
        change, reset),
      el(H, {}, title),
      el('ul', { class: 'levels' }, MG.levelCards(id, mine, play, true)
        .reduce(function (f, n) { f.appendChild(n); return f; }, document.createDocumentFragment())));
    return box;
  };

  /* ---------- How to play ---------- */
  function close() {
    if (!showing) return;
    showing = false;
    MG.voice.stop();
    if (box.open) box.close();
    host.resume();
    var then = after;
    after = null;
    if (then) then();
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
    MG.voice.speak(step.text);
  }

  /* The speaker button: reads the step aloud, and turns reading on or off. */
  function voiceButton() {
    if (!MG.voice.can()) return null;
    var b = el('button', { type: 'button', id: 'guide-voice', class: 'guide-voice' });
    function show() {
      var on = MG.voice.on();
      b.textContent = on ? '🔊' : '🔈';
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? 'Reading aloud: on' : 'Reading aloud: off');
      b.title = on ? 'Reading aloud. Tap to stop.' : 'Tap to hear the words';
    }
    b.addEventListener('click', function () {
      MG.voice.set(!MG.voice.on());
      show();
      if (MG.voice.on()) MG.voice.speak(steps[at].text);
    });
    show();
    return b;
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
        voiceButton(),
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
    /* Shows the tutorial the first time a game is opened on this device.
       then() runs when it closes, or straight away when there is none. */
    firstTime: function (then) {
      if (!MG.store.get('tutorial.' + host.id(), false)) {
        howTo();
        if (showing) { after = then || null; return; }
      }
      if (then) then();
    }
  };
})();
