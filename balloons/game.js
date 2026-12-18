/* Balloon Beat Pop: balloons float up to the line on the beat. Pop the happy ones.
   A black balloon is a rest: the music is quiet on that beat, so leave it.
   All timing uses the audio clock. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio;

  /* rests: chance that a beat is a rest (a black balloon). eighths: chance of a happy balloon
     between beats too. window: seconds early or late that still count. */
  var LEVELS = {
    steady: { bpm: 72, bars: 6, rests: 0, eighths: 0, window: 0.2 },
    longer: { bpm: 76, bars: 8, rests: 0, eighths: 0, window: 0.19 },
    sneaky: { bpm: 80, bars: 6, rests: 0.25, eighths: 0, window: 0.17 },
    party: { bpm: 86, bars: 8, rests: 0.3, eighths: 0, window: 0.16 },
    quick: { bpm: 96, bars: 7, rests: 0.2, eighths: 0.3, window: 0.14 },
    speedy: { bpm: 104, bars: 8, rests: 0.25, eighths: 0.45, window: 0.13 }
  };
  var COLORS = ['#ff5c8a', '#ffb199', '#4cc3ff', '#3ddc97', '#ffcf33', '#c79bff'];
  var LEAD = 2.4; // seconds a balloon takes to rise to the line

  /* Returns [{ beat, rest }] in order: a balloon on every beat, black on a rest.
     Beats count from the first beat after the count-in. Beat 1 of a bar is never a rest,
     and a rest is never followed by an in-between balloon. */
  function makeEvents(levelId) {
    var L = LEVELS[levelId], out = [];
    for (var bar = 0; bar < L.bars; bar++) {
      for (var b = 0; b < 4; b++) {
        var beat = bar * 4 + b;
        var rest = b > 0 && Math.random() < L.rests;
        out.push({ beat: beat, rest: rest });
        if (!rest && Math.random() < L.eighths) out.push({ beat: beat + 0.5, rest: false });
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

  var level = null, events = [], start = 0, frame = 0, hits = 0, oops = 0, extra = 0, targets = 0, over = true, quiet = {};
  var kept = 0, rests = 0; // black balloons left alone, of all black balloons

  /* Popping on time and keeping quiet on a rest both count; popping a rest or popping
     with no balloon at the line take a little away. */
  function scoreOf(h, k, o, x, t, r) { return Math.max(0, (h + k - o - x * 0.5) / (t + r)); }
  function score() { return scoreOf(hits, kept, oops, extra, targets, rests); }
  MG.balloons.scoreOf = scoreOf;

  function stats() {
    MG.arcade.stats({ Popped: hits + '/' + targets, Rests: rests ? kept + '/' + rests : null, Oops: oops + extra });
  }

  function build() {
    var L = LEVELS[level.id], beat = 60 / L.bpm;
    var ctx = A.context();
    start = ctx.currentTime + 0.3 + 4 * beat;
    quiet = {};
    events = makeEvents(level.id).map(function (ev, i) {
      if (ev.rest) quiet[ev.beat] = true;
      var node = el('div', { class: 'balloon' + (ev.rest ? ' is-rest' : '') },
        el('b', {}, ev.rest ? MG.face('sleepy', '#fff3e6') : MG.face('happy')), el('i'));
      node.style.setProperty('--c', COLORS[i % COLORS.length]);
      node.style.left = (14 + ((i * 37) % 72)) + '%';
      return { t: start + ev.beat * beat, rest: ev.rest, node: node };
    });
    targets = events.filter(function (e) { return !e.rest; }).length;
    rests = events.length - targets;
    $('#balloon-layer').replaceChildren.apply($('#balloon-layer'), events.map(function (e) { return e.node; }));
    // Count-in, then a soft click on every beat, and the drum on every beat that is not a rest.
    for (var c = 0; c < 4; c++) A.click(start - (4 - c) * beat, c === 0);
    for (var k = 0; k < L.bars * 4; k++) {
      A.click(start + k * beat, k % 4 === 0);
      if (!quiet[k]) A.tone(110, start + k * beat, 0.16, k % 4 === 0 ? 0.55 : 0.35, 'sine', 50);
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
        if (!ev.rest) ev.node.classList.add('is-missed');
        else {
          // A rest kept quiet is a good rest.
          kept++;
          ev.node.classList.add('is-kept');
          burst(ev, '💤 Good rest!');
          stats();
        }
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
      if (ev.rest) {
        oops++;
        burst(ev, 'Shh!');
        A.tone(330, 0, 0.25, 0.2, 'triangle', 200);
        MG.say('Shh! A black balloon is a rest. Stay quiet on that beat.', 'bad');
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
    var got = score();
    MG.arcade.finish({
      stars: starsFor(got), title: 'You popped ' + hits + ' of ' + targets,
      text: (rests ? 'You kept ' + kept + ' of ' + rests + ' rests quiet. ' : '') + (oops ? 'Black balloons are rests: the beat goes on, but you stay quiet. Count it in your head!' :
        got >= 0.9 ? 'Your timing is amazing!' : 'Tip: nod your head to the clicks and pop on each nod.')
    });
  }

  function begin() {
    MG.audio.stopAll();
    cancelAnimationFrame(frame);
    hits = oops = extra = kept = rests = 0;
    over = false;
    $('#pop').disabled = false;
    MG.say(LEVELS[level.id].rests ? 'Get ready… pop the happy balloons on the line. Black balloons are rests: leave them!' : 'Get ready… pop each happy balloon when it touches the line!');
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
      { id: 'sneaky', name: 'Black balloons', about: 'A black balloon is a rest: the music stops for a beat. Leave it!' },
      { id: 'party', name: 'Balloon party', about: 'More rests. Only pop the happy balloons!' },
      { id: 'quick', name: 'Quick feet', about: 'Faster, with rests and happy balloons between beats' },
      { id: 'speedy', name: 'Speedy balloons', about: 'The fastest song, with rests and many in-between balloons' }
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
