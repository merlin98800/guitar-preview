/* Music Sign Safari: the signs written in music, hidden in the jungle.
   An animal plays a little tune the way a sign says. Which sign was it?
   On one level it is the other way round: see the sign, find the sound. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio;

  /* The signs. MG.signArt(id) draws them (tutorials.js). */
  var SIGNS = {
    forte: { name: 'forte', short: 'Loud', fact: 'f is forte: Italian for strong. Play loud!' },
    piano: { name: 'piano', short: 'Soft', fact: 'p is piano: Italian for soft. Play quietly!' },
    cresc: { name: 'crescendo', short: 'Louder and louder', fact: 'The opening sign is a crescendo: get louder, little by little.' },
    decresc: { name: 'decrescendo', short: 'Softer and softer', fact: 'The closing sign is a decrescendo: get softer, little by little.' },
    staccato: { name: 'staccato', short: 'Short and bouncy', fact: 'A dot over a note is staccato: make it short and bouncy.' },
    fermata: { name: 'fermata', short: 'Hold it!', fact: 'The bird’s-eye sign is a fermata: hold the note as long as you like.' },
    rest: { name: 'rest', short: 'Quiet for a beat', fact: 'A rest means silence. The music waits, then goes on.' },
    repeat: { name: 'repeat sign', short: 'Play it again', fact: 'Two dots and a double bar is a repeat sign: play that part again.' },
    accel: { name: 'accelerando', short: 'Faster and faster', fact: 'accel. is accelerando: speed up, little by little.' },
    rit: { name: 'ritardando', short: 'Slower and slower', fact: 'rit. is ritardando: slow down, little by little.' },
    treble: { name: 'treble clef', short: 'High notes', fact: 'The treble clef is for high notes: flute, violin, the right hand on the piano.' },
    bass: { name: 'bass clef', short: 'Low notes', fact: 'The bass clef is for low notes: tuba, cello, the left hand on the piano.' }
  };
  /* pool: the signs of the level. choices: how many cards. reverse: see the sign, choose the sound. */
  var LEVELS = {
    'loud-soft': { pool: ['forte', 'piano'], choices: 2, rounds: 6 },
    grow: { pool: ['forte', 'piano', 'cresc', 'decresc'], choices: 3, rounds: 8 },
    'long-short': { pool: ['staccato', 'fermata', 'rest'], choices: 3, rounds: 8 },
    hear: { pool: ['forte', 'piano', 'cresc', 'decresc', 'staccato', 'fermata'], choices: 3, rounds: 8, reverse: true },
    speed: { pool: ['repeat', 'accel', 'rit', 'fermata', 'rest'], choices: 3, rounds: 8 },
    clefs: { pool: ['treble', 'bass', 'forte', 'piano', 'cresc', 'decresc', 'staccato', 'fermata', 'repeat', 'accel', 'rit', 'rest'], choices: 4, rounds: 10 }
  };
  var ANIMALS = ['🐒', '🦜', '🐯', '🐘', '🦒', '🐊', '🦥', '🐍', '🦛', '🦓'];
  var TUNE = [0, 4, 7, 4, 0, 2, 4];

  /* The notes of a sign's tune: [{ midi, at (seconds), dur, gain }]. */
  function notes(sign) {
    var base = sign === 'treble' ? 72 : sign === 'bass' ? 43 : 60, out = [], t = 0;
    var tune = sign === 'repeat' ? TUNE.slice(0, 4).concat(TUNE.slice(0, 4)) : sign === 'rest' ? [0, 4, 7, null, 7, 4, 0] : TUNE;
    tune.forEach(function (step, i) {
      var gap = 0.42, dur = 0.38, gain = 0.5, k = i / (tune.length - 1);
      if (sign === 'forte') gain = 1;
      if (sign === 'piano') gain = 0.1;
      if (sign === 'cresc') gain = 0.06 + 0.94 * k;
      if (sign === 'decresc') gain = 1 - 0.94 * k;
      if (sign === 'staccato') dur = 0.08;
      if (sign === 'accel') gap = 0.7 - 0.55 * k;
      if (sign === 'rit') gap = 0.15 + 0.6 * k;
      if (sign === 'fermata' && i === tune.length - 1) dur = 2.6;
      if (sign === 'repeat' && i === 4) t += 0.5;
      if (step !== null) out.push({ midi: base + step, at: t, dur: Math.min(dur, sign === 'accel' || sign === 'rit' ? gap * 0.9 : dur), gain: gain });
      else t += 0.5; // the rest: a whole beat of silence and a bit more
      t += gap;
    });
    return out;
  }
  function makeRound(levelId, n, last) {
    var L = LEVELS[levelId], sign;
    do { sign = L.pool[Math.floor(Math.random() * L.pool.length)]; } while (sign === last && L.pool.length > 1);
    // Contrast: a loud sign with a soft one, a clef with the other clef, and so on.
    var others = MG.shuffle(L.pool.filter(function (s) { return s !== sign; }));
    var pair = { forte: 'piano', piano: 'forte', cresc: 'decresc', decresc: 'cresc', accel: 'rit', rit: 'accel', treble: 'bass', bass: 'treble' }[sign];
    if (pair && others.indexOf(pair) > 0) { others.splice(others.indexOf(pair), 1); others.unshift(pair); }
    return { sign: sign, choices: MG.shuffle([sign].concat(others.slice(0, L.choices - 1))), animal: ANIMALS[n % ANIMALS.length] };
  }
  MG.safari = { SIGNS: SIGNS, LEVELS: LEVELS, notes: notes, makeRound: makeRound };

  var level = null, round = null, played = 0, right = 0, piano = null;
  MG.safari.current = function () { return round; };

  function playSign(sign) {
    if (!A.context()) return 0;
    A.stopAll();
    var t = A.context().currentTime + 0.12, list = notes(sign);
    list.forEach(function (n) { A.playPitch('piano', n.midi, t + n.at, n.dur, n.gain); });
    var end = list[list.length - 1];
    return end.at + end.dur;
  }
  function listen() {
    if (!round) return;
    var r = round;
    A.unlock().then(function () { return piano; }).then(function () {
      if (round !== r || LEVELS[level.id].reverse) return;
      $('#hider').classList.add('is-playing');
      var secs = playSign(r.sign);
      MG.arcade.later(function () { $('#hider').classList.remove('is-playing'); }, Math.round(secs * 1000));
    }).catch(function () {});
  }

  function stats() {
    var n = LEVELS[level.id].rounds;
    MG.arcade.stats({ Right: right, Sign: Math.min(played + 1, n) + '/' + n });
    MG.arcade.progress(played, n, 'Sign ' + Math.min(played + 1, n) + ' of ' + n);
  }
  function card(sign) {
    var art = el('span', { class: 'sign-art', 'aria-hidden': 'true' });
    art.innerHTML = MG.signArt(sign);
    return art;
  }

  function newRound() {
    round = makeRound(level.id, played, round && round.sign);
    var L = LEVELS[level.id], r = round;
    $('#hider').textContent = r.animal;
    $('#jungle').classList.remove('is-found');
    $('#jungle').classList.toggle('is-reverse', !!L.reverse);
    $('#sign-show').hidden = !L.reverse;
    $('#fact').hidden = true;
    $('#listen').hidden = !!L.reverse;
    if (L.reverse) {
      $('#sign-show').replaceChildren(card(r.sign), el('b', {}, SIGNS[r.sign].name));
      $('#signs').className = 'answer-row signs is-sounds';
      $('#signs').replaceChildren.apply($('#signs'), r.choices.map(function (s, i) {
        return el('div', { class: 'sound-pick', 'data-sign': s },
          el('button', { type: 'button', class: 'btn big', 'aria-label': 'Hear sound ' + (i + 1), onclick: function () { A.unlock().then(function () { return piano; }).then(function () { playSign(s); }).catch(function () {}); } }, '🔊 ' + (i + 1)),
          el('button', { type: 'button', class: 'btn small primary choose', 'data-sign': s, onclick: function () { answer(s); } }, 'This one!'));
      }));
      MG.say('This sign is ' + SIGNS[r.sign].name + '. Which sound matches it? Listen to each one.');
    } else {
      $('#signs').className = 'answer-row signs';
      $('#signs').replaceChildren.apply($('#signs'), r.choices.map(function (s) {
        return el('button', { type: 'button', class: 'sign-card pick', 'data-sign': s, onclick: function () { answer(s); } },
          card(s), el('b', {}, SIGNS[s].short), el('small', {}, SIGNS[s].name));
      }));
      MG.say('Listen! The animal plays a tune. Which sign is it following?');
      MG.arcade.wait();
      MG.arcade.later(function () { if (round === r) listen(); }, 700);
    }
    stats();
  }

  function answer(sign) {
    if (!round || round.done) return;
    var r = round, good = sign === r.sign;
    r.done = true;
    played++;
    if (good) right++;
    $('#signs').querySelectorAll('.pick, .choose').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.sign === r.sign) b.classList.add('is-right');
      else if (b.dataset.sign === sign) b.classList.add('is-wrong');
    });
    $('#jungle').classList.add('is-found');
    if (!LEVELS[level.id].reverse) {
      $('#sign-show').hidden = false;
      $('#sign-show').replaceChildren(card(r.sign), el('b', {}, SIGNS[r.sign].name));
    }
    $('#fact').hidden = false;
    $('#fact').textContent = '🔎 ' + SIGNS[r.sign].fact;
    MG.arcade.heard(SIGNS[r.sign].name + ': ' + SIGNS[r.sign].short.toLowerCase(), good, function () { piano.then(function () { playSign(r.sign); }); });
    A.feedback(good);
    if (good) {
      MG.fx.burst($('#sign-show'), '#d8ff9a', 26);
      MG.say(MG.pick(['You found it! ', 'Great spotting! ', 'Yes! ']) + SIGNS[r.sign].fact, 'good');
    } else {
      MG.say('That was ' + SIGNS[r.sign].name + '. ' + SIGNS[r.sign].fact + ' Listen again.', 'bad');
      MG.arcade.later(function () { if (round === r) { piano.then(function () { if (round === r) playSign(r.sign); }); } }, 1200);
    }
    stats();
    var wait = good ? 2800 : Math.max(4200, Math.round(1200 + notes(r.sign).slice(-1)[0].at * 1000 + 2200));
    MG.arcade.later(function () { if (round === r) next(); }, wait);
  }

  function next() {
    var n = LEVELS[level.id].rounds;
    if (played >= n) {
      var miss = n - right;
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(miss) : miss === 0 ? 3 : miss <= 2 ? 2 : miss <= 4 ? 1 : 0;
      round = null;
      MG.arcade.finish({
        stars: stars, title: right + ' of ' + n + ' signs found',
        text: stars === 3 ? 'You can read the signs of music, like a real musician!' : 'Tip: listen for what changes: the loudness, the speed, or how long the notes are.'
      });
    } else newRound();
  }

  $('#listen').addEventListener('click', listen);

  MG.arcade.init({
    id: 'safari',
    levels: [
      { id: 'loud-soft', name: 'Loud or soft?', about: 'f is forte, loud. p is piano, soft' },
      { id: 'grow', name: 'Growing sounds', about: 'Getting louder or getting softer' },
      { id: 'long-short', name: 'Long and short', about: 'Staccato, fermata and the rest' },
      { id: 'hear', name: 'Find the sound', about: 'See a sign. Which sound matches it?' },
      { id: 'speed', name: 'Faster, slower, again', about: 'accel., rit. and the repeat sign' },
      { id: 'clefs', name: 'Jungle expert', about: 'The clefs and every sign, mixed up' }
    ],
    start: function (which) {
      level = which;
      played = right = 0;
      round = null;
      piano = A.loadPlayable('piano');
      newRound();
    },
    stop: function () { round = null; A.stopAll(); }
  });
})();
