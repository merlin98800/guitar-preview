/* A guitar neck you can tap, for CAGED Map, Capo & Key and Tab Reader.
   Strings are numbered 0 (low E) to 5 (high E), and drawn like tab: high E on top.
   MG.neck.draw(box, { from, to, dots: [{ s, f, text, cls }], capo, tap(s, f, event) }) */
(function () {
  'use strict';
  var MG = window.MG, el = MG.el;
  var OPEN = [40, 45, 50, 55, 59, 64];
  var NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

  function midi(s, f) { return OPEN[s] + f; }
  function draw(box, o) {
    o = o || {};
    var from = o.from || 0, to = o.to == null ? 12 : o.to, dots = {};
    (o.dots || []).forEach(function (d) { dots[d.s + ':' + d.f] = d; });
    var rows = [];
    for (var s = 5; s >= 0; s--) {
      var cells = [];
      for (var f = from; f <= to; f++) {
        var d = dots[s + ':' + f];
        cells.push(el('button', {
          type: 'button', class: 'nk-cell' + (f === 0 ? ' is-open' : '') + (o.capo && f < o.capo && f > 0 ? ' is-capoed' : '') + (d ? ' has-dot ' + (d.cls || '') : ''),
          'data-s': String(s), 'data-f': String(f), 'aria-label': 'String ' + (6 - s) + ', ' + (f ? 'fret ' + f : 'open'), disabled: !!o.locked
        }, d ? el('span', { class: 'nk-dot' }, d.text || '') : null));
      }
      rows.push(el('div', { class: 'nk-row', style: '--w:' + (3.4 - s * 0.4) + 'px' }, cells));
    }
    var nums = [];
    for (var k = from; k <= to; k++) nums.push(el('span', { class: [3, 5, 7, 9, 12, 15].indexOf(k) >= 0 ? 'is-dot' : '' }, k ? String(k) : '0'));
    var neck = el('div', { class: 'nk' + (from === 0 ? ' has-nut' : ''), style: '--frets:' + (to - from + 1) }, rows.concat([el('div', { class: 'nk-nums', 'aria-hidden': 'true' }, nums)]));
    if (o.capo) {
      var capo = el('div', { class: 'nk-capo', 'aria-hidden': 'true', style: '--at:' + (o.capo - from) }, el('span', {}, 'Capo ' + o.capo));
      neck.appendChild(capo);
    }
    box.replaceChildren(neck);
    // If the neck is wider than its box (phones), scroll so the marked notes are in view
    var marked = neck.querySelectorAll('.has-dot');
    if (marked.length && box.scrollWidth > box.clientWidth) {
      var lo = Infinity, hi = -Infinity;
      marked.forEach(function (c) { lo = Math.min(lo, c.offsetLeft); hi = Math.max(hi, c.offsetLeft + c.offsetWidth); });
      box.scrollLeft = Math.max(0, (lo + hi) / 2 - box.clientWidth / 2);
    }
    if (o.tap) neck.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('.nk-cell');
      if (!b || b.disabled) return;
      e.preventDefault();
      o.tap(+b.dataset.s, +b.dataset.f, e);
    });
    return neck;
  }
  function cell(box, s, f) { return box.querySelector('.nk-cell[data-s="' + s + '"][data-f="' + f + '"]'); }
  function flash(box, s, f, cls, ms) {
    var c = cell(box, s, f);
    if (!c) return;
    c.classList.remove(cls);
    void c.offsetWidth;
    c.classList.add(cls);
    if (ms) setTimeout(function () { c.classList.remove(cls); }, ms);
  }
  /* The five CAGED shapes as their open chords: [string, fret, root?], with the open chord's
     root (pitch class) and the string its main root is on. */
  var CAGED = {
    C: { pc: 0, rootString: 1, notes: [[1, 3, 1], [2, 2], [3, 0], [4, 1, 1], [5, 0]] },
    A: { pc: 9, rootString: 1, notes: [[1, 0, 1], [2, 2], [3, 2, 1], [4, 2], [5, 0]] },
    G: { pc: 7, rootString: 0, notes: [[0, 3, 1], [1, 2], [2, 0], [3, 0, 1], [4, 0], [5, 3, 1]] },
    E: { pc: 4, rootString: 0, notes: [[0, 0, 1], [1, 2], [2, 2, 1], [3, 1], [4, 0], [5, 0, 1]] },
    D: { pc: 2, rootString: 2, notes: [[2, 0, 1], [3, 2], [4, 3, 1], [5, 2]] }
  };
  /* How far up the neck a shape moves for a chord (0 to 11 frets), and its notes there. */
  function shift(shape, pc) { return (pc - CAGED[shape].pc + 12) % 12; }
  function place(shape, pc) {
    var k = shift(shape, pc);
    return CAGED[shape].notes.map(function (n) { return { s: n[0], f: n[1] + k, root: !!n[2] }; });
  }
  MG.neck = { OPEN: OPEN, NAMES: NAMES, CAGED: CAGED, shift: shift, place: place, midi: midi, draw: draw, cell: cell, flash: flash, name: function (m) { return NAMES[((m % 12) + 12) % 12]; } };
})();
