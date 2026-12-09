/* Balloon Beat Pop: balloons float up to the line on the beat. Pop the happy ones,
   leave the sneaky ones. All timing uses the audio clock. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio;

  /* sneaky: chance of a sneaky balloon between beats. eighths: chance of a happy one there.
     window: seconds early or late that still count. */
  var LEVELS = {
    steady: { bpm: 72, bars: 6, sneaky: 0, eighths: 0, window: 0.2 },
    longer: { bpm: 76, bars: 8, sneaky: 0, eighths: 0, window: 0.19 },
    sneaky: { bpm: 80, bars: 6, sneaky: 0.4, eighths: 0, window: 0.17 },
    party: { bpm: 86, bars: 8, sneaky: 0.5, eighths: 0, window: 0.16 },
    quick: { bpm: 96, bars: 7, sneaky: 0.25, eighths: 0.3, window: 0.14 },
    speedy: { bpm: 104, bars: 8, sneaky: 0.3, eighths: 0.45, window: 0.13 }
  };
  var COLORS = ['#ff5c8a', '#ffb199', '#4cc3ff', '#3ddc97', '#ffcf33', '#c79bff'];
  var LEAD = 2.4; // seconds a balloon takes to rise to the line

  /* Returns [{ beat, sneaky }] in order. Beats count from the first beat after the count-in. */
  function makeEvents(levelId) {
    var L = LEVELS[levelId], out = [];
    for (var bar = 0; bar < L.bars; bar++) {
      for (var b = 0; b < 4; b++) {
        var beat = bar * 4 + b;
        // A rest now and then, but never on the first beat of a bar.
        if (b === 0 || Math.random() > 0.15) out.push({ beat: beat, sneaky: false });
        var r = Math.random();
        if (r < L.eighths) out.push({ beat: beat + 0.5, sneaky: false });
        else if (r < L.eighths + L.sneaky) out.push({ beat: beat + 0.5, sneaky: true });
      }
    }
    return out;
  }
  /* The nearest balloon that has not been decided yet, within the window; or -1. */
  function judge(events, time, windowSec) {
    var best = -1;
    events.forEach(function (ev, i) {
      if (ev.done) return;
      var d = Math.abs(ev.t - time);
      if (d <= windowSec && (best < 0 || d < Math.abs(events[best].t - time))) best = i;
    });
    return best;
  }
  function starsFor(score) { return score >= 0.9 ? 3 : score >= 0.75 ? 2 : score >= 0.5 ? 1 : 0; }
  MG.balloons = { LEVELS: LEVELS, makeEvents: makeEvents, judge: judge, starsFor: starsFor };

  var level = null, events = [], start = 0, frame = 0, hits = 0, oops = 0, extra = 0, targets = 0, over = true;

  function stats() {
    MG.arcade.stats({ Popped: hits + '/' + targets, Oops: oops + extra });
  }

  function build() {
    var L = LEVELS[level.id], beat = 60 / L.bpm;
    var ctx = A.context();
    start = ctx.currentTime + 0.3 + 4 * beat;
    events = makeEvents(level.id).map(function (ev, i) {
      var node = el('div', { class: 'balloon' + (ev.sneaky ? ' is-sneaky' : '') },
        el('b', {}, ev.sneaky ? '😏' : '😊'), el('i'));
      node.style.setProperty('--c', COLORS[i % COLORS.length]);
      node.style.left = (14 + ((i * 37) % 72)) + '%';
      return { t: start + ev.beat * beat, sneaky: ev.sneaky, node: node };
    });
    targets = events.filter(function (e) { return !e.sneaky; }).length;
    $('#balloon-layer').replaceChildren.apply($('#balloon-layer'), events.map(function (e) { return e.node; }));
    // Count-in, then a soft click on every beat.
    for (var c = 0; c < 4; c++) A.click(start - (4 - c) * beat, c === 0);
    for (var k = 0; k < L.bars * 4; k++) {
      A.click(start + k * beat, k % 4 === 0);
      A.tone(110, start + k * beat, 0.16, k % 4 === 0 ? 0.55 : 0.35, 'sine', 50);
    }
  }

  function draw() {
    if (over) return;
    var now = A.heardTime(), L = LEVELS[level.id], beat = 60 / L.bpm;
    var sky = $('#sky'), h = sky.clientHeight, line = h * 0.26, speed = (h - line + 60) / LEAD;
    var left = start - now;
    $('#count-in').textContent = left > 0 && left <= 4 * beat ? String(Math.min(4, 4 - Math.floor((4 * beat - left) / beat))) : '';
    events.forEach(function (ev) {
      var y = line + (ev.t - now) * speed;
      ev.node.style.transform = 'translateY(' + Math.round(y) + 'px)';
      ev.node.hidden = y > h + 60 || y < -160;
      // A happy balloon that floats past the line is missed.
      if (!ev.done && now > ev.t + L.window) {
        ev.done = true;
        if (!ev.sneaky) ev.node.classList.add('is-missed');
      }
    });
    if (now > events[events.length - 1].t + 1.4) { end(); return; }
    frame = requestAnimationFrame(draw);
  }

  function burst(ev, text) {
    var b = el('span', { class: 'burst', 'aria-hidden': 'true' }, text);
    b.style.left = ev.node.style.left;
    b.style.top = '26%';
    $('#sky').appendChild(b);
    setTimeout(function () { b.remove(); }, 900);
  }

  function pop(e) {
    if (over) return;
    if (e && e.preventDefault) e.preventDefault();
    A.unlock().catch(function () {});
    $('#pop').classList.add('hit');
    setTimeout(function () { $('#pop').classList.remove('hit'); }, 90);
    var when = A.eventTime(e);
    if (when < start - 0.3) return; // still counting in
    var i = judge(events, when, LEVELS[level.id].window);
    if (i < 0) {
      extra++;
      MG.say('Wait for a balloon to reach the line!');
    } else {
      var ev = events[i];
      ev.done = true;
      if (ev.sneaky) {
        oops++;
        burst(ev, 'Hee hee!');
        A.tone(330, 0, 0.25, 0.2, 'triangle', 200);
        MG.say('Oops! That was a sneaky balloon.', 'bad');
      } else {
        hits++;
        ev.node.classList.add('is-popped');
        burst(ev, 'POP!');
        A.noise(2600, 0.9, 0, 0.12, 2);
        A.tone(880, 0, 0.12, 0.15, 'triangle', 1400);
        MG.say(MG.pick(['Pop! Right on the beat!', 'Great timing!', 'Pop!']), 'good');
      }
    }
    stats();
    MG.arcade.progress(hits, targets, 'Popped ' + hits + ' of ' + targets);
  }

  function end() {
    over = true;
    cancelAnimationFrame(frame);
    $('#pop').disabled = true;
    var score = Math.max(0, (hits - oops - extra * 0.5) / targets);
    MG.arcade.finish({
      stars: starsFor(score), title: 'You popped ' + hits + ' of ' + targets,
      text: oops ? 'Watch out for the sneaky balloons. They come between the beats!' :
        score >= 0.9 ? 'Your timing is amazing!' : 'Tip: nod your head to the clicks and pop on each nod.'
    });
  }

  function begin() {
    MG.audio.stopAll();
    cancelAnimationFrame(frame);
    hits = oops = extra = 0;
    over = false;
    $('#pop').disabled = false;
    MG.say('Get ready… pop each happy balloon when it touches the line!');
    MG.arcade.progress(0, 1, 'Get ready…');
    A.unlock().then(function () {
      if (over) return;
      build();
      stats();
      MG.arcade.progress(0, targets, 'Popped 0 of ' + targets);
      frame = requestAnimationFrame(draw);
    }).catch(function () { MG.say('This game needs sound. Please turn the sound on and press Restart.', 'bad'); });
  }

  $('#pop').addEventListener('pointerdown', pop);
  $('#pop').addEventListener('click', function (e) { if (e.detail === 0) pop(e); }); // keyboard
  $('#sky').addEventListener('pointerdown', pop);
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' || over || e.repeat || $('dialog[open]')) return;
    e.preventDefault();
    pop(e);
  });

  MG.arcade.init({
    id: 'balloons',
    levels: [
      { id: 'steady', name: 'Steady beat', about: 'A slow, steady beat. Pop every balloon' },
      { id: 'longer', name: 'Longer song', about: 'More balloons, a little faster. Pop them all!' },
      { id: 'sneaky', name: 'Sneaky balloons', about: 'Sneaky balloons sneak in between beats. Leave them!' },
      { id: 'party', name: 'Balloon party', about: 'Lots of sneaky balloons. Only pop on the beat!' },
      { id: 'quick', name: 'Quick feet', about: 'Faster, with happy balloons between beats too' },
      { id: 'speedy', name: 'Speedy balloons', about: 'The fastest song, with many in-between balloons' }
    ],
    start: function (which) { level = which; begin(); },
    stop: function () {
      over = true;
      cancelAnimationFrame(frame);
      MG.audio.stopAll();
      $('#balloon-layer').replaceChildren();
      $('#count-in').textContent = '';
    }
  });
})();
