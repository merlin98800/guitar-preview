/* Genre Detective: a groove plays (drums, bass and keys); name its style. Every answer
   explains the clue that gives the style away. The last level asks for the clue itself. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, B = MG.band, P = MG.pro;
  var S = B.STYLES;
  var ICONS = { rock: '🎸', halftime: '🐢', disco: '🪩', funk: '🕺', reggae: '🌴', hiphop: '🎤', shuffle: '🎷', swing: '🎺', waltz: '💃', bossa: '🌊' };
  var ALL = Object.keys(S);
  var LEVELS = {
    three: { styles: ['rock', 'reggae', 'waltz'], rounds: 8 },
    feel: { styles: ['rock', 'swing', 'shuffle', 'waltz'], rounds: 8 },
    dance: { styles: ['disco', 'funk', 'hiphop', 'reggae'], rounds: 8 },
    latin: { styles: ['bossa', 'swing', 'funk', 'rock', 'halftime'], rounds: 8, choices: 4 },
    all: { styles: ALL, rounds: 10, choices: 4 },
    clues: { styles: ALL, rounds: 8, choices: 3, clue: true }
  };
  var KEYS = [0, 2, 4, 5, 7, 9];

  function makeRound(levelId, n, last) {
    var L = LEVELS[levelId], style;
    do { style = MG.pick(L.styles); } while (style === last && L.styles.length > 1);
    var others = MG.shuffle(L.styles.filter(function (s) { return s !== style; }));
    var choices = MG.shuffle([style].concat(others.slice(0, (L.choices || L.styles.length) - 1)));
    return { style: style, bpm: B.tempo(style), key: MG.pick(KEYS), choices: choices, clue: !!L.clue };
  }
  MG.genre = { LEVELS: LEVELS, ICONS: ICONS, makeRound: makeRound };

  var last = '';
  function play(r) {
    var c = MG.audio.context();
    if (!c) return;
    MG.audio.stopAll();
    var t = c.currentTime + 0.12, bars = S[r.style].beats === 3 ? 4 : 2;
    var end = B.play(r.style, t, bars, { bpm: r.bpm, key: r.key });
    var stage = $('#stage');
    stage.classList.add('is-playing');
    MG.arcade.later(function () { stage.classList.remove('is-playing'); }, Math.round((end - c.currentTime) * 1000));
  }

  var quiz = P.quiz({
    id: 'genre', listen: true,
    levels: [
      { id: 'three', name: 'Three suspects', about: 'Rock, reggae or a waltz?' },
      { id: 'feel', name: 'Straight or swung?', about: 'Rock, swing, shuffle and waltz' },
      { id: 'dance', name: 'Dance floor', about: 'Disco, funk, hip-hop and reggae' },
      { id: 'latin', name: 'Around the world', about: 'Bossa nova, swing, funk, rock and half-time' },
      { id: 'all', name: 'Every style', about: 'Ten styles, four suspects at a time' },
      { id: 'clues', name: 'The clue', about: 'Not the name: what gives the style away?' }
    ],
    rounds: function (id) { return LEVELS[id].rounds; },
    make: function (id, n) { var r = makeRound(id, n, last); last = r.style; r.n = n + 1; return r; },
    show: function (r) {
      $('#case-no').textContent = 'Case ' + r.n;
      $('#fact').hidden = true;
      $('#ask').textContent = r.clue ? 'What gives this style away?' : 'Which style is this?';
      if (r.clue) {
        P.picks($('#picks'), r.choices.map(function (s) { return { id: s, title: S[s].clue }; }), answer, 'is-clues');
      } else {
        P.picks($('#picks'), r.choices.map(function (s) { return { id: s, title: S[s].name, icon: ICONS[s] }; }), answer);
      }
      MG.say('Listen to the groove.');
      P.withSound(function () { if (quiz.round() === r) play(r); });
    },
    tip: function (id, stars) { return stars === 3 ? 'Case closed. You know your styles!' : 'Listen to the drums first: where is the snare, and do the hi-hats swing?'; }
  });

  function answer(id) {
    var r = quiz.round();
    if (!r || r.done) return;
    var good = id === r.style;
    P.reveal($('#picks'), r.style, id);
    $('#fact').hidden = false;
    $('#fact').textContent = S[r.style].name + ' (' + r.bpm + ' BPM): ' + S[r.style].clue;
    MG.say((good ? 'Right! ' : 'It was ' + S[r.style].name + '. ') + S[r.style].clue, good ? 'good' : 'bad');
    quiz.done(good, S[r.style].name + ', ' + r.bpm + ' BPM', function () { play(r); }, good ? 3200 : 5200);
  }

  $('#listen').addEventListener('click', function () { var r = quiz.round(); if (r) P.withSound(function () { play(r); }); });
})();
