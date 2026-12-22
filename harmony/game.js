/* Harmonize It: a four-bar melody plays; choose one chord for each bar. A chord fits a bar
   when the notes on the strong beats (1 and 3) belong to it, and the last bar comes home
   to chord I. Any chord that fits is right; clashing notes turn red. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, A = MG.audio, T = MG.theory, P = MG.pro;

  var MAJOR = [0, 2, 4, 5, 7, 9, 11], HARMONIC = [0, 2, 3, 5, 7, 8, 11];
  /* Chords by scale degree: [roman, degree (0 = the key note), quality]. */
  var MAJOR_CHORDS = { I: [0, 'major'], ii: [1, 'minor'], iii: [2, 'minor'], IV: [3, 'major'], V: [4, 'major'], vi: [5, 'minor'] };
  var MINOR_CHORDS = { i: [0, 'minor'], iv: [3, 'minor'], V: [4, 'major'], VI: [5, 'major'] };
  var LEVELS = {
    two: { cards: ['I', 'V'], rounds: 6 },
    three: { cards: ['I', 'IV', 'V'], rounds: 6 },
    four: { cards: ['I', 'IV', 'V', 'vi'], rounds: 6 },
    passing: { cards: ['I', 'IV', 'V', 'vi'], rounds: 6, passing: true },
    keys: { cards: ['I', 'ii', 'IV', 'V', 'vi'], rounds: 5, keys: ['G', 'F', 'D', 'B♭', 'A'] },
    minor: { cards: ['i', 'iv', 'V', 'VI'], rounds: 5, minor: true }
  };
  var PROGS = {
    two: [['I', 'V', 'V', 'I'], ['I', 'I', 'V', 'I'], ['I', 'V', 'I', 'I']],
    three: [['I', 'IV', 'V', 'I'], ['I', 'V', 'IV', 'I'], ['I', 'IV', 'I', 'I'], ['I', 'I', 'IV', 'I']],
    four: [['I', 'vi', 'IV', 'I'], ['I', 'vi', 'V', 'I'], ['I', 'IV', 'vi', 'I'], ['I', 'V', 'vi', 'I']],
    keys: [['I', 'ii', 'V', 'I'], ['I', 'vi', 'ii', 'I'], ['I', 'IV', 'ii', 'I'], ['I', 'vi', 'IV', 'I']],
    minor: [['i', 'iv', 'V', 'i'], ['i', 'VI', 'V', 'i'], ['i', 'iv', 'VI', 'i'], ['i', 'V', 'VI', 'i']]
  };

  function scaleOf(L) { return L.minor ? HARMONIC : MAJOR; }
  function chordsOf(L) { return L.minor ? MINOR_CHORDS : MAJOR_CHORDS; }
  /* The scale degrees (0 to 6) in a chord. */
  function chordDegrees(L, roman) { var d = chordsOf(L)[roman][0]; return [d, (d + 2) % 7, (d + 4) % 7]; }
  /* A melody note is a scale degree counted from the key note; 7 is the octave. */
  function fits(L, roman, bar) {
    var tones = chordDegrees(L, roman);
    return bar.filter(function (n, k) { return k % 2 === 0; }).every(function (n) { return tones.indexOf(((n % 7) + 7) % 7) >= 0; });
  }
  /* The clashing notes of a bar (their places), for a chord. */
  function clashes(L, roman, bar) {
    var tones = chordDegrees(L, roman), out = [];
    bar.forEach(function (n, k) { if (k % 2 === 0 && tones.indexOf(((n % 7) + 7) % 7) < 0) out.push(k); });
    return out;
  }
  /* A melody over a progression: strong beats are chord notes, moving smoothly; weak beats
     are chord notes too, or steps between (passing notes). */
  function melody(L, prog) {
    var prev = 4, out = [];
    prog.forEach(function (roman, b) {
      var tones = chordDegrees(L, roman), bar = [];
      for (var k = 0; k < 4; k += 2) {
        var options = [];
        [-7, 0, 7].forEach(function (o) { tones.forEach(function (t) { var d = t + o; if (d >= 2 && d <= 9) options.push(d); }); });
        options.sort(function (x, y) { return Math.abs(x - prev) - Math.abs(y - prev); });
        var strong = b === prog.length - 1 && k === 0 ? (options.indexOf(7) >= 0 ? 7 : options[0]) : options[Math.random() < 0.6 ? 0 : Math.min(1, options.length - 1)];
        bar[k] = strong;
        prev = strong;
      }
      out.push(bar);
    });
    out.forEach(function (bar, b) {
      var next = out[b + 1] ? out[b + 1][0] : bar[2];
      [1, 3].forEach(function (k) {
        var from = bar[k - 1], to = k === 1 ? bar[2] : next, tones = chordDegrees(L, prog[b]);
        if (L.passing && Math.abs(to - from) === 2) bar[k] = (from + to) / 2;
        else if (L.passing && from === to) bar[k] = from + (Math.random() < 0.5 ? 1 : -1);
        else {
          var near = [-7, 0, 7].reduce(function (a, o) { return a.concat(tones.map(function (t) { return t + o; })); }, []).filter(function (d) { return d >= 1 && d <= 10; });
          near.sort(function (x, y) { return Math.abs(x - from) - Math.abs(y - from); });
          bar[k] = near[0] === from && near[1] !== undefined ? near[1] : near[0];
        }
      });
    });
    out[out.length - 1] = [out[out.length - 1][0], out[out.length - 1][1], 7, 7];
    return out;
  }
  function makeRound(levelId, n) {
    var L = LEVELS[levelId], prog = MG.pick(PROGS[levelId === 'passing' ? 'four' : levelId]);
    return { prog: prog, bars: melody(L, prog), key: L.keys ? L.keys[n % L.keys.length] : L.minor ? 'A' : 'C', mine: [null, null, null, null], at: 0 };
  }
  /* Judges the chosen chords: { ok, bars: [{ fit, clash }] }. */
  function judge(L, r) {
    var bars = r.bars.map(function (bar, b) {
      var c = r.mine[b], fit = !!c && fits(L, c, bar) && (b < 3 || c === (L.minor ? 'i' : 'I'));
      return { fit: fit, clash: c ? clashes(L, c, bar) : [] };
    });
    return { ok: bars.every(function (x) { return x.fit; }), bars: bars };
  }
  MG.harmony = { LEVELS: LEVELS, PROGS: PROGS, fits: fits, melody: melody, makeRound: makeRound, judge: judge, chordDegrees: chordDegrees };

  /* ---------- Names and sound ---------- */
  var level = null, piano = null;
  function L() { return LEVELS[level]; }
  function tonic(r) { var p = T.pc(r.key); return 60 + p - (p > 6 ? 12 : 0); }
  function noteMidi(r, d) { var s = scaleOf(L()); return tonic(r) + s[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7); }
  function noteName(r, d) { var s = scaleOf(L()), k = ((d % 7) + 7) % 7; return T.spell(r.key, s[k], k + 1); }
  function chordName(r, roman) {
    var c = chordsOf(L())[roman], s = scaleOf(L());
    return T.chordSymbol(T.spell(r.key, s[c[0]], c[0] + 1), c[1]);
  }
  function label(r, roman) { return L().keys || L().minor ? chordName(r, roman) : roman; }
  function chordMidis(r, roman) {
    var c = chordsOf(L())[roman], s = scaleOf(L()), root = tonic(r) - 12 + s[c[0]];
    return [root - 12, root, root + (c[1] === 'minor' ? 3 : 4), root + 7];
  }
  function play(r, withChords) {
    var c = A.context();
    if (!c) return;
    A.stopAll();
    var beat = 60 / 92, t = c.currentTime + 0.15;
    r.bars.forEach(function (bar, b) {
      bar.forEach(function (d, k) { A.playPitch('piano', noteMidi(r, d) + 12, t + (b * 4 + k) * beat, beat * 0.9, 0.8); });
      if (withChords && withChords[b]) chordMidis(r, withChords[b]).forEach(function (m) { A.playPitch('piano', m, t + b * 4 * beat, 4 * beat * 0.95, 0.42); });
    });
    var lit = function (b) { $('#bars').querySelectorAll('.h-bar').forEach(function (x, i) { x.classList.toggle('is-now', i === b); }); };
    for (var b = 0; b <= 4; b++) (function (b) { MG.arcade.later(function () { lit(b < 4 ? b : -1); }, Math.round((0.15 + b * 4 * beat) * 1000)); })(b);
  }
  function hear(r, chords) { P.withSound(function () { (piano || Promise.resolve()).then(function () { play(r, chords); }); }); }

  function draw(r, verdict) {
    $('#bars').replaceChildren.apply($('#bars'), r.bars.map(function (bar, b) {
      var v = verdict && verdict.bars[b];
      var notes = bar.map(function (d, k) {
        var bad = v && v.clash.indexOf(k) >= 0;
        return el('span', { class: 'h-note' + (k % 2 === 0 ? ' is-strong' : '') + (bad ? ' is-clash' : '') }, noteName(r, d));
      });
      var slot = el('button', { type: 'button', class: 'h-slot' + (r.at === b && !verdict ? ' is-on' : '') + (v ? v.fit ? ' is-right' : ' is-wrong' : ''), 'data-bar': String(b), disabled: !!verdict,
        onclick: function () { r.at = b; draw(r); } }, r.mine[b] ? label(r, r.mine[b]) : '?');
      return el('div', { class: 'h-bar' }, el('small', {}, 'Bar ' + (b + 1)), el('div', { class: 'h-notes' }, notes), slot);
    }));
    $('#check').disabled = !!verdict || r.mine.some(function (x) { return !x; });
    $('#chord-picks').querySelectorAll('button').forEach(function (b) { b.disabled = !!verdict; });
  }
  function drawCards(r) {
    $('#chord-picks').replaceChildren.apply($('#chord-picks'), L().cards.map(function (roman) {
      return el('button', { type: 'button', class: 'btn chord-pick', 'data-chord': roman, onclick: function () { choose(roman); } },
        el('b', {}, label(r, roman)), el('small', {}, L().keys || L().minor ? roman : chordName(r, roman)));
    }));
  }
  function choose(roman) {
    var r = quiz.round();
    if (!r || r.done) return;
    r.mine[r.at] = roman;
    if (A.context()) chordMidis(r, roman).forEach(function (m) { A.playPitch('piano', m, 0, 0.9, 0.42); });
    var empty = r.mine.indexOf(null);
    r.at = empty >= 0 ? empty : r.at;
    draw(r);
  }

  var quiz = P.quiz({
    id: 'harmony',
    levels: [
      { id: 'two', name: 'I or V', about: 'Home chord or the fifth chord' },
      { id: 'three', name: 'I, IV and V', about: 'The three main chords' },
      { id: 'four', name: 'Add vi', about: 'The minor chord joins in' },
      { id: 'passing', name: 'Passing notes', about: 'Only the strong beats decide' },
      { id: 'keys', name: 'Other keys', about: 'G, F, D, B♭ and A, with ii as well' },
      { id: 'minor', name: 'A minor', about: 'i, iv, V and VI in harmonic minor' }
    ],
    rounds: function (id) { return LEVELS[id].rounds; },
    start: function (id) { level = id; piano = A.loadPlayable('piano'); },
    make: function (id, n) { return makeRound(id, n); },
    show: function (r) {
      $('#fact').hidden = true;
      $('#key').textContent = 'Key of ' + r.key + (L().minor ? ' minor' : ' major');
      drawCards(r);
      draw(r);
      var ask = 'Choose a chord for each bar. The strong beats (bold) must be in the chord, and the last bar comes home.';
      $('#ask').textContent = ask;
      MG.say(ask);
      hear(r);
    },
    tip: function (id, stars) { return stars === 3 ? 'You can harmonize a tune. Try it with songs you know!' : 'Tip: look at the bold notes of each bar and ask which chord has them all.'; }
  });

  function check() {
    var r = quiz.round();
    if (!r || r.done || r.mine.some(function (x) { return !x; })) return;
    var v = judge(L(), r);
    draw(r, v);
    var mine = r.mine.map(function (x) { return label(r, x); }).join(' – '), real = r.prog.map(function (x) { return label(r, x); }).join(' – ');
    var text = v.ok ? 'Your chords fit: ' + mine + '.' : 'Some bars clash (red notes are not in the chord). One answer that fits: ' + real + '.';
    $('#fact').hidden = false;
    $('#fact').textContent = text;
    MG.say(v.ok ? 'Beautiful harmony!' : 'Some chords clash.', v.ok ? 'good' : 'bad');
    hear(r, r.mine);
    var prog = r.prog;
    quiz.done(v.ok, mine + (v.ok ? '' : ' (one that fits: ' + real + ')'), function () { hear(r, prog); }, v.ok ? 4200 : 7500);
  }

  $('#listen').addEventListener('click', function () { var r = quiz.round(); if (r) hear(r); });
  $('#with-chords').addEventListener('click', function () { var r = quiz.round(); if (r && r.mine.every(Boolean)) hear(r, r.mine); else if (r) MG.say('Choose a chord for every bar first.'); });
  $('#check').addEventListener('click', check);
  MG.harmony.choose = choose;
})();
