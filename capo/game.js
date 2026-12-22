/* Capo & Key: a capo raises every string by one semitone per fret, so the shapes you know
   sound in a higher key. Count semitones, work out the key you hear, where the capo goes and
   which shapes to play, transpose whole progressions, and hear how far a song moved. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, A = MG.audio, N = MG.neck, T = MG.theory, P = MG.pro;

  var KEYS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  var SHAPES = ['C', 'A', 'G', 'E', 'D'];
  var LEVELS = {
    steps: { kind: 'steps', rounds: 8 }, capo: { kind: 'capo', rounds: 8 }, where: { kind: 'where', rounds: 8 },
    shapes: { kind: 'shapes', rounds: 8 }, transpose: { kind: 'transpose', rounds: 6 }, ear: { kind: 'ear', rounds: 6 }
  };
  var MAJOR = [0, 2, 4, 5, 7, 9, 11], QUAL = ['major', 'minor', 'minor', 'major', 'major', 'minor'];
  var PROGRESSIONS = [[0, 3, 4, 0], [0, 4, 5, 3], [0, 5, 3, 4], [1, 4, 0, 0], [0, 3, 0, 4]];
  var MAJOR_KEYS = ['C', 'G', 'D', 'A', 'E', 'F', 'B♭', 'E♭'];

  function pc(name) { return KEYS.indexOf(name); }
  function up(name, semis) { return KEYS[(pc(name) + semis + 12) % 12]; }
  function semis(from, to) { return (pc(to) - pc(from) + 12) % 12; }
  /* A progression (scale degrees 0 to 5) as chord names in a key. */
  function names(key, degrees) { return degrees.map(function (d) { return T.chordSymbol(T.spell(key, MAJOR[d], d + 1), QUAL[d]); }).join(' – '); }
  function three(answer, pool) { return MG.shuffle([answer].concat(MG.shuffle(pool.filter(function (x, i) { return String(x) !== String(answer) && pool.indexOf(x) === i; })).slice(0, 2))); }

  function makeRound(levelId) {
    var kind = LEVELS[levelId].kind, r = { kind: kind };
    if (kind === 'steps') {
      r.from = MG.pick(KEYS); r.n = 1 + Math.floor(Math.random() * 7); r.to = up(r.from, r.n);
      r.answer = r.n; r.choices = three(r.n, [1, 2, 3, 4, 5, 6, 7].filter(function (x) { return Math.abs(x - r.n) <= 3; }));
    } else if (kind === 'capo') {
      r.shape = MG.pick(SHAPES); r.capo = 1 + Math.floor(Math.random() * 7); r.key = up(r.shape, r.capo);
      r.answer = r.key; r.choices = three(r.key, [up(r.key, 1), up(r.key, -1), up(r.key, 2), up(r.key, -2), up(r.shape, 0)]);
    } else if (kind === 'where') {
      r.shape = MG.pick(SHAPES); r.capo = 1 + Math.floor(Math.random() * 7); r.key = up(r.shape, r.capo);
      r.answer = r.capo; r.choices = three(r.capo, [r.capo - 1, r.capo + 1, r.capo + 2, r.capo - 2, 12 - r.capo].filter(function (x) { return x >= 1 && x <= 11; }));
    } else if (kind === 'shapes') {
      r.shape = MG.pick(SHAPES); r.capo = 1 + Math.floor(Math.random() * 5); r.key = up(r.shape, r.capo);
      r.answer = r.shape; r.choices = three(r.shape, SHAPES);
    } else if (kind === 'transpose') {
      r.deg = MG.pick(PROGRESSIONS); r.from = MG.pick(MAJOR_KEYS);
      do { r.to = MG.pick(MAJOR_KEYS); } while (r.to === r.from);
      r.answer = names(r.to, r.deg);
      var wrongKey = MG.pick(MAJOR_KEYS.filter(function (k) { return k !== r.to && k !== r.from; }));
      var flipped = r.deg.map(function (d) { return T.chordSymbol(T.spell(r.to, MAJOR[d], d + 1), QUAL[d] === 'major' ? 'minor' : 'major'); }).join(' – ');
      r.choices = MG.shuffle([r.answer, names(wrongKey, r.deg), flipped]);
    } else {
      r.n = 1 + Math.floor(Math.random() * 5); r.base = MG.pick([0, 2, 5, 7]); r.deg = MG.pick(PROGRESSIONS);
      r.answer = r.n; r.choices = three(r.n, [1, 2, 3, 4, 5, 6].filter(function (x) { return Math.abs(x - r.n) <= 2; }));
    }
    return r;
  }
  MG.capo = { LEVELS: LEVELS, KEYS: KEYS, up: up, semis: semis, names: names, makeRound: makeRound };

  /* ---------- Sound and drawing ---------- */
  var guitar = null, piano = null;
  /* The chord shape (moved up by the capo) on the neck. */
  function shapeDots(shape, capo) {
    return N.place(shape, N.CAGED[shape].pc).map(function (n) { return { s: n.s, f: n.f + capo, text: n.root ? 'R' : '', cls: n.root ? 'is-root' : '' }; });
  }
  function strum(shape, capo) {
    var c = A.context();
    if (!c) return;
    (guitar || Promise.resolve()).then(function () {
      shapeDots(shape, capo).sort(function (a, b) { return a.s - b.s; }).forEach(function (n, i) { A.playPitch('guitar', N.midi(n.s, n.f), c.currentTime + 0.05 + i * 0.035, 1.6, 0.7); });
    });
  }
  /* A progression on the piano, from a key note (pitch class), n semitones up. */
  function progression(base, deg, at) {
    var c = A.context(), beat = 0.62;
    deg.forEach(function (d, i) {
      var root = 48 + ((base + MAJOR[d]) % 12), third = QUAL[d] === 'major' ? 4 : 3;
      [root - 12, root, root + third, root + 7, root + 12].forEach(function (m, k) { A.playPitch('piano', m, at + i * 2 * beat, 2 * beat * 0.95, k ? 0.42 : 0.55); });
    });
    return at + deg.length * 2 * beat;
    void c;
  }
  function earPlay(r) {
    var c = A.context();
    if (!c) return;
    A.stopAll();
    (piano || Promise.resolve()).then(function () {
      var end = progression(r.base, r.deg, c.currentTime + 0.15);
      progression(r.base + r.n, r.deg, end + 0.7);
    });
  }

  var quiz = P.quiz({
    id: 'capo', listen: false,
    levels: [
      { id: 'steps', name: 'Count semitones', about: 'How far is it from one key to another?' },
      { id: 'capo', name: 'What do you hear?', about: 'Shapes plus capo: which key sounds?' },
      { id: 'where', name: 'Where is the capo?', about: 'The song’s key and your shapes: which fret?' },
      { id: 'shapes', name: 'Which shapes?', about: 'The song’s key and the capo: which shapes?' },
      { id: 'transpose', name: 'Transpose', about: 'Move a whole progression into a new key' },
      { id: 'ear', name: 'By ear', about: 'The same chords, higher: by how many semitones?' }
    ],
    rounds: function (id) { return LEVELS[id].rounds; },
    start: function () { guitar = A.loadPlayable('guitar'); piano = A.loadPlayable('piano'); },
    make: function (id) { return makeRound(id); },
    show: function (r) {
      $('#fact').hidden = true;
      $('#prog').hidden = r.kind !== 'transpose';
      $('#listen').hidden = r.kind !== 'ear';
      var ask, neck = null;
      if (r.kind === 'steps') { ask = 'How many semitones up from ' + r.from + ' to ' + r.to + '?'; neck = { dots: [{ s: 0, f: pc(r.from) >= 4 ? pc(r.from) - 4 : pc(r.from) + 8, text: r.from, cls: 'is-root' }] }; }
      if (r.kind === 'capo') { ask = 'Capo on fret ' + r.capo + ', you play ' + r.shape + ' shapes. Which key do you hear?'; neck = { capo: r.capo, dots: shapeDots(r.shape, r.capo) }; }
      if (r.kind === 'where') { ask = 'The song is in ' + r.key + '. You want to play ' + r.shape + ' shapes. Where does the capo go?'; neck = { dots: shapeDots(r.shape, 0) }; }
      if (r.kind === 'shapes') { ask = 'The song is in ' + r.key + ' and the capo is on fret ' + r.capo + '. Which shapes do you play?'; neck = { capo: r.capo }; }
      if (r.kind === 'transpose') { ask = 'Move this progression from ' + r.from + ' major to ' + r.to + ' major.'; $('#prog').textContent = names(r.from, r.deg); }
      if (r.kind === 'ear') ask = 'You hear four chords, then the same chords higher. How many semitones higher?';
      $('#neck').hidden = !neck;
      if (neck) N.draw($('#neck'), Object.assign({ from: 0, to: 12, locked: true }, neck));
      $('#ask').textContent = ask;
      var fmt = { steps: function (x) { return x + ' semitone' + (x > 1 ? 's' : ''); }, capo: function (x) { return x + ' major'; }, where: function (x) { return 'Fret ' + x; },
        shapes: function (x) { return x + ' shapes'; }, transpose: function (x) { return x; }, ear: function (x) { return '+' + x; } }[r.kind];
      P.picks($('#picks'), r.choices.map(function (x) { return { id: x, title: fmt(x) }; }), answer, r.kind === 'transpose' ? 'is-wide' : '');
      MG.say(ask);
      if (r.kind === 'ear') { MG.arcade.wait(); P.withSound(function () { if (quiz.round() === r) earPlay(r); }); }
    },
    tip: function (id, stars) { return stars === 3 ? 'You can play any song in any key now!' : 'Tip: count up the twelve notes: C, D♭, D, E♭, E, F, F♯, G, A♭, A, B♭, B.'; }
  });

  function answer(id) {
    var r = quiz.round();
    if (!r || r.done) return;
    var good = String(id) === String(r.answer), text;
    P.reveal($('#picks'), r.answer, id);
    if (r.kind === 'steps') text = r.from + ' to ' + r.to + ' is ' + r.n + ' semitone' + (r.n > 1 ? 's' : '') + '.';
    if (r.kind === 'capo') text = r.shape + ' shapes with the capo on ' + r.capo + ' sound in ' + r.key + ' (' + r.shape + ' + ' + r.capo + ').';
    if (r.kind === 'where') text = 'From ' + r.shape + ' up to ' + r.key + ' is ' + r.capo + ' semitones: capo on fret ' + r.capo + '.';
    if (r.kind === 'shapes') text = r.key + ' down ' + r.capo + ' semitones is ' + r.shape + ': play ' + r.shape + ' shapes.';
    if (r.kind === 'transpose') text = 'Up ' + semis(r.from, r.to) + ' semitones: ' + r.answer + '.';
    if (r.kind === 'ear') text = 'The chords moved up ' + r.n + ' semitone' + (r.n > 1 ? 's' : '') + '.';
    if (r.kind === 'capo' || r.kind === 'where' || r.kind === 'shapes') { N.draw($('#neck'), { from: 0, to: 12, locked: true, capo: r.capo, dots: shapeDots(r.shape, r.capo) }); $('#neck').hidden = false; strum(r.shape, r.capo); }
    $('#fact').hidden = false;
    $('#fact').textContent = text;
    MG.say(text, good ? 'good' : 'bad');
    var replay = r.kind === 'ear' ? function () { earPlay(r); } : r.shape ? function () { strum(r.shape, r.capo || 0); } : null;
    quiz.done(good, text, replay, good ? 2600 : 4600);
  }

  $('#listen').addEventListener('click', function () { var r = quiz.round(); if (r && r.kind === 'ear') P.withSound(function () { earPlay(r); }); });
})();
