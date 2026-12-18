/* Glass Xylophone Lab: the science of sound. Tap glasses of water with a spoon.
   More water makes the glass wobble more slowly, so the note is lower; less water, higher.
   Notes come from the C major scale, from C (most water) up to the high C (least water). */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth;

  var SCALE = [72, 74, 76, 77, 79, 81, 83, 84];
  var NAMES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Ti', 'high Do'];
  /* Water level (0 to 1) of each step of the scale: the lowest note has the most water. */
  function water(step) { return 0.85 - step * 0.1; }

  /* kind: higher (which glass is higher), match (which glass makes the magic note),
     pour (add or pour out water to match), tune (fill three glasses to a tune), play (copy a tune).
     glasses: how many; gap: the smallest and largest distance in scale steps. */
  var LEVELS = {
    far: { kind: 'higher', glasses: 2, gap: [4, 7], rounds: 8 },
    near: { kind: 'higher', glasses: 3, gap: [1, 3], rounds: 8 },
    match: { kind: 'match', glasses: 3, gap: [2, 7], rounds: 8 },
    pour: { kind: 'pour', glasses: 1, rounds: 6 },
    scale: { kind: 'tune', glasses: 3, rounds: 4 },
    song: { kind: 'play', glasses: 8, rounds: 5 }
  };
  var TUNES = [[0, 1, 2], [0, 2, 4], [2, 1, 0], [4, 2, 0], [0, 4, 7], [1, 3, 5], [7, 4, 0], [2, 3, 4]];
  var SONGS = [
    { name: 'Hot Cross Buns', steps: [2, 1, 0, 2, 1, 0] },
    { name: 'Up the stairs', steps: [0, 1, 2, 3, 4] },
    { name: 'Down the stairs', steps: [7, 6, 5, 4, 3] },
    { name: 'Mary Had a Little Lamb', steps: [2, 1, 0, 1, 2, 2, 2] },
    { name: 'Twinkle, Twinkle', steps: [0, 0, 4, 4, 5, 5, 4] },
    { name: 'Hop and skip', steps: [0, 2, 4, 2, 0] },
    { name: 'Ode to Joy', steps: [2, 2, 3, 4, 4, 3, 2, 1] }
  ];

  /* A round: { kind, glasses: [step], answer (index), target (step), tune ([step]), song } */
  function makeRound(levelId, n) {
    var L = LEVELS[levelId], steps, r = { kind: L.kind };
    if (L.kind === 'higher' || L.kind === 'match') {
      do {
        steps = MG.shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, L.glasses);
        var sorted = steps.slice().sort(function (a, b) { return a - b; }), ok = true;
        for (var i = 1; i < sorted.length; i++) {
          var d = sorted[i] - sorted[i - 1];
          if (d < L.gap[0] || d > L.gap[1]) ok = false;
        }
      } while (!ok);
      r.glasses = steps;
      if (L.kind === 'higher') r.answer = steps.indexOf(Math.max.apply(null, steps));
      else { r.answer = Math.floor(Math.random() * steps.length); r.target = steps[r.answer]; }
    } else if (L.kind === 'pour') {
      r.target = MG.pick([0, 1, 2, 3, 4, 5, 6, 7]);
      r.glasses = [r.target < 4 ? 7 : 0];
    } else if (L.kind === 'tune') {
      r.tune = TUNES[(n * 3 + Math.floor(Math.random() * 3)) % TUNES.length];
      r.glasses = [3, 3, 3];
    } else {
      r.song = SONGS[(n + Math.floor(Math.random() * 3)) % SONGS.length];
      r.glasses = [0, 1, 2, 3, 4, 5, 6, 7];
      r.at = 0;
    }
    return r;
  }
  /* What a wrong pour sounds like, in words: is the glass too high or too low? */
  function advice(step, target) {
    if (step === target) return 'Just right!';
    return step > target ? 'Too high! Add water to make it lower.' : 'Too low! Pour some water out to make it higher.';
  }
  MG.glass = { LEVELS: LEVELS, SCALE: SCALE, water: water, makeRound: makeRound, advice: advice };

  var level = null, round = null, played = 0, slips = 0, roundSlips = 0;
  MG.glass.current = function () { return round; };

  function ring(step, when) { S.play('glass', SCALE[step], when, 1.6, 0.8); }
  function bell(step, when) { S.play('bell', SCALE[step], when, 1, 0.7); }
  function rounds() { return LEVELS[level.id].rounds; }

  function stats() {
    MG.arcade.stats({ Round: Math.min(played + 1, rounds()) + '/' + rounds(), Oops: slips });
    MG.arcade.progress(played, rounds(), 'Round ' + Math.min(played + 1, rounds()) + ' of ' + rounds());
  }

  function wobble(i) {
    var g = $('#glasses .glass[data-i="' + i + '"]');
    if (!g) return;
    g.classList.remove('is-ringing');
    void g.offsetWidth;
    g.classList.add('is-ringing');
  }
  function tap(i) {
    if (!round) return;
    A.unlock().catch(function () {});
    A.stopAll();
    ring(round.glasses[i], 0);
    wobble(i);
    if (round.kind === 'play') played_tap(i);
  }

  function drawGlasses() {
    var kind = round.kind;
    $('#glasses').className = 'glasses is-' + kind + (round.glasses.length > 3 ? ' is-many' : '');
    $('#glasses').replaceChildren.apply($('#glasses'), round.glasses.map(function (step, i) {
      var glass = el('button', { type: 'button', class: 'glass', 'data-i': i, 'aria-label': 'Glass ' + (i + 1) + '. Tap to hear it', onclick: function () { tap(i); } },
        el('span', { class: 'water' }), el('span', { class: 'shine', 'aria-hidden': 'true' }));
      var slot = el('div', { class: 'glass-slot' }, glass);
      if (kind === 'pour' || kind === 'tune') {
        slot.appendChild(el('div', { class: 'pour', role: 'group', 'aria-label': 'Water in glass ' + (i + 1) },
          el('button', { type: 'button', class: 'btn small pour-more', 'aria-label': 'More water in glass ' + (i + 1), onclick: function () { pour(i, -1); } }, '＋💧'),
          el('button', { type: 'button', class: 'btn small pour-less', 'aria-label': 'Less water in glass ' + (i + 1), onclick: function () { pour(i, 1); } }, '－💧')));
      }
      if (kind === 'higher' || kind === 'match') {
        slot.appendChild(el('button', { type: 'button', class: 'btn small choose', 'data-i': i, onclick: function () { answer(i); } }, 'This one!'));
      }
      if (kind === 'play') glass.appendChild(el('span', { class: 'glass-name' }, NAMES[step].replace('high ', '')));
      return slot;
    }));
    fill();
  }
  function fill() {
    round.glasses.forEach(function (step, i) {
      var w = $('#glasses .glass[data-i="' + i + '"] .water');
      if (w) w.style.height = Math.round(water(step) * 100) + '%';
    });
  }

  /* Changing the water: one step on the scale. +1 pours out (higher), -1 adds water (lower). */
  function pour(i, dir) {
    if (!round || round.done) return;
    var step = Math.max(0, Math.min(7, round.glasses[i] + dir));
    if (step === round.glasses[i]) { MG.say(dir > 0 ? 'This glass is nearly empty: it cannot go higher.' : 'This glass is full: it cannot go lower.'); return; }
    round.glasses[i] = step;
    fill();
    A.noise(dir < 0 ? 700 : 1400, 1.5, 0, 0.18, 0.6);
    A.stopAll();
    ring(step, A.context() ? A.context().currentTime + 0.12 : 0);
    wobble(i);
  }

  /* Plays what this round asks for: the glasses, the magic note, the tune or the song. */
  function listen() {
    if (!round || !A.context()) return 0;
    A.stopAll();
    var t = A.context().currentTime + 0.15, k = round.kind;
    if (k === 'higher') {
      round.glasses.forEach(function (s, i) { ring(s, t + i * 0.9); MG.arcade.later(function () { wobble(i); }, 150 + i * 900); });
      return round.glasses.length * 0.9;
    }
    if (k === 'match' || k === 'pour') { bell(round.target, t); return 1; }
    if (k === 'tune') { round.tune.forEach(function (s, i) { bell(s, t + i * 0.7); }); return round.tune.length * 0.7; }
    var gap = 0.55;
    round.song.steps.forEach(function (s, i) {
      ring(s, t + i * gap);
      MG.arcade.later(function () { light(s); }, 150 + i * gap * 1000);
    });
    return round.song.steps.length * gap;
  }
  function light(step) {
    var g = $('#glasses .glass[data-i="' + step + '"]');
    if (!g) return;
    g.classList.add('is-lit');
    setTimeout(function () { g.classList.remove('is-lit'); }, 380);
    wobble(step);
  }

  var ASK = {
    higher: function () { return round.glasses.length === 2 ? 'Tap each glass to hear it. Which one sounds higher?' : 'Tap the glasses. Which one sounds the highest?'; },
    match: function () { return 'Hear the magic note. Which glass makes the same note?'; },
    pour: function () { return 'Add water or pour some out until the glass sings the magic note. Then press Check.'; },
    tune: function () { return 'Listen to the magic tune. Fill the three glasses to play it, left to right. Then press Check.'; },
    play: function () { return 'Listen to ' + round.song.name + '. Then tap the glasses to play it!'; }
  };

  function newRound() {
    round = makeRound(level.id, played);
    roundSlips = 0;
    drawGlasses();
    var k = round.kind;
    $('#hear-target').hidden = k === 'higher';
    $('#hear-target').textContent = k === 'tune' ? '🔔 Magic tune' : k === 'play' ? '🔊 Hear the song' : '🔔 Magic note';
    $('#check').hidden = !(k === 'pour' || k === 'tune');
    $('#play-dots').hidden = k !== 'play';
    if (k === 'play') $('#play-dots').replaceChildren.apply($('#play-dots'), dots(round));
    $('#fact').hidden = true;
    stats();
    MG.say(ASK[k]());
    var r = round;
    MG.arcade.wait();
    MG.arcade.later(function () { if (round === r) listen(); }, 500);
  }

  function fact(text) {
    $('#fact').hidden = false;
    $('#fact').textContent = '🔬 ' + text;
  }
  function done(good, text, replay) {
    round.done = true;
    played++;
    MG.arcade.heard(text, good, replay);
    $('#check').hidden = true;
    stats();
    var r = round;
    MG.arcade.later(function () { if (round === r) next(); }, good ? 2400 : 3400);
  }

  function answer(i) {
    if (!round || round.done) return;
    var good = i === round.answer, r = round, steps = r.glasses.slice();
    var right = $('#glasses .choose[data-i="' + r.answer + '"]');
    $('#glasses').querySelectorAll('.choose').forEach(function (b) { b.disabled = true; });
    if (good) {
      MG.fx.burst(right, '#bdf3ff', 22);
      A.feedback(true);
      MG.say(MG.pick(['Clink! ', 'Super ears! ', 'Yes! ']) + (r.kind === 'higher' ? 'That glass has the least water, so it sings the highest note.' : 'That glass sings the magic note: ' + NAMES[r.target] + '.'), 'good');
    } else {
      slips++;
      A.feedback(false);
      right.classList.add('is-glow');
      MG.say(r.kind === 'higher' ? 'Not that one. The glass with less water sings higher. Listen!' : 'Not that one. Listen to the right glass and the magic note.', 'bad');
      A.stopAll();
      var t = A.context() ? A.context().currentTime + 0.3 : 0;
      if (r.kind === 'match') bell(r.target, t);
      ring(steps[r.answer], t + (r.kind === 'match' ? 1 : 0));
      MG.arcade.later(function () { wobble(r.answer); }, r.kind === 'match' ? 1300 : 300);
    }
    fact('Less water, faster wobble, higher note. More water, slower wobble, lower note.');
    done(good, r.kind === 'higher' ? 'Highest glass: ' + NAMES[steps[r.answer]] + ' (' + steps.map(function (s) { return NAMES[s]; }).join(', ') + ')'
      : 'Magic note ' + NAMES[r.target], function () {
        var t2 = A.context().currentTime + 0.1;
        steps.forEach(function (s, k) { ring(s, t2 + k * 0.8); });
      });
  }

  function check() {
    if (!round || round.done) return;
    var r = round, k = r.kind;
    var wrong = k === 'pour' ? (r.glasses[0] === r.target ? -1 : 0)
      : r.tune.map(function (s, i) { return r.glasses[i] === s; }).indexOf(false);
    A.stopAll();
    var t = A.context() ? A.context().currentTime + 0.1 : 0;
    r.glasses.forEach(function (s, i) { ring(s, t + i * 0.7); });
    if (wrong < 0) {
      MG.fx.burst($('#glasses'), '#bdf3ff', 30);
      A.feedback(true);
      MG.say(k === 'pour' ? 'Perfect! The glass sings the magic note: ' + NAMES[r.target] + '.' : 'You tuned the glasses! ' + r.tune.map(function (s) { return NAMES[s]; }).join(', ') + '.', 'good');
      fact(k === 'pour' ? 'You changed the note with water: that is how you tune a glass!' : 'Three glasses, three notes: a little tune. Musicians tune instruments the same way, step by step.');
      if (roundSlips > 1) slips++;
      var tune = (k === 'pour' ? [r.target] : r.tune).slice();
      done(roundSlips <= 1, (k === 'pour' ? 'Tuned a glass to ' : 'Tuned three glasses to ') + tune.map(function (s) { return NAMES[s]; }).join(', '), function () {
        var t2 = A.context().currentTime + 0.1;
        tune.forEach(function (s, i) { ring(s, t2 + i * 0.7); });
      });
    } else {
      roundSlips++;
      A.feedback(false);
      var which = k === 'pour' ? '' : 'Glass ' + (wrong + 1) + ': ';
      MG.say(which + advice(r.glasses[wrong], k === 'pour' ? r.target : r.tune[wrong]), 'bad');
      MG.arcade.later(function () {
        if (round !== r || r.done || !A.context()) return;
        if (k === 'pour') bell(r.target, A.context().currentTime + 0.05);
        else bell(r.tune[wrong], A.context().currentTime + 0.05);
      }, r.glasses.length * 700 + 400);
    }
  }

  /* Playing a song: each tap must be the next note. */
  function played_tap(i) {
    var r = round;
    if (r.done) return;
    var want = r.song.steps[r.at];
    if (i === want) {
      r.at++;
      $('#play-dots').replaceChildren.apply($('#play-dots'), dots(r));
      if (r.at >= r.song.steps.length) {
        MG.fx.burst($('#glasses'), '#fff6a0', 34);
        MG.say('You played ' + r.song.name + ' on glasses!', 'good');
        fact('Each glass is one note. Line them up from most water to least and you have a scale: Do, Re, Mi…');
        var song = r.song;
        done(roundSlips === 0, 'Played ' + song.name, function () {
          var t = A.context().currentTime + 0.1;
          song.steps.forEach(function (s, k) { ring(s, t + k * 0.55); });
        });
      }
    } else {
      if (!roundSlips) slips++;
      roundSlips++;
      MG.say('Oops! Try ' + NAMES[want] + '.', 'bad');
      var g = $('#glasses .glass[data-i="' + want + '"]');
      if (g) { g.classList.add('is-glow'); setTimeout(function () { g.classList.remove('is-glow'); }, 900); }
    }
  }
  function dots(r) {
    return r.song.steps.map(function (s, k) { return el('span', { class: k < r.at ? 'is-done' : null }, k < r.at ? '🎵' : '•'); });
  }

  function next() {
    if (played >= rounds()) {
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : slips <= 1 ? 3 : slips <= 3 ? 2 : slips <= 5 ? 1 : 0;
      MG.arcade.finish({
        stars: stars, title: played - Math.min(slips, played) + ' of ' + played + ' just right',
        text: stars === 3 ? 'You are a real sound scientist!' : 'Tip: less water means a higher note. Tap each glass and listen before you choose.'
      });
      round = null;
    } else newRound();
  }

  $('#hear-target').addEventListener('click', function () { A.unlock().then(listen).catch(function () {}); });
  $('#check').addEventListener('click', check);
  document.addEventListener('keydown', function (e) {
    if (!round || $('dialog[open]') || e.repeat) return;
    var n = Number(e.key);
    if (n >= 1 && n <= round.glasses.length) tap(n - 1);
  });

  MG.arcade.init({
    id: 'glass',
    levels: [
      { id: 'far', name: 'Higher or lower?', about: 'Two glasses. Which one sings higher?' },
      { id: 'near', name: 'Three glasses', about: 'Find the highest of three glasses' },
      { id: 'match', name: 'Magic note', about: 'Which glass sings the magic note?' },
      { id: 'pour', name: 'Pour and tune', about: 'Add or pour out water to match the note' },
      { id: 'scale', name: 'Tune a tune', about: 'Fill three glasses to play a little tune' },
      { id: 'song', name: 'Glass concert', about: 'Play songs on eight tuned glasses' }
    ],
    start: function (which) {
      level = which;
      played = slips = 0;
      newRound();
    },
    stop: function () { round = null; A.stopAll(); }
  });
})();
