/* CAGED Map: every major chord can be played with five shapes, the open C, A, G, E and D
   chords moved up the neck. They always come in that order and join up. Find the roots,
   name the shapes, build them, and work out where each one sits for any chord. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, A = MG.audio, N = MG.neck, P = MG.pro;

  var SHAPES = N.CAGED;
  var ORDER = ['C', 'A', 'G', 'E', 'D'];
  var CHORDS = [['C', 0], ['G', 7], ['D', 2], ['A', 9], ['E', 4], ['F', 5]];
  var LEVELS = {
    roots: { kind: 'roots', rounds: 5 }, name: { kind: 'name', rounds: 8 }, order: { kind: 'order', rounds: 8 },
    build: { kind: 'build', rounds: 5 }, move: { kind: 'move', rounds: 8 }, connect: { kind: 'connect', rounds: 5 }
  };

  var shift = N.shift, place = N.place;
  /* The fret of the shape's root on its root string. */
  function rootFret(shape, pc) { var S = SHAPES[shape]; return S.notes.filter(function (n) { return n[0] === S.rootString && n[2]; })[0][1] + shift(shape, pc); }
  /* The shapes of a chord from the lowest on the neck up. */
  function upTheNeck(pc) { return ORDER.slice().sort(function (a, b) { return lowest(a, pc) - lowest(b, pc); }); }
  function lowest(shape, pc) { return Math.min.apply(null, place(shape, pc).map(function (n) { return n.f; })); }
  /* Every fret (0 to 12) with the chord's root, on every string. */
  function roots(pc) {
    var out = [];
    for (var s = 0; s < 6; s++) for (var f = 0; f <= 12; f++) if ((N.midi(s, f) - pc) % 12 === 0) out.push(s + ':' + f);
    return out;
  }
  /* The next shape up the neck (C A G E D, then C again), 12 frets higher once the letters
     start over. Returns { shape, up (frets added), fret (of its root) }. */
  function nextUp(shape, pc) {
    var nx = ORDER[(ORDER.indexOf(shape) + 1) % 5], up = shift(nx, pc) < shift(shape, pc) ? 12 : 0;
    return { shape: nx, up: up, fret: rootFret(nx, pc) + up };
  }
  function makeRound(levelId, n) {
    var kind = LEVELS[levelId].kind, ch = CHORDS[(n + Math.floor(Math.random() * CHORDS.length)) % CHORDS.length], r = { kind: kind, chord: ch[0], pc: ch[1] };
    r.shape = MG.pick(ORDER);
    if (kind === 'roots') r.left = roots(r.pc);
    if (kind === 'order') {
      var nx = nextUp(r.shape, r.pc);
      r.up = nx.up;
      r.answer = nx.shape + ':' + nx.fret;
      var wrong = ORDER.filter(function (x) { return x !== nx.shape && x !== r.shape; }).map(function (x) { return x + ':' + rootFret(x, r.pc); });
      r.choices = MG.shuffle([r.answer].concat(MG.shuffle(wrong).slice(0, 2)));
    }
    if (kind === 'move') {
      r.answer = rootFret(r.shape, r.pc);
      var near = [r.answer - 2, r.answer + 2, r.answer + 3, r.answer - 3, r.answer + 5].filter(function (x) { return x >= 0 && x <= 15 && x !== r.answer; });
      r.choices = MG.shuffle([r.answer].concat(MG.shuffle(near).slice(0, 3)));
    }
    if (kind === 'build') r.mine = {};
    if (kind === 'connect') { r.answer = upTheNeck(r.pc); r.mine = []; }
    return r;
  }
  MG.caged = { SHAPES: SHAPES, ORDER: ORDER, shift: shift, place: place, rootFret: rootFret, upTheNeck: upTheNeck, roots: roots, nextUp: nextUp, makeRound: makeRound };

  /* ---------- Drawing and sound ---------- */
  var level = null, guitar = null;
  function shapeDots(shape, pc, cls) { return place(shape, pc).map(function (n) { return { s: n.s, f: n.f, text: n.root ? 'R' : '', cls: (n.root ? 'is-root ' : '') + (cls || '') }; }); }
  function strum(notes) {
    var c = A.context();
    if (!c) return;
    (guitar || Promise.resolve()).then(function () {
      var t = c.currentTime + 0.05;
      notes.slice().sort(function (a, b) { return a.s - b.s; }).forEach(function (n, i) { A.playPitch('guitar', N.midi(n.s, n.f), t + i * 0.035, 1.6, 0.7); });
    });
  }
  function neck(r, extra) {
    var o = Object.assign({ from: 0, to: 15, dots: [] }, extra || {});
    o.tap = function (s, f, e) { tap(s, f, e); };
    N.draw($('#neck'), o);
  }

  var quiz = P.quiz({
    id: 'caged',
    levels: [
      { id: 'roots', name: 'Find the roots', about: 'Every root note of the chord, frets 0 to 12' },
      { id: 'name', name: 'Name the shape', about: 'C, A, G, E or D?' },
      { id: 'order', name: 'What comes next?', about: 'The shapes follow C A G E D up the neck' },
      { id: 'build', name: 'Build the shape', about: 'Tap the notes of a shape for any chord' },
      { id: 'move', name: 'Move the shape', about: 'At which fret is the shape’s root?' },
      { id: 'connect', name: 'The whole neck', about: 'Put the five shapes in order, from low to high' }
    ],
    rounds: function (id) { return LEVELS[id].rounds; },
    start: function (id) { level = id; guitar = A.loadPlayable('guitar'); },
    make: function (id, n) { return makeRound(id, n); },
    show: function (r) {
      $('#fact').hidden = true;
      $('#check-row').hidden = r.kind !== 'build';
      $('#check').disabled = false;
      $('#picks').replaceChildren();
      var ask;
      if (r.kind === 'roots') { ask = 'Tap every ' + r.chord + ' on the neck, frets 0 to 12 (' + r.left.length + ' to find).'; neck(r, { to: 12 }); }
      if (r.kind === 'name') {
        ask = 'This is ' + r.chord + ' major. Which CAGED shape is it?';
        neck(r, { dots: shapeDots(r.shape, r.pc) });
        P.picks($('#picks'), ORDER.map(function (x) { return { id: x, title: x + ' shape' }; }), answer);
      }
      if (r.kind === 'order') {
        ask = 'This is the ' + r.shape + ' shape of ' + r.chord + '. Which shape comes next, higher up the neck?';
        neck(r, { dots: shapeDots(r.shape, r.pc) });
        P.picks($('#picks'), r.choices.map(function (x) { var p = x.split(':'); return { id: x, title: p[0] + ' shape', sub: 'root at fret ' + p[1] }; }), answer);
      }
      if (r.kind === 'build') { ask = 'Play ' + r.chord + ' major with the ' + r.shape + ' shape: tap its notes, then check.'; neck(r); }
      if (r.kind === 'move') {
        ask = 'Where is the root of the ' + r.shape + ' shape for ' + r.chord + ' major? (On the ' + ['low E', 'A', 'D'][SHAPES[r.shape].rootString] + ' string.)';
        neck(r, { locked: true });
        P.picks($('#picks'), r.choices.map(function (x) { return { id: x, title: 'Fret ' + x }; }), answer);
      }
      if (r.kind === 'connect') {
        ask = 'Put the five shapes of ' + r.chord + ' major in order, from the lowest on the neck to the highest.';
        neck(r, { locked: true, dots: roots(r.pc).map(function (k) { var p = k.split(':'); return { s: +p[0], f: +p[1], text: 'R', cls: 'is-root' }; }) });
        drawOrder(r);
      }
      $('#ask').textContent = ask;
      MG.say(ask);
    },
    tip: function (id, stars) { return stars === 3 ? 'You can see the whole neck now. Try CAGED with every chord you know!' : 'Tip: find the root first. Each shape is built around its root notes.'; }
  });

  function drawOrder(r) {
    $('#picks').className = 'answer-row pro-picks order-row';
    $('#picks').replaceChildren.apply($('#picks'), [el('p', { class: 'order-line' }, r.mine.length ? r.mine.join(' → ') : '…')].concat(ORDER.map(function (x) {
      return el('button', { type: 'button', class: 'pick is-small', 'data-answer': x, disabled: r.mine.indexOf(x) >= 0 || r.done, onclick: function () { addOrder(x); } }, el('b', {}, x));
    })));
  }
  function addOrder(x) {
    var r = quiz.round();
    if (!r || r.done || r.mine.indexOf(x) >= 0) return;
    r.mine.push(x);
    neck(r, { locked: true, dots: r.mine.reduce(function (a, sh, i) { return a.concat(shapeDots(sh, r.pc, 'is-c' + i)); }, []) });
    drawOrder(r);
    if (r.mine.length < 5) return;
    var good = r.mine.join('') === r.answer.join('');
    finish(r, good, 'Up the neck: ' + r.answer.map(function (s) { return s + ' (fret ' + lowest(s, r.pc) + ')'; }).join(' → ') + '.');
  }
  function tap(s, f) {
    var r = quiz.round();
    if (!r || r.done) return;
    if (A.context()) A.playPitch('guitar', N.midi(s, f), 0, 1, 0.8);
    if (r.kind === 'roots') {
      var k = s + ':' + f, c = N.cell($('#neck'), s, f);
      if (r.left.indexOf(k) >= 0) {
        r.left.splice(r.left.indexOf(k), 1);
        c.classList.add('has-dot', 'is-root');
        c.replaceChildren(el('span', { class: 'nk-dot' }, r.chord));
        if (!r.left.length) finish(r, !r.slips, 'Every ' + r.chord + ' found' + (r.slips ? ', with ' + r.slips + ' wrong tap' + (r.slips > 1 ? 's' : '') : '') + '.');
      } else if (!c.classList.contains('is-root')) {
        r.slips = (r.slips || 0) + 1;
        N.flash($('#neck'), s, f, 'is-miss', 500);
        MG.say('That is ' + N.name(N.midi(s, f)) + '.', 'bad');
      }
    } else if (r.kind === 'build') {
      var key = s + ':' + f;
      // One note per string: tapping a string again moves the note.
      Object.keys(r.mine).forEach(function (x) { if (x.split(':')[0] === String(s) && x !== key) delete r.mine[x]; });
      if (r.mine[key]) delete r.mine[key]; else r.mine[key] = true;
      neck(r, { dots: Object.keys(r.mine).map(function (x) { var p = x.split(':'); return { s: +p[0], f: +p[1], cls: 'is-mine' }; }) });
    }
  }
  function check() {
    var r = quiz.round();
    if (!r || r.done || r.kind !== 'build') return;
    var want = place(r.shape, r.pc).map(function (n) { return n.s + ':' + n.f; }), mine = Object.keys(r.mine);
    var good = want.length === mine.length && want.every(function (k) { return r.mine[k]; });
    neck(r, { locked: true, dots: shapeDots(r.shape, r.pc, 'is-answer').concat(mine.filter(function (k) { return want.indexOf(k) < 0; }).map(function (k) { var p = k.split(':'); return { s: +p[0], f: +p[1], text: '✕', cls: 'is-wrong' }; })) });
    $('#check').disabled = true;
    finish(r, good, r.chord + ' major, ' + r.shape + ' shape: ' + place(r.shape, r.pc).sort(function (a, b) { return a.s - b.s; }).map(function (n) { return n.f; }).join(' ') + ' (low E to high E).');
  }
  function answer(id) {
    var r = quiz.round();
    if (!r || r.done) return;
    var right = r.kind === 'name' ? r.shape : r.answer, good = String(id) === String(right);
    P.reveal($('#picks'), right, id);
    var text;
    if (r.kind === 'name') text = 'It was the ' + r.shape + ' shape: the open ' + r.shape + ' chord moved up ' + shift(r.shape, r.pc) + ' fret' + (shift(r.shape, r.pc) === 1 ? '' : 's') + '.';
    if (r.kind === 'order') { var p = r.answer.split(':'); text = 'After ' + r.shape + ' comes ' + p[0] + ' (C A G E D), with its root at fret ' + p[1] + '.'; neck(r, { dots: shapeDots(r.shape, r.pc).concat(shapeDots(p[0], r.pc, 'is-next').map(function (d) { d.f += r.up; return d; })) }); }
    if (r.kind === 'move') { text = 'The ' + r.shape + ' shape of ' + r.chord + ' has its root at fret ' + r.answer + '.'; neck(r, { locked: true, dots: shapeDots(r.shape, r.pc) }); }
    finish(r, good, text);
  }
  function finish(r, good, text) {
    $('#fact').hidden = false;
    $('#fact').textContent = text;
    MG.say(text, good ? 'good' : 'bad');
    var notes = place(r.kind === 'roots' || r.kind === 'connect' ? 'E' : r.shape, r.pc);
    strum(notes);
    quiz.done(good, text, function () { strum(notes); }, good ? 2600 : 4600);
  }

  $('#check').addEventListener('click', check);
  MG.caged.tap = tap;
  MG.caged.addOrder = addOrder;
})();
