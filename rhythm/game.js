/* Play the Rhythm */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var MEASURES = 4;
  var ROUNDS = 3; // rhythms in each level

  /* Rhythm patterns. Positive = note, negative = rest, in sixteenths.
     starts: positions in the measure where the pattern may begin. */
  var BEATS = [0, 4, 8, 12];
  var P = {
    w: { items: [16], starts: [0] },
    h: { items: [8], starts: [0, 8] },
    q: { items: [4], starts: BEATS },
    wr: { items: [-16], starts: [0] },
    hr: { items: [-8], starts: [0, 8] },
    qr: { items: [-4], starts: BEATS },
    ee: { items: [2, 2], starts: BEATS },
    er: { items: [2, -2], starts: BEATS },
    re: { items: [-2, 2], starts: BEATS },
    ssss: { items: [1, 1, 1, 1], starts: BEATS },
    ess: { items: [2, 1, 1], starts: BEATS },
    sse: { items: [1, 1, 2], starts: BEATS },
    rsss: { items: [-1, 1, 1, 1], starts: BEATS },
    hd: { items: [12], starts: [0, 4] },
    qde: { items: [6, 2], starts: [0, 4, 8] }
  };

  /* must: each inner list is one new value, and one of its patterns always appears. */
  var STAGES = [
    { name: '1: Whole notes', add: ['w'], must: [['w']] },
    { name: '2: Half notes', add: ['h'], must: [['h']] },
    { name: '3: Quarter notes', add: ['q'], must: [['q']] },
    { name: '4: Rests', add: ['wr', 'hr', 'qr'], must: [['wr'], ['hr'], ['qr']] },
    { name: '5: Eighth notes and rests', add: ['ee', 'er', 're'], must: [['ee'], ['er', 're']] },
    { name: '6: Sixteenth notes and rests', add: ['ssss', 'ess', 'sse', 'rsss'], must: [['ssss', 'ess', 'sse'], ['rsss']] },
    { name: '7a: Dotted half notes', add: ['hd'], must: [['hd']] },
    { name: '7b: Dotted quarter notes', add: ['qde'], must: [['qde']] }
  ];

  function length(p) {
    return p.items.reduce(function (sum, n) { return sum + Math.abs(n); }, 0);
  }

  function makeMeasure(pool, must) {
    var slots = [];
    if (must) slots.push({ at: MG.pick(P[must].starts), p: P[must] });
    var pos = 0;
    while (pos < 16) {
      var here = slots.filter(function (s) { return s.at === pos; })[0];
      if (!here) {
        var next = slots.reduce(function (n, s) { return s.at > pos ? Math.min(n, s.at) : n; }, 16);
        var fits = pool.filter(function (k) {
          return k !== 'wr' && P[k].starts.indexOf(pos) >= 0 && pos + length(P[k]) <= next;
        });
        here = { at: pos, p: P[MG.pick(fits)] };
        slots.push(here);
      }
      pos += length(here.p);
    }
    slots.sort(function (a, b) { return a.at - b.at; });
    return slots.reduce(function (out, s) { return out.concat(s.p.items); }, [])
      .map(function (n) { return { units: Math.abs(n), rest: n < 0 }; });
  }

  function silent(measure) { return measure.every(function (n) { return n.rest; }); }

  /* Always four complete 4/4 measures containing every value new to the stage. */
  function makeExercise(stage) {
    var pool = [];
    for (var i = 0; i <= stage; i++) pool = pool.concat(STAGES[i].add);
    var musts = STAGES[stage].must.map(MG.pick);
    while (musts.length < MEASURES) musts.push(null);
    // Filling never picks a whole rest, so later stages sometimes get one here.
    if (stage > 3 && Math.random() < 0.2) musts[MEASURES - 1] = 'wr';
    var measures = MG.shuffle(musts).map(function (must) {
      var m;
      do { m = makeMeasure(pool, must); } while (silent(m) && must !== 'wr');
      return m;
    });
    // Begin with something to play.
    if (silent(measures[0])) measures.push(measures.shift());
    return measures;
  }

  var ACTIONS = {
    clap: 'Clap', legs: 'Pat legs', shoulder: 'Pat shoulder', foot: 'Tap foot', snap: 'Snap'
  };
  var KINDS = Object.keys(ACTIONS);

  /* Level 1: one movement. Level 2: two, changing by measure.
     Level 3: three, level 4: all five, changing from note to note. */
  function assignActions(measures, level, first) {
    var start = first === 'any' ? MG.pick(KINDS) : first;
    var count = [1, 2, 3, 5][level - 1];
    var set = [start].concat(MG.shuffle(KINDS.filter(function (k) { return k !== start; }))).slice(0, count);
    var n = 0;
    measures.forEach(function (m, mi) {
      m.forEach(function (item) {
        if (item.rest) return;
        item.action = level <= 2 ? set[mi % set.length] : set[n % set.length];
        n++;
      });
    });
  }

  /* Pairs each tap with the closest free note. Times are in seconds. */
  function scoreTaps(onsets, taps, beat) {
    var gap = Infinity;
    for (var i = 1; i < onsets.length; i++) gap = Math.min(gap, onsets[i] - onsets[i - 1]);
    var windowSize = Math.min(0.2, gap / 2, beat / 2);
    var results = onsets.map(function () { return null; });
    var extra = 0;
    taps.forEach(function (t) {
      var best = -1;
      onsets.forEach(function (o, i) {
        if (results[i] === null && Math.abs(t - o) <= windowSize &&
            (best < 0 || Math.abs(t - o) < Math.abs(t - onsets[best]))) best = i;
      });
      if (best < 0) extra++; else results[best] = t - onsets[best];
    });
    return { results: results, extra: extra, window: windowSize };
  }

  MG.rhythm = { STAGES: STAGES, P: P, makeExercise: makeExercise, assignActions: assignActions, scoreTaps: scoreTaps, KINDS: KINDS };

  function starsFor(hits, notes, extra) {
    var share = Math.max(0, hits - Math.max(0, extra - 1)) / notes;
    return share >= 0.9 ? 3 : share >= 0.7 ? 2 : share >= 0.45 ? 1 : 0;
  }
  MG.rhythm.starsFor = starsFor;

  // Simple figures; the coral dot shows where the sound is made.
  function icon(kind) {
    var spot = { clap: [24, 21], legs: [24, 31], shoulder: [17, 16], foot: [34, 44], snap: [39, 8] }[kind];
    var arms = {
      clap: 'M24 17L14 22L24 21M24 17L34 22L24 21',
      legs: 'M24 16L14 23L20 31M24 16L34 23L28 31',
      shoulder: 'M24 16L34 23L17 16M24 16L14 25L15 30',
      foot: 'M24 16L15 23L14 30M24 16L33 23L34 30',
      snap: 'M24 16L34 19L39 9M24 16L14 23L14 30'
    }[kind];
    var legs = kind === 'foot' ? 'M24 29L19 44H15M24 29L31 35L30 43L36 41' : 'M24 29L18 44H14M24 29L30 44H34';
    return '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="24" cy="8" r="4.5"/><path d="M24 13V29' + arms + legs + '"/>' +
      '<circle cx="' + spot[0] + '" cy="' + spot[1] + '" r="3.6" fill="#FF7A59" stroke="#8A2F7F" stroke-width="1.4"/></svg>';
  }

  /* ---------- The coach ---------- */
  /* Joints: le/lh left elbow and hand, re/rh right, lk/lf left knee and foot, rk/rf right.
     Left and right are as you see them. */
  var IDLE = { le: [52, 132], lh: [58, 165], re: [148, 132], rh: [142, 165], lk: [85, 205], lf: [82, 244], rk: [115, 205], rf: [118, 244] };
  function pose(changes) {
    var p = {};
    Object.keys(IDLE).forEach(function (k) { p[k] = changes[k] || IDLE[k]; });
    return p;
  }
  /* wind = getting ready, hit = the moment of the sound, at = where it is made */
  var POSES = {
    clap: { at: [100, 118], wind: pose({ le: [50, 118], lh: [66, 104], re: [150, 118], rh: [134, 104] }), hit: pose({ le: [60, 130], lh: [95, 118], re: [140, 130], rh: [105, 118] }) },
    legs: { at: [100, 180], wind: pose({ le: [48, 118], lh: [62, 138], re: [152, 118], rh: [138, 138] }), hit: pose({ le: [56, 138], lh: [84, 180], re: [144, 138], rh: [116, 180] }) },
    shoulder: { at: [76, 98], wind: pose({ re: [152, 118], rh: [132, 84] }), hit: pose({ re: [136, 134], rh: [78, 100] }) },
    foot: { at: [136, 248], wind: pose({ rk: [132, 196], rf: [134, 226] }), hit: pose({ rk: [124, 203], rf: [130, 244] }) },
    snap: { at: [164, 62], wind: pose({ re: [156, 122], rh: [152, 90] }), hit: pose({ re: [154, 108], rh: [162, 66] }) }
  };

  function mix(a, b, k) {
    var out = {};
    Object.keys(a).forEach(function (j) {
      out[j] = [a[j][0] + (b[j][0] - a[j][0]) * k, a[j][1] + (b[j][1] - a[j][1]) * k];
    });
    return out;
  }

  /* prev/next: { kind, in } where in = seconds until (or since) that movement. */
  function coachPose(prev, next) {
    var p = IDLE;
    if (prev && prev.in < 0.6) p = mix(IDLE, POSES[prev.kind].hit, Math.exp(-Math.max(0, prev.in - 0.07) * 9));
    if (next && next.in < 0.3) {
      var m = POSES[next.kind];
      p = next.in > 0.1 ? mix(p, m.wind, 1 - (next.in - 0.1) / 0.2) : mix(m.wind, m.hit, 1 - next.in / 0.1);
    }
    return p;
  }

  function buildCoach() {
    $('#coach').innerHTML =
      '<svg viewBox="0 0 200 262" aria-hidden="true"><ellipse cx="100" cy="250" rx="66" ry="8" fill="#000" opacity=".35"/>' +
      '<g id="figure" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<path id="c-legs" stroke="#5A3FA8" stroke-width="19"/><path id="c-shoes" stroke="#FFC46B" stroke-width="13"/>' +
      '<path d="M82 96Q100 88 118 96L115 164Q100 170 85 164Z" fill="#FF7A59" stroke="#FF7A59" stroke-width="16"/>' +
      '<path d="M100 138Q88 120 91 115Q100 110 109 115Q112 120 100 138Z" fill="#FFC46B"/>' +
      '<path d="M100 72V88" stroke="#C98A5E" stroke-width="15"/>' +
      '<circle cx="100" cy="48" r="27" fill="#DDA071"/>' +
      '<path d="M72 49Q66 17 99 15Q134 14 129 49Q123 33 106 32Q86 37 72 49Z" fill="#2B1420"/>' +
      '<circle cx="90" cy="49" r="3" fill="#2B1420"/><circle cx="110" cy="49" r="3" fill="#2B1420"/>' +
      '<path d="M90 59Q100 68 110 59" stroke="#2B1420" stroke-width="3"/>' +
      '<path id="c-arms-edge" stroke="#2A1036" stroke-width="20"/><path id="c-arms" stroke="#FFF3E6" stroke-width="14"/>' +
      '<circle id="c-lh" r="11" fill="#DDA071" stroke="#2A1036" stroke-width="3"/><circle id="c-rh" r="11" fill="#DDA071" stroke="#2A1036" stroke-width="3"/></g>' +
      '<g id="c-spark" stroke="#FFC46B" stroke-width="4" stroke-linecap="round" opacity="0">' +
      [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { return '<path d="M0 -15V-26" transform="rotate(' + a + ')"/>'; }).join('') + '</g></svg>';
  }

  function drawCoach(prev, next, bob) {
    var p = coachPose(prev, next);
    var pt = function (a) { return a[0].toFixed(1) + ' ' + a[1].toFixed(1); };
    var arms = 'M77 98L' + pt(p.le) + 'L' + pt(p.lh) + 'M123 98L' + pt(p.re) + 'L' + pt(p.rh);
    $('#c-arms').setAttribute('d', arms);
    $('#c-arms-edge').setAttribute('d', arms);
    $('#c-legs').setAttribute('d', 'M90 165L' + pt(p.lk) + 'L' + pt(p.lf) + 'M110 165L' + pt(p.rk) + 'L' + pt(p.rf));
    $('#c-shoes').setAttribute('d', 'M' + pt(p.lf) + 'l-12 2M' + pt(p.rf) + 'l12 2');
    ['lh', 'rh'].forEach(function (h) {
      $('#c-' + h).setAttribute('cx', p[h][0]);
      $('#c-' + h).setAttribute('cy', p[h][1]);
    });
    $('#figure').setAttribute('transform', 'translate(0 ' + (MG.arcade.calm ? 0 : bob * 3).toFixed(2) + ')');
    var flash = prev ? Math.max(0, 1 - prev.in / 0.3) : 0;
    $('#c-spark').setAttribute('opacity', flash.toFixed(2));
    if (flash) {
      var at = POSES[prev.kind].at;
      $('#c-spark').setAttribute('transform', 'translate(' + at + ') scale(' + (1.5 - flash * 0.7).toFixed(2) + ')');
    }
  }

  var demoId = 0;
  function demo(kind) {
    if (run) return;
    MG.audio.unlock().then(function (ctx) {
      if (run) return;
      var id = ++demoId;
      var at = ctx.currentTime + 0.3;
      MG.audio.action(kind, at);
      (function step() {
        if (id !== demoId || run) return;
        var t = MG.audio.heardTime();
        drawCoach(t >= at ? { kind: kind, in: t - at } : null, t < at ? { kind: kind, in: at - t } : null, 0);
        if (t < at + 1) requestAnimationFrame(step);
      })();
    }).catch(function () { MG.say('Sound is not available in this browser.', 'bad'); });
  }

  /* ---------- The game ---------- */
  var measures = [], timeline = [], run = null, calibrating = null, stage = 0, listened = false, playedAlong = false;
  var rhythm = 0, scores = []; // the current rhythm (from 0) and the score for each one
  var offset = Number(MG.store.get('tapOffset', 0)) || 0;

  function draw() {
    stop();
    var inner = $('#score');
    inner.replaceChildren();
    var holder = el('div', {});
    inner.appendChild(holder);
    var TOP = 70;
    var drawn = MG.notation.render(holder, measures, {
      rhythmLine: true, minNoteWidth: 64, closed: true, top: TOP, rowHeight: 180
    });
    var at = 0;
    timeline = drawn.map(function (d) {
      var entry = { item: d.item, el: d.el, start: at, label: null, x: d.x, y: d.y, row: d.row };
      at += d.item.units;
      if (!d.item.rest) {
        entry.label = el('div', { class: 'move', style: 'left:' + d.x + 'px;top:' + (d.y - TOP + 2) + 'px' });
        entry.label.innerHTML = icon(d.item.action);
        entry.label.appendChild(el('span', {}, ACTIONS[d.item.action]));
        entry.label.appendChild(el('span', { class: 'mark' }));
        inner.appendChild(entry.label);
      }
      return entry;
    });
    inner.appendChild(el('div', { id: 'playhead', hidden: true }));
  }

  function guideSteps() {
    $('#listen').classList.toggle('primary', !listened);
    $('#play-along').classList.toggle('primary', listened && !playedAlong);
    $('#practice').classList.toggle('primary', playedAlong && !scores[rhythm]);
    $('#next').hidden = !scores[rhythm];
    $('#next').textContent = rhythm + 1 < ROUNDS ? 'Next rhythm' : 'See my stars';
  }

  function newRhythm() {
    measures = makeExercise(stage);
    // Each rhythm adds a movement, unless the player has chosen how many.
    assignActions(measures, +$('#moves').value || rhythm + 1, $('#movement').value);
    listened = playedAlong = false;
    scores[rhythm] = null;
    draw();
    guideSteps();
    showProgress();
    MG.say((rhythm ? 'Rhythm ' + (rhythm + 1) + '! ' : '') + 'Step 1: press Listen and watch your coach.');
  }

  function showProgress() {
    MG.arcade.stats({ Tempo: $('#tempo').value });
    MG.arcade.progress(scores.filter(Boolean).length, ROUNDS, 'Rhythm ' + (rhythm + 1) + ' of ' + ROUNDS);
  }

  function nextRhythm() {
    if (!scores[rhythm]) return;
    stop();
    if (rhythm + 1 < ROUNDS) {
      rhythm++;
      newRhythm();
      window.scrollTo(0, 0);
      return;
    }
    var sum = function (key) { return scores.reduce(function (n, s) { return n + s[key]; }, 0); };
    var stars = starsFor(sum('hits'), sum('notes'), sum('extra'));
    MG.arcade.finish({
      stars: stars, title: ['Keep practising!', 'Good start!', 'Great rhythm!', 'Right on the beat!'][stars],
      text: 'You matched ' + sum('hits') + ' of ' + sum('notes') + ' notes in three rhythms.' + (stars < 3 ? ' Try a slower tempo, or listen once more.' : '')
    });
  }

  function clearMarks() {
    timeline.forEach(function (t) {
      t.el.classList.remove('is-now', 'is-hit', 'is-miss');
      if (t.label) {
        t.label.classList.remove('is-now', 'is-hit');
        t.label.querySelector('.mark').textContent = '';
      }
    });
  }

  function setBusy(on) {
    ['#listen', '#play-along', '#practice', '#next', '#calibrate', '#tempo', '#moves', '#movement'].forEach(function (s) { $(s).disabled = on; });
    Array.prototype.forEach.call($('#moves-list').children, function (b) { b.disabled = on; });
    $('#stop').disabled = !on;
  }

  function showBeat(n) {
    Array.prototype.forEach.call($('#beats').children, function (b, i) { b.classList.toggle('on', i === n); });
  }

  function stop() {
    if (run) cancelAnimationFrame(run.frame);
    run = calibrating = null;
    demoId++;
    MG.audio.stopAll();
    setBusy(false);
    $('#tap').disabled = true;
    $('#tap').hidden = true;
    $('#prompt').textContent = 'Ready';
    showBeat(-1);
    drawCoach(null, null, 0);
    if ($('#playhead')) $('#playhead').hidden = true;
    timeline.forEach(function (t) {
      t.el.classList.remove('is-now');
      if (t.label) t.label.classList.remove('is-now');
    });
  }

  function prepare() {
    stop();
    clearMarks();
    setBusy(true);
    var pending = { frame: 0 };
    run = pending;
    return MG.audio.unlock().then(function (ctx) {
      return run === pending ? ctx : null; // Stop or New Round was pressed meanwhile
    }).catch(function () {
      if (run === pending) {
        stop();
        MG.say('Sound is not available in this browser.', 'bad');
      }
      return null;
    });
  }

  function begin(mode) {
    prepare().then(function (ctx) {
      if (!ctx) return;
      var beat = 60 / +$('#tempo').value;
      var countIn = ctx.currentTime + 0.15;
      var first = countIn + 4 * beat;
      for (var b = 0; b < 4 + MEASURES * 4; b++) MG.audio.click(countIn + b * beat, b % 4 === 0);
      if (mode === 'listen') {
        timeline.forEach(function (t) {
          if (!t.item.rest) MG.audio.action(t.item.action, first + t.start * beat / 4);
        });
      }
      var notes = timeline.filter(function (t) { return !t.item.rest; });
      run = {
        mode: mode, beat: beat, countIn: countIn, first: first, end: first + MEASURES * 4 * beat,
        taps: [], now: -1, frame: 0, notes: notes,
        onsets: notes.map(function (t) { return first + t.start * beat / 4; })
      };
      if (mode === 'practice') {
        $('#tap').textContent = 'Tap';
        $('#tap').hidden = false;
        $('#tap').disabled = false;
      }
      MG.say({
        listen: 'Watch your coach. Each movement happens once, when its note starts.',
        play: 'Move with your coach! Do each movement once, then count its beats. Count rests silently.',
        practice: 'Tap the drum (or press Space) as each note starts. Do not tap on rests.'
      }[mode]);
      frame();
    });
  }

  function moveCoach(t) {
    var r = run, prev = null, next = null;
    for (var i = 0; i < r.onsets.length; i++) {
      var kind = r.notes[i].item.action;
      if (r.onsets[i] <= t) prev = { kind: kind, in: t - r.onsets[i] };
      else { next = { kind: kind, in: r.onsets[i] - t }; break; }
    }
    drawCoach(prev, next, -Math.abs(Math.sin(Math.PI * (t - r.countIn) / r.beat)));
  }

  function movePlayhead(index, units) {
    var cur = timeline[index], after = timeline[index + 1];
    var line = $('#playhead');
    var end = after && after.row === cur.row ? after.x : cur.x + 50;
    var k = Math.min(1, (units - cur.start) / cur.item.units);
    line.hidden = false;
    line.style.transform = 'translate(' + (cur.x + (end - cur.x) * k).toFixed(1) + 'px,' + (cur.y + 8) + 'px)';
  }

  function frame() {
    if (!run) return;
    var t = MG.audio.heardTime();
    var r = run;
    moveCoach(t);
    if (t < r.first) {
      var c = Math.floor((t - r.countIn) / r.beat);
      showBeat(c);
      $('#prompt').textContent = c >= 0 ? 'Count in: ' + (c + 1) : 'Get ready';
    } else if (t < r.end) {
      var units = (t - r.first) / r.beat * 4;
      showBeat(Math.floor(units / 4) % 4);
      var index = timeline.length - 1;
      while (index > 0 && timeline[index].start > units) index--;
      movePlayhead(index, units);
      if (index !== r.now) {
        var prev = timeline[r.now];
        if (prev) {
          prev.el.classList.remove('is-now');
          if (prev.label) prev.label.classList.remove('is-now');
        }
        r.now = index;
        var cur = timeline[index];
        cur.el.classList.add('is-now');
        if (cur.label) cur.label.classList.add('is-now');
        follow(cur.el);
      }
      var item = timeline[index].item;
      var total = item.units / 4;
      var count = Math.floor((units - timeline[index].start) / 4) + 1;
      $('#prompt').textContent = (item.rest ? 'Rest' : ACTIONS[item.action]) +
        (total >= 2 ? ': beat ' + Math.min(count, Math.ceil(total)) + ' of ' + Math.ceil(total) : '');
    } else if (t > r.end + (r.mode === 'practice' ? 0.3 + Math.max(0, offset) : 0)) {
      finish(r);
      return;
    }
    r.frame = requestAnimationFrame(frame);
  }

  /* Keeps the current note in view. */
  function follow(node) {
    var box = $('#scroller').getBoundingClientRect();
    var n = node.getBoundingClientRect();
    if (n.left < box.left + 20 || n.right > box.right - 40) $('#scroller').scrollLeft += n.left - box.left - 60;
    var floor = window.innerHeight - ($('#tap').hidden ? 30 : 190);
    if (n.top < 170 || n.bottom > floor) window.scrollBy(0, n.top - Math.max(190, floor / 2));
  }

  function verdict(diff, windowSize) {
    return Math.abs(diff) <= windowSize / 2 ? 'Great' : diff < 0 ? 'Early' : 'Late';
  }

  function finish(r) {
    stop();
    if (r.mode === 'listen') {
      listened = true;
      guideSteps();
      MG.say('Step 2: press Play Along and move with your coach.', 'good');
      return;
    }
    if (r.mode === 'play') {
      listened = playedAlong = true;
      guideSteps();
      MG.say('Well done! Step 3: press Tap to Practice to earn stars.', 'good');
      return;
    }
    var score = scoreTaps(r.onsets, r.taps, r.beat);
    var hits = 0;
    r.notes.forEach(function (t, i) {
      var diff = score.results[i];
      var hit = diff !== null;
      if (hit) hits++;
      t.el.classList.toggle('is-hit', hit);
      t.el.classList.toggle('is-miss', !hit);
      t.label.querySelector('.mark').textContent = hit ? verdict(diff, score.window) : 'Missed';
    });
    var stars = starsFor(hits, r.notes.length, score.extra);
    var text = 'You matched ' + hits + ' of ' + r.notes.length + ' notes' +
      (score.extra ? ', with ' + score.extra + ' extra tap' + (score.extra > 1 ? 's' : '') : '') + '.';
    if (!stars) {
      MG.say(text + ' Listen again or choose a slower tempo, then have another go!');
      return;
    }
    // Practising again keeps the better score.
    var now = { hits: hits, notes: r.notes.length, extra: score.extra };
    var best = scores[rhythm];
    if (!best || now.hits - now.extra > best.hits - best.extra) scores[rhythm] = now;
    listened = playedAlong = true;
    guideSteps();
    showProgress();
    MG.say(text + (rhythm + 1 < ROUNDS ? ' Ready for the next rhythm?' : ' You finished all three rhythms!'), 'good');
    MG.fx.confetti();
    $('#next').focus({ preventScroll: true });
    $('#next').scrollIntoView({ block: 'center', behavior: MG.arcade.calm ? 'auto' : 'smooth' });
  }

  /* Calibration: tap with eight clicks; the middle difference becomes the offset. */
  function calibrate() {
    prepare().then(function (ctx) {
      if (!ctx) return;
      var beat = 0.75;
      var first = ctx.currentTime + 0.8;
      var pending = run;
      for (var i = 0; i < 8; i++) MG.audio.click(first + i * beat, false);
      calibrating = { first: first, beat: beat, diffs: [] };
      $('#prompt').textContent = 'Tap with each click';
      $('#tap').textContent = 'Tap';
      $('#tap').hidden = false;
      $('#tap').disabled = false;
      MG.say('Tap along with all eight clicks. This adjusts for your device or headphones.');
      (function wait() {
        if (run !== pending) return;
        if (ctx.currentTime < first + 8 * beat) { pending.frame = requestAnimationFrame(wait); return; }
        var diffs = calibrating.diffs.sort(function (a, b) { return a - b; });
        stop();
        if (diffs.length < 5) { MG.say('Not enough taps to adjust the timing. Please try again.', 'bad'); return; }
        offset = diffs[Math.floor(diffs.length / 2)];
        MG.store.set('tapOffset', offset);
        MG.say('Timing adjusted by ' + Math.round(offset * 1000) + ' milliseconds. Strum Along uses it too.', 'good');
      })();
    });
  }

  /* Shows the result of each tap straight away. */
  function markTap(time) {
    var before = scoreTaps(run.onsets, run.taps, run.beat);
    run.taps.push(time);
    var after = scoreTaps(run.onsets, run.taps, run.beat);
    var hit = -1;
    after.results.forEach(function (d, i) { if (d !== null && before.results[i] === null) hit = i; });
    if (hit < 0) { $('#tap').textContent = 'Extra tap'; return; }
    var word = verdict(after.results[hit], after.window);
    var note = run.notes[hit];
    note.el.classList.add('is-hit');
    note.label.classList.add('is-hit');
    note.label.querySelector('.mark').textContent = word;
    $('#tap').textContent = word + '!';
    MG.fx.burst(note.label, word === 'Great' ? '#ffc46b' : '#74c7ff', word === 'Great' ? 20 : 8);
  }

  function tap(e) {
    var t = MG.audio.eventTime(e);
    if (calibrating) {
      var n = Math.round((t - calibrating.first) / calibrating.beat);
      if (n >= 0 && n < 8) calibrating.diffs.push(t - calibrating.first - n * calibrating.beat);
    } else if (run && run.mode === 'practice') {
      var adjusted = t - offset;
      // Taps during the count-in are warm-up, not mistakes.
      if (adjusted > run.first - run.beat / 2) markTap(adjusted);
    } else return;
    $('#tap').classList.add('hit');
    setTimeout(function () { $('#tap').classList.remove('hit'); }, 90);
  }

  buildCoach();
  drawCoach(null, null, 0);
  KINDS.forEach(function (k) {
    $('#movement').appendChild(el('option', { value: k }, ACTIONS[k]));
    $('#moves-list').appendChild(el('button', { type: 'button', class: 'chip', onclick: function () { demo(k); } }, ACTIONS[k]));
  });
  ['#moves', '#movement'].forEach(function (s) { $(s).addEventListener('change', newRhythm); });
  $('#tempo').addEventListener('input', function () {
    $('#tempo-value').textContent = this.value;
    MG.arcade.stats({ Tempo: this.value });
  });
  $('#listen').addEventListener('click', function () { begin('listen'); });
  $('#play-along').addEventListener('click', function () { begin('play'); });
  $('#practice').addEventListener('click', function () { begin('practice'); });
  $('#next').addEventListener('click', nextRhythm);
  $('#calibrate').addEventListener('click', calibrate);
  $('#stop').addEventListener('click', function () { stop(); MG.say('Stopped.'); });
  $('#tap').addEventListener('pointerdown', function (e) { e.preventDefault(); tap(e); });
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' || $('#tap').disabled || (e.target.closest && e.target.closest('#stop, header, summary'))) return;
    e.preventDefault();
    if (!e.repeat) tap(e);
  });
  // Browsers pause animation in hidden tabs, so stop rather than lose the place.
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && run) { stop(); MG.say('Stopped.'); }
  });
  MG.onWidthChange($('#scroller'), function () {
    if (!$('#play').hidden && measures.length) draw();
  });

  MG.arcade.init({
    id: 'rhythm',
    heading: 'Choose a stage',
    levels: STAGES.map(function (s) {
      var parts = s.name.split(': ');
      return {
        id: 's' + parts[0], name: parts[1],
        about: { 1: 'Four beats each', 2: 'Two beats each', 3: 'One beat each', 4: 'Count the silence', 5: 'Two to a beat', 6: 'Four to a beat', '7a': 'Three beats each', '7b': 'One and a half beats each' }[parts[0]]
      };
    }),
    start: function (level) {
      stage = STAGES.map(function (s) { return 's' + s.name.split(':')[0]; }).indexOf(level.id);
      rhythm = 0;
      scores = [];
      newRhythm();
    },
    stop: stop,
    // So the space bar taps the drum instead of pressing Menu.
    resume: function () { if (!$('#tap').disabled) $('#tap').focus({ preventScroll: true }); }
  });
})();
