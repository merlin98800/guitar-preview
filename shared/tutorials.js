/* The picture steps that teach each game. Keep the words short: children read them.
   Each step is { text, art }, where art() returns a moving drawing (320 x 190).
   The moving parts use the t- classes in game.css. One loop lasts 3 seconds, and the
   hand taps 1.3 seconds in. Without animation, every picture still makes sense. */
(function () {
  'use strict';
  var MG = (window.MG = window.MG || {});

  var WHITE = '#fff3e6', SOFT = '#e6cfe0', CORAL = '#ff7a59', GOLD = '#ffc46b', VIOLET = '#b388ff',
    MINT = '#6ff0c0', INK = '#2a0e1c', RED = '#ff3b4e', LINE = '#5d3a68';
  var STRINGS = ['#ff5a4f', '#ff8a4c', '#ffc46b', '#8ff0b0', '#74c7ff', '#c79bff']; // low E to high E

  /* ---------- Drawing helpers ---------- */
  function g(x, y, inner) { return '<g transform="translate(' + x + ' ' + y + ')">' + inner + '</g>'; }
  function anim(cls, inner, style) { return '<g class="' + cls + '" style="' + (style || '') + '">' + inner + '</g>'; }
  function rect(x, y, w, h, fill, r, more) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '" fill="' + fill + '" ' + (more || '') + '/>';
  }
  function line(x1, y1, x2, y2, color, width) {
    return '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="' + color + '" stroke-width="' + width + '" stroke-linecap="round"/>';
  }
  function circle(x, y, r, fill, more) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '" ' + (more || '') + '/>'; }
  function words(x, y, text, size, fill, more) {
    return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" fill="' + fill + '" text-anchor="middle" font-weight="600" ' + (more || '') + '>' + text + '</text>';
  }
  function button(x, y, w, text, fill) {
    return g(x, y, rect(-w / 2, -19, w, 38, fill || CORAL, 19) + words(0, 6, text, 16, INK));
  }
  function picture(x, y, w, h, file) {
    return '<image href="' + MG.base + 'assets/images/' + file + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>';
  }
  /* A pointing hand whose fingertip is at x, y. */
  function hand(x, y, cls, style) {
    return g(x, y, anim(cls || 't-tap',
      '<path transform="scale(.74)" d="M0 -3c-5 0-8 3-8 8v27l-7-7c-6-5-13 2-9 8l16 23c4 6 8 8 15 8h10c10 0 16-7 16-16V33c0-6-8-7-10-2 0-7-9-8-11-2 0-6-6-7-4-2V5c0-5-3-8-8-8z" fill="#ffdcb8" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>', style));
  }
  function bead(x, y, text, color, hollow) {
    return circle(x, y, 11, hollow ? INK : color, 'stroke="' + color + '" stroke-width="3"') + words(x, y + 5, text, 14, hollow ? color : INK);
  }
  function star(x, y, size, on) {
    return words(x, y, '★', size, on ? GOLD : LINE);
  }

  /* ---------- The neck, as in the games: nut on the left, low E at the bottom ---------- */
  var TOP = 62, GAP = 22;
  function rowY(string) { return TOP + (5 - string) * GAP; }
  function fretX(fret) { return fret ? 72 + (fret - 0.5) * 76 : 44; }
  function neck() {
    var out = rect(66, TOP - 14, 254, GAP * 5 + 28, '#4a2417') + rect(0, TOP - 14, 66, GAP * 5 + 28, '#6d3417');
    for (var f = 1; f <= 3; f++) out += line(72 + f * 76, TOP - 13, 72 + f * 76, TOP + GAP * 5 + 13, '#cfc2ae', 3);
    out += rect(64, TOP - 14, 7, GAP * 5 + 28, '#f6ead2');
    for (var s = 0; s < 6; s++) out += line(0, rowY(s), 320, rowY(s), '#e8d3a8', 3.4 - s * 0.4);
    return out;
  }
  function dot(string, fret, text, hollow) { return bead(fretX(fret), rowY(string), text, STRINGS[string], hollow); }
  // A minor: string, fret, finger
  var AM = [[4, 1, 1], [2, 2, 2], [3, 2, 3]];
  function am(hollow) { return AM.map(function (n) { return dot(n[0], n[1], n[2], hollow); }).join(''); }
  /* A smaller neck with a button below it. */
  function neckAndButton(inner, text, width, fill) {
    return '<g transform="translate(32 -38) scale(.8)">' + neck() + inner + '</g>' + button(160, 136, width, text, fill) + hand(160 + width / 4, 138);
  }
  function mutedString() { return words(fretX(0), rowY(0) + 6, '✕', 18, '#ff8fbd'); }

  /* ---------- Play and learn games ---------- */
  function emoji(x, y, ch, size) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" text-anchor="middle">' + ch + '</text>'; }
  function pond() { return rect(0, 0, 320, 190, '#3fb3d9') + '<ellipse cx="60" cy="160" rx="50" ry="10" fill="none" stroke="#bfeaf7" stroke-width="3"/><ellipse cx="250" cy="30" rx="40" ry="8" fill="none" stroke="#bfeaf7" stroke-width="3"/>'; }
  function lily(x, y, w, label) {
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + (w * 0.55) + '" fill="#4fbf5c" stroke="' + INK + '" stroke-width="3"/>' +
      (label ? words(x, y + 6, label, 15, WHITE) : '');
  }
  function sky() {
    return rect(0, 0, 320, 190, '#c99ae6') + '<path d="M0 52H320" stroke="#fff" stroke-width="4" stroke-dasharray="12 9"/>';
  }
  function balloon(x, y, color, face, size) {
    var s = size || 1;
    return g(x, y, '<g transform="scale(' + s + ')">' + line(0, 26, 0, 60, INK, 2) +
      '<ellipse cx="0" cy="0" rx="22" ry="27" fill="' + color + '" stroke="' + INK + '" stroke-width="3"' + (face === '😏' ? ' stroke-dasharray="6 4"' : '') + '/>' +
      emoji(0, 9, face, 22) + '</g>');
  }
  function pot(x, y, foods, soup) {
    return g(x, y, rect(-70, 0, 140, 80, '#4b5a78', 14, 'stroke="' + INK + '" stroke-width="4"') +
      '<ellipse cx="0" cy="6" rx="62" ry="12" fill="' + (soup || '#ffb199') + '" stroke="' + INK + '" stroke-width="3"/>' +
      (foods || []).map(function (f, i) { return emoji(-40 + i * 40, 4, f, 30); }).join(''));
  }
  function ladderArt(y, letters, picked) {
    return letters.split('').map(function (ch, i) {
      var on = picked.indexOf(i) >= 0;
      return g(30 + i * 52, y, rect(-20, -20, 40, 40, on ? '#ffb199' : '#fff', 10, 'stroke="' + INK + '" stroke-width="3"') + words(0, 7, ch, 20, INK));
    }).join('');
  }
  var KID_STRINGS = [['E', '#ff5a4f'], ['A', '#ff8a4c'], ['D', '#ffc46b'], ['G', '#8ff0b0'], ['B', '#74c7ff'], ['e', '#c79bff']];
  function stringRows(list, x, y, lit) {
    return list.map(function (s, i) {
      var st = KID_STRINGS[s], yy = y + i * 26;
      return (lit === i ? anim('t-lit', rect(x - 6, yy - 12, 210, 24, st[1], 12)) : '') +
        line(x + 24, yy, x + 200, yy, st[1], 7 - i * 0.6) + circle(x + 10, yy, 11, st[1], 'stroke="' + INK + '" stroke-width="2.5"') + words(x + 10, yy + 5, st[0], 13, INK);
    }).join('');
  }
  function parrotArt(n) {
    var list = [[3, 4, 5], [2, 3, 4, 5], [0, 1, 2, 3, 4, 5]][n];
    return rect(0, 0, 320, 190, '#6fcf86') + rect(14, 120, 70, 10, '#8a5a2c', 5) + emoji(48, 116, '🦜', 64) +
      stringRows(list.slice().reverse(), 100, 95 - list.length * 12, 1);
  }
  function choicePair(a, b, x) {
    return [a, b].map(function (f, i) {
      return g((x || 0) + 40 + i * 130, 40, rect(0, 0, 110, 110, '#fff', 18, 'stroke="' + INK + '" stroke-width="3"') + emoji(55, 78, f, 58));
    }).join('');
  }
  function speakerArt(sizes) {
    return rect(0, 0, 320, 190, '#5c2560') + circle(160, 96, 52, '#ffb199', 'stroke="' + INK + '" stroke-width="4"') + circle(160, 96, 22, INK) +
      sizes.map(function (s, i) { return g(60 + i * 200, 70 - i * 10, anim('t-pulse', words(0, 0, '♪', s, i ? '#ffc8a9' : WHITE))); }).join('');
  }

  var EDGE = 'stroke="' + INK + '" stroke-width="3"';
  /* Tuning Turtle */
  function bench() { return rect(0, 0, 320, 190, '#c9ec9f'); }
  function headstock(x, y, label) {
    return g(x, y, rect(-50, -26, 100, 52, '#8a5226', 18, EDGE) + words(0, 10, label, 28, WHITE) +
      g(-58, -6, anim('t-pulse', circle(0, 0, 13, '#ffcf33', EDGE) + line(0, -7, 0, 7, INK, 3))));
  }
  function tunerArt(x, y, deg) {
    var r = deg * Math.PI / 180;
    return '<path d="M' + (x - 64) + ' ' + y + 'A64 64 0 0 1 ' + (x + 64) + ' ' + y + 'Z" fill="#fff" ' + EDGE + '/>' +
      words(x, y - 40, '✓', 18, '#1f9c66') + line(x, y, x + Math.sin(r) * 54, y - Math.cos(r) * 54, INK, 4);
  }
  /* Finger Spider: frets 1 to 4, each 60 wide. lit: frets with a numbered finger. */
  function fretRow(y, color, lit, spiderAt) {
    var out = rect(60, y - 22, 250, 44, '#4a2417') + rect(60, y - 22, 8, 44, '#f6ead2');
    for (var f = 1; f <= 4; f++) out += line(68 + f * 60, y - 22, 68 + f * 60, y + 22, '#cfc2ae', 4);
    out += line(60, y, 310, y, color, 5);
    (lit || []).forEach(function (n) { out += circle(38 + n * 60, y, 13, GOLD, 'stroke="' + INK + '" stroke-width="2.5"') + words(38 + n * 60, y + 6, n, 16, INK); });
    if (spiderAt) out += emoji(38 + spiderAt * 60, y + 11, '🕷️', 30);
    return out;
  }
  function fingerRow(y, asked) {
    return [1, 2, 3, 4].map(function (n, i) {
      return g(26 + i * 72, y, rect(0, 0, 60, 66, asked === n ? GOLD : '#ffdcb8', 22, EDGE) + words(30, 42, n, 30, INK));
    }).join('');
  }
  /* Owl's Music Tree: five branches, 24 apart, from y 40 to 136. */
  function branches() {
    var out = rect(0, 0, 320, 190, '#cdeeff');
    for (var i = 0; i < 5; i++) out += line(20, 40 + i * 24, 300, 40 + i * 24, '#8a5a2c', 5);
    return out;
  }
  function owlNote(x, y) {
    return g(x, y, '<ellipse rx="15" ry="11" fill="#9b6a3c" ' + EDGE + '/>' + circle(-5, -2, 4.5, '#fff') + circle(5, -2, 4.5, '#fff') +
      circle(-4, -2, 2, INK) + circle(6, -2, 2, INK) + '<path d="M-2 3L0 7L2 3Z" fill="#ffb02e"/>');
  }
  /* Snake Notes: n pieces, one for each beat. */
  function lawn() { return rect(0, 0, 320, 190, '#b6e8a0'); }
  function snakeArt(x, y, n, sleeping) {
    var color = sleeping ? '#a9b6c2' : '#3ddc97', out = '';
    for (var i = 0; i < n; i++) out += rect(x + i * 30, y - 14, 32, 28, color, 12, EDGE);
    var hx = x + n * 30 + 14;
    out += '<ellipse cx="' + hx + '" cy="' + y + '" rx="18" ry="16" fill="' + color + '" ' + EDGE + '/>';
    return out + (sleeping ? words(hx + 20, y - 18, 'z z', 16, INK) : circle(hx + 4, y - 4, 4.5, '#fff') + circle(hx + 5, y - 4, 2, INK));
  }
  /* Dino March */
  function field() { return rect(0, 0, 320, 190, '#ffe39a') + rect(0, 140, 320, 50, '#9bd770'); }
  function dinoRow(count, big) {
    var out = '', space = 280 / count;
    for (var i = 0; i < count; i++) {
      var x = 20 + space * (i + 0.5), first = i === 0 && big;
      out += emoji(x, 136, first ? '🦖' : '🦕', first ? 70 : 44) + circle(x, 164, 13, '#fff', 'stroke="' + INK + '" stroke-width="2"') + words(x, 169, i + 1, 15, INK);
    }
    return out;
  }

  /* ---------- Cards, notes and people ---------- */
  function cardBack(x, y) {
    return g(x, y, rect(0, 0, 74, 92, '#8a4722', 9, 'stroke="#e2a84f" stroke-width="2"') + circle(37, 46, 22, '#1c0a10', 'stroke="#f2d9a4" stroke-width="4" stroke-dasharray="1 7" stroke-linecap="round"'));
  }
  function cardFace(x, y, file, border) {
    return g(x, y, rect(0, 0, 74, 92, '#fff', 9, 'stroke="' + (border || '#fff') + '" stroke-width="4"') + picture(8, 9, 58, 74, file));
  }
  function player(x, file) { return g(x, 62, rect(0, 0, 64, 84, '#fff', 8) + picture(6, 7, 52, 70, file)); }
  function stage() { return rect(0, 0, 320, 190, '#35133d') + rect(0, 132, 320, 58, '#6d3417'); }
  var BAND = ['electric-guitar.jpg', 'bass-guitar.png', 'keyboard.jpg', 'drum-kit.jpg'];
  function band(skip) { return BAND.map(function (f, i) { return i === skip ? '' : player(14 + i * 76, f); }).join(''); }
  function gap(i) { return g(14 + i * 76, 62, rect(1, 1, 62, 82, '#1c0824', 8, 'stroke="' + GOLD + '" stroke-width="3" stroke-dasharray="7 6"') + words(32, 58, '?', 44, GOLD)); }

  function staff(x, y, w) {
    var out = rect(x, y, w, 78, '#fffaf2', 8);
    for (var i = 0; i < 5; i++) out += line(x + 10, y + 18 + i * 10, x + w - 10, y + 18 + i * 10, '#8d7a88', 1.2);
    return out;
  }
  function note(x, y, color) {
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="7" ry="5.2" transform="rotate(-18 ' + x + ' ' + y + ')" fill="' + (color || INK) + '"/>' + line(x + 6.4, y - 2, x + 6.4, y - 31, color || INK, 2);
  }
  function rest(x, y, size) {
    return '<path transform="translate(' + x + ' ' + y + ') scale(' + size + ')" d="M-4 -20L6 -7Q-2 0 7 12Q-6 7 -1 19Q-13 10 -3 6L-7 1Q1 -6 -4 -20Z" fill="' + INK + '"/>';
  }
  /* Arm and spark positions match the movements in Play the Rhythm. */
  function coach(x, y, kind, size) {
    var arms = kind === 'clap' ? 'M24 17L14 22L24 21M24 17L34 22L24 21' : 'M24 16L34 19L39 9M24 16L14 23L14 30';
    var at = kind === 'clap' ? [24, 21] : [39, 8];
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (size || 2.5) + ')" fill="none" stroke="' + WHITE + '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="24" cy="8" r="4.5" fill="' + WHITE + '"/><path d="M24 13V29' + arms + 'M24 29L18 44H14M24 29L30 44H34"/>' +
      '<g transform="translate(' + at + ')"><circle class="t-pulse" r="4" fill="' + CORAL + '" stroke="none"/></g></g>';
  }
  function drum(x, y) {
    return circle(x, y, 46, '#8a4722') + circle(x, y, 37, '#f4dcb2') + words(x, y + 6, 'Tap', 18, '#4a1d12');
  }

  /* ---------- Guitar picks in Strum Along: they fly from right to left ---------- */
  function ring() {
    var out = rect(0, 46, 320, 118, '#b9763f');
    out += circle(92, 105, 46, '#1c0a10') + circle(92, 105, 50, 'none', 'class="t-glow" stroke="' + GOLD + '" stroke-width="6"');
    for (var i = 0; i < 6; i++) out += line(0, 70 + i * 14, 320, 70 + i * 14, '#fff0cf', 3.2 - i * 0.35);
    return out;
  }
  function flyingPick(text, color) {
    return g(92, 105, anim('t-move', '<path d="M-20 0C-18 -10 0 -24 10 -24C24 -22 24 22 10 24C0 24 -18 10 -20 0Z" fill="' + color + '" stroke="' + INK + '" stroke-width="2"/>' + words(3, 8, text, 24, INK), '--dx:190px'));
  }

  /* ---------- Comets ---------- */
  function comet(x, y, name, cls, style) {
    return g(x, y, anim(cls || 't-move', '<path d="M-15 -8L0 -50L15 -8Z" fill="' + CORAL + '" opacity=".55"/>' + circle(0, 0, 18, '#ffe3bd', 'stroke="' + CORAL + '" stroke-width="3"') + words(0, 8, name, 22, INK), style || '--dy:-60px'));
  }
  /* A lower, smaller neck that leaves room for comets. */
  function lowNeck() { return '<g transform="translate(0 52) scale(1 .78)">' + neck() + '</g>'; }
  function lowY(string) { return 52 + rowY(string) * 0.78; }

  /* ---------- The steps ---------- */
  MG.TUTORIALS = {
    frog: [
      { text: 'Listen: the piano plays two notes, one after the other.', art: function () {
        return pond() + lily(70, 120, 46) + emoji(70, 112, '🐸', 46) + g(150, 70, anim('t-pulse', words(0, 0, '♪', 40, WHITE))) + g(200, 50, anim('t-pulse', words(0, 0, '♪', 40, GOLD), 'animation-delay:.5s'));
      } },
      { text: 'Did the second note go up? Tap the top lily pad. Down? Tap the bottom one.', art: function () {
        return pond() + lily(70, 100, 40) + emoji(70, 92, '🐸', 40) + lily(230, 46, 52, 'Higher ⬆') + lily(230, 148, 52, 'Lower ⬇') + hand(244, 56);
      } },
      { text: 'Right: the frog jumps! Wrong: splash! Listen again, then try the next one.', art: function () {
        return pond() + lily(70, 120, 40) + lily(230, 70, 52) + anim('t-on', emoji(230, 60, '🐸', 48)) + words(170, 40, '✨', 26, GOLD) + words(286, 40, '✨', 26, GOLD);
      } }
    ],
    balloons: [
      { text: 'Balloons float up to the dotted line, right on the beat.', art: function () {
        return sky() + anim('t-move', balloon(90, 70, '#ff5c8a', '😊'), '--dy:110px') + balloon(170, 150, '#4cc3ff', '😊') + balloon(250, 220, '#3ddc97', '😊');
      } },
      { text: 'Tap POP! when a happy balloon touches the line.', art: function () {
        return sky() + balloon(160, 52, '#ffcf33', '😊') + button(160, 150, 150, 'POP!', '#ff8fb3') + hand(186, 152);
      } },
      { text: 'Leave the sneaky balloons alone. They sneak in between the beats!', art: function () {
        return sky() + balloon(110, 60, '#7a6a8f', '😏') + words(110, 150, '✕ Leave it', 18, INK) + balloon(220, 60, '#ff5c8a', '😊') + words(220, 150, '✓ Pop it', 18, INK);
      } }
    ],
    chef: [
      { text: 'Each soup is a chord. Read the order: C major soup!', art: function () {
        return rect(0, 0, 320, 190, '#ffe6cf') + g(60, 40, rect(0, 0, 200, 100, '#fff', 14, 'stroke="' + INK + '" stroke-width="3"') +
          words(100, 34, 'Please cook', 16, '#6e4a78') + words(100, 74, 'C major soup', 26, '#b0367a'));
      } },
      { text: 'Tap three notes to put them in the pot. Take a letter, skip a letter: C, E, G.', art: function () {
        return rect(0, 0, 320, 190, '#ffe6cf') + ladderArt(60, 'CDEFG', [0, 2, 4]) + pot(160, 110, ['🍅', '🥦']) + hand(238, 72);
      } },
      { text: 'The right notes make a yummy soup and a lovely chord!', art: function () {
        return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 80, ['🍅', '🥦', '🍄']) + g(160, 50, anim('t-pulse', emoji(0, 0, '♨️', 34))) + words(160, 182, 'Yum!', 22, '#b0367a');
      } }
    ],
    parrot: [
      { text: 'The parrot plays some guitar strings. Watch and listen!', art: function () { return parrotArt(1); } },
      { text: 'Now tap the same strings in the same order.', art: function () {
        return rect(0, 0, 320, 190, '#6fcf86') + stringRows([5, 4, 3, 2], 60, 50, 2) + hand(200, 104);
      } },
      { text: 'Copy it right and the tune grows by one note. You have three hearts.', art: function () {
        return rect(0, 0, 320, 190, '#6fcf86') + emoji(80, 120, '🦜', 70) + words(210, 80, '❤️ ❤️ ❤️', 30, RED) + words(210, 130, '♪ ♪ ♪ +♪', 28, INK);
      } }
    ],
    mood: [
      { text: 'Listen to the music.', art: function () { return speakerArt([34, 46]); } },
      { text: 'Is it slow or fast? Tap the sleepy bear or the party monkey.', art: function () {
        return rect(0, 0, 320, 190, '#5c2560') + choicePair('🐻', '🐒') + hand(250, 110);
      } },
      { text: 'Harder levels ask: soft or loud? Happy or sad?', art: function () {
        return rect(0, 0, 320, 190, '#5c2560') + ['🐭', '🐘', '🌞', '🌧️'].map(function (f, i) {
          return g(16 + i * 76, 50, rect(0, 0, 64, 80, '#fff', 14, 'stroke="' + INK + '" stroke-width="3"') + emoji(32, 54, f, 38));
        }).join('');
      } }
    ],
    turtle: [
      { text: 'The turtle plays a note on its guitar. Listen!', art: function () {
        return bench() + emoji(90, 140, '🐢', 84) + g(190, 70, anim('t-pulse', words(0, 0, '♪', 44, INK))) + g(240, 50, anim('t-pulse', words(0, 0, '♫', 40, '#1f9c66'), 'animation-delay:.5s'));
      } },
      { text: 'Your string is out of tune. Tap Higher or Lower to turn the peg.', art: function () {
        return bench() + headstock(180, 60, 'G') + button(100, 150, 120, '⬇ Lower', '#fff') + button(230, 150, 120, '⬆ Higher', '#fff') + hand(250, 152);
      } },
      { text: 'When both notes sound the same, tap the big ✓ button!', art: function () {
        return bench() + emoji(70, 120, '🐢', 60) + words(200, 80, '♪ = ♪', 36, INK) + button(200, 150, 170, '✓ The same', MINT) + hand(250, 152);
      } }
    ],
    spider: [
      { text: 'Each finger has a number: 1 pointer, 2 middle, 3 ring, 4 pinky.', art: function () {
        return rect(0, 0, 320, 190, '#f9c3da') + fingerRow(40, 0) + words(160, 150, 'pointer · middle · ring · pinky', 16, INK);
      } },
      { text: 'Finger 1 goes on fret 1, finger 2 on fret 2. One finger for each fret!', art: function () {
        return rect(0, 0, 320, 190, '#f9c3da') + words(185, 50, 'One finger, one fret', 20, INK) + fretRow(110, '#c79bff', [1, 2, 3, 4]);
      } },
      { text: 'Tap the fret for the finger shown. Itsy the spider walks there!', art: function () {
        return rect(0, 0, 320, 190, '#f9c3da') + words(160, 50, 'Finger 3', 28, INK) + fretRow(120, '#c79bff', [], 3) + hand(218, 128);
      } }
    ],
    owl: [
      { text: 'The music staff is a tree with five branches. Notes sit on a branch or in a gap.', art: function () {
        return branches() + owlNote(110, 88) + owlNote(210, 76) + emoji(280, 30, '🦉', 30);
      } },
      { text: 'Is the owl on a branch (a line) or in a gap (a space)? Tap your answer.', art: function () {
        return branches() + owlNote(160, 64) + button(90, 168, 120, '🌿 Branch', '#fff') + button(230, 168, 120, '🍃 Gap', '#fff') + hand(106, 170);
      } },
      { text: 'Branches are E G B D F: Every Good Bird Does Fly. Gaps spell FACE!', art: function () {
        return branches() + ['E', 'G', 'B', 'D', 'F'].map(function (l, i) { return words(90, 46 + (4 - i) * 24, l, 18, INK); }).join('') +
          ['F', 'A', 'C', 'E'].map(function (l, i) { return words(220, 58 + (3 - i) * 24, l, 18, '#b0367a'); }).join('');
      } }
    ],
    snake: [
      { text: 'Listen: each snake is a note. Long snakes are long notes!', art: function () {
        return lawn() + snakeArt(30, 60, 1) + snakeArt(30, 130, 4) + g(250, 70, anim('t-pulse', words(0, 0, '♪', 40, INK)));
      } },
      { text: 'Hold the big button. Your snake grows one piece on every beat.', art: function () {
        return lawn() + anim('t-pulse', snakeArt(40, 60, 3)) + button(160, 150, 200, 'Hold to grow', MINT) + hand(200, 152);
      } },
      { text: 'Let go when it is as long as the card. A sleeping snake is a rest: wait!', art: function () {
        return lawn() + snakeArt(20, 80, 2) + snakeArt(170, 80, 2, true) + words(70, 150, 'Hold', 22, INK) + words(230, 150, 'Wait', 22, INK);
      } }
    ],
    dino: [
      { text: 'Music walks in steps called beats. Beat 1 is the biggest: STOMP!', art: function () {
        return field() + dinoRow(4, true) + g(60, 40, anim('t-pulse', words(0, 0, 'STOMP!', 24, INK)));
      } },
      { text: 'Tap STOMP only on beat 1. On the other beats, the dinos tiptoe.', art: function () {
        return field() + words(160, 50, 'ONE  two  three  four', 22, INK) + button(160, 100, 160, 'STOMP!', '#ffb347') + hand(190, 102);
      } },
      { text: 'A march counts 1 2 3 4. A waltz counts 1 2 3. Listen for the big beat!', art: function () {
        return field() + words(90, 60, 'March', 24, INK) + words(90, 100, '1 2 3 4', 28, '#b0367a') + words(230, 60, 'Waltz', 24, INK) + words(230, 100, '1 2 3', 28, '#b0367a');
      } }
    ],
    guitar: [
      { text: 'Choose a chord at the bottom. A chord is a group of notes played together.', art: function () {
        return ['Em', 'Am', 'C', 'G'].map(function (n, i) {
          return g(58 + i * 68, 88, circle(0, 0, 27, i === 1 ? GOLD : '#30143c', 'stroke="' + (i === 1 ? GOLD : SOFT) + '" stroke-width="2"') + words(0, 7, n, 19, i === 1 ? INK : WHITE));
        }).join('') + hand(126, 100);
      } },
      { text: 'Swipe across the strings to play it.', art: function () {
        return ring() + hand(92, 54, 't-swipe', '--dx:0px;--dy:96px');
      } },
      { text: 'Now choose a game and earn stars!', art: function () {
        return [0, 1, 2].map(function (i) {
          return g(60, 30 + i * 46, rect(0, 0, 200, 38, '#30143c', 10, 'stroke="' + LINE + '" stroke-width="2"') + circle(22, 19, 9, STRINGS[i * 2]) + rect(42, 15, 80, 8, SOFT, 4) + star(176, 27, 22, true));
        }).join('') + hand(170, 96);
      } }
    ],

    chords: [
      { text: 'Your left-hand fingers have numbers. Pointing finger is 1. Little finger is 4.', art: function () {
        var out = rect(112, 106, 92, 74, '#ffdcb8', 26);
        [[113, 62, 4], [136, 36, 3], [159, 26, 2], [182, 40, 1]].forEach(function (f) {
          out += rect(f[0], f[1], 21, 132 - f[1], '#ffdcb8', 10.5, 'stroke="' + INK + '" stroke-width="1.5"');
        });
        out += rect(113, 118, 90, 40, '#ffdcb8') + '<path d="M196 160L232 112" stroke="#ffdcb8" stroke-width="22" stroke-linecap="round"/>';
        [[123.5, 76, 4, 3], [146.5, 50, 3, 2], [169.5, 40, 2, 1], [192.5, 54, 1, 0]].forEach(function (f) {
          out += g(f[0], f[1], words(0, 5, f[2], 15, INK) + anim('t-lit', bead(0, 0, f[2], STRINGS[f[3] + 1]), 'animation-delay:' + (f[3] * 0.7 - 3) + 's'));
        });
        return out + words(58, 110, 'Left', 17, SOFT) + words(58, 130, 'hand', 17, SOFT);
      } },
      { text: 'See the circles? Tap each one to put a finger there.', art: function () {
        return words(160, 36, 'Am', 34, WHITE) + neck() + am(true) + g(0, 0, anim('t-on', dot(4, 1, 1))) + hand(fretX(1), rowY(4) + 4);
      } },
      { text: 'A string with an X stays quiet. Leave it alone!', art: function () {
        return words(160, 36, 'Am', 34, WHITE) + neck() + am() + g(fretX(0), rowY(0), '<circle class="t-pulse" r="16" fill="none" stroke="#ff8fbd" stroke-width="3"/>') + mutedString();
      } },
      { text: 'Press Strum to hear your chord. If a string turns red, fix it and try again.', art: function () {
        return neckAndButton(am() + mutedString(), 'Strum', 120);
      } },
      { text: 'A long bar means one finger holds many strings. Drag across them all.', art: function () {
        var x = fretX(1);
        return words(160, 36, 'F', 34, WHITE) + neck() +
          rect(x - 11, TOP - 11, 22, GAP * 5 + 22, GOLD, 11, 'opacity=".9"') + words(x, rowY(0) + 5, '1', 14, INK) +
          dot(3, 2, 2) + dot(1, 3, 3) + dot(2, 3, 4) + hand(x, rowY(0), 't-swipe', '--dx:0px;--dy:-' + GAP * 5 + 'px');
      } },
      { text: 'Then play a whole song! Follow the music sheet. Each strum plays the next note.', art: function () {
        return staff(20, 26, 280) + words(62, 20, 'Am', 16, GOLD) + [60, 55, 50, 55].map(function (y, i) {
          return note(62 + i * 62, y + 18) + anim('t-lit', note(62 + i * 62, y + 18, CORAL), 'animation-delay:' + (i * 0.7 - 3) + 's') +
            words(64 + i * 62, 122, 'ABCB'.charAt(i), 16, WHITE);
        }).join('') + button(160, 152, 110, 'Strum') + hand(186, 152);
      } }
    ],

    strum: [
      { text: 'Guitar picks fly to the glowing ring. Wait for each pick to get there.', art: function () {
        return ring() + flyingPick('↓', CORAL);
      } },
      { text: 'Arrow down: swipe down. Arrow up: swipe up.', art: function () {
        return ring() + flyingPick('↓', CORAL) + hand(92, 60, 't-swipe', '--dx:0px;--dy:84px') +
          g(226, 106, circle(-30, 0, 27, INK) + words(-30, 12, '↓', 36, CORAL) + circle(34, 0, 27, INK) + words(34, 12, '↑', 36, GOLD));
      } },
      { text: 'For an X, tap once and do not swipe. That makes a short, quiet sound.', art: function () {
        return ring() + flyingPick('✕', VIOLET) + hand(98, 112);
      } },
      { text: 'You can use these buttons too. The chords change for you!',
        note: 'On a keyboard: use the up and down arrows, and the space bar for X.', art: function () {
          return '<g transform="translate(0 -46)">' + ring() + flyingPick('↓', CORAL) + '</g>' +
            button(62, 142, 92, '↓ Down', CORAL) + button(160, 142, 92, '✕ Mute', VIOLET) + button(258, 142, 92, '↑ Up', GOLD) + hand(84, 142);
        } }
    ],

    comets: [
      { text: 'Each string has a name. From the bottom up, they are E, A, D, G, B and E.', art: function () {
        return neck() + ['E', 'A', 'D', 'G', 'B', 'E'].map(function (n, s) {
          return g(fretX(0), rowY(s), bead(0, 0, n, STRINGS[s], true) + anim('t-lit', bead(0, 0, n, STRINGS[s]), 'animation-delay:' + (s * 0.45 - 3) + 's'));
        }).join('');
      } },
      { text: 'A comet brings a note. Find that note and tap it before the comet lands.', art: function () {
        return lowNeck() + comet(220, 62, 'G') + bead(fretX(0), lowY(3), 'G', STRINGS[3], true) +
          anim('t-on', '<path d="M' + fretX(0) + ' ' + lowY(3) + 'L203 70" stroke="' + MINT + '" stroke-width="5" stroke-linecap="round"/>' + bead(fretX(0), lowY(3), 'G', STRINGS[3])) +
          hand(fretX(0) + 4, lowY(3) + 5);
      } },
      { text: 'No finger on the string? Tap its left end. To play a fret, tap between the lines.', art: function () {
        return neck() + rect(8, TOP - 12, 52, GAP * 5 + 24, MINT, 8, 'class="t-glow" opacity=".35"') + rect(fretX(1) - 34, TOP - 12, 68, GAP * 5 + 24, GOLD, 8, 'class="t-glow" opacity=".35"') +
          words(34, 36, 'No finger', 13, MINT) + words(fretX(1), 36, 'Fret 1', 14, GOLD) + words(fretX(2), 36, 'Fret 2', 14, SOFT) + words(fretX(3), 36, 'Fret 3', 14, SOFT);
      } },
      { text: 'Choose Easy, Medium or Hard. Catch 20 notes to win! You lose a light if a comet lands.', art: function () {
        return [0, 1, 2, 3, 4].map(function (i) {
          return circle(80 + i * 40, 70, 13, i < 4 ? GOLD : LINE) + (i === 4 ? g(240, 70, '<circle class="t-pulse" r="18" fill="none" stroke="' + RED + '" stroke-width="3"/>') : '');
        }).join('') + words(160, 142, '20 notes', 30, WHITE) + star(112, 178, 26, true) + star(160, 178, 26, true) + star(208, 178, 26, true);
      } }
    ],

    echo: (function () {
      var TUNE = [[3, 0], [3, 2], [4, 0]], NAMES = ['G', 'A', 'B'];
      function guides() {
        return [[3, 0], [3, 2], [4, 0], [4, 3], [5, 0], [5, 3]].map(function (p) { return dot(p[0], p[1], '', true); }).join('');
      }
      function tune() {
        return TUNE.map(function (p, i) {
          return g(0, 0, anim('t-lit', dot(p[0], p[1], NAMES[i]), 'animation-delay:' + (i * 0.8 - 3) + 's'));
        }).join('');
      }
      return [
        { text: 'Listen and watch. The guitar plays a short tune.', art: function () {
          return words(160, 36, 'Listen', 28, WHITE) + neck() + guides() + tune();
        } },
        { text: 'Your turn! Tap the same spots in the same order.', art: function () {
          return words(160, 36, 'Your turn', 28, MINT) + neck() + guides() + anim('t-on', dot(3, 0, 'G')) + hand(fretX(0), rowY(3) + 2);
        } },
        { text: 'Forgot the tune? Press “Hear it again”.', art: function () {
          return neckAndButton(guides(), 'Hear it again', 160, GOLD);
        } },
        { text: 'Each tune gets one note longer. You have three lives. Can you play all seven tunes?', art: function () {
          return [2, 3, 4].map(function (n, row) {
            var out = words(82, 52 + row * 34, 'Tune ' + (row + 1), 16, SOFT);
            for (var i = 0; i < n; i++) out += circle(140 + i * 30, 46 + row * 34, 10, STRINGS[i + 1]);
            return out;
          }).join('') + words(82, 166, 'Lives', 16, SOFT) + circle(140, 160, 10, RED) + circle(170, 160, 10, RED) + circle(200, 160, 10, RED);
        } }
      ];
    })(),

    rhythm: [
      { text: 'First, press Listen. Watch your coach and hear the beat.', art: function () {
        return coach(10, 30, 'clap') + staff(142, 20, 166) + note(176, 63) + note(212, 63, CORAL) + note(248, 63) + note(284, 63) + button(224, 138, 110, '1  Listen') + hand(238, 138);
      } },
      { text: 'Next, press Play Along. Stand up and move with your coach!', art: function () {
        return coach(6, 34, 'clap', 2.3) + coach(202, 34, 'snap', 2.3) + button(160, 98, 108, 'Play Along') + words(62, 172, 'Clap', 16, GOLD) + words(262, 172, 'Snap', 16, GOLD);
      } },
      { text: 'Then press Tap to Practice. After four clicks, tap the drum when each note starts.', art: function () {
        return staff(14, 46, 150) + note(48, 89, CORAL) + note(88, 89) + note(128, 89) + drum(242, 88) + hand(246, 92);
      } },
      { text: 'This sign is a rest. Do not tap. Count quietly in your head.', art: function () {
        return staff(30, 50, 260) + note(76, 93) + note(128, 93) + '<g transform="translate(182 88)"><circle class="t-pulse" r="27" fill="none" stroke="' + CORAL + '" stroke-width="3"/></g>' + rest(182, 88, 1) + note(236, 93) +
          words(182, 160, 'Shh…', 20, GOLD);
      } },
      { text: 'Finish three rhythms to win your stars. Each one adds a new movement!', art: function () {
        return ['clap', 'snap', 'clap'].map(function (kind, i) {
          return coach(18 + i * 100, 18, kind, 1.9) + circle(64 + i * 100, 146, 17, i < 2 ? MINT : LINE) + words(64 + i * 100, 152, i + 1, 17, i < 2 ? INK : WHITE);
        }).join('');
      } }
    ],

    memory: [
      { text: 'Tap two cards to turn them over.', art: function () {
        return cardBack(30, 46) + cardBack(123, 46) + cardBack(216, 46) + anim('t-on', cardFace(123, 46, 'violin.jpg')) + hand(162, 100);
      } },
      { text: 'Are they the same? You win the pair and hear the instrument play!', art: function () {
        return cardFace(60, 46, 'violin.jpg', '#2fbf85') + cardFace(186, 46, 'violin.jpg', '#2fbf85') +
          g(160, 104, '<g class="t-pulse">' + words(0, 0, '♪', 40, GOLD) + '</g>');
      } },
      { text: 'Are they different? They turn back over. Remember where they are!', art: function () {
        return cardBack(60, 46) + cardBack(186, 46) + anim('t-on', cardFace(60, 46, 'violin.jpg', '#e2542f') + cardFace(186, 46, 'trumpet.jpg', '#e2542f'));
      } },
      { text: 'Find every pair on three boards. Each board has more cards! Press Peek if you are stuck.', art: function () {
        return [0, 1, 2, 3].map(function (i) { return '<g transform="translate(' + (46 + i * 60) + ' 20) scale(.66)">' + cardBack(0, 0) + anim('t-on', cardFace(0, 0, ['violin.jpg', 'harp.jpg', 'saxophone.png', 'trumpet.jpg'][i])) + '</g>'; }).join('') +
          button(160, 132, 100, 'Peek', GOLD) + hand(172, 132);
      } }
    ],

    missing: [
      { text: 'Look at everyone on the stage. Remember them! Ready early? Press “I’m ready”.', art: function () {
        return stage() + band() + rect(0, 182, 320, 8, '#1c0a10') + rect(0, 182, 220, 8, GOLD);
      } },
      { text: 'The curtain closes. One instrument leaves!', art: function () {
        function half(x) {
          var out = rect(x, 0, 164, 190, '#a3202f');
          for (var i = 0; i < 6; i++) out += rect(x + 8 + i * 27, 0, 10, 190, '#7a1324');
          return out;
        }
        return stage() + band() + anim('t-on', stage() + band(1) + gap(1)) +
          anim('t-curtain', half(-148), '--open:-16px;--shut:146px') + anim('t-curtain', half(304), '--open:16px;--shut:-146px');
      } },
      { text: 'Who is missing? Tap the right answer, then hear it play.', art: function () {
        return '<g transform="translate(16 -34) scale(.9)">' + band(1) + gap(1) + '</g>' +
          ['cymbals.jpg', 'bass-guitar.png', 'oboe.jpg'].map(function (f, i) {
            return g(56 + i * 74, 110, rect(0, 0, 60, 64, '#fff', 8) + (i === 1 ? '<rect class="t-on" width="60" height="64" rx="8" fill="#d8fbe9" stroke="#2fbf85" stroke-width="5"/>' : '') + picture(8, 6, 44, 52, f));
          }).join('') + hand(162, 148);
      } },
      { text: 'Play eight rounds. More players join as you go. Can you remember them all?', art: function () {
        var out = '';
        [4, 5, 6, 7].forEach(function (n, row) {
          for (var i = 0; i < n; i++) out += circle(160 + (i - (n - 1) / 2) * 24, 24 + row * 21, 8, STRINGS[row + 1]);
        });
        return out + [0, 1, 2].map(function (i) { return star(100 + i * 60, 164, 56, true); }).join('');
      } }
    ],

    lyrics: [
      { text: 'Choose a song, then choose a level.', art: function () {
        return rect(50, 34, 220, 44, '#1c0a24', 10, 'stroke="' + SOFT + '" stroke-width="2"') + words(148, 62, 'Twinkle, Twinkle', 17, WHITE) + words(250, 62, '▾', 18, GOLD) +
          rect(50, 96, 220, 44, '#30143c', 10, 'stroke="' + CORAL + '" stroke-width="2"') + words(140, 124, 'Pick the word', 17, WHITE) + hand(224, 120);
      } },
      { text: 'One word is missing. Read the whole line to find it.', art: function () {
        return words(160, 56, 'Twinkle, twinkle,', 22, SOFT) + words(112, 110, 'little', 30, WHITE) +
          line(164, 114, 246, 114, CORAL, 4) + g(205, 100, '<g class="t-pulse">' + words(0, 6, '?', 30, GOLD) + '</g>');
      } },
      { text: 'Tap the word that fits. In the harder levels, you type it.', art: function () {
        return words(112, 62, 'little', 30, WHITE) + line(164, 66, 246, 66, CORAL, 4) + anim('t-on', words(205, 60, 'star', 30, GOLD)) +
          [['moon', 66], ['star', 160], ['light', 254]].map(function (t) {
            return g(t[1], 124, rect(-40, -21, 80, 42, t[0] === 'star' ? MINT : GOLD, 9) + words(0, 6, t[0], 17, INK));
          }).join('') + hand(170, 128);
      } },
      { text: 'Right the first time? You win 2 points! Use one more try or hint to win 1.', art: function () {
        return circle(106, 92, 46, MINT) + words(106, 110, '+2', 44, INK) + circle(220, 100, 32, GOLD) + words(220, 112, '+1', 30, INK);
      } }
    ],

    compose: [
      { text: 'Choose how long your note will last.', art: function () {
        return [['Half', 2], ['Quarter', 1], ['Eighth', '½']].map(function (d, i) {
          return g(22 + i * 96, 42, rect(0, 0, 84, 96, i === 1 ? GOLD : '#30143c', 10, 'stroke="' + (i === 1 ? GOLD : SOFT) + '" stroke-width="2"') +
            g(40, 46, '<g transform="scale(.9)">' + (i === 0
              ? '<ellipse rx="7" ry="5" transform="rotate(-18)" fill="none" stroke="' + WHITE + '" stroke-width="3"/>' + line(6.4, -2, 6.4, -31, WHITE, 2)
              : note(0, 0, i === 1 ? INK : WHITE) + (i === 2 ? '<path d="M6.4 -31q1 8 10 12" fill="none" stroke="' + WHITE + '" stroke-width="3"/>' : '')) + '</g>') +
            words(42, 70, d[0], 14, i === 1 ? INK : WHITE) + words(42, 87, d[1] + (d[1] === 2 ? ' beats' : ' beat'), 12, i === 1 ? INK : SOFT));
        }).join('') + hand(168, 108);
      } },
      { text: 'Tap a guitar fret or a piano key. You hear the note and see it written.', art: function () {
        var keys = '';
        for (var i = 0; i < 7; i++) keys += rect(48 + i * 32, 104, 31, 76, '#fff', 4);
        keys += anim('t-on', rect(144, 104, 31, 76, GOLD, 4));
        [0, 1, 3, 4, 5].forEach(function (k) { keys += rect(70 + k * 32, 104, 19, 44, '#130a11', 3); });
        return staff(48, 12, 224) + note(84, 60) + note(124, 55) + anim('t-on', note(164, 50, CORAL)) + keys + hand(160, 132);
      } },
      { text: 'Press Play to hear your song. Made a mistake? Press Undo.', art: function () {
        return staff(40, 20, 240) + [60, 55, 50, 45].map(function (y, i) {
          return note(80 + i * 50, y + 13) + anim('t-lit', note(80 + i * 50, y + 13, CORAL), 'animation-delay:' + (i * 0.6 - 3) + 's');
        }).join('') + button(112, 138, 90, 'Play') + button(216, 138, 90, 'Undo', SOFT) + hand(122, 138);
      } },
      { text: 'Finish the three song goals to win three stars. Then name your song and save it!', art: function () {
        return ['Fill one measure', 'Use 3 note lengths and a rest', 'Write 4 full measures'].map(function (t, i) {
          return star(34, 58 + i * 42, 30, true) + '<text x="60" y="' + (54 + i * 42) + '" font-size="17" font-weight="500" fill="' + WHITE + '">' + t + '</text>';
        }).join('');
      } }
    ]
  };

  /* ---------- Level cards: one still picture for each level ---------- */
  function chordCircles(names) {
    return names.map(function (n, i) {
      var x = 160 + (i - (names.length - 1) / 2) * 72;
      return circle(x, 95, 30, STRINGS[i + 1]) + words(x, 103, n, 22, INK);
    }).join('');
  }
  function picks(list) {
    var colors = { '↓': CORAL, '↑': GOLD, '✕': VIOLET };
    return ring() + list.map(function (t, i) { return g(i * 88, 0, flyingPick(t, colors[t])); }).join('');
  }
  function spots(list) { return list.map(function (p) { return dot(p[0], p[1], '', true); }).join(''); }

  /* Big notes. heads: [x, hollow, stem]. beams: how many lines join them. */
  function bigNotes(heads, beams, dotted) {
    var out = rect(24, 26, 272, 138, '#fffaf2', 12) + line(36, 118, 284, 118, '#c9bcc4', 2);
    heads.forEach(function (h) {
      out += '<ellipse cx="' + h[0] + '" cy="118" rx="17" ry="12" transform="rotate(-18 ' + h[0] + ' 118)" fill="' + (h[1] ? '#fffaf2' : INK) + '" stroke="' + INK + '" stroke-width="5"/>';
      if (h[2]) out += line(h[0] + 17, 112, h[0] + 17, 50, INK, 5);
      if (dotted) out += circle(h[0] + 34, 112, 5, INK);
    });
    for (var b = 0; b < (beams || 0); b++) out += line(heads[0][0] + 17, 52 + b * 15, heads[heads.length - 1][0] + 17, 52 + b * 15, INK, 9);
    return out;
  }
  function lineup(files, missing) {
    var size = files.length > 4 ? 46 : 64, space = 300 / files.length;
    return stage() + files.map(function (f, i) {
      var x = 10 + i * space + (space - size) / 2;
      return i === missing
        ? rect(x, 62, size, 84, '#1c0824', 8, 'stroke="' + GOLD + '" stroke-width="3" stroke-dasharray="7 6"') + words(x + size / 2, 118, '?', 40, GOLD)
        : rect(x, 62, size, 84, '#fff', 8) + picture(x + 4, 68, size - 8, 72, f);
    }).join('');
  }
  function nameCard(x, text) { return g(x, 46, rect(0, 0, 74, 92, '#fff', 9) + words(37, 52, text, 17, INK)); }
  function soundCard(x) {
    return g(x, 46, rect(0, 0, 74, 92, '#fff', 9) + '<path transform="translate(13 22) scale(2)" d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12" fill="none" stroke="#8a2f7f" stroke-width="1.8" stroke-linecap="round"/>');
  }
  function lyric(text) {
    return words(160, 62, 'Twinkle, twinkle,', 22, SOFT) + words(112, 122, 'little', 30, WHITE) + words(214, 120, text, 26, GOLD);
  }

  var BAND_2 = BAND.concat(['saxophone.png', 'piano.png']);
  var QUARTET = ['violin.jpg', 'violin.jpg', 'viola.jpg', 'cello.png'];
  var ORCHESTRA = ['flute.jpg', 'trumpet.jpg', 'cello.png', 'timpani.jpg', 'oboe.jpg'];

  var LEVEL_ART = {
    frog: {
      leaps: function () { return pond() + lily(60, 110, 36) + emoji(60, 102, '🐸', 36) + lily(250, 36, 40, '⬆') + lily(250, 160, 40, '⬇') + line(100, 96, 210, 44, WHITE, 3); },
      steps: function () { return pond() + lily(60, 100, 36) + emoji(60, 92, '🐸', 36) + lily(240, 70, 40, '⬆') + lily(240, 132, 40, '⬇') + line(100, 92, 200, 74, WHITE, 3); },
      same: function () { return pond() + lily(60, 100, 36) + emoji(60, 92, '🐸', 36) + lily(240, 40, 36, '⬆') + lily(250, 100, 36, '➡') + lily(240, 160, 36, '⬇'); }
    },
    balloons: {
      steady: function () { return sky() + [0, 1, 2, 3].map(function (i) { return balloon(55 + i * 70, 70 + i * 22, ['#ff5c8a', '#4cc3ff', '#3ddc97', '#ffcf33'][i], '😊'); }).join(''); },
      sneaky: function () { return sky() + balloon(70, 70, '#ff5c8a', '😊') + balloon(140, 110, '#7a6a8f', '😏') + balloon(210, 80, '#4cc3ff', '😊') + balloon(275, 120, '#7a6a8f', '😏'); },
      quick: function () { return sky() + [0, 1, 2, 3, 4, 5].map(function (i) { return balloon(36 + i * 50, 66 + (i % 3) * 30, ['#ff5c8a', '#4cc3ff', '#3ddc97', '#ffcf33', '#c79bff', '#ffb199'][i], '😊', 0.75); }).join('') + words(290, 30, '⚡', 26, GOLD); }
    },
    chef: {
      helper: function () { return rect(0, 0, 320, 190, '#ffe6cf') + ladderArt(40, 'CDEFG', [0]) + pot(160, 96, ['🍅']); },
      major: function () { return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 70, ['🍅', '🥦', '🍄']) + words(160, 176, 'Happy soup', 22, '#b0367a'); },
      minor: function () { return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 70, ['🍆', '🍅', '🥦'], '#a9b8ff') + words(160, 176, 'Happy and sad soups', 20, '#4b5a78'); }
    },
    parrot: {
      three: function () { return parrotArt(0); },
      four: function () { return parrotArt(1); },
      six: function () { return parrotArt(2); }
    },
    mood: {
      speed: function () { return rect(0, 0, 320, 190, '#5c2560') + choicePair('🐻', '🐒'); },
      volume: function () { return rect(0, 0, 320, 190, '#5c2560') + choicePair('🐭', '🐘'); },
      feeling: function () { return rect(0, 0, 320, 190, '#5c2560') + choicePair('🌞', '🌧️'); }
    },
    turtle: {
      arrow: function () { return bench() + tunerArt(200, 120, -35) + emoji(70, 140, '🐢', 64) + words(200, 170, '⬆ Higher', 20, INK); },
      ears: function () { return bench() + emoji(100, 130, '🐢', 70) + emoji(230, 125, '👂', 64); },
      close: function () { return bench() + words(130, 110, '♪', 64, INK) + words(190, 104, '♪', 64, '#1f9c66') + words(160, 170, 'Very close', 22, INK); }
    },
    spider: {
      two: function () { return rect(0, 0, 320, 190, '#f9c3da') + fretRow(110, '#c79bff', [1, 2]) + emoji(60, 56, '🕷️', 34); },
      four: function () { return rect(0, 0, 320, 190, '#f9c3da') + fretRow(95, '#c79bff', [1, 2, 3, 4]) + emoji(280, 40, '🕷️', 34); },
      across: function () { return rect(0, 0, 320, 190, '#f9c3da') + fretRow(68, '#c79bff', [], 2) + fretRow(130, '#74c7ff', [3]); }
    },
    owl: {
      lines: function () { return branches() + owlNote(160, 88) + words(260, 178, 'Line?', 18, INK); },
      names: function () { return branches() + owlNote(140, 112) + words(240, 124, 'G', 40, '#b0367a'); },
      ledger: function () { return branches() + line(128, 160, 192, 160, '#8a5a2c', 5) + owlNote(160, 160) + words(250, 176, 'C', 34, '#b0367a'); }
    },
    snake: {
      longshort: function () { return lawn() + snakeArt(30, 60, 1) + snakeArt(30, 130, 4); },
      three: function () { return lawn() + snakeArt(30, 40, 1) + snakeArt(30, 95, 2) + snakeArt(30, 150, 4); },
      rests: function () { return lawn() + snakeArt(30, 50, 2) + snakeArt(30, 100, 2, true) + snakeArt(30, 150, 1); }
    },
    dino: {
      march: function () { return field() + dinoRow(4, true); },
      waltz: function () { return field() + dinoRow(3, false); },
      'switch': function () { return field() + words(160, 80, '4 → 3', 52, INK) + emoji(70, 150, '🦖', 54) + emoji(250, 150, '🦕', 54); }
    },
    chords: {
      first: function () { return words(160, 36, 'Em', 34, WHITE) + neck() + dot(1, 2, 2) + dot(2, 2, 3); },
      open: function () { return chordCircles(['C', 'G', 'D', 'Am']); },
      barre: function () { return words(160, 36, 'F', 34, WHITE) + neck() + rect(fretX(1) - 11, TOP - 11, 22, GAP * 5 + 22, GOLD, 11) + dot(3, 2, 2) + dot(1, 3, 3) + dot(2, 3, 4); },
      speed: function () { return rect(148, 14, 24, 20, GOLD, 4) + circle(160, 104, 70, GOLD) + circle(160, 104, 58, INK) + words(160, 122, '60', 52, WHITE); }
    },
    strum: {
      'first-light': function () { return picks(['↓', '↓']); },
      'cedar-road': function () { return picks(['↓', '↓', '↑']); },
      'night-train': function () { return picks(['↓', '✕', '↑']); }
    },
    comets: {
      open: function () { return lowNeck() + comet(90, 64, 'E') + comet(176, 78, 'A') + comet(252, 60, 'D'); },
      first: function () { return lowNeck() + comet(116, 70, 'C') + comet(218, 62, 'F'); },
      sharp: function () { return lowNeck() + comet(116, 62, 'F♯') + comet(218, 72, 'C♯'); },
      read: function () { return circle(160, 95, 78, '#ffe3bd', 'stroke="' + CORAL + '" stroke-width="5"') + [0, 1, 2, 3, 4].map(function (i) { return line(108, 71 + i * 13, 212, 71 + i * 13, INK, 2); }).join('') + '<g transform="translate(160 97) scale(1.5)">' + note(0, 0) + '</g>'; }
    },
    echo: {
      gentle: function () { return neck() + spots([[3, 0], [3, 2], [4, 0], [4, 3], [5, 0], [5, 3]]) + dot(4, 0, 'B'); },
      all: function () { return neck() + spots([[0, 0], [0, 3], [1, 0], [1, 2], [2, 0], [2, 2], [3, 0], [3, 2], [4, 0], [4, 3], [5, 0], [5, 3]]) + dot(1, 2, 'B'); },
      ear: function () { return words(190, 42, '♪', 38, GOLD) + neck() + dot(3, 0, 'G') + [[4, 1], [3, 2], [5, 3]].map(function (p) { return words(fretX(p[1]), rowY(p[0]) + 12, '?', 34, GOLD); }).join(''); }
    },
    rhythm: {
      s1: function () { return bigNotes([[160, 1, 0]]); },
      s2: function () { return bigNotes([[104, 1, 1], [200, 1, 1]]); },
      s3: function () { return bigNotes([[66, 0, 1], [122, 0, 1], [178, 0, 1], [234, 0, 1]]); },
      s4: function () { return bigNotes([[84, 0, 1], [220, 0, 1]]) + rest(160, 90, 2); },
      s5: function () { return bigNotes([[106, 0, 1], [196, 0, 1]], 1); },
      s6: function () { return bigNotes([[66, 0, 1], [122, 0, 1], [178, 0, 1], [234, 0, 1]], 2); },
      s7a: function () { return bigNotes([[150, 1, 1]], 0, true); },
      s7b: function () { return bigNotes([[150, 0, 1]], 0, true); }
    },
    memory: {
      easy: function () { return cardFace(30, 46, 'piano.png') + cardBack(123, 46) + cardFace(216, 46, 'piano.png'); },
      intermediate: function () { return cardFace(30, 46, 'trumpet.jpg') + cardFace(123, 46, 'harp.jpg') + cardBack(216, 46); },
      difficult: function () { return cardFace(74, 46, 'harp.jpg') + nameCard(172, 'Harp'); },
      advanced: function () { return cardFace(30, 46, 'violin.jpg') + words(160, 112, '?', 50, GOLD) + cardFace(216, 46, 'viola.jpg'); },
      mastery: function () { return soundCard(74) + cardFace(172, 46, 'saxophone.png'); }
    },
    missing: {
      'rock-easy': function () { return lineup(BAND, 1); },
      'rock-hard': function () { return lineup(BAND_2, 3); },
      'quartet-easy': function () { return lineup(QUARTET, 3); },
      'quartet-hard': function () { return lineup(QUARTET.concat(['double-bass.jpg', 'harp.jpg']), 2); },
      'orchestra-easy': function () { return lineup(ORCHESTRA, 1); },
      'orchestra-hard': function () { return lineup(ORCHESTRA.concat(['tuba.png', 'clarinet.jpg']), 4); }
    },
    lyrics: {
      choose: function () { return lyric('star') + [66, 160, 254].map(function (x) { return rect(x - 36, 146, 72, 26, GOLD, 8); }).join(''); },
      hint: function () { return lyric('s _ _ _'); },
      type: function () { return lyric('_ _ _ _'); }
    },
    compose: {
      guitar: function () { return staff(60, 8, 200) + note(100, 56) + note(150, 46) + note(200, 51) + '<g transform="translate(0 62) scale(1 .68)">' + neck() + '</g>'; },
      piano: function () {
        var out = staff(60, 8, 200) + note(100, 56) + note(150, 46) + note(200, 51), i;
        for (i = 0; i < 9; i++) out += rect(16 + i * 32, 100, 31, 84, i === 4 ? GOLD : '#fff', 4);
        [0, 1, 3, 4, 5, 7].forEach(function (k) { out += rect(38 + k * 32, 100, 19, 48, '#130a11', 3); });
        return out;
      }
    }
  };

  MG.levelArt = function (game, level) {
    var draw = (LEVEL_ART[game] || {})[level];
    return '<svg viewBox="0 0 320 190">' + (draw ? draw() : '') + '</svg>';
  };
})();
