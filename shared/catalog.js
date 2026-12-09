/* Every game, in the order shown on the main page.
   levels must match the level ids in each game, because stars are saved under them. */
(function () {
  'use strict';
  var MG = (window.MG = window.MG || {});

  MG.GAMES = [
    // Play and learn: short, playful games for young children.
    { id: 'frog', color: 'mint', group: 'fun', name: 'Frog Pond Pitch', href: 'frog/index.html', skills: ['ear'],
      about: 'Is the next note higher or lower? Help the frog jump!', levels: ['leaps', 'steps', 'same'] },
    { id: 'balloons', color: 'sky', group: 'fun', name: 'Balloon Beat Pop', href: 'balloons/index.html', skills: ['rhythm'],
      about: 'Pop the balloons right on the beat. Leave the sneaky ones!', levels: ['steady', 'sneaky', 'quick'] },
    { id: 'chef', color: 'sun', group: 'fun', name: 'Chord Chef', href: 'chef/index.html', skills: ['chords', 'notes'],
      about: 'Cook chord soup! Put the right three notes in the pot.', levels: ['helper', 'major', 'minor'] },
    { id: 'parrot', color: 'coral', group: 'fun', name: 'Parrot Says', href: 'parrot/index.html', skills: ['ear', 'notes'],
      about: 'The parrot plays the guitar strings. Can you copy it?', levels: ['three', 'four', 'six'] },
    { id: 'mood', color: 'grape', group: 'fun', name: 'Sleepy or Party?', href: 'mood/index.html', skills: ['ear'],
      about: 'Is the music slow or fast, soft or loud, happy or sad?', levels: ['speed', 'volume', 'feeling'] },
    { id: 'turtle', color: 'lime', group: 'fun', name: 'Turtle Tune-Up Race', href: 'turtle/index.html', skills: ['ear'],
      about: 'Race the crab! Turn the peg until the wobble stops and the string is in tune.', levels: ['meter', 'wobble', 'ears'] },
    { id: 'spider', color: 'berry', group: 'fun', name: 'Spider Snack', href: 'spider/index.html', skills: ['notes'],
      about: 'Bugs land on the frets. Tap the right finger and Itsy the spider catches them!', levels: ['two', 'four', 'across'] },
    { id: 'owl', color: 'ocean', group: 'fun', name: 'Owl’s Night Catch', href: 'owl/index.html', skills: ['notes'],
      about: 'Fireflies fly along the music lines. Name each note before it gets away!', levels: ['low', 'all', 'ledger'] },
    { id: 'snake', color: 'pink', group: 'fun', name: 'Rhythm Snake', href: 'snake/index.html', skills: ['rhythm'],
      about: 'Steer the snake to eat notes. Fill each bar with exactly 4 beats!', levels: ['ta', 'whole', 'rests'] },
    { id: 'dino', color: 'sun', group: 'fun', name: 'Dino Jump', href: 'dino/index.html', skills: ['rhythm'],
      about: 'Run to the music and jump over a rock on every beat 1.', levels: ['march', 'waltz', 'switch'] },

    { id: 'chords', color: 'coral', group: 'guitar', name: 'Chord Builder', href: 'guitar.html#chords', skills: ['chords'],
      about: 'Build chords, then play a whole song with them.', levels: ['first', 'open', 'barre', 'speed'] },
    { id: 'strum', color: 'sun', group: 'guitar', name: 'Strum Along', href: 'guitar.html#strum', skills: ['rhythm', 'chords'],
      about: 'Strum in time with a band as picks fly down the strings.', levels: ['first-light', 'cedar-road', 'night-train'] },
    { id: 'comets', color: 'sky', group: 'guitar', name: 'Note Comets', href: 'guitar.html#comets', skills: ['notes'],
      about: 'Find each note on the neck before its comet lands.', levels: ['open', 'first', 'sharp', 'read'] },
    { id: 'echo', color: 'grape', group: 'guitar', name: 'Echo Me', href: 'guitar.html#echo', skills: ['ear', 'notes'],
      about: 'Listen to a melody, then play it back.', levels: ['gentle', 'all', 'ear'] },

    { id: 'rhythm', color: 'berry', group: 'music', name: 'Play the Rhythm', href: 'rhythm/index.html', skills: ['rhythm'],
      about: 'Clap, pat, tap and snap along with your rhythm coach.', levels: ['s1', 's2', 's3', 's4', 's5', 's6', 's7a', 's7b'] },
    { id: 'memory', color: 'mint', group: 'music', name: 'Instrument Memory', href: 'memory/index.html', skills: ['instruments', 'ear'],
      about: 'Match the pairs and hear every instrument you find.', levels: ['easy', 'intermediate', 'difficult', 'advanced', 'mastery'] },
    { id: 'missing', color: 'ocean', group: 'music', name: 'Find the Missing Instrument', href: 'missing/index.html', skills: ['instruments'],
      about: 'The curtain closes and one instrument disappears. Which one?',
      levels: ['rock-easy', 'rock-hard', 'quartet-easy', 'quartet-hard', 'orchestra-easy', 'orchestra-hard'] },
    { id: 'lyrics', color: 'pink', group: 'music', name: 'Fill in the Lyrics', href: 'lyrics/index.html', skills: ['songs'],
      about: 'Put the missing word back into the song.', levels: ['choose', 'hint', 'type'] },
    { id: 'compose', color: 'lime', group: 'music', name: 'Construct Your Song', href: 'compose/index.html', skills: ['songs', 'notes'],
      about: 'Write a melody on guitar or piano and save it.', levels: ['guitar', 'piano'] }
  ];

  /* Each game's levels, split into three difficulties. A player chooses one before
     playing. It stays until they finish all its levels, or reset it.
     Construct Your Song has no difficulty: it is a free songwriting tool. */
  MG.DIFFICULTIES = [
    { id: 'easy', name: 'Easy', face: '🐣', about: 'Just starting out', color: 'mint' },
    { id: 'medium', name: 'Medium', face: '🦊', about: 'I know a little', color: 'sun' },
    { id: 'hard', name: 'Hard', face: '🦁', about: 'Give me a challenge!', color: 'berry' }
  ];
  var asking = {};
  var TIERS = {
    chords: { easy: ['first'], medium: ['open'], hard: ['barre', 'speed'] },
    strum: { easy: ['first-light'], medium: ['cedar-road'], hard: ['night-train'] },
    comets: { easy: ['open', 'first'], medium: ['sharp'], hard: ['read'] },
    echo: { easy: ['gentle'], medium: ['all'], hard: ['ear'] },
    rhythm: { easy: ['s1', 's2', 's3'], medium: ['s4', 's5', 's6'], hard: ['s7a', 's7b'] },
    memory: { easy: ['easy', 'intermediate'], medium: ['difficult', 'advanced'], hard: ['mastery'] },
    missing: { easy: ['rock-easy', 'quartet-easy'], medium: ['orchestra-easy', 'rock-hard'], hard: ['quartet-hard', 'orchestra-hard'] },
    lyrics: { easy: ['choose'], medium: ['hint'], hard: ['type'] },
    frog: { easy: ['leaps'], medium: ['steps'], hard: ['same'] },
    balloons: { easy: ['steady'], medium: ['sneaky'], hard: ['quick'] },
    chef: { easy: ['helper'], medium: ['major'], hard: ['minor'] },
    parrot: { easy: ['three'], medium: ['four'], hard: ['six'] },
    mood: { easy: ['speed'], medium: ['volume'], hard: ['feeling'] },
    turtle: { easy: ['meter'], medium: ['wobble'], hard: ['ears'] },
    spider: { easy: ['two'], medium: ['four'], hard: ['across'] },
    owl: { easy: ['low'], medium: ['all'], hard: ['ledger'] },
    snake: { easy: ['ta'], medium: ['whole'], hard: ['rests'] },
    dino: { easy: ['march'], medium: ['waltz'], hard: ['switch'] }
  };

  MG.difficulty = {
    has: function (game) { return !!TIERS[game]; },
    info: function (id) { return MG.DIFFICULTIES.filter(function (d) { return d.id === id; })[0] || null; },
    /* The chosen difficulty's id, or '' when none is chosen. */
    get: function (game) {
      var id = MG.store.get('difficulty.' + game, '');
      return TIERS[game] && TIERS[game][id] ? id : '';
    },
    set: function (game, id) { asking[game] = false; MG.store.set('difficulty.' + game, id); },
    /* Shows the difficulty picker on this page, when "Choose a new difficulty" is pressed. */
    ask: function (game) { asking[game] = true; },
    /* Show the picker: no difficulty is chosen yet, or the player asked to change it.
       A finished difficulty still shows its levels, so they can be played again for more stars. */
    choosing: function (game) {
      return MG.difficulty.has(game) && (!MG.difficulty.get(game) || !!asking[game]);
    },
    /* The difficulty that has this level, or ''. */
    tierOf: function (game, level) {
      return Object.keys(TIERS[game] || {}).filter(function (d) { return TIERS[game][d].indexOf(level) >= 0; })[0] || '';
    },
    /* The level ids of one difficulty, in order. */
    levels: function (game, id) { return (TIERS[game] && TIERS[game][id || MG.difficulty.get(game)]) || []; },
    /* Every level has at least one star. */
    done: function (game, id) {
      var list = MG.difficulty.levels(game, id);
      return list.length > 0 && list.every(function (l) { return MG.progress.stars(game, l) > 0; });
    },
    /* The main page offers the choice when none is chosen yet, or the chosen one is finished. */
    canChoose: function (game) {
      return MG.difficulty.has(game) && (!MG.difficulty.get(game) || MG.difficulty.done(game));
    },
    /* Clears the choice and the stars of the chosen difficulty. */
    reset: function (game) {
      MG.difficulty.levels(game).forEach(function (l) { MG.store.set('stars.' + game + '.' + l, 0); });
      MG.difficulty.set(game, '');
    },
    /* Three big buttons. onPick(id) runs after the choice is saved. */
    picker: function (game, onPick) {
      var el = MG.el;
      return el('div', { class: 'diff-picker', role: 'group', 'aria-label': 'Choose a difficulty' },
        MG.DIFFICULTIES.map(function (d) {
          var n = MG.difficulty.levels(game, d.id).length;
          var done = MG.difficulty.done(game, d.id);
          return el('button', {
            type: 'button', class: 'diff is-' + d.color, 'data-difficulty': d.id,
            onclick: function () { MG.difficulty.set(game, d.id); onPick(d.id); }
          }, el('span', { class: 'diff-face', 'aria-hidden': 'true' }, d.face),
            el('b', {}, d.name), el('span', {}, d.about),
            el('small', {}, done ? 'Finished ✓' : n + (n === 1 ? ' level' : ' levels')));
        }).reduce(function (frag, b) { frag.appendChild(b); return frag; }, document.createDocumentFragment()));
    },
    /* The level after this one in the same difficulty, or null. */
    next: function (game, level) {
      if (!MG.difficulty.has(game)) {
        var all = MG.GAMES.filter(function (g) { return g.id === game; })[0].levels;
        return all[all.indexOf(level) + 1] || null;
      }
      var list = MG.difficulty.levels(game);
      var i = list.indexOf(level);
      return i >= 0 ? list[i + 1] || null : null;
    }
  };

  MG.SKILLS = [
    ['all', 'All games'], ['chords', 'Chords'], ['rhythm', 'Rhythm'], ['notes', 'Notes'],
    ['ear', 'Ear training'], ['instruments', 'Instruments'], ['songs', 'Songs']
  ];

  /* A suggested order for beginners. Each step is done once it has a star. */
  /* The grown-ups corner links here for real lessons. Change it to the booking or contact page. */
  MG.LESSONS = 'https://guitarlessonslb.com/';

  MG.PATH = [
    { game: 'comets', level: 'open', title: 'Learn the open strings' },
    { game: 'rhythm', level: 's1', title: 'Feel the beat' },
    { game: 'chords', level: 'first', title: 'Build your first chords' },
    { game: 'strum', level: 'first-light', title: 'Strum with a band' },
    { game: 'compose', level: 'guitar', title: 'Write your own song' }
  ];

  MG.progress = {
    stars: function (game, level) {
      var n = Number(MG.store.get('stars.' + game + '.' + level, 0));
      return n > 0 ? Math.min(3, Math.floor(n)) : 0;
    },
    /* Keeps the best result only. */
    save: function (game, level, stars) {
      var best = Math.max(MG.progress.stars(game, level), stars);
      MG.store.set('stars.' + game + '.' + level, best);
      return best;
    },
    total: function (game) {
      return game.levels.reduce(function (n, l) { return n + MG.progress.stars(game.id, l); }, 0);
    },
    /* Progress for the main page. next is the next beginner step, if any. */
    summary: function () {
      var s = { stars: 0, maxStars: 0 };
      MG.GAMES.forEach(function (g) {
        s.stars += MG.progress.total(g);
        s.maxStars += g.levels.length * 3;
      });
      s.next = MG.PATH.filter(function (p) { return !MG.progress.stepDone(p); })[0] || null;
      return s;
    },
    /* A beginner step is done once it has a star. It is skipped when the player
       chose a harder difficulty for that game. */
    stepDone: function (p) {
      if (MG.progress.stars(p.game, p.level) > 0) return true;
      var d = MG.difficulty.get(p.game);
      return !!d && MG.difficulty.levels(p.game, d).indexOf(p.level) < 0;
    },
    played: function (id) { MG.store.set('last', id); },
    /* Clears one game's stars and difficulty. */
    resetGame: function (id) {
      MG.GAMES.filter(function (g) { return g.id === id; }).forEach(function (g) {
        g.levels.forEach(function (l) { MG.store.set('stars.' + g.id + '.' + l, 0); });
        MG.store.set('difficulty.' + g.id, '');
      });
    },
    reset: function () {
      MG.GAMES.forEach(function (g) {
        g.levels.forEach(function (l) { MG.store.set('stars.' + g.id + '.' + l, 0); });
        MG.store.set('difficulty.' + g.id, '');
      });
      MG.store.set('last', '');
    }
  };
})();
