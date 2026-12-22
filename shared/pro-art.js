/* The picture steps and level pictures of the teen and adult games (320 x 190 drawings),
   drawn with the helpers of tutorials.js (MG.artKit). */
(function () {
  'use strict';
  var MG = window.MG, K = MG.artKit;
  if (!K) return;
  var g = K.g, anim = K.anim, rect = K.rect, line = K.line, circle = K.circle, words = K.words, button = K.button, hand = K.hand, emoji = K.emoji;
  var C = K.colors, WHITE = C.WHITE, GOLD = C.GOLD, MINT = C.MINT, CORAL = C.CORAL, VIOLET = C.VIOLET, INK = C.INK;
  var NIGHT = '#16112e', PANEL = '#241c48', DIM = '#4b4690', SKY = '#74c7ff';

  function stage(color) { return rect(0, 0, 320, 190, color || NIGHT); }

  /* Groove Hero: three lanes, notes falling to the line. notes: [lane, y] */
  function lanes(notes, lit) {
    var out = stage(), names = ['Kick', 'Snare', 'Hi-hat'], cols = [CORAL, SKY, GOLD];
    for (var i = 0; i < 3; i++) {
      out += rect(70 + i * 62, 10, 54, 170, i === lit ? '#2f2766' : PANEL, 8);
      out += words(97 + i * 62, 182, names[i], 11, WHITE);
    }
    out += line(64, 146, 256, 146, WHITE, 3);
    (notes || []).forEach(function (n) { out += rect(74 + n[0] * 62, n[1] - 8, 46, 16, cols[n[0]], 8, 'stroke="' + INK + '" stroke-width="2"'); });
    return out;
  }
  /* Genre Detective: a case file with a sound wave. */
  function caseFile(label, icon) {
    var out = stage('#1c1433') + rect(40, 30, 240, 130, '#f6ead2', 10) + rect(40, 30, 240, 26, '#c9a46a', 10);
    out += words(160, 49, 'CASE FILE', 14, INK);
    var wave = 'M60 110';
    for (var x = 0; x < 24; x++) wave += ' L' + (64 + x * 7) + ' ' + (110 + ((x * 37) % 11 - 5) * (x % 3 ? 3 : 1.5));
    out += '<path d="' + wave + '" stroke="' + VIOLET + '" stroke-width="3" fill="none"/>';
    out += words(160, 148, label || '?', 18, INK);
    return out + emoji(250, 104, icon || '🔍', 38);
  }
  /* BPM Challenge: a metronome and a number. */
  function metronome(bpm, word, swing) {
    var out = stage() + '<path d="M70 170 L100 40 L140 40 L170 170 Z" fill="#8a5a3c" stroke="' + INK + '" stroke-width="3"/>';
    out += anim(swing ? 't-pulse' : '', line(120, 160, 120 + (swing ? 24 : 0), 56, GOLD, 4) + circle(120 + (swing ? 18 : 0), 84, 8, GOLD));
    out += words(240, 100, String(bpm || '?'), 44, WHITE) + words(240, 124, 'BPM', 14, SKY);
    return out + (word ? words(240, 160, word, 18, GOLD) : '');
  }
  /* Mixer Desk: four channel strips. levels: 0 to 1; hot: a strip that is too loud. */
  function desk(levels, hot, pans) {
    var out = stage('#1b1d2b'), names = ['Drums', 'Bass', 'Keys', 'Lead'];
    for (var i = 0; i < 4; i++) {
      var x = 40 + i * 66;
      out += rect(x, 14, 50, 162, '#2b2e44', 8) + words(x + 25, 30, names[i], 11, WHITE);
      if (pans) out += circle(x + 25, 50, 10, '#3d4160', 'stroke="' + WHITE + '" stroke-width="2"') + line(x + 25, 50, x + 25 + pans[i] * 8, 42, GOLD, 3);
      out += rect(x + 22, 66, 6, 96, '#11131d', 3);
      var y = 158 - (levels[i] || 0) * 88;
      out += rect(x + 10, y - 7, 30, 14, i === hot ? CORAL : '#c8cbe0', 4, 'stroke="' + INK + '" stroke-width="2"');
    }
    return out;
  }
  /* Pentatonic Jam: frets 5 to 8 with the box; gold is the root A. */
  var BOX = [[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]]; // low E to high E
  function jamNeck(lit, blind, from) {
    from = from || 5;
    var out = stage('#2a1a12') + rect(20, 30, 290, 130, '#4a2417', 6);
    for (var f = 0; f <= 4; f++) out += line(30 + f * 70, 30, 30 + f * 70, 160, '#cfc2ae', 3) + (f < 4 ? words(65 + f * 70, 180, String(from + f), 12, WHITE) : '');
    for (var s = 0; s < 6; s++) out += line(20, 145 - s * 23, 310, 145 - s * 23, '#e8d3a8', 3 - s * 0.35);
    if (!blind) BOX.forEach(function (frets, s) {
      frets.forEach(function (fr) {
        var root = (s === 0 && fr === 5) || (s === 5 && fr === 5) || (s === 3 && fr === 7);
        out += circle(65 + (fr - from) * 70, 145 - s * 23, 9, root ? GOLD : MINT, 'stroke="' + INK + '" stroke-width="2"' + (lit && root ? ' class="t-pulse"' : ''));
      });
    });
    return out;
  }
  /* A treble staff with notes: [x, step from the bottom line (0 = E4)]. */
  function staff(notes, label) {
    var out = rect(0, 0, 320, 190, '#fbf6ea');
    for (var i = 0; i < 5; i++) out += line(20, 60 + i * 16, 300, 60 + i * 16, '#3a2a4a', 2);
    out += words(42, 118, '𝄞', 70, INK);
    (notes || []).forEach(function (n) {
      var y = 124 - n[1] * 8;
      out += '<ellipse cx="' + n[0] + '" cy="' + y + '" rx="9" ry="7" fill="' + (n[2] || INK) + '" transform="rotate(-20 ' + n[0] + ' ' + y + ')"/>' + line(n[0] + 8, y, n[0] + 8, y - 44, n[2] || INK, 2.4);
      if (n[1] < 0) out += line(n[0] - 14, 124 + 16, n[0] + 14, 124 + 16, INK, 2);
    });
    return out + (label ? words(160, 176, label, 16, INK) : '');
  }
  /* Harmonize It: bars with chords under them. */
  function harmonyArt(chords, clash) {
    var out = rect(0, 0, 320, 190, '#fbf6ea');
    for (var i = 0; i < 5; i++) out += line(14, 40 + i * 12, 306, 40 + i * 12, '#3a2a4a', 1.6);
    for (var b = 0; b <= 4; b++) out += line(14 + b * 73, 40, 14 + b * 73, 88, '#3a2a4a', 2);
    [[34, 2], [58, 3], [107, 4], [131, 3], [180, 5], [204, 4], [253, 2], [277, 1]].forEach(function (n, k) {
      out += '<ellipse cx="' + n[0] + '" cy="' + (88 - n[1] * 6) + '" rx="6" ry="4.6" fill="' + (clash === Math.floor(k / 2) ? CORAL : INK) + '"/>';
    });
    chords.forEach(function (c, k) {
      out += rect(22 + k * 73, 112, 58, 40, c === '?' ? '#e6dcf2' : ['#ffc46b', '#8ff0b0', '#ff9f80', '#c79bff'][k % 4], 10, 'stroke="' + INK + '" stroke-width="2"') + words(51 + k * 73, 139, c, 18, INK);
    });
    return out;
  }
  /* A longer neck (frets from..from+4) with dots: [string 0 = low E, fret, text, color]. */
  function longNeck(dots, from, capo) {
    from = from || 0;
    var out = stage('#2a1a12') + rect(10, 30, 300, 130, '#4a2417', 6);
    for (var f = 0; f <= 5; f++) out += line(20 + f * 58, 30, 20 + f * 58, 160, f === 0 && from === 0 ? '#f6ead2' : '#cfc2ae', f === 0 && from === 0 ? 7 : 3);
    for (var k = 1; k <= 5; k++) out += words(-9 + k * 58, 180, String(from + k), 12, WHITE);
    for (var s = 0; s < 6; s++) out += line(10, 145 - s * 23, 310, 145 - s * 23, '#e8d3a8', 3 - s * 0.35);
    if (capo) out += rect(20 + (capo - from) * 58 - 34, 24, 12, 142, '#20202a', 5, 'stroke="' + GOLD + '" stroke-width="2"');
    (dots || []).forEach(function (d) {
      out += circle(20 + (d[1] - from) * 58 - 29, 145 - d[0] * 23, 10, d[3] || MINT, 'stroke="' + INK + '" stroke-width="2"') + (d[2] ? words(20 + (d[1] - from) * 58 - 29, 150 - d[0] * 23, d[2], 12, INK) : '');
    });
    return out;
  }
  /* Tab: six lines and fret numbers [string 0 = low E, x, text]. */
  function tabArt(items, playhead) {
    var out = rect(0, 0, 320, 190, '#fbf6ea') + words(26, 72, 'T', 18, INK) + words(26, 96, 'A', 18, INK) + words(26, 120, 'B', 18, INK);
    for (var s = 0; s < 6; s++) out += line(40, 40 + s * 20, 300, 40 + s * 20, '#6b5a7a', 1.6);
    (items || []).forEach(function (n) {
      var y = 40 + (5 - n[0]) * 20;
      out += rect(n[1] - 9, y - 9, 18, 18, '#fbf6ea') + words(n[1], y + 6, n[2], 16, INK);
    });
    if (playhead) out += anim('t-move', line(playhead, 28, playhead, 152, CORAL, 3), '--dx:-120px');
    return out;
  }

  Object.assign(MG.TUTORIALS, {
    groove: [
      { text: 'Notes fall down three lanes: kick drum, snare and hi-hat.', art: function () { return lanes([[0, 60], [1, 100], [2, 30], [2, 120]], -1); } },
      { text: 'Hit the lane as a note crosses the line. Keys: F for kick, J for snare, K for hi-hat.', art: function () { return lanes([[1, 146]], 1) + hand(160, 160); } },
      { text: 'Perfect hits build a combo. Keep the groove going to the end!', art: function () { return lanes([[0, 146], [2, 90]], 0) + words(160, 100, 'PERFECT ×12', 22, GOLD); } }
    ],
    tempo: [
      { text: 'Tempo is the speed of the beat, counted in beats per minute (BPM).', art: function () { return metronome(120, '', true); } },
      { text: 'Tap along to measure it, guess it, or name it with its Italian word.', art: function () { return metronome(96, 'Andante', true) + hand(110, 150); } },
      { text: 'In the hardest level, the band stops. Can you keep the beat steady on your own?', art: function () { return metronome('', '🤫 keep going', true); } }
    ],
    genre: [
      { text: 'A groove plays. Every style has its own drums, bass and chords.', art: function () { return caseFile('Which style?', '🎧'); } },
      { text: 'Name the style: rock, reggae, funk, swing, bossa nova and more.', art: function () { return caseFile('Reggae?', '🔍'); } },
      { text: 'The answer explains the clue that gives the style away.', art: function () { return caseFile('Chords on 2 and 4', '💡'); } }
    ],
    mixer: [
      { text: 'You are the sound engineer. Each instrument has its own fader.', art: function () { return desk([0.6, 0.6, 0.6, 0.6]); } },
      { text: 'Hear what is wrong (too loud, on one side, too much bass) and fix it.', art: function () { return desk([0.6, 0.95, 0.6, 0.6], 1); } },
      { text: 'Headphones help: the pan knobs move a sound left or right.', art: function () { return desk([0.6, 0.6, 0.6, 0.6], -1, [0, 0, -1, 1]) + emoji(290, 180, '🎧', 22); } }
    ],
    jam: [
      { text: 'The minor pentatonic box: five notes that always fit the band. Gold is the home note, A.', art: function () { return jamNeck(true); } },
      { text: 'The band plays a short call. Answer with your own phrase of three notes or more.', art: function () { return jamNeck(false) + hand(135, 122); } },
      { text: 'End your phrase on a gold home note, and it will sound finished.', art: function () { return jamNeck(true) + words(160, 22, 'End on A', 16, GOLD); } }
    ],
    dictation: [
      { text: 'Listen to a short melody. The first note is given.', art: function () { return staff([[100, 1, CORAL]], 'Listen…'); } },
      { text: 'Choose each note’s name. They appear on the staff as you go.', art: function () { return staff([[100, 1, CORAL], [150, 2], [200, 3]]) + hand(250, 150); } },
      { text: 'Check, then hear your melody and the real one side by side.', art: function () { return staff([[100, 1], [150, 2], [200, 3, MINT], [250, 1, MINT]], '✓ Check'); } }
    ],
    harmony: [
      { text: 'A melody plays, four bars long. Choose one chord for each bar.', art: function () { return harmonyArt(['I', '?', '?', '?']); } },
      { text: 'A chord fits when the strong-beat notes of the bar belong to it.', art: function () { return harmonyArt(['I', 'IV', 'V', 'I']); } },
      { text: 'A clashing note turns red. Listen and try another chord.', art: function () { return harmonyArt(['I', 'V', 'V', 'I'], 1); } }
    ],
    caged: [
      { text: 'Every major chord has five shapes on the neck: C, A, G, E and D.', art: function () { return longNeck([[4, 3, 'R', GOLD], [3, 2], [1, 1], [2, 0.6]], 0); } },
      { text: 'The shapes follow each other up the neck, always in the order C A G E D.', art: function () { return longNeck([[4, 3, 'R', GOLD], [3, 5], [2, 5], [1, 5]], 2) + words(160, 20, 'C → A → G → E → D', 16, GOLD); } },
      { text: 'Find roots, name shapes and move them to any chord.', art: function () { return longNeck([[0, 8, 'R', GOLD], [5, 8, 'R', GOLD], [3, 10, 'R', GOLD]], 6); } }
    ],
    capo: [
      { text: 'A capo raises every string by one semitone for each fret.', art: function () { return longNeck([], 0, 2) + words(160, 20, 'Capo on fret 2', 16, GOLD); } },
      { text: 'G shapes with the capo on fret 2 sound in A.', art: function () { return longNeck([[0, 5, '', GOLD], [1, 4], [5, 5, '', GOLD]], 0, 2) + words(160, 20, 'G shape → A', 16, GOLD); } },
      { text: 'Work out where the capo goes, and move whole songs to a new key.', art: function () { return rect(0, 0, 320, 190, NIGHT) + words(160, 80, 'G  C  D  Em', 26, WHITE) + words(160, 120, '↓ +2', 18, GOLD) + words(160, 160, 'A  D  E  F♯m', 26, MINT); } }
    ],
    tab: [
      { text: 'Tab shows the six strings. The top line is the thin high E string.', art: function () { return tabArt([[0, 90, '3'], [1, 140, '2'], [2, 190, '0']]); } },
      { text: 'A number is the fret to press on that string. 0 means the open string.', art: function () { return tabArt([[5, 120, '0'], [4, 170, '1'], [3, 220, '3']]) + hand(170, 80); } },
      { text: 'Play the notes on the neck. Later, play them in time as the line moves.', art: function () { return tabArt([[1, 90, '3'], [1, 130, '5'], [2, 170, '2'], [2, 210, '5']], 210); } }
    ]
  });

  MG.addLevelArt({
    groove: {
      basic: function () { return lanes([[0, 40], [1, 90], [0, 140]], -1); },
      rock: function () { return lanes([[0, 30], [1, 70], [2, 50], [2, 110], [0, 140]], -1); },
      halftime: function () { return lanes([[0, 40], [2, 80], [1, 130]], 1); },
      disco: function () { return lanes([[0, 30], [0, 80], [0, 130], [2, 55], [2, 105]], 0); },
      funk: function () { return lanes([[0, 30], [1, 60], [2, 40], [2, 70], [2, 100], [0, 120], [2, 130]], 2); },
      shuffle: function () { return lanes([[0, 40], [2, 60], [2, 74], [1, 110], [2, 120]], -1); }
    },
    tempo: {
      faster: function () { return metronome('A or B?', 'Which is faster?', true); },
      tap: function () { return metronome(100, '👆 Tap along', true); },
      guess: function () { return metronome('60·90·120', '', true); },
      words: function () { return metronome(72, 'Adagio', true); },
      set: function () { return metronome(108, '🎚 Set it', false); },
      steady: function () { return metronome('', '🤫 Keep it steady', true); }
    },
    genre: {
      three: function () { return caseFile('Rock · Reggae · Waltz', '🔍'); },
      feel: function () { return caseFile('Swing or straight?', '🎷'); },
      dance: function () { return caseFile('Disco · Funk · Hip-hop', '🕺'); },
      latin: function () { return caseFile('Bossa nova', '🌴'); },
      all: function () { return caseFile('Ten styles', '🎧'); },
      clues: function () { return caseFile('What gives it away?', '💡'); }
    },
    mixer: {
      loud: function () { return desk([0.55, 0.55, 0.95, 0.55], 2); },
      fader: function () { return desk([0.55, 0.95, 0.55, 0.55], 1) + hand(150, 80); },
      side: function () { return desk([0.6, 0.6, 0.6, 0.6], -1, [0, 0, -1, 0]) + emoji(290, 180, '🎧', 22); },
      place: function () { return desk([0.6, 0.6, 0.6, 0.6], -1, [0, 0, -1, 1]); },
      tone: function () { return desk([0.6, 0.6, 0.6, 0.6]) + rect(110, 70, 100, 50, '#11131d', 10) + words(160, 102, 'BASS ▲ TREBLE', 13, GOLD); },
      match: function () { return desk([0.8, 0.5, 0.35, 0.7], -1) + words(160, 186, 'A ↔ B', 12, GOLD); }
    },
    jam: {
      root: function () { return jamNeck(true); },
      box: function () { return jamNeck(false); },
      answer: function () { return jamNeck(false) + words(160, 22, 'Call → answer', 16, GOLD); },
      rhythm: function () { return jamNeck(false) + words(160, 22, '♪ ♪ ♩ — copy the rhythm', 15, GOLD); },
      box2: function () { return jamNeck(false, false, 7) + words(160, 22, 'Box 2', 16, GOLD); },
      blind: function () { return jamNeck(false, true) + words(160, 100, '?', 40, GOLD); }
    },
    dictation: {
      steps: function () { return staff([[90, 0], [140, 1], [190, 2], [240, 1]]); },
      skips: function () { return staff([[90, 0], [140, 2], [190, 4], [240, 2]]); },
      five: function () { return staff([[80, 2], [125, 5], [170, 3], [215, 0], [260, 4]]); },
      rhythm: function () { return staff([[90, 2], [140, 2], [175, 2], [240, 2]], '♩ ♪♪ 𝅗𝅥'); },
      both: function () { return staff([[90, 0], [140, 4], [175, 3], [240, 1]], '♩ ♪♪ 𝅗𝅥'); },
      minor: function () { return staff([[90, -1], [140, 0], [190, 2], [240, 5]], 'A minor, G♯'); }
    },
    harmony: {
      two: function () { return harmonyArt(['I', 'V', 'V', 'I']); },
      three: function () { return harmonyArt(['I', 'IV', 'V', 'I']); },
      four: function () { return harmonyArt(['I', 'vi', 'IV', 'V']); },
      passing: function () { return harmonyArt(['I', 'IV', '?', 'I']); },
      keys: function () { return harmonyArt(['G', 'C', 'D', 'G']); },
      minor: function () { return harmonyArt(['Am', 'Dm', 'E', 'Am']); }
    },
    caged: {
      roots: function () { return longNeck([[4, 3, 'C', GOLD], [1, 1, 'C', GOLD], [2, 5, 'C', GOLD]], 0); },
      name: function () { return longNeck([[4, 3, 'R', GOLD], [3, 2], [1, 1]], 0) + words(160, 20, 'Which shape?', 16, GOLD); },
      order: function () { return rect(0, 0, 320, 190, NIGHT) + words(160, 104, 'C → A → G → E → D', 28, GOLD); },
      build: function () { return longNeck([[0, 3, 'R', GOLD], [1, 5], [2, 5], [3, 4], [4, 3], [5, 3]], 1); },
      move: function () { return longNeck([[3, 5, 'R', GOLD], [2, 7], [1, 7], [0, 7]], 3) + words(160, 20, 'D chord, A shape: fret?', 15, GOLD); },
      connect: function () { return longNeck([[4, 3, 'R', GOLD], [4, 3], [3, 5, 'R', GOLD], [5, 8, 'R', GOLD]], 2); }
    },
    capo: {
      steps: function () { return rect(0, 0, 320, 190, NIGHT) + words(160, 100, 'G → A = 2', 32, WHITE) + words(160, 140, 'semitones', 16, GOLD); },
      capo: function () { return longNeck([], 0, 2) + words(160, 20, 'G shapes + capo 2 = ?', 15, GOLD); },
      where: function () { return longNeck([], 0, 3) + words(160, 20, 'Song in B♭, G shapes', 15, GOLD); },
      shapes: function () { return longNeck([], 0, 2) + words(160, 20, 'Song in A, capo 2: shapes?', 15, GOLD); },
      transpose: function () { return rect(0, 0, 320, 190, NIGHT) + words(160, 80, 'G C D', 26, WHITE) + words(160, 140, 'A D E', 26, MINT); },
      ear: function () { return rect(0, 0, 320, 190, NIGHT) + emoji(110, 110, '🎧', 46) + words(210, 110, '+?', 36, GOLD); }
    },
    tab: {
      read: function () { return tabArt([[1, 160, '3']]); },
      line: function () { return tabArt([[2, 80, '0'], [2, 120, '2'], [3, 160, '0'], [3, 200, '2'], [4, 240, '1']]); },
      chords: function () { return tabArt([[0, 160, '3'], [1, 160, '2'], [2, 160, '0'], [3, 160, '0'], [4, 160, '0'], [5, 160, '3']]); },
      time: function () { return tabArt([[1, 90, '3'], [1, 140, '5'], [2, 190, '2'], [2, 240, '5']], 140); },
      tech: function () { return tabArt([[2, 90, '5h7'], [3, 160, '7/9'], [4, 230, '8b']]); },
      riff: function () { return tabArt([[0, 70, '0'], [0, 100, '3'], [0, 130, '5'], [0, 170, '0'], [0, 200, '3'], [0, 230, '6'], [0, 260, '5']]); }
    }
  });
})();
