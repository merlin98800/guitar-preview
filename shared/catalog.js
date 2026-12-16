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
      about: 'Draw a line and hear it sing!', levels: ['paint', 'updown', 'shapes', 'steps', 'draw', 'master'] },

    // Guitar games, on the 3D guitar
    { id: 'chords', color: 'coral', group: 'guitar', name: 'Chord Builder', href: 'guitar.html#chords', skills: ['chords'],
      about: 'Build chords, then play a whole song with them.', levels: ['first', 'more', 'open', 'speed', 'barre', 'master'] },
    { id: 'strum', color: 'sun', group: 'guitar', name: 'Strum Along', href: 'guitar.html#strum', skills: ['rhythm', 'chords'],
      about: 'Strum in time with the band!', levels: ['first-light', 'sunny-steps', 'cedar-road', 'harbour-lights', 'night-train', 'desert-wind'] },
    { id: 'comets', color: 'sky', group: 'guitar', name: 'Note Comets', href: 'guitar.html#comets', skills: ['notes'],
      about: 'Find each note on the neck before its comet lands.', levels: ['open', 'first', 'far', 'sharp', 'read', 'read-far'] },
    { id: 'echo', color: 'grape', group: 'guitar', name: 'Echo Me', href: 'guitar.html#echo', skills: ['ear', 'notes'],
      about: 'Listen to a melody, then play it back.', levels: ['gentle', 'middle', 'all', 'peek', 'ear', 'ear-all'] },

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
      about: 'Fly around the world and hear its instruments!', levels: ['tour1', 'tour2', 'which', 'where', 'how', 'world'] }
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
    painter: { easy: ['paint', 'updown'], medium: ['shapes', 'steps'], hard: ['draw', 'master'] },
    train: { easy: ['two', 'three'], medium: ['four', 'rondo'], hard: ['song', 'variation'] },
    safari: { easy: ['loud-soft', 'grow'], medium: ['long-short', 'hear'], hard: ['speed', 'clefs'] },
    passport: { easy: ['tour1', 'tour2'], medium: ['which', 'where'], hard: ['how', 'world'] }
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
        text: 'The top number of a time signature is how many counts a bar has; the bottom number is the note that gets one count. 3/4 is a waltz. In 6/8 and 12/8 the eighth notes are felt in groups of three.' }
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
        text: 'Copying short tunes trains your memory and your ear together. Sing the tune quietly first, then find it on the strings.' }
    ] },
    { id: 'harmony', title: 'Harmony', lessons: [
      { id: 'sevenths', title: 'Seventh chords', practice: [['chef', 'sevenths'], ['frog', 'sevenths']],
        text: 'Stack one more third on a triad and you get a seventh chord. The dominant seventh (1 3 5 ♭7) wants to move home; the major seventh (1 3 5 7) sounds soft and jazzy. The diminished seventh stacks three minor thirds.' },
      { id: 'extended', title: 'Ninths, elevenths and thirteenths', practice: [['chef', 'ninths'], ['chef', 'extended']],
        text: 'Keep stacking thirds above a seventh chord and you reach the ninth, the eleventh and the thirteenth. In a thirteenth chord the eleventh is usually left out, because it clashes with the third.' },
      { id: 'altered', title: 'Altered dominants', practice: [['frog', 'altered'], ['chef', 'altered']],
        text: 'An altered dominant bends the fifth or the ninth of a dominant seventh by a semitone: 7♭5, 7♯5, 7♭9 and 7♯9. In C7♯9 the raised ninth is D♯, which clashes with the E for a bluesy bite.' }
    ] },
    { id: 'scales', title: 'Scales and modes', lessons: [
      { id: 'scales', title: 'Major and minor scales', practice: [['mood', 'scales'], ['mood', 'harmonic']],
        text: 'The major scale goes whole, whole, half, whole, whole, whole, half. The natural minor lowers the third, sixth and seventh. The harmonic minor raises the seventh again (F, G♯, A in A minor), for a strong pull home.' },
      { id: 'modes', title: 'Modes', practice: [['mood', 'modes']],
        text: 'A mode uses the notes of a scale from a different starting note. Dorian is a minor scale with a bright, major sixth: the sound of many funk and folk songs.' }
    ] },
    { id: 'reading', title: 'Reading and writing music', lessons: [
      { id: 'reading', title: 'Reading notes', practice: [['owl', 'low'], ['comets', 'read']],
        text: 'Guitar music is written on the treble staff, one octave higher than it sounds. Learn the lines (E G B D F) and the spaces (F A C E).' },
      { id: 'songwriting', title: 'Write your own song', practice: [['compose', 'guitar']],
        text: 'A melody that moves mostly by step, with a few leaps, is easy to sing. Start and end on the home note, and repeat your best idea.' }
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
  /* ---------- What this player may open ---------- */
  /* On the game server, the admin chooses each player's games (MG.user.games; null means all).
     The others are left out everywhere: the main page, the sticker book and the guitar page.
     Opening one of their pages goes back to the main page. Free play pages have their own names. */
  MG.ALL_GAMES = MG.GAMES;
  MG.allowed = function (id) { return !MG.user || !MG.user.games || MG.user.games.indexOf(id) >= 0; };
  if (MG.user && MG.user.games) {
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
