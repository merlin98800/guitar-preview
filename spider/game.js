/* Spider Snack: bugs land on the frets of a guitar neck. Tap the finger with the same
   number as the fret (fret 3, finger 3) and Itsy the spider zips over to catch it. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio;

  var OPEN = [40, 45, 50, 55, 59, 64]; // low E to high E
  var NAMES = ['E', 'A', 'D', 'G', 'B', 'e'];
  var FINGERS = ['pointer', 'middle', 'ring', 'pinky'];
  var BUGS = ['🐞', '🪲', '🐜', '🦗', '🪰'];
  /* life: seconds a bug stays. most: bugs at once. every: seconds between bugs. numbers: fret numbers shown. */
  var LEVELS = {
    two: { strings: [5], frets: [1, 2], count: 10, life: 6.5, most: 1, every: 1, numbers: true },
    three: { strings: [5], frets: [1, 2, 3], count: 12, life: 6, most: 1, every: 1, numbers: true },
    four: { strings: [3, 4, 5], frets: [1, 2, 3, 4], count: 14, life: 5, most: 2, every: 2.2, numbers: true },
    web: { strings: [2, 3, 4, 5], frets: [1, 2, 3, 4], count: 16, life: 4.6, most: 2, every: 2, numbers: true },
    across: { strings: [0, 1, 2, 3, 4, 5], frets: [1, 2, 3, 4], count: 18, life: 4, most: 3, every: 1.5, numbers: false },
    giant: { strings: [0, 1, 2, 3, 4, 5], frets: [1, 2, 3, 4], count: 22, life: 3.6, most: 3, every: 1.3, numbers: false }
  };
  var LIVES = 3;

  function fretX(f) { return 7 + (f - 0.5) * 23; } // % from the left
  function stringY(s) { return 16 + (5 - s) * 13.6; } // % from the top; high e on top, as in tab

  /* A spot for the next bug: not where a bug already is, and not the same fret every time. */
  function makeSpot(levelId, taken, lastFret) {
    var L = LEVELS[levelId], spots = [];
    L.strings.forEach(function (s) {
      L.frets.forEach(function (f) {
        if (!taken.some(function (t) { return t.string === s || t.fret === f; }) && (L.frets.length < 3 || f !== lastFret)) spots.push({ string: s, fret: f });
      });
    });
    if (!spots.length) L.strings.forEach(function (s) {
      L.frets.forEach(function (f) { if (!taken.some(function (t) { return t.string === s && t.fret === f; })) spots.push({ string: s, fret: f }); });
    });
    return spots.length ? MG.pick(spots) : null;
  }
  function starsFor(won, lives, wrong, caught, count) {
    if (!won) return caught >= count / 2 ? 1 : 0;
    return lives === LIVES && wrong <= 2 ? 3 : lives >= 2 ? 2 : 1;
  }

  var level = null, bugs = [], caught = 0, wrong = 0, lives = LIVES, streak = 0, lastFret = 0, born = 0, escaped = 0;
  var ease = 1; // more time for each bug after a miss, a little less after catches
  var clock = 0, last = 0, frame = 0, over = true, paused = false, nextBug = 0;

  MG.spider = {
    LEVELS: LEVELS, makeSpot: makeSpot, starsFor: starsFor,
    bugs: function () { return bugs; },
    state: function () { return { caught: caught, wrong: wrong, lives: lives, escaped: escaped, ease: ease, over: over }; }
  };

  function stats() {
    var n = LEVELS[level.id].count;
    MG.arcade.stats({ Bugs: caught + '/' + n, Lives: MG.arcade.hearts(lives, LIVES) });
    MG.arcade.progress(caught, n, 'Caught ' + caught + ' of ' + n);
  }

  function drawNeck() {
    var L = LEVELS[level.id], neck = $('#neck');
    neck.replaceChildren();
    for (var s = 0; s < 6; s++) {
      neck.appendChild(el('i', { class: 'string' + (L.strings.indexOf(s) < 0 ? ' is-quiet' : ''), style: 'top:' + stringY(s) + '%; --w:' + (1.5 + (5 - s) * 0.5) + 'px' }));
      neck.appendChild(el('span', { class: 'string-name', style: 'top:' + stringY(s) + '%' }, NAMES[s]));
    }
    for (var f = 1; f <= 4; f++) {
      neck.appendChild(el('i', { class: 'wire', style: 'left:' + (7 + f * 23) + '%' }));
      if (L.numbers) neck.appendChild(el('b', { class: 'fret-num', style: 'left:' + fretX(f) + '%' }, String(f)));
    }
    neck.appendChild(el('i', { class: 'inlay', style: 'left:' + fretX(3) + '%' }));
  }

  function spawn() {
    var spot = makeSpot(level.id, bugs, lastFret);
    if (!spot) return;
    lastFret = spot.fret;
    var node = el('div', { class: 'bug', style: 'left:' + fretX(spot.fret) + '%; top:' + stringY(spot.string) + '%', 'data-fret': spot.fret, 'data-string': spot.string },
      el('i', { class: 'ring' }), el('b', {}, MG.pick(BUGS)));
    $('#bugs').appendChild(node);
    bugs.push({ string: spot.string, fret: spot.fret, born: clock, life: LEVELS[level.id].life * ease, node: node, id: ++born });
  }

  function gone(b) {
    bugs = bugs.filter(function (x) { return x !== b; });
    MG.arcade.later(function () { b.node.remove(); }, 600);
  }

  function spiderTo(b) {
    var sp = $('#itsy');
    sp.style.left = fretX(b.fret) + '%';
    sp.style.top = stringY(b.string) + '%';
    sp.classList.remove('is-home');
    MG.arcade.later(function () { if (!over) { sp.classList.add('is-home'); sp.style.left = ''; sp.style.top = ''; } }, 650);
  }

  function tick(ts) {
    if (over) return;
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000);
    last = ts;
    if (!paused) {
      clock += dt;
      var L = LEVELS[level.id];
      var more = MG.arcade.gentle() ? caught + bugs.length < L.count : caught + bugs.length < L.count + LIVES;
      if (bugs.length < L.most && clock >= nextBug && more) {
        spawn();
        nextBug = clock + L.every;
      }
      bugs.slice().forEach(function (b) {
        var left = 1 - (clock - b.born) / (b.life || L.life);
        b.node.style.setProperty('--p', Math.max(0, left));
        b.node.classList.toggle('is-late', left < 0.3);
        if (left <= 0) {
          escaped++;
          streak = 0;
          // On Easy no life is lost: another bug comes instead.
          if (MG.arcade.gentle()) ease = Math.min(1.5, ease * 1.15);
          else { lives--; ease = Math.min(1.25, ease * 1.08); }
          b.node.classList.add('is-away');
          gone(b);
          A.tone(600, 0, 0.3, 0.12, 'sine', 900);
          MG.say('Bzzz, it flew away! That was fret ' + b.fret + ': finger ' + b.fret + '.', 'bad');
          glow(b.fret);
          stats();
          check();
        }
      });
      if (!bugs.length && nextBug > clock + 0.5) nextBug = clock + 0.5;
    }
    if (!over) frame = requestAnimationFrame(tick);
  }

  function glow(n) {
    var btn = $('.finger-btn[data-finger="' + n + '"]');
    if (!btn) return;
    btn.classList.add('is-glow');
    MG.arcade.later(function () { btn.classList.remove('is-glow'); }, 1200);
  }

  function finger(n) {
    if (over || paused) return;
    var btn = $('.finger-btn[data-finger="' + n + '"]');
    if (btn) { btn.classList.remove('is-pressed'); void btn.offsetWidth; btn.classList.add('is-pressed'); }
    var mine = bugs.filter(function (b) { return b.fret === n; }).sort(function (a, b) { return a.born - b.born; })[0];
    if (!mine) {
      wrong++;
      streak = 0;
      A.tone(180, 0, 0.16, 0.2, 'square', 140);
      var any = bugs[0];
      MG.say(any ? 'No bug on fret ' + n + '. Look: that bug is on fret ' + any.fret + '!' : 'Wait for a bug to land.', 'bad');
      if (any && LEVELS[level.id].numbers) glow(any.fret);
      stats();
      return;
    }
    caught++;
    streak++;
    ease = Math.max(1, ease * 0.97);
    mine.node.classList.add('is-caught');
    gone(mine);
    spiderTo(mine);
    var ctx = A.context();
    if (ctx) A.playPitch('guitar', OPEN[mine.string] + mine.fret, ctx.currentTime + 0.02, 0.8, 0.9);
    MG.fx.burst(mine.node, '#ffcf33', 12);
    MG.say(streak >= 3 ? streak + ' in a row! Finger ' + n + ', fret ' + n + '!' : 'Snack! Finger ' + n + ' on fret ' + n + '.', 'good');
    stats();
    check();
  }

  function check() {
    var L = LEVELS[level.id];
    if (lives > 0 && caught < L.count) return;
    over = true;
    cancelAnimationFrame(frame);
    var won = lives > 0;
    MG.arcade.later(function () {
      MG.arcade.finish({
        stars: MG.arcade.gentle() ? MG.arcade.gentleStars(escaped + wrong / 2) : starsFor(won, lives, wrong, caught, L.count),
        title: won ? 'Itsy caught ' + caught + ' bugs!' : 'The bugs got away',
        text: won ? 'One finger for each fret: fret 1 is finger 1, fret 4 is finger 4.' : 'Tip: look at the fret number, then tap that finger.'
      });
    }, 600);
  }

  function begin() {
    var L = LEVELS[level.id];
    over = paused = false;
    caught = wrong = streak = lastFret = escaped = 0;
    ease = 1;
    lives = LIVES;
    clock = last = 0;
    nextBug = 1;
    bugs = [];
    $('#bugs').replaceChildren();
    $('#itsy').classList.add('is-home');
    drawNeck();
    var row = $('#fingers');
    row.replaceChildren();
    [1, 2, 3, 4].forEach(function (n) {
      var on = L.frets.indexOf(n) >= 0;
      row.appendChild(el('button', {
        type: 'button', class: 'finger-btn', 'data-finger': n, disabled: !on,
        onclick: function () { finger(n); }
      }, el('b', {}, String(n)), el('small', {}, FINGERS[n - 1])));
    });
    A.loadPlayable('guitar');
    MG.say('A bug is coming! Tap the finger with the same number as its fret.');
    stats();
    frame = requestAnimationFrame(tick);
  }

  document.addEventListener('keydown', function (e) {
    var n = +e.key;
    if (over || !(n >= 1 && n <= 4) || $('dialog[open]')) return;
    var btn = $('.finger-btn[data-finger="' + n + '"]');
    if (!btn || btn.disabled) return;
    e.preventDefault();
    finger(n);
  });
  $('#bugs').addEventListener('click', function (e) {
    if (e.target.closest('.bug') && !over) MG.say('Use the fingers below! A bug on fret 3 needs finger 3.');
  });

  MG.arcade.init({
    id: 'spider',
    levels: [
      { id: 'two', name: 'Two fingers', about: 'Bugs on frets 1 and 2 of the thin string' },
      { id: 'three', name: 'Three fingers', about: 'Frets 1, 2 and 3 of the thin string' },
      { id: 'four', name: 'Four fingers', about: 'All four frets, three strings, two bugs at once' },
      { id: 'web', name: 'Busy web', about: 'Four strings, more bugs, a little quicker' },
      { id: 'across', name: 'Bug storm', about: 'Six strings, no numbers. The dot is fret 3!' },
      { id: 'giant', name: 'Giant storm', about: 'Six strings, three bugs at once, and they are fast!' }
    ],
    start: function (which) { level = which; begin(); },
    stop: function () { over = true; cancelAnimationFrame(frame); $('#bugs').replaceChildren(); },
    pause: function () { paused = true; },
    resume: function () { paused = false; }
  });
})();
