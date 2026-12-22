/* The steps every music game shares: choose a level, play, see your stars.
   The confetti and spark effects are in fx.js. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Game flow ---------- */
  function starRow(n, cls) {
    var row = el('span', { class: 'stars ' + (cls || ''), role: 'img', 'aria-label': n + ' of 3 stars' });
    for (var i = 0; i < 3; i++) row.appendChild(el('span', { class: i < n ? 'on' : null, 'aria-hidden': 'true' }, '★'));
    return row;
  }

  var game = null, current = null, timers = MG.makeTimers();
  /* What was played in this round, for the recap on the result: [{ text, good, replay }] */
  var heard = [];

  /* ---------- Two players on one tablet ---------- */
  /* Fox and Panda take turns: every answer (each sound in "What you heard") is one turn, and a
     right answer scores a point. Games that play in rounds of questions can do this. */
  var DUO_GAMES = ['frog', 'chef', 'mood', 'glass', 'garden', 'conductor', 'bunny', 'painter', 'train', 'safari', 'passport', 'sing', 'reader', 'journey', 'keys'];
  var PLAYERS = [['🦊', 'Fox'], ['🐼', 'Panda']];
  var duo = null; // while two are playing: { turn, score: [fox, panda] }
  function duoCan() { return !!game && DUO_GAMES.indexOf(game.id) >= 0 && MG.age !== 'adults'; }
  function duoOn() { return duoCan() && MG.store.get('duo', false) === true; }
  function duoToggle() {
    var b = el('button', { type: 'button', class: 'btn duo-toggle', id: 'duo-toggle', 'aria-pressed': duoOn() ? 'true' : 'false' });
    function label() { b.replaceChildren(el('span', { 'aria-hidden': 'true' }, '👥 '), 'Two players: ', el('b', {}, duoOn() ? 'On' : 'Off')); b.setAttribute('aria-pressed', duoOn() ? 'true' : 'false'); }
    b.addEventListener('click', function () { MG.store.set('duo', !duoOn()); label(); });
    label();
    return el('div', { class: 'duo-row' }, b, el('small', {}, PLAYERS[0][0] + ' and ' + PLAYERS[1][0] + ' take turns on this device'));
  }
  function drawDuo(scored) {
    var bar = $('#duo-bar');
    if (!duo) { if (bar) bar.remove(); return; }
    if (!bar) { bar = el('div', { class: 'duo-bar', id: 'duo-bar', role: 'status', 'aria-live': 'polite' }); $('#play').prepend(bar); }
    bar.replaceChildren.apply(bar, PLAYERS.map(function (p, i) {
        return el('span', { class: 'duo-player' + (duo.turn === i ? ' is-turn' : '') + (scored === i ? ' is-scored' : '') },
          el('span', { class: 'duo-face', 'aria-hidden': 'true' }, p[0]), el('span', { class: 'duo-name' }, p[1]), el('b', {}, String(duo.score[i])));
      }).concat([el('span', { class: 'duo-turn' }, PLAYERS[duo.turn][0] + ' ' + PLAYERS[duo.turn][1] + '’s turn!')]));
  }
  function duoResult() {
    if (!duo) return '';
    var a = duo.score[0], b = duo.score[1];
    return el('p', { class: 'duo-result' }, a === b ? '🤝 A draw, ' + a + ' to ' + b + '! Well played, both of you!'
      : '🏆 ' + PLAYERS[a > b ? 0 : 1][0] + ' ' + PLAYERS[a > b ? 0 : 1][1] + ' wins, ' + Math.max(a, b) + ' to ' + Math.min(a, b) + '!');
  }

  /* ---------- Listen first ---------- */
  /* In the games where a sound asks the question, the answers stay closed until it has been
     heard to the end: from the start of each question (wait()) until its sound has played,
     and again while "Listen again" plays. A tap on a closed answer gets a wobble and a hint.
     The answers for each game: */
  var LISTEN = {
    mood: '#picks .pick', glass: '#glasses .choose', bunny: '.kind-pick', painter: '.shape-pick, .bead-pick',
    train: '.car-pick', safari: '.sign-card', passport: '.trip-pick', journey: '#picks .pick',
    genre: '#picks .pick', tempo: '#picks .pick', capo: '#picks .pick'
  };
  var waitFrom = 0, wasLocked = false;
  function listenSel() { return game && current && LISTEN[game.id]; }
  function locked() {
    var sel = listenSel();
    if (!sel || !MG.arcade.patient || $('#result').open) return false;
    // Only while there are answers to give (after an answer the game closes them itself).
    var open = Array.prototype.some.call($('#play').querySelectorAll(sel), function (b) { return !b.disabled; });
    if (!open) return false;
    if (MG.audio.busy() > 0.05) return true;
    if (!waitFrom) return false;
    // The question's sound has started since wait() and (busy is 0) ended: open.
    if (MG.audio.startedAt() >= waitFrom) { waitFrom = 0; return false; }
    // No sound at all (blocked by the browser, or it failed to load): open after a while.
    if (Date.now() - waitFrom < 6000) return true;
    waitFrom = 0;
    return false;
  }
  function watchListen() {
    var sel = listenSel(), on = locked(), play = $('#play');
    if (!play) return;
    if (sel && (on || wasLocked)) play.querySelectorAll(sel).forEach(function (b) {
      b.classList.toggle('is-wait', on);
      if (on) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
    });
    if (on !== wasLocked) {
      play.classList.toggle('is-listening', on);
      var pill = $('#listen-pill');
      if (on && !pill) document.body.appendChild(el('div', { class: 'listen-pill', id: 'listen-pill', role: 'status' }, el('span', { 'aria-hidden': 'true' }, '👂 '), 'Listen…'));
      else if (!on && pill) pill.remove();
    }
    wasLocked = on;
  }
  function nudge(b) {
    b.classList.remove('is-nudge');
    void b.offsetWidth;
    b.classList.add('is-nudge');
    var old = $('.wait-hint');
    if (old) old.remove();
    var r = b.getBoundingClientRect();
    var hint = el('div', { class: 'wait-hint', 'aria-hidden': 'true' }, '👂 Listen to the end first!');
    hint.style.left = Math.round(r.left + r.width / 2 + window.scrollX) + 'px';
    hint.style.top = Math.round(r.top + window.scrollY - 8) + 'px';
    document.body.appendChild(hint);
    setTimeout(function () { hint.remove(); }, 1500);
  }
  document.addEventListener('click', function (e) {
    var sel = listenSel();
    if (!sel || !e.target.closest) return;
    var b = e.target.closest(sel);
    if (!b || !$('#play').contains(b) || !locked()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    nudge(b);
    watchListen();
  }, true);
  setInterval(watchListen, 150);

  /* The level to play now: the first open level without a star, from the chosen difficulty on. */
  function nextLevel() {
    var id = MG.difficulty.has(game.id) ? MG.difficulty.current(game.id)
      : (game.levels.filter(function (l) { return !MG.progress.stars(game.id, l.id); })[0] || game.levels[0]).id;
    return game.levels.filter(function (l) { return l.id === id; })[0] || null;
  }

  function drawLevels() {
    $('#chooser-slot').replaceChildren(MG.levelChooser(game.id, game.levels, function (level) { play(level); }, drawLevels,
      { heading: game.heading, onPick: function () { var l = nextLevel(); if (l) play(l); else drawLevels(); } }));
    MG.starBar(MG.GAMES.filter(function (g) { return g.id === game.id; }));
  }

  function showLevels() {
    timers.clear();
    current = null;
    waitFrom = 0;
    watchListen();
    duo = null;
    drawDuo();
    game.stop();
    if ($('#result').open) $('#result').close();
    drawLevels();
    document.body.classList.remove('is-playing');
    $('#play').hidden = true;
    $('#new').hidden = true;
    $('#stats').replaceChildren();
    $('#start-screen').hidden = false;
    window.scrollTo(0, 0);
  }

  /* restart is true when Restart or Play again was pressed. */
  function play(level, restart) {
    timers.clear();
    game.stop();
    current = level;
    MG.streak.reset();
    MG.voice.stop();
    heard = [];
    duo = duoOn() ? { turn: 0, score: [0, 0] } : null;
    drawDuo();
    MG.progress.played(game.id);
    MG.difficulty.follow(game.id, level.id);
    // This runs from a tap, so it is the moment to allow sound.
    MG.audio.unlock().catch(function () { /* the game explains if it needs sound */ });
    if ($('#result').open) $('#result').close();
    document.body.classList.add('is-playing');
    $('#start-screen').hidden = true;
    $('#play').hidden = false;
    $('#new').hidden = false;
    window.scrollTo(0, 0);
    game.start(level, !!restart);
  }

  function pauseGame() {
    timers.pause();
    MG.audio.pause();
    if (game.pause) game.pause();
  }
  function resumeGame() {
    timers.resume();
    MG.audio.resume();
    if (game.resume) game.resume();
  }

  /* Reset: during play, or from the result. Restart this level, or start from Level 1.
     Stars are kept, so every finished level stays open. */
  function askReset(fromResult) {
    if (!current) return;
    if (game.plainRestart) { play(current, true); return; }
    if (fromResult) $('#result').close();
    else pauseGame();
    var first = game.levels[0];
    MG.resetMenu({
      level: function () { if (!fromResult) resumeGame(); play(current, true); },
      first: first ? function () { if (!fromResult) resumeGame(); play(first, true); } : null,
      cancel: fromResult ? function () { $('#result').showModal(); } : resumeGame,
      cancelText: fromResult ? 'Back to my result' : 'Keep playing'
    });
  }

  /* options: { id, levels: [{ id, name, about }], start(level), stop(), extra: node }
     pause() and resume() are optional, for anything that runs outside later() and the audio clock.
     plainRestart: the Reset button starts again at once (for a tool with no levels to win). */
  function init(options) {
    game = options;
    var info = MG.GAMES.filter(function (g) { return g.id === options.id; })[0];
    var screen = $('#start-screen');
    screen.appendChild(MG.banner(info, el('h1', {}, info.name),
      el('button', { type: 'button', class: 'btn', id: 'how', onclick: MG.guide.howTo }, 'How to play')));
    var choose = el('div', { class: 'choose' });
    if (options.extra) choose.appendChild(options.extra);
    choose.appendChild(el('div', { id: 'chooser-slot' }));
    if (options.after) choose.appendChild(options.after);
    if (duoCan()) choose.appendChild(duoToggle());
    screen.appendChild(choose);

    document.body.appendChild(el('dialog', { id: 'result', 'aria-labelledby': 'result-title' }));
    // Escape closes the result and goes back to the levels.
    $('#result').addEventListener('cancel', function (e) { e.preventDefault(); showLevels(); });
    $('#new').addEventListener('click', function () { askReset(false); });
    MG.guide.init({
      id: function () { return game.id; },
      playing: function () { return !!current; },
      pause: pauseGame,
      resume: resumeGame,
      /* One step back: a round, then the levels, then the main page. */
      back: function () {
        if (current) showLevels();
        else location.href = MG.base + 'index.html#games';
      }
    });
    showLevels();
    // From the main page (#go), the game starts at once: one tap from the card to playing.
    // A lesson of the course (#play=level) starts that level, even one not reached yet.
    var asked = (location.hash.match(/^#play=([\w-]+)$/) || [])[1];
    var go = asked ? game.levels.filter(function (l) { return l.id === asked; })[0] || null
      : location.hash === '#go' && MG.difficulty.get(game.id) && nextLevel();
    if (location.hash === '#go' || asked) history.replaceState(null, '', location.pathname + location.search);
    MG.guide.firstTime(go ? function () { autoStart(go); } : null);
  }

  /* Sound needs a tap on this page in some browsers. If it cannot start, one big button starts the level. */
  function autoStart(level) {
    var ctx = MG.audio.context();
    var ready = !ctx || ctx.state === 'running' ? Promise.resolve() : Promise.race([
      ctx.resume(), new Promise(function (r) { setTimeout(r, 300); })]);
    ready.catch(function () {}).then(function () {
      if (current) return;
      if (!ctx || ctx.state === 'running') { play(level); return; }
      $('#chooser-slot').prepend(el('button', {
        type: 'button', class: 'btn primary big tap-to-play', onclick: function () { play(level); }
      }, '▶ Play: ' + level.name));
      $('.tap-to-play').focus();
    });
  }

  /* The sticker a level gives, shown on the result screen and in the main page's sticker book. */
  function sticker(levelId, shiny, label) {
    var art = el('span', { class: 'sticker' + (shiny ? ' is-shiny' : ''), role: 'img', 'aria-label': label });
    art.innerHTML = MG.levelArt(game.id, levelId);
    return art;
  }

  /* What is new since the last time: a sticker, a shiny sticker, or a best score. */
  function news(before, stars) {
    if (!stars) return before ? el('p', { class: 'result-best' }, 'Your best: ' + new Array(before + 1).join('★')) : null;
    if (!before) return el('div', { class: 'result-news' }, sticker(current.id, stars === 3, 'New sticker'),
      el('b', {}, stars === 3 ? '✨ A shiny new sticker for your book!' : '🎉 A new sticker for your book!'));
    if (stars === 3 && before < 3) return el('div', { class: 'result-news' }, sticker(current.id, true, 'Shiny sticker'),
      el('b', {}, '✨ Your sticker is shiny now!'));
    if (stars > before) return el('p', { class: 'result-best is-new' }, '⭐ New best!');
    return el('p', { class: 'result-best' }, 'Your best: ' + new Array(before + 1).join('★'));
  }

  /* result: { stars, title, text }
     The result always has one big button for the best next step: the next level, the next
     game once every level has a star, or Play again when there was no star. */
  function finish(result) {
    if (!current) return;
    timers.clear();
    var before = MG.progress.stars(game.id, current.id);
    MG.progress.save(game.id, current.id, result.stars);
    var info = MG.GAMES.filter(function (g) { return g.id === game.id; })[0];
    var step = MG.difficulty.after(game.id, current.id, result.stars);
    var next = step.level && game.levels.filter(function (l) { return l.id === step.level; })[0];
    var box = $('#result'), up = null;
    var again = el('button', { type: 'button', class: 'btn big', id: 'play-again', onclick: function () { play(current, true); } }, '🔁 Play again');
    var row = el('div', { class: 'row result-row' });
    if (next) {
      var n = MG.difficulty.number(game.id, next.id);
      row.appendChild(el('button', { type: 'button', class: 'btn primary big', id: 'next-level', onclick: function () { play(next); } },
        '▶ ' + (n ? 'Level ' + n + ': ' : 'Next: ') + next.name));
      if (step.tier) {
        var d = MG.difficulty.info(step.tier);
        up = el('p', { class: 'result-up' }, d.face + ' Well done! ' + d.name + ' levels are open now.');
      }
    } else if (step.game) {
      up = el('p', { class: 'result-up is-done' }, '🏆 You finished ' + info.name + '!');
      row.appendChild(el('a', { class: 'btn primary big', id: 'next-game', href: MG.base + MG.playHref(step.game) },
        '▶ Next game: ' + step.game.name));
    } else {
      if (result.stars && MG.difficulty.complete(game.id)) up = el('p', { class: 'result-up is-done' }, '🏆 You finished ' + info.name + '!');
      again.classList.add('primary');
    }
    row.appendChild(again);
    // The result covers the Back button at the top, so the way out is here too.
    row.appendChild(el('div', { class: 'result-exits' },
      game.plainRestart ? null : el('button', { type: 'button', class: 'btn small', id: 'result-reset', onclick: function () { askReset(true); } }, el('span', { 'aria-hidden': 'true' }, '↺ '), 'Reset game'),
      el('button', { type: 'button', class: 'btn small', id: 'result-levels', onclick: showLevels }, el('span', { 'aria-hidden': 'true' }, '‹ '), 'All levels'),
      el('a', { class: 'btn small', id: 'result-home', href: MG.base + 'index.html#games' }, el('span', { 'aria-hidden': 'true' }, '🏠 '), 'All games')));
    box.replaceChildren(starRow(result.stars, 'big'), el('h2', { id: 'result-title' }, result.title), duoResult(), news(before, result.stars) || '',
      up || '', el('p', {}, result.text), recap(), row);
    box.showModal();
    if (result.stars) MG.fx.confetti();
    MG.voice.result(result.title, result.stars, up ? up.textContent : '');
  }

  /* "What you heard": every sound of the round, named, with a button to hear it again. */
  function recap() {
    if (!heard.length) return '';
    var list = heard.slice(), ol = el('ol');
    list.forEach(function (h, i) {
      ol.appendChild(el('li', { class: h.good ? 'is-right' : 'is-wrong' },
          el('span', { class: 'recap-mark', 'aria-label': h.good ? 'right' : 'wrong' }, h.good ? '✓' : '✕'),
          el('span', { class: 'recap-text' }, h.text),
          h.replay ? el('button', { type: 'button', class: 'btn small recap-play', 'aria-label': 'Hear number ' + (i + 1) + ' again',
            onclick: function () { MG.audio.unlock().then(h.replay).catch(function () {}); } }, '🔊') : null));
    });
    return el('details', { class: 'recap', id: 'recap' },
      el('summary', {}, '🎧 What you heard (' + list.filter(function (h) { return h.good; }).length + ' of ' + list.length + ' right)'), ol);
  }

  /* Easy is gentle: a mistake costs no life, the game slows down a little and a missed
     one comes back, so every round can be finished. Stars come from the slips. */
  function gentle() { return !!current && MG.difficulty.tierOf(game.id, current.id) === 'easy'; }
  function gentleStars(slips) { return slips <= 1 ? 3 : slips <= 3 ? 2 : 1; }

  MG.arcade = {
    init: init,
    finish: finish,
    /* Runs later, unless the player has left or restarted by then. */
    later: timers.later,
    /* Starts the level again. */
    restart: function () { if (current) play(current, true); },
    /* The level being played, or null. */
    level: function () { return current ? current.id : null; },
    /* The Reset menu, as if the Reset button had been pressed. */
    reset: function () { askReset($('#result').open); },
    /* The bar at the top of the screen. */
    progress: function (value, max, text) { if (current) MG.bar(value, max, text); },
    stats: function (values) {
      $('#stats').replaceChildren.apply($('#stats'), Object.keys(values).filter(function (k) { return values[k] !== null; }).map(function (k) {
        return el('div', {}, el('span', {}, k), el('b', {}, values[k]));
      }));
    },
    /* Saves stars during play, without a result screen. Returns true for a new best. */
    award: function (level, stars) {
      var before = MG.progress.stars(game.id, level);
      return MG.progress.save(game.id, level, stars) > before;
    },
    gentle: gentle,
    /* Remembers one sound of the round for the recap: what it was, if the answer was right,
       and how to play it again. */
    heard: function (text, good, replay) {
      heard.push({ text: text, good: !!good, replay: replay || null });
      if (!duo) return;
      var who = duo.turn;
      if (good) duo.score[who]++;
      duo.turn = 1 - who;
      drawDuo(good ? who : -1);
    },
    /* Two players: { turn, score } or null. */
    duo: function () { return duo ? { turn: duo.turn, score: duo.score.slice() } : null; },
    gentleStars: gentleStars,
    /* Hearts for the stats, or nothing in a gentle round. */
    hearts: function (lives, max) {
      return gentle() ? null : new Array(lives + 1).join('❤️') + new Array(max - lives + 1).join('🤍');
    },
    calm: calm,
    /* A new question whose sound is about to play: its answers wait until it has been heard. */
    wait: function () { waitFrom = Date.now(); watchListen(); },
    /* True while the answers are waiting for the sound. */
    waiting: function () { return locked(); },
    /* false lets answers be tapped at once (the automatic tests). */
    patient: true
  };
})();
