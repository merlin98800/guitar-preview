/* Sleepy or Party?: listen to a short tune and say how it sounds:
   slow or fast, soft or loud, happy (major) or sad (minor). */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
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
    ]
  };
  var LEVELS = { speed: ['speed'], loud: ['volume'], volume: ['speed', 'volume'], feeling: ['feeling'], mixed: ['speed', 'volume', 'feeling'], tricky: ['feeling'] };
  /* On these levels the speed and loudness change too, to try to trick the ears. */
  var TRICKY = { tricky: true };
  var MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
  // Each tune leans on the third note of the scale, which is what makes it happy or sad.
  var TUNES = [[0, 2, 4, 2, 0, 2, 4, 7], [0, 1, 2, 4, 2, 1, 0, 0], [4, 2, 0, 2, 4, 4, 2, 0], [0, 2, 4, 7, 4, 2, 0, 0], [2, 1, 0, 2, 4, 2, 1, 0]];

  function rand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  /* A question for one round: { kind, answer, bpm, gain, minor, key, tune }. */
  function makeQuestion(kind, answer) {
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
      var one = makeQuestion(kind, KINDS[kind][Math.floor(i / kinds.length) % 2].id);
      if (TRICKY[levelId]) { one.bpm = rand(60, 150); one.gain = MG.pick([0.35, 0.7, 1]); }
      out.push(one);
    }
    return MG.shuffle(out);
  }
  /* The notes to play: [{ at (beats), midi, gain, dur (beats) }] */
  function notes(q) {
    var scale = q.minor ? MINOR : MAJOR, out = [];
    var tune = q.bpm > 120 ? q.tune.concat(q.tune) : q.tune;
    tune.forEach(function (d, i) {
      out.push({ at: i, midi: q.key + scale[d % 7] + 12 * Math.floor(d / 7), gain: q.gain, dur: 0.9 });
      if (i % 2 === 0) out.push({ at: i, midi: q.key - 12 + (i % 4 ? 7 : 0), gain: q.gain * 0.7, dur: 1.8 });
    });
    return out;
  }
  function starsFor(right) { return right >= 7 ? 3 : right >= 5 ? 2 : right >= 4 ? 1 : 0; }
  MG.mood = { KINDS: KINDS, LEVELS: LEVELS, makeRounds: makeRounds, notes: notes, starsFor: starsFor, ROUNDS: ROUNDS, current: function () { return q; } };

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

  function listen() {
    if (!q) return;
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
    MG.say(q.kind === 'speed' ? 'Is this music slow or fast?' : q.kind === 'volume' ? 'Is this music soft or loud?' : 'Does this music sound happy or sad?');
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
    var ans = KINDS[q.kind].filter(function (o) { return o.id === q.answer; })[0];
    if (good) {
      MG.fx.burst($('.pick.is-right'), '#ffcf33', 28);
      MG.audio.feedback(true);
      MG.say(MG.pick(['Yes! ', 'You got it! ', 'Super listening! ']) + 'That was ' + ans.about + '.', 'good');
    } else {
      MG.audio.feedback(false);
      MG.say('Not quite. That was ' + ans.about + '. Listen again!', 'bad');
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
        text: right >= 7 ? 'You really listen to how music feels!' : 'Tip: close your eyes. Would you dance, or fall asleep?'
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
      { id: 'tricky', name: 'Tricky feelings', about: 'Happy or sad, even when the music is fast, slow, soft or loud' }
    ],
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
