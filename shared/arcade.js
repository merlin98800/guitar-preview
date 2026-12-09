/* The steps every music game shares: choose a level, play, see your stars.
   Also the confetti and spark effects. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Effects ---------- */
  var COLORS = ['#ff7a59', '#ffc46b', '#ff5fa2', '#b388ff', '#6ff0c0', '#74c7ff'];
  var canvas = null, pen = null, bits = [], last = 0;

  function drawFx(now) {
    var dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    bits = bits.filter(function (b) {
      b.life -= dt;
      if (b.life <= 0) return false;
      b.vy += b.gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.spin * dt;
      pen.save();
      pen.translate(b.x, b.y);
      pen.rotate(b.angle);
      pen.globalAlpha = Math.min(1, b.life * 2);
      pen.fillStyle = b.color;
      pen.beginPath();
      if (b.pick) { // confetti shaped like guitar picks
        pen.scale(1, Math.cos(b.angle * 2));
        pen.moveTo(0, b.size);
        pen.quadraticCurveTo(-b.size * 1.2, -b.size * 0.6, -b.size * 0.6, -b.size * 0.8);
        pen.quadraticCurveTo(0, -b.size * 1.1, b.size * 0.6, -b.size * 0.8);
        pen.quadraticCurveTo(b.size * 1.2, -b.size * 0.6, 0, b.size);
      } else pen.arc(0, 0, b.size * Math.min(1, b.life * 2), 0, 7);
      pen.fill();
      pen.restore();
      return true;
    });
    if (bits.length) requestAnimationFrame(drawFx);
  }

  function addBits(list) {
    if (calm) return;
    if (!canvas) {
      canvas = el('canvas', { class: 'fx', 'aria-hidden': 'true' });
      pen = canvas.getContext('2d');
    }
    // An open dialog covers the page, so draw inside it.
    var host = $('dialog[open]') || document.body;
    if (canvas.parentNode !== host) host.appendChild(canvas);
    if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    var idle = !bits.length;
    bits = bits.concat(list).slice(-400);
    if (idle) {
      last = performance.now();
      requestAnimationFrame(drawFx);
    }
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  MG.fx = {
    /* Sparks from the middle of an element. */
    burst: function (node, color, count) {
      var r = node.getBoundingClientRect(), list = [];
      for (var i = 0; i < (count || 22); i++) {
        var a = rand(0, 6.3), v = rand(60, 330);
        list.push({
          x: r.left + r.width / 2, y: r.top + r.height / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          gravity: 300, life: rand(0.4, 0.9), size: rand(2, 6), angle: 0, spin: 0, color: color || MG.pick(COLORS)
        });
      }
      addBits(list);
    },
    confetti: function () {
      var list = [];
      for (var i = 0; i < 130; i++) {
        var left = i % 2 === 0;
        list.push({
          x: left ? -10 : window.innerWidth + 10, y: window.innerHeight * rand(0.35, 0.75),
          vx: (left ? 1 : -1) * rand(0.1, 0.75) * window.innerWidth, vy: -rand(250, 900),
          gravity: 900, life: rand(1.6, 3), size: rand(6, 12), angle: rand(0, 6), spin: rand(-7, 7),
          color: MG.pick(COLORS), pick: true
        });
      }
      addBits(list);
    }
  };

  /* ---------- Game flow ---------- */
  function starRow(n, cls) {
    var row = el('span', { class: 'stars ' + (cls || ''), role: 'img', 'aria-label': n + ' of 3 stars' });
    for (var i = 0; i < 3; i++) row.appendChild(el('span', { class: i < n ? 'on' : null, 'aria-hidden': 'true' }, '★'));
    return row;
  }

  var game = null, current = null, timers = MG.makeTimers();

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

  /* options: { id, levels: [{ id, name, about }], start(level), stop(), extra: node }
     pause() and resume() are optional, for anything that runs outside later() and the audio clock. */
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
    screen.appendChild(choose);

    document.body.appendChild(el('dialog', { id: 'result', 'aria-labelledby': 'result-title' }));
    // Escape closes the result and goes back to the levels.
    $('#result').addEventListener('cancel', function (e) { e.preventDefault(); showLevels(); });
    $('#new').addEventListener('click', function () { if (current) play(current, true); });
    MG.guide.init({
      id: function () { return game.id; },
      playing: function () { return !!current; },
      pause: function () {
        timers.pause();
        MG.audio.pause();
        if (game.pause) game.pause();
      },
      resume: function () {
        timers.resume();
        MG.audio.resume();
        if (game.resume) game.resume();
      },
      /* One step back: a round, then the levels, then the main page. */
      back: function () {
        if (current) showLevels();
        else location.href = MG.base + 'index.html#games';
      }
    });
    showLevels();
    // From the main page (#go), the game starts at once: one tap from the card to playing.
    var go = location.hash === '#go' && MG.difficulty.get(game.id) && nextLevel();
    if (location.hash === '#go') history.replaceState(null, '', location.pathname + location.search);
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
      el('button', { type: 'button', class: 'btn small', id: 'result-levels', onclick: showLevels }, el('span', { 'aria-hidden': 'true' }, '‹ '), 'All levels'),
      el('a', { class: 'btn small', id: 'result-home', href: MG.base + 'index.html#games' }, el('span', { 'aria-hidden': 'true' }, '🏠 '), 'All games')));
    box.replaceChildren(starRow(result.stars, 'big'), el('h2', { id: 'result-title' }, result.title), news(before, result.stars) || '',
      up || '', el('p', {}, result.text), row);
    box.showModal();
    if (result.stars) MG.fx.confetti();
    MG.voice.result(result.title, result.stars, up ? up.textContent : '');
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
    gentleStars: gentleStars,
    /* Hearts for the stats, or nothing in a gentle round. */
    hearts: function (lives, max) {
      return gentle() ? null : new Array(lives + 1).join('❤️') + new Array(max - lives + 1).join('🤍');
    },
    calm: calm
  };
})();
