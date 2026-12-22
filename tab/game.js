/* Tab Reader: read guitar tab and play it on the neck. Tab draws the six strings as lines,
   the thin high E on top; a number is the fret to press on that string (0 = open). Notes
   stacked in one column sound together. Read single notes and lines, name chords, learn the
   technique signs, and play lines and riffs in time with the click. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, A = MG.audio, N = MG.neck, B = MG.band, P = MG.pro;

  var CHORDS = {
    G: [3, 2, 0, 0, 0, 3], C: [null, 3, 2, 0, 1, 0], D: [null, null, 0, 2, 3, 2], Em: [0, 2, 2, 0, 0, 0], Am: [null, 0, 2, 2, 1, 0],
    E: [0, 2, 2, 1, 0, 0], A: [null, 0, 2, 2, 2, 0], Dm: [null, null, 0, 2, 3, 1], F: [1, 3, 3, 2, 1, 1]
  };
  var TECH = [
    { id: 'h', sign: '5h7', name: 'Hammer-on', about: 'pick 5, then hammer a finger down on 7 without picking' },
    { id: 'p', sign: '7p5', name: 'Pull-off', about: 'pick 7, then pull the finger off so 5 sounds' },
    { id: '/', sign: '5/7', name: 'Slide up', about: 'pick 5 and slide up to 7 without lifting' },
    { id: '\\', sign: '7\\5', name: 'Slide down', about: 'pick 7 and slide down to 5' },
    { id: 'b', sign: '7b', name: 'Bend', about: 'push the string up to raise the note' },
    { id: '~', sign: '7~', name: 'Vibrato', about: 'shake the note a little to make it sing' },
    { id: 'x', sign: 'x', name: 'Muted note', about: 'a dead, scratchy note: touch the string without pressing it down' },
    { id: 'PM', sign: 'PM', name: 'Palm mute', about: 'rest your picking hand on the strings by the bridge' }
  ];
  /* Notes of the minor pentatonic in open position, for lines and riffs: [string, fret]. */
  var PENTA = [[0, 0], [0, 3], [1, 0], [1, 2], [2, 0], [2, 2], [3, 0], [3, 2], [4, 0], [4, 3], [5, 0], [5, 3]];
  var LEVELS = {
    read: { kind: 'read', rounds: 10 }, line: { kind: 'line', count: 6, rounds: 5 }, chords: { kind: 'chords', rounds: 8 },
    time: { kind: 'time', count: 4, bpm: 76, rounds: 5 }, tech: { kind: 'tech', rounds: 8 }, riff: { kind: 'riff', count: 8, bpm: 88, rounds: 4 }
  };

  /* A line that moves mostly by step through the pentatonic. beats: the length of each note. */
  function line(count, riff) {
    var i = riff ? Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 6), out = [], beat = 0;
    var rhythm = riff ? MG.pick([[0.5, 0.5, 1, 0.5, 0.5, 1, 1, 1], [1, 0.5, 0.5, 1, 1, 0.5, 0.5, 1], [0.5, 0.5, 0.5, 0.5, 1, 1, 1, 1]]) : null;
    for (var k = 0; k < count; k++) {
      var n = PENTA[Math.max(0, Math.min(PENTA.length - 1, i))];
      out.push({ s: n[0], f: n[1], beat: beat });
      beat += rhythm ? rhythm[k] : 1;
      i += MG.pick(riff ? [-1, 1, 1, 2, -2] : [-1, 1, 1, -1, 2]);
      if (i < 0) i = 1;
      if (i >= PENTA.length) i = PENTA.length - 2;
    }
    return out;
  }
  function makeRound(levelId) {
    var L = LEVELS[levelId], r = { kind: L.kind };
    if (L.kind === 'read') { r.notes = [{ s: Math.floor(Math.random() * 6), f: Math.floor(Math.random() * 8), beat: 0 }]; r.at = 0; r.slips = 0; }
    if (L.kind === 'line') { r.notes = line(L.count); r.at = 0; r.slips = 0; }
    if (L.kind === 'time' || L.kind === 'riff') { r.notes = line(L.count, L.kind === 'riff'); r.bpm = L.bpm; }
    if (L.kind === 'chords') {
      r.chord = MG.pick(Object.keys(CHORDS));
      r.notes = CHORDS[r.chord].map(function (f, s) { return f === null ? null : { s: s, f: f, beat: 0 }; }).filter(Boolean);
      r.answer = r.chord;
      r.choices = MG.shuffle([r.chord].concat(MG.shuffle(Object.keys(CHORDS).filter(function (c) { return c !== r.chord; })).slice(0, 3)));
    }
    if (L.kind === 'tech') {
      var t = MG.pick(TECH);
      r.tech = t;
      r.answer = t.id;
      r.choices = MG.shuffle([t.id].concat(MG.shuffle(TECH.filter(function (x) { return x.id !== t.id; })).slice(0, 3).map(function (x) { return x.id; })));
    }
    return r;
  }
  /* A tap at time t (seconds after the first beat) on string s, fret f, for timed lines:
     the note it plays, or null. window: how far off a tap may be. */
  function match(notes, beatLen, s, f, t, window) {
    var best = null;
    notes.forEach(function (n) {
      if (n.state) return;
      var d = Math.abs(t - n.beat * beatLen);
      if (d <= window && (!best || d < Math.abs(t - best.beat * beatLen))) best = n;
    });
    return best && best.s === s && best.f === f ? best : best ? { wrong: best } : null;
  }
  MG.tab = { CHORDS: CHORDS, TECH: TECH, LEVELS: LEVELS, line: line, makeRound: makeRound, match: match };

  /* ---------- Drawing ---------- */
  var level = null, guitar = null, start = 0, raf = 0;
  function drawTab(r) {
    var cols = [], L = LEVELS[level];
    if (r.kind === 'tech') {
      $('#tab').innerHTML = '';
      var rows = [];
      for (var s = 5; s >= 0; s--) rows.push(el('div', { class: 'tab-line' }, s === 3 ? el('span', { class: 'tab-num is-wide', style: '--x:50%' }, r.tech.sign) : null));
      $('#tab').replaceChildren(el('div', { class: 'tab-staff' }, el('span', { class: 'tab-clef', 'aria-hidden': 'true' }, 'TAB'), el('div', { class: 'tab-lines' }, rows)));
      return;
    }
    var total = r.notes.reduce(function (m, n) { return Math.max(m, n.beat); }, 0) + 1;
    var lines = [];
    for (var s2 = 5; s2 >= 0; s2--) {
      lines.push(el('div', { class: 'tab-line' }, r.notes.map(function (n, k) {
        if (n.s !== s2) return null;
        var cls = 'tab-num' + (n.state === 'hit' ? ' is-right' : n.state === 'wrong' || n.state === 'miss' ? ' is-wrong' : '') + (r.at === k && (r.kind === 'line' || r.kind === 'read') ? ' is-next' : '');
        return el('span', { class: cls, style: '--x:' + ((n.beat + 0.5) / total * 100).toFixed(2) + '%', 'data-k': String(k) }, String(n.f));
      })));
    }
    void L;
    cols.push(el('div', { class: 'tab-lines' }, lines.concat([el('div', { class: 'tab-head', id: 'tab-head', hidden: !(r.kind === 'time' || r.kind === 'riff') })])));
    $('#tab').replaceChildren(el('div', { class: 'tab-staff' + (r.notes.length === 1 && r.kind === 'read' ? ' is-one' : '') }, el('span', { class: 'tab-clef', 'aria-hidden': 'true' }, 'TAB'), cols[0]));
  }
  function neck(r) { N.draw($('#neck'), { from: 0, to: 9, locked: r.kind === 'chords' || r.kind === 'tech', tap: tap }); }
  function sound(notes, beatLen, at) {
    var c = A.context();
    if (!c) return;
    (guitar || Promise.resolve()).then(function () {
      var t = at || c.currentTime + 0.1;
      notes.forEach(function (n, i) { A.playPitch('guitar', N.midi(n.s, n.f), t + (beatLen ? n.beat * beatLen : i * 0.03), beatLen ? beatLen * 0.95 : 1.8, 0.8); });
    });
  }

  var quiz = P.quiz({
    id: 'tab',
    levels: [
      { id: 'read', name: 'One note', about: 'Read a tab note and find it on the neck' },
      { id: 'line', name: 'A line', about: 'Six notes in a row, in order' },
      { id: 'chords', name: 'Chords in tab', about: 'A column of numbers is a chord. Which one?' },
      { id: 'time', name: 'In time', about: 'Four notes, with the click' },
      { id: 'tech', name: 'Tab signs', about: 'h, p, /, b, ~, x and PM' },
      { id: 'riff', name: 'Play the riff', about: 'Eight notes with a rhythm, in time' }
    ],
    rounds: function (id) { return LEVELS[id].rounds; },
    start: function (id) { level = id; guitar = A.loadPlayable('guitar'); },
    make: function (id) { return makeRound(id); },
    show: function (r) {
      $('#fact').hidden = true;
      drawTab(r);
      neck(r);
      $('#neck').hidden = r.kind === 'chords' || r.kind === 'tech';
      $('#go-row').hidden = !(r.kind === 'time' || r.kind === 'riff');
      $('#go').disabled = false;
      $('#listen').hidden = r.kind === 'tech';
      $('#picks').replaceChildren();
      var ask = { read: 'Play this note on the neck.', line: 'Play the line from left to right.', chords: 'Which chord is this?', tech: 'What does this sign mean?',
        time: 'Press Go. After four clicks, play each note as the line reaches it.', riff: 'Press Go. After four clicks, play the riff in time.' }[r.kind];
      if (r.kind === 'chords') P.picks($('#picks'), r.choices.map(function (c) { return { id: c, title: c }; }), answer);
      if (r.kind === 'tech') P.picks($('#picks'), r.choices.map(function (id) { var t = TECH.filter(function (x) { return x.id === id; })[0]; return { id: id, title: t.name }; }), answer);
      $('#ask').textContent = ask;
      MG.say(ask);
    },
    stop: function () { cancelAnimationFrame(raf); },
    tip: function (id, stars) { return stars === 3 ? 'You can read tab. Any song is open to you now!' : 'Tip: the top line is the thinnest string, the one nearest the floor when you hold the guitar.'; }
  });

  function finish(r, good, text, replay) {
    cancelAnimationFrame(raf);
    $('#fact').hidden = false;
    $('#fact').textContent = text;
    MG.say(text, good ? 'good' : 'bad');
    quiz.done(good, text, replay, good ? 2400 : 4400);
  }
  function answer(id) {
    var r = quiz.round();
    if (!r || r.done) return;
    var good = String(id) === String(r.answer), text;
    P.reveal($('#picks'), r.answer, id);
    if (r.kind === 'chords') {
      text = 'It is ' + r.chord + ': ' + CHORDS[r.chord].map(function (f) { return f === null ? 'x' : f; }).join(' ') + ' (low E to high E).';
      sound(r.notes);
    } else text = r.tech.sign + ' means ' + r.tech.name.toLowerCase() + ': ' + r.tech.about + '.';
    finish(r, good, text, r.kind === 'chords' ? function () { sound(r.notes); } : null);
  }
  function tap(s, f, e) {
    var r = quiz.round();
    if (!r || r.done || !A.context()) return;
    A.playPitch('guitar', N.midi(s, f), 0, 0.9, 0.85);
    if (r.kind === 'read' || r.kind === 'line') {
      var want = r.notes[r.at];
      if (want.s === s && want.f === f) {
        want.state = 'hit';
        r.at++;
        N.flash($('#neck'), s, f, 'is-good', 400);
        drawTab(r);
        if (r.at >= r.notes.length) {
          var ok = r.kind === 'read' ? !r.slips : r.slips <= 1;
          finish(r, ok, (r.kind === 'read' ? 'String ' + (6 - s) + ', ' + (f ? 'fret ' + f : 'open') : 'The whole line') + (r.slips ? ', after ' + r.slips + ' wrong note' + (r.slips > 1 ? 's' : '') : '') + '.', function () { sound(r.notes, 0.5); });
        }
      } else {
        r.slips++;
        N.flash($('#neck'), s, f, 'is-miss', 400);
        MG.say('That is string ' + (6 - s) + (f ? ', fret ' + f : ', open') + '. Look again at the line with the number.', 'bad');
      }
    } else if ((r.kind === 'time' || r.kind === 'riff') && r.running) {
      var beatLen = 60 / r.bpm, t = A.eventTime(e) - start, m = match(r.notes, beatLen, s, f, t, MG.arcade.gentle() ? 0.22 : 0.16);
      if (m && !m.wrong) { m.state = 'hit'; N.flash($('#neck'), s, f, 'is-good', 300); }
      else if (m && m.wrong) { m.wrong.state = 'wrong'; N.flash($('#neck'), s, f, 'is-miss', 300); }
      drawTab(r);
    }
  }
  function go() {
    var r = quiz.round();
    if (!r || r.done || r.running) return;
    $('#go').disabled = true;
    P.withSound(function (c) {
      var beatLen = 60 / r.bpm;
      start = B.countIn(c.currentTime + 0.2, r.bpm, 4);
      var beats = Math.ceil(r.notes[r.notes.length - 1].beat + 1);
      for (var i = 0; i < beats; i++) A.click(start + i * beatLen, i % 4 === 0);
      r.running = true;
      var total = r.notes.reduce(function (m, n) { return Math.max(m, n.beat); }, 0) + 1, head = $('#tab-head');
      if (head) head.hidden = false;
      (function step() {
        if (quiz.round() !== r) return;
        var now = A.heardTime() - start, late = MG.arcade.gentle() ? 0.22 : 0.16;
        if (head) head.style.left = Math.max(0, Math.min(100, (now / beatLen + 0.5) / total * 100)) + '%';
        var changed = false;
        r.notes.forEach(function (n) { if (!n.state && now - n.beat * beatLen > late) { n.state = 'miss'; changed = true; } });
        if (changed) { drawTab(r); head = $('#tab-head'); if (head) head.hidden = false; }
        if (now > total * beatLen + 0.3) return judgeTimed(r);
        raf = requestAnimationFrame(step);
      })();
    });
  }
  function judgeTimed(r) {
    r.running = false;
    var hits = r.notes.filter(function (n) { return n.state === 'hit'; }).length, need = r.kind === 'riff' ? r.notes.length - 1 : r.notes.length;
    var good = hits >= need, notes = r.notes.map(function (n) { return { s: n.s, f: n.f, beat: n.beat }; });
    finish(r, good, hits + ' of ' + r.notes.length + ' notes right and in time.', function () { sound(notes, 60 / r.bpm); });
  }

  $('#go').addEventListener('click', go);
  $('#listen').addEventListener('click', function () {
    var r = quiz.round();
    if (!r || r.running) return;
    P.withSound(function () { if (r.kind === 'chords') sound(r.notes); else if (r.notes) sound(r.notes, r.bpm ? 60 / r.bpm : 0.5); });
  });
  MG.tab.tap = tap;
})();
