/* Find the Missing Instrument */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var ROUNDS = 8;

  /* To add a theme, add it here and add its two levels to shared/catalog.js.
     sizes: how many players are on stage in each round. The band and the quartet
     start complete and guests join them. The orchestra grows until all 13 play. */
  var THEMES = {
    rock: {
      name: 'Rock Band', sizes: [4, 4, 5, 5, 6, 6, 7, 7],
      lineup: ['electric-guitar', 'bass-guitar', 'keyboard', 'drum-kit'],
      guests: ['acoustic-guitar', 'saxophone', 'tambourine', 'trumpet']
    },
    // A string quartet has two violins; hiding either one makes "Violin" the answer.
    quartet: {
      name: 'String Quartet', sizes: [4, 4, 5, 5, 6, 6, 7, 7],
      lineup: ['violin', 'violin', 'viola', 'cello'],
      guests: ['double-bass', 'harp', 'piano', 'flute']
    },
    orchestra: {
      name: 'Orchestra', sizes: [5, 5, 7, 7, 9, 9, 11, 13],
      lineup: ['violin', 'viola', 'cello', 'double-bass', 'flute', 'oboe', 'clarinet', 'bassoon',
        'trumpet', 'french-horn', 'trombone', 'tuba', 'timpani']
    }
  };

  /* Who is on stage in round n (from 0). Players change places after the first round. */
  function makeLineup(themeName, n) {
    var theme = THEMES[themeName];
    var all = theme.guests ? theme.lineup.concat(MG.shuffle(theme.guests)) : MG.shuffle(theme.lineup);
    var players = all.slice(0, theme.sizes[n]).map(MG.instrument);
    return n ? MG.shuffle(players) : players;
  }

  /* Returns { lineup, missing (index), answer, choices }. Choices never repeat,
     and the answer is the only instrument that completes the lineup. */
  function makeRound(themeName, difficulty, previous, n) {
    var lineup = makeLineup(themeName, n);
    var slots = lineup.map(function (_, i) { return i; }).filter(function (i) { return lineup[i] !== previous; });
    var missing = MG.pick(slots);
    var answer = lineup[missing];
    var others = MG.shuffle(MG.INSTRUMENTS.filter(function (i) { return i !== answer; }));
    var choices = [answer];

    if (difficulty === 'easy') {
      // Every choice is from a different family, and none is still on show.
      others.forEach(function (i) {
        if (choices.length < 3 && lineup.indexOf(i) < 0 &&
            choices.every(function (c) { return c.family !== i.family; })) choices.push(i);
      });
    } else {
      var score = function (i) {
        return (answer.alike && i.alike === answer.alike ? 4 : 0) +
          (i.family === answer.family ? 3 : 0) + (lineup.indexOf(i) < 0 ? 1 : 0);
      };
      others.sort(function (a, b) { return score(b) - score(a); });
      choices = choices.concat(others.slice(0, 3));
    }
    return { lineup: lineup, missing: missing, answer: answer, choices: MG.shuffle(choices) };
  }

  function starsFor(right) { return right >= ROUNDS ? 3 : right >= 6 ? 2 : right >= 4 ? 1 : 0; }

  MG.missing = { THEMES: THEMES, ROUNDS: ROUNDS, makeRound: makeRound, starsFor: starsFor };

  var theme = 'rock', difficulty = 'easy';
  var round = null, asked = false, right = 0, played = 0, streak = 0, last = null;
  var CURTAIN = MG.arcade.calm ? 60 : 850;

  function stats() {
    MG.arcade.stats({ Correct: right, Streak: streak });
    MG.arcade.progress(played, ROUNDS, 'Round ' + Math.min(ROUNDS, played + (round && round.done ? 0 : 1)) + ' of ' + ROUNDS);
  }

  function drawLineup(hideMissing, found) {
    var box = $('#lineup');
    box.classList.toggle('many', round.lineup.length > 6);
    box.replaceChildren.apply(box, round.lineup.map(function (inst, i) {
      if (hideMissing && i === round.missing) {
        return el('div', { class: 'player is-missing' },
          el('span', { class: 'q', 'aria-hidden': 'true' }, '?'), el('span', {}, 'Who is missing?'));
      }
      return el('div', { class: 'player' + (found && i === round.missing ? ' is-found' : '') },
        MG.picture(inst, ''), el('span', {}, inst.name));
    }));
  }

  /* Close the curtain, remove one instrument, then open it again. */
  function hideOne() {
    if (asked) return;
    asked = true;
    $('#ready').hidden = true;
    $('#timer').getAnimations().forEach(function (a) { a.cancel(); });
    $('#timer').style.transform = 'scaleX(0)';
    $('#curtains').classList.add('closed');
    MG.say('No peeking!');
    MG.arcade.later(function () {
      drawLineup(true);
      $('#curtains').classList.remove('closed');
      MG.arcade.later(ask, CURTAIN * 0.6);
    }, CURTAIN + 350);
  }

  function ask() {
    MG.say('One instrument has gone. Which one is missing?');
    var style = $('#style').value;
    $('#choices').replaceChildren.apply($('#choices'), round.choices.map(function (inst, i) {
      var btn = el('button', { class: 'choice', type: 'button', onclick: function () { answer(inst, btn); } });
      if (style !== 'names') btn.appendChild(MG.picture(inst, style === 'pictures' ? 'Choice ' + (i + 1) : ''));
      if (style !== 'pictures') btn.appendChild(el('span', {}, inst.name));
      btn.inst = inst;
      return btn;
    }));
    $('#choices').hidden = false;
    $('#choices').scrollIntoView({ block: 'nearest', behavior: MG.arcade.calm ? 'auto' : 'smooth' });
  }

  function answer(inst, btn) {
    if (round.done) return;
    round.done = true;
    var ok = inst === round.answer;
    played++;
    streak = ok ? streak + 1 : 0;
    if (ok) right++;
    Array.prototype.forEach.call($('#choices').children, function (b) {
      b.disabled = true;
      if (b.inst === round.answer) b.classList.add('is-right');
      else if (b.inst === inst) b.classList.add('is-wrong');
    });
    drawLineup(false, true);
    if (ok) {
      MG.fx.burst(btn, '#6ff0c0', 34);
      MG.fx.burst($('.is-found'), '#ffc46b', 34);
    }
    // Introduce the missing instrument by its sound.
    MG.audio.playInstrument(round.answer).catch(function () { /* the round still works without sound */ });
    MG.say((ok ? (streak > 2 ? streak + ' in a row! ' : 'Yes! ') : 'Good try. ') +
      'It was the ' + round.answer.name + '. Listen to it play.', ok ? 'good' : 'bad');
    $('#next').textContent = played < ROUNDS ? 'Next round' : 'See my stars';
    $('#next').hidden = false;
    $('#next').focus({ preventScroll: true });
    stats();
  }

  function next() {
    if (!round || !round.done) return;
    MG.audio.stopAll();
    if (played >= ROUNDS) {
      $('#next').hidden = true;
      MG.arcade.finish({
        stars: starsFor(right), title: right + ' of ' + ROUNDS + ' found',
        text: right === ROUNDS ? 'Nothing gets past you!' : 'Say each name aloud while the curtain is open. It helps you remember.'
      });
    } else newQuestion();
  }

  function newQuestion() {
    var before = round ? round.lineup.length : 0;
    round = makeRound(theme, difficulty, last, played);
    var size = round.lineup.length;
    var seconds = Math.round(4 + size / 2);
    last = round.answer;
    asked = false;
    $('#next').hidden = true;
    $('#choices').hidden = true;
    $('#choices').replaceChildren();
    $('#ready').hidden = false;
    $('#curtains').classList.remove('closed');
    drawLineup(false);
    stats();
    MG.say((played && size > before ? 'More players! Now there are ' + size + '. ' : 'Remember everyone! ') + 'The curtain closes in ' + seconds + ' seconds.');
    $('#theater').scrollIntoView({ block: 'nearest' });
    var bar = $('#timer');
    bar.getAnimations().forEach(function (a) { a.cancel(); });
    bar.style.transform = '';
    bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: seconds * 1000, fill: 'forwards' });
    var thisRound = round;
    MG.arcade.later(function () { if (round === thisRound) hideOne(); }, seconds * 1000);
  }

  $('#ready').addEventListener('click', hideOne);
  $('#next').addEventListener('click', next);
  $('#style').addEventListener('change', function () {
    if (round && !round.done && !$('#choices').hidden) ask();
  });

  var levels = [];
  Object.keys(THEMES).forEach(function (t) {
    var n = THEMES[t].sizes[0];
    levels.push({ id: t + '-easy', name: THEMES[t].name, about: 'Starts with ' + n + ' players. More join as you play' });
    levels.push({ id: t + '-hard', name: THEMES[t].name + ' Pro', about: 'Like ' + THEMES[t].name + ', but the choices are alike' });
  });

  MG.arcade.init({
    id: 'missing',
    levels: levels,
    start: function (level) {
      var parts = level.id.split('-');
      theme = parts[0];
      difficulty = parts[1];
      right = played = streak = 0;
      last = round = null;
      newQuestion();
    },
    stop: function () { MG.audio.stopAll(); },
    pause: function () {
      $('#timer').getAnimations().forEach(function (a) { if (a.playState === 'running') a.pause(); });
    },
    resume: function () {
      $('#timer').getAnimations().forEach(function (a) { if (a.playState === 'paused') a.play(); });
    }
  });
})();
