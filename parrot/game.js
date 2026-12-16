/* Parrot Says: the parrot plays a tune on a guitar fretboard; copy it.
   Each time you copy it, the tune grows by one note. While the parrot plays, the string and
   the fret of each note light up.
   Levels: three notes (open G, B and E), then the first three frets on strings 1 to 3,
   then the first three frets on all six strings, then the first five frets. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;

  // The open strings, low E to high E: name, sounding note, colour, thickness.
  var STRINGS = [
    { name: 'E', midi: 40, color: '#ff5a4f', w: 9 }, { name: 'A', midi: 45, color: '#ff8a4c', w: 8 },
    { name: 'D', midi: 50, color: '#ffc46b', w: 7 }, { name: 'G', midi: 55, color: '#8ff0b0', w: 6 },
    { name: 'B', midi: 59, color: '#74c7ff', w: 5 }, { name: 'e', midi: 64, color: '#c79bff', w: 4 }
  ];
  var NOTE = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  /* strings: which strings are used (0 is low E, 5 is high E, string 1).
     frets: the highest fret used; 0 means open strings only.
     goal: tune length to win. gap: seconds between the parrot's notes. */
  var LEVELS = {
    three: { strings: [3, 4, 5], frets: 0, goal: 5, gap: 0.7 },
    'three-long': { strings: [3, 4, 5], frets: 0, goal: 6, gap: 0.65 },
    four: { strings: [3, 4, 5], frets: 3, goal: 5, gap: 0.7 },
    five: { strings: [3, 4, 5], frets: 3, goal: 6, gap: 0.65 },
    six: { strings: [0, 1, 2, 3, 4, 5], frets: 3, goal: 6, gap: 0.6 },
    champion: { strings: [0, 1, 2, 3, 4, 5], frets: 5, goal: 7, gap: 0.55 }
  };
  var LIVES = 3;

  /* Every place the level uses: [{ s, f }] */
  function spots(levelId) {
    var L = LEVELS[levelId], out = [];
    L.strings.forEach(function (s) { for (var f = 0; f <= L.frets; f++) out.push({ s: s, f: f }); });
    return out;
  }
  function key(p) { return p.s + ':' + p.f; }
  function midiOf(p) { return STRINGS[p.s].midi + p.f; }
  function noteOf(p) { return NOTE[midiOf(p) % 12]; }

  /* Adds one random place to the tune. Never three of the same in a row. */
  function grow(tune, levelId) {
    var choices = spots(levelId), n = tune.length, pick;
    do { pick = MG.pick(choices); } while (n >= 2 && key(tune[n - 1]) === key(pick) && key(tune[n - 2]) === key(pick));
    return tune.concat(pick);
  }
  function starsFor(won, lives) { return won ? lives : 0; }
  MG.parrot = { STRINGS: STRINGS, LEVELS: LEVELS, spots: spots, grow: grow, starsFor: starsFor, midiOf: midiOf, noteOf: noteOf, tune: function () { return tune.slice(); } };

  var slips = 0; // wrong strings; on Easy they cost no heart
  var level = null, tune = [], step = 0, lives = LIVES, listening = false, singing = 0, guitar = null, session = 0;

  function spotButton(p) { return $('.fret-spot[data-string="' + p.s + '"][data-fret="' + p.f + '"]'); }
  /* Lights the place, its string and its fret number. */
  function lightUp(p) {
    var b = spotButton(p), row = $('.board-row[data-string="' + p.s + '"]'), num = $('.fret-num[data-fret="' + p.f + '"]');
    [b, row, num].forEach(function (n) { if (n) { n.classList.remove('is-lit'); void n.offsetWidth; n.classList.add('is-lit'); } });
    setTimeout(function () { [b, row, num].forEach(function (n) { if (n) n.classList.remove('is-lit'); }); }, 380);
  }
  function sound(p, when) { MG.audio.playPitch('guitar', midiOf(p), when || 0, 1.4); }

  function hearts() {
    $('#hearts').hidden = MG.arcade.gentle();
    var row = [];
    for (var i = 0; i < LIVES; i++) row.push(el('span', { class: i < lives ? null : 'lost' }, '❤️'));
    $('#hearts').replaceChildren.apply($('#hearts'), row);
    $('#hearts').setAttribute('aria-label', lives + ' of ' + LIVES + ' hearts left');
  }
  function stats() {
    var goal = LEVELS[level.id].goal;
    MG.arcade.stats({ Tune: tune.length + '/' + goal });
    MG.arcade.progress(tune.length - 1, goal, 'Tune ' + tune.length + ' of ' + goal + ' notes');
  }
  function setPads(on) { document.querySelectorAll('button.fret-spot').forEach(function (b) { b.disabled = !on; }); }
  function talk(text) { $('#bubble').textContent = text; }

  /* The parrot plays the whole tune, then it is the player's turn. */
  function sing() {
    var ctx = MG.audio.context();
    if (!ctx) return;
    listening = false;
    setPads(false);
    var me = ++singing, gap = LEVELS[level.id].gap, t = ctx.currentTime + 0.4;
    $('#parrot').className = 'parrot big-emoji is-singing';
    talk('Squawk! Listen to me…');
    MG.say('Watch and listen to the parrot.');
    tune.forEach(function (p, i) {
      sound(p, t + i * gap);
      MG.arcade.later(function () { if (singing === me) lightUp(p); }, (0.4 + i * gap) * 1000);
    });
    MG.arcade.later(function () {
      if (singing !== me) return;
      $('#parrot').className = 'parrot big-emoji';
      listening = true;
      step = 0;
      setPads(true);
      talk('Your turn! Copy me.');
      MG.say(LEVELS[level.id].frets ? 'Your turn! Tap the same frets in the same order.' : 'Your turn! Tap the strings in the same order.');
    }, (0.4 + tune.length * gap + 0.2) * 1000);
  }

  function tap(p) {
    sound(p);
    lightUp(p);
    if (!listening) return;
    if (key(p) === key(tune[step])) {
      step++;
      if (step === tune.length) {
        listening = false;
        setPads(false);
        var goal = LEVELS[level.id].goal;
        $('#parrot').className = 'parrot big-emoji is-dancing';
        MG.fx.burst($('#parrot'), '#ffcf33', 30);
        MG.audio.feedback(true);
        if (tune.length >= goal) {
          talk('Squawk! You did it!');
          MG.arcade.later(function () {
            MG.arcade.finish({
              stars: MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : starsFor(true, lives), title: 'You copied ' + goal + ' notes!',
              text: !slips ? 'Not one mistake. The parrot wants to be your band mate!' : 'The parrot is dancing. Try with no mistakes for three stars!'
            });
          }, 1300);
        } else {
          talk(MG.pick(['Squawk! Pretty bird!', 'Awesome! One more note!', 'Yay! Now a longer one!']));
          MG.say('Great copying! The tune gets one note longer.', 'good');
          tune = grow(tune, level.id);
          stats();
          MG.arcade.later(sing, 1600);
        }
      }
    } else {
      listening = false;
      setPads(false);
      slips++;
      if (!MG.arcade.gentle()) lives--;
      hearts();
      $('#parrot').className = 'parrot big-emoji is-sad';
      MG.audio.feedback(false);
      if (lives <= 0) {
        talk('Squawk… let’s try again!');
        MG.arcade.later(function () {
          MG.arcade.finish({
            stars: 0, title: 'You copied ' + (tune.length - 1) + ' notes',
            text: 'Tip: say the colours or letters out loud while the parrot plays.'
          });
        }, 1200);
      } else {
        talk('Oops! Listen again…');
        var want = tune[step];
        MG.say('Not that one. It was ' + noteOf(want) + ' on the ' + STRINGS[want.s].name.toUpperCase() + ' string' +
          (want.f ? ', fret ' + want.f : ', open') + '. The parrot will play it again.', 'bad');
        MG.arcade.later(sing, 1400);
      }
    }
  }

  /* The fretboard: one row for each string of the level, high E at the top as in tab,
     and a column for each fret from open (0) up. Frets the level does not use are drawn but
     cannot be tapped, so it still looks like a real guitar neck. */
  function drawBoard() {
    var L = LEVELS[level.id], cols = Math.max(3, L.frets);
    var board = $('#strings');
    board.style.setProperty('--cols', cols);
    var nums = [el('span', { class: 'fret-num is-label', 'aria-hidden': 'true' })];
    for (var f = 0; f <= cols; f++) nums.push(el('span', { class: 'fret-num' + (f > L.frets ? ' is-off' : ''), 'data-fret': f, 'aria-hidden': 'true' }, f ? String(f) : 'Open'));
    var rows = L.strings.slice().reverse().map(function (s) {
      var st = STRINGS[s];
      var row = el('div', { class: 'board-row', 'data-string': s, role: 'group', 'aria-label': st.name.toUpperCase() + ' string' });
      row.style.setProperty('--c', st.color);
      row.style.setProperty('--w', st.w + 'px');
      row.appendChild(el('b', { class: 'string-name', 'aria-hidden': 'true' }, st.name));
      row.appendChild(el('i', { class: 'string-line', 'aria-hidden': 'true' }));
      for (var f = 0; f <= cols; f++) {
        if (f > L.frets) { row.appendChild(el('span', { class: 'fret-spot is-off', 'aria-hidden': 'true' })); continue; }
        var p = { s: s, f: f };
        var b = el('button', { type: 'button', class: 'fret-spot' + (f ? '' : ' is-open'), 'data-string': s, 'data-fret': f, disabled: true,
          'aria-label': st.name.toUpperCase() + ' string, ' + (f ? 'fret ' + f : 'open') + ': ' + noteOf(p) }, el('span', {}, noteOf(p)));
        (function (p, b) {
          b.addEventListener('pointerdown', function (e) { e.preventDefault(); if (!b.disabled) tap(p); });
          b.addEventListener('click', function (e) { if (e.detail === 0 && !b.disabled) tap(p); }); // keyboard
        })(p, b);
        row.appendChild(b);
      }
      return row;
    });
    // The dots on a real neck: frets 3 and 5
    var inlays = [3, 5].filter(function (f) { return f <= cols; }).map(function (f) {
      var dot = el('i', { class: 'inlay', 'aria-hidden': 'true' });
      dot.style.setProperty('--f', f);
      return dot;
    });
    board.replaceChildren.apply(board, [el('div', { class: 'fret-nums' }, nums)].concat(rows, inlays));
  }

  $('#listen').addEventListener('click', function () { if (listening) sing(); });

  MG.arcade.init({
    id: 'parrot',
    levels: [
      { id: 'three', name: 'Three notes', about: 'The open G, B and E strings. Copy a tune of 5 notes' },
      { id: 'three-long', name: 'Longer tunes', about: 'G, B and E again. Copy 6 notes' },
      { id: 'four', name: 'First frets', about: 'Frets 1 to 3 on the top three strings. Copy 5 notes' },
      { id: 'five', name: 'More first frets', about: 'The top three strings, frets 1 to 3. Copy 6 notes' },
      { id: 'six', name: 'All six strings', about: 'Frets 1 to 3 on every string. Copy 6 notes' },
      { id: 'champion', name: 'Parrot champion', about: 'The first five frets on every string. Copy 7 notes!' }
    ],
    start: function (which) {
      level = which;
      var me = ++session;
      lives = LIVES;
      slips = 0;
      tune = grow(grow([], level.id), level.id);
      guitar = MG.audio.loadPlayable('guitar');
      drawBoard();
      hearts();
      stats();
      talk('Hello! I love guitar!');
      guitar.then(function () { if (session === me) MG.arcade.later(sing, 400); });
    },
    stop: function () { session++; singing++; listening = false; MG.audio.stopAll(); }
  });
})();
