/* BPM Challenge: tempo in numbers and words. Which of two grooves is faster, tap along to
   measure the tempo, guess it, name it in Italian, set it on a slider, and keep the beat
   steady after the band stops. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, A = MG.audio, B = MG.band, P = MG.pro;

  var WORDS = [
    { id: 'largo', name: 'Largo', bpm: 52, range: '40–60', about: 'very slow and broad' },
    { id: 'adagio', name: 'Adagio', bpm: 70, range: '66–76', about: 'slow and calm' },
    { id: 'andante', name: 'Andante', bpm: 92, range: '76–108', about: 'at a walking pace' },
    { id: 'moderato', name: 'Moderato', bpm: 114, range: '108–120', about: 'moderate' },
    { id: 'allegro', name: 'Allegro', bpm: 138, range: '120–156', about: 'fast and lively' },
    { id: 'presto', name: 'Presto', bpm: 180, range: '168–200', about: 'very fast' }
  ];
  var LEVELS = {
    faster: { kind: 'faster', rounds: 8 },
    tap: { kind: 'tap', rounds: 6 },
    guess: { kind: 'guess', rounds: 8 },
    words: { kind: 'words', rounds: 8 },
    set: { kind: 'set', rounds: 6 },
    steady: { kind: 'steady', rounds: 5 }
  };
  var STYLES = ['rock', 'disco', 'funk', 'hiphop'];
  function rnd(a, b) { return a + Math.round(Math.random() * (b - a)); }

  function makeRound(levelId) {
    var kind = LEVELS[levelId].kind, r = { kind: kind, style: MG.pick(STYLES), key: MG.pick([0, 2, 5, 7, 9]) };
    if (kind === 'faster') {
      var a = rnd(72, 140), up = Math.random() < 0.5, b = Math.round(a * (up ? 1 : 1 / 1) * (up ? rnd(118, 135) / 100 : rnd(70, 84) / 100));
      r.bpms = [a, b];
      r.answer = b > a ? 'B' : 'A';
    } else if (kind === 'guess') {
      r.bpm = MG.pick([60, 72, 84, 96, 108, 120, 132, 144, 160]);
      var lo = Math.round(r.bpm * rnd(66, 76) / 100 / 2) * 2, hi = Math.round(r.bpm * rnd(128, 140) / 100 / 2) * 2;
      r.choices = MG.shuffle([r.bpm, lo, hi]);
      r.answer = r.bpm;
    } else if (kind === 'words') {
      var w = MG.pick(WORDS);
      r.word = w.id;
      r.bpm = w.bpm;
      r.style = w.bpm > 160 ? 'rock' : r.style;
      r.answer = w.id;
      var others = WORDS.filter(function (x) { return Math.abs(WORDS.indexOf(x) - WORDS.indexOf(w)) >= 2; });
      r.choices = MG.shuffle([w.id].concat(MG.shuffle(others).slice(0, 2).map(function (x) { return x.id; })));
    } else {
      r.bpm = kind === 'steady' ? rnd(80, 120) : rnd(66, 160);
    }
    return r;
  }
  /* The tempo of a list of tap times (seconds): the median gap. */
  function tapBpm(times) {
    if (times.length < 4) return 0;
    var gaps = [];
    for (var i = 1; i < times.length; i++) gaps.push(times[i] - times[i - 1]);
    gaps.sort(function (x, y) { return x - y; });
    var mid = gaps[Math.floor(gaps.length / 2)];
    return mid > 0 ? 60 / mid : 0;
  }
  /* How far the taps were from the beats that should have come after the band stopped.
     Returns the average error in seconds. */
  function steadiness(times, from, beat) {
    if (!times.length) return 1;
    var err = 0;
    times.forEach(function (t) { var k = Math.round((t - from) / beat); err += Math.abs(t - (from + k * beat)); });
    return err / times.length;
  }
  function near(bpm, want) { return Math.abs(bpm - want) / want <= (MG.arcade.gentle() ? 0.08 : 0.05); }
  MG.tempo = { WORDS: WORDS, LEVELS: LEVELS, makeRound: makeRound, tapBpm: tapBpm, steadiness: steadiness, near: near };

  var taps = [], tapFrom = 0, silentFrom = 0, loopStop = null;
  function stopMusic() { if (loopStop) { loopStop.stop(); loopStop = null; } A.stopAll(); swing(0); }
  function swing(bpm) {
    var arm = $('#arm');
    arm.classList.toggle('is-swinging', !!bpm);
    if (bpm) arm.style.setProperty('--beat', (60 / bpm).toFixed(3) + 's');
  }
  function groove(bpm, bars, style, key, t) {
    var c = A.context();
    t = t || c.currentTime + 0.12;
    swing(bpm);
    var end = B.play(style, t, bars, { bpm: bpm, key: key });
    MG.arcade.later(function () { swing(0); }, Math.round((end - c.currentTime) * 1000));
    return end;
  }
  function play(r) {
    var c = A.context();
    if (!c) return;
    stopMusic();
    // Play again starts the round's clock again; the timers of the earlier play are ignored
    var run = r.run = (r.run || 0) + 1;
    if (r.kind === 'tap') { taps = []; $('#bpm-read').textContent = '—'; }
    if (r.kind === 'faster') {
      var t = c.currentTime + 0.12, endA = B.play(r.style, t, 2, { bpm: r.bpms[0], key: r.key });
      $('#bpm-read').textContent = 'A';
      swing(r.bpms[0]);
      MG.arcade.later(function () { if (quiz.round() === r && !r.done && r.run === run) { $('#bpm-read').textContent = 'B'; swing(r.bpms[1]); } }, Math.round((endA + 0.5 - c.currentTime) * 1000));
      var endB = B.play(r.style, endA + 0.5, 2, { bpm: r.bpms[1], key: r.key });
      MG.arcade.later(function () { if (quiz.round() === r) { swing(0); $('#bpm-read').textContent = '?'; } }, Math.round((endB - c.currentTime) * 1000));
    } else if (r.kind === 'tap' || r.kind === 'set') {
      var bars = r.kind === 'tap' ? 6 : 2, ends = groove(r.bpm, bars, r.style, r.key);
      // Not enough taps before the music ends: the round ends with what there is.
      if (r.kind === 'tap') MG.arcade.later(function () { if (quiz.round() === r && !r.done && r.run === run) finishTap(r, tapBpm(taps.slice(-9))); }, Math.round((ends + 2.5 - c.currentTime) * 1000));
    } else if (r.kind === 'steady') {
      var start = c.currentTime + 0.12, beat = 60 / r.bpm;
      groove(r.bpm, 2, 'rock', r.key, start);
      silentFrom = start + 8 * beat;
      taps = [];
      MG.arcade.later(function () { if (quiz.round() === r && !r.done && r.run === run) finishSteady(r); }, Math.round((silentFrom + 13 * beat - c.currentTime) * 1000));
      $('#ask').textContent = 'Tap along, and keep tapping when the band stops! 8 more taps.';
    } else {
      groove(r.bpm, 2, r.style, r.key);
    }
  }

  var quiz = P.quiz({
    id: 'tempo', listen: true,
    levels: [
      { id: 'faster', name: 'Which is faster?', about: 'Two grooves: A or B?' },
      { id: 'tap', name: 'Tap the tempo', about: 'Tap along and measure the BPM' },
      { id: 'guess', name: 'Guess the BPM', about: 'Three numbers: which tempo is it?' },
      { id: 'words', name: 'Tempo words', about: 'Largo, Adagio, Andante, Moderato, Allegro, Presto' },
      { id: 'set', name: 'Set the tempo', about: 'Match it on the slider, by ear' },
      { id: 'steady', name: 'Keep it steady', about: 'The band stops. Keep the beat on your own' }
    ],
    rounds: function (id) { return LEVELS[id].rounds; },
    make: function (id) { return makeRound(id); },
    show: function (r) {
      taps = [];
      tapFrom = 0;
      $('#fact').hidden = true;
      $('#bpm-read').textContent = r.kind === 'tap' || r.kind === 'steady' ? '—' : r.kind === 'faster' ? '?' : r.kind === 'set' ? '?' : '?';
      $('#tap-row').hidden = !(r.kind === 'tap' || r.kind === 'steady');
      $('#set-row').hidden = r.kind !== 'set';
      $('#tap').disabled = false;
      $('#check').disabled = false;
      $('#picks').replaceChildren();
      var ask = { faster: 'Two grooves, A then B. Which one is faster?', tap: 'Tap along with the beat. Tap at least 8 times.', guess: 'What is the tempo?',
        words: 'Which Italian word fits this tempo?', set: 'Move the slider to the tempo you hear, then check.', steady: 'Tap along, and keep tapping when the band stops! 8 more taps.' }[r.kind];
      $('#ask').textContent = ask;
      if (r.kind === 'faster') P.picks($('#picks'), [{ id: 'A', title: 'A', sub: 'the first' }, { id: 'B', title: 'B', sub: 'the second' }], answer);
      if (r.kind === 'guess') P.picks($('#picks'), r.choices.map(function (b) { return { id: b, title: b + ' BPM' }; }), answer);
      if (r.kind === 'words') P.picks($('#picks'), r.choices.map(function (id) { var w = WORDS.filter(function (x) { return x.id === id; })[0]; return { id: id, title: w.name, sub: w.about }; }), answer);
      if (r.kind === 'set') { $('#set').value = 110; $('#set-out').textContent = '110'; }
      MG.say(ask);
      P.withSound(function () { if (quiz.round() === r) play(r); });
    },
    stop: function () { stopMusic(); },
    tip: function (id, stars) { return stars === 3 ? 'Rock-steady! You can feel the tempo.' : 'Tip: count “1 and 2 and” in your head and tap your foot with the kick drum.'; }
  });

  function answer(id) {
    var r = quiz.round();
    if (!r || r.done) return;
    var good = String(id) === String(r.answer);
    P.reveal($('#picks'), r.answer, id);
    var text;
    if (r.kind === 'faster') text = 'A was ' + r.bpms[0] + ' BPM and B was ' + r.bpms[1] + ' BPM.';
    else if (r.kind === 'guess') text = 'It was ' + r.bpm + ' BPM.';
    else { var w = WORDS.filter(function (x) { return x.id === r.word; })[0]; text = 'About ' + r.bpm + ' BPM is ' + w.name + ' (' + w.range + '): ' + w.about + '.'; }
    $('#bpm-read').textContent = r.kind === 'faster' ? r.answer : r.bpm;
    $('#fact').hidden = false;
    $('#fact').textContent = text;
    MG.say((good ? 'Yes! ' : '') + text, good ? 'good' : 'bad');
    stopMusic();
    quiz.done(good, text, function () { play(r); });
  }

  function tap(e) {
    var r = quiz.round();
    if (!r || r.done || !(r.kind === 'tap' || r.kind === 'steady') || !A.context()) return;
    var t = A.eventTime(e);
    B.drum('rim', 0, null, 0.6);
    $('#tap').classList.remove('is-hit');
    void $('#tap').offsetWidth;
    $('#tap').classList.add('is-hit');
    if (r.kind === 'tap') {
      taps.push(t);
      var bpm = tapBpm(taps.slice(-9));
      if (bpm) $('#bpm-read').textContent = Math.round(bpm);
      if (taps.length >= 9) finishTap(r, bpm);
    } else {
      if (!silentFrom || t < silentFrom - 0.2) return;
      taps.push(t);
      $('#bpm-read').textContent = taps.length + '/8';
      if (taps.length >= 8) finishSteady(r);
    }
  }
  function finishTap(r, bpm) {
    var good = near(bpm, r.bpm), text = 'You tapped ' + Math.round(bpm) + ' BPM. It was ' + r.bpm + ' BPM.';
    $('#tap').disabled = true;
    stopMusic();
    $('#fact').hidden = false;
    $('#fact').textContent = text;
    MG.say((good ? 'Spot on! ' : 'Not quite. ') + text, good ? 'good' : 'bad');
    quiz.done(good, r.bpm + ' BPM (you: ' + Math.round(bpm) + ')', function () { groove(r.bpm, 2, r.style, r.key); });
  }
  function finishSteady(r) {
    var beat = 60 / r.bpm, err = steadiness(taps, silentFrom, beat), drift = tapBpm(taps);
    var ms = Math.round(err * 1000), good = err <= (MG.arcade.gentle() ? 0.1 : 0.07) && near(drift, r.bpm);
    var text = 'Your taps were ' + ms + ' ms off the beat on average, at ' + Math.round(drift) + ' BPM (the band was ' + r.bpm + ').';
    $('#tap').disabled = true;
    $('#fact').hidden = false;
    $('#fact').textContent = text;
    MG.say((good ? 'Rock-steady! ' : 'You drifted a little. ') + text, good ? 'good' : 'bad');
    quiz.done(good, r.bpm + ' BPM, ' + ms + ' ms off', function () { groove(r.bpm, 2, 'rock', r.key); });
  }
  function check() {
    var r = quiz.round();
    if (!r || r.done || r.kind !== 'set') return;
    var mine = +$('#set').value, good = Math.abs(mine - r.bpm) <= (MG.arcade.gentle() ? 8 : 5);
    var text = 'You set ' + mine + ' BPM. It was ' + r.bpm + ' BPM.';
    $('#check').disabled = true;
    $('#bpm-read').textContent = r.bpm;
    $('#fact').hidden = false;
    $('#fact').textContent = text;
    MG.say((good ? 'Spot on! ' : 'Not quite. ') + text, good ? 'good' : 'bad');
    stopMusic();
    quiz.done(good, r.bpm + ' BPM (you: ' + mine + ')', function () { groove(r.bpm, 2, r.style, r.key); });
  }
  /* Your tempo, as clicks, to compare with the band. */
  function mine() {
    var c = A.context();
    if (!c) return;
    stopMusic();
    var bpm = +$('#set').value, t = c.currentTime + 0.1;
    for (var i = 0; i < 8; i++) A.click(t + i * 60 / bpm, i % 4 === 0);
    swing(bpm);
    MG.arcade.later(function () { swing(0); }, Math.round(8 * 60 / bpm * 1000));
  }

  $('#tap').addEventListener('pointerdown', function (e) { e.preventDefault(); P.withSound(function () {}); tap(e); });
  document.addEventListener('keydown', function (e) {
    if ((e.code === 'Space' || e.key === ' ') && !$('#play').hidden && !$('#tap-row').hidden && !e.repeat) { e.preventDefault(); tap(e); }
  });
  $('#set').addEventListener('input', function () { $('#set-out').textContent = $('#set').value; });
  $('#mine').addEventListener('click', function () { P.withSound(mine); });
  $('#check').addEventListener('click', check);
  $('#listen').addEventListener('click', function () { var r = quiz.round(); if (r && !r.done) P.withSound(function () { play(r); }); });
})();
