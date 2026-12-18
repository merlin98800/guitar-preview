/* The Paint Studio: free painting with sound. The canvas is a graphic score:
   left to right is time (4 bars of 8 steps), bottom to top is pitch (12 notes of a scale).
   Every line is played by the instrument of its brush; lines above each other sound
   together. A line that stays on one note holds it; lifting the pen starts a new note.
   The same painting can be played in three moods (scales) and at three speeds, and the
   last line can be turned upside down or played backwards, as composers do. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth, ART = MG.paintArt;

  var BRUSHES = [
    { id: 'flute', name: 'Flute', face: '🪈', color: '#ff5c8a' },
    { id: 'piano', name: 'Piano', face: '🎹', color: '#4cc3ff' },
    { id: 'bell', name: 'Bells', face: '🔔', color: '#ffcf33' },
    { id: 'strings', name: 'Strings', face: '🎻', color: '#3ddc97' }
  ];
  /* Twelve rows from middle C. The same painting sounds happy, sad or magic. */
  var MOODS = [
    { id: 'happy', name: 'Happy', face: '😊', scale: [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79] },
    { id: 'sad', name: 'Sad', face: '🌙', scale: [60, 62, 63, 65, 67, 68, 70, 72, 74, 75, 77, 79] },
    { id: 'magic', name: 'Magic', face: '✨', scale: [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 86] }
  ];
  var SPEEDS = [
    { id: 'slow', name: 'Slow', face: '🐢', bpm: 72 },
    { id: 'walk', name: 'Walk', face: '🚶', bpm: 100 },
    { id: 'fast', name: 'Fast', face: '🐇', bpm: 138 }
  ];
  var STEPS = 32, ROWS = 12, LEFT = 46, RIGHT = 14, MAX_LINES = 30, MAX_SAVED = 8;

  var canvas = $('#paint'), ink = canvas.getContext('2d');
  // Phones get a taller canvas, so the rows are not too close for a finger.
  if (window.innerWidth < 600) canvas.height = 860;
  canvas.style.aspectRatio = canvas.width + ' / ' + canvas.height;
  var W = canvas.width, H = canvas.height;
  var lines = [], drawing = null;
  var brush = BRUSHES[0], mood = MOODS[0], speed = SPEEDS[1], loop = false;
  var playing = null; // { t0, step, events, token }

  /* ---------- From a painting to notes ---------- */
  function stepX(s) { return LEFT + (s + 0.5) * (W - LEFT - RIGHT) / STEPS; }
  function stepOf(x) { return Math.floor((x - LEFT) / ((W - LEFT - RIGHT) / STEPS)); }
  /* The height of a line at x: the nearest point. */
  function yAt(points, x) {
    var best = points[0];
    points.forEach(function (p) { if (Math.abs(p.x - x) < Math.abs(best.x - x)) best = p; });
    return best.y;
  }
  /* The notes of one line: [{ step, len, row }]. The same row on following steps is one held note. */
  function lineNotes(line) {
    var xs = line.points.map(function (p) { return p.x; });
    var lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs), out = [];
    for (var s = 0; s < STEPS; s++) {
      var x = stepX(s);
      if (x < lo - 1 || x > hi + 1) continue;
      var row = ART.rowOf(yAt(line.points, x), ROWS, H), last = out[out.length - 1];
      if (last && last.row === row && last.step + last.len === s) last.len++;
      else out.push({ step: s, len: 1, row: row });
    }
    return out;
  }
  function allNotes() {
    var out = [];
    lines.forEach(function (line, i) { lineNotes(line).forEach(function (n) { out.push({ step: n.step, len: n.len, row: n.row, inst: line.inst, line: i }); }); });
    return out.sort(function (a, b) { return a.step - b.step; });
  }

  /* ---------- Drawing ---------- */
  function brushColor(id) { return BRUSHES.filter(function (b) { return b.id === id; })[0].color; }
  function redraw(at) {
    // The studio has many notes side by side, so its beads grow less on a phone.
    ART.fitTo(canvas, 1.7);
    ink.clearRect(0, 0, W, H);
    ART.ladder(ink, W, H, mood.scale);
    // The beats: a faint line on every beat, a stronger one on every bar.
    ink.save();
    for (var s = 0; s <= STEPS; s += 2) {
      var x = LEFT + s * (W - LEFT - RIGHT) / STEPS;
      ink.strokeStyle = s % 8 === 0 ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.12)';
      ink.lineWidth = s % 8 === 0 ? 3 : 1.5;
      ink.beginPath();
      ink.moveTo(x, 0);
      ink.lineTo(x, H);
      ink.stroke();
    }
    ink.restore();
    lines.forEach(function (line) { ART.line(ink, line.points, W, brushColor(line.inst), 12); });
    if (drawing) ART.line(ink, drawing.points, W, brushColor(drawing.inst), 12);
    // Beads where the notes start; the ones sounding now shine.
    var beads = [], active = [];
    allNotes().forEach(function (n) {
      var on = at !== undefined && at >= n.step && at < n.step + n.len;
      beads.push({ x: stepX(n.step), y: ART.rowY(n.row, ROWS, H), midi: mood.scale[n.row], label: ART.name(mood.scale[n.row]), on: on });
    });
    beads.forEach(function (b) { if (!b.on) ART.beads(ink, [b], -1, H); else active.push(b); });
    active.forEach(function (b) { ART.beads(ink, [b], 0, H); });
    if (at !== undefined) ART.playhead(ink, LEFT + at * (W - LEFT - RIGHT) / STEPS, H);
  }

  function point(e) {
    var box = canvas.getBoundingClientRect();
    return { x: Math.round((e.clientX - box.left) * W / box.width), y: Math.round((e.clientY - box.top) * H / box.height) };
  }
  function sound(inst, midi, when, dur, gain) {
    if (inst === 'piano') return A.playPitch('piano', midi, when, dur, gain);
    return S.play(inst, midi, when, dur, gain);
  }

  canvas.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    A.unlock().catch(function () {});
    if (lines.length >= MAX_LINES) { MG.say('The canvas is full! Press Undo or Clean to paint more.'); return; }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not a real pointer */ }
    stop();
    var p = point(e);
    drawing = { inst: brush.id, points: [p] };
    $('#paint-hint').hidden = true;
    sound(brush.id, mood.scale[ART.rowOf(p.y, ROWS, H)], 0, 0.25, 0.35);
    redraw();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drawing) return;
    var p = point(e), last = drawing.points[drawing.points.length - 1];
    if (Math.abs(p.x - last.x) + Math.abs(p.y - last.y) < 4) return;
    drawing.points.push(p);
    var row = ART.rowOf(p.y, ROWS, H);
    if (row !== ART.rowOf(last.y, ROWS, H)) sound(brush.id, mood.scale[row], 0, 0.14, 0.25);
    redraw();
  });
  function lift() {
    if (!drawing) return;
    var line = drawing, xs = line.points.map(function (p) { return p.x; });
    drawing = null;
    // A tap paints one note: a short dash on its step.
    if (Math.max.apply(null, xs) - Math.min.apply(null, xs) < (W - LEFT - RIGHT) / STEPS) {
      var p = line.points[0], s = Math.max(0, Math.min(STEPS - 1, stepOf(p.x))), half = (W - LEFT - RIGHT) / STEPS * 0.35;
      line.points = [{ x: Math.round(stepX(s) - half), y: p.y }, { x: Math.round(stepX(s) + half), y: p.y }];
    }
    // Keep the line light: about one point every 6 pixels.
    line.points = line.points.filter(function (pt, i, all) { return i === 0 || i === all.length - 1 || Math.abs(pt.x - all[i - 1].x) + Math.abs(pt.y - all[i - 1].y) >= 6 || i % 2 === 0; });
    if (!lineNotes(line).length) { redraw(); return; }
    lines.push(line);
    redraw();
    if (lines.length === 1) MG.say('Lovely! Press Play to hear your painting. Lines above each other play together.');
  }
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);

  /* ---------- Playing ---------- */
  function stepSecs() { return 60 / speed.bpm / 2; }
  function play() {
    if (!lines.length) { MG.say('Paint a line first! Then press Play.'); return; }
    A.unlock().then(function () {
      stop();
      var c = A.context(), t0 = c.currentTime + 0.1, st = stepSecs(), notes = allNotes(), token = {};
      notes.forEach(function (n) {
        var gain = n.inst === 'bell' ? 0.55 : n.inst === 'strings' ? 0.6 : 0.7;
        sound(n.inst, mood.scale[n.row], t0 + n.step * st, Math.max(st * 0.9, n.len * st - 0.03), gain);
      });
      playing = { t0: t0, token: token };
      setPlayButton(true);
      var end = Math.max.apply(null, notes.map(function (n) { return n.step + n.len; }));
      (function frame() {
        if (!playing || playing.token !== token) return;
        var at = (c.currentTime - t0) / st;
        if (at >= end + 0.5) {
          playing = null;
          if (loop) { play(); return; }
          setPlayButton(false);
          redraw();
          return;
        }
        redraw(Math.max(0, at));
        requestAnimationFrame(frame);
      })();
    }).catch(function () { MG.say('This browser could not start the sound. Tap Play again.'); });
  }
  function stop() {
    if (!playing) return;
    playing = null;
    A.stopAll();
    setPlayButton(false);
    redraw();
  }
  function setPlayButton(on) {
    $('#play').replaceChildren(el('span', { 'aria-hidden': 'true' }, on ? '⏹ ' : '▶ '), on ? 'Stop' : 'Play');
    $('#play').classList.toggle('is-on', on);
  }

  /* ---------- Changing lines ---------- */
  function last() { return lines[lines.length - 1]; }
  /* Upside down: mirrored around the line's first note, so it starts on the same note. */
  function flip(line) {
    var y0 = line.points[0].y;
    line.points = line.points.map(function (p) { return { x: p.x, y: Math.max(0, Math.min(H, 2 * y0 - p.y)) }; });
  }
  /* Backwards: the same notes from the end to the start, in the same place. */
  function reverse(line) {
    var xs = line.points.map(function (p) { return p.x; }), lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
    line.points = line.points.map(function (p) { return { x: lo + hi - p.x, y: p.y }; }).reverse();
  }

  /* ---------- Example paintings ---------- */
  /* A tune as short dashes, one per note: [row, steps] pairs; row null is a rest. */
  function dashes(inst, tune, from) {
    var s = from || 0, out = [];
    tune.forEach(function (n) {
      if (n[0] !== null) {
        var y = ART.rowY(n[0], ROWS, H), a = stepX(s) - 8, b = stepX(s + n[1] - 1) + 8;
        out.push({ inst: inst, points: [{ x: Math.round(a), y: Math.round(y) }, { x: Math.round(b), y: Math.round(y) }] });
      }
      s += n[1];
    });
    return out;
  }
  /* A smooth line through rows at steps: [[step, row], ...]. */
  function curve(inst, path) {
    var pts = [];
    for (var i = 0; i < path.length - 1; i++) {
      for (var k = 0; k < 8; k++) {
        var f = k / 8, s = path[i][0] + (path[i + 1][0] - path[i][0]) * f, r = path[i][1] + (path[i + 1][1] - path[i][1]) * f;
        pts.push({ x: Math.round(stepX(s)), y: Math.round(ART.rowY(r, ROWS, H)) });
      }
    }
    var e = path[path.length - 1];
    pts.push({ x: Math.round(stepX(e[0])), y: Math.round(ART.rowY(e[1], ROWS, H)) });
    return { inst: inst, points: pts };
  }
  var EXAMPLES = [
    { id: 'twinkle', name: 'Twinkle', face: '⭐', mood: 'happy', speed: 'walk', make: function () {
      // Twinkle, twinkle, little star (traditional), as dashes: C C G G A A G, F F E E D D C.
      return dashes('piano', [[0, 2], [0, 2], [4, 2], [4, 2], [5, 2], [5, 2], [4, 4], [3, 2], [3, 2], [2, 2], [2, 2], [1, 2], [1, 2], [0, 4]]);
    } },
    { id: 'rainbow', name: 'Rainbow', face: '🌈', mood: 'magic', speed: 'walk', make: function () {
      return [curve('bell', [[0, 1], [8, 7], [15, 11], [23, 7], [31, 1]]), curve('strings', [[0, 0], [15, 4], [31, 0]])];
    } },
    { id: 'waves', name: 'Ocean waves', face: '🌊', mood: 'sad', speed: 'slow', make: function () {
      return [curve('flute', [[0, 5], [4, 9], [8, 5], [12, 9], [16, 5], [20, 9], [24, 5], [28, 9], [31, 7]]),
        curve('strings', [[0, 0], [15, 2], [16, 3], [31, 0]])];
    } },
    { id: 'stairs', name: 'Stairs', face: '🪜', mood: 'happy', speed: 'fast', make: function () {
      var up = [], s;
      for (s = 0; s < 8; s++) up.push([s, 2]);
      for (s = 7; s >= 0; s--) up.push([s, 2]);
      return dashes('flute', up);
    } }
  ];

  /* ---------- Saving ---------- */
  function saved() { var list = MG.store.get('paintings', []); return Array.isArray(list) ? list : []; }
  function snapshot() {
    return { w: W, h: H, lines: lines.map(function (l) { return { inst: l.inst, points: l.points.map(function (p) { return [p.x, p.y]; }) }; }), mood: mood.id, speed: speed.id, at: Date.now() };
  }
  function load(p) {
    stop();
    lines = (p.lines || []).filter(function (l) { return BRUSHES.some(function (b) { return b.id === l.inst; }) && Array.isArray(l.points) && l.points.length > 1; })
      // A painting saved on a screen of another shape is stretched to this canvas.
      .map(function (l) { return { inst: l.inst, points: l.points.map(function (q) { return { x: Math.round(q[0] * W / (p.w || 960)), y: Math.round(q[1] * H / (p.h || 420)) }; }) }; });
    mood = MOODS.filter(function (m) { return m.id === p.mood; })[0] || mood;
    speed = SPEEDS.filter(function (s) { return s.id === p.speed; })[0] || speed;
    drawChoices();
    $('#paint-hint').hidden = !!lines.length;
    redraw();
  }
  /* A small picture of a saved painting. */
  function thumb(p) {
    var pw = p.w || 960, ph = p.h || 420;
    var svg = '<svg viewBox="0 0 ' + pw + ' ' + ph + '" aria-hidden="true"><rect width="' + pw + '" height="' + ph + '" rx="30" fill="#13507a"/>';
    (p.lines || []).forEach(function (l) {
      svg += '<polyline points="' + l.points.map(function (q) { return q[0] + ',' + q[1]; }).join(' ') + '" fill="none" stroke="' + brushColor(l.inst) +
        '" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    return svg + '</svg>';
  }
  function drawGallery() {
    var list = saved(), box = $('#gallery');
    box.replaceChildren.apply(box, list.map(function (p, i) {
      var open = el('button', { type: 'button', class: 'gallery-open', 'aria-label': 'Open painting ' + (i + 1), onclick: function () { load(p); MG.say('Here is your painting. Press Play!'); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
      open.innerHTML = thumb(p);
      return el('li', {}, open,
        el('button', { type: 'button', class: 'gallery-delete', 'aria-label': 'Delete painting ' + (i + 1), onclick: function () {
          var all = saved();
          all.splice(i, 1);
          MG.store.set('paintings', all);
          drawGallery();
        } }, '✕'));
    }));
    $('#gallery-empty').hidden = list.length > 0;
  }

  /* ---------- The buttons ---------- */
  function radios(box, list, isOn, pick) {
    $(box).replaceChildren.apply($(box), list.map(function (x) {
      var on = isOn(x);
      return el('button', { type: 'button', role: 'radio', class: 'song-btn studio-choice', 'aria-checked': String(on), 'data-id': x.id,
        style: x.color ? '--brush:' + x.color : null, onclick: function () { pick(x); drawChoices(); } },
        el('span', { 'aria-hidden': 'true' }, x.face), x.name);
    }));
  }
  function drawChoices() {
    radios('#brushes', BRUSHES, function (b) { return b === brush; }, function (b) {
      brush = b;
      A.unlock().then(function () { sound(b.id, 67, 0, 0.4, 0.5); }).catch(function () {});
    });
    radios('#moods', MOODS, function (m) { return m === mood; }, function (m) {
      mood = m;
      redraw();
      MG.say(m.id === 'happy' ? 'Happy: the major scale.' : m.id === 'sad' ? 'Sad: the minor scale. The same painting sounds different!' : 'Magic: five notes that always sound good together.');
    });
    radios('#speeds', SPEEDS, function (s) { return s === speed; }, function (s) { speed = s; });
  }

  $('#play').addEventListener('click', function () { if (playing) stop(); else play(); });
  $('#undo').addEventListener('click', function () { stop(); lines.pop(); redraw(); $('#paint-hint').hidden = !!lines.length; });
  $('#clean').addEventListener('click', function () { stop(); lines = []; redraw(); $('#paint-hint').hidden = false; });
  $('#flip').addEventListener('click', function () {
    if (!last()) { MG.say('Paint a line first!'); return; }
    stop();
    flip(last());
    redraw();
    MG.say('Upside down! Where your line went up, it goes down now.');
  });
  $('#reverse').addEventListener('click', function () {
    if (!last()) { MG.say('Paint a line first!'); return; }
    stop();
    reverse(last());
    redraw();
    MG.say('Backwards! Your last line plays from the end to the start.');
  });
  $('#loop').addEventListener('click', function () {
    loop = !loop;
    $('#loop').setAttribute('aria-pressed', String(loop));
  });
  $('#save').addEventListener('click', function () {
    if (!lines.length) { MG.say('Paint something first, then save it!'); return; }
    var all = saved();
    all.unshift(snapshot());
    MG.store.set('paintings', all.slice(0, MAX_SAVED));
    drawGallery();
    MG.say('Saved! Your painting is in your gallery.', 'good');
    MG.fx.burst($('#save'), '#ffcf33', 20);
  });
  $('#examples').replaceChildren.apply($('#examples'), EXAMPLES.map(function (x) {
    return el('button', { type: 'button', class: 'song-btn studio-example', 'data-example': x.id, onclick: function () {
      load({ lines: [], mood: x.mood, speed: x.speed });
      lines = x.make();
      $('#paint-hint').hidden = true;
      redraw();
      play();
    } }, el('span', { 'aria-hidden': 'true' }, x.face), x.name);
  }));

  A.loadPlayable && document.addEventListener('pointerdown', function once() {
    document.removeEventListener('pointerdown', once);
    A.unlock().then(function () { A.loadPlayable('piano'); }).catch(function () {});
  });
  drawChoices();
  drawGallery();
  redraw();
  $('#paint-hint').hidden = false;
  MG.say('Paint music! Choose a brush, then draw from left to right.');

  MG.studio = { lines: function () { return lines; }, notes: allNotes, lineNotes: lineNotes, flip: flip, reverse: reverse, EXAMPLES: EXAMPLES, MOODS: MOODS,
    STEPS: STEPS, playing: function () { return !!playing; }, mood: function () { return mood.id; } };
})();
