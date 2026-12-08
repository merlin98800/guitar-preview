/* Snake Notes: each snake is a note, one piece for every beat. Listen, then hold the
   button for as many beats as the snake is long. Sleeping snakes are rests: wait! */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var LONGEST = 6; // beats; holding longer than this lets go by itself

  /* lengths: note lengths in beats. each: snakes in one round. rest: a sleeping snake in the middle. */
  var LEVELS = {
    longshort: { lengths: [1, 4], bpm: 72, rounds: 8, each: 1, rest: false },
    three: { lengths: [1, 2, 4], bpm: 76, rounds: 9, each: 1, rest: false },
    rests: { lengths: [1, 2, 4], bpm: 80, rounds: 4, each: 3, rest: true }
  };
  var NAMES = { 1: 'Short', 2: 'Long', 4: 'Very long' };

  /* Rounds of cards: [[{ beats, rest }]]. Each length comes up about as often as the others. */
  function makeRounds(levelId) {
    var L = LEVELS[levelId], notes = [], need = L.rounds * (L.rest ? 2 : 1);
    while (notes.length < need) notes = notes.concat(L.lengths);
    for (var tries = 0; tries < 100; tries++) {
      notes = MG.shuffle(notes.slice(0, need));
      if (!notes.some(function (n, i) { return i > 1 && n === notes[i - 1] && n === notes[i - 2]; })) break;
    }
    var out = [];
    for (var r = 0; r < L.rounds; r++) {
      out.push(L.rest
        ? [{ beats: notes[r * 2] }, { beats: Math.random() < 0.5 ? 1 : 2, rest: true }, { beats: notes[r * 2 + 1] }]
        : [{ beats: notes[r] }]);
    }
    return out;
  }
  /* The note length closest to how long the button was held. Halfway is measured in
     ratios, so 1.4 beats is nearer 1 than 2. */
  function judge(held, lengths) {
    var best = lengths[0];
    lengths.forEach(function (n) { if (Math.abs(Math.log(held / n)) < Math.abs(Math.log(held / best))) best = n; });
    return best;
  }
  function starsFor(score) { return score >= 0.9 ? 3 : score >= 0.7 ? 2 : score >= 0.5 ? 1 : 0; }
  MG.snake = {
    LEVELS: LEVELS, makeRounds: makeRounds, judge: judge, starsFor: starsFor,
    state: function () { return { phase: phase, card: cards[at] || null }; }
  };

  var level = null, rounds = [], round = 0, cards = [], at = 0, phase = 'off', right = 0, total = 0;
  var held = null, frame = 0, session = 0, piano = null;

  function beat() { return 60 / LEVELS[level.id].bpm; }

  /* A small note picture: quarter, half or whole note, or a rest. */
  function noteSvg(card) {
    var ink = '#2a0e1c', svg = '<svg viewBox="0 0 40 50" aria-hidden="true">';
    if (card.rest) {
      svg += '<path transform="translate(20 25) scale(1.1)" d="M-4 -20L6 -7Q-2 0 7 12Q-6 7 -1 19Q-13 10 -3 6L-7 1Q1 -6 -4 -20Z" fill="' + ink + '"/>';
      if (card.beats === 2) svg = '<svg viewBox="0 0 40 50" aria-hidden="true"><path d="M6 22H34" stroke="' + ink + '" stroke-width="2"/><rect x="11" y="22" width="18" height="8" fill="' + ink + '"/>';
    } else {
      var hollow = card.beats > 1;
      svg += '<ellipse cx="17" cy="36" rx="9" ry="6.5" transform="rotate(-20 17 36)" fill="' + (hollow ? '#fff' : ink) + '" stroke="' + ink + '" stroke-width="' + (hollow ? 3 : 1) + '"/>';
      if (card.beats < 4) svg += '<path d="M25 34V6" stroke="' + ink + '" stroke-width="3"/>';
    }
    return svg + '</svg>';
  }
  function snakeBody(n, sleeping) {
    var body = el('div', { class: 'snake' + (sleeping ? ' is-sleeping' : '') });
    for (var i = 0; i < n; i++) body.appendChild(el('i', {}, sleeping ? '' : i + 1));
    body.appendChild(el('b', { 'aria-hidden': 'true' }, sleeping ? '💤' : ''));
    return body;
  }
  function drawCards() {
    $('#cards').replaceChildren.apply($('#cards'), cards.map(function (c, i) {
      var label = c.rest ? 'Rest: ' + c.beats + (c.beats === 1 ? ' beat' : ' beats') : NAMES[c.beats] + ': ' + c.beats + (c.beats === 1 ? ' beat' : ' beats');
      var card = el('li', { class: 'snake-card' + (c.rest ? ' is-rest' : ''), 'data-card': i, 'aria-label': label },
        snakeBody(c.beats, c.rest), el('span', { class: 'snake-label' }, el('span', { class: 'note-pic' }), label));
      card.querySelector('.note-pic').innerHTML = noteSvg(c);
      return card;
    }));
  }
  function cardNode(i) { return $('.snake-card[data-card="' + i + '"]'); }
  function mark(i, cls) {
    document.querySelectorAll('.snake-card.is-now').forEach(function (n) { n.classList.remove('is-now'); });
    if (cls && cardNode(i)) cardNode(i).classList.add(cls);
  }
  function grow(n) { $('#grow').replaceWith(Object.assign(snakeBody(n), { id: 'grow' })); }

  function stats() {
    var L = LEVELS[level.id];
    MG.arcade.stats({ Right: right + '/' + total, Round: Math.min(round + 1, L.rounds) + '/' + L.rounds });
    MG.arcade.progress(round, L.rounds, 'Round ' + Math.min(round + 1, L.rounds) + ' of ' + L.rounds);
  }

  /* The game plays the snakes first, with a click on every beat. */
  function demo() {
    var ctx = MG.audio.context();
    if (!ctx) return;
    MG.audio.stopAll();
    phase = 'demo';
    $('#hold').disabled = true;
    $('#listen').disabled = true;
    $('#next').hidden = true;
    cards.forEach(function (c, i) { cardNode(i).classList.remove('is-right', 'is-wrong'); });
    grow(0);
    MG.say('Listen and watch…');
    var me = ++session, b = beat(), start = ctx.currentTime + 0.4, t = start;
    cards.forEach(function (c, i) {
      for (var k = 0; k < c.beats; k++) MG.audio.click(t + k * b, k === 0);
      if (!c.rest) MG.audio.playPitch('piano', 67, t, c.beats * b * 0.92);
      MG.arcade.later(function () { if (session === me) mark(i, 'is-now'); }, (t - ctx.currentTime) * 1000);
      t += c.beats * b;
    });
    MG.arcade.later(function () {
      if (session !== me) return;
      mark(-1);
      phase = 'turn';
      at = 0;
      $('#listen').disabled = false;
      activate();
    }, (t - ctx.currentTime + 0.3) * 1000);
  }

  /* The next card becomes the one to play. A rest passes by itself. */
  function activate() {
    if (at >= cards.length) return endRound();
    var c = cards[at], me = session;
    mark(at, 'is-now');
    grow(0);
    $('#hold').disabled = false;
    if (!c.rest) {
      MG.say(cards.length > 1 ? 'Your turn! Hold for snake ' + (at + 1) + '.' : 'Your turn! Hold the button as long as the snake.');
      return;
    }
    MG.say('Shh… the snake is sleeping. Wait!');
    var ctx = MG.audio.context(), b = beat(), card = at;
    if (ctx) for (var k = 0; k < c.beats; k++) MG.audio.click(ctx.currentTime + 0.05 + k * b, false);
    MG.arcade.later(function () {
      if (session !== me || at !== card || phase !== 'turn') return;
      score(true, 'The snake slept. Good waiting!');
    }, c.beats * b * 1000 + 50);
  }

  function score(good, text) {
    total++;
    if (good) right++;
    cardNode(at).classList.add(good ? 'is-right' : 'is-wrong');
    cards[at].good = good;
    MG.say(text, good ? 'good' : 'bad');
    if (good) MG.audio.feedback(true);
    at++;
    stats();
    session++; // ends a sleeping snake's wait
    MG.arcade.later(activate, 650);
  }

  function down(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (phase !== 'turn' || held || at >= cards.length || $('#hold').disabled) return;
    MG.audio.unlock().catch(function () {});
    var c = cards[at];
    if (c.rest) return score(false, 'Oops! That snake was sleeping. A rest means wait.');
    var node = null;
    try { node = MG.audio.playPitch('piano', 67, 0, LONGEST * beat()); } catch (err) { /* no sound */ }
    held = { start: performance.now(), node: node, beats: 0 };
    $('#hold').classList.add('is-down');
    grow(1);
    MG.audio.click(0, true);
    frame = requestAnimationFrame(tick);
  }
  function tick() {
    if (!held) return;
    var beats = (performance.now() - held.start) / 1000 / beat();
    if (Math.floor(beats) > held.beats) {
      held.beats = Math.floor(beats);
      if (held.beats < LONGEST) { MG.audio.click(0, false); grow(held.beats + 1); }
    }
    if (beats >= LONGEST) return up();
    frame = requestAnimationFrame(tick);
  }
  function up(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!held) return;
    cancelAnimationFrame(frame);
    var beats = (performance.now() - held.start) / 1000 / beat();
    try { if (held.node) held.node.stop(); } catch (err) { /* already stopped */ }
    held = null;
    $('#hold').classList.remove('is-down');
    $('#hold').disabled = true;
    var want = cards[at].beats, got = judge(beats, LEVELS[level.id].lengths);
    score(got === want, got === want ? MG.pick(['Ssss-uper! ', 'Just right! ', 'Perfect length! ']) + want + (want === 1 ? ' beat.' : ' beats.')
      : (got > want ? 'Too long! ' : 'Too short! ') + 'That snake has ' + want + (want === 1 ? ' piece: 1 beat.' : ' pieces: ' + want + ' beats.'));
  }

  function endRound() {
    phase = 'done';
    mark(-1);
    $('#hold').disabled = true;
    round++;
    stats();
    var all = cards.every(function (c) { return c.good; });
    if (all) {
      MG.fx.burst($('#cards'), '#3ddc97', 30);
      MG.arcade.later(next, 1300);
    } else {
      $('#next').hidden = false;
    }
  }

  function next() {
    var L = LEVELS[level.id];
    if (round >= L.rounds) {
      var s = total ? right / total : 0;
      MG.arcade.finish({
        stars: starsFor(s), title: right + ' of ' + total + ' snakes just right',
        text: s >= 0.9 ? 'You know how long every note lasts!' : 'Tip: count out loud while you hold: one, two, three, four.'
      });
      return;
    }
    cards = rounds[round];
    drawCards();
    stats();
    var me = session;
    piano.then(function () { if (session === me) MG.arcade.later(demo, 300); });
  }

  var hold = $('#hold');
  hold.addEventListener('pointerdown', function (e) { try { hold.setPointerCapture(e.pointerId); } catch (err) { /* synthetic event */ } down(e); });
  hold.addEventListener('pointerup', up);
  hold.addEventListener('pointercancel', up);
  hold.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // Space or Enter also hold, unless another button has the focus.
  function holdKey(e) {
    var f = document.activeElement;
    return (e.code === 'Space' || e.code === 'Enter') && !$('dialog[open]') && !(f && f.tagName === 'BUTTON' && f !== hold);
  }
  document.addEventListener('keydown', function (e) {
    if (!holdKey(e) || e.repeat || phase !== 'turn') return;
    down(e);
  });
  document.addEventListener('keyup', function (e) { if (holdKey(e)) up(e); });
  $('#listen').addEventListener('click', function () {
    if (held) return;
    if (phase === 'turn' && at > 0) MG.say('Finish these snakes first. Then you can hear them again.');
    else if (phase === 'turn') demo();
    else if (phase === 'done') demoOnly();
  });
  /* After a round: play it again just to listen. */
  function demoOnly() {
    var ctx = MG.audio.context();
    if (!ctx) return;
    MG.audio.stopAll();
    var b = beat(), t = ctx.currentTime + 0.3;
    cards.forEach(function (c) {
      for (var k = 0; k < c.beats; k++) MG.audio.click(t + k * b, k === 0);
      if (!c.rest) MG.audio.playPitch('piano', 67, t, c.beats * b * 0.92);
      t += c.beats * b;
    });
  }
  $('#next').addEventListener('click', next);

  MG.arcade.init({
    id: 'snake',
    levels: [
      { id: 'longshort', name: 'Long or short', about: 'Short snakes are 1 beat. Long snakes are 4 beats' },
      { id: 'three', name: 'Three snakes', about: '1, 2 or 4 beats: quarter, half and whole notes' },
      { id: 'rests', name: 'Sleeping snakes', about: 'Three snakes in a row. Wait while a snake sleeps!' }
    ],
    start: function (which) {
      level = which;
      session++;
      round = right = total = 0;
      held = null;
      phase = 'off';
      rounds = makeRounds(level.id);
      piano = MG.audio.loadPlayable('piano');
      next();
    },
    stop: function () {
      session++;
      phase = 'off';
      cancelAnimationFrame(frame);
      held = null;
      MG.audio.stopAll();
    }
  });
})();
