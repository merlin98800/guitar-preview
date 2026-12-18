/* Melody Painter: the shape of a melody. Draw a line from left to right and it plays:
   higher on the page is a higher note. In the puzzles, hear a tune and find its shape:
   up or down, a hill or a valley, small steps or big leaps; find the wrong note in a
   written tune; and (Expert) hear whether an echo is the same, upside down or backwards.
   The canvas has a rainbow note ladder; the notes show as coloured beads, and a playhead
   runs along while they play. Free painting is in the Paint Studio (studio.html). */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth, ART = MG.paintArt;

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
  /* The three answers of Mirror melodies. */
  var MIRRORS = {
    same: { name: 'The same', face: '🟰', about: 'The echo copies the tune' },
    upside: { name: 'Upside down', face: '🙃', about: 'Where the tune goes up, the echo goes down' },
    back: { name: 'Backwards', face: '↩️', about: 'The echo plays the tune from the end' }
  };
  /* kind: paint (free, with a goal), pick (choose the shape), draw (draw what you hear),
     fix (find the wrong note), mirror (same, upside down or backwards). */
  var LEVELS = {
    paint: { kind: 'paint', rounds: 5, prompts: ['up', 'down', 'hill', 'valley', 'zigzag'] },
    updown: { kind: 'pick', shapes: ['up', 'down', 'same'], rounds: 8 },
    shapes: { kind: 'pick', shapes: ['up', 'down', 'hill', 'valley'], rounds: 8 },
    steps: { kind: 'pick', shapes: ['step-up', 'leap-up', 'step-down', 'leap-down'], rounds: 8 },
    draw: { kind: 'draw', shapes: ['up', 'down', 'hill', 'valley', 'zigzag'], rounds: 6 },
    fix: { kind: 'fix', length: 6, rounds: 8 },
    master: { kind: 'pick', random: 7, rounds: 8 },
    mirror: { kind: 'mirror', length: 5, rounds: 8 }
  };
  var PROMPTS = {
    up: 'Draw a line going up!', down: 'Draw a line going down!', hill: 'Draw a hill: up, then down!',
    valley: 'Draw a valley: down, then up!', zigzag: 'Draw a zigzag: up, down, up, down!'
  };
  var PAINTED = {
    up: 'Your line went up, so the notes went higher!', down: 'Your line went down, so the notes went lower!',
    hill: 'Up and down: a melody hill!', valley: 'Down and up: a melody valley!', zigzag: 'Up, down, up, down: a zigzag melody!'
  };
  var NOT_YET = {
    up: 'Hmm, that line does not go up yet. Try again!', down: 'Hmm, that line does not go down yet. Try again!',
    hill: 'Hmm, that is not a hill yet. Try again!', valley: 'Hmm, that is not a valley yet. Try again!',
    zigzag: 'Hmm, a zigzag goes up, down, up, down. Try again!'
  };

  /* Moves between notes: 1 up, -1 down, 0 the same. */
  function moves(notes) {
    var out = [];
    for (var i = 1; i < notes.length; i++) out.push(Math.sign(notes[i] - notes[i - 1]));
    return out;
  }
  function clamp(n) { return Math.max(0, Math.min(TOP, n)); }
  /* A random tune of n notes with mixed steps, leaps and repeats; and three others that differ. */
  function randomTune(n) {
    var notes = [4 + Math.floor(Math.random() * 4)];
    while (notes.length < n) notes.push(clamp(notes[notes.length - 1] + MG.pick([-3, -2, -1, 0, 1, 2, 3])));
    return notes;
  }
  /* A tune that moves by steps and small leaps, never repeating a note, between lo and hi. */
  function walk(n, start, lo, hi) {
    var notes = [start];
    while (notes.length < n) {
      var last = notes[notes.length - 1];
      var ok = [-2, -1, 1, 2].filter(function (m) { return last + m >= lo && last + m <= hi; });
      notes.push(last + MG.pick(ok));
    }
    return notes;
  }
  function samePath(a, b) { return moves(a).join() === moves(b).join(); }
  /* Upside down: every move goes the other way, from the same first note. */
  function upsideDown(notes) { return notes.map(function (n) { return 2 * notes[0] - n; }); }
  function backwards(notes) { return notes.slice().reverse(); }
  /* The notes a drawing plays: n points across its width; higher on the canvas is higher. */
  function sample(points, n, height) {
    if (points.length < 2) return [];
    var xs = points.map(function (p) { return p.x; });
    var lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs), out = [];
    for (var k = 0; k < n; k++) {
      var x = lo + (hi - lo) * k / (n - 1), best = points[0];
      points.forEach(function (p) { if (Math.abs(p.x - x) < Math.abs(best.x - x)) best = p; });
      out.push(clamp(Math.round((1 - best.y / height) * TOP)));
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
    var first = drawn[0], last = drawn[drawn.length - 1];
    var top = Math.max.apply(null, drawn), low = Math.min.apply(null, drawn);
    var peak = drawn.indexOf(top), dip = drawn.indexOf(low);
    if (prompt === 'up') return last > first + 1;
    if (prompt === 'down') return last < first - 1;
    if (prompt === 'valley') return dip > 0 && dip < drawn.length - 1 && low < first && low < last;
    if (prompt === 'zigzag') {
      // At least three turns: up, down, up, down (or the other way round).
      var m = moves(drawn).filter(Boolean), turns = 0;
      for (var i = 1; i < m.length; i++) if (m[i] !== m[i - 1]) turns++;
      return turns >= 3;
    }
    return peak > 0 && peak < drawn.length - 1 && top > first && top > last;
  }
  function makeRound(levelId, n) {
    var L = LEVELS[levelId], r = { kind: L.kind };
    if (L.kind === 'paint') { r.prompt = L.prompts[n % L.prompts.length]; return r; }
    if (L.kind === 'fix') {
      // A written tune; the music plays it with one note changed (never the first one).
      r.notes = walk(L.length, 4 + Math.floor(Math.random() * 4), 1, TOP - 1);
      r.answer = 1 + Math.floor(Math.random() * (L.length - 1));
      var was = r.notes[r.answer];
      var moved = [-3, -2, 2, 3].map(function (d) { return was + d; }).filter(function (x) { return x >= 0 && x <= TOP; });
      r.played = r.notes.slice();
      r.played[r.answer] = MG.pick(moved);
      return r;
    }
    if (L.kind === 'mirror') {
      // A tune that is not the same backwards, and whose upside-down version fits the canvas
      // and moves differently from the backwards one.
      var tune;
      do { tune = walk(L.length, 5 + Math.floor(Math.random() * 2), 2, TOP - 2); }
      while (backwards(tune).join() === tune.join() || samePath(backwards(tune), upsideDown(tune)) ||
        upsideDown(tune).some(function (x) { return x < 0 || x > TOP; }));
      r.notes = tune;
      r.answer = MG.pick(['same', 'upside', 'back']);
      r.choices = ['same', 'upside', 'back'].map(function (id) {
        return { id: id, notes: id === 'same' ? tune.slice() : id === 'upside' ? upsideDown(tune) : backwards(tune) };
      });
      r.echo = r.choices.filter(function (c) { return c.id === r.answer; })[0].notes.slice();
      return r;
    }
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
  MG.painter = {
    SCALE: SCALE, SHAPES: SHAPES, LEVELS: LEVELS, MIRRORS: MIRRORS, moves: moves, sample: sample, follows: follows, fits: fits,
    randomTune: randomTune, makeRound: makeRound, upsideDown: upsideDown, backwards: backwards
  };

  var level = null, round = null, played = 0, slips = 0;
  MG.painter.current = function () { return round; };
  var canvas = $('#paint'), ink = canvas.getContext('2d'), stroke = [], drawing = false;
  /* What the canvas shows besides the drawing: the beads, the sounding bead, the playhead,
     a dotted answer line, and the note letters down the side. */
  var view = { beads: [], active: -1, head: null, ghost: null, ladder: true };
  var anim = 0;
  MG.painter.view = function () { return view; };

  /* A little picture of a shape, for the answer buttons. */
  function shapeSvg(notes) {
    var w = 120, h = 70, pts = notes.map(function (n, i) { return [10 + i * (w - 20) / (notes.length - 1), h - 8 - n * (h - 16) / TOP]; });
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><polyline points="' + pts.map(function (p) { return p.join(','); }).join(' ') +
      '" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
      pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="currentColor"/>'; }).join('') + '</svg>';
  }

  /* Where the notes of a tune sit on the canvas, as beads. */
  var LEFT = 80, RIGHT = 50;
  function tuneBeads(notes, opts) {
    opts = opts || {};
    var W = canvas.width, H = canvas.height, n = notes.length;
    return notes.map(function (note, i) {
      return {
        x: n > 1 ? LEFT + i * (W - LEFT - RIGHT) / (n - 1) : W / 2,
        y: opts.mystery ? H / 2 : ART.rowY(note, SCALE.length, H),
        midi: SCALE[note], mark: opts.mystery ? 'mystery' : null,
        label: opts.mystery ? '?' : opts.numbers ? String(i + 1) : opts.names ? ART.name(SCALE[note]) : ''
      };
    });
  }
  function beadLine(list) { return list.map(function (b) { return { x: b.x, y: b.y }; }); }

  function redraw() {
    var W = canvas.width, H = canvas.height;
    ART.fitTo(canvas);
    ink.clearRect(0, 0, W, H);
    ART.ladder(ink, W, H, SCALE, { labels: view.ladder });
    if (view.ghost) {
      ink.save();
      ink.setLineDash([16, 14]);
      ART.line(ink, view.ghost, W, 'rgba(255,255,255,.85)', 8);
      ink.restore();
    }
    ART.line(ink, stroke, W, null, 14);
    if (view.head !== null) ART.playhead(ink, view.head, H);
    ART.beads(ink, view.beads, view.active, H);
  }

  /* Plays notes (rows of the scale). The beads light up one by one while a playhead runs along. */
  var GAP = 0.42;
  function play(notes, beads) {
    if (!A.context()) return 0;
    A.stopAll();
    var c = A.context(), t0 = c.currentTime + 0.12;
    notes.forEach(function (n, i) { S.play('flute', SCALE[n], t0 + i * GAP, GAP * 0.9, 0.7); });
    if (beads) view.beads = beads;
    animate(t0, notes.length, beads);
    return notes.length * GAP;
  }
  function animate(t0, count, list) {
    var me = ++anim, c = A.context(), started = performance.now(), r = round;
    function frame() {
      if (me !== anim || round !== r) return;
      var e = c.currentTime - t0, k = Math.min(count - 1, Math.floor(e / GAP));
      // Stop after the last note (or after a while if the sound clock is not running).
      if (e > count * GAP + 0.15 || performance.now() - started > (count * GAP + 2) * 1000) {
        view.active = -1;
        view.head = null;
        redraw();
        return;
      }
      if (list && list.length && e >= 0) {
        var a = list[k], b = list[Math.min(count - 1, k + 1)];
        view.active = k;
        view.head = a.x + (b.x - a.x) * Math.min(1, Math.max(0, (e - k * GAP) / GAP));
      } else view.active = -1;
      redraw();
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function stopAnim() { anim++; view.active = -1; view.head = null; }

  function canvasPoint(e) {
    var box = canvas.getBoundingClientRect();
    return { x: (e.clientX - box.left) * canvas.width / box.width, y: (e.clientY - box.top) * canvas.height / box.height };
  }
  /* The notes of the drawing, and where each note sits on the line. */
  function drawnNotes(n) {
    var notes = sample(stroke, n, canvas.height);
    var xs = stroke.map(function (p) { return p.x; }), lo = Math.min.apply(null, xs), hi = Math.max.apply(null, xs);
    var dots = notes.map(function (note, k) {
      return { x: lo + (hi - lo) * k / (n - 1), y: ART.rowY(note, SCALE.length, canvas.height), midi: SCALE[note], label: ART.name(SCALE[note]) };
    });
    return { notes: notes, dots: dots, wide: hi - lo };
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (!round || round.done) return;
    if (round.kind === 'fix') { e.preventDefault(); tapBead(canvasPoint(e)); return; }
    if (round.kind === 'pick' || round.kind === 'mirror') return;
    // Draw what you hear: listen to the end first.
    if (round.kind === 'draw' && MG.arcade.waiting()) { MG.say('Listen to the end first! Then draw.'); return; }
    e.preventDefault();
    A.unlock().catch(function () {});
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* not a real pointer */ }
    drawing = true;
    stopAnim();
    stroke = [canvasPoint(e)];
    view.beads = [];
    view.ghost = null;
    $('#paint-hint').hidden = true;
    redraw();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!drawing) return;
    var p = canvasPoint(e), last = stroke[stroke.length - 1];
    if (Math.abs(p.x - last.x) + Math.abs(p.y - last.y) < 4) return;
    stroke.push(p);
    // Each new row the line reaches gives a little sound, so drawing is already music.
    var row = ART.rowOf(p.y, SCALE.length, canvas.height), was = ART.rowOf(last.y, SCALE.length, canvas.height);
    if (row !== was) S.play('flute', SCALE[row], 0, 0.12, 0.25);
    redraw();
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
        MG.say(NOT_YET[r.prompt], 'bad');
        return;
      }
      r.done = true;
      played++;
      A.feedback(true);
      MG.fx.burst($('#canvas-box'), '#ffcf33', 26);
      MG.say(PAINTED[r.prompt], 'good');
      MG.arcade.heard('You painted ' + SHAPES[r.prompt].name.toLowerCase(), true, function () { play(dd.notes, null); });
      stats();
      MG.arcade.later(function () { if (round === r) next(); }, 2200);
    }, Math.round(secs * 1000) + 200);
  }

  function stats() {
    var n = LEVELS[level.id].rounds;
    MG.arcade.stats({ Tune: Math.min(played + 1, n) + '/' + n, Oops: slips });
    MG.arcade.progress(played, n, 'Tune ' + Math.min(played + 1, n) + ' of ' + n);
  }

  /* The answer buttons: pictures of shapes, mirror cards, or the numbers of the notes. */
  function drawPicks(r, L) {
    var box = $('#picks');
    box.className = 'answer-row shapes' + (r.kind === 'fix' ? ' bead-picks' : '');
    if (r.kind === 'pick') {
      box.replaceChildren.apply(box, r.choices.map(function (c, i) {
        var b = el('button', { type: 'button', class: 'shape-pick pick', 'data-answer': c.id, onclick: function () { answer(c.id); } });
        b.innerHTML = shapeSvg(c.notes) + '<small>' + (L.random ? 'Tune ' + (i + 1) : SHAPES[c.id].name) + '</small>';
        return b;
      }));
    } else if (r.kind === 'mirror') {
      box.replaceChildren.apply(box, r.choices.map(function (c) {
        var m = MIRRORS[c.id], b = el('button', { type: 'button', class: 'shape-pick pick mirror-pick', 'data-answer': c.id, onclick: function () { answer(c.id); } });
        b.innerHTML = shapeSvg(c.notes) + '<small>' + m.face + ' ' + m.name + '</small>';
        return b;
      }));
    } else if (r.kind === 'fix') {
      box.replaceChildren.apply(box, r.notes.map(function (n, i) {
        return el('button', { type: 'button', class: 'btn bead-pick', 'data-answer': String(i), 'aria-label': 'Note ' + (i + 1), style: '--bead:' + ART.color(SCALE[n]),
          onclick: function () { answer(i); } }, String(i + 1));
      }));
    } else box.replaceChildren();
  }

  function newRound() {
    var L = LEVELS[level.id];
    round = makeRound(level.id, played);
    var r = round, quiz = r.kind === 'pick' || r.kind === 'mirror';
    stopAnim();
    stroke = [];
    view.ghost = null;
    view.ladder = !quiz;
    // The quiz canvas is a strip: the same rows, half as tall. Phones get a taller canvas,
    // so the notes are not squeezed together. (The page keeps the canvas's own shape.)
    var narrow = window.innerWidth < 600;
    canvas.height = quiz ? (narrow ? 280 : 200) : (narrow ? 560 : 400);
    canvas.style.aspectRatio = canvas.width + ' / ' + canvas.height;
    view.beads = r.kind === 'fix' ? tuneBeads(r.notes, { numbers: true }) : r.kind === 'mirror' ? tuneBeads(r.notes, { names: true }) : [];
    if (r.kind === 'fix' || r.kind === 'mirror') stroke = beadLine(view.beads);
    redraw();
    $('#paint-hint').hidden = r.kind !== 'paint' && r.kind !== 'draw';
    $('#canvas-box').classList.toggle('is-quiz', quiz);
    $('#canvas-box').classList.toggle('is-mystery', r.kind === 'pick');
    $('#check').hidden = true;
    $('#wipe').hidden = r.kind !== 'paint' && r.kind !== 'draw';
    $('#listen').hidden = r.kind === 'paint';
    $('#picks').hidden = r.kind === 'paint' || r.kind === 'draw';
    drawPicks(r, L);
    $('#paint-hint').textContent = r.kind === 'paint' ? '✏️ ' + PROMPTS[r.prompt] : '✏️ Listen, then draw the tune';
    MG.say(r.kind === 'paint' ? PROMPTS[r.prompt] + ' Then listen to your melody.'
      : r.kind === 'draw' ? 'Listen to the tune. Then draw its shape from left to right.'
      : r.kind === 'fix' ? 'Follow the beads and listen. One note does not match the picture. Which one?'
      : r.kind === 'mirror' ? 'Listen to the tune, then to its echo. Is the echo the same, upside down or backwards?'
      : 'Listen to the tune. Which picture shows its shape?');
    stats();
    if (r.kind !== 'paint') { MG.arcade.wait(); MG.arcade.later(function () { if (round === r) listen(); }, 700); }
  }
  function listen() {
    if (!round || !round.notes) return;
    var r = round;
    A.unlock().then(function () {
      if (round !== r) return;
      if (r.kind === 'fix') {
        // The music plays the changed note while the beads follow the picture; after the answer, the right tune.
        play(r.done ? r.notes : r.played, r.done ? null : tuneBeads(r.notes, { numbers: true }));
      } else if (r.kind === 'mirror') {
        // The tune with its beads, a short breath, then the echo on the bells.
        play(r.notes, tuneBeads(r.notes, { names: true }));
        var start = A.context().currentTime + 0.12 + r.notes.length * GAP + 0.7;
        r.echo.forEach(function (n, i) { S.play('bell', SCALE[n], start + i * GAP, GAP * 0.9, 0.6); });
      } else if (r.kind === 'pick' && !r.done) {
        // Mystery bubbles: you hear the rhythm, the picture of the shape is for you to find.
        play(r.notes, tuneBeads(r.notes, { mystery: true }));
      } else play(r.notes, r.kind === 'pick' ? tuneBeads(r.notes, { names: true }) : null);
    }).catch(function () {});
  }

  /* Wrong note detective: tapping a bead on the canvas answers with that note. */
  function tapBead(p) {
    if (MG.arcade.waiting()) { MG.say('Listen to the end first! Then tap the wrong note.'); return; }
    var best = -1, dist = 1e9;
    view.beads.forEach(function (b, i) { var d = Math.hypot(b.x - p.x, b.y - p.y); if (d < dist) { dist = d; best = i; } });
    if (best >= 0 && dist < 70) answer(best);
  }

  function answer(id) {
    if (!round || round.done) return;
    var r = round, good = String(id) === String(r.answer);
    r.done = true;
    played++;
    if (!good) slips++;
    stopAnim();
    $('#picks').querySelectorAll('button').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.answer === String(r.answer)) b.classList.add('is-right');
      else if (b.dataset.answer === String(id)) b.classList.add('is-wrong');
    });
    A.feedback(good);
    var text, said, replay;
    if (r.kind === 'fix') {
      var n = r.answer + 1, higher = r.played[r.answer] > r.notes[r.answer];
      text = 'A tune with a wrong note: number ' + n;
      said = (good ? 'Yes! Note ' + n + ' was wrong.' : 'It was note ' + n + '.') + ' The music went ' + (higher ? 'higher' : 'lower') + ' than the picture. Listen to the right tune!';
      // The note that sounded, in red with a cross; the picture's note, ringed in green.
      var fixed = tuneBeads(r.notes, { names: true });
      fixed[r.answer].mark = 'right';
      var wrong = { x: fixed[r.answer].x, y: ART.rowY(r.played[r.answer], SCALE.length, canvas.height), midi: SCALE[r.played[r.answer]], mark: 'wrong', label: '✕' };
      view.beads = fixed.concat([wrong]);
      redraw();
      replay = function () { play(r.notes, fixed.concat([wrong])); };
      MG.arcade.later(function () { if (round === r) replay(); }, 1200);
    } else if (r.kind === 'mirror') {
      var m = MIRRORS[r.answer];
      text = 'An echo: ' + m.name.toLowerCase();
      said = (good ? 'Yes! ' : 'Not quite. ') + 'The echo was ' + m.name.toLowerCase() + '. ' + m.about + '.';
      // The echo shows as a dotted line over the tune.
      view.ghost = beadLine(tuneBeads(r.echo));
      redraw();
      replay = function () { play(r.echo, tuneBeads(r.echo, { names: true })); };
      MG.arcade.later(function () { if (round === r) replay(); }, 1000);
    } else {
      var name = SHAPES[r.answer] ? SHAPES[r.answer].name.toLowerCase() : 'this shape';
      text = 'A tune: ' + name;
      said = good ? MG.pick(['Yes! ', 'Great ears! ']) + 'The tune was ' + name + '.' : 'The tune was ' + name + '. Watch the beads and listen again.';
      // Now the beads show where the notes really were.
      var real = tuneBeads(r.notes, { names: true });
      stroke = beadLine(real);
      view.beads = real;
      redraw();
      replay = function () { play(r.notes, real); };
      MG.arcade.later(function () { if (round === r) replay(); }, good ? 600 : 900);
    }
    MG.arcade.heard(text, good, function () { play(r.kind === 'mirror' ? r.echo : r.notes, null); });
    MG.say(said, good ? 'good' : 'bad');
    if (good) MG.fx.burst($('#canvas-box'), '#ffcf33', 24);
    stats();
    MG.arcade.later(function () { if (round === r) next(); }, r.kind === 'fix' ? (good ? 4400 : 5400) : good ? 3400 : 4600);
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
    // The right shape over the drawing, dotted, with its beads.
    var right = tuneBeads(r.notes, { names: true });
    stopAnim();
    view.ghost = beadLine(right);
    view.beads = right;
    redraw();
    MG.say(good ? 'Your drawing has the shape of the tune: ' + name + '!' : 'The tune was ' + name + ': the dotted line. Listen!', good ? 'good' : 'bad');
    if (good) MG.fx.burst($('#canvas-box'), '#bde3ff', 30);
    MG.arcade.later(function () { if (round === r) play(r.notes, right); }, good ? 500 : 0);
    stats();
    MG.arcade.later(function () { if (round === r) next(); }, good ? 3000 : 4200);
  }

  function next() {
    var n = LEVELS[level.id].rounds;
    if (played >= n) {
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : slips === 0 ? 3 : slips <= 2 ? 2 : slips <= 4 ? 1 : 0;
      var kind = LEVELS[level.id].kind, got = n - Math.min(n, slips);
      round = null;
      stopAnim();
      MG.arcade.finish({
        stars: stars,
        title: kind === 'paint' ? 'You painted ' + n + ' melodies' : kind === 'fix' ? got + ' of ' + n + ' wrong notes found'
          : kind === 'mirror' ? got + ' of ' + n + ' echoes right' : got + ' of ' + n + ' shapes right',
        text: stars === 3 ? (kind === 'mirror' ? 'Composers like Bach turn melodies upside down and backwards. Now you can hear it!' : 'You can see music! Composers draw melodies just like this.')
          : kind === 'fix' ? 'Tip: follow the beads with your finger. Does each note go up or down like the picture?'
          : 'Tip: follow the tune with your finger in the air: up for higher notes, down for lower ones.'
      });
    } else newRound();
  }

  $('#listen').addEventListener('click', listen);
  $('#wipe').addEventListener('click', function () {
    if (!round || round.done) return;
    stopAnim();
    stroke = [];
    view.beads = [];
    redraw();
    $('#check').hidden = true;
    $('#paint-hint').hidden = false;
  });
  $('#check').addEventListener('click', check);

  MG.arcade.init({
    id: 'painter',
    extra: el('a', { class: 'btn studio-link', id: 'to-studio', href: 'studio.html' }, el('span', { 'aria-hidden': 'true' }, '🎨 '), 'Paint Studio: paint your own music'),
    levels: [
      { id: 'paint', name: 'Paint a melody', about: 'Draw lines, hills and zigzags, and hear them sing' },
      { id: 'updown', name: 'Up or down?', about: 'Does the tune go up, down, or stay the same?' },
      { id: 'shapes', name: 'Hills and valleys', about: 'Up, down, a hill or a valley?' },
      { id: 'steps', name: 'Steps and leaps', about: 'Small steps or big leaps?' },
      { id: 'draw', name: 'Draw what you hear', about: 'Listen, then draw the shape of the tune' },
      { id: 'fix', name: 'Wrong note detective', about: 'One note does not match the picture. Which one?' },
      { id: 'master', name: 'Shape master', about: 'Longer tunes: find the right picture of four' },
      { id: 'mirror', name: 'Mirror melodies', about: 'Is the echo the same, upside down or backwards?' }
    ].filter(function (l) { return MG.difficulty.tierOf('painter', l.id); }),
    start: function (which) { level = which; played = slips = 0; newRound(); },
    stop: function () { round = null; drawing = false; stopAnim(); A.stopAll(); }
  });
})();
