/* Dino March: dinosaurs march to the music. Stomp only on beat 1, the big beat of every
   bar. The other beats are tiptoes. All timing uses the audio clock. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio;

  function repeat(n, times) { var out = []; for (var i = 0; i < times; i++) out.push(n); return out; }
  /* bars: beats in each bar. The first bar is for listening; the dino stomps it alone.
     row: a row of dinos shows every beat, and the big one glows on beat 1. */
  var LEVELS = {
    march: { bars: repeat(4, 9), bpm: 84, window: 0.22, row: true },
    waltz: { bars: repeat(3, 11), bpm: 100, window: 0.2, row: false },
    switch: { bars: repeat(4, 5).concat(repeat(3, 6)), bpm: 92, window: 0.18, row: false }
  };

  /* Every beat: [{ beat (from the start), bar, n (1 is the first beat of a bar), size }] */
  function makeBeats(levelId) {
    var out = [], at = 0;
    LEVELS[levelId].bars.forEach(function (size, bar) {
      for (var n = 1; n <= size; n++) out.push({ beat: at++, bar: bar, n: n, size: size });
    });
    return out;
  }
  /* The nearest stomp target not yet decided, within the window; or -1. */
  function judge(targets, time, windowSec) {
    var best = -1;
    targets.forEach(function (tg, i) {
      if (tg.done) return;
      var d = Math.abs(tg.t - time);
      if (d <= windowSec && (best < 0 || d < Math.abs(targets[best].t - time))) best = i;
    });
    return best;
  }
  function starsFor(score) { return score >= 0.9 ? 3 : score >= 0.75 ? 2 : score >= 0.5 ? 1 : 0; }
  MG.dino = { LEVELS: LEVELS, makeBeats: makeBeats, judge: judge, starsFor: starsFor, targets: function () { return targets; } };

  var level = null, beats = [], targets = [], start = 0, frame = 0, hits = 0, oops = 0, over = true, shown = -1, session = 0;

  function beatLen() { return 60 / LEVELS[level.id].bpm; }

  function stats() {
    MG.arcade.stats({ Stomps: hits + '/' + targets.length, Oops: oops });
  }

  /* An oom-pah band: a low note and a stomp on beat 1, a soft chord on the others. */
  function build() {
    var ctx = A.context(), b = beatLen();
    start = ctx.currentTime + 0.5;
    beats = makeBeats(level.id).map(function (x) { x.t = start + x.beat * b; return x; });
    targets = beats.filter(function (x) { return x.n === 1 && x.bar > 0; }).map(function (x) { return { t: x.t, bar: x.bar }; });
    beats.forEach(function (x) {
      var g = x.bar % 2 === 0; // C, then G
      if (x.n === 1) {
        A.playPitch('piano', g ? 48 : 55, x.t, b * 0.9, 1);
        A.tone(85, x.t, 0.3, 0.9, 'sine', 40);
        A.click(x.t, true);
      } else {
        (g ? [64, 67] : [62, 67]).forEach(function (m) { A.playPitch('piano', m, x.t, b * 0.5, 0.28); });
      }
    });
  }

  function drawRow(size) {
    var list = [];
    if (LEVELS[level.id].row) {
      for (var n = 1; n <= size; n++) {
        list.push(el('span', { class: 'dino' + (n === 1 ? ' is-big' : ''), 'data-n': n },
          el('span', { class: 'big-emoji' }, n === 1 ? '🦖' : '🦕'), el('b', {}, n)));
      }
    } else {
      list.push(el('span', { class: 'dino is-dancer' }, el('span', { class: 'big-emoji' }, '🦕')));
    }
    $('#dinos').replaceChildren.apply($('#dinos'), list);
  }

  function draw() {
    if (over) return;
    var now = A.heardTime(), L = LEVELS[level.id];
    // The beat being heard now.
    var cur = null;
    for (var i = beats.length - 1; i >= 0; i--) if (beats[i].t <= now) { cur = beats[i]; break; }
    if (cur && cur.beat !== shown) {
      shown = cur.beat;
      if (!$('#dinos').children.length || (L.row && $$('.dino').length !== cur.size)) drawRow(cur.size);
      $$('.dino').forEach(function (d) {
        var on = L.row ? +d.dataset.n === cur.n : true;
        d.classList.remove('is-step');
        if (on) { void d.offsetWidth; d.classList.add('is-step'); }
      });
      if (cur.bar === 0) {
        MG.say(cur.n === 1 ? 'Listen… STOMP!' : 'Listen… ' + cur.n);
        if (cur.n === 1) shake();
      } else if (cur.bar === 1 && cur.n === 1 && !hits && !oops) MG.say('Your turn! Stomp on beat 1.');
    }
    // A big beat that passes without a stomp is missed.
    targets.forEach(function (tg) { if (!tg.done && now > tg.t + L.window) tg.done = 'missed'; });
    if (now > beats[beats.length - 1].t + 1.2) { end(); return; }
    frame = requestAnimationFrame(draw);
  }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  function shake() {
    var m = $('#meadow');
    m.classList.remove('is-shaking');
    void m.offsetWidth;
    m.classList.add('is-shaking');
  }

  function stomp(e) {
    if (over) return;
    if (e && e.preventDefault) e.preventDefault();
    A.unlock().catch(function () {});
    $('#stomp').classList.add('hit');
    setTimeout(function () { $('#stomp').classList.remove('hit'); }, 90);
    A.noise(300, 1, 0, 0.15, 1.4);
    var when = A.eventTime(e);
    if (!targets.length || when < targets[0].t - 0.4) return; // still listening
    var i = judge(targets, when, LEVELS[level.id].window);
    if (i >= 0) {
      targets[i].done = 'hit';
      hits++;
      shake();
      MG.say(MG.pick(['STOMP! Beat 1!', 'Big dino stomp!', 'ROAR! Right on 1!']), 'good');
    } else {
      oops++;
      MG.say('Tiptoe! Only stomp on beat 1, the big beat.', 'bad');
    }
    stats();
    MG.arcade.progress(hits, targets.length, 'Stomps ' + hits + ' of ' + targets.length);
  }

  function end() {
    over = true;
    cancelAnimationFrame(frame);
    $('#stomp').disabled = true;
    var score = Math.max(0, (hits - oops * 0.5) / targets.length);
    MG.arcade.finish({
      stars: starsFor(score), title: 'You stomped ' + hits + ' of ' + targets.length,
      text: oops > 2 ? 'Tip: count out loud, and stomp only when you say ONE.' :
        score >= 0.9 ? 'You can feel beat 1. What a dino!' : 'Tip: listen for the low note. It always comes on beat 1.'
    });
  }

  function begin() {
    A.stopAll();
    cancelAnimationFrame(frame);
    hits = oops = 0;
    shown = -1;
    over = false;
    $('#stomp').disabled = false;
    $('#dinos').replaceChildren();
    MG.say('Get ready… listen first!');
    MG.arcade.progress(0, 1, 'Get ready…');
    var me = ++session;
    Promise.all([A.unlock(), A.loadPlayable('piano')]).then(function () {
      if (over || session !== me) return;
      build();
      stats();
      MG.arcade.progress(0, targets.length, 'Stomps 0 of ' + targets.length);
      frame = requestAnimationFrame(draw);
    }).catch(function () { MG.say('This game needs sound. Please turn the sound on and press New Round.', 'bad'); });
  }

  $('#stomp').addEventListener('pointerdown', stomp);
  $('#stomp').addEventListener('click', function (e) { if (e.detail === 0) stomp(e); }); // keyboard
  $('#meadow').addEventListener('pointerdown', stomp);
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' || over || e.repeat || $('dialog[open]')) return;
    e.preventDefault();
    stomp(e);
  });

  MG.arcade.init({
    id: 'dino',
    levels: [
      { id: 'march', name: 'Dino march', about: 'Count 1 2 3 4. The big dino glows on beat 1' },
      { id: 'waltz', name: 'Dino waltz', about: 'Count 1 2 3, and no glowing dino. Listen for beat 1' },
      { id: 'switch', name: 'Surprise dance', about: 'The march turns into a waltz. Keep stomping on 1!' }
    ],
    start: function (which) { level = which; begin(); },
    stop: function () {
      over = true;
      session++;
      cancelAnimationFrame(frame);
      A.stopAll();
      $('#dinos').replaceChildren();
    }
  });
})();
