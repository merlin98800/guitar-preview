/* Sleepy or Party?: listen to a short tune and say how it sounds:
   slow or fast, soft or loud, happy (major) or sad (minor). */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, T = MG.theory;
  var ROUNDS = 8;

  var KINDS = {
    speed: [
      { id: 'slow', face: '🐻', name: 'Sleepy bear', about: 'slow music' },
      { id: 'fast', face: '🐒', name: 'Party monkey', about: 'fast music' }
    ],
    volume: [
      { id: 'soft', face: '🐭', name: 'Quiet mouse', about: 'soft music' },
      { id: 'loud', face: '🐘', name: 'Loud elephant', about: 'loud music' }
    ],
    feeling: [
      { id: 'happy', face: '🌞', name: 'Happy sun', about: 'happy music' },
      { id: 'sad', face: '🌧️', name: 'Rainy cloud', about: 'sad music' }
    ],
    // Expert (teens and adults): which scale or mode was it?
    scale: [
      { id: 'major', face: '☀️', name: 'Major', about: 'the major scale' },
      { id: 'minor', face: '🌙', name: 'Natural minor', about: 'the natural minor scale' },
      { id: 'harmonic', face: '🐍', name: 'Harmonic minor', about: 'the harmonic minor scale' }
    ],
    mode: [
      { id: 'major', face: '☀️', name: 'Major', about: 'the major scale' },
      { id: 'minor', face: '🌙', name: 'Natural minor', about: 'the natural minor scale' },
      { id: 'harmonic', face: '🐍', name: 'Harmonic minor', about: 'the harmonic minor scale' },
      { id: 'dorian', face: '🎷', name: 'Dorian', about: 'the Dorian mode' }
    ]
  };
  var LEVELS = { speed: ['speed'], loud: ['volume'], volume: ['speed', 'volume'], feeling: ['feeling'], mixed: ['speed', 'volume', 'feeling'], tricky: ['feeling'],
    scales: ['scale'], modes: ['mode'] };
  var ROOTS = ['C', 'D', 'E', 'F', 'G', 'A'];
  /* On these levels the speed and loudness change too, to try to trick the ears. */
  var TRICKY = { tricky: true };
  var MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
  // Each tune leans on the third note of the scale, which is what makes it happy or sad.
  var TUNES = [[0, 2, 4, 2, 0, 2, 4, 7], [0, 1, 2, 4, 2, 1, 0, 0], [4, 2, 0, 2, 4, 4, 2, 0], [0, 2, 4, 7, 4, 2, 0, 0], [2, 1, 0, 2, 4, 2, 1, 0]];

  function rand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  /* A question for one round: { kind, answer, bpm, gain, minor, key, tune }.
     Scales and modes also have root (its name) and scale (its id in theory.js). */
  function makeQuestion(kind, answer) {
    if (kind === 'scale' || kind === 'mode') {
      var root = MG.pick(ROOTS);
      return { kind: kind, answer: answer, scale: answer, root: root, key: 57 + ((T.pc(root) - 9 + 12) % 12), bpm: 140, gain: 0.7 };
    }
    return {
      kind: kind, answer: answer,
      bpm: kind !== 'speed' ? (kind === 'feeling' ? 84 : 100) : answer === 'slow' ? rand(56, 66) : rand(148, 168),
      gain: kind !== 'volume' ? 0.7 : answer === 'soft' ? 0.1 : 1,
      minor: kind === 'feeling' && answer === 'sad',
      key: rand(57, 64),
      tune: MG.pick(TUNES)
    };
  }
  /* Eight questions, half of each answer, in a random order. */
  function makeRounds(levelId) {
    var kinds = LEVELS[levelId], out = [];
    for (var i = 0; i < ROUNDS; i++) {
      var kind = kinds[i % kinds.length];
      var one = makeQuestion(kind, KINDS[kind][Math.floor(i / kinds.length) % KINDS[kind].length].id);
      if (TRICKY[levelId]) { one.bpm = rand(60, 150); one.gain = MG.pick([0.35, 0.7, 1]); }
      if (one.scale) one.bpm = rand(120, 150);
      out.push(one);
    }
    return MG.shuffle(out);
  }
  /* The notes to play: [{ at (beats), midi, gain, dur (beats) }] */
  function notes(q) {
    var scale = q.minor ? MINOR : MAJOR, out = [];
    // A scale: up and down, over its first note held low
    if (q.scale) {
      var steps = T.SCALES[q.scale].steps.concat(12);
      var run = steps.concat(steps.slice(0, -1).reverse());
      run.forEach(function (s, i) { out.push({ at: i, midi: q.key + s, gain: q.gain, dur: 0.9 }); });
      out.push({ at: 0, midi: q.key - 12, gain: q.gain * 0.6, dur: run.length });
      return out;
    }
    var tune = q.bpm > 120 ? q.tune.concat(q.tune) : q.tune;
    tune.forEach(function (d, i) {
      out.push({ at: i, midi: q.key + scale[d % 7] + 12 * Math.floor(d / 7), gain: q.gain, dur: 0.9 });
      if (i % 2 === 0) out.push({ at: i, midi: q.key - 12 + (i % 4 ? 7 : 0), gain: q.gain * 0.7, dur: 1.8 });
    });
    return out;
  }
  function starsFor(right) { return right >= 7 ? 3 : right >= 5 ? 2 : right >= 4 ? 1 : 0; }
  /* What played, in words: "That was the Dorian mode: D, E, F, G, A, B, C." */
  function describe(q) {
    var ans = KINDS[q.kind].filter(function (o) { return o.id === q.answer; })[0];
    if (q.scale) return 'That was ' + ans.about + ' on ' + q.root + ': ' + T.scaleNotes(q.root, q.scale).join(', ') + '.';
    return 'That was ' + ans.about + '.';
  }
  MG.mood = { KINDS: KINDS, LEVELS: LEVELS, makeRounds: makeRounds, notes: notes, starsFor: starsFor, describe: describe, ROUNDS: ROUNDS, current: function () { return q; } };

  var level = null, rounds = [], at = 0, right = 0, q = null, playing = 0, session = 0;

  function stats() {
    MG.arcade.stats({ Right: right, Song: Math.min(at + 1, ROUNDS) + '/' + ROUNDS });
    MG.arcade.progress(at, ROUNDS, 'Song ' + Math.min(at + 1, ROUNDS) + ' of ' + ROUNDS);
  }

  function thump(gain) {
    var s = $('#speaker');
    s.style.setProperty('--s', 1 + 0.06 + gain * 0.14);
    s.classList.add('thump');
    setTimeout(function () { s.classList.remove('thump'); }, 110);
    var n = el('span', { class: 'floating', 'aria-hidden': 'true' }, MG.pick(['♪', '♫', '🎵']));
    n.style.left = (30 + Math.random() * 40) + '%';
    n.style.top = (40 + Math.random() * 20) + '%';
    n.style.fontSize = (1.2 + gain * 1.6) + 'rem';
    $('#concert').appendChild(n);
    setTimeout(function () { n.remove(); }, 1300);
  }

  function listen() { if (q) playSong(q); }
  function playSong(q) {
    var ctx = MG.audio.context();
    if (!ctx) return;
    MG.audio.stopAll();
    var me = ++playing, beat = 60 / q.bpm, t = ctx.currentTime + 0.15;
    notes(q).forEach(function (n) {
      MG.audio.playPitch('piano', n.midi, t + n.at * beat, n.dur * beat, n.gain);
      if (n.midi >= q.key) MG.arcade.later(function () { if (playing === me) thump(n.gain); }, (0.15 + n.at * beat) * 1000);
    });
  }

  function newSong() {
    q = rounds[at];
    q.done = false;
    $('#next').hidden = true;
    var opts = KINDS[q.kind];
    $('#picks').replaceChildren.apply($('#picks'), opts.map(function (o) {
      return el('button', { type: 'button', class: 'pick', 'data-answer': o.id, onclick: function () { answer(o.id); } },
        el('span', { class: 'big-emoji', 'aria-hidden': 'true' }, o.face), el('b', {}, o.name), el('small', {}, o.about));
    }));
    stats();
    $('#picks').classList.toggle('has-many', opts.length > 2);
    MG.say(q.kind === 'speed' ? 'Is this music slow or fast?' : q.kind === 'volume' ? 'Is this music soft or loud?'
      : q.scale ? 'Which scale was it?' : 'Does this music sound happy or sad?');
    listen();
  }

  function answer(id) {
    if (!q || q.done) return;
    q.done = true;
    var good = id === q.answer;
    if (good) right++;
    document.querySelectorAll('.pick').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.answer === q.answer) b.classList.add('is-right');
      else if (b.dataset.answer === id) b.classList.add('is-wrong');
    });
    var what = describe(q), song = q;
    MG.arcade.heard(what, good, function () { playSong(song); });
    if (good) {
      MG.fx.burst($('.pick.is-right'), '#ffcf33', 28);
      MG.audio.feedback(true);
      MG.say(MG.pick(['Yes! ', 'You got it! ', 'Super listening! ']) + what, 'good');
    } else {
      MG.audio.feedback(false);
      MG.say('Not quite. ' + what + ' Listen again!', 'bad');
      MG.arcade.later(listen, 700);
    }
    $('#next').hidden = false;
    stats();
  }

  function next() {
    at++;
    if (at >= ROUNDS) {
      MG.arcade.finish({
        stars: starsFor(right), title: right + ' of ' + ROUNDS + ' right',
        text: right >= 7 ? 'You really listen to how music feels!' : LEVELS[level.id][0] === 'scale' || LEVELS[level.id][0] === 'mode'
          ? 'Tip: listen to the third note (major or minor) and the seventh (a raised seventh means harmonic minor).'
          : 'Tip: close your eyes. Would you dance, or fall asleep?'
      });
    } else newSong();
  }

  $('#replay').addEventListener('click', listen);
  $('#next').addEventListener('click', next);

  MG.arcade.init({
    id: 'mood',
    levels: [
      { id: 'speed', name: 'Slow or fast', about: 'Is it a sleepy bear or a party monkey?' },
      { id: 'loud', name: 'Mouse or elephant', about: 'Is the music soft like a mouse, or loud like an elephant?' },
      { id: 'volume', name: 'Soft or loud', about: 'Slow or fast, and quiet mouse or loud elephant' },
      { id: 'feeling', name: 'Happy or sad', about: 'Major music sounds happy. Minor sounds sad' },
      { id: 'mixed', name: 'Mix it up', about: 'Slow or fast? Soft or loud? Happy or sad? Listen for each one' },
      { id: 'tricky', name: 'Tricky feelings', about: 'Happy or sad, even when the music is fast, slow, soft or loud' },
      { id: 'scales', name: 'Name the scale', about: 'Major, natural minor or harmonic minor?' },
      { id: 'modes', name: 'Scales and modes', about: 'Add the Dorian mode: minor with a bright sixth' }
    ].filter(function (l) { return MG.difficulty.tierOf('mood', l.id); }),
    start: function (which) {
      level = which;
      at = right = 0;
      rounds = makeRounds(level.id);
      var me = ++session;
      MG.audio.loadPlayable('piano').then(function () { if (session === me) newSong(); });
      q = null;
      $('#picks').replaceChildren();
      MG.say('Loading the piano…');
      MG.arcade.progress(0, ROUNDS, 'Song 1 of ' + ROUNDS);
    },
    stop: function () { session++; playing++; q = null; MG.audio.stopAll(); }
  });
})();
