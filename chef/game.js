/* Chord Chef: each soup is a chord. Put its three notes in the pot. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var ROUNDS = 6;

  var NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  // One food for each note. Sharps share a lighter card.
  var FOOD = ['🍅', '🍋', '🥕', '🧄', '🥦', '🌽', '🥔', '🍄', '🍠', '🍆', '🌶️', '🧅'];
  var SOUP = { major: '#ffb199', minor: '#a9b8ff' };
  /* helper: the first note is already in the pot, and only plain notes are offered. */
  var LEVELS = {
    helper: { chords: ['C', 'F', 'G'], sharps: false, given: true, ladder: true },
    helper2: { chords: ['C', 'F', 'G', 'D', 'A', 'E'], sharps: true, given: true, ladder: true },
    major: { chords: ['C', 'D', 'E', 'F', 'G', 'A'], sharps: true },
    sad: { chords: ['Am', 'Dm', 'Em'], sharps: false, ladder: true },
    minor: { chords: ['Am', 'Dm', 'Em', 'C', 'G', 'D', 'Bm'], sharps: true },
    surprise: { chords: ['Am', 'Dm', 'Em', 'Bm', 'F♯m', 'C♯m', 'C', 'G', 'D', 'A', 'E', 'B'], sharps: true }
  };

  /* 'Dm' -> { name, root, minor, notes: [pitch classes], label } */
  function chord(name) {
    var minor = /m$/.test(name);
    var root = NAMES.indexOf(name.replace(/m$/, ''));
    return {
      name: name, root: root, minor: minor,
      notes: [root, (root + (minor ? 3 : 4)) % 12, (root + 7) % 12],
      label: NAMES[root] + (minor ? ' minor' : ' major')
    };
  }
  function makeOrder(levelId) {
    return MG.shuffle(LEVELS[levelId].chords).concat(MG.shuffle(LEVELS[levelId].chords))
      .slice(0, ROUNDS).map(chord);
  }
  function starsFor(firstTry) { return firstTry >= 6 ? 3 : firstTry >= 4 ? 2 : firstTry >= 2 ? 1 : 0; }
  MG.chef = { chord: chord, makeOrder: makeOrder, starsFor: starsFor, LEVELS: LEVELS, NAMES: NAMES, ROUNDS: ROUNDS, current: function () { return soup; } };

  var level = null, order = [], at = 0, soup = null, pot = [], tries = 0, firstTry = 0, piano = null;

  /* Root position from middle C, so the chord sounds like the soup it is. */
  function voicing(c) {
    var base = 60 + c.root;
    return [base, base + (c.minor ? 3 : 4), base + 7];
  }
  function play(notes, spread) {
    var ctx = MG.audio.context();
    if (!ctx) return;
    var t = ctx.currentTime + 0.05;
    notes.forEach(function (m, i) { MG.audio.playPitch('piano', m, t + i * spread, 1.4 - i * spread); });
  }
  function taste() {
    if (!soup) return;
    var v = voicing(soup);
    MG.audio.stopAll();
    play(v, 0.28);
    var ctx = MG.audio.context();
    if (ctx) v.forEach(function (m) { MG.audio.playPitch('piano', m, ctx.currentTime + 1, 1.6); });
  }

  function stats() {
    MG.arcade.stats({ Soups: Math.min(at + 1, ROUNDS) + '/' + ROUNDS, Perfect: firstTry });
    MG.arcade.progress(at, ROUNDS, 'Soup ' + Math.min(at + 1, ROUNDS) + ' of ' + ROUNDS);
  }

  function drawPot() {
    $('#in-pot').replaceChildren.apply($('#in-pot'), pot.map(function (n) {
      return el('span', {}, FOOD[n], el('small', {}, NAMES[n]));
    }));
    document.querySelectorAll('.food').forEach(function (b) {
      b.disabled = soup.done || pot.length >= 3 || pot.indexOf(+b.dataset.note) >= 0;
    });
    $('#empty').disabled = soup.done || !pot.length || (LEVELS[level.id].given && pot.length === 1);
  }

  function drawPantry() {
    var L = LEVELS[level.id];
    $('#pantry').replaceChildren.apply($('#pantry'), NAMES.map(function (name, n) {
      if (!L.sharps && name.length > 1) return null;
      return el('button', {
        type: 'button', class: 'food' + (name.length > 1 ? ' is-sharp' : ''), 'data-note': n,
        'aria-label': name, onclick: function () { add(n); }
      }, el('span', { class: 'big-emoji', 'aria-hidden': 'true' }, FOOD[n]), el('b', {}, name));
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
      el('b', {}, soup.label + ' soup'),
      el('p', { class: 'recipe' }, soup.minor ? 'A sad, cosy soup.' : 'A happy, bright soup.'));
    $('#next').hidden = true;
    drawLadder();
    drawPot();
    stats();
    MG.say(LEVELS[level.id].given ? NAMES[soup.root] + ' is already in the pot. Add two more notes!' : 'Pick three notes for the soup.');
  }

  function add(n) {
    if (!soup || soup.done || pot.length >= 3 || pot.indexOf(n) >= 0) return;
    pot.push(n);
    MG.audio.playPitch('piano', 60 + n + (n < soup.root ? 12 : 0), 0, 0.8);
    drawPot();
    if (pot.length === 3) {
      var s = soup;
      MG.arcade.later(function () { if (soup === s) check(); }, 450);
    }
  }

  function check() {
    var good = soup.notes.slice().sort().join() === pot.slice().sort().join();
    tries++;
    if (good) {
      soup.done = true;
      if (tries === 1) firstTry++;
      $('#pot').classList.add('is-bubbling');
      $('#soup').style.setProperty('--soup', SOUP[soup.minor ? 'minor' : 'major']);
      $('#steam').textContent = '♨️';
      taste();
      MG.fx.burst($('#pot'), '#ffcf33', 30);
      MG.say(MG.pick(['Yum! Perfect ', 'Delicious ', 'Chef’s kiss! ']) + soup.label + ' soup!', 'good');
      $('#next').hidden = false;
      drawPot();
    } else if (tries < 2) {
      $('#pot').classList.remove('is-smoke');
      void $('#pot').offsetWidth;
      $('#pot').classList.add('is-smoke');
      $('#steam').textContent = '💨';
      MG.audio.tone(200, 0, 0.3, 0.2, 'triangle', 120);
      MG.say('Yuck! Not quite. Try again. Remember: take a letter, skip a letter.', 'bad');
      pot = LEVELS[level.id].given ? [soup.root] : [];
      MG.arcade.later(function () { $('#steam').textContent = ''; drawPot(); }, 700);
      drawPot();
    } else {
      soup.done = true;
      pot = soup.notes.slice();
      $('#soup').style.setProperty('--soup', SOUP[soup.minor ? 'minor' : 'major']);
      taste();
      MG.say('Here is the recipe: ' + soup.notes.map(function (n) { return NAMES[n]; }).join(', ') + '. Listen to it!', 'bad');
      $('#next').hidden = false;
      drawPot();
    }
  }

  function next() {
    at++;
    if (at >= ROUNDS) {
      MG.arcade.finish({
        stars: starsFor(firstTry), title: firstTry + ' of ' + ROUNDS + ' perfect soups',
        text: firstTry >= 6 ? 'You are a master chord chef!' : 'A chord is three notes: take a letter, skip a letter, take a letter.'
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
      { id: 'surprise', name: 'Chef’s surprise', about: 'Twelve chords, happy and sad, with tricky sharps' }
    ],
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
