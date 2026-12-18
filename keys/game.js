/* Sharps and Flats: what ♯ and ♭ mean on the piano, then key signatures and the circle of fifths.
   A sharp is the very next key to the right (higher); a flat the very next key to the left (lower).
   A key signature, the sharps or flats at the start of the staff, tells you the key of the music. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio;

  var WHITE = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  var PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  /* Major keys by key signature: count is sharps (+) or flats (-). minor: the relative minor. */
  var KEYS = [
    { key: 'C', count: 0, minor: 'A' }, { key: 'G', count: 1, minor: 'E' }, { key: 'D', count: 2, minor: 'B' }, { key: 'A', count: 3, minor: 'F♯' },
    { key: 'E', count: 4, minor: 'C♯' }, { key: 'B', count: 5, minor: 'G♯' }, { key: 'F♯', count: 6, minor: 'D♯' }, { key: 'C♯', count: 7, minor: 'A♯' },
    { key: 'F', count: -1, minor: 'D' }, { key: 'B♭', count: -2, minor: 'G' }, { key: 'E♭', count: -3, minor: 'C' }, { key: 'A♭', count: -4, minor: 'F' },
    { key: 'D♭', count: -5, minor: 'B♭' }, { key: 'G♭', count: -6, minor: 'E♭' }, { key: 'C♭', count: -7, minor: 'A♭' }
  ];
  var SHARP_ORDER = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
  var FLAT_ORDER = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
  /* Clockwise around the circle of fifths: each key has one more sharp (or one flat fewer). */
  var CIRCLE = ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'];

  /* kind: find (tap the key), black (name a black key), count, which (the major key), order,
     circle, relative (the minor key). max: the most sharps or flats used. */
  var LEVELS = {
    sharp: { kind: 'find', rounds: 8 },
    black: { kind: 'black', rounds: 8 },
    count: { kind: 'count', max: 3, rounds: 8 },
    which: { kind: 'which', max: 4, rounds: 8 },
    order: { kind: 'order', rounds: 4 },
    circle: { kind: 'circle', rounds: 8 },
    relative: { kind: 'relative', max: 5, rounds: 8 },
    all: { kind: 'which', max: 7, rounds: 10, choices: 4 }
  };

  /* The piano key (0 to 11) of a note name like F♯ or B♭. */
  function keyOf(name) {
    var n = PC[name[0]] + (name.indexOf('♯') > 0 ? 1 : 0) - (name.indexOf('♭') > 0 ? 1 : 0);
    return (n + 12) % 12;
  }
  function sigText(count) { return count === 0 ? 'No sharps or flats' : Math.abs(count) + (count > 0 ? ' ♯' : ' ♭'); }
  /* The sharps or flats in a key signature, in order. */
  function accidentals(count) { return count > 0 ? SHARP_ORDER.slice(0, count).map(function (n) { return n + '♯'; }) : FLAT_ORDER.slice(0, -count).map(function (n) { return n + '♭'; }); }
  function within(max) { return KEYS.filter(function (k) { return Math.abs(k.count) <= max; }); }
  function others(list, right, n) {
    return MG.shuffle([right].concat(MG.shuffle(list.filter(function (x) { return x !== right; })).slice(0, n - 1)));
  }
  function makeRound(levelId, n) {
    var L = LEVELS[levelId], r = { kind: L.kind };
    if (L.kind === 'find') {
      var pool = ['C♯', 'D♯', 'F♯', 'G♯', 'A♯', 'D♭', 'E♭', 'G♭', 'A♭', 'B♭', 'E', 'F', 'B', 'C'];
      r.name = n < 4 ? MG.pick(n % 2 ? ['D♭', 'E♭', 'G♭', 'A♭', 'B♭'] : ['C♯', 'D♯', 'F♯', 'G♯', 'A♯']) : MG.pick(pool);
      r.answer = keyOf(r.name);
    } else if (L.kind === 'black') {
      var black = [[1, 'C♯ / D♭'], [3, 'D♯ / E♭'], [6, 'F♯ / G♭'], [8, 'G♯ / A♭'], [10, 'A♯ / B♭']];
      var b = MG.pick(black);
      r.lit = b[0];
      r.answer = b[1];
      r.choices = others(black.map(function (x) { return x[1]; }), b[1], 3);
    } else if (L.kind === 'count' || L.kind === 'which' || L.kind === 'relative') {
      var list = within(L.max), k = MG.pick(list.filter(function (x) { return L.kind !== 'count' || x.count !== 0; }));
      r.sig = k;
      if (L.kind === 'count') { r.answer = sigText(k.count); r.choices = others(list.filter(function (x) { return x.count; }).map(function (x) { return sigText(x.count); }), r.answer, 4); }
      else if (L.kind === 'which') { r.answer = k.key + ' major'; r.choices = others(list.map(function (x) { return x.key + ' major'; }), r.answer, L.choices || 3); }
      else { r.answer = k.key + ' major and ' + k.minor + ' minor'; r.choices = others(list.map(function (x) { return x.key + ' major and ' + x.minor + ' minor'; }), r.answer, 3); }
    } else if (L.kind === 'order') {
      r.flats = n % 2 === 1;
      r.order = r.flats ? FLAT_ORDER : SHARP_ORDER;
      r.at = 0;
      r.choices = WHITE.slice();
    } else {
      var i = Math.floor(Math.random() * 12);
      r.from = CIRCLE[i];
      r.answer = CIRCLE[(i + 1) % 12];
      r.choices = others(CIRCLE.filter(function (x) { return x !== r.from; }), r.answer, 3);
    }
    return r;
  }
  MG.keys = { KEYS: KEYS, CIRCLE: CIRCLE, SHARP_ORDER: SHARP_ORDER, FLAT_ORDER: FLAT_ORDER, LEVELS: LEVELS, keyOf: keyOf, accidentals: accidentals, sigText: sigText, makeRound: makeRound };

  var level = null, round = null, played = 0, slips = 0, piano = null;
  MG.keys.current = function () { return round; };

  function note(pc) { piano.then(function () { A.playPitch('piano', 60 + pc, 0, 0.8, 0.7); }); }

  /* A one-octave piano. lit: a key to light up. */
  function keyboard(lit, tap) {
    var keys = [];
    for (var pc = 0; pc < 12; pc++) {
      (function (p) {
        var black = [1, 3, 6, 8, 10].indexOf(p) >= 0;
        var name = black ? '' : WHITE[[0, 2, 4, 5, 7, 9, 11].indexOf(p)];
        keys.push(el('button', { type: 'button', class: 'pkey ' + (black ? 'is-black' : 'is-white') + (p === lit ? ' is-lit' : ''), 'data-pc': p,
          'aria-label': black ? 'Black key after ' + { 1: 'C', 3: 'D', 6: 'F', 8: 'G', 10: 'A' }[p] : name,
          style: '--i:' + (black ? [0.7, 1.7, 3.7, 4.7, 5.7][[1, 3, 6, 8, 10].indexOf(p)] : [0, 2, 4, 5, 7, 9, 11].indexOf(p)),
          onclick: function () { note(p); if (tap) tap(p); } }, name ? el('span', {}, name) : null));
      })(pc);
    }
    return el('div', { class: 'piano-row' }, keys);
  }
  /* A treble staff with a key signature, drawn with VexFlow. */
  function staff(count) {
    var box = el('div', { class: 'sig-staff', role: 'img', 'aria-label': 'Key signature: ' + sigText(count) });
    var k = KEYS.filter(function (x) { return x.count === count; })[0].key.replace('♯', '#').replace('♭', 'b');
    try {
      var VF = window.Vex.Flow, r = new VF.Renderer(box, VF.Renderer.Backends.SVG);
      r.resize(260, 130);
      var ctx = r.getContext();
      ctx.scale(1.25, 1.25);
      new VF.Stave(6, 4, 190).addClef('treble').addKeySignature(k).setContext(ctx).draw();
    } catch (e) { box.textContent = accidentals(count).join(' ') || 'No sharps or flats'; }
    return box;
  }
  function circleArt(from, hide) {
    var parts = CIRCLE.map(function (k, i) {
      var a = (i / 12) * Math.PI * 2 - Math.PI / 2, x = 100 + Math.cos(a) * 78, y = 100 + Math.sin(a) * 78;
      var label = k === hide ? '?' : k;
      return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="17" fill="' + (k === from ? '#ffcf33' : k === hide ? '#ff8fc8' : '#fff') + '" stroke="#3a1240" stroke-width="2.5"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (y + 6).toFixed(1) + '" text-anchor="middle" font-size="16" font-weight="700" fill="#3a1240">' + label + '</text>';
    }).join('');
    var box = el('div', { class: 'circle5', role: 'img', 'aria-label': 'The circle of fifths' });
    box.innerHTML = '<svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="78" fill="none" stroke="#3a1240" stroke-width="2" stroke-dasharray="4 5"/>' +
      '<path d="M100 40a60 60 0 0 1 52 30" fill="none" stroke="#3a1240" stroke-width="3" marker-end="url(#arr)"/><defs><marker id="arr" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#3a1240"/></marker></defs>' +
      parts + '<text x="100" y="106" text-anchor="middle" font-size="13" font-weight="700" fill="#3a1240">+1 ♯ →</text></svg>';
    return box;
  }

  function ask() {
    var r = round;
    return r.kind === 'find' ? 'Find ' + r.name + ' on the piano!' : r.kind === 'black' ? 'What are the two names of the glowing black key?' : r.kind === 'count' ? 'How many sharps or flats are in this key signature?'
      : r.kind === 'which' ? 'Which major key has this key signature?' : r.kind === 'relative' ? 'Which major key and its relative minor share this key signature?'
      : r.kind === 'order' ? 'Tap the ' + (r.flats ? 'flats' : 'sharps') + ' in their order. ' + (r.flats ? 'Before Eating A Doughnut, Get Cold Fries!' : 'Father Charles Goes Down And Ends Battle!')
      : 'Go clockwise round the circle of fifths: which key comes after ' + r.from + '?';
  }
  function drawBoard() {
    var r = round, show = $('#board');
    if (r.kind === 'find') show.replaceChildren(keyboard(null, answer));
    else if (r.kind === 'black') show.replaceChildren(keyboard(r.lit));
    else if (r.kind === 'order') show.replaceChildren(el('div', { class: 'order-line' }, r.order.map(function (n, i) { return el('span', { class: i < r.at ? 'is-done' : null }, i < r.at ? n + (r.flats ? '♭' : '♯') : '?'); })));
    else if (r.kind === 'circle') show.replaceChildren(circleArt(r.from, r.answer));
    else show.replaceChildren(staff(r.sig.count));
    $('#q').textContent = r.kind === 'find' ? 'Find ' + r.name : r.kind === 'black' ? 'Two names for one key' : r.kind === 'count' ? 'How many ♯ or ♭?'
      : r.kind === 'which' ? 'Which major key?' : r.kind === 'relative' ? 'Major key and relative minor?' : r.kind === 'order' ? 'The order of ' + (r.flats ? 'flats ♭' : 'sharps ♯')
      : r.from + ' → ?';
    if (r.kind === 'find') { $('#picks').replaceChildren(); return; }
    $('#picks').replaceChildren.apply($('#picks'), r.choices.map(function (c) {
      return el('button', { type: 'button', class: 'btn big key-pick', 'data-answer': c, onclick: function () { answer(c); } }, c);
    }));
  }

  function stats() {
    var n = LEVELS[level.id].rounds;
    MG.arcade.stats({ Question: Math.min(played + 1, n) + '/' + n, Oops: slips });
    MG.arcade.progress(played, n, 'Question ' + Math.min(played + 1, n) + ' of ' + n);
  }
  function newRound() {
    round = makeRound(level.id, played);
    drawBoard();
    stats();
    MG.say(ask());
  }

  function explain(r) {
    if (r.kind === 'find') return r.name + (r.name.length > 1 ? (r.name.indexOf('♯') > 0 ? ' is the key just to the right of ' : ' is the key just to the left of ') + r.name[0] + '.' : ' is a white key.');
    if (r.kind === 'black') return 'This key has two names: ' + r.answer.replace(' / ', ' and ') + '. Sharp means up, flat means down.';
    if (r.kind === 'count') return sigText(r.sig.count) + ': ' + accidentals(r.sig.count).join(', ') + '. That is ' + r.sig.key + ' major.';
    if (r.kind === 'which' || r.kind === 'relative') return r.sig.key + ' major (and ' + r.sig.minor + ' minor) has ' + (r.sig.count ? accidentals(r.sig.count).join(', ') : 'no sharps or flats') + '.';
    if (r.kind === 'circle') return 'After ' + r.from + ' comes ' + r.answer + ': a fifth higher, with one more sharp or one flat fewer.';
    return '';
  }
  function answer(c) {
    var r = round;
    if (!r || r.done) return;
    if (r.kind === 'order') { orderTap(c); return; }
    var good = c === r.answer;
    r.done = true;
    played++;
    if (!good) slips++;
    if (r.kind === 'find') {
      var right = $('#board .pkey[data-pc="' + r.answer + '"]');
      right.classList.add('is-right');
      if (!good) $('#board .pkey[data-pc="' + c + '"]').classList.add('is-wrong');
      $('#board').querySelectorAll('.pkey').forEach(function (b) { b.disabled = true; });
    } else {
      $('#picks').querySelectorAll('button').forEach(function (b) {
        b.disabled = true;
        if (b.dataset.answer === r.answer) b.classList.add('is-right');
        else if (b.dataset.answer === c) b.classList.add('is-wrong');
      });
    }
    A.feedback(good);
    MG.say((good ? MG.pick(['Yes! ', 'Right! ']) : 'Not quite. ') + explain(r), good ? 'good' : 'bad');
    MG.arcade.heard(r.kind === 'find' ? r.name : r.kind === 'black' ? r.answer : r.kind === 'circle' ? r.from + ' → ' + r.answer : sigText(r.sig.count) + ': ' + r.sig.key + ' major', good);
    stats();
    MG.arcade.later(function () { if (round === r) next(); }, good ? 2000 : 3800);
  }
  function orderTap(c) {
    var r = round, want = r.order[r.at];
    if (c !== want) {
      if (!r.missed) slips++;
      r.missed = true;
      A.feedback(false);
      MG.say('Not ' + c + '. The next ' + (r.flats ? 'flat' : 'sharp') + ' is ' + want + (r.flats ? '♭' : '♯') + '.', 'bad');
    }
    r.at++;
    A.playPitch('piano', 60 + keyOf(want + (r.flats ? '♭' : '♯')), 0, 0.5, 0.6);
    drawBoard();
    if (r.at >= r.order.length) {
      r.done = true;
      played++;
      if (!r.missed) A.feedback(true);
      MG.say((r.missed ? '' : 'Perfect! ') + 'The order of ' + (r.flats ? 'flats' : 'sharps') + ' is ' + r.order.join(' ') + '.', r.missed ? null : 'good');
      MG.arcade.heard('Order of ' + (r.flats ? 'flats: ' : 'sharps: ') + r.order.join(' '), !r.missed);
      stats();
      MG.arcade.later(function () { if (round === r) next(); }, 2600);
    }
  }

  function next() {
    var n = LEVELS[level.id].rounds;
    if (played >= n) {
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : slips === 0 ? 3 : slips <= 2 ? 2 : slips <= 4 ? 1 : 0;
      round = null;
      MG.arcade.finish({
        stars: stars, title: (n - Math.min(n, slips)) + ' of ' + n + ' right',
        text: stars === 3 ? 'You can read key signatures. Now you know the key of a song at a glance!' : 'Tip: sharps go up to the very next key on the right, flats down to the very next key on the left.'
      });
    } else newRound();
  }

  MG.arcade.init({
    id: 'keys',
    levels: [
      { id: 'sharp', name: 'Sharp or flat?', about: 'Find F♯, B♭ and friends on the piano' },
      { id: 'black', name: 'Two names', about: 'Every black key has a sharp name and a flat name' },
      { id: 'count', name: 'Count them', about: 'How many sharps or flats in the key signature?' },
      { id: 'which', name: 'Name the key', about: 'Which major key has this key signature?' },
      { id: 'order', name: 'In order', about: 'F C G D A E B: the order of sharps and flats' },
      { id: 'circle', name: 'Circle of fifths', about: 'Go round the circle, one sharp more each step' },
      { id: 'relative', name: 'Relative minor', about: 'One key signature, a major and a minor key' },
      { id: 'all', name: 'All fifteen keys', about: 'Up to seven sharps or flats' }
    ].filter(function (l) { return MG.difficulty.tierOf('keys', l.id); }),
    start: function (which) { level = which; played = slips = 0; round = null; piano = A.loadPlayable('piano'); newRound(); },
    stop: function () { round = null; A.stopAll(); }
  });
})();
