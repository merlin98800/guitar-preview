/* The shared instrument library.
   level:  1 = familiar, 2 = wider, 3 = full library
   alike:  instruments in the same group look similar
   clip:   file names in assets/sounds/<id>/, played one after another
   step:   seconds between clip notes; ring: lets plucked notes overlap
   Picture credits are in assets/credits.js. */
(function () {
  'use strict';
  var MG = (window.MG = window.MG || {});

  function make(id, name, family, level, alike, clip, step, ring) {
    return { id: id, name: name, family: family, level: level, alike: alike, clip: clip.split(' '), step: step, ring: ring || 0 };
  }

  MG.INSTRUMENTS = [
    // Strings
    make('violin', 'Violin', 'strings', 1, 'violin', 'G4 B4 D5', 0.6),
    make('viola', 'Viola', 'strings', 2, 'violin', 'C4 E4 G4', 0.6),
    make('cello', 'Cello', 'strings', 1, 'cello', 'C3 E3 G3', 0.6),
    make('double-bass', 'Double bass', 'strings', 2, 'cello', 'E2 G2 B2', 0.6),
    make('harp', 'Harp', 'strings', 1, null, 'C4 E4 G4 C5', 0.3, 1.2),
    // Woodwinds
    make('piccolo', 'Piccolo', 'woodwinds', 3, 'flute', 'D6 Gb6 A6', 0.5),
    make('flute', 'Flute', 'woodwinds', 1, 'flute', 'G5 B5 D6', 0.5),
    make('oboe', 'Oboe', 'woodwinds', 2, 'reed', 'G4 B4 D5', 0.6),
    make('english-horn', 'English horn', 'woodwinds', 3, 'reed', 'G3 B3 D4', 0.6),
    make('clarinet', 'Clarinet', 'woodwinds', 2, 'reed', 'D4 Gb4 A4', 0.6),
    make('bassoon', 'Bassoon', 'woodwinds', 3, null, 'C3 E3 G3', 0.6),
    make('saxophone', 'Saxophone', 'woodwinds', 1, null, 'D4 Gb4 A4', 0.6),
    // Brass
    make('trumpet', 'Trumpet', 'brass', 1, null, 'C5 E5 G5', 0.5),
    make('french-horn', 'French horn', 'brass', 2, null, 'F3 A3 C4', 0.6),
    make('trombone', 'Trombone', 'brass', 2, null, 'Bb2 D3 F3', 0.6),
    make('tuba', 'Tuba', 'brass', 2, null, 'Bb1 D2 F2', 0.6),
    // Percussion
    make('timpani', 'Timpani', 'percussion', 2, null, 'G2 C3 G2', 0.5, 0.8),
    make('snare-drum', 'Snare drum', 'percussion', 2, 'drum', 'hit hit hit', 0.35),
    make('bass-drum', 'Bass drum', 'percussion', 3, 'drum', 'hit hit', 0.9),
    make('cymbals', 'Cymbals', 'percussion', 2, null, 'hit', 1),
    make('triangle', 'Triangle', 'percussion', 1, null, 'hit', 1),
    make('tambourine', 'Tambourine', 'percussion', 2, null, 'hit hit hit', 0.35),
    make('xylophone', 'Xylophone', 'percussion', 1, 'bars', 'C5 E5 G5 C6', 0.25, 0.5),
    make('glockenspiel', 'Glockenspiel', 'percussion', 3, 'bars', 'C6 E6 G6', 0.35, 1),
    make('tubular-bells', 'Tubular bells', 'percussion', 3, null, 'C5 E5 G4', 0.7, 1.4),
    // Keyboards
    make('piano', 'Piano', 'keyboards', 1, null, 'E4 G4 Bb4', 0.4, 0.8),
    make('keyboard', 'Electric keyboard', 'keyboards', 2, null, 'C4 E4 G4', 0.4, 0.8),
    // Guitars and rock band
    make('classical-guitar', 'Classical guitar', 'guitars', 2, 'guitar', 'E3 G3 Bb3 E4', 0.35, 1),
    make('acoustic-guitar', 'Acoustic guitar (steel strings)', 'guitars', 2, 'guitar', 'E3 B3 E4 G4', 0.35, 1),
    make('electric-guitar', 'Electric guitar', 'guitars', 1, 'e-guitar', 'E3 G3 A3 B3', 0.4),
    make('bass-guitar', 'Bass guitar', 'guitars', 2, 'e-guitar', 'E2 G2 A2', 0.45),
    make('drum-kit', 'Drum kit', 'percussion', 1, null, 'kick snare kick snare crash', 0.4)
  ];

  var byId = {};
  MG.INSTRUMENTS.forEach(function (i) { byId[i.id] = i; });

  MG.instrument = function (id) {
    if (!byId[id]) throw new Error('Unknown instrument: ' + id);
    return byId[id];
  };

  /* Pass alt for quizzes, where the name would give the answer away. */
  MG.picture = function (inst, alt) {
    var credit = (MG.IMAGE_CREDITS || {})[inst.id];
    return MG.el('img', {
      src: MG.base + 'assets/images/' + (credit ? credit.file : inst.id + '.jpg'),
      alt: alt === undefined ? inst.name : alt,
      draggable: 'false'
    });
  };
})();
