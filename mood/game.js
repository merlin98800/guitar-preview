/* Sleepy or Party?: listen to a short tune and say how it sounds:
   slow or fast, soft or loud, happy (major) or sad (minor).
   Expert levels (teens and adults): a short melody in one scale. First say how it feels to
   you (every feeling is accepted), then which scale it is: only the scale is scored. The answer
   shows the scale's notes with the ones that tell it apart, plays the melody again, and lets
   you hear the same melody in the other scales, or slower and faster. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, T = MG.theory;
  var ROUNDS = 8;

  // The Expert answers. feel: how many people describe it (not a rule). key: the scale
  // degrees (0 is the first note) that tell it apart from its neighbour.
  var SCALE = {
    major: { id: 'major', face: '☀️', name: 'Major', about: 'the major scale', feel: 'bright or happy', key: [2] },
    minor: { id: 'minor', face: '🌧️', name: 'Natural minor', about: 'the natural minor scale', feel: 'sad or thoughtful', key: [2] },
    harmonic: { id: 'harmonic', face: '🐍', name: 'Harmonic minor', about: 'the harmonic minor scale', feel: 'tense or exotic', key: [5, 6] },
    dorian: { id: 'dorian', face: '🎷', name: 'Dorian', about: 'the Dorian mode', feel: 'minor, but warmer and brighter', key: [5] }
  };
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
    scale: [SCALE.major, SCALE.minor],
    harmonic: [SCALE.major, SCALE.minor, SCALE.harmonic],
    mode: [SCALE.major, SCALE.minor, SCALE.harmonic, SCALE.dorian]
  };
  var LEVELS = { speed: ['speed'], loud: ['volume'], volume: ['speed', 'volume'], feeling: ['feeling'], mixed: ['speed', 'volume', 'feeling'], tricky: ['feeling'],
    scales: ['scale'], harmonic: ['harmonic'], modes: ['mode'] };
  // How a melody can feel. Any answer is right: feelings are personal.
  var FEELINGS = [['bright', '☀️', 'Bright'], ['sad', '🌧️', 'Sad'], ['tense', '😬', 'Tense'], ['calm', '🌊', 'Calm'], ['mysterious', '🌙', 'Mysterious']];
  /* Short melodies as scale degrees (0 is the first note, 7 the octave), all in the same rhythm
     of beats, so only the scale changes. Each one uses the third, sixth and seventh, the notes
     that tell the scales apart. */
  var MELODIES = [
    { notes: [0, 1, 2, 3, 4, 5, 6, 7, 4, 2, 0], beats: [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 1, 1, 1, 2] },
    { notes: [4, 5, 6, 7, 6, 5, 4, 2, 1, 0], beats: [0.5, 0.5, 0.5, 1.5, 0.5, 0.5, 1, 1, 1, 2] },
    { notes: [0, 2, 4, 2, 5, 4, 6, 7], beats: [1, 1, 1, 1, 1, 1, 1, 3] },
    { notes: [7, 6, 5, 4, 2, 3, 4, 5, 6, 7], beats: [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 0.5, 0.5, 2] }
  ];
  var ROOTS = ['C', 'D', 'E', 'F', 'G', 'A'];
  /* On these levels the speed and loudness change too, to try to trick the ears. */
  var TRICKY = { tricky: true };
  var MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10];
  // Each tune leans on the third note of the scale, which is what makes it happy or sad.
  var TUNES = [[0, 2, 4, 2, 0, 2, 4, 7], [0, 1, 2, 4, 2, 1, 0, 0], [4, 2, 0, 2, 4, 4, 2, 0], [0, 2, 4, 7, 4, 2, 0, 0], [2, 1, 0, 2, 4, 2, 1, 0]];

  function rand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  function expertKind(kind) { return kind === 'scale' || kind === 'harmonic' || kind === 'mode'; }
  /* A question for one round: { kind, answer, bpm, gain, minor, key, tune }.
     Scales and modes also have root (its name), scale (its id in theory.js) and melody. */
  function makeQuestion(kind, answer) {
    if (expertKind(kind)) {
      var root = MG.pick(ROOTS);
      return { kind: kind, answer: answer, scale: answer, root: root, key: 57 + ((T.pc(root) - 9 + 12) % 12), bpm: 100, gain: 0.7, melody: MG.pick(MELODIES) };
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
      out.push(one);
    }
    return MG.shuffle(out);
  }
  /* The notes to play: [{ at (beats), midi, gain, dur (beats) }] */
  function notes(q) {
    var scale = q.minor ? MINOR : MAJOR, out = [];
    // A melody in the scale, over its first note held low
    if (q.scale) {
      var steps = T.SCALES[q.scale].steps, at = 0;
      q.melody.notes.forEach(function (d, i) {
        var len = q.melody.beats[i];
        out.push({ at: at, midi: q.key + steps[d % 7] + 12 * Math.floor(d / 7), gain: q.gain, dur: len * 0.92 });
        at += len;
      });
      out.push({ at: 0, midi: q.key - 12, gain: q.gain * 0.5, dur: at / 2 });
      out.push({ at: at / 2, midi: q.key - 12, gain: q.gain * 0.5, dur: at / 2 });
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
  /* Why the answer is that scale, with the notes that tell it apart. */
  function explain(q) {
    var n = T.scaleNotes(q.root, q.scale), maj = T.scaleNotes(q.root, 'major'), min = T.scaleNotes(q.root, 'minor');
    return {
      major: q.root + ' major: the third note is ' + n[2] + ', a major third above ' + q.root + '. Natural minor lowers it to ' + min[2] + '.',
      minor: q.root + ' natural minor: the third note is ' + n[2] + ', a minor third, one semitone lower than the ' + maj[2] + ' of ' + q.root + ' major.',
      harmonic: q.root + ' harmonic minor: natural minor with the seventh note raised to ' + n[6] + '. Listen for ' + n[5] + ' – ' + n[6] + ' – ' + q.root + ': the wide step from ' + n[5] + ' to ' + n[6] + ' pulls hard toward home.',
      dorian: q.root + ' Dorian: natural minor with a raised sixth, ' + n[5] + ' instead of ' + min[5] + '.'
    }[q.scale];
  }
  MG.mood = { KINDS: KINDS, LEVELS: LEVELS, SCALE: SCALE, MELODIES: MELODIES, FEELINGS: FEELINGS, makeRounds: makeRounds, notes: notes, starsFor: starsFor, describe: describe, explain: explain, ROUNDS: ROUNDS, current: function () { return q; } };

  var level = null, rounds = [], at = 0, right = 0, q = null, playing = 0, session = 0, felt = '';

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
  /* bpm and scale may be changed, to hear the same melody slower, faster or in another scale. */
  function playSong(q, bpm, scale) {
    var ctx = MG.audio.context();
    if (!ctx) return;
    MG.audio.stopAll();
    if (bpm || scale) q = Object.assign({}, q, { bpm: bpm || q.bpm, scale: scale || q.scale });
    var me = ++playing, beat = 60 / q.bpm, t = ctx.currentTime + 0.15;
    notes(q).forEach(function (n) {
      MG.audio.playPitch('piano', n.midi, t + n.at * beat, n.dur * beat, n.gain);
      if (n.midi >= q.key) MG.arcade.later(function () { if (playing === me) thump(n.gain); }, (0.15 + n.at * beat) * 1000);
    });
  }

  /* Expert: "How does it feel to you?" Every feeling is accepted and not scored. */
  function drawFeelings() {
    var box = $('#feel');
    box.hidden = !q.scale;
    if (!q.scale) return;
    felt = '';
    box.replaceChildren(el('p', { class: 'ask' }, '1. How does it feel to you?', el('small', {}, ' Any answer is fine.')),
      el('div', { class: 'feel-chips', role: 'group', 'aria-label': 'How it feels' }, FEELINGS.map(function (f) {
        return el('button', { type: 'button', class: 'chip', 'data-feel': f[0], 'aria-pressed': 'false', onclick: function () {
          felt = f[0];
          box.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.feel === f[0])); });
        } }, el('span', { 'aria-hidden': 'true' }, f[1] + ' '), f[2]);
      })),
      el('p', { class: 'ask' }, '2. Which scale is it?'));
  }

  /* Expert: after the answer, the scale's notes with the ones that tell it apart, why, and
     buttons to hear the melody again, slower, faster or in the other scales. */
  function drawReveal(good) {
    var box = $('#reveal'), sc = SCALE[q.scale], notes = T.scaleNotes(q.root, q.scale), song = q;
    var feeling = FEELINGS.filter(function (f) { return f[0] === felt; })[0];
    var others = KINDS[q.kind].filter(function (o) { return o.id !== q.scale; });
    box.hidden = false;
    box.replaceChildren(
      el('h3', {}, (good ? '✓ ' : '') + q.root + ' ' + sc.name),
      el('ol', { class: 'scale-notes', 'aria-label': 'The notes of ' + q.root + ' ' + sc.name },
        notes.map(function (n, i) { return el('li', { class: sc.key.indexOf(i) >= 0 ? 'is-key' : null }, el('b', {}, n), el('small', {}, String(i + 1))); })),
      el('p', {}, explain(q)),
      el('p', { class: 'feel-note' }, (feeling ? 'You felt it was ' + feeling[2].toLowerCase() + '. ' : '') +
        'Many people hear ' + (sc.id === 'dorian' ? 'Dorian' : sc.name.toLowerCase()) + ' as ' + sc.feel + ', but feelings are personal: there is no wrong feeling.'),
      el('div', { class: 'reveal-row' },
        el('button', { type: 'button', class: 'btn small', id: 'hear-again', onclick: function () { playSong(song); } }, '🔊 Again'),
        el('button', { type: 'button', class: 'btn small', id: 'hear-slow', onclick: function () { playSong(song, 60); tempoNote(); } }, '🐢 Slower'),
        el('button', { type: 'button', class: 'btn small', id: 'hear-fast', onclick: function () { playSong(song, 168); tempoNote(); } }, '🐇 Faster')),
      el('div', { class: 'reveal-row' }, el('span', {}, 'Same melody in:'), others.map(function (o) {
        return el('button', { type: 'button', class: 'btn small', 'data-compare': o.id, onclick: function () {
          playSong(song, 0, o.id);
          MG.say('The same melody in ' + q.root + ' ' + o.name.toLowerCase() + ': ' + T.scaleNotes(q.root, o.id).join(', ') + '.');
        } }, o.face + ' ' + o.name);
      })));
  }
  function tempoNote() { MG.say('Same scale, new speed. Does it feel different? Tempo changes the mood, not the scale.'); }

  function newSong() {
    q = rounds[at];
    q.done = false;
    $('#next').hidden = true;
    $('#reveal').hidden = true;
    drawFeelings();
    var opts = KINDS[q.kind];
    $('#picks').replaceChildren.apply($('#picks'), opts.map(function (o) {
      return el('button', { type: 'button', class: 'pick', 'data-answer': o.id, onclick: function () { answer(o.id); } },
        el('span', { class: 'big-emoji', 'aria-hidden': 'true' }, o.face), el('b', {}, o.name), el('small', {}, o.about));
    }));
    stats();
    $('#picks').classList.toggle('has-many', opts.length > 2);
    MG.say(q.kind === 'speed' ? 'Is this music slow or fast?' : q.kind === 'volume' ? 'Is this music soft or loud?'
      : q.scale ? 'How does it feel to you? Then: which scale is it?' : 'Does this music sound happy or sad?');
    MG.arcade.wait();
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
    if (q.scale) {
      // The scale is scored, never the feeling. The answer is shown and the melody plays again.
      $('#feel').querySelectorAll('.chip').forEach(function (c) { c.disabled = true; });
      if (good) { MG.fx.burst($('.pick.is-right'), '#ffcf33', 28); MG.audio.feedback(true); } else MG.audio.feedback(false);
      MG.say((good ? 'Yes! ' : 'Not quite. ') + what, good ? 'good' : 'bad');
      drawReveal(good);
      MG.arcade.later(listen, 900);
    } else if (good) {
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
        text: right >= 7 ? 'You really listen to how music sounds!' : expertKind(LEVELS[level.id][0])
          ? 'Tip: listen to the third note (major or minor), the sixth (a raised sixth means Dorian) and the seventh (a raised seventh means harmonic minor).'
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
      { id: 'scales', name: 'Major or minor scale', about: 'A short melody: major or natural minor? Listen to the third' },
      { id: 'harmonic', name: 'Harmonic minor', about: 'Add harmonic minor, with its raised seventh (F, G♯, A in A minor)' },
      { id: 'modes', name: 'The Dorian mode', about: 'Add Dorian: natural minor with a raised sixth' }
    ].filter(function (l) { return MG.difficulty.tierOf('mood', l.id); }),
    start: function (which) {
      level = which;
      at = right = 0;
      rounds = makeRounds(level.id);
      var me = ++session;
      MG.audio.loadPlayable('piano').then(function () { if (session === me) newSong(); });
      q = null;
      $('#picks').replaceChildren();
      $('#feel').hidden = $('#reveal').hidden = true;
      MG.say('Loading the piano…');
      MG.arcade.progress(0, ROUNDS, 'Song 1 of ' + ROUNDS);
    },
    stop: function () { session++; playing++; q = null; MG.audio.stopAll(); }
  });
})();
