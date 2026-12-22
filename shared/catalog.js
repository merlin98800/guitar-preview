/* Every game, in the order shown on the main page.
   levels must match the level ids in each game, because stars are saved under them. */
(function () {
  'use strict';
  var MG = (window.MG = window.MG || {});

  MG.GAMES = [
    // Ear training and music theory
    { id: 'frog', color: 'mint', group: 'fun', name: 'Frog Pond Pitch', href: 'frog/index.html', skills: ['ear'],
      about: 'Higher or lower? Help the frog jump!', levels: ['leaps', 'bounce', 'steps', 'stay', 'same', 'tiny', 'intervals', 'triads', 'sevenths', 'altered'] },
    { id: 'balloons', color: 'sky', group: 'fun', name: 'Balloon Beat Pop', href: 'balloons/index.html', skills: ['rhythm'],
      about: 'Pop balloons on the beat. Black ones are rests!', levels: ['steady', 'longer', 'sneaky', 'party', 'quick', 'speedy'] },
    { id: 'chef', color: 'sun', group: 'fun', name: 'Chord Chef', href: 'chef/index.html', skills: ['chords', 'notes'],
      about: 'Cook chord soup with the right three notes!', levels: ['helper', 'helper2', 'major', 'sad', 'minor', 'surprise', 'colours', 'sevenths', 'ninths', 'extended', 'altered'] },
    { id: 'parrot', color: 'coral', group: 'fun', name: 'Parrot Says', href: 'parrot/index.html', skills: ['ear', 'notes'],
      about: 'The parrot plays on the frets. Copy it!', levels: ['three', 'three-long', 'four', 'five', 'six', 'champion'] },
    { id: 'mood', color: 'grape', group: 'fun', name: 'Sleepy or Party?', href: 'mood/index.html', skills: ['ear'],
      about: 'Is the music slow or fast? Happy or sad?', levels: ['speed', 'loud', 'volume', 'feeling', 'mixed', 'tricky', 'scales', 'harmonic', 'modes'] },
    { id: 'owl', color: 'ocean', group: 'fun', name: 'Owl’s Night Catch', href: 'owl/index.html', skills: ['notes'],
      about: 'Name each firefly note before it flies away!', levels: ['low', 'more', 'all', 'quick', 'ledger', 'storm'] },
    { id: 'snake', color: 'pink', group: 'fun', name: 'Rhythm Snake', href: 'snake/index.html', skills: ['rhythm'],
      about: 'Eat notes to fill each bar with 4 beats!', levels: ['ta', 'ta-long', 'whole', 'hungry', 'rests', 'speedy', 'waltz', 'six-eight', 'twelve-eight'] },
    { id: 'dino', color: 'sun', group: 'fun', name: 'Dino Jump', href: 'dino/index.html', skills: ['rhythm'],
      about: 'Run to the music and jump on beat 1!', levels: ['march', 'march-long', 'waltz', 'woods', 'switch', 'party'] },
    { id: 'rhythm', color: 'berry', group: 'fun', name: 'Play the Rhythm', href: 'rhythm/index.html', skills: ['rhythm'],
      about: 'Clap, tap and snap along with the coach!', levels: ['s1', 's2', 's3', 's4', 's5', 's6', 's7a', 's7b'] },
    { id: 'glass', color: 'sky', group: 'fun', name: 'Glass Xylophone Lab', href: 'glass/index.html', skills: ['ear'],
      about: 'Tap glasses of water. Why is one note higher?', levels: ['far', 'near', 'match', 'pour', 'scale', 'song'] },
    { id: 'garden', color: 'lime', group: 'fun', name: 'Beat Garden', href: 'garden/index.html', skills: ['rhythm'],
      about: 'Plant flowers to make a drum loop!', levels: ['one', 'two', 'fix', 'three', 'fix2', 'recipe'] },
    { id: 'conductor', color: 'grape', group: 'fun', name: 'Little Conductor', href: 'conductor/index.html', skills: ['rhythm', 'instruments'],
      about: 'Lead the orchestra: faster, louder, come in!', levels: ['speed', 'loud', 'cue', 'both', 'story', 'ear'] },
    { id: 'bunny', color: 'pink', group: 'fun', name: 'Bouncy or Smooth', href: 'bunny/index.html', skills: ['ear', 'rhythm'],
      about: 'Hop like the bunny or glide like the snail!', levels: ['sort', 'copy', 'stomp', 'copy4', 'mixed', 'copy6'] },
    { id: 'painter', color: 'ocean', group: 'fun', name: 'Melody Painter', href: 'painter/index.html', skills: ['ear', 'notes'],
      about: 'Draw a line and hear it sing!', levels: ['paint', 'updown', 'shapes', 'steps', 'draw', 'fix', 'master', 'mirror'] },
    { id: 'sing', color: 'berry', group: 'fun', name: 'Sing it Back', href: 'sing/index.html', skills: ['ear'],
      about: 'The bird sings. Sing it back into the microphone!', levels: ['match', 'two', 'slide', 'three', 'tight', 'song'] },
    { id: 'reader', color: 'sun', group: 'fun', name: 'Read and Tap', href: 'reader/index.html', skills: ['rhythm', 'reading'],
      about: 'Read the rhythm, then tap it on the drum!', levels: ['quarters', 'halves', 'eighths', 'two', 'dotted', 'sync'] },
    { id: 'journey', color: 'ocean', group: 'fun', name: 'Chord Journey', href: 'journey/index.html', skills: ['chords', 'ear'],
      about: 'Chord I is home. Where do the chords travel?', levels: ['home', 'middle', 'build', 'minor', 'famous', 'keys', 'borrowed'] },
    { id: 'keys', color: 'grape', group: 'fun', name: 'Sharps and Flats', href: 'keys/index.html', skills: ['notes', 'reading'],
      about: 'Sharps, flats, key signatures and the circle of fifths.', levels: ['sharp', 'black', 'count', 'which', 'order', 'circle', 'relative', 'all'] },
    // For teens (and adults)
    { id: 'groove', color: 'berry', group: 'fun', ages: ['teens', 'adults'], name: 'Groove Hero', href: 'groove/index.html', skills: ['rhythm'],
      about: 'Hit kick, snare and hi-hat in time with real grooves.', levels: ['basic', 'rock', 'halftime', 'disco', 'funk', 'shuffle'] },
    { id: 'tempo', color: 'sky', group: 'fun', ages: ['teens', 'adults'], name: 'BPM Challenge', href: 'tempo/index.html', skills: ['rhythm', 'ear'],
      about: 'Tap, guess and name the tempo of the music.', levels: ['faster', 'tap', 'guess', 'words', 'set', 'steady'] },
    // For adults
    { id: 'dictation', color: 'mint', group: 'fun', ages: ['adults'], name: 'Melody Dictation', href: 'dictation/index.html', skills: ['ear', 'reading'],
      about: 'Hear a melody, then write it on the staff.', levels: ['steps', 'skips', 'five', 'rhythm', 'both', 'minor'] },
    { id: 'harmony', color: 'sun', group: 'fun', ages: ['adults'], name: 'Harmonize It', href: 'harmony/index.html', skills: ['chords', 'ear'],
      about: 'Choose the chords that fit a melody.', levels: ['two', 'three', 'four', 'passing', 'keys', 'minor'] },

    // Guitar games, on the 3D guitar
    { id: 'chords', color: 'coral', group: 'guitar', name: 'Chord Builder', href: 'guitar.html#chords', skills: ['chords'],
      about: 'Build chords, then play a whole song with them.', levels: ['first', 'more', 'open', 'speed', 'barre', 'master'] },
    { id: 'strum', color: 'sun', group: 'guitar', name: 'Strum Along', href: 'guitar.html#strum', skills: ['rhythm', 'chords'],
      about: 'Strum in time with the band!', levels: ['first-light', 'sunny-steps', 'cedar-road', 'harbour-lights', 'night-train', 'desert-wind'] },
    { id: 'comets', color: 'sky', group: 'guitar', name: 'Note Comets', href: 'guitar.html#comets', skills: ['notes'],
      about: 'Find each note on the neck before its comet lands.', levels: ['open', 'first', 'far', 'sharp', 'read', 'read-far'] },
    { id: 'echo', color: 'grape', group: 'guitar', name: 'Echo Me', href: 'guitar.html#echo', skills: ['ear', 'notes'],
      about: 'Listen to a melody, then play it back.', levels: ['gentle', 'middle', 'all', 'peek', 'ear', 'ear-all'] },
    { id: 'jam', color: 'coral', group: 'guitar', ages: ['teens', 'adults'], name: 'Pentatonic Jam', href: 'jam/index.html', skills: ['notes', 'ear'],
      about: 'Solo over the band with the five notes of the pentatonic box.', levels: ['root', 'box', 'answer', 'rhythm', 'box2', 'blind'] },
    { id: 'caged', color: 'lime', group: 'guitar', ages: ['adults'], name: 'CAGED Map', href: 'caged/index.html', skills: ['chords', 'notes'],
      about: 'One chord, five shapes along the whole neck.', levels: ['roots', 'name', 'order', 'build', 'move', 'connect'] },
    { id: 'capo', color: 'pink', group: 'guitar', ages: ['adults'], name: 'Capo & Key', href: 'capo/index.html', skills: ['chords', 'songs'],
      about: 'Where does the capo go? Move songs into new keys.', levels: ['steps', 'capo', 'where', 'shapes', 'transpose', 'ear'] },
    { id: 'tab', color: 'sky', group: 'guitar', ages: ['adults'], name: 'Tab Reader', href: 'tab/index.html', skills: ['reading', 'notes'],
      about: 'Read guitar tab, then play it on the neck in time.', levels: ['read', 'line', 'chords', 'time', 'tech', 'riff'] },

    // Music knowledge and instruments
    { id: 'memory', color: 'mint', group: 'music', name: 'Instrument Memory', href: 'memory/index.html', skills: ['instruments', 'ear'],
      about: 'Match pairs and hear each instrument!', levels: ['tiny', 'easy', 'intermediate', 'difficult', 'advanced', 'mastery'] },
    { id: 'missing', color: 'ocean', group: 'music', name: 'Find the Missing Instrument', href: 'missing/index.html', skills: ['instruments'],
      about: 'One instrument hides. Which one is missing?',
      levels: ['rock-easy', 'quartet-easy', 'orchestra-easy', 'rock-hard', 'quartet-hard', 'orchestra-hard'] },
    { id: 'lyrics', color: 'pink', group: 'music', name: 'Fill in the Lyrics', href: 'lyrics/index.html', skills: ['songs'],
      about: 'Put the missing word back into the song.', levels: ['choose', 'choose4', 'half', 'hint', 'type', 'type-all'] },
    { id: 'compose', color: 'lime', group: 'music', name: 'Construct Your Song', href: 'compose/index.html', skills: ['songs', 'notes'],
      about: 'Write a melody on guitar or piano and save it.', levels: ['guitar', 'piano'] },
    { id: 'train', color: 'coral', group: 'music', name: 'Pattern Train', href: 'train/index.html', skills: ['songs', 'ear'],
      about: 'Same tune or a new one? Build the song’s train!', levels: ['two', 'three', 'four', 'rondo', 'song', 'variation'] },
    { id: 'safari', color: 'mint', group: 'music', name: 'Music Sign Safari', href: 'safari/index.html', skills: ['reading'],
      about: 'Find the music signs hiding in the jungle!', levels: ['loud-soft', 'grow', 'long-short', 'hear', 'speed', 'clefs'] },
    { id: 'passport', color: 'sun', group: 'music', name: 'Music Passport', href: 'passport/index.html', skills: ['instruments'],
      about: 'Fly around the world and hear its instruments!', levels: ['tour1', 'tour2', 'which', 'where', 'how', 'world'] },
    { id: 'loops', color: 'grape', group: 'music', name: 'Loop Station', href: 'loops/index.html', skills: ['songs', 'rhythm'],
      about: 'Record loops and stack them into a song!', levels: ['beat', 'bass', 'melody', 'copy', 'build', 'four'] },
    { id: 'genre', color: 'grape', group: 'music', ages: ['teens', 'adults'], name: 'Genre Detective', href: 'genre/index.html', skills: ['ear', 'songs'],
      about: 'Rock, reggae, funk or swing? Name the style and its clue.', levels: ['three', 'feel', 'dance', 'latin', 'all', 'clues'] },
    { id: 'mixer', color: 'ocean', group: 'music', ages: ['teens', 'adults'], name: 'Mixer Desk', href: 'mixer/index.html', skills: ['ear', 'instruments'],
      about: 'Be the sound engineer: balance the band.', levels: ['loud', 'fader', 'side', 'place', 'tone', 'match'] }
  ];

  /* Each game's levels, two for each difficulty. All of them make one path, Level 1 to 6:
     the difficulty a player chooses is where they start, and finishing its levels leads
     straight on to the next difficulty. Construct Your Song has no levels to win: it is a
     free songwriting tool. */
  MG.DIFFICULTIES = [
    { id: 'easy', name: 'Easy', face: '🐣', about: 'Just starting out', color: 'mint' },
    { id: 'medium', name: 'Medium', face: '🦊', about: 'I know a little', color: 'sun' },
    { id: 'hard', name: 'Hard', face: '🦁', about: 'Give me a challenge!', color: 'berry' },
    // Music theory for teens and adults: intervals, chord types, scales and time signatures
    { id: 'expert', name: 'Expert', face: '🧠', about: 'Real music theory', color: 'grape' }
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
    frog: { easy: ['leaps', 'bounce'], medium: ['steps', 'stay'], hard: ['same', 'tiny'], expert: ['intervals', 'triads', 'sevenths', 'altered'] },
    balloons: { easy: ['steady', 'longer'], medium: ['sneaky', 'party'], hard: ['quick', 'speedy'] },
    chef: { easy: ['helper', 'helper2'], medium: ['major', 'sad'], hard: ['minor', 'surprise'], expert: ['colours', 'sevenths', 'ninths', 'extended', 'altered'] },
    parrot: { easy: ['three', 'three-long'], medium: ['four', 'five'], hard: ['six', 'champion'] },
    mood: { easy: ['speed', 'loud'], medium: ['volume', 'feeling'], hard: ['mixed', 'tricky'], expert: ['scales', 'harmonic', 'modes'] },
    owl: { easy: ['low', 'more'], medium: ['all', 'quick'], hard: ['ledger', 'storm'] },
    snake: { easy: ['ta', 'ta-long'], medium: ['whole', 'hungry'], hard: ['rests', 'speedy'], expert: ['waltz', 'six-eight', 'twelve-eight'] },
    dino: { easy: ['march', 'march-long'], medium: ['waltz', 'woods'], hard: ['switch', 'party'] },
    glass: { easy: ['far', 'near'], medium: ['match', 'pour'], hard: ['scale', 'song'] },
    garden: { easy: ['one', 'two'], medium: ['fix', 'three'], hard: ['fix2', 'recipe'] },
    conductor: { easy: ['speed', 'loud'], medium: ['cue', 'both'], hard: ['story', 'ear'] },
    bunny: { easy: ['sort', 'copy'], medium: ['stomp', 'copy4'], hard: ['mixed', 'copy6'] },
    painter: { easy: ['paint', 'updown'], medium: ['shapes', 'steps'], hard: ['draw', 'fix', 'master'], expert: ['mirror'] },
    train: { easy: ['two', 'three'], medium: ['four', 'rondo'], hard: ['song', 'variation'] },
    safari: { easy: ['loud-soft', 'grow'], medium: ['long-short', 'hear'], hard: ['speed', 'clefs'] },
    passport: { easy: ['tour1', 'tour2'], medium: ['which', 'where'], hard: ['how', 'world'] },
    sing: { easy: ['match', 'two'], medium: ['slide', 'three'], hard: ['tight', 'song'] },
    reader: { easy: ['quarters', 'halves'], medium: ['eighths', 'two'], hard: ['dotted', 'sync'] },
    journey: { easy: ['home', 'middle'], medium: ['build', 'minor'], hard: ['famous', 'keys'], expert: ['borrowed'] },
    keys: { easy: ['sharp', 'black'], medium: ['count', 'which'], hard: ['order', 'circle'], expert: ['relative', 'all'] },
    loops: { easy: ['beat', 'bass'], medium: ['melody', 'copy'], hard: ['build', 'four'] },
    groove: { easy: ['basic', 'rock'], medium: ['halftime', 'disco'], hard: ['funk', 'shuffle'] },
    tempo: { easy: ['faster', 'tap'], medium: ['guess', 'words'], hard: ['set', 'steady'] },
    genre: { easy: ['three', 'feel'], medium: ['dance', 'latin'], hard: ['all', 'clues'] },
    mixer: { easy: ['loud', 'fader'], medium: ['side', 'place'], hard: ['tone', 'match'] },
    jam: { easy: ['root', 'box'], medium: ['answer', 'rhythm'], hard: ['box2', 'blind'] },
    dictation: { easy: ['steps', 'skips'], medium: ['five', 'rhythm'], hard: ['both', 'minor'] },
    harmony: { easy: ['two', 'three'], medium: ['four', 'passing'], hard: ['keys', 'minor'] },
    caged: { easy: ['roots', 'name'], medium: ['order', 'build'], hard: ['move', 'connect'] },
    capo: { easy: ['steps', 'capo'], medium: ['where', 'shapes'], hard: ['transpose', 'ear'] },
    tab: { easy: ['read', 'line'], medium: ['chords', 'time'], hard: ['tech', 'riff'] }
  };

  var RANK = { easy: 0, medium: 1, hard: 2, expert: 3 };

  /* ---------- Age groups ---------- */
  /* The look, the levels and the course follow the player's age group (MG.age, set in ui.js).
     Children do not see the Expert levels; teens and adults do. Adults also have the course. */
  MG.AGES = [
    { id: 'kids', name: 'Kids', range: '5 to 9', face: '🧒', about: 'Cartoon games, big buttons and a reading voice' },
    { id: 'teens', name: 'Teens', range: '10 to 15', face: '🎧', about: 'A stage look, harder levels and Expert music theory' },
    { id: 'adults', name: 'Adults', range: '16 and over', face: '🎓', about: 'A calm look and a step-by-step guitar course' }
  ];
  if (MG.age === 'kids') {
    MG.DIFFICULTIES = MG.DIFFICULTIES.filter(function (d) { return d.id !== 'expert'; });
    Object.keys(TIERS).forEach(function (id) {
      var expert = TIERS[id].expert;
      if (!expert) return;
      delete TIERS[id].expert;
      MG.GAMES.forEach(function (g) { if (g.id === id) g.levels = g.levels.filter(function (l) { return expert.indexOf(l) < 0; }); });
    });
  }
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
      return t.easy.concat(t.medium, t.hard, t.expert || []);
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
      var list = MG.DIFFICULTIES.filter(function (d) { return MG.difficulty.levels(game, d.id).length > 0; });
      return el('div', { class: 'diff-picker' + (list.length > 3 ? ' has-four' : ''), role: 'group', 'aria-label': 'Choose a difficulty' },
        list.map(function (d) {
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
    ['ear', 'Ear training'], ['instruments', 'Instruments'], ['songs', 'Songs'], ['reading', 'Reading music']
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

  /* ---------- The guitar course (adults) ---------- */
  /* Units of short lessons. Each lesson explains one idea, then practises it with game levels.
     A lesson is done when every practice level has at least one star. */
  MG.COURSE = [
    { id: 'guitar', title: 'Meet the guitar', lessons: [
      { id: 'strings', title: 'The six open strings', practice: [['comets', 'open'], ['parrot', 'three']],
        text: 'From the thickest string to the thinnest, the open strings are E, A, D, G, B and E. A sentence helps you remember them: Eddie Ate Dynamite, Good Bye Eddie.' },
      { id: 'pitch', title: 'Higher and lower', practice: [['frog', 'leaps'], ['frog', 'steps']],
        text: 'Pitch is how high or low a note sounds. Thinner strings and frets nearer the body give higher notes. Train your ear to hear which way a melody moves.' },
      { id: 'neck', title: 'Notes on the neck', practice: [['comets', 'first'], ['comets', 'far']],
        text: 'Each fret raises a note by one semitone, the smallest step in Western music. Twelve frets up, the open string’s note comes back, one octave higher.' }
    ] },
    { id: 'rhythm', title: 'Rhythm and time', lessons: [
      { id: 'beat', title: 'The beat', practice: [['balloons', 'steady'], ['rhythm', 's1']],
        text: 'The beat is the steady pulse you tap your foot to. Most songs count it in bars of four: ONE two three four.' },
      { id: 'lengths', title: 'How long a note lasts', practice: [['snake', 'ta'], ['snake', 'whole']],
        text: 'A quarter note lasts one beat, a half note two beats and a whole note four. Two eighth notes share one beat.' },
      { id: 'rests', title: 'Rests: playing silence', practice: [['balloons', 'sneaky'], ['snake', 'rests']],
        text: 'A rest is a beat of silence. The pulse goes on, but you do not play. Count rests in your head just like notes.' },
      { id: 'meter', title: 'Time signatures', practice: [['dino', 'waltz'], ['snake', 'waltz'], ['snake', 'six-eight'], ['snake', 'twelve-eight']],
        text: 'The top number of a time signature is how many counts a bar has; the bottom number is the note that gets one count. 3/4 is a waltz. In 6/8 and 12/8 the eighth notes are felt in groups of three.' },
      { id: 'read-rhythm', title: 'Reading rhythms', practice: [['reader', 'quarters'], ['reader', 'eighths'], ['reader', 'dotted'], ['reader', 'sync']],
        text: 'Say the rhythm before you play it: ta for a quarter note, ti-ti for two eighths, ta-a for a half note. A dot makes a note half as long again, and syncopation puts the accent between the beats.' },
      { id: 'articulation', title: 'Short and smooth notes', practice: [['bunny', 'sort'], ['bunny', 'mixed']],
        text: 'Staccato notes (a dot above the note) are short and bouncy. Legato notes (a curved line) are smooth and joined. An accent (>) means play that note louder.' }
    ] },
    { id: 'chords', title: 'Chords', lessons: [
      { id: 'triads', title: 'How a chord is built', practice: [['chef', 'major']],
        text: 'A triad stacks two thirds: the root, the third and the fifth. On letters: take a letter, skip a letter. C major is C, E, G.' },
      { id: 'major-minor', title: 'Major and minor', practice: [['chef', 'minor'], ['mood', 'feeling']],
        text: 'From the root, a major third (four semitones) sounds bright and a minor third (three semitones) sounds dark. That one note decides if a chord is major or minor.' },
      { id: 'first-chords', title: 'Your first chords', practice: [['chords', 'first'], ['chords', 'more']],
        text: 'Open chords use open strings, so they ring out and are easy to finger. Press just behind the fret with your fingertips, and check that every string sounds.' },
      { id: 'strumming', title: 'Strumming with a band', practice: [['strum', 'first-light'], ['strum', 'sunny-steps']],
        text: 'Strum down on the beat and up between the beats. Keep your hand moving like a pendulum, even when it does not touch the strings.' }
    ] },
    { id: 'ear', title: 'Ear training', lessons: [
      { id: 'intervals', title: 'Intervals', practice: [['frog', 'intervals']],
        text: 'An interval is the distance between two notes. Each has its own sound: a perfect fifth is open and strong, a major third is sweet, a minor third is gentle and sad.' },
      { id: 'qualities', title: 'Chord qualities', practice: [['frog', 'triads'], ['chef', 'colours']],
        text: 'Two minor thirds make a diminished chord, tense and dark. Two major thirds make an augmented chord, dreamy and unsettled. Sus chords swap the third for a second or a fourth, so they sound open, neither major nor minor.' },
      { id: 'by-ear', title: 'Melodies by ear', practice: [['echo', 'gentle'], ['parrot', 'six']],
        text: 'Copying short tunes trains your memory and your ear together. Sing the tune quietly first, then find it on the strings.' },
      { id: 'singing', title: 'Singing in tune', practice: [['sing', 'match'], ['sing', 'three'], ['sing', 'tight']],
        text: 'Singing a note before you play it is the fastest way to a good ear. Hum softly first, listen for the note to lock in, then hold it steady.' },
      { id: 'contour', title: 'The shape of a melody', practice: [['painter', 'steps'], ['painter', 'draw']],
        text: 'Melodies move up and down by steps (next-door notes) and leaps (bigger jumps). Drawing the shape of a tune helps you remember it and write it down.' }
    ] },
    { id: 'harmony', title: 'Harmony', lessons: [
      { id: 'sevenths', title: 'Seventh chords', practice: [['chef', 'sevenths'], ['frog', 'sevenths']],
        text: 'Stack one more third on a triad and you get a seventh chord. The dominant seventh (1 3 5 ♭7) wants to move home; the major seventh (1 3 5 7) sounds soft and jazzy. The diminished seventh stacks three minor thirds.' },
      { id: 'extended', title: 'Ninths, elevenths and thirteenths', practice: [['chef', 'ninths'], ['chef', 'extended']],
        text: 'Keep stacking thirds above a seventh chord and you reach the ninth, the eleventh and the thirteenth. In a thirteenth chord the eleventh is usually left out, because it clashes with the third.' },
      { id: 'altered', title: 'Altered dominants', practice: [['frog', 'altered'], ['chef', 'altered']],
        text: 'An altered dominant bends the fifth or the ninth of a dominant seventh by a semitone: 7♭5, 7♯5, 7♭9 and 7♯9. In C7♯9 the raised ninth is D♯, which clashes with the E for a bluesy bite.' },
      { id: 'progressions', title: 'Chord progressions', practice: [['journey', 'build'], ['journey', 'minor'], ['journey', 'famous']],
        text: 'Roman numerals name chords by their place in the key, so a progression works in every key. I is home, IV moves away gently and V pulls back home. I–V–vi–IV is in hundreds of pop songs.' },
      { id: 'borrowed', title: 'Borrowed chords', practice: [['journey', 'borrowed']],
        text: 'A borrowed chord comes from the minor key with the same home note. In C major, B♭ (♭VII) gives a rock sound and F minor (iv) a bittersweet one.' }
    ] },
    { id: 'scales', title: 'Scales and modes', lessons: [
      { id: 'scales', title: 'Major and minor scales', practice: [['mood', 'scales'], ['mood', 'harmonic']],
        text: 'The major scale goes whole, whole, half, whole, whole, whole, half. The natural minor lowers the third, sixth and seventh. The harmonic minor raises the seventh again (F, G♯, A in A minor), for a strong pull home.' },
      { id: 'modes', title: 'Modes', practice: [['mood', 'modes']],
        text: 'A mode uses the notes of a scale from a different starting note. Dorian is a minor scale with a bright, major sixth: the sound of many funk and folk songs.' },
      { id: 'keys', title: 'Key signatures and the circle of fifths', practice: [['keys', 'which'], ['keys', 'order'], ['keys', 'circle'], ['keys', 'relative']],
        text: 'The sharps always come in the order F C G D A E B, and the flats in the reverse order. Each step clockwise round the circle of fifths adds one sharp. Every major key shares its key signature with a relative minor, three semitones lower.' }
    ] },
    { id: 'musician', title: 'Working musician', lessons: [
      { id: 'tab', title: 'Reading tab', practice: [['tab', 'read'], ['tab', 'chords'], ['tab', 'time']],
        text: 'Tab shows the six strings as lines, thin high E at the top. A number is the fret to press on that line; 0 is the open string. Numbers stacked in one column are played together as a chord.' },
      { id: 'caged', title: 'The CAGED system', practice: [['caged', 'roots'], ['caged', 'name'], ['caged', 'move']],
        text: 'Every major chord can be played with the five open shapes C, A, G, E and D, moved up the neck. The shapes always come in that order and join up, so one chord covers the whole fingerboard.' },
      { id: 'capo', title: 'Capo and transposing', practice: [['capo', 'capo'], ['capo', 'where'], ['capo', 'transpose']],
        text: 'A capo raises every string by one semitone per fret, so the shapes you know sound higher. Shapes in G with the capo on fret 2 sound in A. To transpose, move every chord by the same number of semitones.' },
      { id: 'dictation', title: 'Writing down what you hear', practice: [['dictation', 'steps'], ['dictation', 'five'], ['dictation', 'both']],
        text: 'Find the first note, then follow the shape: does it step to the next note or skip? Write the pitches first, then tap the beat and fit the rhythm to it.' },
      { id: 'harmonize', title: 'Harmonizing a melody', practice: [['harmony', 'three'], ['harmony', 'four'], ['harmony', 'passing']],
        text: 'A chord fits a bar when the melody notes on the strong beats belong to it. Notes between the beats can pass from one chord note to the next. Try I, IV and V first, then vi.' },
      { id: 'improvise', title: 'Improvising with the pentatonic', practice: [['jam', 'box'], ['jam', 'answer']],
        text: 'The minor pentatonic scale has five notes, and none of them clash with a blues or rock backing in its key. Play short phrases, leave space, and end on the home note.' },
      { id: 'groove', title: 'Grooves and styles', practice: [['groove', 'rock'], ['genre', 'feel'], ['tempo', 'words']],
        text: 'A style is mostly in the drums and the bass: reggae plays chords on the off-beats, swing bounces in long-short pairs, and a waltz counts in three. Tempo is measured in beats per minute (BPM).' }
    ] },
    { id: 'reading', title: 'Reading and writing music', lessons: [
      { id: 'reading', title: 'Reading notes', practice: [['owl', 'low'], ['comets', 'read']],
        text: 'Guitar music is written on the treble staff, one octave higher than it sounds. Learn the lines (E G B D F) and the spaces (F A C E).' },
      { id: 'signs', title: 'Music signs', practice: [['safari', 'loud-soft'], ['safari', 'long-short'], ['safari', 'speed'], ['safari', 'clefs']],
        text: 'Dynamics tell you how loud to play: p is soft, f is loud, and the hairpins mean getting louder or softer. A fermata holds a note, and repeat signs send you back to play a part again.' },
      { id: 'form', title: 'Song form', practice: [['train', 'rondo'], ['train', 'song'], ['train', 'variation']],
        text: 'Songs are built from parts. Label the first part A, and every new tune with the next letter. A rondo goes A B A C A; a pop song swaps verses and choruses.' },
      { id: 'songwriting', title: 'Write your own song', practice: [['compose', 'guitar']],
        text: 'A melody that moves mostly by step, with a few leaps, is easy to sing. Start and end on the home note, and repeat your best idea.' },
      { id: 'layers', title: 'Building a song in layers', practice: [['loops', 'build'], ['loops', 'four']],
        text: 'Producers build a track one layer at a time: drums first for the groove, then the bass, then chords and a melody on top. Leave some space: not every layer has to play all the time.' }
    ] }
  ];
  MG.course = {
    /* Every lesson in order, with its unit: [{ unit, lesson, n }]. Practice in games this
       player may not open is left out; a lesson with no practice left is skipped. */
    lessons: function () {
      var out = [];
      MG.COURSE.forEach(function (unit) {
        unit.lessons.forEach(function (lesson) {
          var practice = lesson.practice.filter(function (p) {
            var g = MG.GAMES.filter(function (x) { return x.id === p[0]; })[0];
            return g && g.levels.indexOf(p[1]) >= 0;
          });
          if (practice.length) out.push({ unit: unit, lesson: lesson, practice: practice, n: out.length + 1 });
        });
      });
      return out;
    },
    done: function (item) { return item.practice.every(function (p) { return MG.progress.stars(p[0], p[1]) > 0; }); },
    /* The lesson to do now: the first one not done. */
    next: function () { return MG.course.lessons().filter(function (x) { return !MG.course.done(x); })[0] || null; },
    /* Where a practice level opens: games with levels start it at once. */
    href: function (p) {
      var g = MG.GAMES.filter(function (x) { return x.id === p[0]; })[0];
      if (!g) return 'index.html';
      return g.href.indexOf('#') >= 0 || !MG.difficulty.has(g.id) ? g.href : g.href + '#play=' + p[1];
    }
  };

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
  /* ---------- Days played, the streak and the weekly challenge ---------- */
  /* Every finished level is written down by day, so the main page can show the days played this
     week, how many days in a row, and the challenge of the week. Saved with the stars. */
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function dayId(d) { return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); }
  function weekStart(d) {
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
    x.setDate(x.getDate() - (x.getDay() + 6) % 7);
    return x;
  }
  var CHALLENGES = [
    { id: 'rhythm', skill: 'rhythm', need: 6, text: 'Win 6 stars in rhythm games', face: '🥁' },
    { id: 'games', kind: 'games', need: 4, text: 'Play 4 different games', face: '🎮' },
    { id: 'ear', skill: 'ear', need: 6, text: 'Win 6 stars in ear training games', face: '👂' },
    { id: 'days', kind: 'days', need: 3, text: 'Play on 3 different days', face: '📅' },
    { id: 'chords', skill: 'chords', need: 5, text: 'Win 5 stars in chord games', face: '🎸' },
    { id: 'shiny', kind: 'shiny', need: 2, text: 'Win 3 stars in a level twice', face: '✨' },
    { id: 'notes', skill: 'notes', need: 6, text: 'Win 6 stars in note games', face: '🎵' },
    { id: 'reading', skill: 'reading', need: 5, text: 'Win 5 stars in music reading games', face: '📖' }
  ];
  MG.activity = {
    today: function () { return dayId(new Date()); },
    dayId: dayId,
    /* { '2026-12-18': levels finished that day } */
    days: function () { var d = MG.store.get('days', {}); return d && typeof d === 'object' ? d : {}; },
    /* This week: { id (its Monday), stars: { skill: stars won }, games: [ids], shiny } */
    week: function () {
      var id = dayId(weekStart(new Date())), w = MG.store.get('week', null);
      return w && w.id === id ? w : { id: id, stars: {}, games: [], shiny: 0 };
    },
    log: function (game, level, stars) {
      var days = MG.activity.days(), today = dayId(new Date()), keep = {};
      days[today] = (days[today] || 0) + 1;
      // Only the last ten weeks are kept.
      var oldest = new Date();
      oldest.setDate(oldest.getDate() - 70);
      Object.keys(days).forEach(function (k) { if (k >= dayId(oldest)) keep[k] = days[k]; });
      MG.store.set('days', keep);
      var w = MG.activity.week(), info = MG.ALL_GAMES.filter(function (g) { return g.id === game; })[0];
      if (w.games.indexOf(game) < 0) w.games.push(game);
      if (stars === 3) w.shiny++;
      if (info && stars > 0) info.skills.forEach(function (k) { w.stars[k] = (w.stars[k] || 0) + stars; });
      MG.store.set('week', w);
    },
    /* Days in a row up to today (or up to yesterday, if today has no game yet). */
    streak: function () {
      var days = MG.activity.days(), d = new Date(), n = 0;
      if (!days[dayId(d)]) d.setDate(d.getDate() - 1);
      while (days[dayId(d)]) { n++; d.setDate(d.getDate() - 1); }
      return n;
    },
    /* Monday to Sunday of this week: [{ id, label, played, today, future }] */
    thisWeek: function () {
      var days = MG.activity.days(), start = weekStart(new Date()), today = dayId(new Date()), out = [];
      for (var i = 0; i < 7; i++) {
        var d = new Date(start);
        d.setDate(start.getDate() + i);
        var id = dayId(d);
        out.push({ id: id, label: 'MTWTFSS'[i], name: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i], played: !!days[id], today: id === today, future: id > today });
      }
      return out;
    },
    /* The challenge of this week, the same for everyone, from the skills this player can practise. */
    challenge: function () {
      var can = CHALLENGES.filter(function (c) { return !c.skill || MG.GAMES.some(function (g) { return g.skills.indexOf(c.skill) >= 0; }); });
      var weeks = Math.floor(weekStart(new Date()).getTime() / (7 * 864e5));
      var c = can[((weeks % can.length) + can.length) % can.length], w = MG.activity.week();
      var got = c.skill ? w.stars[c.skill] || 0 : c.kind === 'games' ? w.games.length : c.kind === 'shiny' ? w.shiny
        : MG.activity.thisWeek().filter(function (d) { return d.played; }).length;
      return { id: c.id, text: c.text, face: c.face, need: c.need, got: Math.min(got, c.need), done: got >= c.need, week: w.id };
    },
    CHALLENGES: CHALLENGES
  };
  var saveStars = MG.progress.save;
  MG.progress.save = function (game, level, stars) {
    var best = saveStars(game, level, stars);
    MG.activity.log(game, level, stars);
    return best;
  };

  /* ---------- Music badges ---------- */
  /* Stickers climb a ladder of music badges: the main page, the avatar and the certificates use them. */
  var RANKS = [
    { at: 0, face: '🌱', name: 'Music Seed' },
    { at: 1, face: '🌿', name: 'Music Sprout' },
    { at: 5, face: '🎵', name: 'Little Musician' },
    { at: 12, face: '🥁', name: 'Rhythm Buddy' },
    { at: 25, face: '🎸', name: 'Junior Rocker' },
    { at: 45, face: '🎤', name: 'Music Star' },
    { at: 70, face: '🏅', name: 'Super Star' },
    { at: 100, face: '👑', name: 'Music Legend' }
  ];
  MG.ranks = {
    list: RANKS,
    of: function (n) { var r = RANKS[0]; RANKS.forEach(function (x) { if (n >= x.at) r = x; }); return r; },
    /* Stickers won: levels with at least one star. */
    stickers: function () { var n = 0; MG.GAMES.forEach(function (g) { g.levels.forEach(function (l) { if (MG.progress.stars(g.id, l) > 0) n++; }); }); return n; }
  };

  /* ---------- Certificates ---------- */
  /* One for each music badge, and a champion certificate for each skill once half of its
     levels have a sticker. They are printed from certificate.html. */
  MG.certificates = function () {
    var got = 0, bySkill = {};
    MG.GAMES.forEach(function (g) {
      g.levels.forEach(function (l) {
        var on = MG.progress.stars(g.id, l) > 0;
        if (on) got++;
        g.skills.forEach(function (k) {
          var s = bySkill[k] = bySkill[k] || { levels: 0, got: 0 };
          s.levels++;
          if (on) s.got++;
        });
      });
    });
    var out = [];
    RANKS.slice(1).forEach(function (r) {
      out.push({ id: 'badge-' + r.at, face: r.face, title: r.name, kind: 'badge', earned: got >= r.at,
        why: 'for collecting ' + r.at + (r.at === 1 ? ' sticker' : ' stickers') + ' in the music games', need: r.at + (r.at === 1 ? ' sticker' : ' stickers'), got: got });
    });
    var FACES = { chords: '🎸', rhythm: '🥁', notes: '🎵', ear: '👂', instruments: '🎻', songs: '🎤', reading: '📖' };
    MG.SKILLS.forEach(function (k) {
      var s = bySkill[k[0]];
      if (!s || k[0] === 'all') return;
      var need = Math.ceil(s.levels / 2);
      out.push({ id: 'skill-' + k[0], face: FACES[k[0]] || '⭐', title: k[1] + ' Champion', kind: 'skill', earned: s.got >= need,
        why: 'for winning ' + need + ' levels in ' + k[1].toLowerCase() + ' games', need: need + ' ' + k[1].toLowerCase() + ' stickers', got: s.got });
    });
    return out;
  };

  /* ---------- What this player may open ---------- */
  /* On the game server, the admin chooses each player's games (MG.user.games; null means all).
     The others are left out everywhere: the main page, the sticker book and the guitar page.
     Opening one of their pages goes back to the main page. Free play pages have their own names. */
  MG.ALL_GAMES = MG.GAMES;
  /* A game with ages is only for those age groups (Groove Hero for teens and adults, for example). */
  MG.forAge = function (game) { return !game.ages || !MG.age || game.ages.indexOf(MG.age) >= 0; };
  MG.allowed = function (id) {
    var g = MG.ALL_GAMES.filter(function (x) { return x.id === id; })[0];
    return (!g || MG.forAge(g)) && (!MG.user || !MG.user.games || MG.user.games.indexOf(id) >= 0);
  };
  if (MG.ALL_GAMES.some(function (g) { return !MG.allowed(g.id); })) {
    MG.GAMES = MG.GAMES.filter(function (g) { return MG.allowed(g.id); });
    MG.PATH = MG.PATH.filter(function (step) { return MG.allowed(step.game); });
    var page = location.pathname.replace(/^.*\/music-games\//, '');
    var home = (MG.base || '') + 'index.html#not-open';
    var shut = MG.ALL_GAMES.filter(function (g) {
      return !MG.allowed(g.id) && g.href.indexOf('#') < 0 && (page === g.href || page === g.href.replace(/index\.html$/, ''));
    })[0];
    if (shut) location.replace(home);
    // The guitar games are parts of guitar.html, after the #.
    var guitarShut = function () {
      if (!/(^|\/)guitar\.html$/.test(page)) return;
      var id = location.hash.slice(1).split(/[?&]/)[0];
      var game = MG.ALL_GAMES.filter(function (g) { return g.href === 'guitar.html#' + id; })[0];
      if (game && !MG.allowed(game.id)) location.replace(home);
    };
    guitarShut();
    window.addEventListener('hashchange', guitarShut);
  }
})();
