/* Draws measures with VexFlow.
   Item: { units, rest, midi, tie, ref }
     units: length in sixteenths (16 = whole note); must be a single note value
     midi:  WRITTEN pitch (omit on the rhythm line)
     tie:   true when tied to the next item
     ref:   any value handed back with the drawn position */
(function () {
  'use strict';
  var MG = (window.MG = window.MG || {});
  var serial = 0;

  var VALUES = {
    16: ['w', 0, 'Whole'], 12: ['h', 1, 'Dotted half'], 8: ['h', 0, 'Half'],
    6: ['q', 1, 'Dotted quarter'], 4: ['q', 0, 'Quarter'], 3: ['8', 1, 'Dotted eighth'],
    2: ['8', 0, 'Eighth'], 1: ['16', 0, 'Sixteenth']
  };
  var SHARPS = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];

  function midiToKey(midi) {
    return SHARPS[midi % 12] + '/' + (Math.floor(midi / 12) - 1);
  }

  function makeNote(VF, item, rhythmLine) {
    var v = VALUES[item.units];
    var key = rhythmLine ? 'b/4' : item.rest ? (item.units === 16 ? 'd/5' : 'b/4') : midiToKey(item.midi);
    var opts = { keys: [key], duration: v[0] + (item.rest ? 'r' : ''), dots: v[1] };
    if (item.rest && item.units === 16) opts.align_center = true;
    if (rhythmLine) opts.stem_direction = 1; else opts.auto_stem = true;
    var note = new VF.StaveNote(opts);
    if (v[1]) VF.Dot.buildAndAttach([note], { all: true });
    note.setAttribute('id', 'mg' + (++serial));
    return note;
  }

  /* opts: { rhythmLine, minNoteWidth, closed, top, rowHeight, oneRow }
     Returns [{ item, el, x, y, row }] in order. */
  function render(container, measures, opts) {
    opts = opts || {};
    var VF = window.Vex.Flow;
    container.textContent = '';
    var avail = Math.max(280, container.clientWidth - 2);
    var rowHeight = opts.rowHeight || 190;
    var top = opts.top === undefined ? 45 : opts.top;
    var minNote = opts.minNoteWidth || 34;
    var HEAD = 85; // clef + time signature

    // Choose how many measures share a row.
    var rows = [];
    var row = null;
    measures.forEach(function (items, i) {
      var need = Math.max(150, items.length * minNote + 40);
      var head = row ? 0 : HEAD;
      if (!row || (!opts.oneRow && row.need + need > avail)) {
        row = { list: [], need: HEAD };
        head = HEAD;
        rows.push(row);
      }
      row.list.push({ items: items, need: need, index: i, head: row.list.length ? 0 : head });
      row.need += need;
    });

    var width = rows.reduce(function (w, r) { return Math.max(w, r.need); }, avail);
    var renderer = new VF.Renderer(container, VF.Renderer.Backends.SVG);
    renderer.resize(width, rows.length * rowHeight);
    var context = renderer.getContext();
    var drawn = [];
    var svg = container.querySelector('svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', describe(measures));

    rows.forEach(function (r, rowIndex) {
      var x = 0;
      var y = rowIndex * rowHeight + top;
      var extra = (Math.max(avail, r.need) - r.need) / r.list.length;
      // Do not stretch a short last row across the whole page.
      if (extra > 220) extra = 220;
      r.list.forEach(function (m) {
        var w = m.need + m.head + extra - (m.head ? 1 : 0);
        var stave = new VF.Stave(x, y, w);
        if (opts.rhythmLine) {
          stave.setConfigForLines([0, 1, 2, 3, 4].map(function (n) { return { visible: n === 2 }; }));
        }
        if (m.head) stave.addClef(opts.rhythmLine ? 'percussion' : 'treble');
        if (m.index === 0) stave.addTimeSignature('4/4');
        if (m.index === measures.length - 1 && opts.closed) stave.setEndBarType(VF.Barline.type.END);
        stave.setContext(context).draw();

        if (m.items.length) {
          var notes = m.items.map(function (it) { return makeNote(VF, it, opts.rhythmLine); });
          var voice = new VF.Voice({ num_beats: 4, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT);
          voice.addTickables(notes);
          if (!opts.rhythmLine) VF.Accidental.applyAccidentals([voice], 'C');
          var beams = beamGroups(m.items, notes).map(function (g) {
            return new VF.Beam(g, !opts.rhythmLine);
          });
          var inner = stave.getNoteEndX() - stave.getNoteStartX() - 20;
          // A low softmax factor spaces short notes widely enough for labels.
          new VF.Formatter({ softmaxFactor: opts.rhythmLine ? 2 : 10 })
            .joinVoices([voice]).format([voice], inner);
          voice.draw(context, stave);
          beams.forEach(function (b) { b.setContext(context).draw(); });
          notes.forEach(function (note, i) {
            drawn.push({
              item: m.items[i], note: note, el: note.getSVGElement(),
              x: (note.getNoteHeadBeginX() + note.getNoteHeadEndX()) / 2, y: y, row: rowIndex
            });
          });
        }
        x += w;
      });
    });

    drawn.forEach(function (d, i) {
      var next = drawn[i + 1];
      if (!d.item.tie || !next) return;
      var pairs = d.row === next.row ? [[d.note, next.note]] : [[d.note, undefined], [undefined, next.note]];
      pairs.forEach(function (p) {
        new VF.StaveTie({
          first_note: p[0], last_note: p[1], first_indices: [0], last_indices: [0]
        }).setContext(context).draw();
      });
    });
    return drawn;
  }

  /* Beam consecutive eighths/sixteenths that lie within the same beat. */
  function beamGroups(items, notes) {
    var groups = [];
    var group = [];
    var beat = -1;
    var pos = 0;
    function flush() {
      if (group.length > 1) groups.push(group);
      group = [];
    }
    items.forEach(function (it, i) {
      var b = Math.floor(pos / 4);
      if (it.rest || it.units > 3 || b !== beat) flush();
      if (!it.rest && it.units <= 3) group.push(notes[i]);
      beat = b;
      pos += it.units;
    });
    flush();
    return groups;
  }

  function describe(measures) {
    if (!measures.some(function (m) { return m.length; })) return 'Empty staff in 4/4';
    return measures.map(function (m, i) {
      return 'Measure ' + (i + 1) + ': ' + m.map(function (it) {
        var name = VALUES[it.units][2].toLowerCase();
        if (it.rest) return name + ' rest';
        return name + (it.midi === undefined ? ' note' : ' ' + midiToKey(it.midi).replace('/', '').toUpperCase()) +
          (it.tie ? ' tied' : '');
      }).join(', ');
    }).join('. ');
  }

  /* Splits an ordered list of { units, rest, midi } into 4/4 measures.
     Notes crossing a barline become tied notes; rests are simply divided. */
  function layout(events) {
    var measures = [[]];
    var pos = 0;
    events.forEach(function (ev, index) {
      var left = ev.units;
      var pieces = [];
      while (left > 0) {
        if (pos === 16) { measures.push([]); pos = 0; }
        var chunk = Math.min(left, 16 - pos);
        var parts = VALUES[chunk] ? [chunk] : decompose(chunk);
        // Before a barline put short values first; after it, long values first.
        if (chunk < left) parts.reverse();
        parts.forEach(function (units) {
          var item = { units: units, rest: !!ev.rest, midi: ev.midi, tie: false, ref: index };
          measures[measures.length - 1].push(item);
          pieces.push(item);
        });
        pos += chunk;
        left -= chunk;
      }
      if (!ev.rest) pieces.slice(0, -1).forEach(function (p) { p.tie = true; });
    });
    return measures;
  }

  function decompose(units) {
    var out = [];
    [16, 12, 8, 6, 4, 3, 2, 1].forEach(function (v) {
      while (units >= v) { out.push(v); units -= v; }
    });
    return out;
  }

  MG.notation = { render: render, layout: layout, VALUES: VALUES, midiToKey: midiToKey };
})();
