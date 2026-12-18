/* Melody Painter's picture helpers, shared by the game and the Paint Studio:
   the rainbow note ladder, the painted line, the note beads and the moving playhead.
   Row 0 is the bottom of the canvas (the lowest note), the top row is the highest. */
(function () {
  'use strict';
  var MG = (window.MG = window.MG || {});

  /* One colour per letter, the same as the rainbow piano. */
  var LETTER_COLORS = { C: '#ff5c5c', D: '#ff9f43', E: '#ffd93d', F: '#6bd66b', G: '#3ddcc8', A: '#4c9bff', B: '#b37bff' };
  var NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  /* On a small screen the canvas is shrunk, so beads, letters and lines are drawn bigger (K). */
  var K = 1;
  function fitTo(canvas, most) {
    var w = canvas.getBoundingClientRect().width;
    K = w ? Math.max(1, Math.min(most || 2.4, canvas.width / w * 0.8)) : 1;
    return K;
  }
  function name(midi) { return NAMES[((midi % 12) + 12) % 12]; }
  function color(midi) { return LETTER_COLORS[name(midi)[0]]; }

  /* The y of a row: row 0 at the bottom edge, the top row at the top edge (as the game measures). */
  function rowY(row, rows, H) { return H - row * H / (rows - 1); }
  function rowOf(y, rows, H) { return Math.max(0, Math.min(rows - 1, Math.round((1 - y / H) * (rows - 1)))); }

  /* Soft coloured bands, one per note, and the letters down the left side. */
  function ladder(ink, W, H, scale, opts) {
    opts = opts || {};
    var rows = scale.length, band = H / (rows - 1), r = Math.min(11 * K, band * 0.46);
    ink.save();
    for (var k = 0; k < rows; k++) {
      var y = rowY(k, rows, H);
      ink.fillStyle = color(scale[k]);
      ink.globalAlpha = k % 2 ? 0.07 : 0.12;
      ink.fillRect(0, y - band / 2, W, band);
    }
    ink.globalAlpha = 1;
    if (opts.labels !== false) {
      ink.font = '700 ' + Math.round(r * 1.35) + 'px Fredoka, Nunito, sans-serif';
      ink.textAlign = 'center';
      ink.textBaseline = 'middle';
      for (var j = 0; j < rows; j++) {
        var cy = Math.max(r + 2, Math.min(H - r - 2, rowY(j, rows, H)));
        ink.fillStyle = color(scale[j]);
        ink.beginPath();
        ink.arc(r + 7, cy, r, 0, Math.PI * 2);
        ink.fill();
        ink.fillStyle = '#1d1633';
        ink.fillText(name(scale[j]), r + 7, cy + 1);
      }
    }
    ink.restore();
  }

  /* A painted line, in a rainbow from left to right or in one colour. */
  function line(ink, points, W, colour, width) {
    if (points.length < 2) return;
    ink.save();
    if (colour) ink.strokeStyle = colour;
    else {
      var grad = ink.createLinearGradient(0, 0, W, 0);
      ['#ff5c8a', '#ffcf33', '#3ddc97', '#4cc3ff', '#c79bff'].forEach(function (c, i) { grad.addColorStop(i / 4, c); });
      ink.strokeStyle = grad;
    }
    ink.lineWidth = (width || 14) * Math.min(K, 1.6);
    ink.lineCap = 'round';
    ink.lineJoin = 'round';
    ink.beginPath();
    points.forEach(function (p, i) { if (i) ink.lineTo(p.x, p.y); else ink.moveTo(p.x, p.y); });
    ink.stroke();
    ink.restore();
  }

  /* Beads: { x, y, midi, mark } where mark is 'wrong', 'right' or 'mystery'.
     The bead that is sounding (active) grows and shines. */
  function beads(ink, list, active, H) {
    ink.save();
    list.forEach(function (b, i) {
      var on = i === active, r = (on ? 21 : 14) * K, y = Math.max(r + 2, Math.min(H - r - 2, b.y));
      if (on) {
        ink.fillStyle = 'rgba(255,255,255,.35)';
        ink.beginPath();
        ink.arc(b.x, y, r + 10 * K, 0, Math.PI * 2);
        ink.fill();
      }
      ink.fillStyle = b.mark === 'mystery' ? '#e9e4ff' : b.mark === 'wrong' ? '#ff5c5c' : color(b.midi);
      ink.strokeStyle = b.mark === 'wrong' ? '#fff' : b.mark === 'right' ? '#3ddc97' : '#1d1633';
      ink.lineWidth = (b.mark ? 4 : 3) * K;
      ink.beginPath();
      ink.arc(b.x, y, r, 0, Math.PI * 2);
      ink.fill();
      ink.stroke();
      if (b.label) {
        ink.fillStyle = '#1d1633';
        ink.font = '800 ' + Math.round((on ? 18 : 14) * K) + 'px Fredoka, Nunito, sans-serif';
        ink.textAlign = 'center';
        ink.textBaseline = 'middle';
        ink.fillText(b.label, b.x, y + 1);
      }
    });
    ink.restore();
  }

  function playhead(ink, x, H) {
    ink.save();
    ink.strokeStyle = 'rgba(255,255,255,.75)';
    ink.lineWidth = 4 * K;
    ink.setLineDash([10 * K, 8 * K]);
    ink.beginPath();
    ink.moveTo(x, 0);
    ink.lineTo(x, H);
    ink.stroke();
    ink.restore();
  }

  MG.paintArt = { fitTo: fitTo, color: color, name: name, rowY: rowY, rowOf: rowOf, ladder: ladder, line: line, beads: beads, playhead: playhead, LETTER_COLORS: LETTER_COLORS };
})();
