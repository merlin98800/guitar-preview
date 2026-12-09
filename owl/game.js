/* Owl's Night Catch: fireflies fly along the five music lines toward the owl.
   Tap the letter of each one before it gets past. Each catch sings its note. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio;

  /* Places on the staff: 0 is E on the bottom line, each step is one line or space.
     -2 is middle C below the staff, 10 is A above it. */
  var LETTERS = 'CDEFGAB';
  function letter(step) { return LETTERS[((step + 2) % 7 + 7) % 7]; }
  var SCALE = [0, 2, 4, 5, 7, 9, 11];
  function midi(step) {
    var i = step + 2, octave = Math.floor(i / 7);
    return 60 + octave * 12 + SCALE[i - octave * 7];
  }
  function onLine(step) { return step % 2 === 0; }
  /* A short line through the note, for notes above or below the five lines. */
  function ledger(step) { return onLine(step) && (step < 0 || step > 8); }

  /* steps: places a firefly can fly. letters: the answer buttons.
     time: seconds to fly across. most: fireflies at once. help: letters written by the lines. */
  var LEVELS = {
    low: { steps: [0, 1, 2, 3], letters: 'EFGA', count: 10, time: 9, most: 1, help: true },
    more: { steps: [0, 1, 2, 3, 4, 5], letters: 'EFGABC', count: 10, time: 8.5, most: 1, help: true },
    all: { steps: [0, 1, 2, 3, 4, 5, 6, 7, 8], letters: LETTERS, count: 12, time: 7.5, most: 1, help: false },
    quick: { steps: [0, 1, 2, 3, 4, 5, 6, 7, 8], letters: LETTERS, count: 14, time: 6.5, most: 1, help: false },
    ledger: { steps: [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], letters: LETTERS, count: 14, time: 6.5, most: 2, help: false },
    storm: { steps: [-2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], letters: LETTERS, count: 16, time: 5.8, most: 2, help: false }
  };
  var LIVES = 3, CATCH_X = 16; // a firefly left of this (in % of the width) has got away

  /* The places for a whole game: every place comes up, never the same twice in a row. */
  function makeNotes(levelId, n) {
    var L = LEVELS[levelId], out = [], bag = [];
    while (out.length < n) {
      if (!bag.length) bag = MG.shuffle(L.steps);
      var s = bag.pop();
      if (out.length && s === out[out.length - 1]) { bag.unshift(s); if (bag.length === 1) bag = MG.shuffle(L.steps); continue; }
      out.push(s);
    }
    return out;
  }
  function starsFor(won, lives, wrong, caught, count) {
    if (!won) return caught >= count / 2 ? 1 : 0;
    return lives === LIVES && wrong <= 1 ? 3 : lives >= 2 ? 2 : 1;
  }
  function top(step) { return 68 - step * 5; } // % from the top of the scene

  var level = null, notes = [], flies = [], caught = 0, wrong = 0, lives = LIVES, streak = 0, spawned = 0, escaped = 0;
  var clock = 0, last = 0, frame = 0, over = true, paused = false, nextSpawn = 0, speed = 1;

  MG.owl = {
    LEVELS: LEVELS, letter: letter, midi: midi, ledger: ledger, makeNotes: makeNotes, starsFor: starsFor,
    flies: function () { return flies; },
    target: function () { return target(); },
    state: function () { return { caught: caught, lives: lives, wrong: wrong, escaped: escaped, speed: speed, over: over }; }
  };

  function stats() {
    MG.arcade.stats({ Caught: caught + '/' + LEVELS[level.id].count, Lives: MG.arcade.hearts(lives, LIVES) });
    MG.arcade.progress(caught, LEVELS[level.id].count, 'Caught ' + caught + ' of ' + LEVELS[level.id].count);
  }

  /* The firefly to name: the one nearest the owl. */
  function target() {
    var best = null;
    flies.forEach(function (f) { if (!f.gone && (!best || f.x < best.x)) best = f; });
    return best;
  }

  function drawStaff() {
    var box = $('#staff');
    box.replaceChildren();
    for (var s = 0; s <= 8; s += 2) box.appendChild(el('i', { class: 'line', style: 'top:' + top(s) + '%' }));
    box.appendChild(el('b', { class: 'clef', 'aria-hidden': 'true' }, '𝄞'));
    if (LEVELS[level.id].help) {
      LEVELS[level.id].steps.forEach(function (s) {
        box.appendChild(el('span', { class: 'helper' + (onLine(s) ? ' on-line' : ''), style: 'top:' + top(s) + '%' }, letter(s)));
      });
    }
  }

  function spawn() {
    var step = notes[spawned++];
    var node = el('div', { class: 'fly' + (ledger(step) ? ' has-ledger' : ''), style: 'top:' + top(step) + '%', 'data-step': step },
      el('i', { class: 'wing' }), el('b', { class: 'head' }), el('span', { class: 'tag' }, letter(step)));
    $('#flies').appendChild(node);
    flies.push({ step: step, x: 104, node: node, misses: 0 });
  }

  function mark() {
    var t = target();
    flies.forEach(function (f) { f.node.classList.toggle('is-target', f === t); });
  }

  function remove(f) {
    f.gone = true;
    flies = flies.filter(function (x) { return x !== f; });
    MG.arcade.later(function () { f.node.remove(); }, 700);
  }

  function owlDoes(cls) {
    var o = $('#owl');
    o.classList.remove('is-catch', 'is-oops');
    void o.offsetWidth;
    o.classList.add(cls);
  }

  function tick(ts) {
    if (over) return;
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000);
    last = ts;
    if (!paused) {
      clock += dt;
      var L = LEVELS[level.id], w = 100 / (L.time * speed);
      if (spawned < notes.length && flies.length < L.most && clock >= nextSpawn) {
        spawn();
        nextSpawn = clock + L.time * speed * 0.45;
        mark();
      }
      flies.slice().forEach(function (f) {
        f.x -= w * dt;
        f.node.style.left = f.x + '%';
        if (f.x < CATCH_X) escape(f);
      });
      if (!flies.length && spawned < notes.length && nextSpawn > clock + 0.6) nextSpawn = clock + 0.6;
    }
    frame = requestAnimationFrame(tick);
  }

  function escape(f) {
    escaped++;
    streak = 0;
    // A miss slows the next fireflies a little. On Easy, no life is lost and the firefly comes back later.
    if (MG.arcade.gentle()) {
      speed = Math.min(1.35, speed * 1.12);
      if (notes.length - spawned < 3 && escaped <= LEVELS[level.id].count) notes.push(f.step);
    } else {
      lives--;
      speed = Math.min(1.15, speed * 1.06);
    }
    f.node.classList.add('is-gone');
    remove(f);
    owlDoes('is-oops');
    A.tone(520, 0, 0.35, 0.18, 'sine', 260);
    var s = f.step;
    MG.say('Whoosh! That one was ' + letter(s) + '. ' + (MG.arcade.gentle() ? 'It will fly back! ' : '') + (onLine(s) && s >= 0 && s <= 8 ? 'Lines: Every Good Bird Does Fly.' : s > 0 && s < 8 ? 'Spaces spell F A C E.' : 'Count the steps from the lines.'), 'bad');
    stats();
    mark();
    check();
  }

  function answer(l) {
    if (over || paused) return;
    var f = target();
    if (!f) return;
    var btn = $('#letters [data-letter="' + l + '"]');
    if (btn) { btn.classList.remove('is-pressed'); void btn.offsetWidth; btn.classList.add('is-pressed'); }
    if (l !== letter(f.step)) {
      wrong++;
      streak = 0;
      f.misses++;
      f.node.classList.remove('is-shake');
      void f.node.offsetWidth;
      f.node.classList.add('is-shake');
      // Easy shows the letter after one miss, the others after two.
      if (f.misses >= (LEVELS[level.id].help ? 1 : 2)) f.node.classList.add('show-tag');
      A.tone(180, 0, 0.18, 0.2, 'square', 140);
      MG.say('Not ' + l + '! ' + (onLine(f.step) ? 'It sits on a line.' : 'It sits in a space.') + ' Look again.', 'bad');
      stats();
      return;
    }
    caught++;
    streak++;
    speed = Math.max(0.7, Math.min(speed, 1.1) * 0.97);
    f.node.classList.add('is-caught');
    remove(f);
    owlDoes('is-catch');
    var ctx = A.context();
    if (ctx) A.playPitch('piano', midi(f.step), ctx.currentTime + 0.02, 0.7, 0.8);
    $('#jar b').textContent = caught;
    MG.fx.burst($('#jar'), '#fff27a', 14);
    MG.say(streak >= 3 ? streak + ' in a row! ' + l + '!' : MG.pick(['Yum! That was ' + l + '!', 'Caught! ' + l + '!', 'Hoo-ray, ' + l + '!']), 'good');
    stats();
    mark();
    if (!flies.length) nextSpawn = Math.min(nextSpawn, clock + 0.5);
    check();
  }

  function check() {
    var L = LEVELS[level.id];
    var won = caught + 0 >= L.count || (spawned >= notes.length && !flies.length && lives > 0);
    if (lives > 0 && !won) return;
    over = true;
    cancelAnimationFrame(frame);
    won = lives > 0;
    MG.arcade.later(function () {
      MG.arcade.finish({
        stars: MG.arcade.gentle() ? MG.arcade.gentleStars(escaped + wrong / 2) : starsFor(won, lives, wrong, caught, L.count),
        title: won ? 'You caught ' + caught + ' fireflies!' : 'The fireflies got away',
        text: won ? (wrong ? 'Lines: Every Good Bird Does Fly. Spaces: F A C E.' : 'You named every note. A real note reader!')
          : 'Tip: find the line or space first, then say its letter.'
      });
    }, 700);
  }

  function begin() {
    var L = LEVELS[level.id];
    over = false;
    paused = false;
    caught = wrong = streak = spawned = escaped = 0;
    lives = LIVES;
    speed = 1;
    clock = 0;
    last = 0;
    nextSpawn = 1.2;
    flies = [];
    // A few extra in case some get away.
    notes = makeNotes(level.id, L.count + LIVES);
    $('#flies').replaceChildren();
    $('#jar b').textContent = '0';
    drawStaff();
    $('#letters').replaceChildren();
    L.letters.split('').forEach(function (l, i) {
      $('#letters').appendChild(el('button', {
        type: 'button', class: 'letter-btn', 'data-letter': l, style: '--i:' + i,
        onclick: function () { answer(l); }
      }, l));
    });
    $('#letters').style.setProperty('--n', L.letters.length);
    A.loadPlayable('piano');
    MG.say('Here they come! Tap the letter of the glowing firefly.');
    stats();
    frame = requestAnimationFrame(tick);
  }

  document.addEventListener('keydown', function (e) {
    if (over || e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]')) return;
    var l = e.key.toUpperCase();
    if (l.length === 1 && LEVELS[level.id].letters.indexOf(l) >= 0) { e.preventDefault(); answer(l); }
  });

  MG.arcade.init({
    id: 'owl',
    levels: [
      { id: 'low', name: 'First fireflies', about: 'Four low notes: E, F, G and A, with helper letters' },
      { id: 'more', name: 'More fireflies', about: 'Six notes, E to C, with helper letters' },
      { id: 'all', name: 'The whole tree', about: 'Every note on the five lines, from E to F' },
      { id: 'quick', name: 'Quick fireflies', about: 'Every note on the lines, flying faster' },
      { id: 'ledger', name: 'Night storm', about: 'Notes above and below the lines, two at a time!' },
      { id: 'storm', name: 'Firefly storm', about: 'Every note, two at a time, and very fast!' }
    ],
    start: function (which) { level = which; begin(); },
    stop: function () {
      over = true;
      cancelAnimationFrame(frame);
      $('#flies').replaceChildren();
    },
    pause: function () { paused = true; },
    resume: function () { paused = false; }
  });
})();
