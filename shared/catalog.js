/* Every game, in the order shown on the main page.
   levels must match the level ids in each game, because stars are saved under them. */
(function () {
  'use strict';
  var MG = (window.MG = window.MG || {});

  MG.GAMES = [
    { id: 'chords', group: 'guitar', name: 'Chord Builder', href: 'guitar.html#chords', skills: ['chords'],
      about: 'Build chords, then play a whole song with them.', levels: ['first', 'open', 'barre', 'speed'] },
    { id: 'strum', group: 'guitar', name: 'Strum Along', href: 'guitar.html#strum', skills: ['rhythm', 'chords'],
      about: 'Strum in time with a band as picks fly down the strings.', levels: ['first-light', 'cedar-road', 'night-train'] },
    { id: 'comets', group: 'guitar', name: 'Note Comets', href: 'guitar.html#comets', skills: ['notes'],
      about: 'Find each note on the neck before its comet lands.', levels: ['open', 'first', 'sharp', 'read'] },
    { id: 'echo', group: 'guitar', name: 'Echo Me', href: 'guitar.html#echo', skills: ['ear', 'notes'],
      about: 'Listen to a melody, then play it back.', levels: ['gentle', 'all', 'ear'] },

    { id: 'rhythm', group: 'music', name: 'Play the Rhythm', href: 'rhythm/index.html', skills: ['rhythm'],
      about: 'Clap, pat, tap and snap along with your rhythm coach.', levels: ['s1', 's2', 's3', 's4', 's5', 's6', 's7a', 's7b'] },
    { id: 'memory', group: 'music', name: 'Instrument Memory', href: 'memory/index.html', skills: ['instruments', 'ear'],
      about: 'Match the pairs and hear every instrument you find.', levels: ['easy', 'intermediate', 'difficult', 'advanced', 'mastery'] },
    { id: 'missing', group: 'music', name: 'Find the Missing Instrument', href: 'missing/index.html', skills: ['instruments'],
      about: 'The curtain closes and one instrument disappears. Which one?',
      levels: ['rock-easy', 'rock-hard', 'quartet-easy', 'quartet-hard', 'orchestra-easy', 'orchestra-hard'] },
    { id: 'lyrics', group: 'music', name: 'Fill in the Lyrics', href: 'lyrics/index.html', skills: ['songs'],
      about: 'Put the missing word back into the song.', levels: ['choose', 'hint', 'type'] },
    { id: 'compose', group: 'music', name: 'Construct Your Song', href: 'compose/index.html', skills: ['songs', 'notes'],
      about: 'Write a melody on guitar or piano and save it.', levels: ['guitar', 'piano'] }
  ];

  MG.SKILLS = [
    ['all', 'All games'], ['chords', 'Chords'], ['rhythm', 'Rhythm'], ['notes', 'Notes'],
    ['ear', 'Ear training'], ['instruments', 'Instruments'], ['songs', 'Songs']
  ];

  /* A suggested order for beginners. Each step is done once it has a star. */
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
      s.next = MG.PATH.filter(function (p) { return !MG.progress.stars(p.game, p.level); })[0] || null;
      return s;
    },
    played: function (id) { MG.store.set('last', id); },
    reset: function () {
      MG.GAMES.forEach(function (g) {
        g.levels.forEach(function (l) { MG.store.set('stars.' + g.id + '.' + l, 0); });
      });
      MG.store.set('last', '');
    }
  };
})();
