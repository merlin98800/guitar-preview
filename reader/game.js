/* Read and Tap: read a rhythm written in music, then tap it on the drum.
   Four clicks count you in, then the clicks keep the beat while you tap each note.
   Rests are silent: no tap there. All timing uses the audio clock. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth;

  /* Pieces of a bar, in sixteenths (4 = a quarter note). rest: a silent piece. */
  var PIECES = {
    q: [{ units: 4 }],
    r: [{ units: 4, rest: true }],
    h: [{ units: 8 }],
    ee: [{ units: 2 }, { units: 2 }],
    w: [{ units: 16 }],
    dq: [{ units: 6 }, { units: 2 }],
    syn: [{ units: 2 }, { units: 4 }, { units: 2 }]
  };
  var NAMES = { 4: 'ta', 8: 'ta-a', 2: 'ti', 16: 'ta-a-a-a', 6: 'ta-i' };
  var LEVELS = {
    quarters: { pieces: ['q', 'q', 'r'], bars: 1, bpm: 76, rounds: 6 },
    halves: { pieces: ['q', 'r', 'h'], bars: 1, bpm: 80, rounds: 6 },
    eighths: { pieces: ['q', 'ee', 'ee', 'h', 'r'], bars: 1, bpm: 80, rounds: 6 },
    two: { pieces: ['q', 'ee', 'h', 'r', 'w'], bars: 2, bpm: 84, rounds: 5 },
    dotted: { pieces: ['q', 'ee', 'dq', 'dq', 'r', 'h'], bars: 2, bpm: 84, rounds: 5 },
    sync: { pieces: ['q', 'ee', 'syn', 'syn', 'dq', 'r'], bars: 2, bpm: 88, rounds: 5 }
  };
  /* How early or late a tap may be, in seconds. */
  var WINDOW = 0.16;

  /* One bar of 16 sixteenths made of the level's pieces. Pieces never cross the middle of the bar,
     so the beats stay easy to see, and every bar has at least two notes. */
  function makeBar(levelId) {
    var L = LEVELS[levelId], bar;
    do {
      bar = [];
      var used = 0;
      while (used < 16) {
        var fit = L.pieces.filter(function (p) {
          var len = PIECES[p].reduce(function (s, x) { return s + x.units; }, 0);
          return used + len <= 16 && (len < 8 || used % 8 === 0) && (len !== 16 || used === 0);
        });
        var piece = PIECES[MG.pick(fit)];
        piece.forEach(function (x) { bar.push({ units: x.units, rest: !!x.rest }); });
        used += piece.reduce(function (s, x) { return s + x.units; }, 0);
      }
    } while (bar.filter(function (x) { return !x.rest; }).length < 2);
    return bar;
  }
  function makeRound(levelId) {
    var bars = [];
    for (var b = 0; b < LEVELS[levelId].bars; b++) bars.push(makeBar(levelId));
    return { bars: bars, onsets: onsets(bars) };
  }
  /* When each note starts, in beats from the start: [{ beat, index }] (index: position among all items). */
  function onsets(bars) {
    var out = [], at = 0, index = 0;
    bars.forEach(function (bar) {
      bar.forEach(function (x) {
        if (!x.rest) out.push({ beat: at / 4, index: index });
        at += x.units;
        index++;
      });
    });
    return out;
  }
  /* Matches taps (in beats) to the notes. Returns { hits: [index of matched note per onset or -1], extra, score }. */
  function judge(list, taps, beatSecs) {
    var used = taps.map(function () { return false; }), hits = [];
    list.forEach(function (o) {
      var best = -1;
      taps.forEach(function (t, i) {
        if (used[i]) return;
        var d = Math.abs(t - o.beat) * beatSecs;
        if (d <= WINDOW && (best < 0 || d < Math.abs(taps[best] - o.beat) * beatSecs)) best = i;
      });
      if (best >= 0) used[best] = true;
      hits.push(best >= 0);
    });
    var got = hits.filter(Boolean).length, extra = used.filter(function (u) { return !u; }).length;
    return { hits: hits, extra: extra, score: Math.max(0, (got - extra * 0.5) / list.length) };
  }
  MG.reader = { LEVELS: LEVELS, PIECES: PIECES, WINDOW: WINDOW, makeBar: makeBar, makeRound: makeRound, onsets: onsets, judge: judge };

  var level = null, round = null, played = 0, slips = 0, drawn = [], start = 0, taps = [], listening = false, frame = 0, tries = 0;
  MG.reader.current = function () { return round && { bars: round.bars, onsets: round.onsets, start: start, beat: beatSecs(), listening: listening }; };

  function beatSecs() { return 60 / LEVELS[level.id].bpm; }
  function totalBeats() { return LEVELS[level.id].bars * 4; }

  function draw() {
    var box = $('#score');
    drawn = MG.notation.render(box, round.bars, { rhythmLine: true, closed: true, oneRow: true, rowHeight: 150, top: 20 });
    // On a phone the score shrinks to fit instead of scrolling; the ta and ti follow.
    var svg = box.querySelector('svg'), w = svg ? Number(svg.getAttribute('width')) : 0, h = svg ? Number(svg.getAttribute('height')) : 0;
    if (svg && w) {
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      svg.style.width = '100%';
      svg.style.height = 'auto';
      box.parentNode.style.width = 'min(100%, ' + w + 'px)';
    }
    var names = $('#syllables');
    names.replaceChildren.apply(names, drawn.map(function (d) {
      return el('span', { class: d.item.rest ? 'is-rest' : null, style: 'left:' + (w ? (d.x / w * 100).toFixed(2) + '%' : d.x + 'px') }, d.item.rest ? 'shh' : NAMES[d.item.units] || '');
    }));
  }
  function mark(index, cls) { var d = drawn[index]; if (d && d.el) d.el.classList.add(cls); }
  function clearMarks() { drawn.forEach(function (d) { if (d.el) d.el.classList.remove('is-now', 'is-hit', 'is-miss'); }); }

  /* Plays the rhythm on the drum, with the clicks, and lights each note as it sounds. */
  function hear() {
    if (!round || listening || !A.context()) return;
    A.stopAll();
    clearMarks();
    var b = beatSecs(), t0 = A.context().currentTime + 0.2 + 4 * b, r = round;
    for (var c = 0; c < 4; c++) A.click(t0 - (4 - c) * b, c === 0);
    for (var k = 0; k < totalBeats(); k++) A.click(t0 + k * b, k % 4 === 0);
    round.onsets.forEach(function (o) {
      S.play('clap', 0, t0 + o.beat * b, 0.2, 0.9);
      MG.arcade.later(function () { if (round === r) { clearMarks(); mark(o.index, 'is-now'); } }, Math.round((t0 - A.context().currentTime + o.beat * b) * 1000));
    });
    MG.arcade.later(function () { if (round === r) clearMarks(); }, Math.round((t0 - A.context().currentTime + totalBeats() * b) * 1000));
    MG.say('Listen and follow the notes. 1, 2, 3, 4…');
  }

  /* Your turn: four clicks, then tap. */
  function go() {
    if (!round || listening || !A.context()) return;
    A.stopAll();
    clearMarks();
    taps = [];
    listening = true;
    var b = beatSecs();
    start = A.context().currentTime + 0.2 + 4 * b;
    for (var c = 0; c < 4; c++) A.click(start - (4 - c) * b, c === 0);
    for (var k = 0; k < totalBeats(); k++) A.click(start + k * b, k % 4 === 0);
    $('#tap').disabled = false;
    $('#go').disabled = $('#hear').disabled = true;
    MG.say('Get ready… 1, 2, 3, 4, then tap!');
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(follow);
  }
  /* Shows the count-in, then which note is now; ends one beat after the last one. */
  function follow() {
    if (!listening) return;
    var now = A.heardTime(), b = beatSecs(), beat = (now - start) / b;
    $('#count').textContent = beat < 0 ? String(Math.min(4, Math.floor(beat + 5))) : '';
    var cur = null;
    round.onsets.forEach(function (o) { if (beat >= o.beat - 0.1) cur = o; });
    drawn.forEach(function (d, i) { if (d.el) d.el.classList.toggle('is-now', !!cur && cur.index === i && beat < totalBeats()); });
    if (beat >= totalBeats() + 0.6) { finishTry(); return; }
    frame = requestAnimationFrame(follow);
  }
  function tap(e) {
    if (e && e.preventDefault) e.preventDefault();
    A.unlock().catch(function () {});
    var pad = $('#tap');
    pad.classList.add('is-hit');
    setTimeout(function () { pad.classList.remove('is-hit'); }, 90);
    if (!listening) return;
    var when = A.eventTime(e);
    if (when < start - WINDOW) return; // still counting in
    S.play('kick', 0, 0, 0.2, 0.6);
    taps.push((when - start) / beatSecs());
  }
  function finishTry() {
    listening = false;
    cancelAnimationFrame(frame);
    $('#tap').disabled = true;
    $('#go').disabled = $('#hear').disabled = false;
    $('#count').textContent = '';
    var r = round, res = judge(r.onsets, taps, beatSecs());
    clearMarks();
    r.onsets.forEach(function (o, i) { mark(o.index, res.hits[i] ? 'is-hit' : 'is-miss'); });
    var good = res.score >= 0.8 && res.hits.every(Boolean);
    if (good) {
      r.done = true;
      played++;
      if (tries) slips++;
      A.feedback(true);
      MG.fx.burst($('#score'), '#fff1a0', 30);
      MG.say(res.extra ? 'Every note! Watch out for extra taps on the rests.' : MG.pick(['Perfect reading!', 'Right on time!', 'You read it like a drummer!']), 'good');
      MG.arcade.heard('Rhythm: ' + r.bars.map(function (bar) { return bar.map(function (x) { return x.rest ? 'shh' : NAMES[x.units]; }).join(' '); }).join(' | '), !tries, function () { hear(); });
      stats();
      MG.arcade.later(function () { if (round === r) next(); }, 2200);
    } else {
      tries++;
      A.feedback(false);
      var missed = res.hits.filter(function (h) { return !h; }).length;
      var extra = res.extra + (res.extra === 1 ? ' tap was' : ' taps were') + ' extra';
      MG.say((missed ? missed + (missed === 1 ? ' note was' : ' notes were') + ' missed (the red ones)' + (res.extra ? ', and ' + extra : '') : 'Every note, but ' + extra) +
        '. Press 👂 Hear it, then try again!', 'bad');
      $('#skip').hidden = tries < 2;
    }
  }

  function stats() {
    var n = LEVELS[level.id].rounds;
    MG.arcade.stats({ Rhythm: Math.min(played + 1, n) + '/' + n, Retries: slips });
    MG.arcade.progress(played, n, 'Rhythm ' + Math.min(played + 1, n) + ' of ' + n);
  }
  function newRound() {
    round = makeRound(level.id);
    tries = 0;
    listening = false;
    $('#skip').hidden = true;
    $('#tap').disabled = true;
    $('#go').disabled = $('#hear').disabled = false;
    draw();
    stats();
    MG.say('Read the rhythm. Press 🥁 Tap it when you are ready, or 👂 Hear it first.');
  }
  function next() {
    var n = LEVELS[level.id].rounds;
    if (played >= n) {
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : slips === 0 ? 3 : slips <= 2 ? 2 : slips <= 4 ? 1 : 0;
      round = null;
      MG.arcade.finish({
        stars: stars, title: n + ' rhythms read',
        text: stars === 3 ? 'You can read rhythms! That is the first step to reading music.' : 'Tip: say the rhythm words out loud (ta, ti-ti, shh) before you tap.'
      });
    } else newRound();
  }

  $('#hear').addEventListener('click', function () { A.unlock().then(hear).catch(function () {}); });
  $('#go').addEventListener('click', function () { A.unlock().then(go).catch(function () {}); });
  $('#tap').addEventListener('pointerdown', tap);
  $('#tap').addEventListener('click', function (e) { if (e.detail === 0) tap(e); });
  $('#skip').addEventListener('click', function () {
    if (!round || round.done || listening) return;
    round.done = true;
    played++;
    slips++;
    MG.arcade.heard('A rhythm you skipped', false, hear);
    next();
  });
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' || e.repeat || !listening || $('dialog[open]')) return;
    e.preventDefault();
    tap(e);
  });
  MG.onWidthChange && MG.onWidthChange($('#score'), function () { if (round) draw(); });

  MG.arcade.init({
    id: 'reader',
    levels: [
      { id: 'quarters', name: 'Ta and shh', about: 'Quarter notes and quarter rests' },
      { id: 'halves', name: 'Long notes', about: 'Add half notes: ta-a, two beats' },
      { id: 'eighths', name: 'Ti-ti', about: 'Two quick eighth notes in one beat' },
      { id: 'two', name: 'Two bars', about: 'Longer rhythms, with whole notes' },
      { id: 'dotted', name: 'Dotted notes', about: 'Ta-i ti: a dotted quarter and an eighth' },
      { id: 'sync', name: 'Off the beat', about: 'Syncopation: ti-ta-ti' }
    ],
    start: function (which) { level = which; played = slips = 0; newRound(); },
    stop: function () { round = null; listening = false; cancelAnimationFrame(frame); A.stopAll(); }
  });
})();
