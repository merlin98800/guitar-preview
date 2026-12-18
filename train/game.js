/* Pattern Train: musical form. A song is made of parts. The first part is always A.
   A part that comes back is A again; a new tune is B, then C. Build the train, one car
   for each part you hear, and the train plays the song while each car lights up. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth;

  var MAJOR = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
  /* forms: the songs a level can play. letters: the cars to choose from.
     same: every part on the same instrument (only the tune tells them apart). */
  var LEVELS = {
    two: { forms: ['AA', 'AB'], letters: ['A', 'B'], rounds: 6, same: false },
    three: { forms: ['AAB', 'ABA', 'ABB', 'AAA'], letters: ['A', 'B'], rounds: 6, same: false },
    four: { forms: ['AABA', 'ABAB', 'ABBA', 'AABB'], letters: ['A', 'B'], rounds: 6, same: true },
    rondo: { forms: ['ABACA', 'ABCA', 'ABACABA'], letters: ['A', 'B', 'C'], rounds: 5, same: true },
    song: { forms: ['ABABCB', 'AABABB', 'ABABCAB'], letters: ['A', 'B', 'C'], rounds: 5, same: true },
    variation: { forms: ['AA′BA', 'ABA′', 'AA′A', 'AA′BA′'], letters: ['A', 'A′', 'B'], rounds: 6, same: true }
  };
  var NAMES = { A: 'the first tune', B: 'a new tune', C: 'another new tune', 'A′': 'the first tune, changed a little' };
  var VOICES = { A: 'flute', B: 'steelpan', C: 'koto', 'A′': 'flute' };
  var RHYTHMS = [[1, 1, 1, 1], [1, 0.5, 0.5, 1, 1], [0.5, 0.5, 1, 0.5, 0.5, 1], [1, 1, 0.5, 0.5, 1], [0.5, 0.5, 0.5, 0.5, 2]];

  /* Splits a form like 'AA′BA' into its parts: ['A', 'A′', 'B', 'A']. */
  function parts(form) { return form.match(/[A-Z]′?/g); }

  /* Three tunes that sound clearly different: A climbs, B falls, C hops. A′ is A, a step higher. */
  function makeTunes() {
    var rA = MG.pick(RHYTHMS), rB, rC;
    do { rB = MG.pick(RHYTHMS); } while (rB === rA);
    do { rC = MG.pick(RHYTHMS); } while (rC === rA || rC === rB);
    function walk(rhythm, from, dir, jump) {
      var d = from, out = [];
      rhythm.forEach(function (len, i) {
        out.push({ deg: d, len: len });
        d = Math.max(0, Math.min(9, d + dir * (jump ? (i % 2 ? -2 : 3) : MG.pick([1, 1, 2]))));
      });
      return out;
    }
    var a = walk(rA, MG.pick([0, 1, 2]), 1, false);
    return {
      A: a,
      B: walk(rB, MG.pick([7, 8, 9]), -1, false),
      C: walk(rC, MG.pick([2, 3]), 1, true),
      'A′': a.map(function (n) { return { deg: Math.min(9, n.deg + 2), len: n.len }; })
    };
  }
  function makeRound(levelId, n) {
    var L = LEVELS[levelId];
    var form = L.forms[(n + Math.floor(Math.random() * L.forms.length)) % L.forms.length];
    return { form: parts(form), tunes: makeTunes(), cars: ['A'], done: false };
  }
  /* Which cars are wrong: a list of indexes. */
  function mistakes(round) {
    var out = [];
    round.form.forEach(function (p, i) { if (round.cars[i] !== p) out.push(i); });
    return out;
  }
  MG.train = { LEVELS: LEVELS, parts: parts, makeTunes: makeTunes, makeRound: makeRound, mistakes: mistakes };

  var level = null, round = null, played = 0, slips = 0, beat = 0.3, gap = 0.45;
  MG.train.current = function () { return round; };

  function partLength(tune) { return tune.reduce(function (s, n) { return s + n.len; }, 0) * beat; }
  /* Plays the song. onPart(i) runs as each part starts. Returns the length in seconds. */
  function playSong(r, onPart) {
    if (!r || !A.context()) return 0;
    A.stopAll();
    var L = LEVELS[level.id], t0 = A.context().currentTime + 0.2, t = t0;
    r.form.forEach(function (p, i) {
      var tune = r.tunes[p], at = t, voice = L.same ? 'flute' : VOICES[p];
      tune.forEach(function (n) {
        S.play(voice, 60 + MAJOR[n.deg], at, n.len * beat * 0.92, 0.7);
        at += n.len * beat;
      });
      // A soft drum on the first beat of every part helps to hear where the parts begin.
      S.play('kick', 0, t, 0.2, 0.35);
      if (onPart) MG.arcade.later(function () { if (round === r) onPart(i); }, Math.round((t - t0 + 0.2) * 1000));
      t += partLength(tune) + gap;
    });
    if (onPart) MG.arcade.later(function () { if (round === r) onPart(-1); }, Math.round((t - t0 + 0.2) * 1000));
    return t - t0;
  }
  function light(i) {
    $('#train').querySelectorAll('.car').forEach(function (c, k) { c.classList.toggle('is-playing', k === i); });
  }

  function drawTrain(showRight) {
    var r = round, wrong = showRight ? mistakes(r) : [];
    var cars = r.form.map(function (p, i) {
      var got = r.cars[i], bad = wrong.indexOf(i) >= 0;
      var letter = showRight ? p : got;
      return el('div', { class: 'car' + (letter ? ' is-full' : '') + (bad ? ' is-wrong' : '') + (showRight && !bad ? ' is-right' : ''),
        'data-letter': letter || '', 'aria-label': 'Car ' + (i + 1) + ': ' + (letter || 'empty') },
        el('b', {}, letter || (i + 1)), bad ? el('s', {}, got || '?') : null, el('i', { class: 'wheels', 'aria-hidden': 'true' }));
    });
    $('#train').replaceChildren.apply($('#train'), [el('div', { class: 'engine', 'aria-hidden': 'true' }, '🚂')].concat(cars));
    $('#go').disabled = r.cars.length < r.form.length || r.done;
    $('#undo').disabled = r.cars.length <= 1 || r.done;
  }
  function drawPicks() {
    var L = LEVELS[level.id];
    $('#cars-pick').replaceChildren.apply($('#cars-pick'), L.letters.map(function (letter) {
      return el('button', { type: 'button', class: 'btn big car-pick', 'data-letter': letter, onclick: function () { add(letter); } },
        el('b', {}, letter), el('small', {}, letter === 'A' ? 'same as the first' : letter === 'A′' ? 'first tune, changed' : 'new tune'));
    }));
  }
  function add(letter) {
    if (!round || round.done || round.cars.length >= round.form.length) return;
    round.cars.push(letter);
    A.tone(letter === 'A' ? 523 : letter === 'B' ? 659 : 784, 0, 0.12, 0.15, 'triangle');
    drawTrain(false);
    if (round.cars.length === round.form.length) MG.say('Your train is ready. Press Go!');
  }

  function stats() {
    MG.arcade.stats({ Train: Math.min(played + 1, LEVELS[level.id].rounds) + '/' + LEVELS[level.id].rounds, Oops: slips });
    MG.arcade.progress(played, LEVELS[level.id].rounds, 'Train ' + Math.min(played + 1, LEVELS[level.id].rounds) + ' of ' + LEVELS[level.id].rounds);
  }

  function newRound() {
    round = makeRound(level.id, played);
    drawTrain(false);
    drawPicks();
    stats();
    $('#rails').classList.remove('is-leaving');
    var n = round.form.length;
    MG.say('Listen to the song. It has ' + n + ' parts. The first part is A. Then choose a car for each part!');
    var r = round;
    MG.arcade.wait();
    MG.arcade.later(function () { if (round === r) listen(); }, 600);
  }
  function listen() { A.unlock().then(function () { playSong(round, light); }).catch(function () {}); }

  function go() {
    if (!round || round.done || round.cars.length < round.form.length) return;
    var r = round, wrong = mistakes(r), good = !wrong.length;
    r.done = true;
    played++;
    if (!good) slips++;
    drawTrain(false);
    $('#cars-pick').querySelectorAll('button').forEach(function (b) { b.disabled = true; });
    MG.say(good ? 'All aboard! Watch each car light up as its part plays.' : 'Let’s ride and listen. Watch the cars!');
    var secs = playSong(r, function (i) {
      light(i);
      if (i >= 0 && !good && wrong.indexOf(i) >= 0) {
        var c = $('#train').querySelectorAll('.car')[i];
        if (c) c.classList.add('is-wrong');
      }
    });
    var form = r.form.join(' ');
    MG.arcade.heard('Song form ' + form, good, function () { playSong(r, null); });
    MG.arcade.later(function () {
      if (round !== r) return;
      if (good) {
        A.feedback(true);
        $('#rails').classList.add('is-leaving');
        MG.fx.burst($('#train'), '#ffe08a', 30);
        MG.say('Choo choo! The song was ' + form + '. ' + explain(r.form), 'good');
      } else {
        A.feedback(false);
        drawTrain(true);
        MG.say('The song was ' + form + '. ' + explain(r.form), 'bad');
      }
      stats();
      MG.arcade.later(function () { if (round === r) next(); }, good ? 3200 : 4600);
    }, Math.round(secs * 1000) + 300);
    stats();
  }
  /* A sentence about the shape of the song. */
  function explain(form) {
    var s = form.join('');
    if (s === 'AA') return 'The same tune twice.';
    if (s === 'AB') return 'A tune, then a new tune.';
    if (s === 'ABA') return 'The first tune came back at the end. Lots of songs do that!';
    if (s.indexOf('A′') >= 0) return 'A′ is the first tune changed a little: here, a bit higher. That is called a variation.';
    if (/^AB(AC)+A/.test(s) || s === 'ABACABA') return 'A keeps coming back between new tunes. That is called a rondo.';
    if (s.indexOf('C') >= 0) return 'Songs often have a verse (A), a chorus (B) and a bridge (C).';
    var news = form.filter(function (p, i) { return form.indexOf(p) === i; }).length;
    return news === 1 ? 'Only one tune, again and again.' : 'Two tunes, in this order.';
  }

  function next() {
    var L = LEVELS[level.id];
    if (played >= L.rounds) {
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : slips === 0 ? 3 : slips <= 1 ? 2 : slips <= 3 ? 1 : 0;
      round = null;
      MG.arcade.finish({
        stars: stars, title: (L.rounds - slips) + ' of ' + L.rounds + ' trains right',
        text: stars === 3 ? 'You can hear the shape of a song. That is what composers do!' : 'Tip: hum the first part. When a part comes, ask: is it the same tune, or a new one?'
      });
    } else newRound();
  }

  $('#listen').addEventListener('click', listen);
  $('#undo').addEventListener('click', function () {
    if (!round || round.done || round.cars.length <= 1) return;
    round.cars.pop();
    drawTrain(false);
  });
  $('#go').addEventListener('click', go);

  MG.arcade.init({
    id: 'train',
    levels: [
      { id: 'two', name: 'Same or new?', about: 'Two parts. Is the second part the same tune or a new one?' },
      { id: 'three', name: 'Three cars', about: 'Three parts, A and B' },
      { id: 'four', name: 'Four cars', about: 'Four parts, all on the same instrument' },
      { id: 'rondo', name: 'Rondo', about: 'A keeps coming back between B and C' },
      { id: 'song', name: 'Verse and chorus', about: 'Long songs with a verse, a chorus and a bridge' },
      { id: 'variation', name: 'Variations', about: 'A′ is A changed a little. Can you hear it?' }
    ],
    start: function (which) { level = which; played = slips = 0; newRound(); },
    stop: function () { round = null; A.stopAll(); }
  });
})();
