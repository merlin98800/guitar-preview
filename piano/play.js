/* Play the Piano: free play, or follow the glowing keys to play a song.
   Each note has its own colour (C red, D orange, E yellow …), the same in every octave.
   Slide a finger along the keys to glide. Several fingers can play at once. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, A = MG.audio;

  var LETTERS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  var SOLFA = { 0: 'Do', 2: 'Re', 4: 'Mi', 5: 'Fa', 7: 'Sol', 9: 'La', 11: 'Ti' };
  var COLORS = { 0: '#ff5c5c', 2: '#ff9f43', 4: '#ffd93d', 5: '#6bd66b', 7: '#3ddcc8', 9: '#4c9bff', 11: '#b37bff' };
  var WHITE = [0, 2, 4, 5, 7, 9, 11];
  var C4 = 60;
  /* Children's songs that are free to use (traditional). The notes, from middle C (60). */
  var SONGS = [
    { id: 'free', name: 'Free play', face: '🎨' },
    { id: 'buns', name: 'Hot Cross Buns', face: '🥯', notes: [64, 62, 60, 64, 62, 60, 60, 60, 60, 60, 62, 62, 62, 62, 64, 62, 60] },
    { id: 'twinkle', name: 'Twinkle, Twinkle, Little Star', face: '⭐', notes: [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60] },
    { id: 'mary', name: 'Mary Had a Little Lamb', face: '🐑', notes: [64, 62, 60, 62, 64, 64, 64, 62, 62, 62, 64, 67, 67, 64, 62, 60, 62, 64, 64, 64, 64, 62, 62, 64, 62, 60] },
    { id: 'row', name: 'Row, Row, Row Your Boat', face: '🚣', notes: [60, 60, 60, 62, 64, 64, 62, 64, 65, 67, 72, 72, 72, 67, 67, 67, 64, 64, 64, 60, 60, 60, 67, 65, 64, 62, 60] },
    { id: 'joy', name: 'Ode to Joy', face: '🎉', notes: [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62, 64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 62, 60, 60] }
  ];
  var NAME_MODES = ['letters', 'solfa', 'none'], NAME_LABELS = { letters: 'ABC', solfa: 'Do Re Mi', none: 'No names' };
  var names = MG.store.get('pianoNames', 'letters');
  if (NAME_MODES.indexOf(names) < 0) names = 'letters';
  var low = C4, whites = 15, song = SONGS[0], at = 0, keys = {}, ready = null, demo = 0;

  function sound() {
    if (!ready) ready = A.unlock().then(function () { return A.loadPlayable('piano'); });
    return ready;
  }
  function label(m) {
    var pc = m % 12;
    if (names === 'none') return '';
    if (names === 'solfa') return SOLFA[pc] || '';
    return WHITE.indexOf(pc) >= 0 ? LETTERS[pc] : '';
  }

  /* ---------- The keyboard ---------- */
  /* Two octaves on wide screens, one on phones (with buttons for higher and lower notes). */
  function fit() {
    var want = $('.piano-wrap').clientWidth < 600 ? 8 : 15;
    if (want === whites && $('#keys').children.length) return;
    whites = want;
    if (whites === 15) low = C4;
    drawKeys();
  }
  function drawKeys() {
    var box = $('#keys');
    keys = {};
    var list = [], m = low, w = 0;
    while (w < whites) {
      var pc = m % 12, white = WHITE.indexOf(pc) >= 0;
      if (white) w++;
      list.push({ m: m, white: white, at: w });
      m++;
    }
    box.style.setProperty('--whites', whites);
    box.replaceChildren.apply(box, list.map(function (k) {
      var key = el('button', {
        type: 'button', tabindex: '-1', class: 'key ' + (k.white ? 'white' : 'black'), 'data-midi': k.m,
        style: (k.white ? '--x:' + (k.at - 1) : '--x:' + k.at) + (COLORS[k.m % 12] ? ';--c:' + COLORS[k.m % 12] : ''),
        'aria-label': LETTERS[k.m % 12] + (Math.floor(k.m / 12) - 1)
      }, el('span', { class: 'key-name' }, label(k.m)));
      keys[k.m] = key;
      return key;
    }));
    $('#lower').hidden = $('#higher').hidden = whites === 15;
    $('#lower').disabled = low <= 48;
    $('#higher').disabled = low >= 72;
    showNext();
  }

  /* ---------- Playing ---------- */
  function press(m, quiet) {
    var key = keys[m];
    sound().then(function () { A.playPitch('piano', m, 0, 1.8, 0.85); })
      .catch(function () { MG.say('Sound is not available here. Check that the sound is on.', 'bad'); });
    if (key) {
      key.classList.add('is-down');
      bubble(key, m);
    }
    if (!quiet) follow(m);
  }
  function release(m) { if (keys[m]) keys[m].classList.remove('is-down'); }

  function bubble(key, m) {
    var r = key.getBoundingClientRect(), box = $('#keys').getBoundingClientRect();
    var b = el('span', { class: 'note-bubble', style: '--c:' + (COLORS[m % 12] || '#2b1a4f') + ';left:' + (r.left - box.left + r.width / 2) + 'px' }, label(m) || '♪');
    $('#keys').appendChild(b);
    setTimeout(function () { b.remove(); }, 1000);
  }

  /* ---------- Songs ---------- */
  function drawSongs() {
    var box = $('#songs');
    box.replaceChildren.apply(box, SONGS.map(function (s) {
      var on = s === song;
      return el('button', {
        type: 'button', role: 'radio', class: 'song-btn', 'aria-checked': String(on), 'data-song': s.id, tabindex: on ? '0' : '-1',
        onclick: function () { choose(s); }
      }, el('span', { 'aria-hidden': 'true' }, s.face), el('b', {}, s.name));
    }));
  }
  function choose(s) {
    song = s;
    at = 0;
    demo++;
    drawSongs();
    if (s.notes && low !== C4) { low = C4; drawKeys(); }
    $('#listen').hidden = !s.notes;
    $('#restart').hidden = true;
    showNext();
    MG.say(s.notes ? 'Follow the glowing keys to play ' + s.name + '!' : 'Play anything you like. Slide your finger for a glide!');
  }
  function showNext() {
    Object.keys(keys).forEach(function (m) { keys[m].classList.remove('is-next'); });
    var line = $('#song-line');
    if (!song.notes) { line.replaceChildren(); line.hidden = true; return; }
    line.hidden = false;
    // The notes still to play, as coloured dots: the next one is big.
    var dots = song.notes.map(function (m, i) {
      return el('i', { class: i < at ? 'is-done' : i === at ? 'is-now' : '', style: '--c:' + COLORS[m % 12] }, i === at ? label(m) : '');
    });
    line.replaceChildren.apply(line, dots);
    var now = line.querySelector('.is-now');
    if (now) line.scrollLeft = now.offsetLeft - line.clientWidth / 2;
    if (at < song.notes.length && keys[song.notes[at]]) keys[song.notes[at]].classList.add('is-next');
  }
  function follow(m) {
    if (!song.notes || at >= song.notes.length) return;
    if (m !== song.notes[at]) return; // any other key just plays: no mistakes in free play
    at++;
    if (MG.fx && keys[m]) MG.fx.burst(keys[m], COLORS[m % 12], 12);
    if (at === song.notes.length) {
      showNext();
      $('#restart').hidden = false;
      MG.say('You played ' + song.name + '!', 'good');
      MG.voice.speak('You played ' + song.name + '!');
      if (MG.fx) MG.fx.confetti();
      return;
    }
    showNext();
  }
  /* Plays the song, lighting each key, so it can be heard before playing it. */
  function listen() {
    var run = ++demo;
    if (!song.notes) return;
    sound().then(function () {
      song.notes.forEach(function (m, i) {
        setTimeout(function () {
          if (run !== demo) return;
          press(m, true);
          setTimeout(function () { release(m); }, 300);
          if (i === song.notes.length - 1) setTimeout(function () { if (run === demo) MG.say('Your turn! Follow the glowing keys.'); }, 600);
        }, i * 450);
      });
    });
  }

  /* ---------- Fingers and mice: press, slide to glide ---------- */
  var held = {}; // pointer id -> midi
  function keyAt(x, y) {
    var t = document.elementFromPoint(x, y);
    var key = t && t.closest && t.closest('.key');
    return key ? +key.getAttribute('data-midi') : null;
  }
  var box = $('#keys');
  box.addEventListener('pointerdown', function (e) {
    var m = keyAt(e.clientX, e.clientY);
    if (m === null) return;
    e.preventDefault();
    try { box.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ }
    held[e.pointerId] = m;
    press(m);
  });
  box.addEventListener('pointermove', function (e) {
    if (!(e.pointerId in held)) return;
    var m = keyAt(e.clientX, e.clientY);
    if (m === held[e.pointerId]) return;
    if (held[e.pointerId] !== null) release(held[e.pointerId]);
    held[e.pointerId] = m;
    if (m !== null) press(m);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) {
    box.addEventListener(t, function (e) {
      if (!(e.pointerId in held)) return;
      if (held[e.pointerId] !== null) release(held[e.pointerId]);
      delete held[e.pointerId];
    });
  });

  /* A computer keyboard plays the notes from middle C: A S D F G H J K L for the white keys. */
  var KEYMAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16 };
  var down = {};
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    var k = e.key.toLowerCase();
    if (!(k in KEYMAP)) return;
    var m = (whites === 15 ? C4 : low) + KEYMAP[k];
    down[k] = m;
    press(m);
  });
  document.addEventListener('keyup', function (e) {
    var k = e.key.toLowerCase();
    if (k in down) { release(down[k]); delete down[k]; }
  });

  $('#lower').addEventListener('click', function () { low = Math.max(48, low - 12); drawKeys(); });
  $('#higher').addEventListener('click', function () { low = Math.min(72, low + 12); drawKeys(); });
  $('#listen').addEventListener('click', function () { listen(); });
  $('#restart').addEventListener('click', function () { choose(song); });
  $('#names').addEventListener('click', function () {
    names = NAME_MODES[(NAME_MODES.indexOf(names) + 1) % NAME_MODES.length];
    MG.store.set('pianoNames', names);
    $('#names').textContent = NAME_LABELS[names];
    drawKeys();
  });
  $('#songs').addEventListener('keydown', function (e) {
    var i = SONGS.indexOf(song);
    var to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
    if (to === null) return;
    e.preventDefault();
    choose(SONGS[(to + SONGS.length) % SONGS.length]);
    $('[data-song="' + song.id + '"]').focus();
  });
  MG.onWidthChange($('.piano-wrap'), fit);

  // For the tests
  MG.piano = {
    press: function (m) { press(m); release(m); }, choose: function (id) { choose(SONGS.filter(function (s) { return s.id === id; })[0]); },
    song: function () { return { id: song.id, at: at, notes: song.notes || [] }; }, songs: SONGS
  };

  $('#names').textContent = NAME_LABELS[names];
  drawSongs();
  fit();
  choose(SONGS[0]);
})();
