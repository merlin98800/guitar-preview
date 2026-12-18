/* Music Passport: music from around the world. Fly to a country, hear its music and
   collect a stamp. Which instrument was it? Where is it from? Is it plucked, hit or blown?
   The instruments are made with sound synthesis in the browser (synth.js), not recordings. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.audio, S = MG.synth;

  /* how: pluck, hit or blow. MG.worldArt(id) draws each instrument (tutorials.js). */
  var PLACES = [
    { id: 'oud', name: 'Oud', country: 'Lebanon', mark: '🌲', how: 'pluck', fact: 'The oud is a round-backed lute from the Middle East, with no frets, so it can slide between notes.' },
    { id: 'taiko', name: 'Taiko drums', country: 'Japan', mark: '🗻', how: 'hit', fact: 'Taiko are big Japanese drums. Drummers hit them with sticks and move like dancers.' },
    { id: 'sitar', name: 'Sitar', country: 'India', mark: '🐘', how: 'pluck', fact: 'The sitar has a long neck and extra strings that ring along, which gives it its buzzing shimmer.' },
    { id: 'steelpan', name: 'Steel pan', country: 'Trinidad and Tobago', mark: '🏝️', how: 'hit', fact: 'Steel pans were first made from old oil drums. Each dent in the pan plays a different note.' },
    { id: 'bagpipe', name: 'Bagpipes', country: 'Scotland', mark: '🏰', how: 'blow', fact: 'The piper blows into a bag. The bag pushes air into the pipes, so the drones never stop.' },
    { id: 'didgeridoo', name: 'Didgeridoo', country: 'Australia', mark: '🦘', how: 'blow', fact: 'The didgeridoo is a long wooden tube made by Aboriginal Australians. Players can breathe in while they play!' },
    { id: 'panflute', name: 'Pan flute', country: 'Peru', mark: '🦙', how: 'blow', fact: 'A pan flute is a row of pipes. Shorter pipes play higher notes, longer pipes lower notes.' },
    { id: 'djembe', name: 'Djembe', country: 'Guinea, West Africa', mark: '🌍', how: 'hit', fact: 'The djembe is played with bare hands: the middle makes a deep bass, the edge a sharp slap.' },
    { id: 'mbira', name: 'Mbira', country: 'Zimbabwe', mark: '🦒', how: 'pluck', fact: 'The mbira has metal keys you pluck with your thumbs. It is sometimes called a thumb piano.' },
    { id: 'guzheng', name: 'Guzheng', country: 'China', mark: '🐼', how: 'pluck', fact: 'The guzheng is a long zither with many strings. Players sweep across them like falling water.' }
  ];
  var HOW = {
    pluck: { name: 'Plucked', face: '🤏', about: 'Pluck the strings or keys' },
    hit: { name: 'Hit', face: '🥁', about: 'Hit it with hands or sticks' },
    blow: { name: 'Blown', face: '🌬️', about: 'Blow air into it' }
  };
  /* ask: instrument, country or how. places: which places. choices: how many cards.
     names: the cards show the instrument's name. */
  var LEVELS = {
    tour1: { ask: 'instrument', places: ['oud', 'taiko', 'sitar', 'steelpan', 'bagpipe'], choices: 2, rounds: 5, show: true },
    tour2: { ask: 'instrument', places: ['didgeridoo', 'panflute', 'djembe', 'mbira', 'guzheng'], choices: 2, rounds: 5, show: true },
    which: { ask: 'instrument', choices: 3, rounds: 8, show: false },
    where: { ask: 'country', choices: 3, rounds: 8, show: false },
    how: { ask: 'how', choices: 3, rounds: 8, show: false },
    world: { ask: 'instrument', choices: 4, rounds: 10, show: false, hideNames: true }
  };

  /* Each instrument's music: [voice, midi, at (beats), length (beats)], at the given speed. */
  function seq(voice, notes, rhythm, from) {
    var out = [], t = from || 0;
    notes.forEach(function (m, i) { var len = rhythm[i % rhythm.length]; out.push([voice, m, t, len]); t += len; });
    return out;
  }
  var MUSIC = {
    oud: { beat: 0.26, notes: seq('oud', [62, 63, 66, 67, 69, 67, 66, 63, 62, 63, 62], [1, 1, 1, 1, 2, 1, 1, 1, 2, 1, 3]) },
    taiko: { beat: 0.24, notes: [[0, 'L'], [2, 'L'], [3, 'H'], [4, 'L'], [6, 'H'], [7, 'H'], [8, 'L'], [10, 'L'], [11, 'L'], [12, 'L'], [13, 'H'], [14, 'H'], [15, 'H'], [16, 'L']]
      .map(function (h) { return ['taiko', h[1] === 'L' ? 40 : 60, h[0], 1]; }) },
    sitar: { beat: 0.3, notes: [['drone', 48, 0, 14]].concat(seq('sitar', [60, 61, 64, 65, 67, 68, 67, 65, 64, 61, 60], [1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 3], 1)) },
    steelpan: { beat: 0.22, notes: seq('steelpan', [72, 74, 76, 72, 79, 77, 76, 74, 72, 67, 72], [1, 1, 2, 1, 2, 1, 1, 2, 1, 1, 3]) },
    bagpipe: { beat: 0.3, notes: [['drone', 45, 0, 13], ['drone', 57, 0, 13]].concat(seq('bagpipe', [69, 71, 73, 74, 76, 74, 73, 71, 69], [1, 1, 1, 1, 2, 1, 1, 1, 3])) },
    didgeridoo: { beat: 0.3, notes: [['didgeridoo', 38, 0, 12]].concat([2, 4, 5, 7, 9, 10].map(function (b) { return ['didgeridoo', 38, b, 0.6]; })) },
    panflute: { beat: 0.3, notes: seq('panflute', [76, 74, 72, 69, 72, 74, 76, 79, 76], [1, 1, 1, 2, 1, 1, 1, 1, 3]) },
    djembe: { beat: 0.2, notes: [[0, 'B'], [2, 'S'], [3, 'S'], [4, 'B'], [6, 'S'], [7, 'S'], [8, 'B'], [9, 'S'], [10, 'S'], [12, 'B'], [14, 'S'], [15, 'S'], [16, 'B']]
      .map(function (h) { return ['djembe', h[1] === 'B' ? 40 : 70, h[0], 1]; }) },
    mbira: { beat: 0.18, notes: seq('mbira', [67, 71, 74, 72, 67, 71, 76, 74, 67, 71, 74, 72, 67, 71, 76, 74, 79], [1]).concat(seq('mbira', [55, 55, 57, 59], [4])) },
    guzheng: { beat: 0.24, notes: seq('koto', [60, 62, 64, 67, 69, 72, 74, 76], [0.25]).concat(seq('koto', [76, 74, 72, 69, 72, 67, 69], [1, 1, 2, 1, 1, 1, 3], 2)) }
  };
  function length(id) {
    var m = MUSIC[id];
    return Math.max.apply(null, m.notes.map(function (n) { return n[2] + n[3]; })) * m.beat;
  }

  function place(id) { return PLACES.filter(function (p) { return p.id === id; })[0]; }
  function makeRound(levelId, n, last) {
    var L = LEVELS[levelId], pool = L.places || PLACES.map(function (p) { return p.id; });
    var id = L.places ? pool[n % pool.length] : null;
    while (!id || id === last) id = pool[Math.floor(Math.random() * pool.length)];
    var p = place(id), r = { place: p };
    if (L.ask === 'how') {
      r.answer = p.how;
      r.choices = ['pluck', 'hit', 'blow'];
      return r;
    }
    // Easy tours: the other card is a different kind of instrument, so you can tell by listening.
    var others = MG.shuffle(PLACES.filter(function (q) { return q.id !== id && (L.choices > 2 || q.how !== p.how); }));
    if (L.ask === 'country') others = others.filter(function (q) { return q.country !== p.country; });
    r.answer = id;
    r.choices = MG.shuffle([id].concat(others.slice(0, L.choices - 1).map(function (q) { return q.id; })));
    return r;
  }
  MG.passport = { PLACES: PLACES, HOW: HOW, LEVELS: LEVELS, MUSIC: MUSIC, length: length, makeRound: makeRound };

  var level = null, round = null, played = 0, right = 0;
  MG.passport.current = function () { return round; };

  function playMusic(id) {
    if (!A.context()) return 0;
    A.stopAll();
    var m = MUSIC[id], t0 = A.context().currentTime + 0.15;
    m.notes.forEach(function (n) { S.play(n[0], n[1], t0 + n[2] * m.beat, n[3] * m.beat * 0.95, 0.75); });
    return length(id);
  }
  function listen() {
    if (!round) return;
    var r = round;
    A.unlock().then(function () {
      if (round !== r) return;
      $('#world').classList.add('is-playing');
      var secs = playMusic(r.place.id);
      MG.arcade.later(function () { $('#world').classList.remove('is-playing'); }, Math.round(secs * 1000));
    }).catch(function () {});
  }
  function picture(id) {
    var art = el('span', { class: 'world-art', 'aria-hidden': 'true' });
    art.innerHTML = MG.worldArt(id);
    return art;
  }

  function drawPlace(show) {
    var p = round.place, L = LEVELS[level.id];
    // Only the first trips name the country: later, the country would give the answer away.
    var where = L.show || show ? el('b', {}, p.mark + ' ' + p.country) : el('b', {}, '🌍 Somewhere in the world…');
    $('#place').replaceChildren(where, show ? el('span', { class: 'place-inst' }, picture(p.id), el('small', {}, p.name)) : '');
  }
  function drawChoices() {
    var L = LEVELS[level.id];
    $('#picks').replaceChildren.apply($('#picks'), round.choices.map(function (c) {
      var body;
      if (L.ask === 'how') body = [el('span', { class: 'trip-face', 'aria-hidden': 'true' }, HOW[c].face), el('b', {}, HOW[c].name), el('small', {}, HOW[c].about)];
      else if (L.ask === 'country') { var q = place(c); body = [el('span', { class: 'trip-face', 'aria-hidden': 'true' }, q.mark), el('b', {}, q.country)]; }
      else body = [picture(c), L.hideNames ? null : el('b', {}, place(c).name)];
      return el('button', { type: 'button', class: 'trip-pick pick', 'data-answer': c, 'aria-label': L.ask === 'how' ? HOW[c].name : L.ask === 'country' ? place(c).country : place(c).name,
        onclick: function () { answer(c); } }, body);
    }));
  }
  function drawStamps(list) {
    $('#stamps').replaceChildren.apply($('#stamps'), list.map(function (p) {
      return el('span', { class: 'visa', title: p.country }, el('b', { 'aria-hidden': 'true' }, p.mark), el('small', {}, p.country.split(',')[0]));
    }));
  }

  var stamps = [];
  function stats() {
    var n = LEVELS[level.id].rounds;
    MG.arcade.stats({ Stamps: stamps.length, Trip: Math.min(played + 1, n) + '/' + n });
    MG.arcade.progress(played, n, 'Trip ' + Math.min(played + 1, n) + ' of ' + n);
  }

  function newRound() {
    var L = LEVELS[level.id];
    round = makeRound(level.id, played, round && round.place.id);
    var r = round;
    $('#next').hidden = true;
    $('#plane').classList.remove('is-landing');
    void $('#plane').offsetWidth;
    $('#plane').classList.add('is-landing');
    drawPlace(false);
    drawChoices();
    stats();
    MG.say(L.ask === 'country' ? 'Listen to the music. Which country is it from?' : L.ask === 'how' ? 'Listen. Is this instrument plucked, hit or blown?' :
      L.show ? 'Welcome to ' + r.place.country + '! Listen. Which instrument is playing?' : 'Listen. Which instrument is playing?');
    MG.arcade.wait();
    MG.arcade.later(function () { if (round === r) listen(); }, 1100);
  }

  function answer(c) {
    if (!round || round.done) return;
    var r = round, good = c === r.answer, p = r.place;
    r.done = true;
    played++;
    if (good) { right++; stamps.push(p); drawStamps(stamps); }
    $('#picks').querySelectorAll('.pick').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.answer === r.answer) b.classList.add('is-right');
      else if (b.dataset.answer === c) b.classList.add('is-wrong');
    });
    drawPlace(true);
    A.feedback(good);
    MG.arcade.heard(p.name + ' from ' + p.country, good, function () { playMusic(p.id); });
    var said = p.name + ' from ' + p.country + (LEVELS[level.id].ask === 'how' ? ', ' + HOW[p.how].name.toLowerCase() : '') + '. ' + p.fact;
    if (good) {
      MG.fx.burst($('#stamps'), '#ffe08a', 24);
      MG.say('Stamp! ' + said, 'good');
    } else MG.say('That was the ' + said, 'bad');
    $('#next').hidden = false;
    stats();
    $('#next').focus();
  }

  function next() {
    var n = LEVELS[level.id].rounds;
    if (played >= n) {
      var miss = n - right;
      var stars = MG.arcade.gentle() ? MG.arcade.gentleStars(miss) : miss === 0 ? 3 : miss <= 2 ? 2 : miss <= 4 ? 1 : 0;
      round = null;
      MG.arcade.finish({
        stars: stars, title: right + ' passport stamps',
        text: stars === 3 ? 'What a traveller! You know music from all around the world.' : 'Tip: listen for how the sound starts. A pluck pings, a drum booms, a blown pipe sings smoothly.'
      });
    } else newRound();
  }

  $('#listen').addEventListener('click', listen);
  $('#next').addEventListener('click', function () { A.stopAll(); next(); });

  MG.arcade.init({
    id: 'passport',
    levels: [
      { id: 'tour1', name: 'First trip', about: 'Lebanon, Japan, India, Trinidad and Scotland' },
      { id: 'tour2', name: 'Second trip', about: 'Australia, Peru, Guinea, Zimbabwe and China' },
      { id: 'which', name: 'Which instrument?', about: 'Hear the music. Which instrument is it?' },
      { id: 'where', name: 'Where in the world?', about: 'Hear the music. Which country is it from?' },
      { id: 'how', name: 'Pluck, hit or blow?', about: 'How is the instrument played?' },
      { id: 'world', name: 'World traveller', about: 'Ten trips, four pictures, no names' }
    ],
    start: function (which) { level = which; played = right = 0; stamps = []; round = null; drawStamps(stamps); newRound(); },
    stop: function () { round = null; A.stopAll(); }
  });
})();
