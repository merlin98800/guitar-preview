/* Chord Journey: chord progressions by ear. Chord I is home. The other chords travel away,
   and chord V most wants to come back home. Hear where the music goes, then build it from cards.
   Roman numerals name a chord by its place in the key: I, IV and V are major, ii, iii and vi minor. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, T = MG.theory;

  /* Each chord: its root above the key note, its type, its scale step (for spelling) and a nickname. */
  var CHORDS = {
    I: { semis: 0, type: 'major', degree: 1, face: '🏠', nick: 'home' },
    ii: { semis: 2, type: 'minor', degree: 2, face: '🍂', nick: 'a soft step away' },
    iii: { semis: 4, type: 'minor', degree: 3, face: '🌙', nick: 'dreamy' },
    IV: { semis: 5, type: 'major', degree: 4, face: '🌳', nick: 'a calm step away' },
    V: { semis: 7, type: 'major', degree: 5, face: '⛰️', nick: 'wants to go home' },
    vi: { semis: 9, type: 'minor', degree: 6, face: '🌧', nick: 'the sad chord' },
    bVII: { semis: 10, type: 'major', degree: 7, face: '🎸', nick: 'borrowed, rock sound', flat: true },
    iv: { semis: 5, type: 'minor', degree: 4, face: '🥀', nick: 'borrowed, bittersweet' }
  };
  var LABEL = { I: 'I', ii: 'ii', iii: 'iii', IV: 'IV', V: 'V', vi: 'vi', bVII: '♭VII', iv: 'iv' };
  var FAMOUS = [
    { id: 'pop', name: 'Pop', chords: ['I', 'V', 'vi', 'IV'], about: 'Hundreds of pop songs' },
    { id: 'fifties', name: 'Fifties', chords: ['I', 'vi', 'IV', 'V'], about: 'Old doo-wop songs' },
    { id: 'blues', name: '12-bar blues', chords: ['I', 'I', 'I', 'I', 'IV', 'IV', 'I', 'I', 'V', 'IV', 'I', 'V'], about: 'Blues and rock and roll' },
    { id: 'jazz', name: 'Jazz ii–V–I', chords: ['ii', 'V', 'I', 'I'], about: 'The jazz way home' },
    { id: 'canon', name: 'Canon', chords: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'], about: 'Pachelbel’s Canon' }
  ];
  var KEYS = ['C', 'G', 'D', 'F', 'A', 'B♭', 'E'];
  /* kind: end (home or not), middle (IV or V), build (cards), famous (name it). keys: other keys with letter names. */
  var LEVELS = {
    home: { kind: 'end', rounds: 8 },
    middle: { kind: 'middle', rounds: 8 },
    build: { kind: 'build', cards: ['I', 'IV', 'V'], rounds: 6 },
    minor: { kind: 'build', cards: ['I', 'IV', 'V', 'vi'], rounds: 6 },
    famous: { kind: 'famous', rounds: 6 },
    keys: { kind: 'build', cards: ['I', 'ii', 'IV', 'V', 'vi'], rounds: 6, keys: true },
    borrowed: { kind: 'build', cards: ['I', 'IV', 'V', 'vi', 'bVII', 'iv'], rounds: 6, borrowed: true }
  };

  /* The chord's name in a key, such as Em for iii in C. */
  function chordName(key, roman) {
    var c = CHORDS[roman], root = T.spell(key, c.semis, c.degree);
    return T.chordSymbol(root, c.type);
  }
  /* The notes to play: a bass note and three notes around middle C. */
  function voicing(key, roman) {
    var c = CHORDS[roman], root = 48 + ((T.pc(key) + c.semis) % 12);
    var steps = T.CHORDS[c.type].steps.map(function (s) { return s[0]; });
    var notes = steps.map(function (s) { var m = root + 12 + s; return m > 71 ? m - 12 : m; }).sort(function (a, b) { return a - b; });
    return [root - (root > 52 ? 12 : 0)].concat(notes);
  }
  /* A progression of n chords from the cards: starts at home, no chord twice in a row. */
  function progression(cards, n, mustHave) {
    var p;
    do {
      p = ['I'];
      while (p.length < n) {
        var c = MG.pick(cards);
        if (c !== p[p.length - 1]) p.push(c);
      }
    } while ((mustHave && !p.some(function (x) { return mustHave.indexOf(x) >= 0; })) || p.slice(1).every(function (x) { return x === 'I'; }));
    return p;
  }
  function makeRound(levelId, n) {
    var L = LEVELS[levelId], r = { key: L.keys ? KEYS[(n + 1) % KEYS.length] : 'C' };
    if (L.kind === 'end') {
      var home = Math.random() < 0.5;
      r.chords = MG.pick([['I', 'IV', 'V'], ['I', 'vi', 'IV', 'V'], ['I', 'IV', 'I', 'V'], ['I', 'V', 'IV', 'V']]).slice();
      if (home) r.chords.push('I');
      r.answer = home ? 'home' : 'away';
      r.choices = ['home', 'away'];
    } else if (L.kind === 'middle') {
      r.answer = MG.pick(['IV', 'V']);
      r.chords = ['I', r.answer, 'I'];
      r.choices = ['IV', 'V'];
    } else if (L.kind === 'famous') {
      var f = FAMOUS[(n + Math.floor(Math.random() * FAMOUS.length)) % FAMOUS.length];
      r.chords = f.chords.slice();
      r.answer = f.id;
      r.choices = MG.shuffle([f.id].concat(MG.shuffle(FAMOUS.filter(function (x) { return x.id !== f.id; })).slice(0, 2).map(function (x) { return x.id; })));
    } else {
      r.chords = progression(L.cards, 4, L.borrowed ? ['bVII', 'iv'] : L.cards.indexOf('vi') >= 0 && !L.keys ? ['vi'] : null);
      r.answer = r.chords.join('-');
      r.mine = ['I'];
    }
    return r;
  }
  MG.journey = { CHORDS: CHORDS, FAMOUS: FAMOUS, LEVELS: LEVELS, chordName: chordName, voicing: voicing, progression: progression, makeRound: makeRound };

  var level = null, round = null, played = 0, slips = 0, piano = null;
  MG.journey.current = function () { return round; };

  function play(chords, key, light) {
    if (!A.context()) return 0;
    A.stopAll();
    var each = chords.length > 8 ? 0.62 : 1.05, t0 = A.context().currentTime + 0.15, r = round;
    chords.forEach(function (c, i) {
      voicing(key, c).forEach(function (m, k) { A.playPitch('piano', m, t0 + i * each, each * 0.95, k ? 0.5 : 0.65); });
      if (light) MG.arcade.later(function () { if (round === r) light(i); }, Math.round((i * each + 0.15) * 1000));
    });
    if (light) MG.arcade.later(function () { if (round === r) light(-1); }, Math.round((chords.length * each + 0.2) * 1000));
    return chords.length * each;
  }
  function listen() {
    if (!round) return;
    var r = round;
    A.unlock().then(function () { return piano; }).then(function () { if (round === r) play(r.chords, r.key, lightSlot); }).catch(function () {});
  }
  function lightSlot(i) {
    $('#slots').querySelectorAll('.road-stop').forEach(function (s, k) { s.classList.toggle('is-now', k === i); });
  }
  function name(roman) {
    return LEVELS[level.id].keys ? chordName(round.key, roman) : LABEL[roman];
  }
  function cardBody(roman) {
    var c = CHORDS[roman];
    return [el('span', { class: 'chord-face', 'aria-hidden': 'true' }, c.face), el('b', {}, name(roman)),
      el('small', {}, LEVELS[level.id].keys ? LABEL[roman] : c.nick)];
  }

  function drawSlots() {
    var r = round;
    var n = r.chords.length, shown = r.mine || (LEVELS[level.id].kind === 'famous' ? [] : r.chords.slice(0, n - (LEVELS[level.id].kind === 'middle' ? 2 : 1)));
    if (LEVELS[level.id].kind === 'middle') shown = ['I', null, 'I'];
    $('#slots').replaceChildren.apply($('#slots'), r.chords.map(function (c, i) {
      var got = r.mine ? r.mine[i] : shown[i];
      return el('span', { class: 'road-stop' + (got ? ' is-full' : '') + (n > 8 ? ' is-small' : ''), 'data-i': i }, got ? name(got) : i === n - 1 && LEVELS[level.id].kind === 'end' ? '?' : n > 8 ? '·' : '?');
    }));
  }
  function drawPicks() {
    var L = LEVELS[level.id], r = round;
    $('#build-row').hidden = L.kind !== 'build';
    if (L.kind === 'build') {
      $('#picks').className = 'answer-row chord-cards';
      $('#picks').replaceChildren.apply($('#picks'), L.cards.map(function (c) {
        return el('button', { type: 'button', class: 'btn big chord-card', 'data-chord': c, onclick: function () { add(c); } }, cardBody(c));
      }));
      return;
    }
    $('#picks').className = 'answer-row';
    $('#picks').replaceChildren.apply($('#picks'), r.choices.map(function (c) {
      var body;
      if (c === 'home') body = [el('span', { class: 'big-emoji', 'aria-hidden': 'true' }, '🏠'), el('b', {}, 'Home'), el('small', {}, 'It ends on chord I')];
      else if (c === 'away') body = [el('span', { class: 'big-emoji', 'aria-hidden': 'true' }, '🚶'), el('b', {}, 'Still travelling'), el('small', {}, 'It wants to go on')];
      else if (CHORDS[c]) body = cardBody(c);
      else { var f = FAMOUS.filter(function (x) { return x.id === c; })[0]; body = [el('b', {}, f.name), el('small', {}, f.chords.slice(0, 8).map(function (x) { return LABEL[x]; }).join(' – ') + (f.chords.length > 8 ? '…' : '')), el('small', {}, f.about)]; }
      return el('button', { type: 'button', class: 'pick', 'data-answer': c, onclick: function () { answer(c); } }, body);
    }));
  }

  function add(c) {
    var r = round;
    if (!r || r.done || r.mine.length >= r.chords.length) return;
    r.mine.push(c);
    voicing(r.key, c).forEach(function (m, k) { A.playPitch('piano', m, 0, 0.7, k ? 0.45 : 0.55); });
    drawSlots();
    $('#check').disabled = r.mine.length < r.chords.length;
  }

  function stats() {
    var n = LEVELS[level.id].rounds;
    MG.arcade.stats({ Journey: Math.min(played + 1, n) + '/' + n, Oops: slips });
    MG.arcade.progress(played, n, 'Journey ' + Math.min(played + 1, n) + ' of ' + n);
  }
  function newRound() {
    round = makeRound(level.id, played);
    var L = LEVELS[level.id], r = round;
    drawSlots();
    drawPicks();
    $('#check').disabled = true;
    $('#key').textContent = L.keys ? 'Key of ' + r.key + ' major' : L.kind === 'famous' ? 'Which famous progression?' : 'Key of C major';
    stats();
    MG.say(L.kind === 'end' ? 'Listen. Does the music end at home, or is it still travelling?' : L.kind === 'middle' ? 'Home, away, home. Was the middle chord IV or V?' :
      L.kind === 'famous' ? 'Listen. Which famous chord progression is it?' : 'Listen. It starts at home, chord I. Which chords come next?');
    MG.arcade.wait();
    MG.arcade.later(function () { if (round === r) listen(); }, 700);
  }

  function result(good, text) {
    var r = round;
    r.done = true;
    played++;
    if (!good) slips++;
    A.feedback(good);
    MG.arcade.heard(text, good, function () { piano.then(function () { play(r.chords, r.key, null); }); });
    stats();
    MG.arcade.later(function () { if (round === r) next(); }, good ? 2600 : 4400);
  }
  function spelled(r) { return r.chords.map(function (c) { return LABEL[c] + (LEVELS[level.id].keys || LEVELS[level.id].kind === 'build' ? ' (' + chordName(r.key, c) + ')' : ''); }).join(' – '); }

  function answer(c) {
    var r = round;
    if (!r || r.done) return;
    var good = c === r.answer;
    $('#picks').querySelectorAll('.pick').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.answer === r.answer) b.classList.add('is-right');
      else if (b.dataset.answer === c) b.classList.add('is-wrong');
    });
    var says = LEVELS[level.id].kind === 'end' ? (r.answer === 'home' ? 'It ended on chord I: home. It sounds finished.' : 'It ended on chord V, so it still wants to go home.')
      : LEVELS[level.id].kind === 'middle' ? 'The middle chord was ' + r.answer + (r.answer === 'V' ? ': it pulls strongly back home.' : ': a calm step away.')
      : 'It was the ' + FAMOUS.filter(function (x) { return x.id === r.answer; })[0].name + ' progression: ' + r.chords.map(function (x) { return LABEL[x]; }).join(' – ') + '.';
    MG.say((good ? MG.pick(['Yes! ', 'Great ears! ']) : '') + says, good ? 'good' : 'bad');
    if (!good) MG.arcade.later(function () { if (round === r) piano.then(function () { if (round === r) play(r.chords, r.key, lightSlot); }); }, 1200);
    result(good, spelled(r));
  }
  function check() {
    var r = round;
    if (!r || r.done || r.mine.length < r.chords.length) return;
    var good = r.mine.join('-') === r.answer;
    $('#slots').querySelectorAll('.road-stop').forEach(function (s, i) {
      s.classList.add(r.mine[i] === r.chords[i] ? 'is-right' : 'is-wrong');
      if (r.mine[i] !== r.chords[i]) s.textContent = name(r.chords[i]);
    });
    $('#check').disabled = true;
    MG.say(good ? MG.pick(['Perfect journey! ', 'You built it! ']) + spelled(r) + '.' : 'The journey was ' + spelled(r) + '. Listen again!', good ? 'good' : 'bad');
    if (!good) MG.arcade.later(function () { if (round === r) piano.then(function () { if (round === r) play(r.chords, r.key, lightSlot); }); }, 900);
    else MG.fx.burst($('#slots'), '#fff1a0', 26);
    result(good, spelled(r));
  }

  function next() {
    var n = LEVELS[level.id].rounds;
    if (played >= n) {
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : slips === 0 ? 3 : slips <= 1 ? 2 : slips <= 3 ? 1 : 0;
      round = null;
      MG.arcade.finish({
        stars: stars, title: (n - slips) + ' of ' + n + ' journeys',
        text: stars === 3 ? 'You can hear where chords go. Now you can play songs by ear!' : 'Tip: chord V sounds like a question; chord I sounds like the answer.'
      });
    } else newRound();
  }

  $('#listen').addEventListener('click', listen);
  $('#undo').addEventListener('click', function () { var r = round; if (r && !r.done && r.mine && r.mine.length > 1) { r.mine.pop(); drawSlots(); $('#check').disabled = true; } });
  $('#check').addEventListener('click', check);

  MG.arcade.init({
    id: 'journey',
    levels: [
      { id: 'home', name: 'Home or away?', about: 'Does the music end at home, on chord I?' },
      { id: 'middle', name: 'IV or V?', about: 'Home, away, home: which chord went away?' },
      { id: 'build', name: 'Build the journey', about: 'Four chords from I, IV and V' },
      { id: 'minor', name: 'The sad chord', about: 'Add vi, the minor chord' },
      { id: 'famous', name: 'Famous journeys', about: 'Pop, blues, jazz and more' },
      { id: 'keys', name: 'In every key', about: 'Real chord names in G, D, F and more' },
      { id: 'borrowed', name: 'Borrowed chords', about: '♭VII and iv, borrowed from minor' }
    ].filter(function (l) { return MG.difficulty.tierOf('journey', l.id); }),
    start: function (which) { level = which; played = slips = 0; round = null; piano = A.loadPlayable('piano'); newRound(); },
    stop: function () { round = null; A.stopAll(); }
  });
})();
