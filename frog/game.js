/* Frog Pond Pitch: hear two notes, then tap the lily pad that shows where the second note went.
   Every answer names the interval that played ("C up to G is a perfect fifth").
   Expert levels (teens and adults): name the interval, then the kind of chord: triads, seventh
   chords, then altered dominants. Each level starts on one root (C), so the chords are compared
   like for like, then moves to other roots. Every answer names the chord and its notes, and a
   wrong answer says how the chord you chose is different. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, T = MG.theory;
  var ROUNDS = 10;

  /* How far apart the two notes are, in semitones. same is the chance of the same note twice.
     Expert levels have a kind instead, and lily pads with names. */
  var LEVELS = {
    leaps: { low: 7, high: 12, same: 0 },
    bounce: { low: 5, high: 9, same: 0 },
    steps: { low: 2, high: 5, same: 0 },
    stay: { low: 3, high: 7, same: 0.25 },
    same: { low: 1, high: 3, same: 0.25 },
    tiny: { low: 1, high: 2, same: 0.3 },
    intervals: { kind: 'interval', pool: [3, 4, 5, 7, 9, 12] },
    triads: { kind: 'chord', pool: ['major', 'minor', 'dim', 'aug', 'sus2', 'sus4'] },
    sevenths: { kind: 'chord', pool: ['dom7', 'maj7', 'min7', 'half', 'dim7', 'minmaj7', 'augmaj7'] },
    altered: { kind: 'chord', pool: ['dom7b5', 'dom7s5', 'flat9', 'sharp9'] }
  };
  // The first rounds of a level stay on this root; the rest move to other roots.
  var SAME_ROOT = 5;
  var PADS = {
    higher: { x: 72, y: 24, text: 'Higher ⬆' },
    same: { x: 74, y: 54, text: 'Same ➡' },
    lower: { x: 72, y: 82, text: 'Lower ⬇' }
  };
  // Four named lily pads, two by two, for the Expert levels
  var SPOTS = [{ x: 56, y: 27 }, { x: 83, y: 27 }, { x: 56, y: 74 }, { x: 83, y: 74 }];
  var HOME = { x: 20, y: 56 };
  var ROOTS = ['C', 'D', 'E♭', 'E', 'F', 'G', 'A', 'B♭'];
  var SHORT = { 3: 'Minor 3rd', 4: 'Major 3rd', 5: 'Perfect 4th', 7: 'Perfect 5th', 9: 'Major 6th', 12: 'Octave',
    major: 'Major', minor: 'Minor', dim: 'Diminished', aug: 'Augmented', sus2: 'Sus 2', sus4: 'Sus 4',
    maj7: 'Major 7', dom7: 'Dominant 7', min7: 'Minor 7', half: 'Half-dim. 7', dim7: 'Diminished 7', minmaj7: 'Minor-major 7', augmaj7: 'Aug. major 7',
    dom7b5: '7♭5', dom7s5: '7♯5', flat9: '7♭9', sharp9: '7♯9' };

  function rand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  /* Returns { first, second, answer } with midi notes and 'higher', 'lower' or 'same';
     on Expert levels { notes, answer, choices, root, kind }. */
  function makeRound(levelId, n) {
    var L = LEVELS[levelId];
    if (L.kind) {
      var answer = MG.pick(L.pool);
      var others = MG.shuffle(L.pool.filter(function (x) { return x !== answer; })).slice(0, 3);
      var choices = [answer].concat(others).sort(function (a, b) { return L.pool.indexOf(a) - L.pool.indexOf(b); });
      var root = (n || 0) < SAME_ROOT ? 'C' : MG.pick(ROOTS), base = 57 + ((T.pc(root) - 9 + 12) % 12); // from A3 up to G♯4
      var notes = L.kind === 'interval' ? [base, base + answer] : T.CHORDS[answer].steps.map(function (s) { return base + s[0]; });
      return { kind: L.kind, root: root, notes: notes, answer: String(answer), choices: choices.map(String) };
    }
    var first = rand(57, 69);
    var size = Math.random() < L.same ? 0 : rand(L.low, L.high);
    var dir = Math.random() < 0.5 ? 1 : -1;
    var second = first + dir * size;
    if (second < 52 || second > 86) { dir = -dir; second = first + dir * size; }
    return { first: first, second: second, answer: size === 0 ? 'same' : dir > 0 ? 'higher' : 'lower' };
  }
  /* After a wrong answer: what the chosen interval or chord would have been, and how it differs. */
  function difference(r, chosen) {
    if (r.kind === 'interval') {
      var a = +r.answer, b = +chosen;
      return 'You chose ' + (b === 12 ? 'an' : 'a') + ' ' + T.interval(b).name + ', ' + Math.abs(b - a) + ' semitone' + (Math.abs(b - a) === 1 ? '' : 's') + (b > a ? ' wider.' : ' narrower.');
    }
    if (r.kind === 'chord') return 'You chose ' + T.chordSymbol(r.root, chosen) + ': ' + T.chordNotes(r.root, chosen).join(', ') + '. ' + T.compare(r.root, r.answer, chosen);
    return '';
  }
  /* What played, in words: "C up to G is a perfect fifth." or "That was C minor: C, E♭, G." */
  function describe(r) {
    if (r.kind === 'interval') return T.describe(r.notes[0], r.notes[1]);
    if (r.kind === 'chord') {
      var alt = T.altered(r.root, r.answer);
      return 'That was ' + T.chordSymbol(r.root, r.answer) + ', ' + T.chordName(r.root, r.answer) + ': ' + T.chordNotes(r.root, r.answer).join(', ') + '.' + (alt ? ' ' + alt : '');
    }
    return T.describe(r.first, r.second);
  }
  function starsFor(right) { return right >= 9 ? 3 : right >= 7 ? 2 : right >= 5 ? 1 : 0; }
  MG.frog = { LEVELS: LEVELS, makeRound: makeRound, describe: describe, difference: difference, SAME_ROOT: SAME_ROOT, starsFor: starsFor, ROUNDS: ROUNDS, current: function () { return round; } };

  var level = null, round = null, played = 0, right = 0, piano = null;

  function place(node, at) { node.style.left = at.x + '%'; node.style.top = at.y + '%'; }

  function floatNote(at) {
    var n = el('span', { class: 'note-bubble', 'aria-hidden': 'true' }, '♪');
    place(n, { x: at.x, y: at.y - 18 });
    $('#pond').appendChild(n);
    setTimeout(function () { n.remove(); }, 1100);
  }

  /* Where each answer's lily pad is. */
  function spot(kind) {
    if (round && round.choices) return SPOTS[round.choices.indexOf(kind)];
    return PADS[kind];
  }

  function drawPads() {
    var home = el('div', { class: 'pad home', 'aria-hidden': 'true' });
    place(home, HOME);
    var named = !!round.choices;
    var kinds = named ? round.choices : LEVELS[level.id].same > 0 ? ['higher', 'same', 'lower'] : ['higher', 'lower'];
    $('#pads').replaceChildren.apply($('#pads'), [home].concat(kinds.map(function (k) {
      var pad = el('button', { type: 'button', class: 'pad' + (named ? ' is-word' : ''), 'data-answer': k, disabled: true, onclick: function () { answer(k); } },
        el('span', {}, named ? SHORT[k] : PADS[k].text));
      place(pad, spot(k));
      return pad;
    })));
  }

  function setPads(on) { document.querySelectorAll('#pads button').forEach(function (b) { b.disabled = !on; }); }

  /* Plays a round's sound: two notes one after the other; a chord as a broken chord, then
     all together. Returns the seconds it takes. */
  function sound(r) {
    var ctx = MG.audio.context();
    if (!ctx) return 0;
    var t = ctx.currentTime + 0.15;
    if (!r.kind) {
      MG.audio.playPitch('piano', r.first, t, 0.6);
      MG.audio.playPitch('piano', r.second, t + 0.85, 0.7);
      return 1;
    }
    var gap = 0.55;
    r.notes.forEach(function (m, i) { MG.audio.playPitch('piano', m, t + i * gap, 0.9); });
    var all = t + r.notes.length * gap + 0.15;
    r.notes.forEach(function (m) { MG.audio.playPitch('piano', m, all, 1.6); });
    return r.notes.length * gap + 0.3;
  }

  /* Plays the round. The pads open once the last note starts. */
  function listen() {
    if (!round) return;
    MG.audio.stopAll();
    if (!MG.audio.context()) return;
    var secs = sound(round);
    floatNote(HOME);
    var r = round;
    MG.arcade.later(function () {
      if (round !== r) return;
      floatNote({ x: 40, y: 54 });
      if (!r.done) {
        setPads(true);
        MG.say(!r.kind ? 'Did the note go up or down? Tap a lily pad!' : r.kind === 'interval' ? 'Which interval was it? Tap a lily pad!' : 'Which kind of chord was it? Tap a lily pad!');
      }
    }, Math.round(secs * 1000));
  }

  function stats() {
    MG.arcade.stats({ Right: right, Jump: Math.min(played + 1, ROUNDS) + '/' + ROUNDS });
    MG.arcade.progress(played, ROUNDS, 'Jump ' + Math.min(played + 1, ROUNDS) + ' of ' + ROUNDS);
  }

  function newRound() {
    round = makeRound(level.id, played);
    $('#compare').hidden = true;
    var frog = $('#frog');
    frog.className = 'frog big-emoji';
    frog.style.transition = 'none';
    place(frog, HOME);
    void frog.offsetWidth;
    frog.style.transition = '';
    drawPads();
    $('#next').hidden = true;
    stats();
    MG.say(round.kind === 'chord' ? 'Listen to the chord…' : 'Listen to the two notes…');
    (piano || Promise.resolve()).then(function () { listen(); });
  }

  function answer(kind) {
    if (!round || round.done) return;
    round.done = true;
    setPads(false);
    var good = kind === round.answer;
    var frog = $('#frog');
    var pad = $('#pads [data-answer="' + kind + '"]');
    place(frog, spot(kind));
    frog.classList.add('is-jumping');
    played++;
    if (good) right++;
    var r = round, what = describe(r);
    MG.arcade.heard(what, good, function () { MG.audio.stopAll(); sound(r); });
    MG.audio.tone(good ? 520 : 300, 0, 0.18, 0.2, 'sine', good ? 900 : 160);
    MG.arcade.later(function () {
      if (round !== r) return;
      frog.classList.remove('is-jumping');
      if (good) {
        frog.classList.add('is-happy');
        pad.classList.add('is-right');
        MG.fx.burst(pad, '#fff6a0', 26);
        MG.audio.feedback(true);
        MG.say(MG.pick(['Ribbit! ', 'Great ears! ', 'Perfect jump! ']) + what, 'good');
        MG.arcade.later(function () { if (round === r) next(); }, r.kind ? 2600 : 2000);
      } else {
        frog.classList.add('is-splash');
        pad.classList.add('is-wrong');
        $('#pads [data-answer="' + round.answer + '"]').classList.add('is-glow');
        MG.audio.noise(900, 0.7, 0, 0.5, 1.2);
        MG.say('Splash! ' + what + (r.kind ? ' ' + difference(r, kind) : ' Listen again.'), 'bad');
        MG.arcade.later(function () { if (round === r) listen(); }, 900);
        $('#next').hidden = false;
        // Hear the right answer, then the one you chose, on the same root.
        if (r.kind) {
          compareWith = kind;
          $('#compare').hidden = false;
          $('#compare').textContent = '🔀 Compare with ' + SHORT[kind];
        }
      }
      stats();
    }, 560);
  }

  function next() {
    if (played >= ROUNDS) {
      var expert = !!LEVELS[level.id].kind;
      MG.arcade.finish({
        stars: starsFor(right), title: right + ' of ' + ROUNDS + ' jumps',
        text: right >= 9 ? 'The frog is so happy. What great ears!' : expert
          ? 'Tip: sing a song you know that starts with each interval or chord, and compare.'
          : 'Tip: sing the two notes quietly. Does your voice go up or down?'
      });
    } else newRound();
  }

  var compareWith = null;
  /* The chord or interval that played, then the one the player chose. */
  $('#compare').addEventListener('click', function () {
    if (!round || !compareWith) return;
    var r = round, other = { kind: r.kind, root: r.root, notes: null };
    var base = r.notes[0];
    other.notes = r.kind === 'interval' ? [base, base + Number(compareWith)] : T.CHORDS[compareWith].steps.map(function (s) { return base + s[0]; });
    MG.audio.stopAll();
    var secs = sound(r);
    var ctx = MG.audio.context();
    if (!ctx) return;
    MG.arcade.later(function () { if (round === r) sound(other); }, Math.round((secs + 1.6) * 1000));
    MG.say('First ' + (r.kind === 'interval' ? T.interval(+r.answer).name : T.chordSymbol(r.root, r.answer)) + ', the right answer. Then ' +
      (r.kind === 'interval' ? T.interval(+compareWith).name : T.chordSymbol(r.root, compareWith)) + ', your answer.');
  });
  $('#again').addEventListener('click', listen);
  $('#next').addEventListener('click', next);

  MG.arcade.init({
    id: 'frog',
    levels: [
      { id: 'leaps', name: 'Big jumps', about: 'The two notes are far apart' },
      { id: 'bounce', name: 'Bouncy jumps', about: 'A little closer. Listen carefully!' },
      { id: 'steps', name: 'Small hops', about: 'The notes are closer together' },
      { id: 'stay', name: 'Stay or jump?', about: 'Sometimes the frog stays: the same note twice' },
      { id: 'same', name: 'Tiny steps', about: 'Very close notes, and sometimes the same note' },
      { id: 'tiny', name: 'Tiniest steps', about: 'The closest notes of all. Super ears!' },
      { id: 'intervals', name: 'Name the interval', about: 'Thirds, fourths, fifths, sixths and the octave' },
      { id: 'triads', name: 'Chord types', about: 'Major, minor, diminished, augmented, sus2 or sus4?' },
      { id: 'sevenths', name: 'Seventh chords', about: 'Seven kinds of four-note chord, from dominant 7 to augmented-major 7' },
      { id: 'altered', name: 'Altered dominants', about: 'C7♭5, C7♯5, C7♭9 and C7♯9: which note was raised or lowered?' }
    ].filter(function (l) { return MG.difficulty.tierOf('frog', l.id); }),
    start: function (which) {
      level = which;
      played = right = 0;
      round = null;
      piano = MG.audio.loadPlayable('piano');
      newRound();
    },
    stop: function () { round = null; MG.audio.stopAll(); }
  });
})();
