/* Turtle Tune-Up Race: the turtle races a crab. Each string you tune moves the turtle
   forward. The turtle's note and your string play together: when they are out of tune
   they wobble (wah-wah-wah). Turn the peg until the wobble stops. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio;

  var STRINGS = [
    { name: 'E', midi: 40 }, { name: 'A', midi: 45 }, { name: 'D', midi: 50 },
    { name: 'G', midi: 55 }, { name: 'B', midi: 59 }, { name: 'e', midi: 64 }
  ];
  /* off: cents out of tune at the start. near: cents that count as in tune.
     race: seconds the crab takes. meter: a needle shows the way. wobble: the string shakes when out of tune. */
  var LEVELS = {
    meter: { strings: [3, 4, 5], off: [150, 300], near: 22, race: 80, meter: true, wobble: true, drag: 1.4 },
    meter4: { strings: [2, 3, 4, 5], off: [130, 280], near: 20, race: 100, meter: true, wobble: true, drag: 1.3 },
    wobble: { strings: [2, 3, 4, 5], off: [100, 240], near: 16, race: 90, meter: false, wobble: true, drag: 1.1 },
    wobble6: { strings: [0, 1, 2, 3, 4, 5], off: [100, 220], near: 15, race: 130, meter: false, wobble: true, drag: 1 },
    ears: { strings: [0, 1, 2, 3, 4, 5], off: [60, 180], near: 12, race: 120, meter: false, wobble: false, drag: 0.8 },
    'super-ears': { strings: [0, 1, 2, 3, 4, 5], off: [40, 150], near: 10, race: 110, meter: false, wobble: false, drag: 0.7 }
  };
  var HOLD = 0.7; // seconds in tune before the string counts

  function rand(a, b) { return a + Math.random() * (b - a); }
  function makeOffsets(levelId) {
    var L = LEVELS[levelId];
    return L.strings.map(function () { return Math.round(rand(L.off[0], L.off[1])) * (Math.random() < 0.5 ? -1 : 1); });
  }
  function starsFor(won, crab) { return !won ? 0 : crab < 0.6 ? 3 : crab < 0.85 ? 2 : 1; }

  var level = null, order = [], at = 0, cents = 0, inTune = 0, clock = 0, last = 0, frame = 0, over = true, paused = false, locked = false;
  var voices = null, holdDir = 0, holdFor = 0, pluckAt = 0;

  MG.turtle = {
    LEVELS: LEVELS, STRINGS: STRINGS, makeOffsets: makeOffsets, starsFor: starsFor,
    state: function () { return { string: order[at], cents: cents, tuned: at, total: order.length, crab: crab(), over: over, locked: locked }; },
    nudge: function (c) { turn(c); }
  };

  function crab() { return level ? Math.min(1, clock / LEVELS[level.id].race) : 0; }
  function hz(midi, c) { return 440 * Math.pow(2, (midi - 69 + (c || 0) / 100) / 12); }

  /* ---------- Sound: two voices that keep ringing, plucked again every few seconds ---------- */
  var wave = null;
  function voice(ctx, freq, peak) {
    if (!wave) wave = ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0, 0, 0]), new Float32Array([0, 1, 0.55, 0.35, 0.2, 0.12]));
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.setPeriodicWave(wave);
    osc.frequency.value = freq;
    g.gain.value = 0;
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start();
    return { osc: osc, gain: g, peak: peak };
  }
  function startVoices() {
    stopVoices();
    var ctx = A.context();
    if (!ctx) return;
    var s = STRINGS[order[at]];
    voices = { ref: voice(ctx, hz(s.midi), 0.11), mine: voice(ctx, hz(s.midi, cents), 0.13) };
    pluck();
  }
  function pluck() {
    var ctx = A.context();
    if (!voices || !ctx) return;
    var t = ctx.currentTime;
    [voices.ref, voices.mine].forEach(function (v) {
      v.gain.gain.cancelScheduledValues(t);
      v.gain.gain.setTargetAtTime(v.peak, t, 0.01);
      v.gain.gain.setTargetAtTime(v.peak * 0.4, t + 0.05, 0.7);
    });
    pluckAt = clock;
    var w = $('#wire');
    w.classList.remove('is-plucked');
    void w.offsetWidth;
    w.classList.add('is-plucked');
  }
  function stopVoices() {
    if (!voices) return;
    var ctx = A.context();
    [voices.ref, voices.mine].forEach(function (v) {
      try {
        v.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        v.osc.stop(ctx.currentTime + 0.3);
      } catch (e) { /* already stopped */ }
    });
    voices = null;
  }

  /* ---------- Turning the peg ---------- */
  function turn(by) {
    if (over || locked || paused) return;
    cents = Math.max(-400, Math.min(400, cents + by));
    if (voices) {
      var ctx = A.context();
      voices.mine.osc.frequency.setTargetAtTime(hz(STRINGS[order[at]].midi, cents), ctx.currentTime, 0.02);
    }
    drawPeg();
  }

  function drawPeg() {
    var L = LEVELS[level.id];
    $('#peg').style.rotate = (cents * 0.9) + 'deg';
    $('#needle').style.rotate = Math.max(-70, Math.min(70, cents * 0.35)) + 'deg';
    $('#tuner').classList.toggle('is-ok', Math.abs(cents) < L.near);
    var hint = L.meter && !locked && Math.abs(cents) >= L.near;
    $('#higher').classList.toggle('is-hint', hint && cents < 0);
    $('#lower').classList.toggle('is-hint', hint && cents > 0);
  }

  function drawRace() {
    $('#crab').style.left = 'calc(' + (crab() * 86) + '% + 4px)';
    $('#racer').style.left = 'calc(' + (at / order.length * 86) + '% + 4px)';
  }

  function hearts() { return at + '/' + order.length; }
  function stats() {
    MG.arcade.stats({ Tuned: hearts(), Crab: Math.round(crab() * 100) + '%' });
    MG.arcade.progress(at, order.length, 'String ' + Math.min(at + 1, order.length) + ' of ' + order.length);
  }

  function showString() {
    var s = STRINGS[order[at]];
    $('#which').textContent = s.name;
    $('#wire').style.setProperty('--w', (6 - order[at]) * 0.8 + 2 + 'px');
    cents = offsets[at];
    inTune = 0;
    locked = false;
    drawPeg();
    startVoices();
    stats();
  }

  var offsets = [];
  function tick(ts) {
    if (over) return;
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000);
    last = ts;
    if (!paused) {
      clock += dt;
      var L = LEVELS[level.id];
      if (holdDir) {
        holdFor += dt;
        turn(holdDir * dt * (holdFor < 0.5 ? 30 : holdFor < 1.2 ? 70 : 140));
      }
      if (!locked && clock - pluckAt > 2.4) pluck();
      // The wobble: the string shakes as fast as the two notes beat against each other.
      if (L.wobble && !locked) {
        var beat = Math.abs(hz(STRINGS[order[at]].midi, cents) - hz(STRINGS[order[at]].midi));
        var amp = Math.min(12, Math.abs(cents) / 12);
        $('#wire').style.translate = '0 ' + (Math.sin(clock * Math.PI * 2 * Math.min(beat, 9)) * amp).toFixed(1) + 'px';
      } else $('#wire').style.translate = '';
      if (!locked) {
        inTune = Math.abs(cents) < L.near ? inTune + dt : 0;
        $('#lock').style.setProperty('--p', Math.min(1, inTune / HOLD));
        if (inTune >= HOLD) tuned();
      }
      drawRace();
      if (crab() >= 1 && !over) lose();
      if (Math.floor(clock) !== Math.floor(clock - dt)) stats();
    }
    if (!over) frame = requestAnimationFrame(tick);
  }

  function tuned() {
    locked = true;
    holdDir = 0;
    cents = 0;
    turn(0);
    if (voices) voices.mine.osc.frequency.value = hz(STRINGS[order[at]].midi);
    locked = true;
    drawPeg();
    $('#lock').style.setProperty('--p', 1);
    var ctx = A.context();
    if (ctx) A.tone(1320, ctx.currentTime, 0.5, 0.12, 'sine');
    MG.fx.burst($('#tuner-box'), '#3ddc97', 18);
    at++;
    drawRace();
    $('#racer').classList.remove('is-go');
    void $('#racer').offsetWidth;
    $('#racer').classList.add('is-go');
    stats();
    if (at >= order.length) {
      MG.say('All strings in tune! Go, turtle, go!', 'good');
      MG.arcade.later(win, 900);
      return;
    }
    MG.say(MG.pick(['In tune! The wobble stopped.', 'Perfect! Both notes are the same now.', 'In tune! Swim, turtle!']), 'good');
    MG.arcade.later(function () { if (!over) { stopVoices(); showString(); MG.say('Next string: ' + STRINGS[order[at]].name + '. Listen for the wobble.'); } }, 1300);
  }

  function win() {
    over = true;
    cancelAnimationFrame(frame);
    stopVoices();
    var c = crab();
    MG.arcade.finish({
      stars: starsFor(true, c), title: 'The turtle wins!',
      text: c < 0.6 ? 'Super fast tuning! You heard the wobble every time.' : 'Listen for the wah-wah-wah. When it stops, the string is in tune.'
    });
  }
  function lose() {
    over = true;
    cancelAnimationFrame(frame);
    stopVoices();
    MG.arcade.later(function () {
      MG.arcade.finish({
        stars: 0, title: 'The crab won this time',
        text: 'You tuned ' + at + ' of ' + order.length + ' strings. Tip: big turns first, then tiny ones when the wobble gets slow.'
      });
    }, 500);
  }

  function begin() {
    var L = LEVELS[level.id];
    over = paused = false;
    holdDir = 0;
    at = 0;
    clock = last = 0;
    order = L.strings.slice().reverse(); // thin strings first: they are easiest to hear
    offsets = makeOffsets(level.id);
    $('#tuner').hidden = !L.meter;
    $('#lock').hidden = false;
    drawRace();
    stats();
    MG.say('Hear the wobble? Turn the peg until the two notes sound the same!');
    A.unlock().catch(function () {}).then(function () { if (!over) { showString(); frame = requestAnimationFrame(tick); } });
  }

  /* The peg: drag it round (or up and down), or hold the buttons. */
  var drag = null;
  $('#peg').addEventListener('pointerdown', function (e) {
    e.preventDefault();
    $('#peg').setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY };
  });
  $('#peg').addEventListener('pointermove', function (e) {
    if (!drag) return;
    var d = (e.clientX - drag.x) - (e.clientY - drag.y);
    drag = { x: e.clientX, y: e.clientY };
    turn(d * LEVELS[level.id].drag);
  });
  ['pointerup', 'pointercancel'].forEach(function (t) { $('#peg').addEventListener(t, function () { drag = null; }); });
  [['#higher', 1], ['#lower', -1]].forEach(function (b) {
    var btn = $(b[0]);
    btn.addEventListener('pointerdown', function (e) { e.preventDefault(); holdDir = b[1]; holdFor = 0; turn(b[1] * 4); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { btn.addEventListener(t, function () { holdDir = 0; }); });
    btn.addEventListener('click', function (e) { if (e.detail === 0) turn(b[1] * 6); });
  });
  $('#pluck').addEventListener('click', function () { if (!over && !locked) pluck(); });
  document.addEventListener('keydown', function (e) {
    if (over || $('dialog[open]')) return;
    var by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault();
    turn(by * (e.shiftKey ? 2 : 5));
  });

  MG.arcade.init({
    id: 'turtle',
    levels: [
      { id: 'meter', name: 'Tuner helper', about: 'Three thin strings. A needle shows which way to turn' },
      { id: 'meter4', name: 'Four with a helper', about: 'Four strings. The needle still shows the way' },
      { id: 'wobble', name: 'Watch the wobble', about: 'Four strings. The string shakes until it is in tune' },
      { id: 'wobble6', name: 'Six wobbly strings', about: 'All six strings. Watch them shake' },
      { id: 'ears', name: 'Ears only', about: 'All six strings, nothing to see. Listen for the wah-wah!' },
      { id: 'super-ears', name: 'Super ears', about: 'Six strings, nearly in tune, and a faster crab!' }
    ],
    start: function (which) { level = which; begin(); },
    stop: function () { over = true; holdDir = 0; cancelAnimationFrame(frame); stopVoices(); },
    pause: function () { paused = true; holdDir = 0; },
    resume: function () { paused = false; }
  });
})();
