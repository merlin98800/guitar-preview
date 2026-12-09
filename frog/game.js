/* Frog Pond Pitch: hear two notes, then tap the lily pad that shows where the second note went. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var ROUNDS = 10;

  /* How far apart the two notes are, in semitones. same is the chance of the same note twice. */
  var LEVELS = {
    leaps: { low: 7, high: 12, same: 0 },
    bounce: { low: 5, high: 9, same: 0 },
    steps: { low: 2, high: 5, same: 0 },
    stay: { low: 3, high: 7, same: 0.25 },
    same: { low: 1, high: 3, same: 0.25 },
    tiny: { low: 1, high: 2, same: 0.3 }
  };
  var PADS = {
    higher: { x: 72, y: 24, text: 'Higher ⬆' },
    same: { x: 74, y: 54, text: 'Same ➡' },
    lower: { x: 72, y: 82, text: 'Lower ⬇' }
  };
  var HOME = { x: 20, y: 56 };

  function rand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  /* Returns { first, second, answer }: midi notes, and 'higher', 'lower' or 'same'. */
  function makeRound(levelId) {
    var L = LEVELS[levelId];
    var first = rand(57, 69);
    var size = Math.random() < L.same ? 0 : rand(L.low, L.high);
    var dir = Math.random() < 0.5 ? 1 : -1;
    var second = first + dir * size;
    if (second < 52 || second > 86) { dir = -dir; second = first + dir * size; }
    return { first: first, second: second, answer: size === 0 ? 'same' : dir > 0 ? 'higher' : 'lower' };
  }
  function starsFor(right) { return right >= 9 ? 3 : right >= 7 ? 2 : right >= 5 ? 1 : 0; }
  MG.frog = { LEVELS: LEVELS, makeRound: makeRound, starsFor: starsFor, ROUNDS: ROUNDS, current: function () { return round; } };

  var level = null, round = null, played = 0, right = 0, piano = null;

  function place(node, at) { node.style.left = at.x + '%'; node.style.top = at.y + '%'; }

  function floatNote(at) {
    var n = el('span', { class: 'note-bubble', 'aria-hidden': 'true' }, '♪');
    place(n, { x: at.x, y: at.y - 18 });
    $('#pond').appendChild(n);
    setTimeout(function () { n.remove(); }, 1100);
  }

  function drawPads() {
    var home = el('div', { class: 'pad home', 'aria-hidden': 'true' });
    place(home, HOME);
    var kinds = LEVELS[level.id].same > 0 ? ['higher', 'same', 'lower'] : ['higher', 'lower'];
    $('#pads').replaceChildren.apply($('#pads'), [home].concat(kinds.map(function (k) {
      var pad = el('button', { type: 'button', class: 'pad', 'data-answer': k, disabled: true, onclick: function () { answer(k); } },
        el('span', {}, PADS[k].text));
      place(pad, PADS[k]);
      return pad;
    })));
  }

  function setPads(on) { document.querySelectorAll('#pads button').forEach(function (b) { b.disabled = !on; }); }

  /* Plays both notes. The pads open once the second note starts. */
  function listen() {
    if (!round) return;
    MG.audio.stopAll();
    var ctx = MG.audio.context();
    if (!ctx) return;
    var t = ctx.currentTime + 0.15;
    MG.audio.playPitch('piano', round.first, t, 0.6);
    MG.audio.playPitch('piano', round.second, t + 0.85, 0.7);
    floatNote(HOME);
    var r = round;
    MG.arcade.later(function () {
      if (round !== r) return;
      floatNote({ x: 58, y: 54 });
      if (!r.done) {
        setPads(true);
        MG.say('Did the note go up or down? Tap a lily pad!');
      }
    }, 1000);
  }

  function stats() {
    MG.arcade.stats({ Right: right, Jump: Math.min(played + 1, ROUNDS) + '/' + ROUNDS });
    MG.arcade.progress(played, ROUNDS, 'Jump ' + Math.min(played + 1, ROUNDS) + ' of ' + ROUNDS);
  }

  function newRound() {
    round = makeRound(level.id);
    var frog = $('#frog');
    frog.className = 'frog big-emoji';
    frog.style.transition = 'none';
    place(frog, HOME);
    void frog.offsetWidth;
    frog.style.transition = '';
    drawPads();
    $('#next').hidden = true;
    stats();
    MG.say('Listen to the two notes…');
    (piano || Promise.resolve()).then(function () { listen(); });
  }

  function answer(kind) {
    if (!round || round.done) return;
    round.done = true;
    setPads(false);
    var good = kind === round.answer;
    var frog = $('#frog');
    var pad = $('#pads [data-answer="' + kind + '"]');
    place(frog, PADS[kind]);
    frog.classList.add('is-jumping');
    played++;
    if (good) right++;
    MG.audio.tone(good ? 520 : 300, 0, 0.18, 0.2, 'sine', good ? 900 : 160);
    var r = round;
    MG.arcade.later(function () {
      if (round !== r) return;
      frog.classList.remove('is-jumping');
      if (good) {
        frog.classList.add('is-happy');
        pad.classList.add('is-right');
        MG.fx.burst(pad, '#fff6a0', 26);
        MG.audio.feedback(true);
        MG.say(MG.pick(['Ribbit! You got it!', 'Great ears!', 'Perfect jump!']), 'good');
        MG.arcade.later(function () { if (round === r) next(); }, 1500);
      } else {
        frog.classList.add('is-splash');
        pad.classList.add('is-wrong');
        $('#pads [data-answer="' + round.answer + '"]').classList.add('is-glow');
        MG.audio.noise(900, 0.7, 0, 0.5, 1.2);
        MG.say('Splash! The note went ' + (round.answer === 'same' ? 'nowhere: it was the same.' : round.answer + '.') + ' Listen again.', 'bad');
        MG.arcade.later(function () { if (round === r) listen(); }, 900);
        $('#next').hidden = false;
      }
      stats();
    }, 560);
  }

  function next() {
    if (played >= ROUNDS) {
      MG.arcade.finish({
        stars: starsFor(right), title: right + ' of ' + ROUNDS + ' jumps',
        text: right >= 9 ? 'The frog is so happy. What great ears!' : 'Tip: sing the two notes quietly. Does your voice go up or down?'
      });
    } else newRound();
  }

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
      { id: 'tiny', name: 'Tiniest steps', about: 'The closest notes of all. Super ears!' }
    ],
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
