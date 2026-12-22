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
      '<g transform="translate(0 3) scale(.38)">' + MG.faceArt(face === '🤫' ? 'sleepy' : 'happy', face === '🤫' ? '#fff3e6' : null) + '</g></g>');
  }
  function pot(x, y, foods, soup) {
    return g(x, y, rect(-70, 0, 140, 80, '#4b5a78', 14, 'stroke="' + INK + '" stroke-width="4"') +
      '<ellipse cx="0" cy="6" rx="62" ry="12" fill="' + (soup || '#ffb199') + '" stroke="' + INK + '" stroke-width="3"/>' +
      (foods || []).map(function (f, i, all) {
        var step = all.length > 3 ? 120 / (all.length - 1) : 40;
        return emoji(-step * (all.length - 1) / 2 + i * step, 4, f, all.length > 4 ? 24 : 30);
      }).join(''));
  }
  function ladderArt(y, letters, picked) {
    return letters.split('').map(function (ch, i) {
      var on = picked.indexOf(i) >= 0;
      return g(30 + i * 52, y, rect(-20, -20, 40, 40, on ? '#ffb199' : '#fff', 10, 'stroke="' + INK + '" stroke-width="3"') + words(0, 7, ch, 20, INK));
    }).join('');
  }
  var KID_STRINGS = [['E', '#ff5a4f'], ['A', '#ff8a4c'], ['D', '#ffc46b'], ['G', '#8ff0b0'], ['B', '#74c7ff'], ['e', '#c79bff']];
  /* A small fretboard: the strings (low E is 0), frets 0 to cols, and one lit place [string, fret]. */
  function fretboard(x, y, w, list, cols, lit) {
    var rows = list.slice().reverse(), gap = rows.length > 3 ? 17 : 26, h = rows.length * gap + 6;
    var open = 34, cell = (w - open) / cols, out = rect(x, y, w, h, '#6b3a1f', 8, EDGE) + rect(x + open - 6, y, 6, h, '#fff6e6');
    for (var f = 1; f <= cols; f++) out += line(x + open + f * cell, y, x + open + f * cell, y + h, '#d9d2c5', 3);
    [3, 5].forEach(function (f) { if (f <= cols) out += circle(x + open + (f - 0.5) * cell, y + h / 2, 5, '#f4e3c3'); });
    rows.forEach(function (s, i) {
      var st = KID_STRINGS[s], yy = y + 6 + i * gap + gap / 2 - 3;
      out += line(x + 4, yy, x + w - 2, yy, '#f2e4c4', 2 + (5 - s) * 0.3) + circle(x - 14, yy, 10, st[1], 'stroke="' + INK + '" stroke-width="2.5"') + words(x - 14, yy + 5, st[0], 12, INK);
      if (lit && lit[0] === s) {
        var cx = lit[1] ? x + open + (lit[1] - 0.5) * cell : x + open / 2 - 3;
        out += anim('t-pulse', circle(cx, yy, 10, st[1], 'stroke="' + INK + '" stroke-width="3"'));
      }
    });
    return out;
  }
  function parrotArt(list, cols, lit) {
    return rect(0, 0, 320, 190, '#6fcf86') + rect(10, 132, 64, 10, '#8a5a2c', 5) + emoji(42, 128, '🦜', 58) +
      fretboard(112, list.length > 3 ? 44 : 56, 198, list, cols || 3, lit);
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
  /* Owl's Night Catch: five lines, 18 apart, from y 40 to 112. */
  function nightStaff() {
    var out = rect(0, 0, 320, 190, '#1f2462') + circle(290, 26, 14, '#fff4c2');
    for (var i = 0; i < 5; i++) out += line(56, 40 + i * 18, 316, 40 + i * 18, '#cfd6ff', 3);
    return out + rect(0, 0, 56, 190, '#6b4424') + emoji(28, 92, '🦉', 40);
  }
  function firefly(x, y, glow) {
    return g(x, y, (glow ? circle(0, 0, 20, '#fff27a55') : '') + '<ellipse rx="13" ry="9" fill="#ffe14d" ' + EDGE + ' transform="rotate(-18)"/>' +
      '<ellipse cx="2" cy="-14" rx="9" ry="6" fill="#ffffffb0"/>');
  }
  function letterRow(y, letters, lit) {
    var w = 300 / letters.length;
    return letters.split('').map(function (l, i) {
      return g(10 + i * w, y, rect(2, 0, w - 4, 40, l === lit ? GOLD : '#fff', 12, EDGE) + words(w / 2, 28, l, 22, INK));
    }).join('');
  }
  /* Rhythm Snake */
  function grass() {
    var out = rect(0, 0, 320, 190, '#b7ec90');
    for (var y = 0; y < 190; y += 32) for (var x = (y / 32) % 2 ? 32 : 0; x < 320; x += 64) out += rect(x, y, 32, 32, '#a6e37f');
    return out;
  }
  function snakeArt(x, y, colors) {
    var out = '';
    colors.forEach(function (c, i) { out += rect(x - (i + 1) * 30, y - 13, 28, 26, c, 9, EDGE); });
    return out + rect(x, y - 15, 32, 30, '#2fbf71', 11, EDGE) + circle(x + 20, y - 6, 4.5, '#fff') + circle(x + 21, y - 6, 2, INK);
  }
  /* A time signature, like 6 over 8, on a white card */
  function timeSig(x, y, top, bottom) {
    return g(x, y, rect(-30, -34, 60, 100, '#fff', 12, EDGE) + words(0, 6, top, 36, INK, 'font-family="Fredoka, sans-serif"') + words(0, 52, bottom, 36, INK, 'font-family="Fredoka, sans-serif"'));
  }
  function noteIcon(x, y, kind) {
    var head = function (hx, open) { return '<ellipse cx="' + hx + '" cy="' + (y + 8) + '" rx="8" ry="6" transform="rotate(-20 ' + hx + ' ' + (y + 8) + ')" fill="' + (open ? '#fff' : INK) + '" stroke="' + INK + '" stroke-width="3"/>'; };
    var stem = function (sx) { return rect(sx, y - 18, 3, 26, INK); };
    return circle(x, y, 20, '#fff', 'stroke="' + INK + '" stroke-width="2.5"') + ({
      q: head(x - 3) + stem(x + 2.5),
      h: head(x - 3, true) + stem(x + 2.5),
      w: '<ellipse cx="' + x + '" cy="' + y + '" rx="10" ry="7" fill="#fff" stroke="' + INK + '" stroke-width="4"/>'
    }[kind] || '');
  }
  function barBoxes(y, fill) {
    var out = '';
    for (var i = 0; i < 4; i++) out += rect(40 + i * 62, y, 54, 44, i < fill.length ? fill[i] : '#fff', 10, i < fill.length ? EDGE : 'stroke="#c9b6cf" stroke-width="3" stroke-dasharray="6 5"');
    return out;
  }
  /* Dino Jump */
  function runField() { return rect(0, 0, 320, 190, '#ffe6b0') + '<path d="M150 130L210 60L240 60L300 130Z" fill="#c97b63"/>' + rect(0, 130, 320, 60, '#8fd66a'); }
  function rock(x) { return '<path d="M' + (x - 22) + ' 132Q' + (x - 24) + ' 104 ' + (x - 4) + ' 100Q' + (x + 20) + ' 98 ' + (x + 22) + ' 132Z" fill="#a7a2b5" ' + EDGE + '/>'; }
  function beatDots(n, y) {
    var out = '';
    for (var i = 0; i < n; i++) out += circle(40 + i * 64, y, i ? 11 : 15, i ? '#fff' : '#ffcf33', 'stroke="' + INK + '" stroke-width="2.5"') + words(40 + i * 64, y + 5, i + 1, 14, INK);
    return out;
  }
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
      { text: 'A black balloon is a rest: the music is quiet on that beat. Leave it alone!', art: function () {
        return sky() + balloon(110, 60, '#1d1420', '🤫') + words(110, 150, '✕ Leave it', 18, INK) + balloon(220, 60, '#ff5c8a', '😊') + words(220, 150, '✓ Pop it', 18, INK);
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
      { text: 'The parrot plays a tune on the guitar. Watch the string and fret light up, and listen!', art: function () { return parrotArt([3, 4, 5], 3, [4, 1]); } },
      { text: 'Now tap the same places in the same order.', art: function () {
        return parrotArt([3, 4, 5], 3, [5, 3]) + hand(286, 112);
      } },
      { text: 'Copy it right and the tune grows by one note. You have three hearts. On Easy, mistakes are free!', art: function () {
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
    owl: [
      { text: 'Fireflies fly along the five music lines toward the owl.', art: function () {
        return nightStaff() + anim('t-move', firefly(250, 76, true), '--dx:60px') + firefly(180, 112);
      } },
      { text: 'Tap the letter of the glowing firefly before it reaches the owl!', art: function () {
        return nightStaff() + firefly(170, 76, true) + letterRow(140, 'EFGA', 'G') + hand(198, 150);
      } },
      { text: 'Lines are E G B D F: Every Good Bird Does Fly. Spaces spell FACE!', art: function () {
        return nightStaff() + ['E', 'G', 'B', 'D', 'F'].map(function (l, i) { return words(110, 46 + (4 - i) * 18, l, 15, '#ffe27a'); }).join('') +
          ['F', 'A', 'C', 'E'].map(function (l, i) { return words(230, 55 + (3 - i) * 18, l, 15, '#ff9fd0'); }).join('') + words(170, 160, 'Every Good Bird Does Fly', 15, '#fff');
      } }
    ],
    snake: [
      { text: 'Steer the snake with the arrows, a swipe or a tap. Eat the notes!', art: function () {
        return grass() + snakeArt(150, 96, ['#2fbf71', '#2fbf71']) + g(250, 96, anim('t-pulse', noteIcon(0, 0, 'q')));
      } },
      { text: 'Each note makes the snake longer: one piece for every beat.', art: function () {
        return grass() + noteIcon(30, 36, 'q') + snakeArt(110, 36, ['#ffcf33']) + noteIcon(30, 96, 'h') + snakeArt(140, 96, ['#ff8ad8', '#ff8ad8']) +
          noteIcon(30, 156, 'w') + snakeArt(200, 156, ['#4cc3ff', '#4cc3ff', '#4cc3ff', '#4cc3ff']);
      } },
      { text: 'Fill the bar with exactly 4 beats. Then your snake sings it!', art: function () {
        return grass() + barBoxes(40, ['#ffcf33', '#ff8ad8', '#ff8ad8']) + words(160, 130, '1 + 2 + ? = 4', 26, INK) + g(160, 165, anim('t-pulse', words(0, 0, '♪ ♪', 26, INK)));
      } }
    ],
    dino: [
      { text: 'The dino runs to the music. Count along: ONE two three four.', art: function () {
        return runField() + emoji(70, 126, '🦖', 60) + beatDots(4, 160) + g(200, 50, anim('t-pulse', words(0, 0, 'ONE!', 26, INK)));
      } },
      { text: 'A rock waits on every ONE. Tap JUMP right on beat 1!', art: function () {
        return runField() + rock(150) + g(90, 0, anim('t-hop', emoji(0, 126, '🦖', 54))) + button(250, 40, 110, 'JUMP!', '#3ddc97') + hand(262, 44);
      } },
      { text: 'Some songs count 1 2 3 instead. Listen for the big beat!', art: function () {
        return runField() + words(90, 50, 'March', 24, INK) + words(90, 86, '1 2 3 4', 26, '#b0367a') + words(230, 50, 'Waltz', 24, INK) + words(230, 86, '1 2 3', 26, '#b0367a');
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
      { text: 'The circles show your fingers for one second. Remember them! Stuck? Show aid shows them for three seconds.', art: function () {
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
      bounce: function () { return pond() + lily(60, 106, 36) + emoji(60, 98, '🐸', 36) + lily(244, 50, 40, '⬆') + lily(244, 150, 40, '⬇') + line(100, 94, 204, 60, WHITE, 3); },
      steps: function () { return pond() + lily(60, 100, 36) + emoji(60, 92, '🐸', 36) + lily(240, 70, 40, '⬆') + lily(240, 132, 40, '⬇') + line(100, 92, 200, 74, WHITE, 3); },
      stay: function () { return pond() + lily(100, 104, 46) + emoji(100, 96, '🐸', 42) + words(230, 92, 'Stay', 34, WHITE) + words(230, 130, 'or jump?', 24, WHITE); },
      same: function () { return pond() + lily(60, 100, 36) + emoji(60, 92, '🐸', 36) + lily(240, 40, 36, '⬆') + lily(250, 100, 36, '➡') + lily(240, 160, 36, '⬇'); },
      tiny: function () { return pond() + lily(60, 100, 36) + emoji(60, 92, '🐸', 36) + lily(200, 72, 28, '⬆') + lily(214, 100, 28, '➡') + lily(200, 128, 28, '⬇') + emoji(282, 54, '✨', 30); },
      intervals: function () { return pond() + lily(60, 100, 36) + emoji(60, 92, '🐸', 36) + lily(190, 60, 40, '3rd') + lily(272, 60, 40, '5th') + lily(190, 140, 40, '6th') + lily(272, 140, 40, '8ve'); },
      triads: function () { return pond() + lily(60, 100, 36) + emoji(60, 92, '🐸', 36) + lily(190, 60, 44, 'Major') + lily(276, 60, 40, 'Minor') + lily(190, 140, 40, 'Dim') + lily(276, 140, 40, 'Sus4'); },
      sevenths: function () { return pond() + lily(60, 100, 36) + emoji(60, 92, '🐸', 36) + lily(190, 60, 40, 'maj7') + lily(276, 60, 40, '7') + lily(190, 140, 40, 'm7') + lily(276, 140, 40, 'dim7'); },
      altered: function () { return pond() + lily(60, 100, 36) + emoji(60, 92, '🐸', 36) + lily(190, 60, 40, '7♭5') + lily(276, 60, 40, '7♯5') + lily(190, 140, 40, '7♭9') + lily(276, 140, 40, '7♯9'); }
    },
    balloons: {
      steady: function () { return sky() + [0, 1, 2, 3].map(function (i) { return balloon(55 + i * 70, 70 + i * 22, ['#ff5c8a', '#4cc3ff', '#3ddc97', '#ffcf33'][i], '😊'); }).join(''); },
      longer: function () { return sky() + [0, 1, 2, 3, 4, 5].map(function (i) { return balloon(34 + i * 50, 60 + i * 14, ['#ff5c8a', '#4cc3ff', '#3ddc97', '#ffcf33', '#c79bff', '#ffb199', '#ff5c8a'][i], '😊', 0.72); }).join(''); },
      sneaky: function () { return sky() + balloon(70, 70, '#ff5c8a', '😊') + balloon(140, 110, '#1d1420', '🤫') + balloon(210, 80, '#4cc3ff', '😊') + balloon(275, 120, '#1d1420', '🤫'); },
      party: function () { return sky() + [0, 1, 2, 3, 4].map(function (i) { return balloon(40 + i * 60, 70 + (i % 2) * 40, i % 2 ? '#1d1420' : ['#ff5c8a', '#4cc3ff', '#3ddc97', '#ffcf33', '#c79bff', '#ffb199', '#ff5c8a'][i], i % 2 ? '🤫' : '😊', 0.8); }).join('') + emoji(290, 36, '🎉', 28); },
      quick: function () { return sky() + [0, 1, 2, 3, 4, 5].map(function (i) { return balloon(36 + i * 50, 66 + (i % 3) * 30, ['#ff5c8a', '#4cc3ff', '#3ddc97', '#ffcf33', '#c79bff', '#ffb199'][i], '😊', 0.75); }).join('') + words(290, 30, '⚡', 26, GOLD); },
      speedy: function () { return sky() + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return balloon(26 + i * 44, 60 + (i % 3) * 30, i === 3 ? '#1d1420' : ['#ff5c8a', '#4cc3ff', '#3ddc97', '#ffcf33', '#c79bff', '#ffb199', '#ff5c8a'][i], i === 3 ? '🤫' : '😊', 0.62); }).join('') + words(296, 30, '⚡⚡', 22, GOLD); }
    },
    chef: {
      helper: function () { return rect(0, 0, 320, 190, '#ffe6cf') + ladderArt(40, 'CDEFG', [0]) + pot(160, 96, ['🍅']); },
      helper2: function () { return rect(0, 0, 320, 190, '#ffe6cf') + ladderArt(40, 'DEFGA', [0]) + pot(160, 96, ['🌽']); },
      major: function () { return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 70, ['🍅', '🥦', '🍄']) + words(160, 176, 'Happy soup', 22, '#b0367a'); },
      sad: function () { return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 70, ['🍆', '🫐'], '#a9b8ff') + words(160, 176, 'Sad soup', 22, '#4b5a78'); },
      minor: function () { return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 70, ['🍆', '🍅', '🥦'], '#a9b8ff') + words(160, 176, 'Happy and sad soups', 20, '#4b5a78'); },
      surprise: function () { return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 70, ['🌶️', '🍆', '🍅'], '#ffd36e') + words(160, 176, 'Surprise soup!', 22, '#b0367a') + emoji(276, 44, '⭐', 30); },
      colours: function () { return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 70, ['🍅', '🧄', '🥔'], '#b9a3c0') + words(160, 176, 'dim · aug · sus2 · sus4', 20, '#b0367a'); },
      sevenths: function () { return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 70, ['🍅', '🥦', '🍄', '🌶️'], '#ffd27a') + words(160, 176, 'Cmaj7 · G7 · Am7 · Bdim7', 20, '#b0367a'); },
      ninths: function () { return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 70, ['🍅', '🥦', '🍄', '🌶️', '🥕'], '#ffe08a') + words(160, 176, 'add9 · 9 · maj9 · m9', 20, '#b0367a'); },
      extended: function () { return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 70, ['🍅', '🥦', '🍄', '🌶️', '🥕', '🌽'], '#ffc28a') + words(160, 176, '11 · m11 · 13', 20, '#b0367a') + emoji(280, 44, '🧠', 28); },
      altered: function () { return rect(0, 0, 320, 190, '#ffe6cf') + pot(160, 70, ['🍅', '🥦', '🍄', '🌶️', '🧄'], '#ff6a6a') + words(160, 176, '7♭5 · 7♯5 · 7♭9 · 7♯9', 20, '#b0367a') + emoji(280, 44, '🌶️', 28); }
    },
    parrot: {
      three: function () { return parrotArt([3, 4, 5], 3, [4, 0]); },
      'three-long': function () { return parrotArt([3, 4, 5], 3, [5, 0]) + words(290, 30, '×6', 22, WHITE); },
      four: function () { return parrotArt([3, 4, 5], 3, [4, 1]); },
      five: function () { return parrotArt([3, 4, 5], 3, [3, 2]) + words(290, 30, '×6', 22, WHITE); },
      six: function () { return parrotArt([0, 1, 2, 3, 4, 5], 3, [1, 2]); },
      champion: function () { return parrotArt([0, 1, 2, 3, 4, 5], 5, [2, 5]) + emoji(296, 24, '🏆', 26); }
    },
    mood: {
      speed: function () { return rect(0, 0, 320, 190, '#5c2560') + choicePair('🐻', '🐒'); },
      loud: function () { return rect(0, 0, 320, 190, '#5c2560') + choicePair('🐁', '📣'); },
      volume: function () { return rect(0, 0, 320, 190, '#5c2560') + choicePair('🐭', '🐘'); },
      feeling: function () { return rect(0, 0, 320, 190, '#5c2560') + choicePair('🌞', '🌧️'); },
      mixed: function () { return rect(0, 0, 320, 190, '#5c2560') + [['🐻', 20], ['🐘', 120], ['🌞', 220]].map(function (p) { return g(p[1], 50, rect(0, 0, 80, 80, '#fff', 16, 'stroke="' + INK + '" stroke-width="3"') + emoji(40, 58, p[0], 44)); }).join(''); },
      tricky: function () { return rect(0, 0, 320, 190, '#5c2560') + choicePair('🌞', '🌧️') + words(160, 176, '?', 30, GOLD); },
      scales: function () { return rect(0, 0, 320, 190, '#5c2560') + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return rect(30 + i * 34, 140 - i * 14, 28, 20 + i * 14, i === 2 ? GOLD : '#fff', 6, 'stroke="' + INK + '" stroke-width="2"'); }).join('') + words(90, 46, 'Major? Minor?', 20, '#fff'); },
      harmonic: function () { return rect(0, 0, 320, 190, '#5c2560') + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return rect(30 + i * 34, 140 - i * 14, 28, 20 + i * 14, i === 6 ? GOLD : '#fff', 6, 'stroke="' + INK + '" stroke-width="2"'); }).join('') + words(96, 46, 'F – G♯ – A', 20, '#fff'); },
      modes: function () { return rect(0, 0, 320, 190, '#5c2560') + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { return rect(30 + i * 34, 140 - i * 14, 28, 20 + i * 14, i === 5 ? GOLD : '#fff', 6, 'stroke="' + INK + '" stroke-width="2"'); }).join('') + emoji(80, 56, '🎷', 40); }
    },
    owl: {
      low: function () { return nightStaff() + firefly(150, 112, true) + firefly(240, 94) + words(110, 182, 'E F G A', 18, '#ffe27a'); },
      more: function () { return nightStaff() + firefly(130, 103, true) + firefly(210, 76) + firefly(270, 58) + words(110, 182, 'E F G A B C', 18, '#ffe27a'); },
      all: function () { return nightStaff() + firefly(120, 58, true) + firefly(200, 85) + firefly(270, 40); },
      quick: function () { return nightStaff() + firefly(110, 85, true) + firefly(180, 58) + firefly(250, 112) + words(292, 30, '⚡', 24, GOLD); },
      ledger: function () { return nightStaff() + line(150, 148, 190, 148, '#cfd6ff', 3) + firefly(170, 148, true) + line(240, 22, 280, 22, '#cfd6ff', 3) + firefly(260, 22); },
      storm: function () { return nightStaff() + line(110, 148, 150, 148, '#cfd6ff', 3) + firefly(130, 148, true) + firefly(190, 76, true) + line(240, 22, 280, 22, '#cfd6ff', 3) + firefly(260, 22) + firefly(220, 112); }
    },
    snake: {
      ta: function () { return grass() + snakeArt(170, 100, ['#ffcf33', '#2fbf71']) + noteIcon(250, 60, 'q') + noteIcon(250, 140, 'h'); },
      'ta-long': function () { return grass() + snakeArt(230, 100, ['#ffcf33', '#2fbf71', '#ffcf33', '#2fbf71', '#ffcf33']) + noteIcon(270, 40, 'q') + noteIcon(270, 160, 'h'); },
      whole: function () { return grass() + snakeArt(200, 100, ['#4cc3ff', '#4cc3ff', '#4cc3ff', '#4cc3ff']) + noteIcon(260, 40, 'w'); },
      hungry: function () { return grass() + snakeArt(210, 110, ['#4cc3ff', '#ffcf33', '#2fbf71', '#4cc3ff', '#ffcf33']) + noteIcon(270, 40, 'w') + noteIcon(120, 40, 'h'); },
      rests: function () { return grass() + barBoxes(30, ['#ffcf33', '#c9b8ff', '#ff9f5a', '#ffcf33']) + snakeArt(220, 130, ['#ffcf33', '#c9b8ff', '#ff9f5a']); },
      speedy: function () { return grass() + barBoxes(30, ['#ffcf33', '#c9b8ff', '#ff9f5a', '#4cc3ff']) + snakeArt(240, 130, ['#ffcf33', '#c9b8ff', '#ff9f5a', '#4cc3ff', '#2fbf71']) + words(290, 176, '⚡', 22, GOLD); },
      waltz: function () { return grass() + timeSig(46, 50, '3', '4') + snakeArt(240, 130, ['#3ddc97', '#ffcf33']) + noteIcon(150, 60, 'q'); },
      'six-eight': function () { return grass() + timeSig(46, 50, '6', '8') + snakeArt(240, 130, ['#ff8ad8', '#a77bff', '#ff9f5a']); },
      'twelve-eight': function () { return grass() + timeSig(46, 50, '12', '8') + snakeArt(260, 130, ['#3ddc97', '#ff8ad8', '#a77bff', '#ffcf33', '#ff9f5a']) + emoji(280, 46, '🎷', 28); }
    },
    dino: {
      march: function () { return runField() + rock(200) + emoji(80, 126, '🦖', 56) + beatDots(4, 164); },
      'march-long': function () { return runField() + rock(170) + rock(250) + emoji(70, 126, '🦖', 52) + beatDots(4, 164); },
      waltz: function () { return runField() + '<ellipse cx="200" cy="116" rx="30" ry="20" fill="#3fa34d" ' + EDGE + '/>' + emoji(80, 126, '🦖', 56) + beatDots(3, 164); },
      woods: function () { return runField() + '<ellipse cx="170" cy="116" rx="30" ry="20" fill="#3fa34d" ' + EDGE + '/><ellipse cx="250" cy="116" rx="30" ry="20" fill="#3fa34d" ' + EDGE + '/>' + emoji(70, 126, '🦖', 52) + words(160, 176, '1 2 3', 24, INK); },
      'switch': function () { return runField() + words(160, 70, '4 → 3', 46, INK) + rock(240) + emoji(70, 126, '🦖', 52); },
      party: function () { return runField() + words(160, 70, '4 → 3 → 4', 38, INK) + rock(250) + emoji(66, 126, '🦖', 52) + emoji(290, 40, '🎉', 28); }
    },
    chords: {
      first: function () { return words(160, 36, 'Em', 34, WHITE) + neck() + dot(1, 2, 2) + dot(2, 2, 3); },
      more: function () { return chordCircles(['C', 'G', 'D']); },
      open: function () { return chordCircles(['C', 'G', 'D', 'Am']); },
      barre: function () { return words(160, 36, 'F', 34, WHITE) + neck() + rect(fretX(1) - 11, TOP - 11, 22, GAP * 5 + 22, GOLD, 11) + dot(3, 2, 2) + dot(1, 3, 3) + dot(2, 3, 4); },
      master: function () { return chordCircles(['F', 'Bm', 'A', 'Dm']) + emoji(292, 40, '🏆', 28); },
      speed: function () { return rect(148, 14, 24, 20, GOLD, 4) + circle(160, 104, 70, GOLD) + circle(160, 104, 58, INK) + words(160, 122, '60', 52, WHITE); }
    },
    strum: {
      'first-light': function () { return picks(['↓', '↓']); },
      'sunny-steps': function () { return picks(['↓', '↓', '↓']); },
      'cedar-road': function () { return picks(['↓', '↓', '↑']); },
      'harbour-lights': function () { return picks(['↓', '↑', '↓']); },
      'night-train': function () { return picks(['↓', '✕', '↑']); },
      'desert-wind': function () { return picks(['↑', '✕', '↑']); }
    },
    comets: {
      open: function () { return lowNeck() + comet(90, 64, 'E') + comet(176, 78, 'A') + comet(252, 60, 'D'); },
      first: function () { return lowNeck() + comet(116, 70, 'C') + comet(218, 62, 'F'); },
      far: function () { return lowNeck() + comet(96, 70, 'G') + comet(176, 60, 'A') + comet(256, 74, 'B'); },
      sharp: function () { return lowNeck() + comet(116, 62, 'F♯') + comet(218, 72, 'C♯'); },
      read: function () { return circle(160, 95, 78, '#ffe3bd', 'stroke="' + CORAL + '" stroke-width="5"') + [0, 1, 2, 3, 4].map(function (i) { return line(108, 71 + i * 13, 212, 71 + i * 13, INK, 2); }).join('') + '<g transform="translate(160 97) scale(1.5)">' + note(0, 0) + '</g>'; },
      'read-far': function () { return circle(160, 95, 78, '#ffe3bd', 'stroke="' + CORAL + '" stroke-width="5"') + [0, 1, 2, 3, 4].map(function (i) { return line(108, 71 + i * 13, 212, 71 + i * 13, INK, 2); }).join('') + line(146, 45, 176, 45, INK, 2) + '<g transform="translate(160 52) scale(1.5)">' + note(0, 0) + '</g>'; }
    },
    echo: {
      gentle: function () { return neck() + spots([[3, 0], [3, 2], [4, 0], [4, 3], [5, 0], [5, 3]]) + dot(4, 0, 'B'); },
      middle: function () { return neck() + spots([[2, 0], [2, 2], [3, 0], [3, 2], [4, 0], [4, 3], [5, 0], [5, 3]]) + dot(3, 2, 'A'); },
      all: function () { return neck() + spots([[0, 0], [0, 3], [1, 0], [1, 2], [2, 0], [2, 2], [3, 0], [3, 2], [4, 0], [4, 3], [5, 0], [5, 3]]) + dot(1, 2, 'B'); },
      peek: function () { return words(190, 42, '♪', 38, GOLD) + neck() + dot(3, 0, 'G') + dot(4, 0, 'B') + [[2, 2], [5, 3]].map(function (p) { return words(fretX(p[1]), rowY(p[0]) + 12, '?', 34, GOLD); }).join(''); },
      ear: function () { return words(190, 42, '♪', 38, GOLD) + neck() + dot(3, 0, 'G') + [[4, 1], [3, 2], [5, 3]].map(function (p) { return words(fretX(p[1]), rowY(p[0]) + 12, '?', 34, GOLD); }).join(''); },
      'ear-all': function () { return words(190, 42, '♪♪', 38, GOLD) + neck() + dot(1, 2, 'B') + [[0, 3], [2, 2], [3, 0], [5, 3]].map(function (p) { return words(fretX(p[1]), rowY(p[0]) + 12, '?', 34, GOLD); }).join(''); }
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
      tiny: function () { return cardFace(74, 46, 'piano.png') + cardFace(172, 46, 'piano.png'); },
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
      choose4: function () { return lyric('star') + [40, 120, 200, 280].map(function (x) { return rect(x - 32, 146, 64, 26, GOLD, 8); }).join(''); },
      half: function () { return lyric('st _ _'); },
      hint: function () { return lyric('s _ _ _'); },
      type: function () { return lyric('_ _ _ _'); },
      'type-all': function () { return lyric('_ _ _ _') + emoji(286, 40, '🏆', 28); }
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

  /* ---------- Discovery games: sound science, form, signs, conducting, articulation, shapes, the world ---------- */
  var DARK = '#2a0e1c';
  /* Music signs (Music Sign Safari), drawn in a 100 x 100 box. */
  function signInner(id) {
    var S = 'stroke="' + DARK + '" fill="none" stroke-linecap="round" stroke-linejoin="round"';
    var serif = 'font-family="Georgia,\'Times New Roman\',serif" font-style="italic" font-weight="700" text-anchor="middle" fill="' + DARK + '"';
    switch (id) {
      case 'forte': return '<text x="50" y="74" font-size="76" ' + serif + '>f</text>';
      case 'piano': return '<text x="50" y="66" font-size="76" ' + serif + '>p</text>';
      case 'cresc': return '<path d="M88 28L12 50L88 72" stroke-width="7" ' + S + '/>';
      case 'decresc': return '<path d="M12 28L88 50L12 72" stroke-width="7" ' + S + '/>';
      case 'staccato': return '<ellipse cx="40" cy="70" rx="14" ry="10" transform="rotate(-22 40 70)" fill="' + DARK + '"/><path d="M53 66V14" stroke-width="6" ' + S + '/><circle cx="40" cy="91" r="6" fill="' + DARK + '"/>';
      case 'fermata': return '<path d="M12 70A38 38 0 0 1 88 70" stroke-width="8" ' + S + '/><circle cx="50" cy="62" r="8" fill="' + DARK + '"/>';
      case 'rest': return '<path d="M40 10L60 32L43 50L62 70C46 63 38 76 54 90" stroke-width="9" ' + S + '/>';
      case 'repeat': return '<circle cx="28" cy="40" r="6" fill="' + DARK + '"/><circle cx="28" cy="60" r="6" fill="' + DARK + '"/><path d="M46 14V86" stroke-width="5" ' + S + '/><rect x="58" y="14" width="14" height="72" fill="' + DARK + '"/>';
      case 'accel': return '<text x="50" y="62" font-size="34" ' + serif + '>accel.</text>';
      case 'rit': return '<text x="50" y="62" font-size="40" ' + serif + '>rit.</text>';
      case 'treble': return '<path d="M50 90C58 96 66 88 58 82L50 10C48 0 66 0 62 16C59 32 28 42 28 62C28 80 52 86 64 76C74 66 66 50 54 52C44 54 42 66 52 70" stroke-width="6" ' + S + '/><circle cx="48" cy="88" r="7" fill="' + DARK + '"/>';
      case 'bass': return '<circle cx="28" cy="36" r="9" fill="' + DARK + '"/><path d="M22 34C28 16 64 14 68 38C72 62 50 80 22 90" stroke-width="7" ' + S + '/><circle cx="82" cy="30" r="6" fill="' + DARK + '"/><circle cx="82" cy="50" r="6" fill="' + DARK + '"/>';
    }
    return '';
  }
  MG.signArt = function (id) { return '<svg viewBox="0 0 100 100">' + signInner(id) + '</svg>'; };

  /* Instruments from around the world (Music Passport), drawn in a 100 x 100 box. */
  function worldInner(id) {
    var E = 'stroke="' + DARK + '" stroke-width="3" stroke-linejoin="round"';
    var out = '', i;
    switch (id) {
      case 'oud':
        return '<g transform="rotate(-30 50 55)"><rect x="45" y="0" width="10" height="44" rx="3" fill="#6d3a1c" ' + E + '/><rect x="42" y="-6" width="16" height="10" rx="3" fill="#4a2410" ' + E + '/>' +
          '<ellipse cx="50" cy="66" rx="27" ry="31" fill="#c98543" ' + E + '/><circle cx="50" cy="58" r="7" fill="#3b1d0c"/><rect x="40" y="80" width="20" height="5" fill="#3b1d0c"/>' +
          '<path d="M47 0V82M50 0V82M53 0V82" stroke="#f6e7c8" stroke-width="1"/></g>';
      case 'sitar':
        out = '<circle cx="50" cy="80" r="18" fill="#d99b4c" ' + E + '/><rect x="44" y="8" width="12" height="70" rx="3" fill="#7a3e17" ' + E + '/><circle cx="50" cy="14" r="9" fill="#d99b4c" ' + E + '/>';
        for (i = 0; i < 7; i++) out += '<path d="M44 ' + (24 + i * 8) + 'H56" stroke="#f3dfb0" stroke-width="2"/>';
        return out + '<path d="M48 10V92M52 10V92" stroke="#fff3d6" stroke-width="1"/>';
      case 'guzheng':
        out = '<g transform="rotate(-14 50 50)"><rect x="2" y="28" width="96" height="44" rx="16" fill="#b5562b" ' + E + '/>';
        for (i = 0; i < 8; i++) out += '<path d="M8 ' + (34 + i * 4.6) + 'H92" stroke="#f3dfb0" stroke-width="1.4"/>';
        for (i = 0; i < 8; i++) out += '<path d="M' + (24 + i * 7) + ' ' + (68 - i * 4.6) + 'l3 -5l3 5z" fill="#fff3d6" stroke="' + DARK + '" stroke-width=".8"/>';
        return out + '</g>';
      case 'taiko':
        out = '<path d="M22 32H78L82 56L78 82H22L18 56Z" fill="#a0522d" ' + E + '/><ellipse cx="50" cy="32" rx="28" ry="9" fill="#f3dfb0" ' + E + '/>';
        for (i = 0; i < 6; i++) out += '<circle cx="' + (26 + i * 9.6) + '" cy="44" r="2" fill="#2a0e1c"/>';
        return out + '<path d="M18 8L44 28M82 8L56 28" stroke="#e8c27a" stroke-width="6" stroke-linecap="round"/>';
      case 'djembe':
        return '<path d="M24 22Q50 32 76 22L66 54Q58 60 58 70L64 92H36L42 70Q42 60 34 54Z" fill="#b8743a" ' + E + '/><ellipse cx="50" cy="22" rx="26" ry="7" fill="#f3dfb0" ' + E + '/>' +
          '<path d="M30 30L38 50L46 30L54 50L62 30L70 50" fill="none" stroke="#f3dfb0" stroke-width="2"/>';
      case 'steelpan':
        return '<ellipse cx="50" cy="52" rx="42" ry="27" fill="#c9ccd6" ' + E + '/><ellipse cx="50" cy="50" rx="34" ry="20" fill="#e6e8ee"/>' +
          '<ellipse cx="38" cy="44" rx="9" ry="6" fill="#aeb2be"/><ellipse cx="62" cy="44" rx="9" ry="6" fill="#aeb2be"/><ellipse cx="50" cy="58" rx="10" ry="6" fill="#aeb2be"/><ellipse cx="30" cy="56" rx="6" ry="4" fill="#aeb2be"/><ellipse cx="70" cy="56" rx="6" ry="4" fill="#aeb2be"/>' +
          '<path d="M20 12L40 38M80 12L60 38" stroke="#8a5a2b" stroke-width="4" stroke-linecap="round"/><circle cx="40" cy="38" r="5" fill="#e84a5f"/><circle cx="60" cy="38" r="5" fill="#e84a5f"/>';
      case 'bagpipe':
        return '<path d="M50 46L66 6M56 46L82 14M62 48L94 28" stroke="#3b1d0c" stroke-width="5" stroke-linecap="round"/><circle cx="66" cy="6" r="4" fill="#e8c27a"/><circle cx="82" cy="14" r="4" fill="#e8c27a"/><circle cx="94" cy="28" r="4" fill="#e8c27a"/>' +
          '<path d="M40 52L18 30" stroke="#3b1d0c" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M30 50C18 70 40 94 62 84C82 76 76 50 60 46C50 42 38 42 30 50Z" fill="#2e6b3a" ' + E + '/><path d="M32 60H76M34 72H72M48 46V88M62 46V84" stroke="#c0392b" stroke-width="3"/>' +
          '<path d="M38 80L26 98" stroke="#3b1d0c" stroke-width="5" stroke-linecap="round"/>';
      case 'didgeridoo':
        out = '<g transform="rotate(-40 50 50)"><rect x="43" y="-2" width="14" height="104" rx="7" fill="#a85a2a" ' + E + '/>';
        for (i = 0; i < 7; i++) out += '<circle cx="' + (i % 2 ? 47 : 53) + '" cy="' + (10 + i * 13) + '" r="2.4" fill="' + (i % 3 ? '#fff3d6' : '#ffcf33') + '"/>';
        return out + '<ellipse cx="50" cy="100" rx="7" ry="3" fill="#3b1d0c"/></g>';
      case 'panflute':
        for (i = 0; i < 7; i++) out += '<rect x="' + (14 + i * 10.5) + '" y="16" width="9" height="' + (74 - i * 7.5) + '" rx="3" fill="#d8b26e" ' + E + '/>';
        return out + '<rect x="10" y="32" width="80" height="9" rx="3" fill="#c0392b" ' + E + '/>';
      case 'mbira':
        out = '<rect x="16" y="30" width="68" height="62" rx="10" fill="#8a5a2b" ' + E + '/>';
        [30, 38, 46, 52, 46, 38, 30, 24].forEach(function (h, k) { out += '<rect x="' + (22 + k * 7.5) + '" y="' + (78 - h - 30) + '" width="4.5" height="' + (h + 30) + '" rx="2" fill="#d0d4dc" stroke="' + DARK + '" stroke-width="1.5"/>'; });
        return out + '<rect x="18" y="62" width="64" height="6" rx="2" fill="#3b1d0c"/>';
    }
    return '';
  }
  MG.worldArt = function (id) { return '<svg viewBox="0 0 100 100">' + worldInner(id) + '</svg>'; };

  function card(x, y, size, inner, fill) {
    return g(x, y, rect(0, 0, size, size, fill || '#fff', size / 6, EDGE) + '<g transform="translate(' + size * 0.1 + ' ' + size * 0.1 + ') scale(' + size * 0.008 + ')">' + inner + '</g>');
  }
  function lab() { return rect(0, 0, 320, 190, '#0d5d7a') + rect(0, 150, 320, 40, '#0a4760'); }
  /* A glass with water (0 to 1), its bottom at x, y. */
  function glassArt(x, y, water, label) {
    var h = 92, w = 50, top = y - h, wh = h * water;
    return '<path d="M' + (x - w / 2) + ' ' + top + 'L' + (x - w / 2 + 6) + ' ' + y + 'H' + (x + w / 2 - 6) + 'L' + (x + w / 2) + ' ' + top + '" fill="rgba(255,255,255,.18)" stroke="#e8fbff" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M' + (x - w / 2 + 6 - 6 * water) + ' ' + (y - wh) + 'L' + (x - w / 2 + 6) + ' ' + y + 'H' + (x + w / 2 - 6) + 'L' + (x + w / 2 - 6 + 6 * water) + ' ' + (y - wh) + 'Z" fill="#4cc3ff"/>' +
      (label ? words(x, y + 24, label, 16, WHITE) : '');
  }
  function trainArt(letters, lit) {
    var out = rect(0, 0, 320, 190, '#ffe9c7') + line(0, 150, 320, 150, '#7a4a2a', 6) + emoji(36, 140, '🚂', 52);
    var colors = { A: '#ff7a59', B: '#4cc3ff', C: '#3ddc97', 'A′': '#ffb199' };
    letters.forEach(function (l, i) {
      var x = 76 + i * 60;
      out += rect(x, 92, 52, 46, l ? colors[l] : '#fff', 8, EDGE + (l ? '' : ' stroke-dasharray="6 5"') + (i === lit ? ' style="filter:drop-shadow(0 0 8px #ffcf33)"' : '')) +
        words(x + 26, 124, l || String(i + 1), 24, l ? INK : LINE) + circle(x + 13, 144, 7, INK) + circle(x + 39, 144, 7, INK);
    });
    return out;
  }
  var GARDEN = ['🥁', '👏', '🐸', '🔔'], BLOOM = ['🌻', '🌷', '🍀', '🌼'];
  function gardenArt(rows, steps, on, now) {
    var out = rect(0, 0, 320, 190, '#7cc576'), cw = Math.min(30, 250 / steps), top = 95 - rows * 18;
    for (var r = 0; r < rows; r++) {
      out += emoji(26, top + r * 36 + 24, GARDEN[r], 22);
      for (var s = 0; s < steps; s++) {
        var x = 50 + s * (cw + 3), y = top + r * 36;
        out += rect(x, y, cw, 32, s === now ? '#fff3a8' : '#8b5a3c', 8, EDGE);
        if (on.indexOf(r + ':' + s) >= 0) out += emoji(x + cw / 2, y + 24, BLOOM[r], Math.min(20, cw - 6));
      }
    }
    return out;
  }
  function jungle() {
    return rect(0, 0, 320, 190, '#2f7a2a') + ['M0 190C40 120 80 130 90 190Z', 'M320 190C280 110 230 130 220 190Z', 'M120 0C140 50 190 50 200 0Z'].map(function (d) { return '<path d="' + d + '" fill="#4fae3b"/>'; }).join('') +
      '<ellipse cx="60" cy="40" rx="40" ry="18" fill="#3e9a32"/><ellipse cx="270" cy="50" rx="44" ry="18" fill="#3e9a32"/>';
  }
  function stageArt() { return rect(0, 0, 320, 190, '#4a1d6e') + '<path d="M0 0H60Q40 90 0 190Z M320 0H260Q280 90 320 190Z" fill="#b0244a"/>' + rect(0, 160, 320, 30, '#7a4a2a'); }
  function meadow() { return rect(0, 0, 320, 190, '#bfe9a8') + rect(0, 140, 320, 50, '#7cc576'); }
  function paper() {
    var out = rect(0, 0, 320, 190, '#13507a');
    for (var k = 1; k < 8; k++) out += line(0, k * 23, 320, k * 23, 'rgba(255,255,255,.14)', 2);
    return out;
  }
  function shapeLine(x, y, w, h, notes, color) {
    var top = Math.max.apply(null, notes.concat([11])), pts = notes.map(function (n, i) { return [x + i * w / (notes.length - 1), y + h - n * h / top]; });
    return '<polyline points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '" fill="none" stroke="' + (color || GOLD) + '" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>' +
      pts.map(function (p) { return circle(p[0], p[1], 6, color || GOLD); }).join('');
  }
  function shapeCard(x, y, notes, label) {
    return g(x, y, rect(0, 0, 66, 66, '#fff', 12, EDGE) + shapeLine(8, 8, 50, 40, notes, '#13507a') + (label ? words(33, 62, label, 11, INK) : ''));
  }
  function worldMap() { return rect(0, 0, 320, 190, '#3fa9e0') + '<path d="M30 60C60 30 110 40 120 70C130 100 90 120 60 110C40 104 20 90 30 60Z M180 40C220 20 290 40 296 80C300 120 250 150 210 130C180 116 160 70 180 40Z" fill="#7cc576"/>'; }
  function stamp(x, y, mark, color) { return g(x, y, circle(0, 0, 28, 'none', 'stroke="' + color + '" stroke-width="4" stroke-dasharray="5 3"') + emoji(0, 10, mark, 28)); }

  Object.assign(MG.TUTORIALS, {
    glass: [
      { text: 'Tap a glass of water and it sings a note!', art: function () {
        return lab() + glassArt(90, 140, 0.8) + glassArt(160, 140, 0.5) + glassArt(230, 140, 0.25) + hand(172, 70) + anim('t-pulse', words(200, 40, '♪', 34, GOLD));
      } },
      { text: 'Less water makes a higher note. More water makes a lower note.', art: function () {
        return lab() + glassArt(100, 130, 0.2, 'High ♪') + glassArt(220, 130, 0.85, 'Low ♪') + words(160, 40, 'less water → higher', 18, WHITE);
      } },
      { text: 'Add water or pour some out to tune the glass to the magic note.', art: function () {
        return lab() + glassArt(110, 130, 0.5) + button(230, 60, 90, '＋💧', '#bdf3ff') + button(230, 116, 90, '－💧', '#bdf3ff') + emoji(110, 30, '🔔', 26) + hand(246, 120);
      } }
    ],
    train: [
      { text: 'Listen to the song. It is made of parts. The first part is always A.', art: function () { return trainArt(['A', null, null], 0); } },
      { text: 'Is the next part the same tune? Add an A car. A new tune? Add a B car.', art: function () {
        return trainArt(['A', 'B', null], -1) + button(110, 40, 80, 'A', '#ff7a59') + button(210, 40, 80, 'B', '#4cc3ff') + hand(222, 44);
      } },
      { text: 'Press Go! The train plays the song and lights up each car.', art: function () { return trainArt(['A', 'B', 'A'], 1) + words(240, 50, 'Go! 🚂', 24, INK); } }
    ],
    garden: [
      { text: 'Each row is a sound. Each pot is a step in time, from left to right.', art: function () { return gardenArt(4, 8, ['0:0', '0:4', '1:2', '1:6', '2:7', '3:0'], -1); } },
      { text: 'Tap a pot to plant a flower. The light plays the flowers as it moves.', art: function () { return gardenArt(2, 4, ['0:0', '0:2', '1:1'], 2) + hand(170, 86); } },
      { text: 'Listen to the loop, plant the same flowers, then press Check!', art: function () {
        return gardenArt(2, 4, ['0:0', '1:2'], -1) + g(250, 40, anim('t-pulse', emoji(0, 0, '🔊', 34))) + button(240, 160, 110, '✔ Check', GOLD) + hand(262, 162);
      } }
    ],
    safari: [
      { text: 'An animal hides in the jungle and plays a little tune. Listen!', art: function () {
        return jungle() + emoji(160, 130, '🐒', 60) + anim('t-pulse', words(220, 70, '♪', 34, GOLD)) + words(100, 60, '♫', 30, WHITE);
      } },
      { text: 'Which music sign was it following? Tap the sign.', art: function () {
        return jungle() + card(60, 40, 90, signInner('forte')) + card(170, 40, 90, signInner('piano')) + hand(204, 100);
      } },
      { text: 'Learn each sign: f is loud, p is soft, and many more!', art: function () {
        return jungle() + card(40, 30, 74, signInner('cresc')) + card(123, 30, 74, signInner('fermata')) + card(206, 30, 74, signInner('repeat')) + words(160, 150, 'louder · hold · again', 18, WHITE);
      } }
    ],
    conductor: [
      { text: 'Tap the baton on the beat. Slow taps make slow music, quick taps fast music!', art: function () {
        return stageArt() + g(160, 96, anim('t-pulse', emoji(0, 0, '🪄', 56))) + emoji(90, 140, '🐢', 34) + emoji(230, 140, '🐇', 34) + hand(176, 90);
      } },
      { text: 'Press the hand up for louder and down for softer.', art: function () {
        return stageArt() + button(160, 50, 110, '✋⬆ Louder', GOLD) + button(160, 130, 110, '✋⬇ Softer', '#bdf3ff') + hand(186, 54);
      } },
      { text: 'Tap a group to bring it in or stop it. Then press Ta-da!', art: function () {
        return stageArt() + ['🎻', '🪈', '🎺', '🥁'].map(function (f, i) { return g(70 + i * 60, 80, circle(0, 0, 24, i === 2 ? GOLD : '#fff', EDGE) + emoji(0, 10, f, 28)); }).join('') + hand(192, 88);
      } }
    ],
    bunny: [
      { text: 'Short, bouncy notes hop like the bunny. Musicians call it staccato.', art: function () {
        return meadow() + g(80, 120, anim('t-tap', emoji(0, 0, '🐰', 50))) + [0, 1, 2, 3].map(function (i) { return rect(150 + i * 40, 70, 14, 10, '#ff5c8a', 5); }).join('');
      } },
      { text: 'Long, smooth notes glide like the snail. Musicians call it legato.', art: function () {
        return meadow() + emoji(80, 126, '🐌', 50) + rect(140, 70, 160, 10, '#4cc3ff', 5);
      } },
      { text: 'Listen and choose. Or copy: tap the pad for short, hold it for long.', art: function () {
        return meadow() + circle(160, 90, 56, '#ff8fc8', EDGE) + words(160, 100, 'Tap or hold', 18, INK) + hand(172, 96);
      } }
    ],
    painter: [
      { text: 'Draw a line from left to right. It plays as a melody!', art: function () {
        return paper() + '<path d="M30 150C90 140 120 60 170 70S250 150 290 40" fill="none" stroke="' + GOLD + '" stroke-width="12" stroke-linecap="round"/>' + emoji(294, 40, '✏️', 28);
      } },
      { text: 'Up on the page is a higher note. Down is a lower note.', art: function () {
        return paper() + shapeLine(40, 40, 240, 110, [1, 3, 5, 7, 9, 11]) + words(60, 40, 'high ♪', 18, WHITE) + words(60, 170, 'low ♪', 18, WHITE);
      } },
      { text: 'Listen to a tune and find its shape: up, down, a hill or a valley.', art: function () {
        return paper() + shapeCard(18, 60, [2, 4, 6, 8, 10]) + shapeCard(94, 60, [10, 8, 6, 4, 2]) + shapeCard(170, 60, [2, 6, 10, 6, 2]) + shapeCard(246, 60, [10, 6, 2, 6, 10]) + hand(212, 110);
      } }
    ],
    passport: [
      { text: 'Fly to a country and listen to its music.', art: function () {
        return worldMap() + g(150, 80, anim('t-move', emoji(0, 0, '✈️', 44), '--dx:40px')) + emoji(250, 110, '🏝️', 40);
      } },
      { text: 'Which instrument is playing? Tap its picture.', art: function () {
        return worldMap() + card(60, 40, 90, worldInner('oud')) + card(170, 40, 90, worldInner('taiko')) + hand(110, 100);
      } },
      { text: 'Each right answer gives you a stamp for your passport!', art: function () {
        return rect(0, 0, 320, 190, '#f6e7c8') + stamp(70, 90, '🌲', '#b0244a') + stamp(160, 90, '🗻', '#13507a') + stamp(250, 90, '🦘', '#2f7a2a');
      } }
    ]
  });

  Object.assign(LEVEL_ART, {
    glass: {
      far: function () { return lab() + glassArt(110, 140, 0.8) + glassArt(210, 140, 0.25); },
      near: function () { return lab() + glassArt(90, 140, 0.6) + glassArt(160, 140, 0.45) + glassArt(230, 140, 0.35); },
      match: function () { return lab() + emoji(160, 40, '🔔', 30) + glassArt(90, 150, 0.7) + glassArt(160, 150, 0.4) + glassArt(230, 150, 0.55); },
      pour: function () { return lab() + glassArt(120, 140, 0.5) + words(220, 90, '💧', 40, WHITE) + words(220, 130, '＋ －', 26, WHITE); },
      scale: function () { return lab() + glassArt(90, 140, 0.75, 'Do') + glassArt(160, 140, 0.65, 'Re') + glassArt(230, 140, 0.55, 'Mi'); },
      song: function () { var out = lab(); for (var i = 0; i < 8; i++) out += '<g transform="translate(' + (20 + i * 36) + ' 30) scale(.55)">' + glassArt(30, 180, 0.85 - i * 0.1) + '</g>'; return out + emoji(290, 30, '🎵', 24); }
    },
    garden: {
      one: function () { return gardenArt(1, 4, ['0:0', '0:2'], -1); },
      two: function () { return gardenArt(2, 4, ['0:0', '0:2', '1:1', '1:3'], -1); },
      fix: function () { return gardenArt(2, 8, ['0:0', '0:4', '1:2', '1:6'], -1) + emoji(290, 30, '🐛', 28); },
      three: function () { return gardenArt(3, 8, ['0:0', '0:4', '1:2', '1:6', '2:7'], -1); },
      fix2: function () { return gardenArt(4, 8, ['0:0', '0:4', '1:2', '1:6', '2:3', '3:0'], -1) + emoji(296, 24, '🩺', 24); },
      recipe: function () { return gardenArt(4, 8, ['0:0', '0:4', '1:2', '1:6'], -1) + emoji(296, 24, '📜', 24); }
    },
    conductor: {
      speed: function () { return stageArt() + emoji(110, 120, '🐢', 50) + emoji(210, 120, '🐇', 50); },
      loud: function () { return stageArt() + emoji(110, 120, '🐭', 50) + emoji(210, 120, '📣', 50); },
      cue: function () { return stageArt() + ['🎻', '🪈', '🎺', '🥁'].map(function (f, i) { return emoji(76 + i * 56, 116, f, 40); }).join(''); },
      both: function () { return stageArt() + emoji(110, 120, '⛈️', 50) + emoji(210, 120, '🌙', 50); },
      story: function () { return stageArt() + emoji(160, 120, '🎪', 64); },
      ear: function () { return stageArt() + emoji(120, 120, '👂', 50) + emoji(200, 120, '🪄', 50); }
    },
    bunny: {
      sort: function () { return meadow() + emoji(110, 120, '🐰', 54) + emoji(210, 120, '🐌', 54); },
      copy: function () { return meadow() + circle(160, 90, 50, '#ff8fc8', EDGE) + emoji(160, 104, '🐰', 40); },
      stomp: function () { return meadow() + emoji(80, 120, '🐰', 44) + emoji(160, 120, '🐌', 44) + emoji(240, 120, '🐘', 44); },
      copy4: function () { return meadow() + words(160, 110, '🐰🐌🐰🐌', 40, INK); },
      mixed: function () { return meadow() + emoji(110, 120, '🐰', 50) + words(160, 110, '→', 36, INK) + emoji(210, 120, '🐌', 50); },
      copy6: function () { return meadow() + words(160, 110, '🐰🐰🐌🐰🐌🐌', 32, INK) + emoji(296, 30, '🏆', 24); }
    },
    painter: {
      paint: function () { return paper() + '<path d="M30 150C90 140 120 60 170 70S250 150 290 40" fill="none" stroke="' + GOLD + '" stroke-width="12" stroke-linecap="round"/>'; },
      updown: function () { return paper() + shapeLine(30, 40, 110, 110, [2, 4, 6, 8, 10]) + shapeLine(180, 40, 110, 110, [10, 8, 6, 4, 2], '#ff8fc8'); },
      shapes: function () { return paper() + shapeLine(30, 40, 110, 110, [2, 6, 10, 6, 2]) + shapeLine(180, 40, 110, 110, [10, 6, 2, 6, 10], '#ff8fc8'); },
      steps: function () { return paper() + shapeLine(30, 40, 110, 110, [4, 5, 6, 7, 8]) + shapeLine(180, 40, 110, 110, [0, 3, 6, 9, 11], '#ff8fc8'); },
      draw: function () { return paper() + shapeLine(40, 40, 240, 110, [3, 6, 3, 6, 3]) + emoji(290, 40, '✏️', 28); },
      fix: function () { return paper() + shapeLine(30, 40, 240, 110, [4, 5, 7, 6, 5, 4]) + circle(174, 94, 14, 'none', 'stroke="#ff5c5c" stroke-width="5"') + emoji(290, 40, '🔍', 30); },
      master: function () { return paper() + shapeLine(30, 40, 260, 110, [5, 7, 4, 4, 8, 6, 9]) + emoji(296, 30, '🏆', 24); },
      mirror: function () { return paper() + shapeLine(24, 30, 120, 80, [5, 6, 8, 7, 9]) + shapeLine(176, 30, 120, 80, [5, 4, 2, 3, 1], '#ff8fc8') + emoji(160, 160, '🪞', 30); }
    },
    train: {
      two: function () { return trainArt(['A', 'B'], -1); },
      three: function () { return trainArt(['A', 'B', 'A'], -1); },
      four: function () { return trainArt(['A', 'A', 'B', 'A'], -1); },
      rondo: function () { return '<g transform="scale(.82) translate(0 30)">' + trainArt(['A', 'B', 'A', 'C', 'A'], -1) + '</g>'; },
      song: function () { return '<g transform="scale(.82) translate(0 30)">' + trainArt(['A', 'B', 'A', 'B', 'C'], -1) + '</g>'; },
      variation: function () { return trainArt(['A', 'A′', 'B', 'A'], -1); }
    },
    safari: {
      'loud-soft': function () { return jungle() + card(60, 50, 90, signInner('forte')) + card(170, 50, 90, signInner('piano')); },
      grow: function () { return jungle() + card(60, 50, 90, signInner('cresc')) + card(170, 50, 90, signInner('decresc')); },
      'long-short': function () { return jungle() + card(30, 56, 78, signInner('staccato')) + card(121, 56, 78, signInner('fermata')) + card(212, 56, 78, signInner('rest')); },
      hear: function () { return jungle() + card(60, 50, 90, signInner('fermata')) + emoji(230, 120, '🔊', 50); },
      speed: function () { return jungle() + card(30, 56, 78, signInner('accel')) + card(121, 56, 78, signInner('rit')) + card(212, 56, 78, signInner('repeat')); },
      clefs: function () { return jungle() + card(60, 50, 90, signInner('treble')) + card(170, 50, 90, signInner('bass')); }
    },
    passport: {
      tour1: function () { return worldMap() + card(30, 56, 78, worldInner('oud')) + card(121, 56, 78, worldInner('taiko')) + card(212, 56, 78, worldInner('bagpipe')); },
      tour2: function () { return worldMap() + card(30, 56, 78, worldInner('didgeridoo')) + card(121, 56, 78, worldInner('panflute')) + card(212, 56, 78, worldInner('mbira')); },
      which: function () { return worldMap() + card(60, 50, 90, worldInner('sitar')) + emoji(230, 120, '❓', 44); },
      where: function () { return worldMap() + emoji(110, 120, '🗻', 50) + emoji(210, 120, '🏝️', 50); },
      how: function () { return worldMap() + emoji(80, 120, '🤏', 44) + emoji(160, 120, '🥁', 44) + emoji(240, 120, '🌬️', 44); },
      world: function () { return worldMap() + stamp(70, 96, '🌲', '#b0244a') + stamp(160, 96, '🐼', '#13507a') + stamp(250, 96, '🦙', '#2f7a2a'); }
    }
  });

  /* Phase one games: Sing it Back, Read and Tap, Chord Journey, Sharps and Flats, Loop Station. */
  function sky() { return rect(0, 0, 320, 190, '#5b3a8c') + rect(0, 160, 320, 30, '#3d2766'); }
  function ladder(nestY, birdY) {
    var out = '';
    for (var k = 0; k < 7; k++) out += line(150, 22 + k * 22, 210, 22 + k * 22, 'rgba(255,255,255,.25)', 3);
    return out + emoji(180, nestY + 10, '🪺', 30) + emoji(180, birdY + 10, '🐤', 30);
  }
  function desk() { return rect(0, 0, 320, 190, '#fff6e0') + rect(0, 150, 320, 40, '#e8c48a'); }
  /* Notes on a one-line staff: 'q' quarter, 'h' half, 'e' eighth pair, 'r' rest. */
  function rhythmArt(list, lit) {
    var out = line(20, 80, 300, 80, INK, 3), x = 40;
    list.forEach(function (n, i) {
      var c = i === lit ? CORAL : INK;
      if (n === 'r') out += words(x, 92, '𝄽', 40, c);
      else if (n === 'e') out += circle(x, 80, 8, c) + circle(x + 26, 80, 8, c) + line(x + 7, 80, x + 7, 40, c, 3) + line(x + 33, 80, x + 33, 40, c, 3) + line(x + 7, 40, x + 33, 40, c, 6);
      else out += circle(x, 80, 8, n === 'h' ? '#fff6e0' : c, 'stroke="' + c + '" stroke-width="3"') + line(x + 7, 80, x + 7, 40, c, 3);
      x += n === 'e' ? 70 : n === 'h' ? 90 : 52;
    });
    return out;
  }
  function road() { return rect(0, 0, 320, 190, '#9ad7ff') + '<path d="M0 150Q160 110 320 150V190H0Z" fill="#7cc576"/>' + '<path d="M0 168Q160 128 320 168" fill="none" stroke="#c99a5c" stroke-width="14"/>'; }
  function chordStop(x, y, label, color, lit) {
    return g(x, y, rect(-26, -22, 52, 44, color, 12, EDGE + (lit ? ' style="filter:drop-shadow(0 0 8px #ffcf33)"' : '')) + words(0, 8, label, 20, INK));
  }
  var KEYCOL = { I: '#ffc46b', IV: '#8ff0b0', V: '#ff9f80', vi: '#c79bff', ii: '#74c7ff', '?': '#fff' };
  function journeyArt(list, lit) {
    var out = road();
    list.forEach(function (c, i) { out += chordStop(50 + i * (220 / Math.max(1, list.length - 1)), 70, c, KEYCOL[c] || '#ffd7e8', i === lit); });
    return out + (list[0] === 'I' ? emoji(50, 28, '🏠', 26) : '');
  }
  function pianoArt(lit, sym) {
    var out = rect(0, 0, 320, 190, '#3a1240'), whites = 7, w = 36, x0 = 34;
    for (var i = 0; i < whites; i++) out += rect(x0 + i * w, 60, w - 3, 110, lit && lit.indexOf('w' + i) >= 0 ? GOLD : '#fff', 4);
    [0, 1, 3, 4, 5].forEach(function (k) { out += rect(x0 + k * w + 23, 60, 22, 66, lit && lit.indexOf('b' + k) >= 0 ? CORAL : INK, 3); });
    return out + (sym ? words(160, 42, sym, 26, WHITE) : '');
  }
  function sigArt(n, flats) {
    var out = rect(0, 0, 320, 190, '#3a1240') + rect(40, 40, 240, 110, '#fff6e0', 12);
    for (var k = 0; k < 5; k++) out += line(56, 66 + k * 14, 264, 66 + k * 14, INK, 2);
    out += words(80, 128, '𝄞', 78, INK);
    var sh = [66, 87, 59, 80, 101, 73, 94], fl = [94, 73, 101, 80, 108, 87, 115];
    for (var j = 0; j < n; j++) out += words(122 + j * 18, (flats ? fl : sh)[j] + 7, flats ? '♭' : '♯', 26, INK);
    return out;
  }
  function circleArt(lit) {
    var out = rect(0, 0, 320, 190, '#3a1240') + circle(160, 95, 78, 'none', 'stroke="' + SOFT + '" stroke-width="3"');
    ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'].forEach(function (k, i) {
      var a = i / 12 * Math.PI * 2 - Math.PI / 2, x = 160 + Math.cos(a) * 78, y = 95 + Math.sin(a) * 78;
      out += circle(x, y, 13, k === lit ? GOLD : '#fff', EDGE) + words(x, y + 5, k, 12, INK);
    });
    return out;
  }
  function stationArt(rows, now) {
    var out = rect(0, 0, 320, 190, '#1d1a4a'), cols = ['#ff7a59', '#74c7ff', '#ffc46b', '#8ff0b0'];
    rows.forEach(function (r, k) {
      out += words(26, 44 + k * 34, r[0], 20, WHITE);
      for (var s = 0; s < 16; s++) out += rect(48 + s * 16, 26 + k * 34, 13, 24, r[1].indexOf(s) >= 0 ? cols[k % 4] : s === now ? '#4b4690' : '#2c2870', 3);
    });
    return out;
  }

  Object.assign(MG.TUTORIALS, {
    sing: [
      { text: 'The bird sings a note. Listen, then sing the same note into the microphone.', art: function () { return sky() + emoji(80, 100, '🐦', 54) + anim('t-pulse', words(130, 60, '♪', 34, GOLD)) + emoji(250, 110, '🎤', 44); } },
      { text: 'Your little chick moves up when you sing higher and down when you sing lower.', art: function () { return sky() + ladder(40, 120) + words(90, 90, '⬆ Higher!', 20, GOLD); } },
      { text: 'Get the chick into the nest and hold the note until the bar fills up!', art: function () { return sky() + ladder(70, 70) + rect(60, 168, 200, 12, '#2c1a4a', 6) + rect(60, 168, 140, 12, '#8ff0b0', 6); } }
    ],
    reader: [
      { text: 'Each note shows how long a sound lasts. A crotchet is one beat.', art: function () { return desk() + rhythmArt(['q', 'q', 'h']) + words(160, 140, 'ta  ta  ta-a', 20, INK); } },
      { text: 'Press Listen to hear the rhythm. Each note lights up as it plays.', art: function () { return desk() + rhythmArt(['q', 'e', 'q', 'r'], 1) + button(160, 140, 120, '🔊 Listen', GOLD); } },
      { text: 'Press Go, wait for the count, and tap the drum on every note!', art: function () { return desk() + rhythmArt(['q', 'q', 'q', 'q'], 2) + emoji(250, 150, '🥁', 40) + hand(262, 150); } }
    ],
    journey: [
      { text: 'Every key has a home chord, chord I. Songs often end at home.', art: function () { return journeyArt(['I', 'IV', 'V', 'I'], 3); } },
      { text: 'Listen to the chords travel, then answer where they went.', art: function () { return journeyArt(['I', '?', 'V', 'I'], 1) + emoji(270, 30, '🔊', 30); } },
      { text: 'Later you build the journey yourself from chord cards.', art: function () { return journeyArt(['I', 'vi', 'IV', 'V'], -1) + hand(160, 90); } }
    ],
    keys: [
      { text: 'A sharp ♯ means the next key up. A flat ♭ means the next key down.', art: function () { return pianoArt(['w0', 'b0'], 'C → C♯'); } },
      { text: 'A key signature shows the sharps or flats at the start of every line.', art: function () { return sigArt(2, false) + words(160, 176, 'D major: F♯ and C♯', 16, WHITE); } },
      { text: 'The circle of fifths puts the keys in order, one more sharp each step.', art: function () { return circleArt('G'); } }
    ],
    loops: [
      { text: 'Choose an instrument and try its pads. The loop goes round and round.', art: function () { return stationArt([['🥁', [0, 4, 8, 12]]], 4); } },
      { text: 'Press Record. After the count, play the pads: your notes become a layer.', art: function () { return stationArt([['🥁', [0, 4, 8, 12]], ['🎸', [0, 6]]], 6) + words(260, 170, '⏺ Recording', 16, CORAL); } },
      { text: 'Stack up to four layers to finish the goal and make a song!', art: function () { return stationArt([['🥁', [0, 4, 8, 12]], ['🎸', [0, 6, 8, 12]], ['🔔', [2, 5, 10, 14]]], -1) + emoji(290, 170, '🎉', 24); } }
    ]
  });

  Object.assign(LEVEL_ART, {
    sing: {
      match: function () { return sky() + ladder(80, 80); },
      two: function () { return sky() + ladder(60, 60) + words(80, 80, '♪ ♪', 30, GOLD); },
      slide: function () { return sky() + '<path d="M70 150Q120 40 240 40" fill="none" stroke="' + GOLD + '" stroke-width="8" stroke-linecap="round"/>' + emoji(240, 50, '🐤', 30); },
      three: function () { return sky() + words(160, 100, '♪ ♪ ♪', 44, GOLD); },
      tight: function () { return sky() + ladder(80, 80) + emoji(80, 100, '🎯', 40); },
      song: function () { return sky() + emoji(90, 110, '🐦', 50) + emoji(220, 110, '🐤', 44) + words(160, 50, '♫ ♪ ♫', 30, GOLD); }
    },
    reader: {
      quarters: function () { return desk() + rhythmArt(['q', 'q', 'q', 'q']); },
      halves: function () { return desk() + rhythmArt(['h', 'q', 'q']); },
      eighths: function () { return desk() + rhythmArt(['e', 'q', 'e']); },
      two: function () { return desk() + rhythmArt(['q', 'q', 'h']) + words(160, 140, '× 2 bars', 20, INK); },
      dotted: function () { return desk() + rhythmArt(['h', 'q']) + circle(64, 74, 4, INK) + words(160, 140, 'dotted notes', 20, INK); },
      sync: function () { return desk() + rhythmArt(['e', 'r', 'e']) + words(160, 140, 'off the beat!', 20, CORAL); }
    },
    journey: {
      home: function () { return journeyArt(['V', 'I'], 1); },
      middle: function () { return journeyArt(['I', '?', 'I'], 1); },
      build: function () { return journeyArt(['I', 'IV', 'V'], -1); },
      minor: function () { return journeyArt(['I', 'vi', 'IV', 'V'], 1); },
      famous: function () { return journeyArt(['I', 'V', 'vi', 'IV'], -1) + emoji(280, 30, '⭐', 26); },
      keys: function () { return journeyArt(['G', 'C', 'D', 'G'], -1); },
      borrowed: function () { return journeyArt(['I', '♭VII', 'iv', 'I'], 1); }
    },
    keys: {
      sharp: function () { return pianoArt(['w0', 'b0'], 'C♯'); },
      black: function () { return pianoArt(['b0', 'b1', 'b2', 'b3', 'b4']); },
      count: function () { return sigArt(3, false); },
      which: function () { return sigArt(2, true) + words(160, 176, 'Which key?', 16, WHITE); },
      order: function () { return rect(0, 0, 320, 190, '#3a1240') + words(160, 104, 'F C G D A E B', 30, GOLD); },
      circle: function () { return circleArt('C'); },
      relative: function () { return circleArt('A') + words(160, 100, 'C ↔ Am', 18, WHITE); },
      all: function () { return sigArt(6, true); }
    },
    loops: {
      beat: function () { return stationArt([['🥁', [0, 4, 8, 12]]], -1); },
      bass: function () { return stationArt([['🥁', [0, 4, 8, 12]], ['🎸', [0, 6, 8]]], -1); },
      melody: function () { return stationArt([['🥁', [0, 8]], ['🎸', [0, 8]], ['🔔', [2, 4, 6, 10, 12]]], -1); },
      copy: function () { return stationArt([['🔊', [0, 4, 8, 12]], ['🥁', [0, 4]]], 6); },
      build: function () { return stationArt([['🥁', [0, 8]], ['🎸', [4]], ['🔔', [12]]], 0); },
      four: function () { return stationArt([['🥁', [0, 8]], ['👏', [4, 12]], ['🎸', [0, 6]], ['🔔', [2, 10]]], -1); }
    }
  });

  /* For other files (shared/pro-art.js): add level pictures, and draw with the same helpers. */
  MG.addLevelArt = function (more) { Object.assign(LEVEL_ART, more); };
  MG.artKit = { g: g, anim: anim, rect: rect, line: line, circle: circle, words: words, button: button, hand: hand, emoji: emoji, bead: bead, star: star,
    colors: { WHITE: WHITE, SOFT: SOFT, CORAL: CORAL, GOLD: GOLD, VIOLET: VIOLET, MINT: MINT, INK: INK, RED: RED, LINE: LINE, STRINGS: STRINGS } };

  MG.levelArt = function (game, level) {
    var draw = (LEVEL_ART[game] || {})[level];
    return '<svg viewBox="0 0 320 190">' + (draw ? draw() : '') + '</svg>';
  };
})();
