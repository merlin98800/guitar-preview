/* Melody Dictation: hear a short melody and write it on the staff. First the pitches (the
   first note is given), then the rhythm, then both. Check to see each note marked, and hear
   your version next to the real one. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, A = MG.audio, P = MG.pro;

  var C_MAJOR = [60, 62, 64, 65, 67, 69, 71, 72];
  var A_MINOR = [57, 59, 60, 62, 64, 65, 68, 69]; // harmonic minor: G sharp
  var LETTER = { 0: 0, 1: 0, 2: 1, 4: 2, 5: 3, 7: 4, 8: 4, 9: 5, 11: 6 }; // C=0 … B=6
  var LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  var LEVELS = {
    steps: { kind: 'pitch', scale: C_MAJOR, count: 4, leap: 1, rounds: 6 },
    skips: { kind: 'pitch', scale: C_MAJOR, count: 4, leap: 2, rounds: 6 },
    five: { kind: 'pitch', scale: C_MAJOR, count: 5, leap: 4, rounds: 6 },
    rhythm: { kind: 'rhythm', rounds: 6 },
    both: { kind: 'both', scale: C_MAJOR, leap: 2, rounds: 5 },
    minor: { kind: 'pitch', scale: A_MINOR, count: 5, leap: 2, rounds: 6 }
  };
  /* One bar of rhythm, in sixteenths: quarters (4), two eighths (2 + 2) and halves (8). */
  var CELLS = { q: [4], ee: [2, 2], h: [8] };
  var BARS = [['q', 'q', 'q', 'q'], ['q', 'ee', 'q', 'q'], ['h', 'q', 'q'], ['q', 'q', 'h'], ['ee', 'ee', 'h'], ['q', 'ee', 'ee', 'q'], ['ee', 'q', 'h'], ['h', 'ee', 'q'], ['q', 'ee', 'h']];

  function name(m) { var p = ((m % 12) + 12) % 12; return LETTERS[LETTER[p]] + (p === 8 || p === 1 ? '♯' : ''); }
  function walk(scale, count, leap) {
    var i = MG.pick([0, 2, 4]), out = [scale[i]];
    while (out.length < count) {
      var step = (1 + Math.floor(Math.random() * leap)) * (Math.random() < 0.5 ? -1 : 1);
      if (i + step < 0 || i + step >= scale.length) step = -step;
      i = Math.max(0, Math.min(scale.length - 1, i + step));
      out.push(scale[i]);
    }
    return out;
  }
  function cellsUnits(cells) { return cells.reduce(function (a, c) { return a.concat(CELLS[c]); }, []); }
  function makeRound(levelId) {
    var L = LEVELS[levelId], r = { kind: L.kind };
    if (L.kind === 'pitch') {
      r.notes = walk(L.scale, L.count, L.leap).map(function (m) { return { midi: m, units: 4 }; });
    } else {
      var units = cellsUnits(MG.pick(BARS));
      var pitches = L.kind === 'both' ? walk(L.scale, units.length, L.leap) : units.map(function () { return 67; });
      r.notes = units.map(function (u, k) { return { midi: pitches[k], units: u }; });
    }
    r.mine = L.kind === 'pitch' ? [r.notes[0]] : [];
    return r;
  }
  /* Each written note right or not, and right overall. */
  function compare(want, mine) {
    var marks = want.map(function (w, k) { var m = mine[k]; return !!m && m.midi === w.midi && m.units === w.units; });
    return { marks: marks, ok: mine.length === want.length && marks.every(Boolean) };
  }
  MG.dictation = { LEVELS: LEVELS, makeRound: makeRound, compare: compare, walk: walk, name: name };

  /* ---------- The staff, drawn in SVG ---------- */
  var GAP = 12, BOTTOM = 110; // the bottom line (E4) at y = 110
  function diatonic(m) { var p = ((m % 12) + 12) % 12; return (Math.floor(m / 12) - 1) * 7 + LETTER[p]; }
  function yOf(m) { return BOTTOM - (diatonic(m) - 30) * GAP / 2; }
  function staffSvg(notes, opts) {
    opts = opts || {};
    var x = 70, heads = [], width = 70 + notes.reduce(function (s, n) { return s + 26 + n.units * 9; }, 0) + 60;
    width = Math.max(width, opts.min || 360);
    var out = '';
    for (var i = 0; i < 5; i++) out += '<line x1="10" x2="' + (width - 10) + '" y1="' + (BOTTOM - i * GAP) + '" y2="' + (BOTTOM - i * GAP) + '" stroke="currentColor" stroke-width="1.4"/>';
    out += '<text x="16" y="' + (BOTTOM + 8) + '" font-size="62" fill="currentColor">𝄞</text>';
    out += '<text x="50" y="' + (BOTTOM - 26) + '" font-size="19" font-weight="800" fill="currentColor">4</text><text x="50" y="' + (BOTTOM - 2) + '" font-size="19" font-weight="800" fill="currentColor">4</text>';
    notes.forEach(function (n, k) {
      var y = yOf(n.midi), color = n.state === 'right' ? '#1d9a5b' : n.state === 'wrong' ? '#d8413a' : n.state === 'given' ? '#7a4cc2' : 'currentColor';
      var g = '';
      for (var d = 28; d >= diatonic(n.midi); d -= 2) g += '<line x1="' + (x - 11) + '" x2="' + (x + 11) + '" y1="' + yOf2(d) + '" y2="' + yOf2(d) + '" stroke="currentColor" stroke-width="1.4"/>';
      for (var u = 40; u <= diatonic(n.midi); u += 2) g += '<line x1="' + (x - 11) + '" x2="' + (x + 11) + '" y1="' + yOf2(u) + '" y2="' + yOf2(u) + '" stroke="currentColor" stroke-width="1.4"/>';
      if (/♯/.test(name(n.midi))) g += '<text x="' + (x - 22) + '" y="' + (y + 6) + '" font-size="18" fill="' + color + '">♯</text>';
      var up = diatonic(n.midi) < 34, hollow = n.units >= 8;
      g += '<ellipse cx="' + x + '" cy="' + y + '" rx="6.6" ry="5" transform="rotate(-20 ' + x + ' ' + y + ')" fill="' + (hollow ? 'none' : color) + '" stroke="' + color + '" stroke-width="2"/>';
      var sx = up ? x + 6 : x - 6, sy = up ? y - 34 : y + 34;
      g += '<line x1="' + sx + '" x2="' + sx + '" y1="' + y + '" y2="' + sy + '" stroke="' + color + '" stroke-width="1.8"/>';
      heads.push({ x: sx, y: sy, units: n.units, up: up, color: color });
      out += '<g class="st-note" data-k="' + k + '">' + g + '</g>';
      x += 26 + n.units * 9;
    });
    // Eighth notes: beamed in pairs, a flag when alone.
    for (var h = 0; h < heads.length; h++) {
      if (heads[h].units !== 2) continue;
      var pair = heads[h + 1] && heads[h + 1].units === 2 ? heads[h + 1] : null;
      if (pair) {
        var by = heads[h].up ? Math.min(heads[h].y, pair.y) : Math.max(heads[h].y, pair.y);
        out += '<line x1="' + heads[h].x + '" x2="' + pair.x + '" y1="' + by + '" y2="' + by + '" stroke="currentColor" stroke-width="5"/>';
        out += '<line x1="' + heads[h].x + '" x2="' + heads[h].x + '" y1="' + heads[h].y + '" y2="' + by + '" stroke="' + heads[h].color + '" stroke-width="1.8"/>';
        out += '<line x1="' + pair.x + '" x2="' + pair.x + '" y1="' + pair.y + '" y2="' + by + '" stroke="' + pair.color + '" stroke-width="1.8"/>';
        h++;
      } else {
        var f = heads[h];
        out += '<path d="M' + f.x + ' ' + f.y + ' q 10 ' + (f.up ? 10 : -10) + ' 8 ' + (f.up ? 22 : -22) + '" fill="none" stroke="' + f.color + '" stroke-width="2"/>';
      }
    }
    if (opts.slot) out += '<rect x="' + (x - 10) + '" y="' + (BOTTOM - 60) + '" width="20" height="72" rx="6" fill="currentColor" opacity=".08"/>';
    out += '<line x1="' + (width - 12) + '" x2="' + (width - 12) + '" y1="' + (BOTTOM - 4 * GAP) + '" y2="' + BOTTOM + '" stroke="currentColor" stroke-width="2"/>';
    return '<svg viewBox="0 0 ' + width + ' 170" class="staff-svg" role="img" aria-label="' + (opts.label || 'Your melody') + '">' + out + '</svg>';
  }
  function yOf2(d) { return BOTTOM - (d - 30) * GAP / 2; }
  MG.dictation.staffSvg = staffSvg;

  /* ---------- Sound ---------- */
  var piano = null, BPM = 84;
  function play(notes) {
    var c = A.context();
    if (!c) return 0;
    A.stopAll();
    var t = c.currentTime + 0.15, beat = 60 / BPM;
    notes.forEach(function (n) { A.playPitch('piano', n.midi, t, n.units / 4 * beat * 0.95, 0.8); t += n.units / 4 * beat; });
    return t - c.currentTime;
  }
  function hear(notes) { P.withSound(function () { (piano || Promise.resolve()).then(function () { play(notes); }); }); }

  var level = null, dur = 4;
  function draw(r, reveal) {
    var L = LEVELS[level], mine = r.mine.map(function (n, k) {
      return { midi: n.midi, units: n.units, state: reveal ? (reveal.marks[k] ? 'right' : 'wrong') : L.kind === 'pitch' && k === 0 ? 'given' : '' };
    });
    $('#staff').innerHTML = staffSvg(mine, { slot: !reveal, min: 380 });
    $('#answer-staff').hidden = !reveal || reveal.ok;
    if (reveal && !reveal.ok) $('#answer-staff').innerHTML = '<p class="staff-label">The melody was:</p>' + staffSvg(r.notes.map(function (n) { return { midi: n.midi, units: n.units, state: 'right' }; }), { min: 380, label: 'The melody' });
    var full = L.kind === 'pitch' ? r.mine.length >= r.notes.length : r.mine.reduce(function (s, n) { return s + n.units; }, 0) >= 16;
    $('#check').disabled = !!reveal || !full;
    $('#undo').disabled = !!reveal || r.mine.length <= (L.kind === 'pitch' ? 1 : 0);
    $('#note-picks').querySelectorAll('button').forEach(function (b) { b.disabled = !!reveal || full; });
  }
  function add(m) {
    var r = quiz.round();
    if (!r || r.done) return;
    var L = LEVELS[level], used = r.mine.reduce(function (s, n) { return s + n.units; }, 0);
    var units = L.kind === 'pitch' ? 4 : dur;
    if (L.kind !== 'pitch' && used + units > 16) { MG.say('That note is too long for what is left of the bar.', 'bad'); return; }
    if (L.kind === 'pitch' && r.mine.length >= r.notes.length) return;
    r.mine.push({ midi: m, units: units });
    if (A.context()) A.playPitch('piano', m, 0, 0.5, 0.7);
    draw(r);
  }
  function addCell(c) {
    var r = quiz.round();
    if (!r || r.done) return;
    var used = r.mine.reduce(function (s, n) { return s + n.units; }, 0), units = CELLS[c], need = units.reduce(function (s, u) { return s + u; }, 0);
    if (used + need > 16) { MG.say('That does not fit in what is left of the bar.', 'bad'); return; }
    units.forEach(function (u) { r.mine.push({ midi: 67, units: u }); });
    var c2 = A.context();
    if (c2) units.forEach(function (u, k) { A.playPitch('piano', 67, c2.currentTime + k * 0.18, 0.15, 0.6); });
    draw(r);
  }
  function drawPicks() {
    var L = LEVELS[level];
    $('#dur-row').hidden = L.kind !== 'both';
    if (L.kind === 'rhythm') {
      $('#note-picks').replaceChildren.apply($('#note-picks'), [['q', '♩', 'Quarter', '1 beat'], ['ee', '♫', 'Two eighths', '1 beat'], ['h', '𝅗𝅥', 'Half', '2 beats']].map(function (c) {
        return el('button', { type: 'button', class: 'note-pick is-cell', 'data-cell': c[0], onclick: function () { addCell(c[0]); } }, el('span', { class: 'cell-sym', 'aria-hidden': 'true' }, c[1]), el('b', {}, c[2]), el('small', {}, c[3]));
      }));
      return;
    }
    $('#note-picks').replaceChildren.apply($('#note-picks'), L.scale.map(function (m, k) {
      return el('button', { type: 'button', class: 'note-pick', 'data-midi': String(m), onclick: function () { add(m); } }, name(m) + (k === L.scale.length - 1 ? '′' : ''));
    }));
  }
  function setDur(u) {
    dur = u;
    $('#dur-row').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.units === u)); });
  }

  var quiz = P.quiz({
    id: 'dictation',
    levels: [
      { id: 'steps', name: 'Steps', about: 'Four notes moving to the next note up or down' },
      { id: 'skips', name: 'Steps and skips', about: 'Four notes, with jumps of a third' },
      { id: 'five', name: 'Five notes', about: 'Wider jumps, anywhere in the octave' },
      { id: 'rhythm', name: 'Rhythm', about: 'One bar of quarters, eighths and halves' },
      { id: 'both', name: 'Pitch and rhythm', about: 'Write the notes and how long each one lasts' },
      { id: 'minor', name: 'A minor', about: 'Harmonic minor, with G♯' }
    ],
    rounds: function (id) { return LEVELS[id].rounds; },
    start: function (id) { level = id; piano = A.loadPlayable('piano'); drawPicks(); setDur(4); },
    make: function (id) { return makeRound(id); },
    show: function (r) {
      var L = LEVELS[level];
      $('#fact').hidden = true;
      draw(r);
      var ask = L.kind === 'pitch' ? 'Listen. The first note is ' + name(r.notes[0].midi) + '. Write the other ' + (r.notes.length - 1) + '.'
        : L.kind === 'rhythm' ? 'Listen to the rhythm and build the bar: four beats.' : 'Listen. Choose a length, then a note, until the bar is full.';
      $('#ask').textContent = ask;
      MG.say(ask);
      hear(r.notes);
    },
    tip: function (id, stars) { return stars === 3 ? 'Excellent ears. You can write down what you hear!' : 'Tip: sing the melody back quietly, then follow its shape: step or skip, up or down.'; }
  });

  function check() {
    var r = quiz.round();
    if (!r || r.done) return;
    var res = compare(r.notes, r.mine);
    draw(r, res);
    var text = r.notes.map(function (n) { return LEVELS[level].kind === 'rhythm' ? ({ 4: '♩', 2: '♪', 8: '𝅗𝅥' })[n.units] : name(n.midi); }).join(' ');
    $('#fact').hidden = false;
    $('#fact').textContent = res.ok ? 'Correct: ' + text : 'The melody was ' + text + '. Hear yours, then the real one.';
    MG.say(res.ok ? 'Perfect dictation!' : 'Not quite. Compare the two.', res.ok ? 'good' : 'bad');
    var want = r.notes, mine = r.mine.slice();
    if (!res.ok) MG.arcade.later(function () { if (quiz.round() === r) hear(mine); }, 900);
    if (!res.ok) MG.arcade.later(function () { if (quiz.round() === r) hear(want); }, 900 + Math.round((mine.reduce(function (s, n) { return s + n.units; }, 0) / 4 * 60 / BPM + 0.8) * 1000));
    quiz.done(res.ok, text, function () { hear(want); }, res.ok ? 2400 : 6500);
  }

  $('#listen').addEventListener('click', function () { var r = quiz.round(); if (r) hear(r.notes); });
  $('#mine').addEventListener('click', function () { var r = quiz.round(); if (r && r.mine.length) hear(r.mine); });
  $('#undo').addEventListener('click', function () { var r = quiz.round(); if (r && !r.done && r.mine.length > (LEVELS[level].kind === 'pitch' ? 1 : 0)) { var last = r.mine.pop(); if (LEVELS[level].kind === 'rhythm' && last.units === 2 && r.mine.length && r.mine[r.mine.length - 1].units === 2 && r.mine.reduce(function (s, n) { return s + n.units; }, 0) % 4) r.mine.pop(); draw(r); } });
  $('#check').addEventListener('click', check);
  $('#dur-row').addEventListener('click', function (e) { var b = e.target.closest('button[data-units]'); if (b) setDur(+b.dataset.units); });
  MG.dictation.add = add;
  MG.dictation.addCell = addCell;
})();
