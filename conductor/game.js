/* Little Conductor: lead the orchestra. Tap the baton on the beat to set the speed,
   raise or lower your hand for louder or softer, and point at a group to bring it in
   or stop it. Each round tells a little story: make the music fit it, then press Ta-da! */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth;

  var SECTIONS = [
    { id: 'violins', name: 'Violins', face: '🎻' },
    { id: 'flutes', name: 'Flutes', face: '🪈' },
    { id: 'trumpets', name: 'Trumpets', face: '🎺' },
    { id: 'drums', name: 'Drums', face: '🥁' }
  ];
  var SPEEDS = {
    slow: { name: 'Slow', face: '🐢', bpm: 66 },
    walk: { name: 'Walking', face: '🚶', bpm: 100 },
    fast: { name: 'Fast', face: '🐇', bpm: 144 }
  };
  var LOUDNESS = [
    { name: 'Very soft', face: '🤫', gain: 0.12 },
    { name: 'Soft', face: '🙂', gain: 0.25 },
    { name: 'Medium', face: '😀', gain: 0.45 },
    { name: 'Loud', face: '😃', gain: 0.75 },
    { name: 'Very loud', face: '📣', gain: 1 }
  ];
  /* The speed a tempo counts as. */
  function speedOf(bpm) { return bpm < 85 ? 'slow' : bpm <= 120 ? 'walk' : 'fast'; }
  function loudOf(level) { return level <= 1 ? 'soft' : level >= 3 ? 'loud' : 'medium'; }

  /* Tasks: speed (slow, walk, fast), loud (soft, loud), play (the groups that should play). */
  var TASKS = {
    speed: [
      { face: '🐢', text: 'The turtle walks home. Make the music slow.', speed: 'slow' },
      { face: '🐇', text: 'The rabbit is racing! Make the music fast.', speed: 'fast' },
      { face: '😴', text: 'Time for bed. Make the music slow.', speed: 'slow' },
      { face: '💃', text: 'Dance party! Make the music fast.', speed: 'fast' },
      { face: '🐌', text: 'A snail crawls by. Slow, please.', speed: 'slow' }
    ],
    loud: [
      { face: '👶', text: 'The baby is sleeping. Play softly.', loud: 'soft' },
      { face: '🎆', text: 'Fireworks! Play loud!', loud: 'loud' },
      { face: '🐭', text: 'A mouse tiptoes past. Play softly.', loud: 'soft' },
      { face: '🦁', text: 'The lion roars! Play loud!', loud: 'loud' },
      { face: '📚', text: 'Shh, we are in the library. Play softly.', loud: 'soft' }
    ],
    cue: [
      { face: '🥁', text: 'Only the drums!', play: ['drums'] },
      { face: '🎻', text: 'Violins and flutes, please.', play: ['violins', 'flutes'] },
      { face: '🎉', text: 'Everyone plays!', play: ['violins', 'flutes', 'trumpets', 'drums'] },
      { face: '🎺', text: 'Trumpets and drums.', play: ['trumpets', 'drums'] },
      { face: '🪈', text: 'Only the flutes.', play: ['flutes'] }
    ],
    both: [
      { face: '⛈️', text: 'A storm is coming: fast and loud!', speed: 'fast', loud: 'loud' },
      { face: '🌙', text: 'Night time: slow and soft.', speed: 'slow', loud: 'soft' },
      { face: '🐘', text: 'The elephants march: slow and loud.', speed: 'slow', loud: 'loud' },
      { face: '🐝', text: 'Little bees buzz: fast and soft.', speed: 'fast', loud: 'soft' },
      { face: '🚶', text: 'A walk in the park: walking speed, soft.', speed: 'walk', loud: 'soft' }
    ],
    story: [
      { face: '⛈️', text: 'Storm: fast and loud, with trumpets and drums.', speed: 'fast', loud: 'loud', play: ['trumpets', 'drums'] },
      { face: '🌙', text: 'Lullaby: slow and soft, only the flutes.', speed: 'slow', loud: 'soft', play: ['flutes'] },
      { face: '🎪', text: 'Parade: walking speed, loud, everyone plays!', speed: 'walk', loud: 'loud', play: ['violins', 'flutes', 'trumpets', 'drums'] },
      { face: '🦋', text: 'Butterflies: fast and soft, violins and flutes.', speed: 'fast', loud: 'soft', play: ['violins', 'flutes'] },
      { face: '👑', text: 'The king arrives: slow and loud, trumpets and violins.', speed: 'slow', loud: 'loud', play: ['trumpets', 'violins'] }
    ]
  };
  /* ear: no words. Hear the example and make the orchestra sound the same. */
  var LEVELS = {
    speed: { tasks: 'speed', rounds: 4 },
    loud: { tasks: 'loud', rounds: 4 },
    cue: { tasks: 'cue', rounds: 4 },
    both: { tasks: 'both', rounds: 4 },
    story: { tasks: 'story', rounds: 4 },
    ear: { tasks: 'story', rounds: 4, ear: true }
  };
  /* What is still wrong, in words, or [] when the orchestra fits the task. */
  function problems(task, state) {
    var out = [];
    if (task.speed && speedOf(state.bpm) !== task.speed) {
      var now = speedOf(state.bpm), order = ['slow', 'walk', 'fast'];
      out.push(order.indexOf(now) > order.indexOf(task.speed) ? 'Slower! Tap the baton more slowly.' : 'Faster! Tap the baton more quickly.');
    }
    if (task.loud && loudOf(state.loud) !== task.loud) out.push(task.loud === 'soft' ? 'Softer! Lower your hand.' : 'Louder! Raise your hand.');
    if (task.play) {
      SECTIONS.forEach(function (s) {
        var want = task.play.indexOf(s.id) >= 0, on = state.play.indexOf(s.id) >= 0;
        if (want && !on) out.push('Bring in the ' + s.name.toLowerCase() + ': point at them.');
        if (!want && on) out.push('The ' + s.name.toLowerCase() + ' should rest: point at them to stop them.');
      });
    }
    return out;
  }
  /* The tempo from baton taps: the average of the last three gaps, from 50 to 180 beats a minute. */
  function tempoFrom(taps) {
    var gaps = [];
    for (var i = taps.length - 1; i > 0 && gaps.length < 3; i--) {
      var d = taps[i] - taps[i - 1];
      if (d < 0.25 || d > 1.6) break;
      gaps.push(d);
    }
    if (!gaps.length) return null;
    var avg = gaps.reduce(function (a, b) { return a + b; }, 0) / gaps.length;
    return Math.max(50, Math.min(180, Math.round(60 / avg)));
  }
  MG.conductor = { LEVELS: LEVELS, TASKS: TASKS, SECTIONS: SECTIONS, speedOf: speedOf, loudOf: loudOf, problems: problems, tempoFrom: tempoFrom };

  /* The music: two bars of 4 beats in C major, looping. */
  var CHORDS = [[48, 60, 64, 67], null, null, null, [53, 65, 69, 72], null, [55, 67, 71, 74], null];
  var MELODY = [76, 79, 76, 72, 77, 81, 79, 74];
  var FANFARE = [72, null, 67, null, 69, null, 71, null];

  var level = null, round = null, played = 0, slips = 0;
  var state = { bpm: 100, loud: 2, play: [] }, taps = [], timer = 0, nextBeat = 0, beatNo = 0, example = null;
  MG.conductor.current = function () { return round && { task: round.task, state: state }; };

  function sound() { return example ? example : state; }
  function scheduleBeat(b, t) {
    var st = sound(), g = LOUDNESS[st.loud].gain, beat = 60 / st.bpm, k = b % 8;
    var on = function (id) { return st.play.indexOf(id) >= 0; };
    if (on('violins') && CHORDS[k]) CHORDS[k].forEach(function (m) { S.play('strings', m, t, beat * (k === 0 ? 4 : 2) * 0.95, g * 0.7); });
    if (on('flutes')) S.play('flute', MELODY[k], t, beat * 0.9, g);
    if (on('trumpets') && FANFARE[k]) S.play('brass', FANFARE[k], t, beat * 0.6, g);
    if (on('drums')) { if (k % 2 === 0) S.play('kick', 0, t, 0.3, g * 1.2); else S.play('clap', 0, t, 0.2, g * 0.6); }
    var wait = Math.max(0, Math.round((t - A.context().currentTime) * 1000));
    setTimeout(function () { dance(st); }, wait);
  }
  function dance(st) {
    $('#sections').querySelectorAll('.musician').forEach(function (p) {
      p.classList.remove('is-beat');
      if (st.play.indexOf(p.dataset.id) >= 0) { void p.offsetWidth; p.classList.add('is-beat'); }
    });
  }
  function tick() {
    var c = A.context();
    if (!c || !round) return;
    if (nextBeat < c.currentTime) nextBeat = c.currentTime + 0.05;
    while (nextBeat < c.currentTime + 0.2) {
      scheduleBeat(beatNo, nextBeat);
      nextBeat += 60 / sound().bpm;
      beatNo++;
      if (example && beatNo >= example.until) { example = null; $('#stage').classList.remove('is-example'); }
    }
  }
  function startMusic() {
    clearInterval(timer);
    var c = A.context();
    if (!c) return;
    nextBeat = c.currentTime + 0.2;
    beatNo = 0;
    timer = setInterval(tick, 40);
  }
  function stopMusic() { clearInterval(timer); timer = 0; A.stopAll(); }

  function drawControls() {
    var sp = SPEEDS[speedOf(state.bpm)], ld = LOUDNESS[state.loud];
    $('#speed').textContent = sp.face + ' ' + sp.name + (MG.age === 'kids' ? '' : ' · ' + state.bpm);
    $('#baton').setAttribute('aria-label', 'Baton: tap it on every beat. Now ' + sp.name.toLowerCase());
    $('#meter i').style.height = ((state.loud + 1) * 20) + '%';
    $('#meter').dataset.face = ld.face;
    $('#hand').setAttribute('aria-label', 'Loudness: ' + ld.name);
    $('#sections').querySelectorAll('.musician').forEach(function (p) {
      var on = state.play.indexOf(p.dataset.id) >= 0;
      p.classList.toggle('is-on', on);
      p.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function drawSections() {
    $('#sections').replaceChildren.apply($('#sections'), SECTIONS.map(function (s) {
      return el('button', { type: 'button', class: 'musician', 'data-id': s.id, 'aria-pressed': 'false', 'aria-label': s.name, onclick: function () { cue(s.id); } },
        el('span', { class: 'player-face', 'aria-hidden': 'true' }, s.face), el('b', {}, s.name), el('small', { class: 'player-state' }));
    }));
  }

  function cue(id) {
    if (!round || round.done) return;
    A.unlock().catch(function () {});
    var i = state.play.indexOf(id);
    if (i >= 0) state.play.splice(i, 1); else state.play.push(id);
    drawControls();
    MG.say(state.play.length ? SECTIONS.filter(function (s) { return s.id === id; })[0].name + (i >= 0 ? ' stop.' : ' come in!') : 'Everyone is resting. Point at a group to bring it in!');
  }
  function beatTap(e) {
    if (!round || round.done) return;
    if (e && e.preventDefault) e.preventDefault();
    A.unlock().catch(function () {});
    var t = A.eventTime(e);
    taps.push(t);
    if (taps.length > 6) taps.shift();
    var bpm = tempoFrom(taps);
    $('#baton').classList.toggle('is-swing');
    if (bpm) {
      state.bpm = bpm;
      drawControls();
    }
  }
  function loudness(dir) {
    if (!round || round.done) return;
    state.loud = Math.max(0, Math.min(4, state.loud + dir));
    drawControls();
    MG.say(LOUDNESS[state.loud].face + ' ' + LOUDNESS[state.loud].name);
  }

  function stats() {
    var n = LEVELS[level.id].rounds;
    MG.arcade.stats({ Story: Math.min(played + 1, n) + '/' + n, Oops: slips });
    MG.arcade.progress(played, n, 'Story ' + Math.min(played + 1, n) + ' of ' + n);
  }

  function newRound() {
    var L = LEVELS[level.id], pool = TASKS[L.tasks];
    var task = pool[(played + Math.floor(Math.random() * pool.length)) % pool.length];
    round = { task: task, done: false };
    // Start somewhere that does not already fit the story.
    var all = SECTIONS.map(function (s) { return s.id; });
    state = { bpm: 100, loud: 2, play: L.tasks === 'cue' || L.tasks === 'story' ? MG.shuffle(all).slice(0, 2) : all.slice() };
    if (!problems(task, state).length) state.play = task.play && task.play.length === 4 ? ['drums'] : all.slice();
    taps = [];
    $('#task').replaceChildren(el('p', {}, el('span', { class: 'task-face', 'aria-hidden': 'true' }, L.ear ? '👂' : task.face),
      L.ear ? 'Listen to the example. Make the orchestra sound the same!' : task.text));
    $('#example').hidden = !L.ear;
    $('#podium').classList.toggle('no-speed', !task.speed && !L.ear);
    $('#podium').classList.toggle('no-loud', !task.loud && !L.ear);
    $('#done').disabled = false;
    drawControls();
    stats();
    MG.say(L.ear ? 'Listen to the example. Then change the speed, the loudness and the players to sound the same.' : task.text);
    A.unlock().then(function () {
      startMusic();
      if (L.ear) hearExample();
    }).catch(function () { MG.say('This game needs sound. Please turn the sound on and press Reset.', 'bad'); });
  }
  function hearExample() {
    if (!round) return;
    var t = round.task;
    example = { bpm: SPEEDS[t.speed].bpm, loud: t.loud === 'soft' ? 1 : 3, play: t.play.slice(), until: beatNo + 8 };
    $('#stage').classList.add('is-example');
    MG.say('🔊 Listen: this is how it should sound.');
  }

  function done() {
    if (!round || round.done) return;
    var r = round, list = problems(r.task, state);
    if (list.length) {
      slips++;
      A.feedback(false);
      MG.say(list.slice(0, 2).join(' '), 'bad');
      stats();
      return;
    }
    r.done = true;
    played++;
    $('#done').disabled = true;
    MG.fx.confetti();
    // Applause: many little claps.
    var c = A.context();
    if (c) for (var i = 0; i < 18; i++) S.play('clap', 0, c.currentTime + 0.2 + Math.random() * 1.4, 0.2, 0.25 + Math.random() * 0.3);
    MG.say(MG.pick(['Bravo, Maestro!', 'Wonderful conducting!', 'The orchestra loves you!']) + ' ' + describe(r.task), 'good');
    MG.arcade.heard(r.task.text, true);
    stats();
    MG.arcade.later(function () { if (round === r) { stopMusic(); next(); } }, 3000);
  }
  function describe(task) {
    var words = [];
    if (task.speed) words.push(SPEEDS[task.speed].name.toLowerCase());
    if (task.loud) words.push(task.loud);
    if (task.play) words.push(task.play.length === 4 ? 'everyone playing' : task.play.join(' and '));
    return 'The music was ' + words.join(', ') + '.';
  }

  function next() {
    var n = LEVELS[level.id].rounds;
    if (played >= n) {
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(slips) : slips === 0 ? 3 : slips <= 2 ? 2 : slips <= 4 ? 1 : 0;
      round = null;
      MG.arcade.finish({
        stars: stars, title: n + ' stories conducted',
        text: stars === 3 ? 'A real maestro! Conductors lead with speed, loudness and cues, just like you.' : 'Tip: tap the baton slowly for slow music, quickly for fast music, and watch the turtle and the rabbit.'
      });
    } else newRound();
  }

  $('#baton').addEventListener('pointerdown', beatTap);
  $('#baton').addEventListener('click', function (e) { if (e.detail === 0) beatTap(e); });
  $('#louder').addEventListener('click', function () { loudness(1); });
  $('#softer').addEventListener('click', function () { loudness(-1); });
  $('#done').addEventListener('click', done);
  $('#example').addEventListener('click', function () { A.unlock().then(hearExample).catch(function () {}); });
  document.addEventListener('keydown', function (e) {
    if (!round || $('dialog[open]') || e.repeat) return;
    if (e.code === 'Space' && e.target === document.body) { e.preventDefault(); beatTap(e); }
    if (e.key === 'ArrowUp') { e.preventDefault(); loudness(1); }
    if (e.key === 'ArrowDown') { e.preventDefault(); loudness(-1); }
  });

  drawSections();
  MG.arcade.init({
    id: 'conductor',
    levels: [
      { id: 'speed', name: 'Slow or fast?', about: 'Tap the baton slowly or quickly' },
      { id: 'loud', name: 'Soft or loud?', about: 'Raise your hand for louder, lower it for softer' },
      { id: 'cue', name: 'Bring them in', about: 'Point at the players who should play' },
      { id: 'both', name: 'Speed and loudness', about: 'Storms, lullabies and marching elephants' },
      { id: 'story', name: 'Music stories', about: 'Speed, loudness and players, all together' },
      { id: 'ear', name: 'Copy the conductor', about: 'Hear the example and make it sound the same' }
    ],
    start: function (which) { level = which; played = slips = 0; example = null; newRound(); },
    stop: function () { round = null; example = null; stopMusic(); $('#stage').classList.remove('is-example'); }
  });
})();
