/* Strum the Guitar: free play, nothing to win.
   Pick a chord, then swipe across the strings (or tap one). The neck shows where the fingers go,
   so a child can hold the same chord on a real guitar. Happy (major) and sad (minor) chords
   have faces, to hear the difference. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, A = MG.audio;

  // The open strings, low (thick) to high (thin): E A D G B E
  var OPEN = [40, 45, 50, 55, 59, 64];
  var STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
  var NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  /* frets: for each string, low to high; null = not played. fingers: which finger presses it. */
  var CHORDS = [
    { id: 'open', name: 'Open', label: 'Open strings', face: '🎵', color: '#c9b8ff', frets: [0, 0, 0, 0, 0, 0], fingers: [0, 0, 0, 0, 0, 0] },
    { id: 'G', name: 'G', label: 'G major', face: 'happy', color: '#3ddc97', frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, 0, 0, 0, 3] },
    { id: 'C', name: 'C', label: 'C major', face: 'happy', color: '#ff5c5c', frets: [null, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] },
    { id: 'D', name: 'D', label: 'D major', face: 'happy', color: '#ff9f43', frets: [null, null, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] },
    { id: 'Em', name: 'Em', label: 'E minor', face: 'sad', color: '#4c9bff', frets: [0, 2, 2, 0, 0, 0], fingers: [0, 2, 3, 0, 0, 0] },
    { id: 'Am', name: 'Am', label: 'A minor', face: 'sad', color: '#b37bff', frets: [null, 0, 2, 2, 1, 0], fingers: [0, 0, 2, 3, 1, 0] },
    { id: 'E', name: 'E', label: 'E major', face: 'happy', color: '#ffd93d', frets: [0, 2, 2, 1, 0, 0], fingers: [0, 2, 3, 1, 0, 0] },
    { id: 'A', name: 'A', label: 'A major', face: 'happy', color: '#3ddcc8', frets: [null, 0, 2, 2, 2, 0], fingers: [0, 0, 1, 2, 3, 0] }
  ];
  var chord = CHORDS[0], showNames = MG.store.get('strumNames', true) !== false;
  var strings = [], ready = null, strums = 0;

  function midiOf(s) { return chord.frets[s] === null ? null : OPEN[s] + chord.frets[s]; }
  function noteName(m) { return NAMES[m % 12]; }

  /* Sound starts after the first tap (browser rule); the guitar samples load then. */
  function sound() {
    if (!ready) ready = A.unlock().then(function () { return A.loadPlayable('guitar'); });
    return ready;
  }

  /* ---------- Drawing ---------- */
  function drawChords() {
    var box = $('#chords');
    box.replaceChildren.apply(box, CHORDS.map(function (c, i) {
      var on = c === chord;
      return el('button', {
        type: 'button', role: 'radio', class: 'chord-btn' + (c.id === 'open' ? ' is-open' : ''), 'aria-checked': String(on), 'data-chord': c.id,
        tabindex: on ? '0' : '-1', style: '--c:' + c.color, 'aria-label': c.label + (c.face === 'sad' ? ', a sad chord' : c.face === 'happy' ? ', a happy chord' : ''),
        onclick: function () { pick(c, true); }
      }, el('b', {}, c.name), c.face.length > 2 ? MG.face(c.face) : el('span', { 'aria-hidden': 'true' }, c.face), el('kbd', { 'aria-hidden': 'true' }, i + 1));
    }));
  }

  function drawStrings() {
    var box = $('#strings');
    strings = OPEN.map(function (m, s) {
      var label = el('span', { class: 'string-name' });
      var line = el('i', { class: 'line' });
      var row = el('div', { class: 'string', 'data-s': s, style: '--s:' + s }, label, line);
      box.appendChild(row);
      return { row: row, label: label, line: line };
    });
  }

  /* The finger dots on the neck, and the note each string plays now. */
  function drawChord() {
    var dots = $('#dots');
    dots.replaceChildren();
    $('#guitar').style.setProperty('--chord', chord.color);
    strings.forEach(function (st, s) {
      var m = midiOf(s), f = chord.frets[s];
      st.row.classList.toggle('is-muted', m === null);
      st.label.textContent = m === null ? '✕' : showNames ? noteName(m) : '';
      if (f) dots.appendChild(el('span', { class: 'dot', style: '--s:' + s + ';--f:' + f }, String(chord.fingers[s])));
      else if (m === null) dots.appendChild(el('span', { class: 'mute', style: '--s:' + s }, '✕'));
    });
  }

  function pick(c, say) {
    chord = c;
    drawChords();
    drawChord();
    if (say) {
      $('[data-chord="' + c.id + '"]').focus({ preventScroll: true });
      MG.say(c.id === 'open' ? 'Open strings: no fingers needed. Strum!'
        : c.label + (c.face === 'sad' ? ': a sad chord.' : ': a happy chord.') + ' Now strum!');
    }
  }

  /* ---------- Playing ---------- */
  var flyAt = 0;
  function noteFly(s, x) {
    var now = performance.now();
    if (now - flyAt < 60) return; // not too many at once
    flyAt = now;
    var m = midiOf(s);
    if (m === null) return;
    var n = el('span', { class: 'fly', style: '--s:' + s + ';left:' + x + 'px' }, showNames ? noteName(m) : '♪');
    $('#notes-fly').appendChild(n);
    setTimeout(function () { n.remove(); }, 1100);
  }

  /* One string. power: 0 to 1. */
  function pluck(s, power, when, x) {
    sound().then(function () {
      var m = midiOf(s), ctx = A.context();
      var t = Math.max(when || 0, ctx.currentTime);
      if (m === null) A.noise(1600, 0.8, t, 0.05, 0.05 * power); // a muted string: just a soft click
      else A.playPitch('guitar', m, t, 3.2, 0.25 + 0.55 * power);
    }).catch(function () { MG.say('Sound is not available here. Check that the sound is on.', 'bad'); });
    var st = strings[s];
    st.row.classList.remove('is-ringing');
    void st.row.offsetWidth;
    st.row.classList.add('is-ringing');
    noteFly(s, x == null ? $('#guitar').clientWidth * 0.62 : x);
  }

  /* All six strings, one after another: down is thick to thin. */
  function strum(up, power) {
    strums++;
    var order = up ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5];
    order.forEach(function (s, i) {
      setTimeout(function () { pluck(s, power || 0.8); }, i * 28);
    });
    if (strums === 3) MG.say('Great strumming! Try another chord.', 'good');
  }

  /* ---------- Swiping across the strings ---------- */
  var pointers = {};
  function stringY(s) {
    var r = strings[s].row.getBoundingClientRect();
    return r.top + r.height / 2;
  }
  function hitString(y) {
    for (var s = 0; s < 6; s++) if (Math.abs(stringY(s) - y) < 16) return s;
    return -1;
  }
  var area = $('#guitar');
  area.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    sound();
    try { area.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ }
    pointers[e.pointerId] = { y: e.clientY, t: performance.now() };
    var s = hitString(e.clientY);
    if (s >= 0) pluck(s, 0.65, 0, e.clientX - area.getBoundingClientRect().left);
  });
  area.addEventListener('pointermove', function (e) {
    var p = pointers[e.pointerId];
    if (!p) return;
    var y = e.clientY, now = performance.now();
    var lo = Math.min(p.y, y), hi = Math.max(p.y, y);
    // A faster swipe sounds louder.
    var speed = Math.abs(y - p.y) / Math.max(1, now - p.t);
    var power = Math.max(0.35, Math.min(1, speed / 1.6));
    var crossed = [];
    for (var s = 0; s < 6; s++) {
      var sy = stringY(s);
      if (sy > lo && sy <= hi) crossed.push(s);
    }
    if (y < p.y) crossed.reverse();
    var x = e.clientX - area.getBoundingClientRect().left;
    crossed.forEach(function (s) { pluck(s, power, 0, x); });
    if (crossed.length >= 3) { strums++; if (strums === 3) MG.say('Great strumming! Try another chord.', 'good'); }
    p.y = y;
    p.t = now;
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) {
    area.addEventListener(t, function (e) { delete pointers[e.pointerId]; });
  });

  $('#strum').addEventListener('click', function () { strum(false); });
  $('#strum-up').addEventListener('click', function () { strum(true, 0.6); });
  $('#names').addEventListener('click', function () {
    showNames = !showNames;
    MG.store.set('strumNames', showNames);
    $('#names').setAttribute('aria-pressed', String(showNames));
    drawChord();
  });
  $('#chords').addEventListener('keydown', function (e) {
    var i = CHORDS.indexOf(chord);
    var to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
    if (to === null) return;
    e.preventDefault();
    pick(CHORDS[(to + CHORDS.length) % CHORDS.length], true);
  });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= CHORDS.length) { pick(CHORDS[n - 1], true); return; }
    var onButton = e.target.closest && e.target.closest('button, a');
    if (e.key === 'ArrowDown' || (e.key === ' ' && !onButton)) { e.preventDefault(); strum(false); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); strum(true, 0.6); }
  });

  // For the tests
  MG.strum = { pick: function (id) { pick(CHORDS.filter(function (c) { return c.id === id; })[0]); }, strum: strum, chord: function () { return chord.id; }, midi: function () { return [0, 1, 2, 3, 4, 5].map(midiOf); } };

  $('#names').setAttribute('aria-pressed', String(showNames));
  drawStrings();
  pick(CHORDS[1]);
  MG.say('Pick a chord, then swipe down across the strings!');
})();
