/* Pentatonic Jam: improvise over the band with the A minor pentatonic scale (A C D E G).
   Learn the box, find the home notes, then answer the band's calls with your own phrases.
   A phrase sounds finished when it ends on A, the home note. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, A = MG.audio, B = MG.band, P = MG.pro;

  var OPEN = [40, 45, 50, 55, 59, 64]; // low E to high E
  var FROM = 4, TO = 11;
  var SCALE = [9, 0, 2, 4, 7]; // A C D E G
  var NAMES = { 9: 'A', 0: 'C', 2: 'D', 4: 'E', 7: 'G' };
  var BOX1 = [[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]];
  var BOX2 = [[8, 10], [7, 10], [7, 10], [7, 9], [8, 10], [8, 10]];
  var LEVELS = {
    root: { kind: 'find', box: BOX1, rounds: 5 },
    box: { kind: 'walk', box: BOX1, rounds: 2 },
    answer: { kind: 'answer', box: BOX1, rounds: 5 },
    rhythm: { kind: 'rhythm', box: BOX1, rounds: 5 },
    box2: { kind: 'walk', box: BOX2, rounds: 2 },
    blind: { kind: 'answer', box: BOX1, rounds: 5, blind: true }
  };
  var FIND = [9, 0, 4, 7, 2];

  function midi(string, fret) { return OPEN[string] + fret; }
  function pc(m) { return ((m % 12) + 12) % 12; }
  function inScale(m) { return SCALE.indexOf(pc(m)) >= 0; }
  /* The box as [string, fret], from the lowest note to the highest. */
  function boxNotes(box) {
    var out = [];
    box.forEach(function (frets, s) { frets.forEach(function (f) { out.push([s, f]); }); });
    return out.sort(function (a, b) { return midi(a[0], a[1]) - midi(b[0], b[1]); });
  }
  /* A short call: 3 or 4 notes moving through the box, with a rhythm in beats. */
  function makeCall(box, n) {
    var notes = boxNotes(box), i = 2 + Math.floor(Math.random() * (notes.length - 5)), out = [];
    var dir = Math.random() < 0.5 ? 1 : -1, count = n || (Math.random() < 0.5 ? 3 : 4);
    for (var k = 0; k < count; k++) {
      out.push(notes[Math.max(0, Math.min(notes.length - 1, i))]);
      i += dir * (Math.random() < 0.7 ? 1 : 2);
      if (i <= 0 || i >= notes.length - 1) dir = -dir;
    }
    var rhythm = MG.pick(count === 3 ? [[1, 1, 2], [0.5, 0.5, 1], [1, 0.5, 1.5], [0.5, 1, 1]] : [[0.5, 0.5, 1, 2], [1, 1, 1, 1], [0.5, 0.5, 0.5, 1.5], [1, 0.5, 0.5, 2]]);
    return { notes: out, rhythm: rhythm };
  }
  /* Judges an answer: { ok, reasons }. kind: answer (in the scale, ending on A) or rhythm
     (the same number of notes and the same long and short notes as the call). */
  function judgeAnswer(kind, played, call) {
    var reasons = [];
    if (played.length < 3) reasons.push('play at least three notes');
    var out = played.filter(function (p) { return !inScale(p.midi); });
    if (out.length) reasons.push(out.length + ' note' + (out.length > 1 ? 's were' : ' was') + ' outside the scale');
    if (kind === 'answer' && played.length && pc(played[played.length - 1].midi) !== 9) reasons.push('end on A, the home note');
    if (kind === 'rhythm' && call) {
      if (played.length !== call.rhythm.length) reasons.push('play ' + call.rhythm.length + ' notes, like the call');
      else if (rhythmError(played, call.rhythm) > 0.16) reasons.push('copy the call’s long and short notes');
    }
    return { ok: !reasons.length, reasons: reasons };
  }
  /* How different two rhythms are: the gaps as parts of the whole (0 = the same). */
  function rhythmError(played, beats) {
    var gaps = [];
    for (var i = 1; i < played.length; i++) gaps.push(played[i].t - played[i - 1].t);
    var want = beats.slice(0, -1), sum = gaps.reduce(function (s, x) { return s + x; }, 0), wsum = want.reduce(function (s, x) { return s + x; }, 0);
    if (!sum || !wsum) return 1;
    return gaps.reduce(function (s, x, k) { return s + Math.abs(x / sum - want[k] / wsum); }, 0) / gaps.length;
  }
  MG.jam = { LEVELS: LEVELS, BOX1: BOX1, BOX2: BOX2, midi: midi, inScale: inScale, boxNotes: boxNotes, makeCall: makeCall, judgeAnswer: judgeAnswer, rhythmError: rhythmError };

  /* ---------- Sound ---------- */
  var guitar = null, loop = null, bpm = 92;
  var PROG = [[0, 'min7'], [5, 'min7'], [0, 'min7'], [7, 'min7']];
  function band() {
    var c = A.context();
    if (!c || loop) return;
    loop = B.loop(c.currentTime + 0.15, B.barLength('shuffle', bpm), function (n, t) {
      B.bar('shuffle', t, n, { bpm: bpm, key: 9, prog: PROG, gain: { drums: 0.55, bass: 0.7, keys: 0.45 } });
    });
  }
  function quiet() { if (loop) { loop.stop(); loop = null; } A.stopAll(); }
  function pluck(m, when, len) { if (A.context()) A.playPitch('guitar', m, when || 0, len || 0.9, 0.95); }

  /* ---------- The neck ---------- */
  var level = null, played = [], phraseTimer = 0, listening = false;
  function drawNeck(r) {
    var L = LEVELS[level], box = boxNotes(L.box).map(function (p) { return p.join(':'); });
    var rows = [];
    for (var s = 5; s >= 0; s--) {
      var cells = [];
      for (var f = FROM; f <= TO; f++) {
        var m = midi(s, f), inBox = box.indexOf(s + ':' + f) >= 0, root = pc(m) === 9 && inBox;
        var cls = 'fret-cell' + (inBox && !L.blind ? ' is-box' : '') + (root && !L.blind && L.kind !== 'find' ? ' is-root' : '');
        cells.push(el('button', { type: 'button', class: cls, 'data-s': String(s), 'data-f': String(f), 'aria-label': 'String ' + (6 - s) + ', fret ' + f },
          inBox && !L.blind && L.kind !== 'find' ? NAMES[pc(m)] : ''));
      }
      rows.push(el('div', { class: 'fret-row', style: '--w:' + (3.2 - s * 0.35) + 'px' }, cells));
    }
    var nums = [];
    for (var k = FROM; k <= TO; k++) nums.push(el('span', { class: [5, 7, 9].indexOf(k) >= 0 ? 'is-dot' : '' }, String(k)));
    $('#neck').replaceChildren.apply($('#neck'), rows.concat([el('div', { class: 'fret-nums', 'aria-hidden': 'true' }, nums)]));
    void r;
  }
  function cell(s, f) { return $('#neck').querySelector('[data-s="' + s + '"][data-f="' + f + '"]'); }
  function light(s, f, cls, ms) {
    var c = cell(s, f);
    if (!c) return;
    c.classList.add(cls);
    if (ms) setTimeout(function () { c.classList.remove(cls); }, ms);
  }

  var quiz = P.quiz({
    id: 'jam',
    levels: [
      { id: 'root', name: 'Find the notes', about: 'Find every A, C, D, E and G in the box' },
      { id: 'box', name: 'The box', about: 'Play the minor pentatonic box up and down' },
      { id: 'answer', name: 'Call and answer', about: 'Answer the band with your own phrase, ending on A' },
      { id: 'rhythm', name: 'Answer in rhythm', about: 'Use the call’s rhythm with your own notes' },
      { id: 'box2', name: 'Box 2', about: 'The next box up the neck, frets 7 to 10' },
      { id: 'blind', name: 'No map', about: 'Answer the band with the box hidden' }
    ],
    rounds: function (id) { return LEVELS[id].rounds; },
    start: function (id) { level = id; guitar = A.loadPlayable('guitar'); },
    make: function (id, n) {
      var L = LEVELS[id], r = { kind: L.kind, n: n };
      if (L.kind === 'find') { r.pc = FIND[n % FIND.length]; r.left = boxNotes(L.box).filter(function (p) { return pc(midi(p[0], p[1])) === r.pc; }).map(function (p) { return p.join(':'); }); r.slips = 0; }
      if (L.kind === 'walk') { r.path = boxNotes(L.box); if (n % 2) r.path.reverse(); r.at = 0; r.slips = 0; }
      if (L.kind === 'answer' || L.kind === 'rhythm') r.call = makeCall(L.box, L.kind === 'rhythm' ? (Math.random() < 0.5 ? 3 : 4) : 0);
      return r;
    },
    show: function (r) {
      drawNeck(r);
      played = [];
      listening = false;
      $('#fact').hidden = true;
      $('#your-turn').hidden = true;
      var ask = r.kind === 'find' ? 'Tap every ' + NAMES[r.pc] + ' in the box (' + r.left.length + ' to find).'
        : r.kind === 'walk' ? 'Play the box ' + (r.n % 2 ? 'down' : 'up') + ', one note at a time. Follow the light.'
        : r.kind === 'rhythm' ? 'Listen to the call, then answer with the same rhythm, any notes of the box.'
        : 'Listen to the call, then answer with a phrase of your own. End on A.';
      $('#ask').textContent = ask;
      MG.say(ask);
      P.withSound(function () {
        if (quiz.round() !== r) return;
        band();
        if (r.kind === 'walk') light(r.path[0][0], r.path[0][1], 'is-next');
        if (r.call) playCall(r);
      });
    },
    stop: function () { quiet(); clearTimeout(phraseTimer); },
    tip: function (id, stars) { return stars === 3 ? 'That is real improvising. Keep jamming!' : 'Tip: short phrases with space between them sound more musical than many notes.'; }
  });

  /* Just the notes of a call (to hear it again later). */
  function soundCall(call) {
    var c = A.context();
    if (!c) return;
    (guitar || Promise.resolve()).then(function () {
      var beat = 60 / bpm, t = c.currentTime + 0.1;
      call.notes.forEach(function (p, i) { pluck(midi(p[0], p[1]), t + call.rhythm.slice(0, i).reduce(function (s2, x) { return s2 + x; }, 0) * beat, call.rhythm[i] * beat * 0.95); });
    });
  }
  function playCall(r) {
    var c = A.context();
    if (!c) return;
    (guitar || Promise.resolve()).then(function () {
      if (quiz.round() !== r) return;
      var beat = 60 / bpm, t = c.currentTime + 0.2;
      $('#ask').textContent = '🎸 The call…';
      r.call.notes.forEach(function (p, i) {
        var at = t + r.call.rhythm.slice(0, i).reduce(function (s, x) { return s + x; }, 0) * beat;
        pluck(midi(p[0], p[1]), at, r.call.rhythm[i] * beat * 0.95);
        if (!LEVELS[level].blind) MG.arcade.later(function () { light(p[0], p[1], 'is-call', 380); }, Math.round((at - c.currentTime) * 1000));
      });
      var len = r.call.rhythm.reduce(function (s, x) { return s + x; }, 0) * beat;
      MG.arcade.later(function () {
        if (quiz.round() !== r) return;
        listening = true;
        $('#your-turn').hidden = false;
        $('#ask').textContent = '🎤 Your turn! ' + (r.kind === 'rhythm' ? 'Same rhythm, ' + r.call.rhythm.length + ' notes.' : 'Three notes or more, end on A.');
      }, Math.round((t + len + 0.2 - c.currentTime) * 1000));
    });
  }

  function tap(s, f, e) {
    var r = quiz.round();
    if (!r || r.done) return;
    var m = midi(s, f);
    pluck(m);
    light(s, f, 'is-hit', 220);
    if (r.kind === 'find') {
      var k = s + ':' + f;
      if (r.left.indexOf(k) >= 0) {
        r.left.splice(r.left.indexOf(k), 1);
        cell(s, f).classList.add('is-found');
        cell(s, f).textContent = NAMES[r.pc];
        if (!r.left.length) finishRound(r, r.slips === 0, 'Every ' + NAMES[r.pc] + ' found' + (r.slips ? ', with ' + r.slips + ' wrong tap' + (r.slips > 1 ? 's' : '') : '') + '.');
      } else if (pc(m) !== r.pc) {
        r.slips++;
        MG.say('That is ' + (inScale(m) ? NAMES[pc(m)] : 'not in the scale') + '. Look for ' + NAMES[r.pc] + '.', 'bad');
      }
    } else if (r.kind === 'walk') {
      var want = r.path[r.at];
      if (want[0] === s && want[1] === f) {
        cell(s, f).classList.remove('is-next');
        cell(s, f).classList.add('is-found');
        r.at++;
        if (r.at >= r.path.length) finishRound(r, r.slips <= 1, 'The box ' + (r.n % 2 ? 'down' : 'up') + ': ' + r.path.length + ' notes' + (r.slips ? ', ' + r.slips + ' slip' + (r.slips > 1 ? 's' : '') : '') + '.');
        else light(r.path[r.at][0], r.path[r.at][1], 'is-next');
      } else r.slips++;
    } else if (listening) {
      played.push({ midi: m, t: e ? A.eventTime(e) : A.heardTime() });
      clearTimeout(phraseTimer);
      // The phrase ends after a short silence, or at eight notes.
      if (played.length >= 8) endPhrase(r);
      else phraseTimer = setTimeout(function () { endPhrase(r); }, played.length >= 3 ? 1400 : 2600);
    }
  }
  function endPhrase(r) {
    if (quiz.round() !== r || r.done || !played.length) return;
    listening = false;
    $('#your-turn').hidden = true;
    var j = judgeAnswer(r.kind, played, r.call);
    var names = played.map(function (p) { return inScale(p.midi) ? NAMES[pc(p.midi)] : '✕'; }).join(' ');
    finishRound(r, j.ok, (j.ok ? 'Great answer: ' : 'Your answer: ') + names + (j.ok ? '' : '. Next time, ' + j.reasons.join(' and ') + '.'));
  }
  function finishRound(r, good, text) {
    $('#fact').hidden = false;
    $('#fact').textContent = text;
    MG.say(text, good ? 'good' : 'bad');
    var call = r.call;
    quiz.done(good, text, call ? function () { soundCall(call); } : null, good ? 2400 : 4200);
  }

  $('#neck').addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.fret-cell');
    if (!b) return;
    e.preventDefault();
    P.withSound(function () {});
    tap(+b.dataset.s, +b.dataset.f, e);
  });
  $('#done-phrase').addEventListener('click', function () { var r = quiz.round(); if (r && listening) { clearTimeout(phraseTimer); endPhrase(r); } });
  $('#listen').addEventListener('click', function () { var r = quiz.round(); if (r && r.call && !r.done) { listening = false; played = []; P.withSound(function () { playCall(r); }); } });
  MG.jam.tap = tap;
})();
