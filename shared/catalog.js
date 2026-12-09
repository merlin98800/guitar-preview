/* Every game, in the order shown on the main page.
   levels must match the level ids in each game, because stars are saved under them. */
(function () {
  'use strict';
  var MG = (window.MG = window.MG || {});

  MG.GAMES = [
    // Play and learn: short, playful games for young children.
    { id: 'frog', color: 'mint', group: 'fun', name: 'Frog Pond Pitch', href: 'frog/index.html', skills: ['ear'],
      about: 'Is the next note higher or lower? Help the frog jump!', levels: ['leaps', 'bounce', 'steps', 'stay', 'same', 'tiny'] },
    { id: 'balloons', color: 'sky', group: 'fun', name: 'Balloon Beat Pop', href: 'balloons/index.html', skills: ['rhythm'],
      about: 'Pop the balloons right on the beat. Leave the sneaky ones!', levels: ['steady', 'longer', 'sneaky', 'party', 'quick', 'speedy'] },
    { id: 'chef', color: 'sun', group: 'fun', name: 'Chord Chef', href: 'chef/index.html', skills: ['chords', 'notes'],
      about: 'Cook chord soup! Put the right three notes in the pot.', levels: ['helper', 'helper2', 'major', 'sad', 'minor', 'surprise'] },
    { id: 'parrot', color: 'coral', group: 'fun', name: 'Parrot Says', href: 'parrot/index.html', skills: ['ear', 'notes'],
      about: 'The parrot plays the guitar strings. Can you copy it?', levels: ['three', 'three-long', 'four', 'five', 'six', 'champion'] },
    { id: 'mood', color: 'grape', group: 'fun', name: 'Sleepy or Party?', href: 'mood/index.html', skills: ['ear'],
      about: 'Is the music slow or fast, soft or loud, happy or sad?', levels: ['speed', 'loud', 'volume', 'feeling', 'mixed', 'tricky'] },
    { id: 'turtle', color: 'lime', group: 'fun', name: 'Turtle Tune-Up Race', href: 'turtle/index.html', skills: ['ear'],
      about: 'Race the crab! Turn the peg until the wobble stops and the string is in tune.', levels: ['meter', 'meter4', 'wobble', 'wobble6', 'ears', 'super-ears'] },
    { id: 'spider', color: 'berry', group: 'fun', name: 'Spider Snack', href: 'spider/index.html', skills: ['notes'],
      about: 'Bugs land on the frets. Tap the right finger and Itsy the spider catches them!', levels: ['two', 'three', 'four', 'web', 'across', 'giant'] },
    { id: 'owl', color: 'ocean', group: 'fun', name: 'Owl’s Night Catch', href: 'owl/index.html', skills: ['notes'],
      about: 'Fireflies fly along the music lines. Name each note before it gets away!', levels: ['low', 'more', 'all', 'quick', 'ledger', 'storm'] },
    { id: 'snake', color: 'pink', group: 'fun', name: 'Rhythm Snake', href: 'snake/index.html', skills: ['rhythm'],
      about: 'Steer the snake to eat notes. Fill each bar with exactly 4 beats!', levels: ['ta', 'ta-long', 'whole', 'hungry', 'rests', 'speedy'] },
    { id: 'dino', color: 'sun', group: 'fun', name: 'Dino Jump', href: 'dino/index.html', skills: ['rhythm'],
      about: 'Run to the music and jump over a rock on every beat 1.', levels: ['march', 'march-long', 'waltz', 'woods', 'switch', 'party'] },

    { id: 'chords', color: 'coral', group: 'guitar', name: 'Chord Builder', href: 'guitar.html#chords', skills: ['chords'],
      about: 'Build chords, then play a whole song with them.', levels: ['first', 'more', 'open', 'speed', 'barre', 'master'] },
    { id: 'strum', color: 'sun', group: 'guitar', name: 'Strum Along', href: 'guitar.html#strum', skills: ['rhythm', 'chords'],
      about: 'Strum in time with a band as picks fly down the strings.', levels: ['first-light', 'sunny-steps', 'cedar-road', 'harbour-lights', 'night-train', 'desert-wind'] },
    { id: 'comets', color: 'sky', group: 'guitar', name: 'Note Comets', href: 'guitar.html#comets', skills: ['notes'],
      about: 'Find each note on the neck before its comet lands.', levels: ['open', 'first', 'far', 'sharp', 'read', 'read-far'] },
    { id: 'echo', color: 'grape', group: 'guitar', name: 'Echo Me', href: 'guitar.html#echo', skills: ['ear', 'notes'],
      about: 'Listen to a melody, then play it back.', levels: ['gentle', 'middle', 'all', 'peek', 'ear', 'ear-all'] },

    { id: 'rhythm', color: 'berry', group: 'music', name: 'Play the Rhythm', href: 'rhythm/index.html', skills: ['rhythm'],
      about: 'Clap, pat, tap and snap along with your rhythm coach.', levels: ['s1', 's2', 's3', 's4', 's5', 's6', 's7a', 's7b'] },
    { id: 'memory', color: 'mint', group: 'music', name: 'Instrument Memory', href: 'memory/index.html', skills: ['instruments', 'ear'],
      about: 'Match the pairs and hear every instrument you find.', levels: ['tiny', 'easy', 'intermediate', 'difficult', 'advanced', 'mastery'] },
    { id: 'missing', color: 'ocean', group: 'music', name: 'Find the Missing Instrument', href: 'missing/index.html', skills: ['instruments'],
      about: 'The curtain closes and one instrument disappears. Which one?',
      levels: ['rock-easy', 'quartet-easy', 'orchestra-easy', 'rock-hard', 'quartet-hard', 'orchestra-hard'] },
    { id: 'lyrics', color: 'pink', group: 'music', name: 'Fill in the Lyrics', href: 'lyrics/index.html', skills: ['songs'],
      about: 'Put the missing word back into the song.', levels: ['choose', 'choose4', 'half', 'hint', 'type', 'type-all'] },
    { id: 'compose', color: 'lime', group: 'music', name: 'Construct Your Song', href: 'compose/index.html', skills: ['songs', 'notes'],
      about: 'Write a melody on guitar or piano and save it.', levels: ['guitar', 'piano'] }
  ];

  /* Each game's levels, two for each difficulty. All of them make one path, Level 1 to 6:
     the difficulty a player chooses is where they start, and finishing its levels leads
     straight on to the next difficulty. Construct Your Song has no levels to win: it is a
     free songwriting tool. */
  MG.DIFFICULTIES = [
    { id: 'easy', name: 'Easy', face: '🐣', about: 'Just starting out', color: 'mint' },
    { id: 'medium', name: 'Medium', face: '🦊', about: 'I know a little', color: 'sun' },
    { id: 'hard', name: 'Hard', face: '🦁', about: 'Give me a challenge!', color: 'berry' }
  ];
  var asking = {};
  var TIERS = {
    chords: { easy: ['first', 'more'], medium: ['open', 'speed'], hard: ['barre', 'master'] },
    strum: { easy: ['first-light', 'sunny-steps'], medium: ['cedar-road', 'harbour-lights'], hard: ['night-train', 'desert-wind'] },
    comets: { easy: ['open', 'first'], medium: ['far', 'sharp'], hard: ['read', 'read-far'] },
    echo: { easy: ['gentle', 'middle'], medium: ['all', 'peek'], hard: ['ear', 'ear-all'] },
    rhythm: { easy: ['s1', 's2', 's3'], medium: ['s4', 's5', 's6'], hard: ['s7a', 's7b'] },
    memory: { easy: ['tiny', 'easy'], medium: ['intermediate', 'difficult'], hard: ['advanced', 'mastery'] },
    missing: { easy: ['rock-easy', 'quartet-easy'], medium: ['orchestra-easy', 'rock-hard'], hard: ['quartet-hard', 'orchestra-hard'] },
    lyrics: { easy: ['choose', 'choose4'], medium: ['half', 'hint'], hard: ['type', 'type-all'] },
    frog: { easy: ['leaps', 'bounce'], medium: ['steps', 'stay'], hard: ['same', 'tiny'] },
    balloons: { easy: ['steady', 'longer'], medium: ['sneaky', 'party'], hard: ['quick', 'speedy'] },
    chef: { easy: ['helper', 'helper2'], medium: ['major', 'sad'], hard: ['minor', 'surprise'] },
    parrot: { easy: ['three', 'three-long'], medium: ['four', 'five'], hard: ['six', 'champion'] },
    mood: { easy: ['speed', 'loud'], medium: ['volume', 'feeling'], hard: ['mixed', 'tricky'] },
    turtle: { easy: ['meter', 'meter4'], medium: ['wobble', 'wobble6'], hard: ['ears', 'super-ears'] },
    spider: { easy: ['two', 'three'], medium: ['four', 'web'], hard: ['across', 'giant'] },
    owl: { easy: ['low', 'more'], medium: ['all', 'quick'], hard: ['ledger', 'storm'] },
    snake: { easy: ['ta', 'ta-long'], medium: ['whole', 'hungry'], hard: ['rests', 'speedy'] },
    dino: { easy: ['march', 'march-long'], medium: ['waltz', 'woods'], hard: ['switch', 'party'] }
  };

  var RANK = { easy: 0, medium: 1, hard: 2 };
  MG.difficulty = {
    has: function (game) { return !!TIERS[game]; },
    info: function (id) { return MG.DIFFICULTIES.filter(function (d) { return d.id === id; })[0] || null; },
    /* The chosen difficulty's id, or '' when none is chosen. */
    get: function (game) {
      var id = MG.store.get('difficulty.' + game, '');
      return TIERS[game] && TIERS[game][id] ? id : '';
    },
    set: function (game, id) { asking[game] = false; MG.store.set('difficulty.' + game, id); },
    /* Shows the difficulty picker on this page, when "Change difficulty" is pressed. */
    ask: function (game) { asking[game] = true; },
    /* Show the picker: no difficulty is chosen yet, or the player asked to change it. */
    choosing: function (game) {
      return MG.difficulty.has(game) && (!MG.difficulty.get(game) || !!asking[game]);
    },
    /* The difficulty that has this level, or ''. */
    tierOf: function (game, level) {
      return Object.keys(TIERS[game] || {}).filter(function (d) { return TIERS[game][d].indexOf(level) >= 0; })[0] || '';
    },
    /* The level ids of one difficulty, in order. */
    levels: function (game, id) { return (TIERS[game] && TIERS[game][id || MG.difficulty.get(game)]) || []; },
    /* Every level of the game in one path: Easy, then Medium, then Hard. */
    order: function (game) {
      var t = TIERS[game];
      if (!t) return (MG.GAMES.filter(function (g) { return g.id === game; })[0] || { levels: [] }).levels.slice();
      return t.easy.concat(t.medium, t.hard);
    },
    /* Every level of one difficulty has at least one star. */
    done: function (game, id) {
      var list = MG.difficulty.levels(game, id);
      return list.length > 0 && list.every(function (l) { return MG.progress.stars(game, l) > 0; });
    },
    /* The game is finished once its last level has a star. Levels before the chosen start
       may still be empty: they are there for more stars, not needed. */
    complete: function (game) {
      var all = MG.difficulty.order(game);
      return all.length > 0 && MG.progress.stars(game, all[all.length - 1]) > 0;
    },
    /* The main page asks for a difficulty only the first time. */
    canChoose: function (game) { return MG.difficulty.has(game) && !MG.difficulty.get(game); },
    /* A level is open from the start of the chosen difficulty down, and each one
       after that opens when the level before it has a star. A level with a star stays open. */
    isOpen: function (game, level) {
      var all = MG.difficulty.order(game), i = all.indexOf(level);
      var start = all.indexOf(MG.difficulty.levels(game)[0]);
      return i <= Math.max(0, start) || MG.progress.stars(game, level) > 0 || MG.progress.stars(game, all[i - 1]) > 0;
    },
    /* The level to play now: the first open one without a star, from the chosen difficulty on.
       When all have stars, the first one still short of three stars. */
    current: function (game) {
      var all = MG.difficulty.order(game);
      var start = Math.max(0, all.indexOf(MG.difficulty.levels(game)[0]));
      var open = all.filter(function (l) { return MG.difficulty.isOpen(game, l); });
      var empty = open.filter(function (l) { return !MG.progress.stars(game, l); });
      return empty.filter(function (l) { return all.indexOf(l) >= start; })[0] || empty[0] ||
        open.filter(function (l) { return MG.progress.stars(game, l) < 3; })[0] || all[start] || null;
    },
    /* Playing a level of a harder difficulty moves the player up to it (never down). */
    follow: function (game, level) {
      var tier = MG.difficulty.tierOf(game, level), now = MG.difficulty.get(game);
      if (tier && (!now || RANK[tier] > RANK[now])) MG.difficulty.set(game, tier);
    },
    /* Clears the choice and every star of the game. */
    reset: function (game) { MG.progress.resetGame(game); },
    /* Three big buttons. onPick(id) runs after the choice is saved. */
    picker: function (game, onPick) {
      var el = MG.el, all = MG.difficulty.order(game);
      return el('div', { class: 'diff-picker', role: 'group', 'aria-label': 'Choose a difficulty' },
        MG.DIFFICULTIES.map(function (d) {
          var ids = MG.difficulty.levels(game, d.id);
          var done = MG.difficulty.done(game, d.id);
          var from = all.indexOf(ids[0]) + 1, to = all.indexOf(ids[ids.length - 1]) + 1;
          return el('button', {
            type: 'button', class: 'diff is-' + d.color, 'data-difficulty': d.id,
            onclick: function () { MG.difficulty.set(game, d.id); onPick(d.id); }
          }, el('span', { class: 'diff-face', 'aria-hidden': 'true' }, d.face),
            el('b', {}, d.name), el('span', {}, d.about),
            el('small', {}, done ? 'Finished ✓' : from === to ? 'Level ' + from : 'Levels ' + from + ' to ' + to));
        }).reduce(function (frag, b) { frag.appendChild(b); return frag; }, document.createDocumentFragment()));
    },
    /* The level after this one in the whole path, or null after the last. */
    next: function (game, level) {
      var all = MG.difficulty.order(game);
      var i = all.indexOf(level);
      return i >= 0 ? all[i + 1] || null : null;
    },
    /* "Level 3" counts along the whole path. */
    number: function (game, level) { return MG.difficulty.order(game).indexOf(level) + 1; },
    /* The one best step after a round, once its stars are saved:
       { level: the level to play next, or null; tier: set when that level starts a new difficulty;
         game: the game to play next after the last level, or null }
       Without a star, there is no next step: the player tries the level again. */
    after: function (game, level, stars) {
      var D = MG.difficulty, out = { level: null, tier: '', game: null };
      if (!stars) return out;
      out.level = D.next(game, level);
      if (out.level) {
        var tier = D.tierOf(game, out.level);
        if (tier && tier !== D.tierOf(game, level)) out.tier = tier;
      } else out.game = MG.progress.suggest(game);
      return out;
    }
  };

  /* Where a game's card leads: games with levels start the next one at once. */
  MG.playHref = function (game) {
    return game.href.indexOf('#') < 0 && MG.difficulty.has(game.id) ? game.href + '#go' : game.href;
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
    /* The game to suggest after this one: the next in its group with a level still to win,
       then the other groups. Games not started yet come before half-finished ones elsewhere.
       Construct Your Song is a free tool, so it is never suggested. */
    suggest: function (fromId) {
      var list = MG.GAMES.filter(function (g) { return MG.difficulty.has(g.id); });
      var from = list.filter(function (g) { return g.id === fromId; })[0];
      var open = function (g) { return g.id !== fromId && !MG.difficulty.complete(g.id); };
      if (from) {
        var group = list.filter(function (g) { return g.group === from.group; });
        var i = group.indexOf(from);
        var after = group.slice(i + 1).concat(group.slice(0, i)).filter(open)[0];
        if (after) return after;
      }
      var rest = list.filter(open);
      return rest.filter(function (g) { return !MG.progress.total(g); })[0] || rest[0] || null;
    },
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
