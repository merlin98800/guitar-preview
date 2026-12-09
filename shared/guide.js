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

  /* One picture card. n is its number in the path; state: { got, locked, next } */
  function card(id, level, n, play, state) {
    var art = el('span', { class: 'level-art', 'aria-hidden': 'true' });
    art.innerHTML = MG.levelArt(id, level.id);
    return el('li', {}, el('button', {
      type: 'button', 'data-level': level.id, onclick: function () { play(level); }, disabled: state.locked,
      'aria-label': state.locked ? 'Level ' + n + ', ' + level.name + ': locked. Win a star in level ' + (n - 1) + ' first.' : null,
      class: 'level' + (state.next ? ' is-next' : '') + (state.locked ? ' is-locked' : '')
    }, art,
      state.locked ? el('span', { class: 'level-lock', 'aria-hidden': 'true' }, '🔒') : null,
      state.next ? el('span', { class: 'level-tag' }, state.got ? 'Win 3 stars' : n > 1 ? 'Play next' : 'Start here') : null,
      el('span', { class: 'level-copy' },
        el('small', {}, 'Level ' + n), el('b', {}, level.name), el('span', {}, level.about), stars(state.got))));
  }
  function frag(list) { return list.reduce(function (f, n) { f.appendChild(n); return f; }, document.createDocumentFragment()); }

  /* One picture card for each level. The best one to play next is marked.
     With lockStep, a level opens once the one before it has a star. */
  MG.levelCards = function (id, levels, play, lockStep) {
    var got = levels.map(function (l) { return MG.progress.stars(id, l.id); });
    var next = got.indexOf(0);
    if (next < 0) next = got.findIndex(function (n) { return n < 3; });
    return levels.map(function (level, i) {
      return card(id, level, i + 1, play, { got: got[i], locked: lockStep && i > 0 && !got[i - 1], next: i === next });
    });
  };

  /* Everything under "Choose a level": the difficulty picker the first time, then the
     whole path of levels, Easy to Hard, with one big button for the level to play now.
     redraw() is called after the player changes the difficulty or starts over. */
  MG.levelChooser = function (id, levels, play, redraw, opts) {
    opts = opts || {};
    var D = MG.difficulty, H = opts.tag || 'h2', title = opts.heading || 'Choose a level';
    var box = el('div', { class: 'chooser' });
    if (!D.has(id)) {
      box.append(el(H, {}, title), el('ul', { class: 'levels' }, frag(MG.levelCards(id, levels, play))));
      return box;
    }
    if (D.choosing(id)) {
      box.append(
        el(H, {}, 'Where do you want to start?'),
        el('p', { class: 'chooser-note' }, 'Choose a difficulty. When you finish its levels, the next ones open.'),
        D.picker(id, opts.onPick || redraw));
      return box;
    }
    var byId = function (l) { return levels.filter(function (x) { return x.id === l; })[0]; };
    var now = D.current(id), nowLevel = byId(now);
    var chosen = D.info(D.get(id)), all = D.order(id);
    var done = all.filter(function (l) { return MG.progress.stars(id, l) > 0; }).length;
    if (nowLevel) {
      box.append(el('button', { type: 'button', class: 'btn primary big play-next', 'data-level': now, onclick: function () { play(nowLevel); } },
        '▶ Play level ' + D.number(id, now) + ': ' + nowLevel.name));
    }
    var tiers = el('div', { class: 'tiers' });
    box.append(el(H, {}, title), tiers);
    MG.DIFFICULTIES.forEach(function (d) {
      var ids = D.levels(id, d.id).filter(byId);
      if (!ids.length) return;
      var finished = D.done(id, d.id);
      tiers.append(el('section', { class: 'tier is-' + d.color + (finished ? ' is-done' : ''), 'data-tier': d.id },
        el('h4', { class: 'tier-name' }, el('span', { 'aria-hidden': 'true' }, d.face + ' '), d.name, finished ? el('span', { class: 'tier-done' }, ' ✓') : null),
        el('ul', { class: 'levels' }, frag(ids.map(function (l) {
          var got = MG.progress.stars(id, l);
          return card(id, byId(l), D.number(id, l), play, { got: got, locked: !D.isOpen(id, l), next: l === now });
        })))));
    });
    var sure = false;
    var reset = el('button', { type: 'button', class: 'btn small reset-diff' }, 'Start over');
    reset.addEventListener('click', function () {
      if (!sure) {
        sure = true;
        reset.textContent = 'Tap again: erase this game’s stars';
        reset.classList.add('is-sure');
        return;
      }
      D.reset(id);
      redraw();
    });
    reset.addEventListener('blur', function () {
      sure = false;
      reset.textContent = 'Start over';
      reset.classList.remove('is-sure');
    });
    var change = el('button', { type: 'button', class: 'btn small change-diff', onclick: function () { D.ask(id); redraw(); } }, 'Change difficulty');
    box.append(el('div', { class: 'diff-bar is-' + chosen.color + (done === all.length ? ' is-done' : '') },
      el('span', { class: 'diff-face', 'aria-hidden': 'true' }, chosen.face),
      el('span', { class: 'diff-what' }, el('b', {}, chosen.name), el('small', {}, done === all.length
        ? 'All ' + all.length + ' levels done! Play again for more stars.'
        : done + ' of ' + all.length + ' levels done')),
      change, reset));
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
