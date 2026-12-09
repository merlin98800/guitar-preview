/* Instrument Memory */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;

  /* boards: how many pairs each board has. Each level plays all its boards in order. */
  var LEVELS = {
    tiny: { boards: [2, 3, 4], max: 1, faces: ['both', 'both'] },
    easy: { boards: [3, 4, 6], max: 1, faces: ['both', 'both'] },
    intermediate: { boards: [4, 6, 8], max: 2, faces: ['picture', 'picture'], families: true },
    difficult: { boards: [4, 6, 8], max: 3, faces: ['picture', 'name'], families: true },
    advanced: { boards: [4, 6, 8], max: 3, faces: ['picture', 'name'], alike: true },
    mastery: { boards: [4, 6, 8], max: 3, faces: ['sound', null] }
  };
  var FAMILIES = {
    strings: ['String family', '#ff8a4c'], woodwinds: ['Woodwind family', '#6ff0c0'], brass: ['Brass family', '#ffc46b'],
    percussion: ['Percussion family', '#ff5fa2'], keyboards: ['Keyboard family', '#74c7ff'], guitars: ['Guitar family', '#b388ff']
  };

  /* seen: instruments from earlier boards, which are only used again if needed. */
  function chooseInstruments(levelName, pairs, seen) {
    var level = LEVELS[levelName];
    var pool = MG.shuffle(MG.INSTRUMENTS.filter(function (i) { return i.level <= level.max; }));
    var isNew = function (i) { return seen.indexOf(i) < 0; };
    pool = pool.filter(isNew).concat(pool.filter(function (i) { return !isNew(i); }));
    var chosen = [];
    if (level.alike) {
      // Take look-alikes two at a time, so every card has a rival.
      var groups = {};
      pool.forEach(function (i) { if (i.alike) (groups[i.alike] = groups[i.alike] || []).push(i); });
      var names = MG.shuffle(Object.keys(groups));
      var fresh = function (g) { return groups[g].slice(0, 2).every(isNew); };
      names.filter(fresh).concat(names.filter(function (g) { return !fresh(g); })).forEach(function (g) {
        if (groups[g].length >= 2 && chosen.length + 2 <= pairs) chosen = chosen.concat(groups[g].slice(0, 2));
      });
    } else if (level.families) {
      // One from every family first, then fill up.
      var families = {};
      pool.forEach(function (i) {
        if (!families[i.family] && chosen.length < pairs) { families[i.family] = true; chosen.push(i); }
      });
    }
    pool.forEach(function (i) {
      if (chosen.length < pairs && chosen.indexOf(i) < 0) chosen.push(i);
    });
    return chosen;
  }

  function makeDeck(levelName, masteryFace, pairs, seen) {
    var faces = LEVELS[levelName].faces;
    var deck = [];
    chooseInstruments(levelName, pairs, seen || []).forEach(function (inst) {
      deck.push({ inst: inst, face: faces[0] });
      deck.push({ inst: inst, face: faces[1] || masteryFace });
    });
    return MG.shuffle(deck);
  }

  /* Memory needs some luck, so the limits allow for exploring. */
  function starsFor(tries, pairs) {
    return tries <= pairs * 1.8 ? 3 : tries <= pairs * 2.6 ? 2 : 1;
  }

  MG.memory = { LEVELS: LEVELS, makeDeck: makeDeck, starsFor: starsFor };

  var deck = [], open = [], busy = false, tries = 0, board = 0, seen = [], left = 0, found = 0, streak = 0, round = 0, lastSound = null, level = 'easy';
  var SPEAKER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/></svg>';

  function playSound(inst) {
    lastSound = inst;
    $('#replay').disabled = false;
    MG.audio.playInstrument(inst).then(function (ok) {
      if (ok === false) MG.say('That sound could not load. Check the connection, then try again.', 'bad');
    }).catch(function () {
      MG.say('Sound is not available in this browser.', 'bad');
    });
  }

  function fillFace(card) {
    var face = card.btn.querySelector('.face');
    face.replaceChildren();
    if (card.face === 'picture' || card.face === 'both') {
      face.appendChild(MG.picture(card.inst, card.face === 'both' ? '' : 'Instrument picture'));
    }
    if (card.face === 'sound') {
      face.innerHTML = SPEAKER;
      face.appendChild(el('span', {}, 'Sound'));
    }
    if (card.face === 'name' || card.face === 'both') face.appendChild(el('span', { class: 'word' }, card.inst.name));
  }

  function hide(card) {
    card.btn.classList.remove('is-up', 'is-wrong');
    card.btn.setAttribute('aria-label', 'Card ' + card.number + ', face down');
    // Empty the face once it has turned away, so nothing gives the answer away.
    setTimeout(function () {
      if (!card.btn.classList.contains('is-up')) card.btn.querySelector('.face').replaceChildren();
    }, MG.arcade.calm ? 0 : 450);
  }

  function show(card) {
    fillFace(card);
    card.btn.classList.add('is-up');
    var what = card.face === 'sound' ? 'sound' : card.face === 'picture' ? 'instrument picture' : card.inst.name;
    card.btn.setAttribute('aria-label', 'Card ' + card.number + ', ' + what);
  }

  function allPairs() { return LEVELS[level].boards.reduce(function (n, p) { return n + p; }, 0); }

  function stats() {
    var boards = LEVELS[level].boards;
    MG.arcade.stats({ Tries: tries, Streak: streak });
    MG.arcade.progress(found, allPairs(), 'Board ' + (board + 1) + ' of ' + boards.length + ': ' + left + (left === 1 ? ' pair' : ' pairs') + ' left');
  }

  function collect(inst) {
    var family = FAMILIES[inst.family];
    $('#shelf-empty').hidden = true;
    $('#shelf').prepend(el('li', {}, el('button', {
      type: 'button', style: 'border-color:' + family[1], 'aria-label': 'Hear the ' + inst.name, onclick: function () { playSound(inst); }
    }, MG.picture(inst, ''), el('span', {}, el('b', {}, inst.name), el('small', {}, family[0])))));
  }

  function match(a, b) {
    var inst = a.inst;
    open = [];
    found++;
    left--;
    streak++;
    [a, b].forEach(function (c) {
      c.matched = true;
      c.btn.classList.add('is-matched');
      if (c.face === 'sound') c.btn.querySelector('.face span').textContent = inst.name;
      c.btn.setAttribute('aria-label', 'Card ' + c.number + ', ' + inst.name + ', matched. Press to hear it');
      MG.fx.burst(c.btn, FAMILIES[inst.family][1], 26);
    });
    collect(inst);
    playSound(inst); // hear every instrument you find
    MG.say((streak > 1 ? streak + ' in a row! ' : 'It’s a match! ') + 'That’s the ' + inst.name + '.', 'good');
    if (left) return;
    if (board + 1 < LEVELS[level].boards.length) {
      MG.arcade.later(function () {
        board++;
        deal();
        MG.say('Board ' + (board + 1) + '! Now find ' + left + ' pairs.', 'good');
      }, 2600);
    } else {
      MG.arcade.later(function () {
        MG.arcade.finish({
          stars: starsFor(tries, found), title: 'All ' + found + ' pairs found!',
          text: 'You did it in ' + tries + ' tries. Fewer tries earn more stars.'
        });
      }, 2200);
    }
  }

  function flip(card) {
    if (card.matched) { playSound(card.inst); return; }
    if (busy) return;
    if (open.indexOf(card) >= 0) {
      if (card.face === 'sound') playSound(card.inst);
      return;
    }
    show(card);
    open.push(card);
    if (card.face === 'sound') playSound(card.inst);
    if (open.length < 2) return;

    tries++;
    var a = open[0], b = open[1];
    if (a.inst === b.inst) {
      match(a, b);
      stats();
      return;
    }
    var hasSound = a.face === 'sound' || b.face === 'sound';
    busy = true;
    streak = 0;
    a.btn.classList.add('is-wrong');
    b.btn.classList.add('is-wrong');
    if (!hasSound) MG.audio.feedback(false);
    MG.say('Not a pair. Remember where they are!', 'bad');
    stats();
    var thisRound = round;
    setTimeout(function () {
      if (thisRound !== round) return;
      hide(a);
      hide(b);
      open = [];
      busy = false;
    }, hasSound ? 2600 : 1300);
  }

  /* Shows the hidden cards for a moment, once per round. */
  function peek() {
    if (busy || open.length) return;
    busy = true;
    tries += 2;
    $('#peek').disabled = true;
    stats();
    var hidden = deck.filter(function (c) { return !c.matched; });
    hidden.forEach(show);
    MG.say('Quick, remember them!');
    var thisRound = round;
    setTimeout(function () {
      if (thisRound !== round) return;
      hidden.forEach(hide);
      busy = false;
    }, 2200);
  }

  function stop() {
    round++;
    MG.audio.stopAll();
  }

  function start(which) {
    level = which.id;
    tries = found = streak = board = 0;
    seen = [];
    lastSound = null;
    $('#replay').disabled = true;
    $('#replay').hidden = $('#face-field').hidden = level !== 'mastery';
    $('#shelf').replaceChildren();
    $('#shelf-empty').hidden = false;
    deal();
    MG.say(level === 'mastery' ? 'Find a sound card, listen, then find its instrument.' : 'Tap a card to begin.');
  }

  /* Lays out the next board. */
  function deal() {
    round++;
    left = LEVELS[level].boards[board];
    deck = makeDeck(level, $('#face').value, left, seen);
    deck.forEach(function (c) { if (seen.indexOf(c.inst) < 0) seen.push(c.inst); });
    open = [];
    busy = false;
    $('#peek').disabled = false;
    var table = $('#board');
    table.className = 'board n' + deck.length;
    table.replaceChildren();
    deck.forEach(function (card, i) {
      card.number = i + 1;
      card.btn = el('button', {
        class: 'card', type: 'button', style: 'animation-delay:' + i * 45 + 'ms', onclick: function () { flip(card); }
      }, el('span', { class: 'inner' },
        el('span', { class: 'back' }, el('img', { src: MG.base + 'assets/logo-mark.png', alt: '' })),
        el('span', { class: 'face' })));
      hide(card);
      table.appendChild(card.btn);
    });
    stats();
  }

  $('#face').addEventListener('change', MG.arcade.restart);
  $('#peek').addEventListener('click', peek);
  $('#replay').addEventListener('click', function () { if (lastSound) playSound(lastSound); });

  MG.arcade.init({
    id: 'memory',
    levels: [
      { id: 'tiny', name: 'First pairs', about: 'Small boards, with pictures and names together' },
      { id: 'easy', name: 'Picture pairs', about: 'Pictures and names together, on bigger boards' },
      { id: 'intermediate', name: 'Instrument families', about: 'Picture pairs from more families' },
      { id: 'difficult', name: 'Picture and name', about: 'Match each picture to its name' },
      { id: 'advanced', name: 'Look-alikes', about: 'Pictures and names, with look-alikes' },
      { id: 'mastery', name: 'Sound match', about: 'Match each sound to its instrument' }
    ],
    start: start, stop: stop
  });
})();
