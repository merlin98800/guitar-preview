/* Avatar drawings: characters, hats and instruments, drawn in one style (the faces of
   MG.faceArt: dark shiny eyes, pink cheeks, a soft smile).
   Everything is drawn in one box from 0 to 100. Every character's head is a circle at
   (50, 56) with a radius of 26, so its top is at y = 30 (TOP), unless the character says
   otherwise. Hats are drawn for a head top at y = 30 and moved to the character's top, and
   instruments are held at the same place for everyone, so both always line up. */
(function () {
  'use strict';
  var MG = window.MG = window.MG || {};
  var INK = '#3a1240', TOP = 30, uid = 0;
  var S = ' stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"';

  function circle(x, y, r, fill, extra) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (extra === undefined ? S : extra) + '/>'; }
  function oval(x, y, rx, ry, fill, extra) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (extra === undefined ? S : extra) + '/>'; }
  function path(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra === undefined ? S : extra) + '/>'; }
  function line(d, color, width) { return '<path d="' + d + '" fill="none" stroke="' + (color || INK) + '" stroke-width="' + (width || 2.5) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }

  /* The face: eyes at y, cheeks and a mouth. o.gap: half the distance between the eyes;
     o.mouth: smile, cat (a little w under a nose), muzzle (a nose and a smile), beak, none. */
  function face(o) {
    o = o || {};
    var y = o.y || 56, g = o.gap || 10, ink = o.ink || INK, out = '';
    [-1, 1].forEach(function (s) {
      var x = 50 + s * g;
      out += oval(x, y, 3.7, 4.7, ink, '') + circle(x + 1.4, y - 1.9, 1.55, '#fff', '') + circle(x - 1.2, y + 1.9, 0.75, '#fff', '');
    });
    if (o.cheeks !== false) out += oval(50 - g - 7, y + 7, 4.6, 2.7, '#ff6f9c', ' opacity=".55"') + oval(50 + g + 7, y + 7, 4.6, 2.7, '#ff6f9c', ' opacity=".55"');
    var m = o.mouth || 'smile', my = y + (o.mouthY || 6);
    if (m === 'smile') out += path('M45.5 ' + my + ' Q50 ' + (my + 6.5) + ' 54.5 ' + my + ' Q50 ' + (my + 1.8) + ' 45.5 ' + my + 'Z', ink, ' stroke="' + ink + '" stroke-width="1.6" stroke-linejoin="round"');
    if (m === 'cat' || m === 'muzzle') {
      out += oval(50, my - 1, 2.6, 1.8, m === 'cat' ? '#ff8fb3' : ink, ' stroke="' + INK + '" stroke-width="1.2"');
      out += line('M45.5 ' + (my + 2) + ' Q47.8 ' + (my + 5) + ' 50 ' + (my + 1.4) + ' Q52.2 ' + (my + 5) + ' 54.5 ' + (my + 2), ink, 1.8);
    }
    if (m === 'beak') out += path('M45.5 ' + (my - 1) + ' L54.5 ' + (my - 1) + ' L50 ' + (my + 5) + 'Z', '#ffb02e', ' stroke="' + INK + '" stroke-width="1.6" stroke-linejoin="round"');
    return out;
  }
  function head(fill) { return circle(50, 56, 26, fill, S + ' class="av-head"'); }
  function shirt(color) { return path('M16 104 Q18 84 50 82 Q82 84 84 104Z', color); }
  function whiskers() { return line('M22 62 L33 63 M22 68 L33 66 M78 62 L67 63 M78 68 L67 66', INK, 1.4); }

  /* ---------- Characters: [id, name, stickers to unlock, drawing, head top] ---------- */
  var WHO = [
    ['sami', 'Sami', 0, function () {
      return shirt('#4cc3ff') + head('#ffd9bd') +
        path('M24 54 Q21 28 50 27 Q79 28 76 54 Q72 41 60 38 Q50 45 33 42 Q27 46 24 54Z', '#7a4423') + face();
    }],
    ['lina', 'Lina', 0, function () {
      return shirt('#ff8ad8') + circle(25, 36, 10, '#2e1b16') + circle(75, 36, 10, '#2e1b16') + head('#e9a97a') +
        path('M24 53 Q24 28 50 28 Q76 28 76 53 Q67 38 50 40 Q33 38 24 53Z', '#2e1b16') +
        circle(29, 33, 2.6, '#ffcf33', ' stroke="' + INK + '" stroke-width="1.4"') + circle(71, 33, 2.6, '#ffcf33', ' stroke="' + INK + '" stroke-width="1.4"') + face();
    }],
    ['omar', 'Omar', 0, function () {
      return shirt('#3ddc97') + head('#9c5e38') +
        [[27, 46, 7], [31, 36, 8], [40, 30, 8.5], [50, 28, 8.5], [60, 30, 8.5], [69, 36, 8], [73, 46, 7]].map(function (c) { return circle(c[0], c[1], c[2], '#22140f'); }).join('') +
        face();
    }],
    ['maya', 'Maya', 3, function () {
      return path('M21 74 Q14 30 50 26 Q86 30 79 74 Z', '#d9622b') + shirt('#c79bff') + head('#f6c9a2') +
        path('M25 50 Q27 29 50 28 Q73 29 75 50 Q64 40 52 43 Q41 39 25 50Z', '#d9622b') + face();
    }],
    ['cat', 'Cat', 1, function () {
      return shirt('#ffcf33') + path('M28 44 L30 21 L47 33Z', '#ffad5c') + path('M72 44 L70 21 L53 33Z', '#ffad5c') +
        path('M32 38 L33 27 L41 33Z', '#ff9fc0', '') + path('M68 38 L67 27 L59 33Z', '#ff9fc0', '') +
        head('#ffad5c') + path('M44 31 L46 40 M50 30 L50 40 M56 31 L54 40', 'none', ' stroke="#e0782a" stroke-width="2.2" stroke-linecap="round"') +
        whiskers() + face({ mouth: 'cat' });
    }],
    ['bunny', 'Bunny', 3, function () {
      return shirt('#9ad7ff') + oval(39, 22, 6.5, 17, '#fff6f2') + oval(61, 22, 6.5, 17, '#fff6f2') +
        oval(39, 23, 3, 12, '#ffb3c9', '') + oval(61, 23, 3, 12, '#ffb3c9', '') + head('#fff6f2') + face({ mouth: 'cat' });
    }, 30],
    ['dog', 'Puppy', 5, function () {
      return shirt('#ff5c5c') + head('#e8b07a') + oval(50, 66, 12, 8.5, '#fff1df', '') +
        path('M28 36 Q14 40 18 62 Q22 70 30 62 Q32 48 34 40Z', '#8a5530') + path('M72 36 Q86 40 82 62 Q78 70 70 62 Q68 48 66 40Z', '#8a5530') +
        face({ y: 54, mouth: 'muzzle', mouthY: 8 });
    }],
    ['bear', 'Bear', 8, function () {
      return shirt('#3ddc97') + circle(30, 35, 9, '#b9794a') + circle(70, 35, 9, '#b9794a') + circle(30, 35, 4.5, '#e9b48a', '') + circle(70, 35, 4.5, '#e9b48a', '') +
        head('#b9794a') + oval(50, 66, 11, 8, '#e9b48a', '') + face({ y: 54, mouth: 'muzzle', mouthY: 8 });
    }],
    ['frog', 'Frog', 10, function () {
      return shirt('#ffcf33') + '<g class="av-head">' + circle(36, 40, 11, '#79d36a') + circle(64, 40, 11, '#79d36a') + oval(50, 60, 30, 22, '#79d36a') + '</g>' +
        face({ y: 40, gap: 14, mouth: 'none', cheeks: false }) + oval(28, 64, 4.6, 2.7, '#ff6f9c', ' opacity=".55"') + oval(72, 64, 4.6, 2.7, '#ff6f9c', ' opacity=".55"') +
        line('M38 62 Q50 72 62 62', INK, 2.6);
    }, 29],
    ['fox', 'Fox', 12, function () {
      return shirt('#4cc3ff') + path('M27 46 L28 18 L47 34Z', '#ff8a3d') + path('M73 46 L72 18 L53 34Z', '#ff8a3d') +
        path('M29 30 L28 18 L36 25Z', INK, '') + path('M71 30 L72 18 L64 25Z', INK, '') + head('#ff8a3d') +
        path('M25 60 Q36 58 50 66 Q64 58 75 60 Q72 78 50 82 Q28 78 25 60Z', '#fff4e6', '') + face({ mouth: 'muzzle', mouthY: 8 });
    }],
    ['penguin', 'Penguin', 16, function () {
      return shirt('#ff5c8a') + head('#2f3557') + path('M50 42 Q30 38 30 58 Q30 78 50 80 Q70 78 70 58 Q70 38 50 42Z', '#fff', '') + face({ mouth: 'beak', mouthY: 7 });
    }],
    ['owl', 'Owl', 20, function () {
      return shirt('#a8f5c8') + path('M26 42 L24 24 L38 33Z', '#9b6a45') + path('M74 42 L76 24 L62 33Z', '#9b6a45') + head('#9b6a45') +
        oval(50, 72, 14, 10, '#d9b48c', '') + circle(39, 55, 9.5, '#fff4e0') + circle(61, 55, 9.5, '#fff4e0') +
        face({ y: 55, gap: 11, mouth: 'beak', mouthY: 7, cheeks: false });
    }],
    ['panda', 'Panda', 25, function () {
      return shirt('#3ddc97') + circle(29, 35, 9, '#2a2a33') + circle(71, 35, 9, '#2a2a33') + head('#ffffff') +
        oval(39, 56, 7.5, 9.5, '#2a2a33', ' transform="rotate(25 39 56)"') + oval(61, 56, 7.5, 9.5, '#2a2a33', ' transform="rotate(-25 61 56)"') +
        face({ ink: '#fff', mouth: 'none' }) + oval(50, 64, 3, 2.2, INK, '') + line('M46 68 Q50 72 54 68', INK, 1.8);
    }],
    ['koala', 'Koala', 30, function () {
      return shirt('#ffb199') + circle(25, 42, 13, '#a9b3c3') + circle(75, 42, 13, '#a9b3c3') + circle(25, 42, 7, '#f4e6ee', '') + circle(75, 42, 7, '#f4e6ee', '') +
        head('#a9b3c3') + face({ y: 52, mouth: 'none' }) + oval(50, 63, 5.5, 7, '#3b3346', '') + line('M45 73 Q50 77 55 73', INK, 1.8);
    }],
    ['lion', 'Lion', 35, function () {
      var mane = '';
      for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; mane += circle(50 + Math.cos(a) * 28, 56 + Math.sin(a) * 28, 10, '#e2762a', ''); }
      return shirt('#9ad7ff') + mane + circle(33, 36, 6, '#ffc94d') + circle(67, 36, 6, '#ffc94d') +
        circle(50, 56, 24, '#ffc94d', S + ' class="av-head"') + oval(50, 66, 10, 7, '#fff1c9', '') + face({ y: 54, gap: 9, mouth: 'muzzle', mouthY: 8 });
    }, 26],
    ['unicorn', 'Unicorn', 45, function () {
      return shirt('#d9c2ff') + path('M32 34 Q16 50 22 78 Q30 64 30 50Z', '#ff8ad8') + path('M30 40 Q22 60 32 76 Q34 60 36 48Z', '#9ad7ff') +
        path('M36 40 L34 26 L44 33Z', '#ffffff') + path('M64 40 L66 26 L56 33Z', '#ffffff') + head('#ffffff') +
        path('M44 32 L50 4 L56 32Z', '#ffcf33') + line('M46.5 24 L53 21 M45.5 29 L54.5 26 M48 16 L52 14', '#e2a400', 1.6) +
        path('M34 36 Q44 26 58 33 Q46 34 40 44Z', '#ff8ad8') + face();
    }],
    ['dragon', 'Dragon', 70, function () {
      return shirt('#ffcf33') + path('M30 38 Q22 22 30 14 Q32 26 40 32Z', '#ffe08a') + path('M70 38 Q78 22 70 14 Q68 26 60 32Z', '#ffe08a') +
        path('M18 60 L8 52 L20 50Z', '#3fb98f') + path('M82 60 L92 52 L80 50Z', '#3fb98f') + head('#4fd1a5') +
        path('M44 31 L50 24 L56 31Z', '#3fb98f') + oval(50, 68, 13, 8, '#bff5dc', '') + face({ y: 53, mouth: 'none' }) +
        circle(46, 66, 1.4, INK, '') + circle(54, 66, 1.4, INK, '') + line('M43 72 Q50 77 57 72', INK, 2);
    }],
    ['robot', 'Robot', 100, function () {
      return shirt('#9aa6b8') + line('M50 32 L50 18', INK, 2.5) + circle(50, 15, 4.5, '#ff5c5c') +
        '<rect class="av-head" x="22" y="32" width="56" height="48" rx="15" fill="#c3cfe0"' + S + '/>' + oval(20, 56, 3.5, 8, '#9aa6b8') + oval(80, 56, 3.5, 8, '#9aa6b8') +
        face({ y: 54, gap: 11, mouth: 'none' }) + '<rect x="40" y="64" width="20" height="7" rx="3.5" fill="#fff"' + S + '/>' + line('M45 64 V71 M50 64 V71 M55 64 V71', INK, 1.3);
    }, 32]
  ];

  /* ---------- Hats, drawn for a head whose top is at y = 30 ---------- */
  var HAT = [
    ['', 'No hat', 0, null],
    ['cap', 'Cap', 1, function () {
      return path('M26 42 Q25 15 50 15 Q75 15 74 42Z', '#4c9bff') + path('M60 41 Q82 35 90 42 Q80 48 60 45Z', '#2f74d6') + circle(50, 15, 2.6, '#ffcf33') + line('M50 17 L50 41', '#2f74d6', 1.6);
    }],
    ['beanie', 'Beanie', 3, function () {
      return path('M25 42 Q24 12 50 12 Q76 12 75 42Z', '#ff5c5c') + line('M30 24 Q50 18 70 24 M27 32 Q50 26 73 32', '#ff9a9a', 3) +
        '<rect x="22" y="36" width="56" height="10" rx="5" fill="#ffd0d0"' + S + '/>' + circle(50, 10, 6, '#fff');
    }],
    ['bow', 'Bow', 5, function () {
      return '<g transform="rotate(12 66 31)">' + path('M66 31 L55 22 Q52 31 55 40Z', '#ff5c8a') + path('M66 31 L77 22 Q80 31 77 40Z', '#ff5c8a') + circle(66, 31, 3.6, '#ff8fb3') + '</g>';
    }],
    ['party', 'Party hat', 8, function () {
      return '<g transform="rotate(-12 50 36)">' + path('M36 38 L50 2 L64 38Z', '#c79bff') + line('M41 26 L56 22 M45 15 L53 13 M38 34 L61 30', '#ffcf33', 3) +
        circle(50, 3, 4.5, '#ff5c8a') + '</g>';
    }],
    ['tophat', 'Top hat', 12, function () {
      return '<rect x="36" y="6" width="28" height="31" rx="3" fill="#3a2a4a"' + S + '/>' + '<rect x="36" y="27" width="28" height="6" fill="#ff5c5c"' + S + '/>' + oval(50, 37, 22, 4.5, '#3a2a4a');
    }],
    ['headphones', 'Headphones', 18, function () {
      return line('M24 56 Q20 18 50 18 Q80 18 76 56', INK, 7) + line('M24 56 Q20 18 50 18 Q80 18 76 56', '#ff5c8a', 3.5) +
        '<rect x="15" y="46" width="12" height="20" rx="5" fill="#ff5c8a"' + S + '/>' + '<rect x="73" y="46" width="12" height="20" rx="5" fill="#ff5c8a"' + S + '/>';
    }],
    ['sunhat', 'Sun hat', 25, function () {
      return oval(50, 37, 34, 7, '#ffd98a') + path('M32 37 Q31 15 50 15 Q69 15 68 37Z', '#ffd98a') + '<rect x="32" y="30" width="36" height="5" fill="#ff8ad8"' + S + '/>' +
        circle(64, 31, 3.6, '#fff') + circle(64, 31, 1.6, '#ffcf33', '');
    }],
    ['flowers', 'Flower crown', 35, function () {
      return line('M24 40 Q50 22 76 40', '#3fb86b', 3) + [[27, 38, '#ff8ad8'], [37, 31, '#ffcf33'], [50, 28, '#4cc3ff'], [63, 31, '#ff5c5c'], [73, 38, '#c79bff']].map(function (f) {
        return circle(f[0], f[1], 5.2, f[2]) + circle(f[0], f[1], 2, '#fff7c2', '');
      }).join('');
    }],
    ['grad', 'Graduation cap', 45, function () {
      return path('M34 27 L34 38 Q50 43 66 38 L66 27Z', '#3a2a4a') + path('M20 23 L50 12 L80 23 L50 34Z', '#3a2a4a') + line('M50 23 L74 27 L74 38', '#ffcf33', 2.2) + circle(74, 39, 2.4, '#ffcf33', '');
    }],
    ['wizard', 'Wizard hat', 70, function () {
      return path('M30 38 Q44 22 58 -2 Q62 20 70 38Z', '#6b4ad6') + oval(50, 38, 27, 5.5, '#6b4ad6') +
        '<text x="46" y="28" font-size="9" text-anchor="middle" fill="#ffcf33">★</text><text x="58" y="20" font-size="6" text-anchor="middle" fill="#ffcf33">★</text>';
    }],
    ['crown', 'Crown', 100, function () {
      return path('M29 38 L28 16 L39 26 L50 11 L61 26 L72 16 L71 38Z', '#ffcf33') + circle(50, 30, 3, '#ff5c5c') + circle(38, 32, 2.4, '#4cc3ff') + circle(62, 32, 2.4, '#3ddc97');
    }]
  ];

  /* ---------- Instruments, held at the bottom right (the same place for everyone) ---------- */
  var INST = [
    ['', 'No instrument', 0, null],
    ['guitar', 'Guitar', 0, function () {
      return '<g transform="translate(84 80) rotate(35)">' + '<rect x="-2.2" y="-28" width="4.4" height="20" rx="1.5" fill="#7a4423"' + S + '/>' + '<rect x="-3.5" y="-33" width="7" height="7" rx="2" fill="#3a2a4a"' + S + '/>' +
        path('M0 -10 Q-9 -11 -8 -3 Q-7 1 -10 5 Q-12 14 0 14 Q12 14 10 5 Q7 1 8 -3 Q9 -11 0 -10Z', '#ff8a3d') + circle(0, 0, 2.8, INK, '') + '</g>';
    }],
    ['ukulele', 'Ukulele', 3, function () {
      return '<g transform="translate(84 82) rotate(35)">' + '<rect x="-1.8" y="-22" width="3.6" height="15" rx="1.5" fill="#a06a3c"' + S + '/>' +
        path('M0 -8 Q-7 -9 -6 -2 Q-5 1 -7 4 Q-9 11 0 11 Q9 11 7 4 Q5 1 6 -2 Q7 -9 0 -8Z', '#ffd27a') + circle(0, 0, 2.2, INK, '') + '</g>';
    }],
    ['drum', 'Drum', 5, function () {
      return '<g transform="translate(82 86)">' + path('M-13 -5 L-13 7 Q0 12 13 7 L13 -5Z', '#ff5c5c') + line('M-13 -1 L-6 7 L0 -1 L6 7 L13 -1', '#ffcf33', 2) +
        oval(0, -5, 13, 4, '#fff') + line('M-6 -10 L-16 -22 M6 -10 L14 -22', '#a06a3c', 2.6) + '</g>';
    }],
    ['maracas', 'Maracas', 8, function () {
      return '<g transform="translate(84 84)">' + line('M-4 4 L-9 14 M4 4 L9 14', '#a06a3c', 3) +
        oval(-5, -4, 6, 8, '#3ddc97', S + ' transform="rotate(-20 -5 -4)"') + oval(5, -4, 6, 8, '#ff8ad8', S + ' transform="rotate(20 5 -4)"') + '</g>';
    }],
    ['keys', 'Keyboard', 12, function () {
      var k = ''; for (var i = 0; i < 6; i++) k += '<rect x="' + (-12 + i * 4) + '" y="-5" width="4" height="10" fill="#fff" stroke="' + INK + '" stroke-width="1"/>';
      [1, 2, 4].forEach(function (i) { k += '<rect x="' + (-9.2 + i * 4 - 4) + '" y="-5" width="2.4" height="6" fill="' + INK + '"/>'; });
      return '<g transform="translate(82 86) rotate(-12)">' + '<rect x="-15" y="-9" width="30" height="16" rx="3" fill="#4c9bff"' + S + '/>' + k + '</g>';
    }],
    ['mic', 'Microphone', 18, function () {
      return '<g transform="translate(84 82) rotate(25)">' + '<rect x="-2.6" y="-3" width="5.2" height="18" rx="2.4" fill="#3a2a4a"' + S + '/>' +
        circle(0, -9, 7, '#c3cfe0') + line('M-5 -11 L5 -11 M-6 -7 L6 -7 M-2 -15 L-2 -3 M2 -15 L2 -3', '#8b97aa', 1) + '</g>';
    }],
    ['trumpet', 'Trumpet', 25, function () {
      return '<g transform="translate(82 84) rotate(-18)">' + path('M-15 -1.8 L5 -1.8 L14 -9 L14 9 L5 1.8 L-15 1.8Z', '#ffcf33') +
        '<rect x="-7" y="-7" width="3" height="5" fill="#ffcf33"' + S + '/><rect x="-2" y="-7" width="3" height="5" fill="#ffcf33"' + S + '/>' + '</g>';
    }],
    ['flute', 'Flute', 35, function () {
      return '<g transform="translate(80 84) rotate(-30)">' + '<rect x="-17" y="-2" width="34" height="4" rx="2" fill="#dfe6f0"' + S + '/>' +
        [-8, -3, 2, 7].map(function (x) { return circle(x, 0, 0.9, INK, ''); }).join('') + '</g>';
    }],
    ['violin', 'Violin', 45, function () {
      return '<g transform="translate(84 82) rotate(28)">' + '<rect x="-1.6" y="-24" width="3.2" height="14" fill="#3a2a4a"' + S + '/>' + circle(0, -25, 2.6, '#a8562c') +
        path('M0 -11 Q-7 -12 -7 -5 Q-7 -2 -5 0 Q-9 3 -8 8 Q-7 13 0 13 Q7 13 8 8 Q9 3 5 0 Q7 -2 7 -5 Q7 -12 0 -11Z', '#c4632e') +
        line('M-3 -2 Q-2 2 -3 5 M3 -2 Q2 2 3 5', INK, 1.1) + '</g>' + line('M68 72 L98 92', '#a06a3c', 1.8);
    }],
    ['banjo', 'Banjo', 70, function () {
      return '<g transform="translate(84 84) rotate(35)">' + '<rect x="-1.8" y="-27" width="3.6" height="18" rx="1.4" fill="#7a4423"' + S + '/>' +
        circle(0, 0, 10.5, '#a06a3c') + circle(0, 0, 7.8, '#fff6e0') + line('M-1.4 -26 L-1.4 6 M0 -26 L0 6 M1.4 -26 L1.4 6', '#8b97aa', 0.7) + '<rect x="-3.5" y="3" width="7" height="2.4" fill="#7a4423"/>' + '</g>';
    }],
    ['sax', 'Saxophone', 100, function () {
      return '<g transform="translate(82 80)">' + line('M-4 -18 L-3 6 Q-2 14 6 14 Q13 14 13 6 L13 1', INK, 7.5) + line('M-4 -18 L-3 6 Q-2 14 6 14 Q13 14 13 6 L13 1', '#ffcf33', 4.5) +
        oval(13, 0, 5, 2.4, '#ffcf33') + line('M-4 -18 L-9 -21', INK, 2.4) + circle(-3, -6, 1, INK, '') + circle(-2.6, -1, 1, INK, '') + '</g>';
    }]
  ];

  /* Saved looks from before the drawings used emoji: turn them into the new ids. */
  var OLD = {
    '🧒': 'sami', '👧': 'lina', '👦': 'omar', '🐱': 'cat', '🐶': 'dog', '🦊': 'fox', '🐼': 'panda', '🦄': 'unicorn', '🐲': 'dragon',
    '🧢': 'cap', '🎀': 'bow', '🎩': 'tophat', '👒': 'sunhat', '🤠': 'sunhat', '🎓': 'grad', '👑': 'crown',
    '🎸': 'guitar', '🥁': 'drum', '🎹': 'keys', '🎺': 'trumpet', '🎻': 'violin', '🪕': 'banjo', '🎷': 'sax'
  };
  var LISTS = { who: WHO, hat: HAT, inst: INST };
  function find(part, id) { return LISTS[part].filter(function (x) { return x[0] === id; })[0]; }

  function hatFor(who, hat) {
    var h = find('hat', hat), w = find('who', who);
    if (!h || !h[3]) return '';
    var top = (w && w[4]) || TOP;
    return '<g class="av-hat" transform="translate(0 ' + (top - TOP) + ')">' + h[3]() + '</g>';
  }
  function svgOpen(box, cls) { return '<svg class="' + cls + '" viewBox="' + box + '" aria-hidden="true" focusable="false" overflow="visible">'; }

  /* The whole avatar: the character inside the circle, then the hat and the instrument on top. */
  function picture(look) {
    var w = find('who', look.who) || WHO[0], inst = find('inst', look.inst), clip = 'av-clip-' + (++uid);
    return svgOpen('0 0 100 100', 'av-art') +
      '<defs><clipPath id="' + clip + '"><circle cx="50" cy="50" r="49"/></clipPath></defs>' +
      '<g class="av-who" clip-path="url(#' + clip + ')">' + w[3]() + '</g>' +
      hatFor(w[0], look.hat) +
      (inst && inst[3] ? '<g class="av-inst" transform="translate(84 84) scale(1.3) translate(-84 -84)">' + inst[3]() + '</g>' : '') + '</svg>';
  }
  /* A small picture of one choice, for the dress-up buttons. */
  function icon(part, id) {
    var x = find(part, id);
    if (!x || !x[3]) return '';
    if (part === 'who') return svgOpen('6 4 88 92', 'av-icon') + x[3]() + '</svg>';
    if (part === 'hat') return svgOpen('12 -4 76 76', 'av-icon') + x[3]() + '</svg>';
    return svgOpen('60 58 42 42', 'av-icon') + x[3]() + '</svg>';
  }

  MG.avatarArt = { WHO: WHO, HAT: HAT, INST: INST, OLD: OLD, TOP: TOP, find: find, picture: picture, icon: icon };
}());
