/* Dino Jump: the dino runs to the music. A rock waits on every beat 1, the big beat
   of each bar. Jump right on beat 1 to hop over it. All timing uses the audio clock. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio;

  function repeat(n, times) { var out = []; for (var i = 0; i < times; i++) out.push(n); return out; }
  /* bars: beats in each bar; the first bar is for listening. window: seconds early or late that count.
     see: beats ahead that a rock can be seen (0 = always). count: the 1 2 3 4 counter stays on. */
  var LEVELS = {
    march: { bars: repeat(4, 9), bpm: 80, window: 0.22, see: 0, count: true },
    'march-long': { bars: repeat(4, 12), bpm: 86, window: 0.21, see: 0, count: true },
    waltz: { bars: repeat(3, 11), bpm: 96, window: 0.19, see: 2.2, count: true },
    woods: { bars: repeat(3, 14), bpm: 100, window: 0.18, see: 1.8, count: false },
    switch: { bars: repeat(4, 5).concat(repeat(3, 6)), bpm: 92, window: 0.17, see: 1.4, count: false },
    party: { bars: repeat(4, 4).concat(repeat(3, 4), repeat(4, 4)), bpm: 96, window: 0.16, see: 1.2, count: false }
  };
  var LIVES = 3;

  /* Every beat: [{ beat (from the start), bar, n (1 is the first beat of a bar), size }] */
  function makeBeats(levelId) {
    var out = [], at = 0;
    LEVELS[levelId].bars.forEach(function (size, bar) {
      for (var n = 1; n <= size; n++) out.push({ beat: at++, bar: bar, n: n, size: size });
    });
    return out;
  }
  /* The nearest rock not yet decided, within the window; or -1. */
  function judge(rocks, time, windowSec) {
    var best = -1;
    rocks.forEach(function (r, i) {
      if (r.done) return;
      var d = Math.abs(r.t - time);
      if (d <= windowSec && (best < 0 || d < Math.abs(rocks[best].t - time))) best = i;
    });
    return best;
  }
  function starsFor(score) { return score >= 0.9 ? 3 : score >= 0.75 ? 2 : score >= 0.5 ? 1 : 0; }

  var level = null, beats = [], rocks = [], start = 0, frame = 0, cleared = 0, oops = 0, lives = LIVES, over = true, session = 0;
  var bumps = 0, extra = 0; // rocks missed; extra seconds of timing allowed after a bump on Easy
  var jumpAt = -9, bumpAt = -9, canvas = null, pen = null, W = 0, H = 0, puffs = [];

  MG.dino = {
    LEVELS: LEVELS, makeBeats: makeBeats, judge: judge, starsFor: starsFor,
    rocks: function () { return rocks; },
    state: function () { return { cleared: cleared, oops: oops, lives: lives, bumps: bumps, over: over, start: start }; }
  };

  function beatLen() { return 60 / LEVELS[level.id].bpm; }
  function air() { return Math.min(0.55, beatLen() * 0.8); }
  function stats() {
    MG.arcade.stats({ Jumps: cleared + '/' + rocks.length, Lives: MG.arcade.hearts(lives, LIVES) });
    MG.arcade.progress(cleared, rocks.length, 'Jumped ' + cleared + ' of ' + rocks.length);
  }

  /* An oom-pah band: a low note and a drum on beat 1, a soft chord on the others. */
  function build() {
    var ctx = A.context(), b = beatLen();
    start = ctx.currentTime + 0.6;
    beats = makeBeats(level.id).map(function (x) { x.t = start + x.beat * b; return x; });
    rocks = beats.filter(function (x) { return x.n === 1 && x.bar > 0; }).map(function (x) { return { t: x.t, bar: x.bar, size: x.size }; });
    beats.forEach(function (x) {
      var g = x.bar % 2 === 0; // C, then G
      if (x.n === 1) {
        A.playPitch('piano', g ? 48 : 55, x.t, b * 0.9, 1);
        A.tone(85, x.t, 0.3, 0.9, 'sine', 40);
        A.click(x.t, true);
      } else {
        (g ? [64, 67] : [62, 67]).forEach(function (m) { A.playPitch('piano', m, x.t, b * 0.5, 0.28); });
        A.click(x.t, false);
      }
    });
  }

  /* ---------- Drawing ---------- */
  function fit() {
    var ratio = window.devicePixelRatio || 1;
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = W * ratio;
    canvas.height = H * ratio;
    pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  var INK = '#3a1240';
  function blob(x, y, rx, ry, fill) {
    pen.beginPath();
    pen.ellipse(x, y, rx, ry, 0, 0, 7);
    pen.fillStyle = fill;
    pen.fill();
    pen.lineWidth = 3;
    pen.strokeStyle = INK;
    pen.stroke();
  }

  /* A round green dino, facing right. run: 0..1 through a step. */
  function drawDino(x, y, s, run, hurt) {
    var leg = Math.sin(run * Math.PI * 2) * 6 * s;
    pen.save();
    if (hurt) { pen.translate(x, y); pen.rotate(-0.35); pen.translate(-x, -y); }
    var body = hurt ? '#ffb3a8' : '#5ad17a';
    pen.lineJoin = 'round';
    // tail
    pen.beginPath();
    pen.moveTo(x - 22 * s, y - 30 * s);
    pen.lineTo(x - 52 * s, y - 18 * s);
    pen.lineTo(x - 20 * s, y - 14 * s);
    pen.closePath();
    pen.fillStyle = body; pen.fill(); pen.lineWidth = 3; pen.strokeStyle = INK; pen.stroke();
    // legs
    [[-10, leg], [10, -leg]].forEach(function (l) {
      pen.beginPath();
      pen.roundRect ? pen.roundRect(x + l[0] * s - 6 * s, y - 16 * s, 12 * s, 18 * s + l[1] * 0.5, 5 * s) : pen.rect(x + l[0] * s - 6 * s, y - 16 * s, 12 * s, 18 * s);
      pen.fillStyle = body; pen.fill(); pen.stroke();
    });
    // spikes
    pen.fillStyle = '#ffcf33';
    for (var i = 0; i < 4; i++) {
      var sx = x - 18 * s + i * 12 * s, sy = y - 50 * s + Math.abs(i - 1.5) * 4 * s;
      pen.beginPath(); pen.moveTo(sx - 6 * s, sy + 6 * s); pen.lineTo(sx, sy - 8 * s); pen.lineTo(sx + 6 * s, sy + 6 * s); pen.closePath(); pen.fill(); pen.stroke();
    }
    blob(x, y - 30 * s, 28 * s, 22 * s, body);
    blob(x + 30 * s, y - 52 * s, 20 * s, 16 * s, body);
    blob(x + 2 * s, y - 24 * s, 14 * s, 12 * s, hurt ? '#ffd9d3' : '#c8f5b0');
    // eye and smile
    pen.fillStyle = '#fff';
    pen.beginPath(); pen.arc(x + 34 * s, y - 57 * s, 6 * s, 0, 7); pen.fill(); pen.stroke();
    pen.fillStyle = INK;
    pen.beginPath(); pen.arc(x + 36 * s, y - 57 * s, 2.6 * s, 0, 7); pen.fill();
    pen.beginPath(); pen.arc(x + 38 * s, y - 48 * s, 6 * s, 0.2, hurt ? 0.2 : 2.2); pen.stroke();
    pen.restore();
  }

  function drawRock(x, y, s, shown) {
    if (!shown) {
      blob(x, y - 12 * s, 30 * s, 20 * s, '#3fa34d'); // a bush hides it
      return;
    }
    pen.beginPath();
    pen.moveTo(x - 26 * s, y);
    pen.quadraticCurveTo(x - 28 * s, y - 30 * s, x - 6 * s, y - 34 * s);
    pen.quadraticCurveTo(x + 22 * s, y - 36 * s, x + 26 * s, y);
    pen.closePath();
    pen.fillStyle = '#a7a2b5'; pen.fill(); pen.lineWidth = 3; pen.strokeStyle = INK; pen.stroke();
    pen.fillStyle = '#d6d2e0';
    pen.beginPath(); pen.ellipse(x - 8 * s, y - 24 * s, 7 * s, 4 * s, -0.4, 0, 7); pen.fill();
  }

  function draw(now) {
    var b = beatLen(), s = Math.max(0.7, Math.min(1.3, H / 330)), ground = H * 0.78, dx = W * 0.22;
    var px = Math.max(90, W * 0.17) / b; // pixels for each second
    var scroll = (now - start) * px;
    // sky, sun and volcanoes
    var sky = pen.createLinearGradient(0, 0, 0, ground);
    sky.addColorStop(0, '#ffd28a'); sky.addColorStop(1, '#ffefc4');
    pen.fillStyle = sky; pen.fillRect(0, 0, W, H);
    pen.fillStyle = '#fff6d8';
    pen.beginPath(); pen.arc(W * 0.82, H * 0.2, 30 * s, 0, 7); pen.fill();
    for (var v = -1; v < 4; v++) {
      var vx = v * 420 * s - (scroll * 0.2) % (420 * s);
      pen.fillStyle = '#c97b63';
      pen.beginPath(); pen.moveTo(vx, ground); pen.lineTo(vx + 120 * s, ground - 150 * s); pen.lineTo(vx + 170 * s, ground - 150 * s); pen.lineTo(vx + 300 * s, ground); pen.fill();
      pen.fillStyle = '#ff7a59';
      pen.beginPath(); pen.moveTo(vx + 120 * s, ground - 150 * s); pen.lineTo(vx + 170 * s, ground - 150 * s); pen.lineTo(vx + 160 * s, ground - 128 * s); pen.lineTo(vx + 130 * s, ground - 130 * s); pen.fill();
    }
    pen.fillStyle = '#8fd66a'; pen.fillRect(0, ground, W, H - ground);
    pen.fillStyle = '#6fbf4c'; pen.fillRect(0, ground, W, 8);
    var L = LEVELS[level.id], shift = air() * 0.3;
    // a post on every beat, gold and numbered on beat 1
    beats.forEach(function (x) {
      var bx = dx + (x.t + shift - now) * px;
      if (bx < -40 || bx > W + 40) return;
      var one = x.n === 1, show = x.bar === 0 || L.count;
      pen.fillStyle = one ? '#ffcf33' : '#fff';
      pen.strokeStyle = INK; pen.lineWidth = 2.5;
      pen.beginPath(); pen.arc(bx, ground + 30 * s, (one ? 16 : 11) * s, 0, 7); pen.fill(); pen.stroke();
      if (show) {
        pen.fillStyle = INK;
        pen.font = '700 ' + Math.round((one ? 18 : 13) * s) + 'px Fredoka, sans-serif';
        pen.textAlign = 'center'; pen.textBaseline = 'middle';
        pen.fillText(x.n, bx, ground + 31 * s);
      }
    });
    rocks.forEach(function (r) {
      var rx = dx + (r.t + shift - now) * px;
      if (rx < -60 || rx > W + 60 || r.done === 'hit' && rx < dx - 50) return;
      drawRock(rx, ground, s, !L.see || r.t - now < L.see * b || r.done);
    });
    // the dino
    var since = now - jumpAt, J = air(), lift = since >= 0 && since < J ? Math.sin(Math.PI * since / J) * 110 * s : 0;
    var hurt = now - bumpAt < 0.5;
    drawDino(dx, ground - lift, s, lift ? 0.25 : ((now - start) / b) % 1, hurt);
    puffs = puffs.filter(function (p) { return now - p.t < 0.5; });
    puffs.forEach(function (p) {
      var k = (now - p.t) / 0.5;
      pen.globalAlpha = 1 - k;
      pen.fillStyle = '#fff';
      pen.beginPath(); pen.arc(p.x - k * 30, ground - 6 - k * 10, (8 + k * 10) * s, 0, 7); pen.fill();
      pen.globalAlpha = 1;
    });
    // the count-in, big in the sky
    if (now < start + beats.filter(function (x) { return x.bar === 0; }).length * b && now >= start - 0.05) {
      var n = Math.floor((now - start) / b) + 1;
      pen.fillStyle = INK;
      pen.font = '700 ' + Math.round(64 * s) + 'px Fredoka, sans-serif';
      pen.textAlign = 'center';
      pen.fillText(n, W / 2, H * 0.32);
      pen.font = '700 ' + Math.round(20 * s) + 'px Fredoka, sans-serif';
      pen.fillText('Listen and count…', W / 2, H * 0.32 + 40 * s);
    }
  }

  function counter(now) {
    var b = beatLen(), cur = null;
    beats.forEach(function (x) { if (now >= x.t - 0.05) cur = x; });
    var box = $('#count');
    var show = cur && (LEVELS[level.id].count || cur.bar === 0);
    box.hidden = !show;
    if (!show) return;
    if (box.getAttribute('data-size') !== String(cur.size)) {
      box.setAttribute('data-size', cur.size);
      box.replaceChildren();
      for (var i = 1; i <= cur.size; i++) box.appendChild(el('span', { class: i === 1 ? 'one' : '' }, i));
    }
    Array.prototype.forEach.call(box.children, function (c, i) { c.classList.toggle('is-on', i + 1 === cur.n && now - cur.t < b * 0.6); });
  }

  function frameFn() {
    if (over) return;
    var now = A.heardTime(), L = LEVELS[level.id];
    rocks.forEach(function (r) {
      if (!r.done && now > r.t + Math.max(L.window + extra, air() * 0.3)) {
        r.done = 'miss';
        bumps++;
        // On Easy a bump costs no life, and the next jumps may be a little early or late.
        if (MG.arcade.gentle()) extra = Math.min(0.08, extra + 0.03);
        else lives--;
        bumpAt = now;
        A.tone(150, 0, 0.3, 0.4, 'square', 70);
        MG.say(lives ? 'Bump! Jump right on the big beat: ONE!' : 'Bump!', 'bad');
        stats();
        if (!lives) lose();
      }
    });
    if (over) return;
    draw(now);
    counter(now);
    // the meter changes in the surprise level
    var x = beats.filter(function (q) { return q.n === 1 && Math.abs(q.t - now) < 0.03; })[0];
    if (x && x.bar > 0 && beats[x.beat - 1] && beats[x.beat - 1].size !== x.size && !x.told) {
      x.told = true;
      MG.say('The music changed! Now count 1 2 3.', 'good');
    }
    if (now > beats[beats.length - 1].t + 1.2) { finish(); return; }
    frame = requestAnimationFrame(frameFn);
  }

  function jump(e) {
    if (over || !rocks.length) return;
    if (e && e.preventDefault) e.preventDefault();
    A.unlock().catch(function () {});
    var when = A.eventTime(e), now = A.heardTime();
    $('#jump').classList.add('hit');
    setTimeout(function () { $('#jump').classList.remove('hit'); }, 90);
    jumpAt = now;
    puffs.push({ t: now, x: W * 0.22 });
    if (when < start + (beats.filter(function (x) { return x.bar === 0; }).length - 0.5) * beatLen()) return; // still counting in
    var i = judge(rocks, when, LEVELS[level.id].window + extra);
    if (i < 0) {
      oops++;
      MG.say('Hop! Save your jumps for beat 1.');
    } else {
      rocks[i].done = 'hit';
      cleared++;
      A.tone(660, 0, 0.12, 0.2, 'triangle', 990);
      MG.say(MG.pick(['Jump! Right on ONE!', 'Over the rock!', 'Great timing!', 'Boing!']), 'good');
    }
    stats();
  }

  function lose() {
    over = true;
    cancelAnimationFrame(frame);
    MG.audio.stopAll();
    MG.arcade.later(function () {
      MG.arcade.finish({ stars: 0, title: 'Ouch, three bumps', text: 'Count along: ONE two three four. Jump on every ONE!' });
    }, 700);
  }

  function finish() {
    over = true;
    cancelAnimationFrame(frame);
    var score = Math.max(0, (cleared - oops * 0.5) / rocks.length);
    MG.arcade.finish({
      stars: MG.arcade.gentle() ? Math.max(1, starsFor(score)) : starsFor(score), title: 'You jumped ' + cleared + ' of ' + rocks.length + ' rocks!',
      text: oops > 2 ? 'Lots of extra hops! Jump only on beat 1.' : score >= 0.9 ? 'You can feel beat 1. Great rhythm!' : 'Tip: count out loud and jump on every ONE.'
    });
  }

  function begin() {
    var mine = ++session;
    MG.audio.stopAll();
    cancelAnimationFrame(frame);
    cleared = oops = bumps = 0;
    extra = 0;
    lives = LIVES;
    rocks = [];
    beats = [];
    jumpAt = bumpAt = -9;
    over = false;
    fit();
    $('#count').hidden = true;
    $('#count').removeAttribute('data-size');
    MG.say('Listen to one bar, then jump on every ONE!');
    MG.arcade.progress(0, 1, 'Get ready…');
    A.unlock().then(function () { return A.loadPlayable('piano'); }).then(function () {
      if (over || mine !== session) return;
      build();
      stats();
      frame = requestAnimationFrame(frameFn);
    }).catch(function () { MG.say('This game needs sound. Please turn the sound on and press Restart.', 'bad'); });
  }

  canvas = $('#run');
  pen = canvas.getContext('2d');
  $('#jump').addEventListener('pointerdown', jump);
  $('#jump').addEventListener('click', function (e) { if (e.detail === 0) jump(e); });
  canvas.addEventListener('pointerdown', jump);
  document.addEventListener('keydown', function (e) {
    if ((e.code !== 'Space' && e.key !== 'ArrowUp') || over || e.repeat || $('dialog[open]')) return;
    e.preventDefault();
    jump(e);
  });
  MG.onWidthChange(canvas.parentNode, function () { if (!over) fit(); });

  MG.arcade.init({
    id: 'dino',
    levels: [
      { id: 'march', name: 'Dino march', about: 'Count 1 2 3 4 and jump on every 1' },
      { id: 'march-long', name: 'Long march', about: 'Count 1 2 3 4 for longer, a little faster' },
      { id: 'waltz', name: 'Dino waltz', about: 'Count 1 2 3. The rocks hide in bushes!' },
      { id: 'woods', name: 'Woods waltz', about: 'Count 1 2 3 on your own. No numbers!' },
      { id: 'switch', name: 'Surprise dance', about: 'The music changes from 4 beats to 3. Listen!' },
      { id: 'party', name: 'Dino dance party', about: '4 beats, then 3, then 4 again. Listen!' }
    ],
    start: function (which) { level = which; begin(); },
    stop: function () {
      over = true;
      session++;
      cancelAnimationFrame(frame);
      MG.audio.stopAll();
    }
  });
})();
