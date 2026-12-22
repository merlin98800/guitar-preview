/* Mixer Desk: be the band's sound engineer. The band loops through four channels (drums,
   bass, keys and lead), each with a fader and a pan control, then a bass and treble stage.
   Hear what is wrong and fix it: a part too loud, a part on one side, a muddy or harsh
   sound, or match a reference mix by ear. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el, A = MG.audio, B = MG.band, P = MG.pro;

  var CH = [
    { id: 'drums', name: 'Drums', icon: '🥁', what: 'the drum kit', was: 'was' }, { id: 'bass', name: 'Bass', icon: '🎸', what: 'the bass', was: 'was' },
    { id: 'keys', name: 'Keys', icon: '🎹', what: 'the keys', was: 'were' }, { id: 'lead', name: 'Lead', icon: '🎺', what: 'the lead', was: 'was' }
  ];
  function ch(id) { return CH.filter(function (c) { return c.id === id; })[0]; }
  function said(id) { var c = ch(id); return c.what.charAt(0).toUpperCase() + c.what.slice(1) + ' ' + c.was; }
  var IDS = CH.map(function (c) { return c.id; });
  var TONES = [
    { id: 'boomy', name: 'Boomy', about: 'too much bass', eq: { bass: 10, treble: 0 } },
    { id: 'thin', name: 'Thin', about: 'not enough bass', eq: { bass: -14, treble: 0 } },
    { id: 'harsh', name: 'Harsh', about: 'too much treble', eq: { bass: 0, treble: 10 } },
    { id: 'dull', name: 'Dull', about: 'not enough treble', eq: { bass: 0, treble: -16 } }
  ];
  var PANS = { L: -0.85, C: 0, R: 0.85 };
  var PAN_NAME = { L: 'left', C: 'the middle', R: 'right' };
  var LEVELS = {
    loud: { kind: 'loud', rounds: 6 }, fader: { kind: 'fader', rounds: 5 }, side: { kind: 'side', rounds: 6 },
    place: { kind: 'place', rounds: 5 }, tone: { kind: 'tone', rounds: 6 }, match: { kind: 'match', rounds: 4 }
  };
  var ZERO = 7; // the fader step for 0 dB; each step is 3 dB

  function fresh(v) { var o = {}; IDS.forEach(function (id) { o[id] = v; }); return o; }
  function makeRound(levelId) {
    var kind = LEVELS[levelId].kind;
    var r = { kind: kind, style: MG.pick(['rock', 'funk', 'disco', 'hiphop']), key: MG.pick([0, 2, 5, 7, 9]),
      trim: fresh(0), pan: fresh('C'), eq: { bass: 0, treble: 0 }, mine: { fader: fresh(ZERO), pan: fresh('C') } };
    if (kind === 'loud' || kind === 'fader') {
      r.part = MG.pick(IDS);
      r.trim[r.part] = kind === 'fader' && Math.random() < 0.35 ? -9 : 9;
      r.answer = r.part;
    } else if (kind === 'side') {
      r.part = MG.pick(IDS.slice(1));
      r.pan[r.part] = 'L';
      var other = MG.pick(IDS.slice(1).filter(function (x) { return x !== r.part; }));
      r.pan[other] = 'R';
      r.answer = r.part;
    } else if (kind === 'place') {
      var parts = MG.shuffle(['keys', 'lead', 'bass']);
      r.want = fresh('C');
      r.want[parts[0]] = 'L';
      r.want[parts[1]] = 'R';
    } else if (kind === 'tone') {
      var t = MG.pick(TONES);
      r.eq = t.eq;
      r.answer = t.id;
    } else if (kind === 'match') {
      r.ref = {};
      IDS.forEach(function (id) { r.ref[id] = MG.pick([4, 7, 10]); });
      if (IDS.every(function (id) { return r.ref[id] === ZERO; })) r.ref.lead = 10;
      r.hear = 'ref';
    }
    return r;
  }
  /* The fader step that cancels a hidden trim. */
  function fix(trim) { return Math.max(0, Math.min(10, ZERO - Math.round(trim / 3))); }
  function faderOk(r) {
    if (r.kind === 'fader') return IDS.every(function (id) { return Math.abs(r.mine.fader[id] - (id === r.part ? fix(r.trim[id]) : ZERO)) <= 1; });
    return IDS.every(function (id) { return Math.abs(r.mine.fader[id] - r.ref[id]) <= 1; });
  }
  function placeOk(r) { return IDS.every(function (id) { return r.mine.pan[id] === r.want[id]; }); }
  MG.mixer = { CH: CH, TONES: TONES, LEVELS: LEVELS, makeRound: makeRound, fix: fix, faderOk: faderOk, placeOk: placeOk, ZERO: ZERO };

  /* ---------- Sound: four channels into the tone stage ---------- */
  var nodes = null, loop = null;
  function db(v) { return Math.pow(10, v / 20); }
  function build() {
    var c = A.context();
    if (!c || nodes) return;
    var low = c.createBiquadFilter(), high = c.createBiquadFilter();
    low.type = 'lowshelf'; low.frequency.value = 220;
    high.type = 'highshelf'; high.frequency.value = 3000;
    low.connect(high);
    high.connect(A.bus());
    nodes = { low: low, high: high, ch: {} };
    IDS.forEach(function (id) {
      var gain = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
      gain.connect(pan);
      pan.connect(low);
      nodes.ch[id] = { gain: gain, pan: pan };
    });
  }
  function apply(r) {
    if (!nodes || !r) return;
    var t = A.context().currentTime;
    IDS.forEach(function (id) {
      var step = r.kind === 'match' && r.hear === 'ref' ? r.ref[id] : r.mine.fader[id];
      var level = step === 0 ? 0 : db((step - ZERO) * 3 + r.trim[id]);
      nodes.ch[id].gain.gain.setTargetAtTime(level, t, 0.03);
      var p = r.kind === 'place' ? r.mine.pan[id] : r.pan[id];
      if (nodes.ch[id].pan.pan) nodes.ch[id].pan.pan.setTargetAtTime(PANS[p], t, 0.03);
    });
    nodes.low.gain.setTargetAtTime(r.eq.bass, t, 0.03);
    nodes.high.gain.setTargetAtTime(r.eq.treble, t, 0.03);
  }
  /* A lead line from the chord: four notes a bar. */
  function leadBar(r, t, n, bpm) {
    var S = B.STYLES[r.style], chord = S.prog[n % S.prog.length], beat = 60 / bpm;
    var tones = B.TYPES[chord[1]].slice(0, 3).map(function (s) { return 72 + ((r.key + chord[0] + s) % 12); });
    var shape = [[0, 1, 2, 1], [2, 1, 0, 1], [0, 2, 1, 0], [1, 2, 0, 2]][n % 4];
    shape.forEach(function (k, i) { B.lead(tones[k], t + i * beat, beat * (i === 3 ? 0.9 : 0.6), nodes.ch.lead.gain, 0.9); });
  }
  function startMusic(r) {
    build();
    stopMusic();
    if (!nodes) return;
    var c = A.context(), bpm = B.STYLES[r.style].bpm[0] + 4, len = B.barLength(r.style, bpm);
    apply(r);
    $('#desk').classList.add('is-playing');
    loop = B.loop(c.currentTime + 0.1, len, function (n, t) {
      B.bar(r.style, t, n, { bpm: bpm, key: r.key, dest: { drums: nodes.ch.drums.gain, bass: nodes.ch.bass.gain, keys: nodes.ch.keys.gain } });
      leadBar(r, t, n, bpm);
    });
  }
  function stopMusic() { if (loop) { loop.stop(); loop = null; } A.stopAll(); var d = $('#desk'); if (d) d.classList.remove('is-playing'); }

  /* ---------- The desk ---------- */
  function drawDesk(r) {
    var faders = r.kind === 'fader' || r.kind === 'match', pans = r.kind === 'place';
    $('#desk').replaceChildren.apply($('#desk'), CH.map(function (c) {
      var fader = el('input', { type: 'range', min: '0', max: '10', step: '1', value: String(r.mine.fader[c.id]), class: 'fader', 'aria-label': c.name + ' fader', 'data-ch': c.id, disabled: !faders });
      fader.addEventListener('input', function () {
        r.mine.fader[c.id] = +fader.value;
        out.textContent = dbText(+fader.value);
        if (r.kind === 'match' && r.hear !== 'mine') hear('mine');
        apply(r);
      });
      var out = el('output', {}, dbText(r.mine.fader[c.id]));
      var panRow = el('div', { class: 'pan-row', role: 'group', 'aria-label': c.name + ' pan' }, ['L', 'C', 'R'].map(function (p) {
        var on = (pans ? r.mine.pan[c.id] : 'C') === p;
        return el('button', { type: 'button', class: 'pan-btn', 'aria-pressed': String(on), 'data-ch': c.id, 'data-pan': p, disabled: !pans,
          onclick: function () { r.mine.pan[c.id] = p; apply(r); drawDesk(r); } }, p);
      }));
      return el('div', { class: 'mix-strip', 'data-ch': c.id }, el('span', { class: 'strip-icon', 'aria-hidden': 'true' }, c.icon), el('b', {}, c.name), panRow, el('div', { class: 'fader-well' }, fader), out);
    }));
  }
  function dbText(step) { return step === 0 ? 'off' : ((step - ZERO) * 3 > 0 ? '+' : '') + (step - ZERO) * 3 + ' dB'; }
  function hear(which) {
    var r = quiz.round();
    if (!r || r.kind !== 'match') return;
    r.hear = which;
    $('#hear-ref').setAttribute('aria-pressed', String(which === 'ref'));
    $('#hear-mine').setAttribute('aria-pressed', String(which === 'mine'));
    apply(r);
  }

  var quiz = P.quiz({
    id: 'mixer',
    levels: [
      { id: 'loud', name: 'Too loud', about: 'One part is far too loud. Which one?' },
      { id: 'fader', name: 'Fix the fader', about: 'Pull the loud part down, or bring the quiet one up' },
      { id: 'side', name: 'Left and right', about: 'Headphones: which part is on the left?' },
      { id: 'place', name: 'Place the band', about: 'Pan each part where it belongs' },
      { id: 'tone', name: 'Bass and treble', about: 'Boomy, thin, harsh or dull?' },
      { id: 'match', name: 'Match the mix', about: 'Copy a reference mix by ear' }
    ],
    rounds: function (id) { return LEVELS[id].rounds; },
    make: function (id) { return makeRound(id); },
    show: function (r) {
      $('#fact').hidden = true;
      drawDesk(r);
      $('#picks').replaceChildren();
      $('#check-row').hidden = !(r.kind === 'fader' || r.kind === 'place' || r.kind === 'match');
      $('#ab-row').hidden = r.kind !== 'match';
      $('#check').disabled = false;
      var ask;
      if (r.kind === 'loud') { ask = 'One part of the band is far too loud. Which one?'; P.picks($('#picks'), CH.map(function (c) { return { id: c.id, title: c.name, icon: c.icon }; }), answer); }
      if (r.kind === 'fader') ask = 'One part is too loud or too quiet. Move its fader until the band sounds balanced, then check.';
      if (r.kind === 'side') { ask = 'Use headphones. One part is on the left and one on the right. Which part is on the LEFT?'; P.picks($('#picks'), CH.slice(1).map(function (c) { return { id: c.id, title: c.name, icon: c.icon }; }), answer); }
      if (r.kind === 'place') ask = 'Pan the parts: ' + IDS.map(function (id) { return CH[IDS.indexOf(id)].name + ' ' + (r.want[id] === 'C' ? 'in the middle' : 'on the ' + PAN_NAME[r.want[id]]); }).join(', ') + '.';
      if (r.kind === 'tone') { ask = 'Something is wrong with the sound of the whole band. What?'; P.picks($('#picks'), TONES.map(function (t) { return { id: t.id, title: t.name, sub: t.about }; }), answer); }
      if (r.kind === 'match') { ask = 'Listen to the reference mix, then set the faders so your mix sounds the same.'; hear('ref'); }
      $('#ask').textContent = ask;
      MG.say(ask);
      P.withSound(function () { if (quiz.round() === r) startMusic(r); });
    },
    stop: function () { stopMusic(); },
    tip: function (id, stars) { return stars === 3 ? 'Great mix! The band sounds balanced.' : 'Tip: listen for one part at a time. Close your eyes and follow just the bass.'; }
  });

  function wrapUp(r, good, text) {
    $('#fact').hidden = false;
    $('#fact').textContent = text;
    MG.say((good ? 'Nice mixing! ' : '') + text, good ? 'good' : 'bad');
    MG.arcade.later(function () { if (quiz.round() === r) stopMusic(); }, 1800);
    quiz.done(good, text, function () { startMusic(r); MG.arcade.later(stopMusic, 6000); }, good ? 2600 : 4600);
  }
  function answer(id) {
    var r = quiz.round();
    if (!r || r.done) return;
    var good = id === r.answer, text;
    P.reveal($('#picks'), r.answer, id);
    if (r.kind === 'loud') text = said(r.part) + ' ' + r.trim[r.part] + ' dB too loud.';
    else if (r.kind === 'side') text = said(r.part) + ' on the left.';
    else { var t = TONES.filter(function (x) { return x.id === r.answer; })[0]; text = 'It was ' + t.name.toLowerCase() + ': ' + t.about + '. Fix it with the ' + (t.eq.bass ? 'bass' : 'treble') + ' control.'; }
    // Fixed, so the next part of the loop sounds right.
    r.trim = fresh(0); r.pan = fresh('C'); r.eq = { bass: 0, treble: 0 };
    apply(r);
    wrapUp(r, good, text);
  }
  function check() {
    var r = quiz.round();
    if (!r || r.done) return;
    var good, text;
    if (r.kind === 'place') {
      good = placeOk(r);
      text = good ? 'Every part is in its place.' : 'Not quite: ' + IDS.filter(function (id) { return r.mine.pan[id] !== r.want[id]; }).map(function (id) { return ch(id).what + ' belong' + (id === 'keys' ? '' : 's') + ' ' + (r.want[id] === 'C' ? 'in the middle' : 'on the ' + PAN_NAME[r.want[id]]); }).join(', ') + '.';
      r.mine.pan = r.want;
    } else if (r.kind === 'fader') {
      good = faderOk(r);
      text = said(r.part) + ' ' + (r.trim[r.part] > 0 ? 'too loud' : 'too quiet') + ': its fader belongs at ' + dbText(fix(r.trim[r.part])) + '.';
      r.mine.fader = fresh(ZERO);
      r.mine.fader[r.part] = fix(r.trim[r.part]);
    } else {
      good = faderOk(r);
      text = 'The reference was ' + CH.map(function (c) { return c.name + ' ' + dbText(r.ref[c.id]); }).join(', ') + '.';
      hear('ref');
    }
    $('#check').disabled = true;
    drawDesk(r);
    apply(r);
    wrapUp(r, good, text);
  }

  $('#check').addEventListener('click', check);
  $('#hear-ref').addEventListener('click', function () { hear('ref'); });
  $('#hear-mine').addEventListener('click', function () { hear('mine'); });
})();
