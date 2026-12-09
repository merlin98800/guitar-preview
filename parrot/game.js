/* Parrot Says: the parrot plays a tune on the open guitar strings; copy it.
   Each time you copy it, the tune grows by one note. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;

  // The open strings, low E to high E: name, sounding note, colour, thickness.
  var STRINGS = [
    { name: 'E', midi: 40, color: '#ff5a4f', w: 9 }, { name: 'A', midi: 45, color: '#ff8a4c', w: 8 },
    { name: 'D', midi: 50, color: '#ffc46b', w: 7 }, { name: 'G', midi: 55, color: '#8ff0b0', w: 6 },
    { name: 'B', midi: 59, color: '#74c7ff', w: 5 }, { name: 'e', midi: 64, color: '#c79bff', w: 4 }
  ];
  /* strings: which strings are used. goal: tune length to win. gap: seconds between the parrot's notes. */
  var LEVELS = {
    three: { strings: [3, 4, 5], goal: 5, gap: 0.7 },
    'three-long': { strings: [3, 4, 5], goal: 6, gap: 0.65 },
    four: { strings: [2, 3, 4, 5], goal: 6, gap: 0.6 },
    five: { strings: [1, 2, 3, 4, 5], goal: 7, gap: 0.55 },
    six: { strings: [0, 1, 2, 3, 4, 5], goal: 7, gap: 0.5 },
    champion: { strings: [0, 1, 2, 3, 4, 5], goal: 8, gap: 0.45 }
  };
  var LIVES = 3;

  /* Adds one random string to the tune. Never three of the same in a row. */
  function grow(tune, levelId) {
    var choices = LEVELS[levelId].strings, n = tune.length, pick;
    do { pick = MG.pick(choices); } while (n >= 2 && tune[n - 1] === pick && tune[n - 2] === pick);
    return tune.concat(pick);
  }
  function starsFor(won, lives) { return won ? lives : 0; }
  MG.parrot = { STRINGS: STRINGS, LEVELS: LEVELS, grow: grow, starsFor: starsFor, tune: function () { return tune.slice(); } };

  var slips = 0; // wrong strings; on Easy they cost no heart
  var level = null, tune = [], step = 0, lives = LIVES, listening = false, singing = 0, guitar = null, session = 0;

  function pad(s) { return $('.string-pad[data-string="' + s + '"]'); }
  function lightUp(s) {
    var p = pad(s);
    if (!p) return;
    p.classList.add('is-lit');
    setTimeout(function () { p.classList.remove('is-lit'); }, 320);
  }
  function sound(s, when) { MG.audio.playPitch('guitar', STRINGS[s].midi, when || 0, 1.4); }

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
  function setPads(on) { document.querySelectorAll('.string-pad').forEach(function (b) { b.disabled = !on; }); }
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
    tune.forEach(function (s, i) {
      sound(s, t + i * gap);
      MG.arcade.later(function () { if (singing === me) lightUp(s); }, (0.4 + i * gap) * 1000);
    });
    MG.arcade.later(function () {
      if (singing !== me) return;
      $('#parrot').className = 'parrot big-emoji';
      listening = true;
      step = 0;
      setPads(true);
      talk('Your turn! Copy me.');
      MG.say('Your turn! Tap the strings in the same order.');
    }, (0.4 + tune.length * gap + 0.2) * 1000);
  }

  function tap(s) {
    sound(s);
    lightUp(s);
    if (!listening) return;
    if (s === tune[step]) {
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
        MG.say('Not that string. The parrot will play it again.', 'bad');
        MG.arcade.later(sing, 1400);
      }
    }
  }

  function drawStrings() {
    $('#strings').replaceChildren.apply($('#strings'), LEVELS[level.id].strings.slice().reverse().map(function (s) {
      var st = STRINGS[s];
      var b = el('button', { type: 'button', class: 'string-pad', 'data-string': s, disabled: true, 'aria-label': st.name.toUpperCase() + ' string' },
        el('b', {}, st.name), el('i'));
      b.style.setProperty('--c', st.color);
      b.style.setProperty('--w', st.w + 'px');
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); if (!b.disabled) tap(s); });
      b.addEventListener('click', function (e) { if (e.detail === 0 && !b.disabled) tap(s); }); // keyboard
      return b;
    }));
  }

  $('#listen').addEventListener('click', function () { if (listening) sing(); });

  MG.arcade.init({
    id: 'parrot',
    levels: [
      { id: 'three', name: 'Three strings', about: 'G, B and E. Copy a tune of 5 notes' },
      { id: 'three-long', name: 'Longer tunes', about: 'G, B and E again. Copy 6 notes' },
      { id: 'four', name: 'Four strings', about: 'D, G, B and E. Copy 6 notes' },
      { id: 'five', name: 'Five strings', about: 'A, D, G, B and E. Copy 7 notes' },
      { id: 'six', name: 'All six strings', about: 'Every string. Copy 7 notes' },
      { id: 'champion', name: 'Parrot champion', about: 'Every string, a bit faster. Copy 8 notes!' }
    ],
    start: function (which) {
      level = which;
      var me = ++session;
      lives = LIVES;
      slips = 0;
      tune = grow(grow([], level.id), level.id);
      guitar = MG.audio.loadPlayable('guitar');
      drawStrings();
      hearts();
      stats();
      talk('Hello! I love guitar!');
      guitar.then(function () { if (session === me) MG.arcade.later(sing, 400); });
    },
    stop: function () { session++; singing++; listening = false; MG.audio.stopAll(); }
  });
})();
