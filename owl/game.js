/* Owl's Music Tree: the staff is a tree with five branches (lines). The owl is the note.
   Is it on a branch or in a gap? Which letter is it? */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var ROUNDS = 10;

  /* A note's place on the treble staff, counted in steps: 0 is the bottom line (E),
     1 the first space (F), up to 8, the top line (F). -2 is middle C, below the staff. */
  var LEVELS = {
    lines: { ask: 'place', low: 0, high: 8 },
    names: { ask: 'letter', low: 0, high: 8, choices: 4 },
    ledger: { ask: 'letter', low: -2, high: 10, choices: 7 }
  };
  var LETTERS = 'CDEFGAB';
  var MAJOR = [0, 2, 4, 5, 7, 9, 11];

  function letter(step) { return 'EFGABCD'[((step % 7) + 7) % 7]; }
  function place(step) { return Math.abs(step) % 2 === 0 ? 'line' : 'space'; }
  /* The sounding note: step 0 is E4 (midi 64). */
  function midi(step) {
    var dia = step + 2; // steps from middle C
    return 60 + 12 * Math.floor(dia / 7) + MAJOR[((dia % 7) + 7) % 7];
  }
  function rand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  /* Ten notes, never the same one twice in a row. Both answers come up in the first level. */
  function makeRounds(levelId) {
    var L = LEVELS[levelId], out = [], prev = null;
    for (var i = 0; i < ROUNDS; i++) {
      var step;
      do { step = rand(L.low, L.high); } while (step === prev ||
        (L.ask === 'place' && i % 2 !== (Math.abs(step) % 2))); // lines and spaces take turns, then shuffled
      out.push(step);
      prev = step;
    }
    if (L.ask === 'place') {
      for (var tries = 0; tries < 50; tries++) {
        out = MG.shuffle(out);
        if (!out.some(function (s, n) { return n && s === out[n - 1]; })) break;
      }
    }
    return out;
  }
  /* The letters to offer: the answer and some others, in musical order. */
  function choices(step, count) {
    var others = MG.shuffle(LETTERS.split('').filter(function (l) { return l !== letter(step); })).slice(0, count - 1);
    return LETTERS.split('').filter(function (l) { return l === letter(step) || others.indexOf(l) >= 0; });
  }
  function starsFor(right) { return right >= 9 ? 3 : right >= 7 ? 2 : right >= 5 ? 1 : 0; }
  MG.owl = {
    LEVELS: LEVELS, letter: letter, place: place, midi: midi, makeRounds: makeRounds, choices: choices, starsFor: starsFor, ROUNDS: ROUNDS,
    current: function () { return note; }, answer: function () { return answerOf(); }
  };

  var level = null, rounds = [], at = 0, right = 0, note = null, piano = null, session = 0;

  function answerOf() { return LEVELS[level.id].ask === 'place' ? place(note.step) : letter(note.step); }

  /* The staff as a picture. Branches are lines; the owl sits on one, or between two. */
  var X = 210, H = 13, BASE = 162; // owl's x, half the space between lines, y of the bottom line
  function y(step) { return BASE - step * H; }
  function drawStaff() {
    var s = note.step, svg = '<svg viewBox="0 0 360 230" aria-hidden="true">';
    for (var l = 0; l <= 8; l += 2) {
      svg += '<path d="M24 ' + y(l) + 'Q180 ' + (y(l) + 5) + ' 336 ' + y(l) + '" stroke="#8a5a2c" stroke-width="6" stroke-linecap="round" fill="none"/>';
      svg += '<ellipse cx="' + (40 + l * 34) + '" cy="' + (y(l) - 7) + '" rx="9" ry="5" fill="#5fc27a" transform="rotate(-25 ' + (40 + l * 34) + ' ' + (y(l) - 7) + ')"/>';
    }
    // Short extra branches for notes above or below the tree.
    [-2, 10].forEach(function (l) {
      if ((l < 0 && s <= l) || (l > 0 && s >= l)) svg += '<path d="M' + (X - 32) + ' ' + y(l) + 'H' + (X + 32) + '" stroke="#8a5a2c" stroke-width="5" stroke-linecap="round"/>';
    });
    svg += '<g transform="translate(' + X + ' ' + y(s) + ')"><g class="owl-note">' +
      '<ellipse rx="17" ry="12.5" fill="#9b6a3c" stroke="#2a0e1c" stroke-width="3"/>' +
      '<path d="M-14 -9L-9 -18L-4 -10M14 -9L9 -18L4 -10" fill="#9b6a3c" stroke="#2a0e1c" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<circle cx="-6" cy="-2" r="5" fill="#fff"/><circle cx="6" cy="-2" r="5" fill="#fff"/>' +
      '<circle cx="-5" cy="-2" r="2.4" fill="#2a0e1c"/><circle cx="7" cy="-2" r="2.4" fill="#2a0e1c"/>' +
      '<path d="M-2 3L0 7L2 3Z" fill="#ffb02e"/></g></g></svg>';
    $('#staff').innerHTML = svg;
    $('#staff').setAttribute('aria-label', LEVELS[level.id].ask === 'place' ? 'An owl note on the music tree' : 'An owl note on the staff');
  }

  function drawNest() {
    var eggs = [];
    for (var i = 0; i < right; i++) eggs.push(el('span', {}, '🥚'));
    $('#nest').replaceChildren.apply($('#nest'), [el('span', { class: 'big-emoji owl-mum' }, '🦉')].concat(eggs));
  }

  function stats() {
    MG.arcade.stats({ Eggs: right, Note: Math.min(at + 1, ROUNDS) + '/' + ROUNDS });
    MG.arcade.progress(at, ROUNDS, 'Note ' + Math.min(at + 1, ROUNDS) + ' of ' + ROUNDS);
  }

  function hear() {
    if (!note) return;
    MG.audio.stopAll();
    MG.audio.playPitch('piano', midi(note.step), 0, 1.2);
  }

  function drawAnswers() {
    var L = LEVELS[level.id], list;
    if (L.ask === 'place') {
      list = [['line', '🌿', 'On a branch', 'a line'], ['space', '🍃', 'In a gap', 'a space']].map(function (a) {
        return el('button', { type: 'button', class: 'pick', 'data-answer': a[0], onclick: function () { answer(a[0]); } },
          el('span', { class: 'big-emoji', 'aria-hidden': 'true' }, a[1]), el('b', {}, a[2]), el('small', {}, a[3]));
      });
    } else {
      list = choices(note.step, L.choices).map(function (l) {
        return el('button', { type: 'button', class: 'letter', 'data-answer': l, onclick: function () { answer(l); } }, l);
      });
    }
    $('#answers').replaceChildren.apply($('#answers'), list);
  }

  function newNote() {
    note = { step: rounds[at] };
    $('#next').hidden = true;
    drawStaff();
    drawAnswers();
    stats();
    MG.say(LEVELS[level.id].ask === 'place' ? 'Is the owl on a branch or in a gap?' : 'Which note is the owl?');
    var me = session;
    piano.then(function () { if (session === me && note) hear(); });
  }

  function answer(a) {
    if (!note || note.done) return;
    note.done = true;
    var want = answerOf(), good = a === want;
    if (good) right++;
    document.querySelectorAll('#answers button').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.answer === want) b.classList.add('is-right');
      else if (b.dataset.answer === a) b.classList.add('is-wrong');
    });
    drawNest();
    at++;
    stats();
    if (good) {
      hear();
      MG.fx.burst($('#answers .is-right'), '#ffcf33', 24);
      MG.say(MG.pick(['Hoo-hoo! ', 'Wise owl! ', 'Yes! ']) + (want === 'line' ? 'It is on a branch: a line.' : want === 'space' ? 'It is in a gap: a space.' : 'That is ' + want + '.'), 'good');
      MG.arcade.later(next, 1300);
    } else {
      MG.audio.feedback(false);
      var tip = want === 'line' || want === 'space' ? 'A branch goes right through the owl. In a gap, the owl sits between two branches.'
        : place(note.step) === 'line' ? 'Branches are E G B D F: Every Good Bird Does Fly.' : 'The gaps spell F A C E.';
      if (note.step < 0 || note.step > 8) tip = note.step < 0 ? 'Below the tree: C has its own little branch, then D.' : 'Above the tree: G, then A on its own little branch.';
      MG.say('That one is ' + (want === 'line' ? 'on a branch' : want === 'space' ? 'in a gap' : want) + '. ' + tip, 'bad');
      MG.arcade.later(hear, 500);
      $('#next').hidden = false;
    }
  }

  function next() {
    if (at >= ROUNDS) {
      MG.arcade.finish({
        stars: starsFor(right), title: right + ' of ' + ROUNDS + ' eggs in the nest',
        text: right >= 9 ? 'You can read music like a wise old owl!' : 'Tip: say it out loud. Lines: Every Good Bird Does Fly. Spaces: FACE.'
      });
    } else newNote();
  }

  $('#hear').addEventListener('click', hear);
  $('#next').addEventListener('click', next);

  MG.arcade.init({
    id: 'owl',
    levels: [
      { id: 'lines', name: 'Branch or gap?', about: 'Is the note on a line or in a space?' },
      { id: 'names', name: 'Name the note', about: 'Notes on the staff. Choose from four letters' },
      { id: 'ledger', name: 'High and low', about: 'Notes above and below the staff, and all seven letters' }
    ],
    start: function (which) {
      level = which;
      session++;
      at = right = 0;
      note = null;
      rounds = makeRounds(level.id);
      piano = MG.audio.loadPlayable('piano');
      drawNest();
      newNote();
    },
    stop: function () { session++; note = null; MG.audio.stopAll(); }
  });
})();
