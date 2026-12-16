/* Chord Chef: each soup is a chord. Put its notes in the pot.
   Expert levels (teens and adults): one chord family per level (diminished, augmented and
   suspended; sevenths; ninths; elevenths and thirteenths; altered dominants), each on many
   roots and spelled correctly (E♭, G, B♭, D♭). After every try the exact chord name, symbol and
   notes are shown, and an altered note is named: D♯ is the raised ninth in C7♯9. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, T = MG.theory;
  var ROUNDS = 6;

  var NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  var ROOTS = ['C', 'D', 'E', 'F', 'G', 'A', 'B♭', 'E♭', 'A♭', 'B'];
  // On Expert levels each black key shows both of its names.
  var BOTH = ['C', 'C♯/D♭', 'D', 'D♯/E♭', 'E', 'F', 'F♯/G♭', 'G', 'G♯/A♭', 'A', 'A♯/B♭', 'B'];
  // One food for each note. Sharps share a lighter card.
  var FOOD = ['🍅', '🍋', '🥕', '🧄', '🥦', '🌽', '🥔', '🍄', '🍠', '🍆', '🌶️', '🧅'];
  var SOUP = { major: '#ffb199', minor: '#a9b8ff', maj7: '#ffd27a', dom7: '#ff9f5a', min7: '#9fb4ff', half: '#c7a6ff',
    dim: '#b9a3c0', aug: '#ff8ad8', sus2: '#9be15d', sus4: '#7fd8f0', add9: '#ffe08a', dom9: '#ffb35a', flat9: '#ff7a8a',
    dim7: '#a99bd0', maj9: '#ffe7a0', min9: '#b0c4ff', dom11: '#ffc28a', min11: '#9fd0ff', dom13: '#ffad7a',
    dom7b5: '#ff8f7a', dom7s5: '#ff7ab8', sharp9: '#ff6a6a' };
  /* helper: the first note is already in the pot, and only plain notes are offered.
     Expert levels have types (from theory.js) and roots instead of chord names. */
  var LEVELS = {
    helper: { chords: ['C', 'F', 'G'], sharps: false, given: true, ladder: true },
    helper2: { chords: ['C', 'F', 'G', 'D', 'A', 'E'], sharps: true, given: true, ladder: true },
    major: { chords: ['C', 'D', 'E', 'F', 'G', 'A'], sharps: true },
    sad: { chords: ['Am', 'Dm', 'Em'], sharps: false, ladder: true },
    minor: { chords: ['Am', 'Dm', 'Em', 'C', 'G', 'D', 'Bm'], sharps: true },
    surprise: { chords: ['Am', 'Dm', 'Em', 'Bm', 'F♯m', 'C♯m', 'C', 'G', 'D', 'A', 'E', 'B'], sharps: true },
    colours: { types: ['dim', 'aug', 'sus2', 'sus4'], roots: ROOTS, sharps: true },
    sevenths: { types: ['dom7', 'maj7', 'min7', 'half', 'dim7'], roots: ROOTS, sharps: true },
    ninths: { types: ['add9', 'dom9', 'maj9', 'min9'], roots: ROOTS, sharps: true },
    extended: { types: ['dom11', 'min11', 'dom13'], roots: ROOTS, sharps: true },
    altered: { types: ['dom7b5', 'dom7s5', 'flat9', 'sharp9'], roots: ROOTS, sharps: true }
  };
  function formula(type) { return T.formula(type); }

  /* 'Dm' -> { name, root, minor, notes: [pitch classes], steps: [semitones], label, spelled } */
  function chord(name) {
    var minor = /m$/.test(name);
    var root = NAMES.indexOf(name.replace(/m$/, ''));
    var steps = [0, minor ? 3 : 4, 7];
    return {
      name: name, root: root, minor: minor, type: minor ? 'minor' : 'major', steps: steps,
      notes: steps.map(function (s) { return (root + s) % 12; }),
      label: NAMES[root] + (minor ? ' minor' : ' major'),
      spelled: steps.map(function (s) { return NAMES[(root + s) % 12]; })
    };
  }
  /* An Expert chord: chordOf('E♭', 'dom7') is E-flat dominant seventh: E♭, G, B♭, D♭. */
  function chordOf(rootName, type) {
    var root = T.pc(rootName), steps = T.CHORDS[type].steps.map(function (s) { return s[0]; });
    return {
      name: T.chordSymbol(rootName, type), root: root, rootName: rootName, minor: /^(minor|min7|half|dim)$/.test(type), type: type, steps: steps,
      notes: steps.map(function (s) { return (root + s) % 12; }),
      label: T.chordName(rootName, type), symbol: T.chordSymbol(rootName, type),
      spelled: T.chordNotes(rootName, type)
    };
  }
  function makeOrder(levelId) {
    var L = LEVELS[levelId];
    if (L.types) {
      var types = MG.shuffle(L.types.concat(L.types)).slice(0, ROUNDS);
      // Each soup on a different root where it can be, and only roots whose notes all have a key
      // in the pantry (no B♭♭ or F♭)
      var used = [];
      return types.map(function (t) {
        var ok = L.roots.filter(function (r) { return T.chordNotes(r, t).every(onKey); });
        var fresh = ok.filter(function (r) { return used.indexOf(r) < 0; });
        var root = MG.pick(fresh.length ? fresh : ok.length ? ok : ['C']);
        used.push(root);
        return chordOf(root, t);
      });
    }
    return MG.shuffle(L.chords).concat(MG.shuffle(L.chords)).slice(0, ROUNDS).map(chord);
  }
  /* A spelled note that has its own name on a pantry card. */
  function onKey(note) { return BOTH.some(function (b) { return b.split('/').indexOf(note) >= 0; }); }
  function starsFor(firstTry) { return firstTry >= 6 ? 3 : firstTry >= 4 ? 2 : firstTry >= 2 ? 1 : 0; }
  MG.chef = { chord: chord, chordOf: chordOf, makeOrder: makeOrder, starsFor: starsFor, LEVELS: LEVELS, NAMES: NAMES, ROUNDS: ROUNDS, current: function () { return soup; } };

  var level = null, order = [], at = 0, soup = null, pot = [], tries = 0, firstTry = 0, piano = null;

  function expert() { return !!LEVELS[level.id].types; }
  function noteName(n) { return expert() ? BOTH[n] : NAMES[n]; }

  /* Root position from middle C (a little lower for big chords), so the chord sounds like the soup it is. */
  function voicing(c) {
    var base = (c.steps.length > 4 ? 48 : 60) + c.root;
    if (base > 64) base -= 12;
    return c.steps.map(function (s) { return base + s; });
  }
  function play(notes, spread) {
    var ctx = MG.audio.context();
    if (!ctx) return;
    var t = ctx.currentTime + 0.05;
    notes.forEach(function (m, i) { MG.audio.playPitch('piano', m, t + i * spread, 1.4 - Math.min(1, i * spread)); });
  }
  function tasteOf(c) {
    var v = voicing(c);
    MG.audio.stopAll();
    play(v, 0.28);
    var ctx = MG.audio.context();
    if (ctx) v.forEach(function (m) { MG.audio.playPitch('piano', m, ctx.currentTime + 0.3 + v.length * 0.28, 1.6); });
  }
  function taste() { if (soup) tasteOf(soup); }

  function stats() {
    MG.arcade.stats({ Soups: Math.min(at + 1, ROUNDS) + '/' + ROUNDS, Perfect: firstTry });
    MG.arcade.progress(at, ROUNDS, 'Soup ' + Math.min(at + 1, ROUNDS) + ' of ' + ROUNDS);
  }

  function size() { return soup.notes.length; }

  function drawPot() {
    $('#in-pot').replaceChildren.apply($('#in-pot'), pot.map(function (n) {
      // A note of the chord is shown with its spelled name (B♭ in G minor, not A♯/B♭).
      var i = expert() ? soup.notes.indexOf(n) : -1;
      return el('span', {}, FOOD[n], el('small', {}, i >= 0 ? soup.spelled[i] : noteName(n)));
    }));
    document.querySelectorAll('.food').forEach(function (b) {
      b.disabled = soup.done || pot.length >= size() || pot.indexOf(+b.dataset.note) >= 0;
    });
    $('#empty').disabled = soup.done || !pot.length || (LEVELS[level.id].given && pot.length === 1);
  }

  function drawPantry() {
    var L = LEVELS[level.id];
    $('#pantry').classList.toggle('is-expert', !!L.types);
    $('#pantry').replaceChildren.apply($('#pantry'), NAMES.map(function (name, n) {
      if (!L.sharps && name.length > 1) return null;
      var label = L.types ? BOTH[n] : name;
      return el('button', {
        type: 'button', class: 'food' + (name.length > 1 ? ' is-sharp' : ''), 'data-note': n,
        'aria-label': label.replace('/', ' or '), onclick: function () { add(n); }
      }, el('span', { class: 'big-emoji', 'aria-hidden': 'true' }, FOOD[n]), el('b', {}, label));
    }).filter(Boolean));
  }

  /* The helper ladder: the letters from the root. Take one, skip one. */
  function drawLadder() {
    var L = LEVELS[level.id];
    $('#ladder').hidden = $('#ladder-tip').hidden = !L.ladder;
    if (!L.ladder) return;
    var letters = 'CDEFGAB', start = letters.indexOf(NAMES[soup.root]);
    var row = [];
    for (var i = 0; i < 6; i++) row.push(el('span', { class: i === 0 ? 'is-root' : null }, letters[(start + i) % 7]));
    $('#ladder').replaceChildren.apply($('#ladder'), row);
    $('#ladder-tip').textContent = 'Chef’s tip: start on ' + NAMES[soup.root] + ', then take a letter, skip a letter.';
  }

  function newSoup() {
    soup = order[at];
    pot = LEVELS[level.id].given ? [soup.root] : [];
    tries = 0;
    $('#soup').style.setProperty('--soup', '#e9dfe9');
    $('#steam').textContent = '';
    $('#pot').className = 'pot';
    $('#order').replaceChildren(el('small', {}, 'Order ' + (at + 1) + ': please cook'),
      el('b', {}, expert() ? soup.symbol + ' soup' : soup.label + ' soup'),
      el('p', { class: 'recipe' }, expert()
        ? soup.label + ': ' + size() + ' notes, ' + formula(soup.type) + '.'
        : soup.minor ? 'A sad, cosy soup.' : 'A happy, bright soup.'));
    $('#next').hidden = true;
    $('#recipe').hidden = true;
    drawLadder();
    drawPot();
    stats();
    MG.say(LEVELS[level.id].given ? NAMES[soup.root] + ' is already in the pot. Add two more notes!'
      : expert() ? 'Pick the ' + size() + ' notes of ' + soup.label + '.' : 'Pick three notes for the soup.');
  }

  function add(n) {
    if (!soup || soup.done || pot.length >= size() || pot.indexOf(n) >= 0) return;
    pot.push(n);
    MG.audio.playPitch('piano', 60 + n + (n < soup.root ? 12 : 0), 0, 0.8);
    drawPot();
    if (pot.length === size()) {
      var s = soup;
      MG.arcade.later(function () { if (soup === s) check(); }, 450);
    }
  }

  /* "C7♯9, C seventh sharp nine: C, E, G, B♭, D♯. D♯ is the raised ninth." */
  function recipe() {
    if (!soup.symbol) return soup.label + ': ' + soup.spelled.join(', ') + '.';
    var alt = T.altered(soup.rootName, soup.type);
    return soup.symbol + ', ' + soup.label + ': ' + soup.spelled.join(', ') + '.' + (alt ? ' ' + alt : '');
  }
  /* The recipe card under the pot, after each try: the right notes, each with its job. */
  function showRecipe(good) {
    var box = $('#recipe');
    if (!soup.symbol) return; // the young players' levels say the recipe out loud instead
    box.hidden = false;
    var tones = T.tones(soup.rootName, soup.type);
    box.replaceChildren(el('b', {}, (good ? '✓ ' : 'The recipe: ') + soup.symbol + ' · ' + soup.label),
      el('ul', {}, tones.map(function (t) {
        return el('li', { class: t.altered ? 'is-altered' : null }, el('b', {}, t.note), el('small', {}, t.altered ? t.role + ' (altered)' : t.role));
      })));
  }

  function check() {
    var good = soup.notes.slice().sort().join() === pot.slice().sort().join();
    tries++;
    var s = soup;
    if (good) {
      soup.done = true;
      if (tries === 1) firstTry++;
      MG.arcade.heard(recipe(), tries === 1, function () { tasteOf(s); });
      $('#pot').classList.add('is-bubbling');
      $('#soup').style.setProperty('--soup', SOUP[soup.type] || SOUP.major);
      $('#steam').textContent = '♨️';
      taste();
      MG.fx.burst($('#pot'), '#ffcf33', 30);
      MG.say(MG.pick(['Yum! Perfect ', 'Delicious ', 'Chef’s kiss! ']) + recipe(), 'good');
      showRecipe(true);
      $('#next').hidden = false;
      drawPot();
    } else if (tries < 2) {
      $('#pot').classList.remove('is-smoke');
      void $('#pot').offsetWidth;
      $('#pot').classList.add('is-smoke');
      $('#steam').textContent = '💨';
      MG.audio.tone(200, 0, 0.3, 0.2, 'triangle', 120);
      // The right answer is shown after every try; cooking it again helps it stick.
      MG.say('Yuck! Not quite. The recipe is ' + recipe() + ' Cook it again!', 'bad');
      showRecipe(false);
      pot = LEVELS[level.id].given ? [soup.root] : [];
      MG.arcade.later(function () { $('#steam').textContent = ''; drawPot(); }, 700);
      drawPot();
    } else {
      soup.done = true;
      MG.arcade.heard(recipe(), false, function () { tasteOf(s); });
      pot = soup.notes.slice();
      $('#soup').style.setProperty('--soup', SOUP[soup.type] || SOUP.major);
      taste();
      MG.say('Here is the recipe. ' + recipe() + ' Listen to it!', 'bad');
      showRecipe(false);
      $('#next').hidden = false;
      drawPot();
    }
  }

  function next() {
    at++;
    if (at >= ROUNDS) {
      MG.arcade.finish({
        stars: starsFor(firstTry), title: firstTry + ' of ' + ROUNDS + ' perfect soups',
        text: firstTry >= 6 ? 'You are a master chord chef!' : expert()
          ? 'Build every chord from its root: count the steps of the formula, like 1 3 5 ♭7.'
          : 'A chord is three notes: take a letter, skip a letter, take a letter.'
      });
    } else newSoup();
  }

  $('#empty').addEventListener('click', function () {
    if (!soup || soup.done) return;
    pot = LEVELS[level.id].given ? [soup.root] : [];
    drawPot();
  });
  $('#taste').addEventListener('click', taste);
  $('#next').addEventListener('click', next);

  MG.arcade.init({
    id: 'chef',
    levels: [
      { id: 'helper', name: 'Little helper', about: 'The first note is in the pot. Add two more' },
      { id: 'helper2', name: 'More helper soups', about: 'Six chords. The first note is still in the pot' },
      { id: 'major', name: 'Happy soups', about: 'Major chords, from all twelve notes' },
      { id: 'sad', name: 'First sad soups', about: 'Minor chords sound sad. The ladder helps you' },
      { id: 'minor', name: 'Happy and sad soups', about: 'Major and minor chords' },
      { id: 'surprise', name: 'Chef’s surprise', about: 'Twelve chords, happy and sad, with tricky sharps' },
      { id: 'colours', name: 'Diminished, augmented, sus', about: 'Triads with a lowered or raised fifth, or a suspended third' },
      { id: 'sevenths', name: 'Seventh chords', about: 'Four notes: dominant 7, major 7, minor 7, half- and fully diminished' },
      { id: 'ninths', name: 'Ninth chords', about: 'add9, 9, major 9 and minor 9' },
      { id: 'extended', name: 'Elevenths and thirteenths', about: 'Six-note chords: 11, minor 11 and 13' },
      { id: 'altered', name: 'Altered dominants', about: '7♭5, 7♯5, 7♭9 and 7♯9: find the altered note' }
    ].filter(function (l) { return MG.difficulty.tierOf('chef', l.id); }),
    start: function (which) {
      level = which;
      at = firstTry = 0;
      order = makeOrder(level.id);
      piano = MG.audio.loadPlayable('piano');
      drawPantry();
      newSoup();
    },
    stop: function () { soup = null; MG.audio.stopAll(); }
  });
})();
