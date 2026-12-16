/* Rhythm Snake: steer the snake to eat notes. Each note makes it as many pieces longer
   as it has beats. Fill a bar of exactly 4 beats and the snake sings it back. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio;

  var COLS = 12, ROWS = 9, BASE = 3, LIVES = 3, BPM = 100;
  /* beats: how many counts the note fills. In 6/8 and 12/8 the count is the eighth note. */
  var NOTES = {
    q: { beats: 1, name: 'quarter note', say: 'Ta', color: '#ffcf33' },
    h: { beats: 2, name: 'half note', say: 'Ta-a', color: '#ff8ad8' },
    w: { beats: 4, name: 'whole note', say: 'Ta-a-a-a', color: '#4cc3ff' },
    e: { beats: 1, name: 'pair of eighth notes', say: 'Ti-ti', color: '#ff9f5a' },
    r: { beats: 1, name: 'quarter rest', say: 'Shh', color: '#c9b8ff' },
    dh: { beats: 3, name: 'dotted half note', say: 'Ta-a-a', color: '#3ddc97' },
    // Counted in eighth notes (6/8 and 12/8)
    e1: { beats: 1, name: 'eighth note', say: 'Ti', color: '#ff9f5a' },
    q8: { beats: 2, name: 'quarter note', say: 'Ta', color: '#ffcf33' },
    dq: { beats: 3, name: 'dotted quarter note', say: 'Ta-a', color: '#ff8ad8' },
    t8: { beats: 3, name: 'group of three eighth notes', say: 'Ti-ti-ti', color: '#a77bff' },
    dh8: { beats: 6, name: 'dotted half note', say: 'Ta-a-a-a', color: '#3ddc97' }
  };
  /* kinds: notes on the grass. tick: milliseconds for each step. numbers: beats written on the notes.
     bar: counts in a bar (4 when not given). eighths: the count is the eighth note. time: the time signature. */
  var LEVELS = {
    ta: { kinds: ['q', 'h'], bars: 4, tick: 430, numbers: true, bite: false },
    'ta-long': { kinds: ['q', 'h'], bars: 5, tick: 400, numbers: true, bite: false },
    whole: { kinds: ['q', 'h', 'w'], bars: 5, tick: 350, numbers: false, bite: true },
    hungry: { kinds: ['q', 'h', 'w'], bars: 6, tick: 330, numbers: false, bite: true },
    rests: { kinds: ['q', 'h', 'w', 'e', 'r'], bars: 6, tick: 290, numbers: false, bite: true },
    speedy: { kinds: ['q', 'h', 'w', 'e', 'r'], bars: 7, tick: 270, numbers: false, bite: true },
    // Expert: other time signatures
    waltz: { kinds: ['q', 'h', 'dh', 'e', 'r'], bars: 6, tick: 320, numbers: true, bite: true, bar: 3, time: '3/4' },
    'six-eight': { kinds: ['e1', 'q8', 'dq', 't8'], bars: 6, tick: 320, numbers: true, bite: true, bar: 6, eighths: true, time: '6/8' },
    'twelve-eight': { kinds: ['e1', 'q8', 'dq', 't8', 'dh8'], bars: 5, tick: 300, numbers: false, bite: true, bar: 12, eighths: true, time: '12/8' }
  };

  /* Counts in a bar, and their name: "beat", or "eighth" in 6/8 and 12/8. */
  function size() { return (level && LEVELS[level.id].bar) || 4; }
  function counts(n) {
    var eighths = level && LEVELS[level.id].eighths;
    return n + (eighths ? (n === 1 ? ' eighth' : ' eighths') : (n === 1 ? ' beat' : ' beats'));
  }
  function fits(used, kind) { return used + NOTES[kind].beats <= size(); }
  /* n kinds for the grass: at least one fits the beats left, and on harder levels one may not. */
  function makeFood(levelId, used, n) {
    var kinds = LEVELS[levelId].kinds, ok = kinds.filter(function (k) { return fits(used, k); });
    var out = [MG.pick(ok)];
    while (out.length < n) out.push(MG.pick(kinds));
    return MG.shuffle(out);
  }
  function starsFor(won, lives) { return won ? lives : 0; }

  /* Each note as a small picture, for the grass and the bar. */
  var INK = '#3a1240';
  function noteSvg(kind, size) {
    var head = function (x, y, open) {
      return '<ellipse cx="' + x + '" cy="' + y + '" rx="8" ry="6" transform="rotate(-20 ' + x + ' ' + y + ')" fill="' + (open ? '#fff' : INK) +
        '" stroke="' + INK + '" stroke-width="' + (open ? 3 : 1) + '"/>';
    };
    var stem = function (x) { return '<rect x="' + x + '" y="6" width="3" height="24" fill="' + INK + '"/>'; };
    var dot = '<circle cx="31" cy="30" r="3.2" fill="' + INK + '"/>';
    var flag = '<path d="M25.5 6c2 6 9 7 7 16c-1-5-4-7-7-8z" fill="' + INK + '"/>';
    var beamed = function (xs) {
      return xs.map(function (x) { return head(x - 5.5, 31) + '<rect x="' + x + '" y="7" width="2.6" height="24" fill="' + INK + '"/>'; }).join('') +
        '<path d="M' + xs[0] + ' 6h' + (xs[xs.length - 1] - xs[0] + 2.6) + 'v5.5h-' + (xs[xs.length - 1] - xs[0] + 2.6) + 'z" fill="' + INK + '"/>';
    };
    var body = {
      q: head(17, 30) + stem(22.5),
      q8: head(17, 30) + stem(22.5),
      h: head(17, 30, true) + stem(22.5),
      dh: head(14, 30, true) + '<rect x="19.5" y="6" width="3" height="24" fill="' + INK + '"/>' + dot,
      dh8: head(14, 30, true) + '<rect x="19.5" y="6" width="3" height="24" fill="' + INK + '"/>' + dot,
      dq: head(14, 30) + '<rect x="19.5" y="6" width="3" height="24" fill="' + INK + '"/>' + dot,
      e1: head(17, 30) + stem(22.5) + flag,
      t8: beamed([13, 25, 37]),
      w: '<ellipse cx="20" cy="22" rx="11" ry="7.5" fill="#fff" stroke="' + INK + '" stroke-width="4.5"/>',
      e: head(10, 31) + head(27, 31) + '<rect x="15.5" y="7" width="3" height="24" fill="' + INK + '"/><rect x="32.5" y="7" width="3" height="24" fill="' + INK + '"/><path d="M15.5 6h20v6h-20z" fill="' + INK + '"/>',
      r: '<path d="M15 4L25 14L18 21L26 29C19 26 14 29 20 37C9 31 11 23 19 24L12 17L18 11Z" fill="' + INK + '"/>'
    }[kind];
    return '<svg viewBox="0 0 40 40" width="' + (size || 40) + '" height="' + (size || 40) + '" xmlns="http://www.w3.org/2000/svg">' + body + '</svg>';
  }
  var pictures = {};
  Object.keys(NOTES).forEach(function (k) {
    var img = new Image();
    img.src = 'data:image/svg+xml,' + encodeURIComponent(noteSvg(k, 80));
    pictures[k] = img;
  });

  var tail = null, level = null, snake = [], dir = { x: 1, y: 0 }, turns = [], food = [], bar = [], grow = 0;
  var slips = 0, slow = 1; // mistakes so far; the snake slows a little after each one
  var lives = LIVES, bars = 0, clock = 0, nextStep = 0, last = 0, frame = 0, over = true, paused = false, singing = false;
  var canvas = null, pen = null, cell = 40;

  MG.snake = {
    LEVELS: LEVELS, NOTES: NOTES, fits: fits, makeFood: makeFood, starsFor: starsFor, noteSvg: noteSvg,
    state: function () {
      return { snake: snake, dir: dir, food: food, bar: bar, used: used(), lives: lives, slips: slips, slow: slow, bars: bars, singing: singing, over: over };
    },
    turn: function (name) { turn(name); },
    step: function () { step(); },
    /* Puts a note right in front of the snake's head (for tests). */
    place: function (kind) {
      var h = snake[0], x = (h.x + dir.x + COLS) % COLS, y = (h.y + dir.y + ROWS) % ROWS;
      food = food.filter(function (f) { return !(f.x === x && f.y === y); });
      food.push({ x: x, y: y, kind: kind });
    }
  };

  function used() { return bar.reduce(function (a, k) { return a + NOTES[k].beats; }, 0); }
  function stats() {
    var L = LEVELS[level.id];
    MG.arcade.stats({ Bars: bars + '/' + L.bars, Lives: MG.arcade.hearts(lives, LIVES) });
    MG.arcade.progress(bars, L.bars, 'Bar ' + Math.min(bars + 1, L.bars) + ' of ' + L.bars);
  }

  /* The bar at the top: one box for each count (four in 4/4), filled with the notes eaten so far. */
  // How each time signature is counted
  var BEATS = { '3/4': '3 quarter-note beats', '6/8': '2 dotted-quarter beats (3 + 3)', '12/8': '4 dotted-quarter beats (3 + 3 + 3 + 3)' };
  function drawBar(playing) {
    var box = $('#bar'), BAR = size(), time = LEVELS[level.id].time;
    box.replaceChildren();
    box.style.gridTemplateColumns = 'repeat(' + BAR + ', minmax(0, 1fr))';
    box.classList.toggle('is-long', BAR > 6);
    bar.forEach(function (k, i) {
      var chip = el('span', { class: 'bar-note' + (playing === i ? ' is-on' : ''), style: 'grid-column: span ' + NOTES[k].beats + '; --c:' + NOTES[k].color });
      chip.innerHTML = noteSvg(k, 34);
      chip.appendChild(el('small', {}, NOTES[k].say));
      box.appendChild(chip);
    });
    // In 6/8 and 12/8 the eighths are felt in groups of three: each group is one beat.
    var eighths = LEVELS[level.id].eighths;
    for (var b = used(); b < BAR; b++) {
      box.appendChild(el('span', { class: 'bar-empty' + (eighths && b % 3 === 0 ? ' is-beat' : '') },
        eighths ? (b % 3 === 0 ? String(b / 3 + 1) : '·') : String(b + 1)));
    }
    $('#beats-left').textContent = (time ? time + ' · ' + BEATS[time] + ' · ' : '') + counts(BAR - used()) + ' left';
  }

  function free(x, y) {
    return !snake.some(function (s) { return s.x === x && s.y === y; }) && !food.some(function (f) { return f.x === x && f.y === y; });
  }
  function addFood(kind) {
    var h = snake[0], tries = 0, x, y;
    do {
      x = Math.floor(Math.random() * COLS);
      y = Math.floor(Math.random() * ROWS);
      tries++;
    } while (tries < 200 && (!free(x, y) || Math.abs(x - h.x) + Math.abs(y - h.y) < 3));
    food.push({ x: x, y: y, kind: kind, born: clock });
  }
  function refill() {
    food = [];
    makeFood(level.id, used(), 3).forEach(addFood);
  }

  var DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  function turn(name) {
    var d = DIRS[name];
    if (!d || over) return;
    var lastDir = turns.length ? turns[turns.length - 1] : dir;
    if (d.x === -lastDir.x && d.y === -lastDir.y) return; // no turning straight back
    if (d.x === lastDir.x && d.y === lastDir.y) return;
    if (turns.length < 2) turns.push(d);
  }

  function step() {
    if (turns.length) dir = turns.shift();
    var h = snake[0], head = { x: (h.x + dir.x + COLS) % COLS, y: (h.y + dir.y + ROWS) % ROWS };
    var bitten = snake.slice(0, grow > 0 ? snake.length : -1).some(function (s) { return s.x === head.x && s.y === head.y; });
    snake.unshift(head);
    if (grow > 0) { grow--; tail = null; } else tail = snake.pop();
    if (bitten) {
      if (LEVELS[level.id].bite) {
        slip();
        stats();
        MG.say('Ouch! The snake bit its tail. Turn before you bump.', 'bad');
        A.tone(200, 0, 0.25, 0.25, 'square', 120);
        shake();
        if (end()) return;
      } else MG.say('Ouch, its own tail! Try to go around.');
    }
    var meal = food.filter(function (f) { return f.x === head.x && f.y === head.y; })[0];
    if (meal) eat(meal);
  }

  /* A mistake: on Easy it costs no life. Either way the snake slows down a little. */
  function slip() {
    slips++;
    slow = Math.min(MG.arcade.gentle() ? 1.35 : 1.2, slow * 1.08);
    if (!MG.arcade.gentle()) lives--;
  }

  function shake() {
    canvas.classList.remove('is-shake');
    void canvas.offsetWidth;
    canvas.classList.add('is-shake');
  }

  function eat(meal) {
    var n = NOTES[meal.kind], left = size() - used();
    food = food.filter(function (f) { return f !== meal; });
    if (n.beats > left) {
      slip();
      stats();
      shake();
      A.tone(160, 0, 0.3, 0.25, 'sawtooth', 90);
      MG.say('Too long! A ' + n.name + ' needs ' + counts(n.beats) + ', but only ' + counts(left) + (left === 1 ? ' is' : ' are') + ' left.', 'bad');
      if (end()) return;
      addFood(makeFood(level.id, used(), 1)[0]);
      if (!food.some(function (f) { return fits(used(), f.kind); })) { food.pop(); addFood(makeFood(level.id, used(), 1)[0]); }
      return;
    }
    bar.push(meal.kind);
    grow += n.beats;
    var ctx = A.context();
    if (ctx) {
      if (meal.kind === 'r') A.tone(900, ctx.currentTime, 0.08, 0.05, 'sine');
      else A.playPitch('guitar', 67, ctx.currentTime, 0.3, 0.6);
    }
    MG.fx.burst(canvas, n.color, 10);
    MG.say(n.say + '! A ' + n.name + ' is ' + counts(n.beats) + '.' + (meal.kind === 'e' ? ' Two notes share it.' : ''), 'good');
    drawBar();
    if (used() === size()) sing();
    else refill();
  }

  /* The full bar: the snake plays it, one note at a time, with a click on every count.
     In 6/8 and 12/8 the counts are eighth notes, felt in groups of three. */
  function sing() {
    singing = true;
    food = [];
    var BAR = size(), eighths = LEVELS[level.id].eighths;
    var ctx = A.context(), beat = eighths ? 0.27 : 60 / BPM, t0 = ctx ? ctx.currentTime + 0.25 : 0, at = 0;
    bar.forEach(function (k, i) {
      var b = NOTES[k].beats, when = t0 + at * beat;
      if (ctx) {
        if (k === 'e') {
          A.playPitch('guitar', 72, when, beat * 0.45, 0.8);
          A.playPitch('guitar', 72, when + beat / 2, beat * 0.45, 0.8);
        } else if (k === 't8') {
          for (var j = 0; j < 3; j++) A.playPitch('guitar', 72, when + j * beat, beat * 0.9, 0.8);
        } else if (k !== 'r') A.playPitch('guitar', 67, when, b * beat * 0.95, 0.8);
      }
      MG.arcade.later(function () { drawBar(i); }, (when - (ctx ? ctx.currentTime : 0)) * 1000);
      at += b;
    });
    if (ctx) for (var c = 0; c < BAR; c++) A.click(t0 + c * beat, c === 0 || (eighths && c % 3 === 0));
    MG.say('A full bar! Listen to your snake sing it: ' + bar.map(function (k) { return NOTES[k].say; }).join(' · '), 'good');
    MG.arcade.later(function () {
      if (over) return;
      bars++;
      singing = false;
      slow = Math.max(1, slow * 0.94);
      bar = [];
      grow = 0;
      snake = snake.slice(0, BASE);
      tail = null;
      stats();
      drawBar();
      if (bars >= LEVELS[level.id].bars) { win(); return; }
      refill();
      MG.say('Now fill the next bar with ' + counts(size()) + '.');
      nextStep = clock + 0.4;
    }, (0.25 + BAR * beat + 0.3) * 1000);
  }

  function end() {
    if (lives > 0) return false;
    over = true;
    cancelAnimationFrame(frame);
    MG.arcade.later(function () {
      MG.arcade.finish({
        stars: 0, title: 'The snake needs a rest',
        text: 'You filled ' + bars + (bars === 1 ? ' bar' : ' bars') + '. Count what is left before you eat a note!'
      });
    }, 600);
    return true;
  }
  function win() {
    over = true;
    cancelAnimationFrame(frame);
    MG.arcade.finish({
      stars: MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : starsFor(true, lives), title: 'You filled ' + bars + ' bars!',
      text: !slips ? 'Every bar had exactly ' + counts(size()) + '. Perfect!' : 'Remember: a bar holds ' + counts(size()) + '. Count before you eat!'
    });
  }

  /* ---------- Drawing ---------- */
  function fit() {
    var w = canvas.parentNode.clientWidth;
    cell = Math.max(20, Math.min(Math.floor(w / COLS), Math.floor(Math.max(260, window.innerHeight * 0.5) / ROWS)));
    var ratio = window.devicePixelRatio || 1;
    canvas.style.width = cell * COLS + 'px';
    canvas.style.height = cell * ROWS + 'px';
    canvas.width = cell * COLS * ratio;
    canvas.height = cell * ROWS * ratio;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function round(x, y, w, h, r) {
    pen.beginPath();
    pen.moveTo(x + r, y);
    pen.arcTo(x + w, y, x + w, y + h, r);
    pen.arcTo(x + w, y + h, x, y + h, r);
    pen.arcTo(x, y + h, x, y, r);
    pen.arcTo(x, y, x + w, y, r);
    pen.closePath();
  }

  /* Colour of each piece, from the head: the newest note's beats first, then the start of the snake. */
  function pieceColors() {
    var out = ['#2fbf71'];
    for (var i = bar.length - 1; i >= 0; i--) for (var b = 0; b < NOTES[bar[i]].beats; b++) out.push(NOTES[bar[i]].color);
    return out;
  }

  function draw(progress) {
    var W = cell * COLS, H = cell * ROWS;
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
      pen.fillStyle = (x + y) % 2 ? '#a6e37f' : '#b7ec90';
      pen.fillRect(x * cell, y * cell, cell, cell);
    }
    var bob = Math.sin(clock * 4);
    food.forEach(function (f) {
      var cx = f.x * cell + cell / 2, cy = f.y * cell + cell / 2 + bob * cell * 0.04;
      var fitsNow = fits(used(), f.kind);
      pen.fillStyle = '#fff';
      pen.strokeStyle = INK;
      pen.lineWidth = 2.5;
      pen.beginPath();
      pen.arc(cx, cy, cell * 0.44, 0, 7);
      pen.fill();
      pen.stroke();
      if (pictures[f.kind].complete) pen.drawImage(pictures[f.kind], cx - cell * 0.36, cy - cell * 0.36, cell * 0.72, cell * 0.72);
      if (LEVELS[level.id].numbers) {
        pen.fillStyle = fitsNow ? '#14935f' : '#d63a1a';
        pen.beginPath();
        pen.arc(cx + cell * 0.34, cy - cell * 0.34, cell * 0.2, 0, 7);
        pen.fill();
        pen.fillStyle = '#fff';
        pen.font = '700 ' + Math.round(cell * 0.28) + 'px Fredoka, sans-serif';
        pen.textAlign = 'center';
        pen.textBaseline = 'middle';
        pen.fillText(NOTES[f.kind].beats, cx + cell * 0.34, cy - cell * 0.33);
      }
    });
    var colors = pieceColors();
    for (var i = snake.length - 1; i >= 0; i--) {
      // Each piece slides from where the piece behind it is now.
      var s = snake[i], from = snake[i + 1] || tail || s, sx = s.x, sy = s.y;
      if (!singing && Math.abs(from.x - s.x) + Math.abs(from.y - s.y) === 1) {
        sx = from.x + (s.x - from.x) * progress;
        sy = from.y + (s.y - from.y) * progress;
      }
      var pad = i === 0 ? cell * 0.04 : cell * 0.1, size = cell - pad * 2;
      var hop = singing ? Math.abs(Math.sin(clock * 9 + i)) * cell * 0.12 : 0;
      pen.fillStyle = colors[Math.min(i, colors.length - 1)] || '#2fbf71';
      if (i >= colors.length) pen.fillStyle = '#2fbf71';
      pen.strokeStyle = INK;
      pen.lineWidth = 3;
      round(sx * cell + pad, sy * cell + pad - hop, size, size, size * 0.38);
      pen.fill();
      pen.stroke();
      if (i === 0) {
        var ex = dir.x, ey = dir.y, mx = sx * cell + cell / 2, my = sy * cell + cell / 2 - hop;
        [-1, 1].forEach(function (side) {
          var ox = mx + ex * cell * 0.15 + -ey * side * cell * 0.18, oy = my + ey * cell * 0.15 + ex * side * cell * 0.18;
          pen.fillStyle = '#fff';
          pen.beginPath(); pen.arc(ox, oy, cell * 0.12, 0, 7); pen.fill(); pen.stroke();
          pen.fillStyle = INK;
          pen.beginPath(); pen.arc(ox + ex * cell * 0.04, oy + ey * cell * 0.04, cell * 0.05, 0, 7); pen.fill();
        });
        if (Math.sin(clock * 6) > 0.3 && !singing) {
          pen.strokeStyle = '#ff3d5a';
          pen.lineWidth = 3;
          pen.beginPath();
          pen.moveTo(mx + ex * cell * 0.45, my + ey * cell * 0.45);
          pen.lineTo(mx + ex * cell * 0.65, my + ey * cell * 0.65);
          pen.stroke();
        }
      }
    }
    if (singing) {
      pen.font = Math.round(cell * 0.8) + 'px sans-serif';
      pen.textAlign = 'center';
      pen.fillText('🎵', W / 2, H * 0.2 + Math.sin(clock * 5) * 6);
    }
  }

  function loop(ts) {
    if (over) return;
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000);
    last = ts;
    var tick = LEVELS[level.id].tick * slow / 1000;
    if (!paused) {
      clock += dt;
      if (!singing && clock >= nextStep) {
        step();
        nextStep = clock + tick;
      }
    }
    if (over) return;
    draw(singing ? 1 : Math.max(0, Math.min(1, 1 - (nextStep - clock) / tick)));
    frame = requestAnimationFrame(loop);
  }

  function begin() {
    over = false;
    paused = singing = false;
    lives = LIVES;
    slips = 0;
    slow = 1;
    bars = 0;
    bar = [];
    grow = 0;
    clock = 0;
    last = 0;
    nextStep = 1.2;
    dir = { x: 1, y: 0 };
    turns = [];
    snake = [{ x: 3, y: 4 }, { x: 2, y: 4 }, { x: 1, y: 4 }];
    tail = null;
    fit();
    refill();
    drawBar();
    stats();
    A.loadPlayable('guitar');
    MG.say('Steer the snake to a note. Fill the bar with exactly ' + counts(size()) + '!');
    frame = requestAnimationFrame(loop);
  }

  /* ---------- Controls: arrows, swipes, taps and the big buttons ---------- */
  canvas = $('#board');
  pen = canvas.getContext('2d');
  var KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  document.addEventListener('keydown', function (e) {
    var name = KEYS[e.key];
    if (!name || over || $('dialog[open]')) return;
    e.preventDefault();
    turn(name);
  });
  var down = null;
  canvas.addEventListener('pointerdown', function (e) { down = { x: e.clientX, y: e.clientY }; e.preventDefault(); });
  canvas.addEventListener('pointerup', function (e) {
    if (!down || over) return;
    var dx = e.clientX - down.x, dy = e.clientY - down.y;
    down = null;
    if (Math.abs(dx) + Math.abs(dy) < 24) {
      // A tap: turn toward it.
      var r = canvas.getBoundingClientRect(), h = snake[0];
      dx = e.clientX - (r.left + (h.x + 0.5) * cell);
      dy = e.clientY - (r.top + (h.y + 0.5) * cell);
      if (dir.x !== 0) turn(dy < 0 ? 'up' : 'down');
      else turn(dx < 0 ? 'left' : 'right');
      return;
    }
    turn(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
  });
  document.querySelectorAll('.pad-btn').forEach(function (b) {
    b.addEventListener('pointerdown', function (e) { e.preventDefault(); turn(b.getAttribute('data-dir')); });
    b.addEventListener('click', function (e) { if (e.detail === 0) turn(b.getAttribute('data-dir')); });
  });
  MG.onWidthChange(canvas.parentNode, function () { if (!over) fit(); });

  MG.arcade.init({
    id: 'snake',
    levels: [
      { id: 'ta', name: 'Ta and Ta-a', about: 'Quarter notes (1 beat) and half notes (2 beats)' },
      { id: 'ta-long', name: 'Longer snake', about: 'Ta and ta-a again, for five bars' },
      { id: 'whole', name: 'Whole notes', about: 'Add the whole note: 4 beats, a whole bar!' },
      { id: 'hungry', name: 'Hungry snake', about: 'Six bars with whole notes, and a quicker snake' },
      { id: 'rests', name: 'Shh and ti-ti', about: 'Rests and eighth notes, and a faster snake' },
      { id: 'speedy', name: 'Speedy snake', about: 'Everything you know, and the fastest snake!' },
      { id: 'waltz', name: 'Waltz time: 3/4', about: 'Three beats in a bar. Meet the dotted half note: 3 beats' },
      { id: 'six-eight', name: 'Six-eight: 6/8', about: 'Count six eighth notes, felt as two groups of three' },
      { id: 'twelve-eight', name: 'Twelve-eight: 12/8', about: 'Twelve eighths in four groups of three, like a slow blues' }
    ].filter(function (l) { return MG.difficulty.tierOf('snake', l.id); }),
    start: function (which) { level = which; begin(); },
    stop: function () { over = true; cancelAnimationFrame(frame); },
    pause: function () { paused = true; },
    resume: function () { paused = false; }
  });
})();
