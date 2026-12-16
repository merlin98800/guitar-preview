/* Melody Painter: the shape of a melody. Draw a line from left to right and it plays:
   higher on the page is a higher note. In the puzzles, hear a tune and find its shape:
   up or down, a hill or a valley, small steps or big leaps. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth;

  /* The C major scale from middle C, one row of the canvas for each note. */
  var SCALE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79];
  var TOP = SCALE.length - 1;
  var SHAPES = {
    up: { name: 'Going up', notes: [2, 3, 4, 5, 6] },
    down: { name: 'Going down', notes: [7, 6, 5, 4, 3] },
    same: { name: 'Staying the same', notes: [5, 5, 5, 5, 5] },
    hill: { name: 'A hill: up, then down', notes: [2, 4, 6, 4, 2] },
    valley: { name: 'A valley: down, then up', notes: [8, 6, 4, 6, 8] },
    'step-up': { name: 'Small steps up', notes: [3, 4, 5, 6, 7] },
    'leap-up': { name: 'Big leaps up', notes: [0, 3, 6, 9, 11] },
    'step-down': { name: 'Small steps down', notes: [8, 7, 6, 5, 4] },
    'leap-down': { name: 'Big leaps down', notes: [11, 8, 5, 2, 0] },
    zigzag: { name: 'Zigzag', notes: [3, 6, 3, 6, 3] }
  };
  /* kind: paint (free, with a goal), pick (choose the shape), draw (draw what you hear).
     prompts: the goals of free painting. */
  var LEVELS = {
    paint: { kind: 'paint', rounds: 3, prompts: ['up', 'down', 'hill'] },
    updown: { kind: 'pick', shapes: ['up', 'down', 'same'], rounds: 8 },
    shapes: { kind: 'pick', shapes: ['up', 'down', 'hill', 'valley'], rounds: 8 },
    steps: { kind: 'pick', shapes: ['step-up', 'leap-up', 'step-down', 'leap-down'], rounds: 8 },
    draw: { kind: 'draw', shapes: ['up', 'down', 'hill', 'valley', 'zigzag'], rounds: 6 },
    master: { kind: 'pick', random: 7, rounds: 8 }
  };

  /* Moves between notes: 1 up, -1 down, 0 the same. */
  function moves(notes) {
    var out = [];
    for (var i = 1; i < notes.length; i++) out.push(Math.sign(notes[i] - notes[i - 1]));
    return out;
  }
  /* A random tune of n notes with mixed steps, leaps and repeats; and three others that differ. */
  function randomTune(n) {
    var notes = [4 + Math.floor(Math.random() * 4)];
    while (notes.length < n) {
      var last = notes[notes.length - 1], m = MG.pick([-3, -2, -1, 0, 1, 2, 3]);
      notes.push(Math.max(0, Math.min(TOP, last + m)));
    }
    return notes;
  }
  function samePath(a, b) { return moves(a).join() === moves(b).join(); }
  /* The notes a drawing plays: n points across its width; higher on the canvas is higher. */
  function sample(points, n, height) {
    if (points.length < 2) return [];
    var xs = points.map(function (p) { return p.x; });
    var lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs), out = [];
    for (var k = 0; k < n; k++) {
      var x = lo + (hi - lo) * k / (n - 1), best = points[0];
      points.forEach(function (p) { if (Math.abs(p.x - x) < Math.abs(best.x - x)) best = p; });
      out.push(Math.max(0, Math.min(TOP, Math.round((1 - best.y / height) * TOP))));
    }
    return out;
  }
  /* Does a drawing follow a shape? Most of its moves must go the same way. */
  function follows(drawn, notes) {
    var a = moves(drawn), b = moves(notes), same = 0;
    b.forEach(function (m, i) { if (a[i] === m) same++; });
    return same >= b.length - 1 && a.length === b.length;
  }
  /* Free painting: does the drawing do what the prompt asked? */
  function fits(prompt, drawn) {
    var first = drawn[0], last = drawn[drawn.length - 1], top = Math.max.apply(null, drawn), mid = drawn.indexOf(top);
    if (prompt === 'up') return last > first + 1;
    if (prompt === 'down') return last < first - 1;
    return mid > 0 && mid < drawn.length - 1 && top > first && top > last;
  }
  function makeRound(levelId, n) {
    var L = LEVELS[levelId], r = { kind: L.kind };
    if (L.kind === 'paint') { r.prompt = L.prompts[n % L.prompts.length]; return r; }
    if (L.random) {
      r.notes = randomTune(L.random);
      var list = [r.notes];
      while (list.length < 4) {
        var other = randomTune(L.random);
        other[0] = r.notes[0];
        if (list.every(function (t) { return !samePath(t, other); })) list.push(other);
      }
      r.choices = MG.shuffle(list.map(function (t, i) { return { id: 'tune' + i, notes: t }; }));
      r.answer = 'tune0';
      return r;
    }
    r.answer = L.shapes[Math.floor(Math.random() * L.shapes.length)];
    r.notes = SHAPES[r.answer].notes.slice();
    // A little different each time: the same shape, a bit higher or lower.
    var shift = MG.pick([-1, 0, 1]);
    if (r.notes.every(function (x) { return x + shift >= 0 && x + shift <= TOP; })) r.notes = r.notes.map(function (x) { return x + shift; });
    r.choices = (L.kind === 'pick' ? L.shapes : []).map(function (id) { return { id: id, notes: SHAPES[id].notes }; });
    return r;
  }
  MG.painter = { SCALE: SCALE, SHAPES: SHAPES, LEVELS: LEVELS, moves: moves, sample: sample, follows: follows, fits: fits, randomTune: randomTune, makeRound: makeRound };

  var level = null, round = null, played = 0, slips = 0;
  MG.painter.current = function () { return round; };
  var canvas = $('#paint'), ink = canvas.getContext('2d'), stroke = [], drawing = false;

  /* A little picture of a shape, for the answer buttons. */
  function shapeSvg(notes) {
    var w = 120, h = 70, pts = notes.map(function (n, i) { return [10 + i * (w - 20) / (notes.length - 1), h - 8 - n * (h - 16) / TOP]; });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><polyline points="' + pts.map(function (p) { return p.join(','); }).join(' ') +
      '" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
      pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="currentColor"/>'; }).join('') + '</svg>';
  }

  /* Plays notes; for a drawing, a dot runs along the line. */
  function play(notes, dots) {
    if (!A.context()) return 0;
    A.stopAll();
    var t0 = A.context().currentTime + 0.12, gap = 0.42, r = round;
    notes.forEach(function (n, i) {
      S.play('flute', SCALE[n], t0 + i * gap, gap * 0.9, 0.7);
      if (dots) MG.arcade.later(function () { if (round === r) redraw(dots[i]); }, Math.round((i * gap + 0.12) * 1000));
    });
    if (dots) MG.arcade.later(function () { if (round === r) redraw(null); }, Math.round((notes.length * gap + 0.2) * 1000));
    return notes.length * gap;
  }
  function redraw(dot) {
    var W = canvas.width, H = canvas.height;
    ink.clearRect(0, 0, W, H);
    // The rows of the scale, faintly.
    ink.strokeStyle = 'rgba(255,255,255,.14)';
    ink.lineWidth = 2;
    for (var k = 0; k <= TOP; k++) { var y = H - k * H / TOP; ink.beginPath(); ink.moveTo(0, y); ink.lineTo(W, y); ink.stroke(); }
    if (stroke.length > 1) {
      var grad = ink.createLinearGradient(0, 0, W, 0);
      ['#ff5c8a', '#ffcf33', '#3ddc97', '#4cc3ff', '#c79bff'].forEach(function (c, i) { grad.addColorStop(i / 4, c); });
      ink.strokeStyle = grad;
      ink.lineWidth = 14;
      ink.lineCap = 'round';
      ink.lineJoin = 'round';
      ink.beginPath();
      stroke.forEach(function (p, i) { if (i) ink.lineTo(p.x, p.y); else ink.moveTo(p.x, p.y); });
      ink.stroke();
    }
    if (dot) {
      ink.fillStyle = '#fff';
      ink.beginPath();
      ink.arc(dot.x, dot.y, 18, 0, Math.PI * 2);
      ink.fill();
    }
  }
  function canvasPoint(e) {
    var box = canvas.getBoundingClientRect();
    return { x: (e.clientX - box.left) * canvas.width / box.width, y: (e.clientY - box.top) * canvas.height / box.height };
  }
  /* The notes of the drawing, and where each note sits on the line. */
  function drawnNotes(n) {
    var notes = sample(stroke, n, canvas.height);
    var xs = stroke.map(function (p) { return p.x; }), lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
    var dots = notes.map(function (note, k) { return { x: lo + (hi - lo) * k / (n - 1), y: canvas.height - note * canvas.height / TOP }; });
    return { notes: notes, dots: dots, wide: hi - lo };
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (!round || round.done || round.kind === 'pick') return;
    e.preventDefault();
    A.unlock().catch(function () {});
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not a real pointer */ }
    drawing = true;
    stroke = [canvasPoint(e)];
    $('#paint-hint').hidden = true;
    redraw(null);
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drawing) return;
    var p = canvasPoint(e), last = stroke[stroke.length - 1];
    if (Math.abs(p.x - last.x) + Math.abs(p.y - last.y) < 4) return;
    stroke.push(p);
    // Each new row the line reaches gives a little sound, so drawing is already music.
    var row = Math.round((1 - p.y / canvas.height) * TOP), was = Math.round((1 - last.y / canvas.height) * TOP);
    if (row !== was && row >= 0 && row <= TOP) S.play('flute', SCALE[row], 0, 0.12, 0.25);
    redraw(null);
  });
  function lift() {
    if (!drawing) return;
    drawing = false;
    var d = drawnNotes(round && round.kind === 'draw' ? round.notes.length : 6);
    if (d.wide < canvas.width * 0.3) { MG.say('Draw a longer line, from the left side to the right side!'); return; }
    if (round.kind === 'paint') painted(d);
    else { $('#check').hidden = false; play(d.notes, d.dots); }
  }
  canvas.addEventListener('pointerup', lift);
  canvas.addEventListener('pointercancel', lift);

  function painted(d) {
    var r = round, n = Math.max(4, Math.min(10, Math.round(d.wide / 80))), dd = drawnNotes(n);
    var secs = play(dd.notes, dd.dots);
    var good = fits(r.prompt, dd.notes);
    MG.arcade.later(function () {
      if (round !== r || r.done) return;
      if (!good) {
        slips++;
        MG.say('Hmm, that does not go ' + (r.prompt === 'hill' ? 'up and then down like a hill' : r.prompt) + '. Try again!', 'bad');
        return;
      }
      r.done = true;
      played++;
      A.feedback(true);
      MG.say(r.prompt === 'up' ? 'Your line went up, so the notes went higher!' : r.prompt === 'down' ? 'Your line went down, so the notes went lower!' : 'Up and down: a melody hill!', 'good');
      MG.arcade.heard('You painted ' + SHAPES[r.prompt].name.toLowerCase(), true, function () { play(dd.notes, null); });
      stats();
      MG.arcade.later(function () { if (round === r) next(); }, 1800);
    }, Math.round(secs * 1000) + 200);
  }

  function stats() {
    var n = LEVELS[level.id].rounds;
    MG.arcade.stats({ Tune: Math.min(played + 1, n) + '/' + n, Oops: slips });
    MG.arcade.progress(played, n, 'Tune ' + Math.min(played + 1, n) + ' of ' + n);
  }

  function newRound() {
    var L = LEVELS[level.id];
    round = makeRound(level.id, played);
    var r = round;
    stroke = [];
    redraw(null);
    $('#paint-hint').hidden = r.kind === 'pick';
    $('#canvas-box').classList.toggle('is-quiz', r.kind === 'pick');
    $('#check').hidden = true;
    $('#wipe').hidden = r.kind === 'pick';
    $('#listen').hidden = r.kind === 'paint';
    $('#picks').hidden = r.kind !== 'pick';
    if (r.kind === 'pick') {
      $('#picks').replaceChildren.apply($('#picks'), r.choices.map(function (c, i) {
        var b = el('button', { type: 'button', class: 'shape-pick pick', 'data-answer': c.id, onclick: function () { answer(c.id); } });
        b.innerHTML = shapeSvg(c.notes) + '<small>' + (L.random ? 'Tune ' + (i + 1) : SHAPES[c.id].name) + '</small>';
        return b;
      }));
    }
    $('#paint-hint').textContent = r.kind === 'paint' ? '✏️ ' + { up: 'Draw a line going up!', down: 'Draw a line going down!', hill: 'Draw a hill: up, then down!' }[r.prompt] : '✏️ Listen, then draw the tune';
    MG.say(r.kind === 'paint' ? $('#paint-hint').textContent.slice(3) + ' Then listen to your melody.' : r.kind === 'draw' ? 'Listen to the tune. Then draw its shape from left to right.' : 'Listen to the tune. Which picture shows its shape?');
    stats();
    if (r.kind !== 'paint') MG.arcade.later(function () { if (round === r) listen(); }, 700);
  }
  function listen() { if (round && round.notes) { var r = round; A.unlock().then(function () { if (round === r) play(r.notes, null); }).catch(function () {}); } }

  function answer(id) {
    if (!round || round.done) return;
    var r = round, good = id === r.answer;
    r.done = true;
    played++;
    if (!good) slips++;
    $('#picks').querySelectorAll('.pick').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.answer === r.answer) b.classList.add('is-right');
      else if (b.dataset.answer === id) b.classList.add('is-wrong');
    });
    A.feedback(good);
    var name = SHAPES[r.answer] ? SHAPES[r.answer].name.toLowerCase() : 'this shape';
    MG.arcade.heard('A tune: ' + name, good, function () { play(r.notes, null); });
    MG.say(good ? MG.pick(['Yes! ', 'Great ears! ']) + 'The tune was ' + name + '.' : 'The tune was ' + name + '. Watch the picture and listen again.', good ? 'good' : 'bad');
    if (!good) MG.arcade.later(function () { if (round === r) play(r.notes, null); }, 900);
    stats();
    MG.arcade.later(function () { if (round === r) next(); }, good ? 2000 : 4200);
  }

  function check() {
    if (!round || round.done || stroke.length < 2) return;
    var r = round, d = drawnNotes(r.notes.length), good = follows(d.notes, r.notes);
    r.done = true;
    played++;
    if (!good) slips++;
    $('#check').hidden = true;
    A.feedback(good);
    var name = SHAPES[r.answer].name.toLowerCase();
    MG.arcade.heard('A tune: ' + name, good, function () { play(r.notes, null); });
    // Show the right shape over the drawing.
    var right = r.notes.map(function (n, k) { return { x: 60 + k * (canvas.width - 120) / (r.notes.length - 1), y: canvas.height - n * canvas.height / TOP }; });
    redraw(null);
    ink.strokeStyle = 'rgba(255,255,255,.85)';
    ink.setLineDash([16, 14]);
    ink.lineWidth = 8;
    ink.beginPath();
    right.forEach(function (p, i) { if (i) ink.lineTo(p.x, p.y); else ink.moveTo(p.x, p.y); });
    ink.stroke();
    ink.setLineDash([]);
    MG.say(good ? 'Your drawing has the shape of the tune: ' + name + '!' : 'The tune was ' + name + ': the dotted line. Listen!', good ? 'good' : 'bad');
    if (good) MG.fx.burst($('#canvas-box'), '#bde3ff', 30);
    else play(r.notes, null);
    stats();
    MG.arcade.later(function () { if (round === r) next(); }, good ? 2400 : 3800);
  }

  function next() {
    var n = LEVELS[level.id].rounds;
    if (played >= n) {
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : slips === 0 ? 3 : slips <= 2 ? 2 : slips <= 4 ? 1 : 0;
      round = null;
      MG.arcade.finish({
        stars: stars, title: LEVELS[level.id].kind === 'paint' ? 'You painted ' + n + ' melodies' : (n - Math.min(n, slips)) + ' of ' + n + ' shapes right',
        text: stars === 3 ? 'You can see music! Composers draw melodies just like this.' : 'Tip: follow the tune with your finger in the air: up for higher notes, down for lower ones.'
      });
    } else newRound();
  }

  $('#listen').addEventListener('click', listen);
  $('#wipe').addEventListener('click', function () { if (round && !round.done) { stroke = []; redraw(null); $('#check').hidden = true; $('#paint-hint').hidden = false; } });
  $('#check').addEventListener('click', check);

  MG.arcade.init({
    id: 'painter',
    levels: [
      { id: 'paint', name: 'Paint a melody', about: 'Draw lines and hear them sing' },
      { id: 'updown', name: 'Up or down?', about: 'Does the tune go up, down, or stay the same?' },
      { id: 'shapes', name: 'Hills and valleys', about: 'Up, down, a hill or a valley?' },
      { id: 'steps', name: 'Steps and leaps', about: 'Small steps or big leaps?' },
      { id: 'draw', name: 'Draw what you hear', about: 'Listen, then draw the shape of the tune' },
      { id: 'master', name: 'Shape master', about: 'Longer tunes: find the right picture of four' }
    ],
    start: function (which) { level = which; played = slips = 0; newRound(); },
    stop: function () { round = null; drawing = false; A.stopAll(); }
  });
})();
