/* Tuning Turtle: the turtle plays a note on its guitar. Turn the peg on your string
   until both notes sound the same. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var ROUNDS = 6, MOST = 6; // a string is never more than six turns out of tune

  // The open strings, low E to high E.
  var STRINGS = [
    { name: 'E', midi: 40 }, { name: 'A', midi: 45 }, { name: 'D', midi: 50 },
    { name: 'G', midi: 55 }, { name: 'B', midi: 59 }, { name: 'e', midi: 64 }
  ];
  /* step: semitones for each turn of the peg. start: how many turns out of tune a string
     begins. meter: a tuner shows which way to turn. */
  var LEVELS = {
    arrow: { step: 1, start: [2, 4], strings: [3, 4, 5], meter: true },
    ears: { step: 1, start: [2, 4], strings: [1, 2, 3, 4, 5], meter: false },
    close: { step: 0.5, start: [1, 3], strings: [0, 1, 2, 3, 4, 5], meter: false }
  };

  function rand(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  /* Returns { string, turns }: turns above (+) or below (-) the turtle's note. Never 0. */
  function makeRound(levelId, prev) {
    var L = LEVELS[levelId], string;
    do { string = MG.pick(L.strings); } while (L.strings.length > 1 && prev && string === prev.string);
    return { string: string, turns: rand(L.start[0], L.start[1]) * (Math.random() < 0.5 ? -1 : 1) };
  }
  function starsFor(perfect) { return perfect >= 5 ? 3 : perfect >= 3 ? 2 : perfect >= 1 ? 1 : 0; }
  MG.turtle = { LEVELS: LEVELS, STRINGS: STRINGS, makeRound: makeRound, starsFor: starsFor, ROUNDS: ROUNDS, current: function () { return round; } };

  var level = null, round = null, played = 0, perfect = 0, guitar = null, session = 0;

  function target() { return STRINGS[round.string].midi; }
  function mine() { return target() + round.turns * LEVELS[level.id].step; }

  function talk(text) { $('#bubble').textContent = text; }
  function stats() {
    MG.arcade.stats({ Perfect: perfect, String: Math.min(played + 1, ROUNDS) + '/' + ROUNDS });
    MG.arcade.progress(played, ROUNDS, 'String ' + Math.min(played + 1, ROUNDS) + ' of ' + ROUNDS);
  }

  function pluck() {
    var w = $('#wire');
    w.classList.remove('is-plucked');
    void w.offsetWidth;
    w.classList.add('is-plucked');
  }

  /* The turtle's note, then yours. */
  function hear(mineOnly) {
    if (!round) return;
    var ctx = MG.audio.context();
    if (!ctx) return;
    MG.audio.stopAll();
    var t = ctx.currentTime + 0.05;
    if (!mineOnly) {
      MG.audio.playPitch('guitar', target(), t, 0.8);
      $('#turtle').classList.add('is-singing');
      MG.arcade.later(function () { $('#turtle').classList.remove('is-singing'); }, 800);
      t += 0.95;
    }
    MG.audio.playPitch('guitar', mine(), t, 1);
    MG.arcade.later(pluck, (t - ctx.currentTime) * 1000);
  }

  /* The tuner and the glowing button, in the easy level only. */
  function drawMeter() {
    var L = LEVELS[level.id];
    $('#tuner').hidden = !L.meter;
    $('#needle').style.rotate = Math.max(-60, Math.min(60, round.turns * 15)) + 'deg';
    $('#tuner').classList.toggle('is-ok', round.turns === 0);
    $('#higher').classList.toggle('is-hint', L.meter && !round.done && round.turns < 0);
    $('#lower').classList.toggle('is-hint', L.meter && !round.done && round.turns > 0);
  }

  function setButtons(on) {
    ['#higher', '#lower', '#check'].forEach(function (s) { $(s).disabled = !on; });
  }

  function newRound() {
    round = makeRound(level.id, round);
    round.tries = 0;
    $('#string-name').textContent = STRINGS[round.string].name;
    $('#turtle').className = 'turtle big-emoji';
    $('#next').hidden = true;
    $('#check').hidden = false;
    setButtons(true);
    drawMeter();
    stats();
    talk('Listen to my ' + STRINGS[round.string].name + ' string!');
    MG.say('Is your string higher or lower than the turtle’s? Turn the peg.');
    var me = session;
    guitar.then(function () { if (session === me) MG.arcade.later(function () { hear(); }, 300); });
  }

  function turn(dir) {
    if (!round || round.done) return;
    round.turns = Math.max(-MOST, Math.min(MOST, round.turns + dir));
    var peg = $('#peg');
    peg.style.rotate = (parseFloat(peg.style.rotate) || 0) + dir * 45 + 'deg';
    drawMeter();
    hear();
  }

  function check() {
    if (!round || round.done) return;
    round.tries++;
    if (round.turns === 0) {
      round.done = true;
      played++;
      if (round.tries === 1) perfect++;
      setButtons(false);
      drawMeter();
      $('#turtle').className = 'turtle big-emoji is-happy';
      MG.fx.burst($('#turtle'), '#8ff0b0', 28);
      MG.audio.feedback(true);
      talk(MG.pick(['Perfect! We sound the same!', 'In tune! Let’s play together!', 'Lovely!']));
      MG.say('In tune! Both notes are the same.', 'good');
      stats();
      MG.arcade.later(next, 1700);
    } else if (round.tries < 3) {
      $('#turtle').className = 'turtle big-emoji is-sad';
      MG.audio.feedback(false);
      talk('Hmm, not the same yet.');
      MG.say(LEVELS[level.id].step < 1 ? 'Not the same yet. Listen closely, then turn the peg.'
        : 'Not yet! Your string is too ' + (round.turns > 0 ? 'high. Tap Lower.' : 'low. Tap Higher.'), 'bad');
      MG.arcade.later(function () { if (round && !round.done) hear(); }, 600);
    } else {
      // After three tries, the turtle tunes it, so the player hears how it should sound.
      round.done = true;
      played++;
      round.turns = 0;
      setButtons(false);
      drawMeter();
      talk('Let me help!');
      MG.say('Here it is in tune. Listen: the two notes sound the same now.', 'bad');
      MG.arcade.later(function () { hear(); }, 500);
      $('#check').hidden = true;
      $('#next').hidden = false;
      stats();
    }
  }

  function next() {
    if (played >= ROUNDS) {
      MG.arcade.finish({
        stars: starsFor(perfect), title: perfect + ' of ' + ROUNDS + ' tuned first time',
        text: perfect >= 5 ? 'Your ears are ready to tune a real guitar!' : 'Tip: hum the turtle’s note, then hum yours. Does your voice go up or down?'
      });
    } else newRound();
  }

  $('#higher').addEventListener('click', function () { turn(1); });
  $('#lower').addEventListener('click', function () { turn(-1); });
  $('#hear').addEventListener('click', function () { hear(); });
  $('#check').addEventListener('click', check);
  $('#next').addEventListener('click', next);

  MG.arcade.init({
    id: 'turtle',
    levels: [
      { id: 'arrow', name: 'Tuner helper', about: 'A tuner shows which way to turn the peg' },
      { id: 'ears', name: 'Just your ears', about: 'No tuner. Listen and decide: higher or lower?' },
      { id: 'close', name: 'Very close', about: 'Small turns on every string. Listen carefully!' }
    ],
    start: function (which) {
      level = which;
      session++;
      played = perfect = 0;
      round = null;
      guitar = MG.audio.loadPlayable('guitar');
      newRound();
    },
    stop: function () { session++; round = null; MG.audio.stopAll(); }
  });
})();
