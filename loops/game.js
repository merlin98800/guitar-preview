/* Loop Station: build a song from loops. The loop is two bars long and goes round and round.
   Choose an instrument, press Record, and play the pads during one loop: your notes are kept
   as a layer, snapped to the nearest half beat. Stack layers to make a song. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth;

  var STEPS = 16, BPM = 92;
  /* Each instrument has four pads: [voice, midi, label]. */
  var INSTRUMENTS = {
    drums: { name: 'Drums', face: '🥁', pads: [['kick', 36, 'Boom'], ['clap', 60, 'Clap'], ['shaker', 60, 'Shake'], ['croak', 60, 'Ribbit']] },
    bass: { name: 'Bass', face: '🎸', pads: [['bass', 36, 'C'], ['bass', 40, 'E'], ['bass', 43, 'G'], ['bass', 45, 'A']] },
    bells: { name: 'Bells', face: '🔔', pads: [['bell', 72, 'C'], ['bell', 76, 'E'], ['bell', 79, 'G'], ['bell', 81, 'A']] }
  };
  /* need: the layers the goal asks for: [{ inst, hits }]. given: layers already there. copy: a drum loop to copy. */
  var LEVELS = {
    beat: { need: [{ inst: 'drums', hits: 4 }], goal: 'Record a drum beat with at least 4 hits.' },
    bass: { given: ['drums'], need: [{ inst: 'drums', hits: 4 }, { inst: 'bass', hits: 3 }], goal: 'The drums are ready. Add a bass layer with at least 3 notes.' },
    melody: { given: ['drums', 'bass'], need: [{ inst: 'drums', hits: 4 }, { inst: 'bass', hits: 3 }, { inst: 'bells', hits: 4 }], goal: 'Add a bells tune with at least 4 notes on top.' },
    copy: { copy: true, need: [], goal: 'Listen to the example beat, then record the same beat on the drums.' },
    build: { need: [{ inst: 'drums', hits: 4 }, { inst: 'bass', hits: 3 }, { inst: 'bells', hits: 3 }], goal: 'Build a whole song: drums, bass and bells.' },
    four: { need: [{ inst: 'drums', hits: 3 }, { inst: 'drums', hits: 3 }, { inst: 'bass', hits: 3 }, { inst: 'bells', hits: 3 }], goal: 'Four layers: two drum layers, bass and bells.' }
  };
  var READY = {
    drums: [[0, 0], [4, 1], [8, 0], [10, 0], [12, 1], [2, 2], [6, 2], [14, 2]],
    bass: [[0, 0], [6, 2], [8, 1], [12, 3]]
  };
  var EXAMPLES = [[[0, 0], [4, 1], [8, 0], [12, 1]], [[0, 0], [6, 0], [8, 0], [4, 1], [12, 1]], [[0, 0], [3, 0], [8, 0], [4, 1], [12, 1], [14, 1]], [[0, 0], [2, 0], [4, 1], [10, 0], [12, 1]]];

  /* Which part of the goal is still missing: a list of { inst, hits } not yet covered by a layer. */
  function missing(need, layers) {
    var free = layers.slice(), out = [];
    need.forEach(function (n) {
      var i = free.findIndex(function (l) { return l.inst === n.inst && l.hits.length >= n.hits; });
      if (i >= 0) free.splice(i, 1); else out.push(n);
    });
    return out;
  }
  /* How close a recorded drum layer is to the example: hits on the same step and pad. */
  function likeness(mine, target) {
    var key = function (h) { return h[0] + ':' + h[1]; }, want = target.map(key), got = mine.map(key);
    var same = want.filter(function (k) { return got.indexOf(k) >= 0; }).length, extra = got.filter(function (k) { return want.indexOf(k) < 0; }).length;
    return { same: same, extra: extra, score: Math.max(0, (same - extra * 0.5) / want.length) };
  }
  /* The nearest step for a time in the loop, 0 to 15. */
  function snap(secs, stepSecs) { return ((Math.round(secs / stepSecs) % STEPS) + STEPS) % STEPS; }
  MG.loops = { INSTRUMENTS: INSTRUMENTS, LEVELS: LEVELS, STEPS: STEPS, missing: missing, likeness: likeness, snap: snap };

  var level = null, layers = [], inst = 'drums', timer = 0, nextAt = 0, stepNo = 0, loopStart = 0, rec = null, example = null, won = false, playing = false;
  MG.loops.current = function () { return { layers: layers, rec: rec, example: example, loopStart: loopStart, stepSecs: stepSecs(), won: won }; };

  function stepSecs() { return 60 / BPM / 2; }
  function sound(instId, pad, when) { var p = INSTRUMENTS[instId].pads[pad]; S.play(p[0], p[1], when, instId === 'drums' ? 0.25 : 0.35, 0.75); }

  function scheduleStep(n, t) {
    var s = n % STEPS;
    if (s === 0) loopStart = t;
    if (rec && n === rec.from) rec.startTime = t;
    var list = example && example.until > n ? [{ inst: 'drums', hits: example.hits }] : layers.filter(function (l) { return !l.muted; });
    list.forEach(function (l) { l.hits.forEach(function (h) { if (h[0] === s) sound(l.inst, h[1], t); }); });
    if (s % 2 === 0) A.click(t, s === 0 || s === 8);
    var wait = Math.max(0, Math.round((t - A.context().currentTime) * 1000));
    setTimeout(function () { if (playing) head(s, n); }, wait);
  }
  function tick() {
    var c = A.context();
    if (!c || !playing) return;
    if (nextAt < c.currentTime) nextAt = c.currentTime + 0.05;
    while (nextAt < c.currentTime + 0.2) {
      scheduleStep(stepNo, nextAt);
      nextAt += stepSecs();
      stepNo++;
    }
  }
  function startLoop() {
    clearInterval(timer);
    var c = A.context();
    if (!c) return;
    playing = true;
    nextAt = c.currentTime + 0.15;
    stepNo = 0;
    timer = setInterval(tick, 30);
  }
  function stopLoop() { playing = false; clearInterval(timer); A.stopAll(); }

  /* The playhead, the count-in and the end of a recording. */
  function head(s, n) {
    $('#strip').querySelectorAll('span').forEach(function (c, i) { c.classList.toggle('is-now', i === s); });
    if (example && n + 1 >= example.until) { example = null; $('#station').classList.remove('is-example'); }
    if (!rec) return;
    if (n < rec.from) { var left = Math.ceil((rec.from - n) / 2); $('#rec-state').textContent = left <= 4 ? 'Get ready… ' + left : 'Get ready…'; return; }
    if (n < rec.from + STEPS) { $('#rec-state').textContent = '⏺ Recording! Play the pads'; $('#station').classList.add('is-rec'); return; }
    stopRecording();
  }
  function record() {
    if (!playing || rec) return;
    if (layers.length >= 4) { MG.say('Four layers is the most. Delete one to record again.'); return; }
    // Start at the next loop that leaves at least four beats to count in.
    var from = Math.ceil((stepNo + 8) / STEPS) * STEPS;
    rec = { inst: inst, from: from, hits: [] };
    $('#record').disabled = true;
    MG.say('Get ready… the recording starts at the next loop.');
  }
  function stopRecording() {
    var r = rec;
    rec = null;
    $('#station').classList.remove('is-rec');
    $('#rec-state').textContent = '';
    $('#record').disabled = false;
    if (!r.hits.length) { MG.say('Nothing was played, so no layer was made. Press Record and play the pads!', 'bad'); return; }
    var seen = {};
    var hits = r.hits.filter(function (h) { var k = h.join(':'); if (seen[k]) return false; seen[k] = true; return true; });
    layers.push({ inst: r.inst, hits: hits, muted: false });
    drawLayers();
    checkGoal();
  }

  function pad(i, e) {
    if (e && e.preventDefault) e.preventDefault();
    A.unlock().catch(function () {});
    sound(inst, i, 0);
    var b = $('#pads [data-pad="' + i + '"]');
    if (b) { b.classList.add('is-hit'); setTimeout(function () { b.classList.remove('is-hit'); }, 110); }
    if (!rec || rec.inst !== inst || !playing) return;
    // Only taps during the recording loop count, each snapped to the nearest step.
    if (rec.startTime === undefined) return;
    var offset = A.eventTime(e) - rec.startTime, step = stepSecs();
    if (offset < -step / 2 || offset >= (STEPS - 0.5) * step) return;
    var s = snap(offset, step);
    rec.hits.push([s, i]);
  }

  function drawPads() {
    $('#insts').replaceChildren.apply($('#insts'), Object.keys(INSTRUMENTS).map(function (id) {
      var I = INSTRUMENTS[id];
      return el('button', { type: 'button', class: 'chip', 'aria-pressed': id === inst ? 'true' : 'false', onclick: function () { inst = id; drawPads(); } }, I.face + ' ' + I.name);
    }));
    $('#pads').replaceChildren.apply($('#pads'), INSTRUMENTS[inst].pads.map(function (p, i) {
      return el('button', { type: 'button', class: 'loop-pad is-' + inst, 'data-pad': i, onpointerdown: function (e) { pad(i, e); },
        onclick: function (e) { if (e.detail === 0) pad(i, e); } }, el('b', {}, p[2]), el('small', {}, String(i + 1)));
    }));
  }
  function drawLayers() {
    $('#layers').replaceChildren.apply($('#layers'), layers.map(function (l, k) {
      var I = INSTRUMENTS[l.inst], cells = [];
      for (var s = 0; s < STEPS; s++) {
        var h = l.hits.filter(function (x) { return x[0] === s; })[0];
        cells.push(el('i', { class: h ? 'is-on pad-' + h[1] : null }));
      }
      return el('li', { class: 'layer' + (l.muted ? ' is-muted' : '') },
        el('span', { class: 'layer-name' }, I.face + ' ' + I.name),
        el('span', { class: 'layer-steps', 'aria-label': l.hits.length + ' notes' }, cells),
        el('button', { type: 'button', class: 'btn small', 'aria-pressed': l.muted ? 'true' : 'false', 'aria-label': (l.muted ? 'Unmute ' : 'Mute ') + I.name,
          onclick: function () { l.muted = !l.muted; drawLayers(); } }, l.muted ? '🔇' : '🔊'),
        el('button', { type: 'button', class: 'btn small', 'aria-label': 'Delete the ' + I.name + ' layer', onclick: function () { layers.splice(k, 1); drawLayers(); checkGoal(); } }, '🗑'));
    }));
    $('#layers-empty').hidden = layers.length > 0;
    if (!level) return;
    var L = LEVELS[level.id], want = L.copy ? 1 : L.need.length, done = L.copy ? (won ? 1 : 0) : want - missing(L.need, layers).length;
    MG.arcade.stats({ Layers: layers.length + '/4' });
    MG.arcade.progress(done, want, done >= want ? 'Goal done!' : 'Goal: ' + done + ' of ' + want + (want === 1 ? ' part' : ' parts'));
  }
  function goalText() {
    var L = LEVELS[level.id];
    if (L.copy) return L.goal;
    var left = missing(L.need, layers);
    return L.goal + (left.length && left.length < L.need.length ? ' Still to do: ' + left.map(function (n) { return INSTRUMENTS[n.inst].name.toLowerCase(); }).join(', ') + '.' : '');
  }
  function checkGoal() {
    var L = LEVELS[level.id];
    $('#goal').textContent = '🎯 ' + goalText();
    if (won) return;
    var stars = 0;
    if (L.copy) {
      var drums = layers.filter(function (l) { return l.inst === 'drums'; }).slice(-1)[0];
      if (!drums) return;
      var like = likeness(drums.hits, example0);
      stars = like.score >= 0.9 ? 3 : like.score >= 0.7 ? 2 : like.score >= 0.5 ? 1 : 0;
      if (!stars) { MG.say('Close! ' + like.same + ' of ' + example0.length + ' hits match. Hear the example again, delete your layer and try again.', 'bad'); return; }
    } else if (missing(L.need, layers).length) return;
    else stars = 3;
    won = true;
    MG.arcade.later(function () {
      stopLoop();
      MG.arcade.finish({ stars: stars, title: L.copy ? 'You copied the beat!' : 'Your song is ready!',
        text: 'Producers build songs layer by layer, just like you. Press Play again to make another one.' });
    }, 2500);
    MG.fx.confetti();
    MG.say('Goal done! Listen to your song…', 'good');
  }

  var example0 = null;
  function hearExample() {
    if (!example0 || !playing) return;
    example = { hits: example0, until: Math.ceil(stepNo / STEPS) * STEPS + STEPS * 2 };
    $('#station').classList.add('is-example');
    MG.say('🔊 The example plays for two loops.');
  }

  function begin() {
    var L = LEVELS[level.id];
    stopLoop();
    won = false;
    rec = null;
    example = null;
    inst = 'drums';
    layers = (L.given || []).map(function (id) { return { inst: id, hits: READY[id].map(function (h) { return h.slice(); }), muted: false }; });
    example0 = L.copy ? EXAMPLES[Math.floor(Math.random() * EXAMPLES.length)] : null;
    $('#example').hidden = !L.copy;
    $('#record').disabled = false;
    $('#strip').replaceChildren.apply($('#strip'), Array.from({ length: STEPS }, function (x, i) { return el('span', { class: i % 4 === 0 ? 'is-beat' : null }, i % 2 ? '' : String(i / 2 % 4 + 1)); }));
    drawPads();
    drawLayers();
    checkGoal();
    MG.say(L.copy ? 'Listen to the example beat first.' : 'Choose an instrument, press Record, then play the pads!');
    A.unlock().then(function () { startLoop(); if (L.copy) MG.arcade.later(hearExample, 400); }).catch(function () { MG.say('This game needs sound. Please turn the sound on and press Reset.', 'bad'); });
  }

  $('#record').addEventListener('click', record);
  $('#example').addEventListener('click', hearExample);
  document.addEventListener('keydown', function (e) {
    if (!playing || e.repeat || $('dialog[open]')) return;
    var n = Number(e.key);
    if (n >= 1 && n <= 4) pad(n - 1, e);
  });

  MG.arcade.init({
    id: 'loops',
    levels: [
      { id: 'beat', name: 'Make a beat', about: 'Record your first drum loop' },
      { id: 'bass', name: 'Add the bass', about: 'Play a bass line over the drums' },
      { id: 'melody', name: 'Add a tune', about: 'Bells on top of drums and bass' },
      { id: 'copy', name: 'Copy the beat', about: 'Hear an example beat and record the same' },
      { id: 'build', name: 'Build a song', about: 'Drums, bass and bells, from nothing' },
      { id: 'four', name: 'Four layers', about: 'Two drum layers, bass and bells' }
    ],
    start: function (which) { level = which; begin(); },
    stop: function () { stopLoop(); rec = null; }
  });
})();
