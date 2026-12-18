/* Sing it Back: the bird sings a note, you sing it back into the microphone.
   The little bird follows your voice up and down; keep it in the nest to win.
   Octaves do not matter: a child's voice is higher than a grown-up's, and both are right. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth, L = MG.listen;

  /* tunes: what each round asks for. tol: how close, in cents (100 = one semitone).
     hold: seconds to hold each note. slide: a siren glide up or down instead of notes. */
  var LEVELS = {
    match: { rounds: 6, tol: 100, hold: 0.8, tunes: [[60], [62], [64], [65], [67], [69]] },
    two: { rounds: 5, tol: 90, hold: 0.7, tunes: [[60, 67], [64, 60], [62, 65], [67, 64], [60, 64], [65, 60]] },
    slide: { rounds: 4, slide: true },
    three: { rounds: 5, tol: 80, hold: 0.6, tunes: [[60, 62, 64], [64, 62, 60], [60, 64, 67], [67, 65, 64], [62, 64, 65], [65, 64, 62]] },
    tight: { rounds: 6, tol: 45, hold: 1.4, tunes: [[60], [62], [64], [65], [67], [69], [71]] },
    song: { rounds: 4, tol: 70, hold: 0.5, tunes: [[60, 60, 67, 67, 69], [64, 62, 60, 62, 64], [64, 62, 60], [64, 64, 65, 67, 67], [67, 69, 67, 65, 64]],
      names: ['Twinkle, Twinkle', 'Mary Had a Little Lamb', 'Hot Cross Buns', 'Ode to Joy', 'London Bridge'] }
  };
  var NAMES = { 60: 'Do', 62: 'Re', 64: 'Mi', 65: 'Fa', 67: 'Sol', 69: 'La', 71: 'Ti' };
  /* How long the voice must keep going one way to count as a siren slide, in semitones. */
  var SLIDE = 5;

  /* Is the voice close enough to the note? exact: the sung pitch, as a midi number with decimals. */
  function close(exact, midi, tol) { return Math.abs(L.apart(exact, midi)) * 100 <= tol; }
  /* Did a list of sung pitches slide up (dir 1) or down (dir -1) far enough? */
  function slid(points, dir) {
    var low = Infinity, high = -Infinity;
    for (var i = 0; i < points.length; i++) {
      var p = points[i] * dir;
      if (p < low) { low = p; high = p; }
      if (p > high) high = p;
      if (high - low >= SLIDE) return true;
    }
    return false;
  }
  function makeRound(levelId, n) {
    var Lv = LEVELS[levelId];
    if (Lv.slide) return { slide: n % 2 ? -1 : 1, at: 0, points: [] };
    var k = (n + Math.floor(Math.random() * Lv.tunes.length)) % Lv.tunes.length;
    return { tune: Lv.tunes[k], name: Lv.names ? Lv.names[k] : null, at: 0 };
  }
  MG.sing = { LEVELS: LEVELS, close: close, slid: slid, makeRound: makeRound };

  var level = null, round = null, played = 0, slips = 0, frame = 0, deaf = 0, held = 0, last = 0, tries = 0;
  MG.sing.current = function () { return round; };

  /* The bird sings: the game does not listen meanwhile, so it does not hear itself. */
  function demo() {
    if (!round || !A.context()) return;
    A.stopAll();
    var t = A.context().currentTime + 0.15, r = round, secs;
    if (r.slide) {
      var from = r.slide > 0 ? 57 : 69;
      for (var i = 0; i <= 12; i++) S.play('sing', from + r.slide * i, t + i * 0.12, 0.14, 0.5);
      secs = 1.7;
    } else {
      var list = level.id === 'match' || level.id === 'tight' ? r.tune : r.tune.slice(r.at);
      list.forEach(function (m, k) { S.play('sing', m, t + k * 0.7, 0.62, 0.7); });
      secs = list.length * 0.7;
    }
    deaf = performance.now() + (secs + 0.45) * 1000;
    $('#bird').classList.add('is-singing');
    MG.arcade.later(function () { $('#bird').classList.remove('is-singing'); }, Math.round(secs * 1000));
  }

  function drawDots() {
    var r = round;
    if (r.slide) { $('#sing-dots').replaceChildren(el('span', {}, r.slide > 0 ? '⬆ Slide up like a siren!' : '⬇ Slide down like a siren!')); return; }
    $('#sing-dots').replaceChildren.apply($('#sing-dots'), r.tune.map(function (m, k) {
      return el('span', { class: k < r.at ? 'is-done' : k === r.at ? 'is-now' : null }, k < r.at ? '🎵' : NAMES[m] || '•');
    }));
  }

  /* Every frame: where the voice is, and is it in the nest? */
  function loop(now) {
    if (!round) return;
    frame = requestAnimationFrame(loop);
    var dt = Math.min(0.1, (now - (last || now)) / 1000);
    last = now;
    if (now < deaf) { $('#voice').classList.add('is-quiet'); return; }
    var p = L.pitch(), r = round, Lv = LEVELS[level.id], dot = $('#voice');
    dot.classList.toggle('is-quiet', !p.freq);
    if (!p.freq) { held = Math.max(0, held - dt); meter(); return; }
    if (r.slide) {
      r.points.push(p.exact);
      if (r.points.length > 120) r.points.shift();
      var span = r.points.slice(-40), mid = span.reduce(function (a, b) { return a + b; }, 0) / span.length;
      dot.style.setProperty('--y', Math.max(-1, Math.min(1, (p.exact - mid) / 6)));
      if (slid(r.points, r.slide)) win();
      return;
    }
    var want = r.tune[r.at], d = L.apart(p.exact, want);
    dot.style.setProperty('--y', Math.max(-1, Math.min(1, d / 6)));
    var inside = close(p.exact, want, Lv.tol);
    $('#nest').classList.toggle('is-in', inside);
    $('#hint').textContent = inside ? '' : d < 0 ? '⬆ Higher!' : '⬇ Lower!';
    held = inside ? held + dt : Math.max(0, held - dt * 0.5);
    meter();
    if (held >= Lv.hold) noteDone();
  }
  function meter() {
    var Lv = LEVELS[level.id];
    $('#hold-bar i').style.width = (Lv.hold ? Math.min(100, held / Lv.hold * 100) : 0) + '%';
  }
  function noteDone() {
    var r = round;
    held = 0;
    S.play('bell', r.tune[r.at] + 12, 0, 0.4, 0.4);
    r.at++;
    drawDots();
    if (r.at >= r.tune.length) { win(); return; }
    MG.say(MG.pick(['Yes! ', 'Lovely! ']) + 'Now ' + (NAMES[r.tune[r.at]] || 'the next note') + '.', 'good');
    // In tunes the bird sings the rest again, so you hear what comes next.
    if (level.id !== 'match' && level.id !== 'tight') MG.arcade.later(function () { if (round === r) demo(); }, 300);
  }
  function win() {
    var r = round;
    if (r.done) return;
    r.done = true;
    played++;
    if (tries > 0) slips++;
    A.feedback(true);
    MG.fx.burst($('#nest'), '#fff1a0', 30);
    MG.say(r.slide ? 'Wheee! A perfect siren slide!' : r.name ? 'You sang ' + r.name + '!' : MG.pick(['You sang it!', 'Perfect singing!', 'Tweet tweet! Just right!']), 'good');
    MG.arcade.heard(r.slide ? (r.slide > 0 ? 'A slide up' : 'A slide down') : (r.name || r.tune.map(function (m) { return NAMES[m]; }).join(', ')), tries === 0,
      r.slide ? null : function () { var t = A.context().currentTime + 0.1; r.tune.forEach(function (m, k) { S.play('sing', m, t + k * 0.7, 0.62, 0.7); }); });
    stats();
    MG.arcade.later(function () { if (round === r) next(); }, 1800);
  }

  function stats() {
    var n = LEVELS[level.id].rounds;
    MG.arcade.stats({ Song: Math.min(played + 1, n) + '/' + n, Help: slips });
    MG.arcade.progress(played, n, 'Song ' + Math.min(played + 1, n) + ' of ' + n);
  }

  function newRound() {
    round = makeRound(level.id, played);
    held = 0;
    tries = 0;
    $('#help-me').textContent = '🔁 Help me';
    $('#nest').classList.remove('is-in');
    $('#nest').hidden = !!round.slide;
    $('#hint').textContent = '';
    drawDots();
    meter();
    stats();
    MG.say(round.slide ? 'Listen to the bird, then slide your voice ' + (round.slide > 0 ? 'up' : 'down') + ' like a siren: ooooo!' : 'Listen to the bird, then sing it back. Keep the bird in the nest!');
    var r = round;
    MG.arcade.later(function () { if (round === r) demo(); }, 600);
  }

  /* Skip: hear it again, and this song counts as one with help. */
  function help() {
    if (!round || round.done) return;
    if (tries >= 3) { skip(); return; }
    tries++;
    if (tries >= 3) $('#help-me').textContent = '⏭ Skip this one';
    MG.say(round.slide ? 'Start low and go up high, like a fire engine!' : 'Listen again. Hum it softly first, then sing.');
    demo();
  }

  function skip() {
    var r = round;
    r.done = true;
    played++;
    slips++;
    MG.arcade.heard(r.slide ? 'A siren slide' : (r.name || r.tune.map(function (m) { return NAMES[m]; }).join(', ')), false);
    MG.say('That’s fine! We will try another one.');
    stats();
    MG.arcade.later(function () { if (round === r) next(); }, 1200);
  }

  function next() {
    var n = LEVELS[level.id].rounds;
    if (played >= n) {
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : slips === 0 ? 3 : slips <= 2 ? 2 : slips <= 4 ? 1 : 0;
      round = null;
      cancelAnimationFrame(frame);
      MG.arcade.finish({
        stars: stars, title: n + ' songs sung',
        text: stars === 3 ? 'What a singer! Singing in tune helps you play in tune too.' : 'Tip: hum the note quietly first, then sing it on “la”.'
      });
    } else newRound();
  }

  function begin() {
    cancelAnimationFrame(frame);
    $('#mic-off').hidden = true;
    stats();
    L.start().then(function (ok) {
      if (!round && level) {
        if (!ok) { $('#mic-off').hidden = false; MG.say('This game needs the microphone. Tap “Turn on the microphone” and allow it.', 'bad'); return; }
        newRound();
        last = 0;
        frame = requestAnimationFrame(loop);
      }
    });
  }

  $('#again').addEventListener('click', function () { A.unlock().then(demo).catch(function () {}); });
  $('#help-me').addEventListener('click', help);
  $('#mic-on').addEventListener('click', begin);

  MG.arcade.init({
    id: 'sing',
    levels: [
      { id: 'match', name: 'Sing one note', about: 'The bird sings one note. Sing it back!' },
      { id: 'two', name: 'Two notes', about: 'Sing two notes, one after the other' },
      { id: 'slide', name: 'Siren slides', about: 'Slide your voice up and down like a siren' },
      { id: 'three', name: 'Three-note tunes', about: 'Do, re, mi and friends' },
      { id: 'tight', name: 'Bull’s-eye', about: 'Sing it exactly in tune, and hold it longer' },
      { id: 'song', name: 'Sing a song', about: 'Sing the start of songs you know' }
    ],
    start: function (which) { level = which; played = slips = 0; round = null; begin(); },
    stop: function () { round = null; cancelAnimationFrame(frame); A.stopAll(); L.stop(); }
  });
})();
