/* Groove Hero: play the drums of real grooves. Notes fall down three lanes (kick, snare and
   hi-hat); hit each one as it crosses the line. The band plays bass and keys, and each hit
   plays its drum. Timing is on the audio clock: Perfect within 50 ms, Good within 110 ms. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, A = MG.audio, B = MG.band;

  var LANES = [
    { id: 'kick', name: 'Kick', key: 'F', color: '#ff7a59' },
    { id: 'snare', name: 'Snare', key: 'J', color: '#74c7ff' },
    { id: 'hat', name: 'Hi-hat', key: 'K', color: '#ffc46b' }
  ];
  var KEYS = { f: 0, d: 0, j: 1, k: 2, l: 2, arrowleft: 0, arrowdown: 1, arrowright: 2 };
  var EIGHTHS16 = [0, 2, 4, 6, 8, 10, 12, 14];
  /* style, bpm, bars, and which drums go in which lane */
  var LEVELS = {
    basic: { style: 'rock', bpm: 80, bars: 8, lanes: { kick: 'kick', snare: 'snare' }, guide: true },
    rock: { style: 'rock', bpm: 92, bars: 8, lanes: { kick: 'kick', snare: 'snare', hat: 'hat' } },
    halftime: { style: 'halftime', bpm: 76, bars: 8, lanes: { kick: 'kick', snare: 'snare', hat: 'hat' } },
    disco: { style: 'disco', bpm: 112, bars: 8, lanes: { kick: 'kick', snare: 'snare', open: 'hat' } },
    funk: { style: 'funk', bpm: 94, bars: 8, lanes: { kick: 'kick', snare: 'snare', hat: 'hat' }, hats: EIGHTHS16 },
    shuffle: { style: 'shuffle', bpm: 104, bars: 8, lanes: { kick: 'kick', snare: 'snare', hat: 'hat' } }
  };
  var LANE_OF = { kick: 0, snare: 1, hat: 2 };

  /* Every note of a level: { t (seconds from the music's start), lane }. */
  function notes(levelId) {
    var L = LEVELS[levelId], S = B.STYLES[L.style], step = (60 / L.bpm) * S.beats / S.grid, out = [];
    for (var bar = 0; bar < L.bars; bar++) {
      Object.keys(L.lanes).forEach(function (part) {
        var steps = part === 'hat' && L.hats ? L.hats : S[part] || [];
        steps.forEach(function (s) { out.push({ t: (bar * S.grid + s) * step, lane: LANE_OF[L.lanes[part]] }); });
      });
    }
    return out.sort(function (a, b) { return a.t - b.t || a.lane - b.lane; });
  }
  /* Perfect, Good or nothing for a hit dt seconds from its note. */
  function judge(dt, gentle) {
    var d = Math.abs(dt);
    return d <= (gentle ? 0.07 : 0.05) ? 'perfect' : d <= (gentle ? 0.14 : 0.11) ? 'good' : '';
  }
  function accuracy(c) { var n = c.perfect + c.good + c.miss; return n ? (c.perfect + 0.6 * c.good) / n : 0; }
  function starsFor(acc, gentle) { var t = gentle ? [0.8, 0.6, 0.4] : [0.9, 0.75, 0.55]; return acc >= t[0] ? 3 : acc >= t[1] ? 2 : acc >= t[2] ? 1 : 0; }
  MG.groove = { LEVELS: LEVELS, LANES: LANES, notes: notes, judge: judge, accuracy: accuracy, starsFor: starsFor };

  var level = null, list = [], start = 0, raf = 0, count = null, combo = 0, best = 0, flash = null, running = false, endAt = 0;
  var canvas = $('#lanes'), g = canvas.getContext('2d');

  function size() {
    var w = canvas.parentNode.clientWidth, h = window.innerWidth < 600 ? 420 : 380, dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = h + 'px';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function round(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function draw() {
    var w = canvas.clientWidth, h = canvas.clientHeight, hitY = h - 56, lw = w / 3, now = A.context() ? A.heardTime() - start : -9;
    var speed = (hitY - 10) / 1.7; // a note takes 1.7 seconds to fall to the line
    g.clearRect(0, 0, w, h);
    LANES.forEach(function (l, i) {
      g.fillStyle = i % 2 ? '#1d1840' : '#221c4c';
      g.fillRect(i * lw, 0, lw, h);
      if (l.pressed && now - l.pressed < 0.12) { g.fillStyle = l.color + '44'; g.fillRect(i * lw, 0, lw, h); }
    });
    g.fillStyle = '#fff3e6';
    g.fillRect(0, hitY - 2, w, 4);
    list.forEach(function (n) {
      if (n.state === 'hit') return;
      var y = hitY - (n.t - now) * speed;
      if (y < -20 || y > h + 20) return;
      g.globalAlpha = n.state === 'miss' ? 0.3 : 1;
      g.fillStyle = LANES[n.lane].color;
      round(n.lane * lw + 10, y - 11, lw - 20, 22, 11);
      g.fill();
      g.globalAlpha = 1;
    });
    if (flash && now - flash.at < 0.5) {
      g.fillStyle = flash.kind === 'perfect' ? '#ffc46b' : flash.kind === 'good' ? '#8ff0b0' : '#ff8fa3';
      g.font = '800 22px Nunito, system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillText(flash.kind === 'perfect' ? 'PERFECT' : flash.kind === 'good' ? 'GOOD' : 'MISS', (flash.lane + 0.5) * lw, hitY - 40);
    }
    if (now < 0 && count) { g.fillStyle = '#fff3e6'; g.font = '900 64px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(String(Math.min(4, Math.ceil(-now / (60 / level.bpm)))), w / 2, h / 2); }
  }
  function tick() {
    if (!running) return;
    var now = A.heardTime() - start, late = 0.15;
    list.forEach(function (n) {
      if (!n.state && now - n.t > late) { n.state = 'miss'; count.miss++; combo = 0; flash = { kind: 'miss', lane: n.lane, at: now }; stats(); }
    });
    draw();
    MG.arcade.progress(Math.max(0, Math.min(now, endAt)), endAt, level.name);
    if (now > endAt + 0.8) { done(); return; }
    raf = requestAnimationFrame(tick);
  }
  function stats() {
    var acc = accuracy(count);
    MG.arcade.stats({ Combo: combo, Best: best, Accuracy: count.perfect + count.good + count.miss ? Math.round(acc * 100) + '%' : '–' });
  }
  function hit(lane, e) {
    if (!running || !A.context()) return;
    var t = (e ? A.eventTime(e) : A.heardTime()) - start;
    B.drum(LANES[lane].id === 'hat' && level.style === 'disco' ? 'open' : LANES[lane].id, 0, null, 0.9);
    LANES[lane].pressed = t;
    var pad = $('#pads').children[lane];
    pad.classList.remove('is-hit');
    void pad.offsetWidth;
    pad.classList.add('is-hit');
    var best1 = null;
    list.forEach(function (n) { if (!n.state && n.lane === lane && (!best1 || Math.abs(n.t - t) < Math.abs(best1.t - t))) best1 = n; });
    if (!best1) return;
    var kind = judge(t - best1.t, MG.arcade.gentle());
    if (!kind) return;
    best1.state = 'hit';
    count[kind]++;
    combo++;
    best = Math.max(best, combo);
    flash = { kind: kind, lane: lane, at: t };
    stats();
  }
  function done() {
    running = false;
    cancelAnimationFrame(raf);
    var acc = accuracy(count), stars = starsFor(acc, MG.arcade.gentle());
    MG.arcade.heard(B.STYLES[level.style].name + ' groove at ' + level.bpm + ' BPM: ' + Math.round(acc * 100) + '%', stars > 0, function () {
      var c = A.context();
      B.play(level.style, c.currentTime + 0.1, 2, { bpm: level.bpm });
    });
    MG.arcade.finish({
      stars: stars, title: Math.round(acc * 100) + '% accuracy',
      text: 'Perfect ' + count.perfect + ' · Good ' + count.good + ' · Miss ' + count.miss + ' · Best combo ' + best + '. ' +
        (stars === 3 ? 'You locked in with the band!' : 'Tip: watch the line, not the notes, and let your hand fall with the kick drum.')
    });
  }
  function begin(which) {
    level = Object.assign({ id: which.id, name: which.name }, LEVELS[which.id]);
    list = notes(which.id).map(function (n) { return { t: n.t, lane: n.lane, state: '' }; });
    count = { perfect: 0, good: 0, miss: 0 };
    combo = best = 0;
    flash = null;
    endAt = list[list.length - 1].t;
    size();
    $('#feedback').textContent = level.guide ? 'Kick (F) and snare (J). The hi-hat plays by itself.' : 'Kick (F), snare (J) and hi-hat (K). Get ready…';
    stats();
    A.unlock().then(function (c) {
      var beat = 60 / level.bpm, S = B.STYLES[level.style];
      start = B.countIn(c.currentTime + 0.3, level.bpm, S.beats === 3 ? 3 : 4);
      var len = B.barLength(level.style, level.bpm);
      for (var i = 0; i < level.bars; i++) {
        B.bar(level.style, start + i * len, i, { bpm: level.bpm, mute: { drums: true }, gain: { bass: 0.9, keys: 0.7 } });
        if (level.guide) (S.hat || []).forEach(function (s) { B.drum('hat', start + i * len + s * len / S.grid, null, 0.45); });
      }
      void beat;
      running = true;
      raf = requestAnimationFrame(tick);
    }).catch(function () { $('#feedback').textContent = 'Sound is not available in this browser.'; });
  }

  $('#pads').replaceChildren.apply($('#pads'), LANES.map(function (l, i) {
    var pad = el('button', { type: 'button', class: 'drum-pad', 'data-lane': String(i), style: '--c:' + l.color }, el('b', {}, l.name), el('kbd', {}, l.key));
    pad.addEventListener('pointerdown', function (e) { e.preventDefault(); hit(i, e); });
    return pad;
  }));
  document.addEventListener('keydown', function (e) {
    var lane = KEYS[e.key.toLowerCase()];
    if (lane === undefined || e.repeat || $('#play').hidden || !running) return;
    e.preventDefault();
    hit(lane, e);
  });
  window.addEventListener('resize', function () { if (running) size(); });

  MG.arcade.init({
    id: 'groove',
    levels: [
      { id: 'basic', name: 'Kick and snare', about: 'A rock beat, slow: just the kick and the snare' },
      { id: 'rock', name: 'Rock beat', about: 'Add the hi-hat: eighth notes all the way' },
      { id: 'halftime', name: 'Half-time', about: 'A heavy, slow feel: the snare on beat 3' },
      { id: 'disco', name: 'Four on the floor', about: 'Disco: kick on every beat, open hi-hats between' },
      { id: 'funk', name: 'Funk', about: 'Syncopated kicks and busy hi-hats' },
      { id: 'shuffle', name: 'Shuffle', about: 'A blues shuffle: long-short triplet hi-hats' }
    ].filter(function (l) { return MG.difficulty.tierOf('groove', l.id); }),
    start: begin,
    stop: function () { running = false; cancelAnimationFrame(raf); A.stopAll(); }
  });
  MG.groove.hit = hit;
  MG.groove.state = function () { return { running: running, count: count, list: list, start: start, combo: combo }; };
})();
