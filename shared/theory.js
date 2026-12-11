/* Music theory for the games: note names, interval names, and chords and scales spelled
   correctly (E♭, G, B♭ for E-flat major, not D♯, G, A♯). Used by Frog Pond Pitch, Chord Chef
   and Sleepy or Party?. */
(function () {
  'use strict';
  var MG = (window.MG = window.MG || {});

  var LETTERS = 'CDEFGAB', NATURAL = [0, 2, 4, 5, 7, 9, 11];
  // For a note heard on its own: the usual name of each of the twelve notes.
  var PLAIN = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

  /* Semitones above the lower note: the interval's name and its number (third, fifth...). */
  var INTERVALS = [
    { semis: 0, degree: 1, name: 'unison' },
    { semis: 1, degree: 2, name: 'minor second' },
    { semis: 2, degree: 2, name: 'major second' },
    { semis: 3, degree: 3, name: 'minor third' },
    { semis: 4, degree: 3, name: 'major third' },
    { semis: 5, degree: 4, name: 'perfect fourth' },
    { semis: 6, degree: 4, name: 'tritone' },
    { semis: 7, degree: 5, name: 'perfect fifth' },
    { semis: 8, degree: 6, name: 'minor sixth' },
    { semis: 9, degree: 6, name: 'major sixth' },
    { semis: 10, degree: 7, name: 'minor seventh' },
    { semis: 11, degree: 7, name: 'major seventh' },
    { semis: 12, degree: 8, name: 'octave' }
  ];

  /* Chords: the steps above the root as [semitones, degree]. */
  var CHORDS = {
    major: { name: 'major', short: '', steps: [[0, 1], [4, 3], [7, 5]] },
    minor: { name: 'minor', short: 'm', steps: [[0, 1], [3, 3], [7, 5]] },
    dim: { name: 'diminished', short: 'dim', steps: [[0, 1], [3, 3], [6, 5]] },
    aug: { name: 'augmented', short: 'aug', steps: [[0, 1], [4, 3], [8, 5]] },
    sus2: { name: 'suspended second', short: 'sus2', steps: [[0, 1], [2, 2], [7, 5]] },
    sus4: { name: 'suspended fourth', short: 'sus4', steps: [[0, 1], [5, 4], [7, 5]] },
    maj7: { name: 'major seventh', short: 'maj7', steps: [[0, 1], [4, 3], [7, 5], [11, 7]] },
    dom7: { name: 'dominant seventh', short: '7', steps: [[0, 1], [4, 3], [7, 5], [10, 7]] },
    min7: { name: 'minor seventh', short: 'm7', steps: [[0, 1], [3, 3], [7, 5], [10, 7]] },
    half: { name: 'half-diminished seventh', short: 'm7♭5', steps: [[0, 1], [3, 3], [6, 5], [10, 7]] },
    add9: { name: 'added ninth', short: 'add9', steps: [[0, 1], [4, 3], [7, 5], [14, 9]] },
    dom9: { name: 'dominant ninth', short: '9', steps: [[0, 1], [4, 3], [7, 5], [10, 7], [14, 9]] },
    flat9: { name: 'seventh flat nine', short: '7♭9', steps: [[0, 1], [4, 3], [7, 5], [10, 7], [13, 9]] }
  };

  /* Scales and modes: the steps of each degree above the first note. */
  var SCALES = {
    major: { name: 'major scale', steps: [0, 2, 4, 5, 7, 9, 11] },
    minor: { name: 'natural minor scale', steps: [0, 2, 3, 5, 7, 8, 10] },
    harmonic: { name: 'harmonic minor scale', steps: [0, 2, 3, 5, 7, 8, 11] },
    dorian: { name: 'Dorian mode', steps: [0, 2, 3, 5, 7, 9, 10] },
    mixolydian: { name: 'Mixolydian mode', steps: [0, 2, 4, 5, 7, 9, 10] }
  };

  function pc(name) {
    var n = NATURAL[LETTERS.indexOf(name.charAt(0))];
    name.slice(1).split('').forEach(function (c) { n += c === '♯' ? 1 : c === '♭' ? -1 : 0; });
    return (n + 12) % 12;
  }
  /* The note a number of semitones above root, written as the given degree:
     spell('E♭', 4, 3) is 'G' (the third of E-flat major). */
  function spell(root, semis, degree) {
    var letter = (LETTERS.indexOf(root.charAt(0)) + degree - 1) % 7;
    var want = (pc(root) + semis) % 12;
    var diff = ((want - NATURAL[letter] + 18) % 12) - 6;
    var mark = diff > 0 ? new Array(diff + 1).join('♯') : new Array(-diff + 1).join('♭');
    return LETTERS.charAt(letter) + mark;
  }
  function interval(semis) {
    var s = Math.abs(semis);
    return INTERVALS.filter(function (i) { return i.semis === s; })[0] || { semis: s, degree: 0, name: s + ' semitones' };
  }

  MG.theory = {
    INTERVALS: INTERVALS, CHORDS: CHORDS, SCALES: SCALES, PLAIN: PLAIN,
    pc: pc,
    spell: spell,
    interval: interval,
    /* A note number's usual name, without the octave: 63 is 'E♭'. */
    name: function (midi) { return PLAIN[((midi % 12) + 12) % 12]; },
    /* "C up to G is a perfect fifth." */
    describe: function (a, b) {
      if (a === b) return 'Both notes were ' + PLAIN[a % 12] + '.';
      return PLAIN[a % 12] + (b > a ? ' up to ' : ' down to ') + PLAIN[b % 12] + ' is ' + (Math.abs(b - a) === 12 ? 'an' : 'a') + ' ' + interval(b - a).name + '.';
    },
    /* The notes of a chord, spelled: chord('E♭', 'dom7') is ['E♭', 'G', 'B♭', 'D♭']. */
    chordNotes: function (root, type) {
      return CHORDS[type].steps.map(function (s) { return spell(root, s[0], s[1]); });
    },
    chordName: function (root, type) { return root + ' ' + CHORDS[type].name; },
    chordSymbol: function (root, type) { return root + CHORDS[type].short; },
    /* The notes of a scale, spelled, from its first note. */
    scaleNotes: function (root, type) {
      return SCALES[type].steps.map(function (s, i) { return spell(root, s, i + 1); });
    }
  };
})();
