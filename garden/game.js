/* Beat Garden: a step sequencer. Each row is a sound, each column a step in time.
   A flower plants that sound on that step. A light sweeps across and plays the flowers.
   Copy a loop you hear, fix a garden with mistakes, or follow a rhythm recipe. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth;

  var SOUNDS = [
    { id: 'kick', name: 'Drum', face: '🥁', flower: '🌻' },
    { id: 'clap', name: 'Clap', face: '👏', flower: '🌷' },
    { id: 'croak', name: 'Frog', face: '🐸', flower: '🍀' },
    { id: 'bell', name: 'Bell', face: '🔔', flower: '🌼' }
  ];
  /* kind: copy (start empty), fix (some flowers are wrong), recipe (follow the words). */
  var LEVELS = {
    one: { kind: 'copy', rows: 1, steps: 4, rounds: 4 },
    two: { kind: 'copy', rows: 2, steps: 4, rounds: 4 },
    fix: { kind: 'fix', rows: 2, steps: 8, rounds: 4, wrong: 1 },
    three: { kind: 'copy', rows: 3, steps: 8, rounds: 4 },
    fix2: { kind: 'fix', rows: 4, steps: 8, rounds: 4, wrong: 2 },
    recipe: { kind: 'recipe', rows: 4, steps: 8, rounds: 4 }
  };
  /* Steps of an 8-step garden: 1 & 2 & 3 & 4 &. */
  var COUNTS8 = ['1', '&', '2', '&', '3', '&', '4', '&'];
  var RECIPES = [
    { text: 'Drum on 1 and 3. Clap on 2 and 4.', grid: { kick: [0, 4], clap: [2, 6] } },
    { text: 'Drum on every beat. Bell on 1.', grid: { kick: [0, 2, 4, 6], bell: [0] } },
    { text: 'Drum on 1. Clap on 3. Frog on every “and”.', grid: { kick: [0], clap: [4], croak: [1, 3, 5, 7] } },
    { text: 'Drum on 1 and on 1-and. Clap on 2 and 4. Frog on 4-and.', grid: { kick: [0, 1], clap: [2, 6], croak: [7] } },
    { text: 'Bell on 1 and 3. Drum on every “and”.', grid: { bell: [0, 4], kick: [1, 3, 5, 7] } },
    { text: 'Clap on every beat. Frog on 2. Bell on 4.', grid: { clap: [0, 2, 4, 6], croak: [2], bell: [6] } }
  ];

  function empty(rows, steps) {
    var g = [];
    for (var r = 0; r < rows; r++) { g.push([]); for (var s = 0; s < steps; s++) g[r].push(false); }
    return g;
  }
  /* A loop that sounds like music: the drum always starts on step 1, and no row is empty or too full. */
  function randomLoop(rows, steps) {
    var g = empty(rows, steps);
    for (var r = 0; r < rows; r++) {
      var want = steps === 4 ? 1 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 3);
      if (r === 0) g[0][0] = true;
      var free = [];
      for (var s = 0; s < steps; s++) if (!g[r][s]) free.push(s);
      // Beats (even steps) are more likely than the "ands".
      free = MG.shuffle(free).sort(function (a, b) { return (a % 2) - (b % 2) + (Math.random() - 0.5) * 1.2; });
      for (var k = 0; g[r].filter(Boolean).length < want && k < free.length; k++) g[r][free[k]] = true;
    }
    return g;
  }
  function fromRecipe(recipe) {
    var g = empty(4, 8);
    SOUNDS.forEach(function (snd, r) { (recipe.grid[snd.id] || []).forEach(function (s) { g[r][s] = true; }); });
    return g;
  }
  /* Flips n different cells, so the garden has n mistakes. */
  function spoil(grid, n) {
    var g = grid.map(function (row) { return row.slice(); }), cells = [];
    g.forEach(function (row, r) { row.forEach(function (on, s) { cells.push([r, s]); }); });
    MG.shuffle(cells).slice(0, n).forEach(function (c) { g[c[0]][c[1]] = !g[c[0]][c[1]]; });
    return g;
  }
  /* The differences: [{ row, step, missing }] (missing: a flower should be there). */
  function compare(mine, target) {
    var out = [];
    target.forEach(function (row, r) {
      row.forEach(function (on, s) { if (mine[r][s] !== on) out.push({ row: r, step: s, missing: on }); });
    });
    return out;
  }
  function makeRound(levelId, n) {
    var L = LEVELS[levelId], r = { kind: L.kind };
    if (L.kind === 'recipe') {
      r.recipe = RECIPES[(n + Math.floor(Math.random() * RECIPES.length)) % RECIPES.length];
      r.target = fromRecipe(r.recipe);
      r.mine = empty(4, 8);
    } else {
      r.target = randomLoop(L.rows, L.steps);
      r.mine = L.kind === 'fix' ? spoil(r.target, L.wrong) : empty(L.rows, L.steps);
    }
    return r;
  }
  MG.garden = { LEVELS: LEVELS, SOUNDS: SOUNDS, RECIPES: RECIPES, randomLoop: randomLoop, fromRecipe: fromRecipe, spoil: spoil, compare: compare, makeRound: makeRound };

  var level = null, round = null, played = 0, slips = 0, marks = [];
  MG.garden.current = function () { return round; };

  function stepSecs() { return LEVELS[level.id].steps === 4 ? 0.6 : 0.3; }
  /* Plays a garden twice, with the light sweeping across. */
  function playGrid(grid, loops) {
    if (!A.context()) return 0;
    A.stopAll();
    var steps = grid[0].length, dur = stepSecs(), t0 = A.context().currentTime + 0.15, r = round;
    for (var l = 0; l < loops; l++) {
      for (var s = 0; s < steps; s++) {
        var at = t0 + (l * steps + s) * dur;
        grid.forEach(function (row, k) { if (row[s]) S.play(SOUNDS[k].id, 79, at, 0.3, 0.8); });
        if (s % (steps === 4 ? 1 : 2) === 0) A.click(at, s === 0);
        (function (step, wait) { MG.arcade.later(function () { if (round === r) sweep(step); }, wait); })(s, Math.round((at - t0 + 0.15) * 1000));
      }
    }
    var total = loops * steps * dur;
    MG.arcade.later(function () { if (round === r) sweep(-1); }, Math.round((total + 0.15) * 1000));
    return total;
  }
  function sweep(step) {
    $('#beds').querySelectorAll('.seed').forEach(function (p) {
      var on = +p.dataset.step === step;
      p.classList.toggle('is-now', on);
      if (on && p.classList.contains('is-on')) { p.classList.remove('is-bounce'); void p.offsetWidth; p.classList.add('is-bounce'); }
    });
  }

  function drawGarden() {
    var L = LEVELS[level.id], steps = L.steps;
    var head = el('div', { class: 'bed-counts', role: 'row' }, el('span', { class: 'bed-name' }),
      Array.from({ length: steps }, function (x, s) { return el('span', { class: s % 2 && steps === 8 ? 'is-and' : null }, steps === 8 ? COUNTS8[s] : String(s + 1)); }));
    var rows = round.mine.map(function (row, r) {
      var snd = SOUNDS[r];
      return el('div', { class: 'bed', role: 'row', 'data-row': r },
        el('button', { type: 'button', class: 'bed-name', 'aria-label': 'Hear the ' + snd.name, onclick: function () { A.unlock().then(function () { S.play(snd.id, 79, 0, 0.3, 0.8); }).catch(function () {}); } },
          el('span', { 'aria-hidden': 'true' }, snd.face), el('small', {}, snd.name)),
        row.map(function (on, s) {
          return el('button', { type: 'button', class: 'seed' + (on ? ' is-on' : '') + (steps === 8 && s % 2 ? ' is-and' : ''), 'data-row': r, 'data-step': s,
            'aria-pressed': on ? 'true' : 'false', 'aria-label': snd.name + ' on ' + (steps === 8 ? COUNTS8[s] : String(s + 1)),
            onclick: function () { toggle(r, s); } }, el('span', { 'aria-hidden': 'true' }, on ? snd.flower : ''));
        }));
    });
    $('#beds').className = 'beds steps-' + steps;
    $('#beds').replaceChildren.apply($('#beds'), [head].concat(rows));
    marks.forEach(function (m) {
      var p = pot(m.row, m.step);
      if (p) p.classList.add(m.missing ? 'is-missing' : 'is-extra');
    });
  }
  function pot(r, s) { return $('#beds .seed[data-row="' + r + '"][data-step="' + s + '"]'); }

  function toggle(r, s) {
    if (!round || round.done) return;
    A.unlock().catch(function () {});
    round.mine[r][s] = !round.mine[r][s];
    if (round.mine[r][s]) S.play(SOUNDS[r].id, 79, 0, 0.3, 0.8);
    marks = marks.filter(function (m) { return !(m.row === r && m.step === s); });
    drawGarden();
  }

  function stats() {
    var n = LEVELS[level.id].rounds;
    MG.arcade.stats({ Garden: Math.min(played + 1, n) + '/' + n, Oops: slips });
    MG.arcade.progress(played, n, 'Garden ' + Math.min(played + 1, n) + ' of ' + n);
  }
  function task() {
    var L = LEVELS[level.id];
    if (L.kind === 'recipe') return el('p', {}, el('b', {}, '📜 Recipe: '), round.recipe.text);
    if (L.kind === 'fix') return el('p', {}, el('b', {}, '🐛 Fix it: '), 'This garden has ' + (L.wrong === 1 ? 'one mistake' : L.wrong + ' mistakes') + '. Listen to the loop and fix it!');
    return el('p', {}, el('b', {}, '👂 Copy: '), 'Listen to the loop. Plant flowers to play the same!');
  }

  function newRound() {
    round = makeRound(level.id, played);
    marks = [];
    drawGarden();
    $('#task').replaceChildren(task());
    $('#listen').hidden = round.kind === 'recipe';
    $('#check').disabled = false;
    stats();
    MG.say(round.kind === 'recipe' ? 'Read the recipe and plant the flowers. ' + round.recipe.text
      : round.kind === 'fix' ? 'Listen to the loop, then fix the garden.' : 'Listen to the loop, then plant the flowers to copy it.');
    var r = round;
    if (round.kind !== 'recipe') MG.arcade.later(function () { if (round === r) A.unlock().then(function () { playGrid(r.target, 2); }).catch(function () {}); }, 900);
  }

  function check() {
    if (!round || round.done) return;
    var r = round, diff = compare(r.mine, r.target);
    if (!diff.length) {
      r.done = true;
      played++;
      $('#check').disabled = true;
      A.feedback(true);
      MG.fx.burst($('#beds'), '#c8ffb0', 34);
      MG.say(MG.pick(['Your garden grooves!', 'Perfect loop!', 'The flowers are dancing!']), 'good');
      var grid = r.target;
      MG.arcade.heard((r.recipe ? r.recipe.text : 'Loop of ' + grid.length + (grid.length === 1 ? ' sound' : ' sounds')), !r.slips, function () { playGrid(grid, 1); });
      var secs = playGrid(grid, 1);
      stats();
      MG.arcade.later(function () { if (round === r) next(); }, Math.round(secs * 1000) + 900);
      return;
    }
    slips++;
    r.slips = (r.slips || 0) + 1;
    marks = diff;
    drawGarden();
    A.feedback(false);
    var missing = diff.filter(function (d) { return d.missing; }).length, extra = diff.length - missing;
    MG.say((missing ? missing + (missing === 1 ? ' flower is missing' : ' flowers are missing') + ' (the dotted pots)' : '') + (missing && extra ? ' and ' : '') +
      (extra ? extra + (extra === 1 ? ' flower should not be there' : ' flowers should not be there') + ' (the wilted ones)' : '') + '. Fix them and check again!', 'bad');
    stats();
  }

  function next() {
    var n = LEVELS[level.id].rounds;
    if (played >= n) {
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : slips === 0 ? 3 : slips <= 2 ? 2 : slips <= 4 ? 1 : 0;
      round = null;
      MG.arcade.finish({
        stars: stars, title: n + ' gardens grown',
        text: stars === 3 ? 'You are a beat gardener! Real drum machines work just like this.' : 'Tip: count “1 and 2 and 3 and 4 and” while the light moves, and listen to one sound at a time.'
      });
    } else newRound();
  }

  $('#listen').addEventListener('click', function () { if (round) A.unlock().then(function () { playGrid(round.target, 2); }).catch(function () {}); });
  $('#mine').addEventListener('click', function () { if (round) A.unlock().then(function () { playGrid(round.mine, 2); }).catch(function () {}); });
  $('#check').addEventListener('click', check);

  MG.arcade.init({
    id: 'garden',
    levels: [
      { id: 'one', name: 'One drum', about: 'Copy a drum beat with four flower pots' },
      { id: 'two', name: 'Drum and clap', about: 'Two sounds, four steps' },
      { id: 'fix', name: 'Fix the garden', about: 'One flower is wrong. Find it and fix it!' },
      { id: 'three', name: 'Frog band', about: 'Three sounds, eight steps: 1 and 2 and…' },
      { id: 'fix2', name: 'Garden doctor', about: 'Four sounds and two mistakes to fix' },
      { id: 'recipe', name: 'Rhythm recipes', about: 'Read the recipe and plant the loop' }
    ],
    start: function (which) { level = which; played = slips = 0; newRound(); },
    stop: function () { round = null; A.stopAll(); }
  });
})();
