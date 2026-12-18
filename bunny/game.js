/* Bouncy or Smooth: articulation, how notes are played.
   Short, bouncy notes (staccato) hop like the bunny. Long, smooth notes (legato) glide like
   the snail. Strong notes (accents) stomp like the elephant. Sort the tunes you hear,
   and copy them on the pad: tap for a short note, hold for a long one. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth;

  var KINDS = {
    bouncy: { name: 'Bouncy', face: '🐰', word: 'staccato', about: 'short, bouncy notes: staccato' },
    smooth: { name: 'Smooth', face: '🐌', word: 'legato', about: 'long, smooth notes: legato' },
    stomp: { name: 'Stompy', face: '🐘', word: 'accents', about: 'some notes strong and loud: accents' }
  };
  /* sort: which kind is the tune? copy: play the short and long notes back.
     kinds: the answers. halves: the tune changes in the middle. show: the pattern is drawn while it plays. */
  var LEVELS = {
    sort: { kind: 'sort', kinds: ['bouncy', 'smooth'], rounds: 8 },
    copy: { kind: 'copy', length: [3, 3], rounds: 5, show: true },
    stomp: { kind: 'sort', kinds: ['bouncy', 'smooth', 'stomp'], rounds: 8 },
    copy4: { kind: 'copy', length: [4, 5], rounds: 5, show: false },
    mixed: { kind: 'sort', kinds: ['bouncy', 'smooth'], halves: true, rounds: 8 },
    copy6: { kind: 'copy', length: [5, 6], rounds: 5, show: false }
  };
  var TUNES = [[67, 69, 71, 72, 71, 69, 67, 64], [60, 64, 67, 72, 67, 64, 60, 62], [72, 71, 69, 67, 65, 64, 62, 60], [64, 65, 67, 67, 65, 64, 62, 64]];
  /* A short note is a tap, under a third of a second. */
  var SHORT = 0.3;

  /* The notes of a tune played a kind of way: [{ midi, at, dur, gain }]. */
  function phrase(tune, kinds) {
    var out = [], t = 0;
    tune.forEach(function (m, i) {
      var kind = kinds[Math.floor(i * kinds.length / tune.length)];
      var gap = kind === 'smooth' ? 0.5 : 0.42;
      out.push({
        midi: m, at: t,
        dur: kind === 'bouncy' ? 0.11 : kind === 'smooth' ? gap + 0.03 : 0.26,
        gain: kind === 'stomp' ? (i % 4 === 0 || i % 4 === 2 ? 1 : 0.22) : 0.6,
        kind: kind
      });
      t += gap;
    });
    return out;
  }
  /* A copy pattern: 'S' short and 'L' long, with at least one of each. */
  function pattern(len) {
    var p;
    do {
      p = [];
      for (var i = 0; i < len; i++) p.push(Math.random() < 0.5 ? 'S' : 'L');
    } while (p.indexOf('S') < 0 || p.indexOf('L') < 0);
    return p;
  }
  function lengthOf(secs) { return secs < SHORT ? 'S' : 'L'; }
  function copyNotes(r) {
    var out = [], t = 0;
    r.pattern.forEach(function (p, i) {
      out.push({ midi: r.tune[i % r.tune.length], at: t, dur: p === 'S' ? 0.12 : 0.75, gain: 0.6, kind: p === 'S' ? 'bouncy' : 'smooth' });
      t += p === 'S' ? 0.45 : 0.95;
    });
    return out;
  }
  function makeRound(levelId, n) {
    var L = LEVELS[levelId], r = { tune: TUNES[(n + Math.floor(Math.random() * TUNES.length)) % TUNES.length] };
    if (L.kind === 'copy') {
      r.pattern = pattern(L.length[0] + Math.floor(Math.random() * (L.length[1] - L.length[0] + 1)));
      r.notes = copyNotes(r);
      r.mine = [];
      return r;
    }
    if (L.halves) {
      r.answer = MG.pick([['bouncy', 'smooth'], ['smooth', 'bouncy'], ['bouncy', 'bouncy'], ['smooth', 'smooth']]);
      r.choices = [['bouncy', 'smooth'], ['smooth', 'bouncy'], ['bouncy', 'bouncy'], ['smooth', 'smooth']];
    } else {
      r.answer = [L.kinds[Math.floor(Math.random() * L.kinds.length)]];
      r.choices = L.kinds.map(function (k) { return [k]; });
    }
    r.notes = phrase(r.tune, r.answer);
    return r;
  }
  MG.bunny = { LEVELS: LEVELS, KINDS: KINDS, SHORT: SHORT, phrase: phrase, pattern: pattern, lengthOf: lengthOf, makeRound: makeRound };

  var level = null, round = null, played = 0, slips = 0, roundSlips = 0;
  MG.bunny.current = function () { return round; };

  function play(notes, show) {
    if (!A.context()) return 0;
    A.stopAll();
    var t0 = A.context().currentTime + 0.15, r = round;
    notes.forEach(function (n, i) {
      S.play('sing', n.midi, t0 + n.at, n.dur, n.gain);
      MG.arcade.later(function () {
        if (round !== r) return;
        bounce(show ? n.kind : null, n.gain > 0.9);
        if (show) addCrumb(n.kind === 'bouncy' ? 'S' : 'L', i, true);
      }, Math.round((n.at + 0.15) * 1000));
    });
    var last = notes[notes.length - 1];
    return last.at + last.dur + 0.2;
  }
  function bounce(kind, strong) {
    var w = $('#walkers .walker-' + (kind || 'note'));
    if (!w) return;
    w.classList.remove('is-move', 'is-strong');
    void w.offsetWidth;
    w.classList.add('is-move');
    if (strong) w.classList.add('is-strong');
  }
  function addCrumb(p, i, demo) {
    var trail = $('#trail');
    if (demo && i === 0) trail.replaceChildren();
    trail.appendChild(el('span', { class: 'crumb is-' + (p === 'S' ? 'short' : 'long') + (demo ? ' is-demo' : '') }, p === 'S' ? '🐰' : '🐌'));
  }

  function drawWalkers(kind) {
    var list = kind === 'copy' ? ['bouncy', 'smooth'] : [];
    $('#walkers').replaceChildren.apply($('#walkers'), [el('span', { class: 'walker walker-note' }, '🎵')].concat(list.map(function (k) {
      return el('span', { class: 'walker walker-' + k }, KINDS[k].face);
    })));
  }
  function label(answer) { return answer.map(function (k) { return KINDS[k].face; }).join(answer.length > 1 ? ' → ' : ''); }
  function words(answer) {
    if (answer.length === 1) return KINDS[answer[0]].about;
    return answer[0] === answer[1] ? KINDS[answer[0]].name.toLowerCase() + ' all the way' : KINDS[answer[0]].name.toLowerCase() + ', then ' + KINDS[answer[1]].name.toLowerCase();
  }

  function stats() {
    var n = LEVELS[level.id].rounds;
    MG.arcade.stats({ Tune: Math.min(played + 1, n) + '/' + n, Oops: slips });
    MG.arcade.progress(played, n, 'Tune ' + Math.min(played + 1, n) + ' of ' + n);
  }

  function newRound() {
    var L = LEVELS[level.id];
    round = makeRound(level.id, played);
    roundSlips = 0;
    var r = round, copy = L.kind === 'copy';
    drawWalkers(L.kind);
    $('#trail').replaceChildren();
    $('#pad-row').hidden = !copy;
    $('#clear').hidden = !copy;
    $('#check').hidden = true;
    $('#picks').hidden = copy;
    if (!copy) {
      $('#picks').replaceChildren.apply($('#picks'), r.choices.map(function (c) {
        return el('button', { type: 'button', class: 'btn big pick kind-pick', 'data-answer': c.join('-'), onclick: function () { answer(c); } },
          el('span', { class: 'kind-face', 'aria-hidden': 'true' }, label(c)),
          el('small', {}, c.length > 1 ? (c[0] === c[1] ? KINDS[c[0]].name + ' all the way' : KINDS[c[0]].name + ', then ' + KINDS[c[1]].name.toLowerCase()) : KINDS[c[0]].name));
      }));
      MG.say(L.halves ? 'Listen! Does the tune change in the middle?' : 'Listen! Is the tune ' + L.kinds.map(function (k) { return KINDS[k].name.toLowerCase(); }).join(' or ') + '?');
    } else {
      MG.say(L.show ? 'Listen and watch. Then copy it: tap for a bunny hop, hold for a snail glide.' : 'Listen. Then copy it on the pad: tap for short, hold for long.');
    }
    stats();
    MG.arcade.wait();
    MG.arcade.later(function () { if (round === r) listen(); }, 700);
  }
  function listen() {
    if (!round) return;
    var r = round, L = LEVELS[level.id];
    A.unlock().then(function () {
      if (round !== r) return;
      if (L.kind === 'copy') { r.mine = []; $('#trail').replaceChildren(); }
      var secs = play(r.notes, L.kind === 'copy' && L.show);
      if (L.kind === 'copy') MG.arcade.later(function () { if (round === r && !r.mine.length) $('#trail').replaceChildren(); }, Math.round(secs * 1000) + 600);
    }).catch(function () {});
  }

  function answer(c) {
    if (!round || round.done) return;
    var r = round, good = c.join('-') === r.answer.join('-');
    r.done = true;
    played++;
    if (!good) slips++;
    $('#picks').querySelectorAll('.pick').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.answer === r.answer.join('-')) b.classList.add('is-right');
      else if (b.dataset.answer === c.join('-')) b.classList.add('is-wrong');
    });
    A.feedback(good);
    MG.arcade.heard(label(r.answer) + ' ' + words(r.answer), good, function () { play(r.notes, false); });
    if (good) MG.say(MG.pick(['Yes! ', 'Good listening! ', 'That’s it! ']) + 'It was ' + words(r.answer) + '.', 'good');
    else {
      MG.say('It was ' + words(r.answer) + '. Listen again!', 'bad');
      MG.arcade.later(function () { if (round === r) play(r.notes, false); }, 1000);
    }
    stats();
    MG.arcade.later(function () { if (round === r) next(); }, good ? 2200 : 1000 + r.notes.slice(-1)[0].at * 1000 + 2400);
  }

  /* The pad: press and hold. The length decides the note. */
  var stopNote = null, pressedAt = 0;
  function press(e) {
    if (!round || round.done || LEVELS[level.id].kind !== 'copy' || stopNote) return;
    if (e && e.preventDefault) e.preventDefault();
    A.unlock().catch(function () {});
    if (round.mine.length >= round.pattern.length) round.mine = [];
    if (!round.mine.length) $('#trail').replaceChildren();
    pressedAt = performance.now();
    stopNote = S.hold(round.tune[round.mine.length % round.tune.length], 0.7);
    $('#pad').classList.add('is-down');
  }
  function release() {
    if (!stopNote) return;
    stopNote();
    stopNote = null;
    $('#pad').classList.remove('is-down');
    var p = lengthOf((performance.now() - pressedAt) / 1000);
    round.mine.push(p);
    addCrumb(p, round.mine.length - 1, false);
    if (round.mine.length === round.pattern.length) check();
  }
  function check() {
    var r = round, wrong = r.pattern.map(function (p, i) { return r.mine[i] === p; }).indexOf(false);
    if (wrong < 0) {
      r.done = true;
      played++;
      if (roundSlips > 1) slips++;
      A.feedback(true);
      MG.fx.burst($('#trail'), '#ffd0f0', 28);
      MG.say(MG.pick(['Perfect copy! ', 'Hop, hop, glide! ', 'You got it! ']) + 'Short notes are staccato; long, smooth notes are legato.', 'good');
      MG.arcade.heard('Copied ' + r.pattern.map(function (p) { return p === 'S' ? '🐰' : '🐌'; }).join(''), roundSlips <= 1, function () { play(r.notes, false); });
      stats();
      MG.arcade.later(function () { if (round === r) next(); }, 2200);
      return;
    }
    roundSlips++;
    A.feedback(false);
    var crumbs = $('#trail').querySelectorAll('.crumb');
    if (crumbs[wrong]) crumbs[wrong].classList.add('is-wrong');
    MG.say('Note ' + (wrong + 1) + ' should be ' + (r.pattern[wrong] === 'S' ? 'short: a quick tap, like a bunny hop.' : 'long: hold it, like a snail glide.') + ' Listen and try again!', 'bad');
    MG.arcade.later(function () { if (round === r && !r.done) { r.mine = []; play(r.notes, true); } }, 1800);
  }

  function next() {
    var n = LEVELS[level.id].rounds;
    if (played >= n) {
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : slips === 0 ? 3 : slips <= 2 ? 2 : slips <= 4 ? 1 : 0;
      round = null;
      MG.arcade.finish({
        stars: stars, title: (n - Math.min(slips, n)) + ' of ' + n + ' just right',
        text: stars === 3 ? 'Bouncy, smooth or stompy: you hear how notes are played!' : 'Tip: bouncy notes stop quickly, with little gaps. Smooth notes join together.'
      });
    } else newRound();
  }

  var pad = $('#pad');
  pad.addEventListener('pointerdown', function (e) { try { pad.setPointerCapture(e.pointerId); } catch (err) { /* not a real pointer */ } press(e); });
  pad.addEventListener('pointerup', release);
  pad.addEventListener('pointercancel', release);
  pad.addEventListener('lostpointercapture', release);
  pad.addEventListener('keydown', function (e) { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); press(e); } });
  pad.addEventListener('keyup', function (e) { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); release(); } });
  $('#listen').addEventListener('click', listen);
  $('#clear').addEventListener('click', function () { if (round && !round.done) { round.mine = []; $('#trail').replaceChildren(); } });

  MG.arcade.init({
    id: 'bunny',
    levels: [
      { id: 'sort', name: 'Hop or glide?', about: 'Is the tune bouncy like a bunny or smooth like a snail?' },
      { id: 'copy', name: 'Copy the bunny', about: 'Tap for short notes, hold for long ones' },
      { id: 'stomp', name: 'Elephant stomp', about: 'Bouncy, smooth, or with strong stomping notes?' },
      { id: 'copy4', name: 'Longer copies', about: 'Copy four or five notes, just by listening' },
      { id: 'mixed', name: 'Change in the middle', about: 'Does the tune change from bouncy to smooth?' },
      { id: 'copy6', name: 'Copy champion', about: 'Copy five or six short and long notes' }
    ],
    start: function (which) { level = which; played = slips = 0; newRound(); },
    stop: function () { round = null; if (stopNote) { stopNote(); stopNote = null; } A.stopAll(); }
  });
})();
