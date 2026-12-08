/* Finger Spider: one finger for each fret. Finger 1 plays fret 1, finger 2 plays fret 2,
   and so on. Itsy the spider walks to every right answer. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var ROUNDS = 8, FRETS = 4;

  var FINGERS = [null, 'Pointer', 'Middle', 'Ring', 'Pinky'];
  // The two highest strings: name, sounding note of the open string, colour.
  var STRINGS = { 4: { name: 'B', midi: 59, color: '#74c7ff' }, 5: { name: 'e', midi: 64, color: '#c79bff' } };
  /* fingers: which fingers are asked. strings: which strings are on the board.
     spot: some questions show Itsy on a fret and ask which finger plays it. */
  var LEVELS = {
    two: { fingers: [1, 2], strings: [5], spot: false },
    four: { fingers: [1, 2, 3, 4], strings: [5], spot: false },
    across: { fingers: [1, 2, 3, 4], strings: [4, 5], spot: true }
  };

  /* Eight questions: { kind: 'fret' or 'finger', finger, string }. Every finger comes up
     about as often as the others, and no question three times in a row. */
  function makeRounds(levelId) {
    var L = LEVELS[levelId], out = [], fingers = [];
    while (fingers.length < ROUNDS) fingers = fingers.concat(L.fingers);
    fingers = fingers.slice(0, ROUNDS);
    function same(a, b) { return a.finger === b.finger && a.string === b.string; }
    for (var tries = 0; tries < 100; tries++) {
      fingers = MG.shuffle(fingers);
      out = fingers.map(function (f, i) {
        return { kind: L.spot && i % 2 ? 'finger' : 'fret', finger: f, string: MG.pick(L.strings) };
      });
      if (!out.some(function (q, i) { return i > 1 && same(q, out[i - 1]) && same(q, out[i - 2]); })) break;
    }
    return out;
  }
  function starsFor(right) { return right >= 7 ? 3 : right >= 5 ? 2 : right >= 3 ? 1 : 0; }
  MG.spider = { LEVELS: LEVELS, makeRounds: makeRounds, starsFor: starsFor, ROUNDS: ROUNDS, current: function () { return q; } };

  var level = null, rounds = [], at = 0, right = 0, q = null;

  function stats() {
    MG.arcade.stats({ Right: right, Step: Math.min(at + 1, ROUNDS) + '/' + ROUNDS });
    MG.arcade.progress(at, ROUNDS, 'Step ' + Math.min(at + 1, ROUNDS) + ' of ' + ROUNDS);
  }
  function fret(string, n) { return $('.fret[data-string="' + string + '"][data-fret="' + n + '"]'); }
  function finger(n) { return $('.finger[data-finger="' + n + '"]'); }
  function sound(string, n) { MG.audio.playPitch('guitar', STRINGS[string].midi + n, 0, 1.2); }

  /* Itsy sits on a fret. */
  function moveSpider(string, n) {
    var old = $('#spider');
    if (old) old.remove();
    var s = el('span', { class: 'spider big-emoji', id: 'spider', 'aria-hidden': 'true' }, '🕷️');
    fret(string, n).appendChild(s);
  }

  function drawBoard() {
    var L = LEVELS[level.id];
    $('#fingers').replaceChildren.apply($('#fingers'), [1, 2, 3, 4].map(function (n) {
      return el('button', { type: 'button', class: 'finger', 'data-finger': n, disabled: true, onclick: function () { pickFinger(n); },
        'aria-label': 'Finger ' + n + ', ' + FINGERS[n] }, el('b', {}, n), el('small', {}, FINGERS[n]));
    }));
    var rows = L.strings.slice().reverse().map(function (s) {
      var st = STRINGS[s], cells = [el('span', { class: 'string-name', style: '--c:' + st.color }, st.name)];
      for (var n = 1; n <= FRETS; n++) {
        (function (n) {
          cells.push(el('button', {
            type: 'button', class: 'fret', 'data-string': s, 'data-fret': n, style: '--c:' + st.color, disabled: true,
            'aria-label': st.name + ' string, fret ' + n, onclick: function () { pickFret(s, n); }
          }, el('i', { 'aria-hidden': 'true' }), el('small', { 'aria-hidden': 'true' }, n)));
        })(n);
      }
      var row = el('div', { class: 'fret-row' });
      cells.forEach(function (c) { row.appendChild(c); });
      return row;
    });
    $('#board').replaceChildren.apply($('#board'), rows);
  }

  function enable(kind) {
    document.querySelectorAll('.fret').forEach(function (b) { b.disabled = kind !== 'fret'; });
    document.querySelectorAll('.finger').forEach(function (b) { b.disabled = kind !== 'finger'; });
  }
  function clearMarks() {
    document.querySelectorAll('.is-asked, .is-glow, .is-right, .is-wrong').forEach(function (n) {
      n.classList.remove('is-asked', 'is-glow', 'is-right', 'is-wrong');
    });
  }

  function newQuestion() {
    q = rounds[at];
    q.tries = 0;
    clearMarks();
    var two = LEVELS[level.id].strings.length > 1, where = two ? ' on the ' + STRINGS[q.string].name + ' string' : '';
    if (q.kind === 'fret') {
      finger(q.finger).classList.add('is-asked');
      $('#question').textContent = 'Where does finger ' + q.finger + ' go' + where + '?';
      MG.say('Remember: one finger for each fret. Tap the fret!');
    } else {
      moveSpider(q.string, q.finger);
      $('#question').textContent = 'Itsy is on fret ' + q.finger + where + '. Which finger plays it?';
      MG.say('Look at the fret number where Itsy sits.');
    }
    enable(q.kind);
    stats();
  }

  function correct(node) {
    q.done = true;
    if (!q.tries) right++;
    enable('');
    node.classList.add('is-right');
    moveSpider(q.string, q.finger);
    sound(q.string, q.finger);
    MG.fx.burst(node, '#ffcf33', 24);
    MG.say(MG.pick(['Yes! ', 'Great! ', 'Itsy says thank you! ']) + 'Finger ' + q.finger + ' plays fret ' + q.finger + '.', 'good');
    at++;
    stats();
    MG.arcade.later(next, q.tries ? 1400 : 1100);
  }
  function wrong(node, text) {
    q.tries++;
    node.classList.add('is-wrong');
    MG.audio.feedback(false);
    MG.say(text, 'bad');
    MG.arcade.later(function () { node.classList.remove('is-wrong'); }, 500);
  }

  function pickFret(string, n) {
    if (!q || q.done || q.kind !== 'fret') return;
    var node = fret(string, n);
    if (n === q.finger && string === q.string) return correct(node);
    sound(string, n);
    var target = fret(q.string, q.finger);
    target.classList.add('is-glow');
    wrong(node, n !== q.finger ? 'One finger for each fret: finger ' + q.finger + ' goes on fret ' + q.finger + '. Tap the glowing fret!'
      : 'Right fret, but look for the ' + STRINGS[q.string].name + ' string. Tap the glowing fret!');
  }
  function pickFinger(n) {
    if (!q || q.done || q.kind !== 'finger') return;
    var node = finger(n);
    if (n === q.finger) return correct(node);
    finger(q.finger).classList.add('is-glow');
    wrong(node, 'Fret ' + q.finger + ' is played by finger ' + q.finger + ', the ' + FINGERS[q.finger].toLowerCase() + ' finger. Tap it!');
  }

  function next() {
    if (at >= ROUNDS) {
      MG.arcade.finish({
        stars: starsFor(right), title: right + ' of ' + ROUNDS + ' right first time',
        text: right >= 7 ? 'One finger for each fret. You are ready to play like a real guitarist!' : 'Tip: wiggle each finger and say its number: 1, 2, 3, 4.'
      });
    } else newQuestion();
  }

  MG.arcade.init({
    id: 'spider',
    levels: [
      { id: 'two', name: 'Two fingers', about: 'Fingers 1 and 2 on the high E string' },
      { id: 'four', name: 'Four fingers', about: 'All four fingers on the high E string' },
      { id: 'across', name: 'Two strings', about: 'The B and E strings. Which finger plays where Itsy sits?' }
    ],
    start: function (which) {
      level = which;
      at = right = 0;
      rounds = makeRounds(level.id);
      MG.audio.loadPlayable('guitar');
      drawBoard();
      newQuestion();
    },
    stop: function () { q = null; MG.audio.stopAll(); }
  });
})();
