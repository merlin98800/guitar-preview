/* Construct Your Song
   Every event stores the WRITTEN pitch. Guitar sounds one octave lower than
   written, so the whole song follows the selected instrument. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var MAX_UNITS = 32 * 16; // 32 measures
  var MAX_SONGS = 20;

  var DURATIONS = [
    { units: 16, name: 'Whole' }, { units: 8, name: 'Half' }, { units: 4, name: 'Quarter' },
    { units: 2, name: 'Eighth' }, { units: 1, name: 'Sixteenth' }
  ];
  var NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  // Sounding pitch of each open string, highest string first (as in tablature).
  var STRINGS = [[64, 'E'], [59, 'B'], [55, 'G'], [50, 'D'], [45, 'A'], [40, 'E']];
  var COLORS = ['#c79bff', '#74c7ff', '#8ff0b0', '#ffc46b', '#ff8a4c', '#ff5a4f'];
  // Written pitches in E minor pentatonic, which are easy to make sound good.
  var IDEA_NOTES = [64, 67, 69, 71, 74, 76, 79];

  var events = [], history = [], base = 4, dotted = false, instrument = 'guitar';
  var drawn = [], run = null, keys = {};

  function units() { return dotted ? base * 1.5 : base; }
  function secondsPerUnit() { return 60 / +$('#tempo').value / 4; }
  function sounding(midi) { return instrument === 'guitar' ? midi - 12 : midi; }
  function sum(list) { return list.reduce(function (n, e) { return n + e.units; }, 0); }
  function totalUnits() { return sum(events); }
  function name(midi) { return NAMES[midi % 12] + (Math.floor(midi / 12) - 1); }

  /* What will be heard: [{ at, dur (seconds), midi (sounding) }] */
  function schedule() {
    var at = 0, spu = secondsPerUnit(), out = [];
    events.forEach(function (e) {
      if (!e.rest) out.push({ at: at * spu, dur: e.units * spu, midi: sounding(e.midi) });
      at += e.units;
    });
    return out;
  }

  /* One star for each goal. */
  function goals(list) {
    var full = Math.floor(sum(list) / 16);
    var lengths = {};
    list.forEach(function (e) { lengths[e.units] = true; });
    return [
      full >= 1,
      Object.keys(lengths).length >= 3 && list.some(function (e) { return e.rest; }),
      full >= 4
    ];
  }

  /* A four-measure melody that moves by small steps and ends on E. */
  function makeIdea() {
    var shapes = [[4, 4, 4, 4], [4, 2, 2, 8], [6, 2, 4, 4], [2, 2, 4, 8], [8, 4, 4]];
    var out = [], at = 2;
    for (var m = 0; m < 4; m++) {
      (m === 3 ? [4, 4, 8] : MG.pick(shapes)).forEach(function (u) {
        at = Math.max(0, Math.min(IDEA_NOTES.length - 1, at + MG.pick([-1, -1, 0, 1, 1, 2, -2])));
        out.push({ units: u, midi: IDEA_NOTES[at] });
      });
    }
    out[out.length - 1].midi = 64;
    return out;
  }

  /* Checks songs loaded from storage, which may be damaged or out of date. */
  function clean(list) {
    if (!Array.isArray(list)) return [];
    var out = [], total = 0;
    list.forEach(function (e) {
      if (!e || [1, 2, 3, 4, 6, 8, 12, 16, 24].indexOf(e.units) < 0) return;
      if (!e.rest && !(Number.isInteger(e.midi) && e.midi >= 52 && e.midi <= 88)) return;
      if (total + e.units > MAX_UNITS) return;
      total += e.units;
      out.push(e.rest ? { units: e.units, rest: true } : { units: e.units, midi: e.midi });
    });
    return out;
  }

  MG.compose = { schedule: schedule, events: function () { return events; }, goals: goals, makeIdea: makeIdea, clean: clean };

  function beatText(u) {
    var beats = u / 4;
    var text = { 0.25: '¼', 0.5: '½', 0.75: '¾', 1.5: '1½' }[beats] || String(beats);
    return text + (beats <= 1 ? ' beat' : ' beats');
  }

  /* ---------- Drawing ---------- */
  function noteIcon(u) {
    var open = u >= 8;
    return '<svg viewBox="0 0 28 40" width="24" height="34" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4">' +
      '<ellipse cx="11" cy="32" rx="6.5" ry="4.8" transform="rotate(-18 11 32)"' + (open ? '' : ' fill="currentColor"') + '/>' +
      (u < 16 ? '<path d="M17 31V5"/>' : '') + (u <= 2 ? '<path d="M17 5q1 7 8 10"/>' : '') + (u === 1 ? '<path d="M17 12q1 7 8 10"/>' : '') + '</svg>';
  }

  function draw() {
    drawn = MG.notation.render($('#score'), MG.notation.layout(events), { minNoteWidth: 38, top: 50, rowHeight: 185 });
    var at = 0;
    drawn.forEach(function (d) { d.start = at; at += d.item.units; });
    $('#undo').disabled = !history.length;
    $('#clear').disabled = $('#play-song').disabled = $('#save').disabled = !events.length;
    MG.store.set('draft', { events: events, tempo: +$('#tempo').value });
    showGoals();
  }

  function showGoals() {
    var now = goals(events);
    var stars = now.filter(Boolean).length;
    Array.prototype.forEach.call($('#goals').children, function (li, i) {
      li.classList.toggle('is-done', now[i]);
      li.querySelector('.sr').textContent = now[i] ? ' (done)' : '';
    });
    MG.arcade.stats({ Measures: Math.ceil(totalUnits() / 16) });
    var next = now.indexOf(false);
    MG.arcade.progress(stars, 3, next < 0 ? 'All three goals done!' : 'Next goal: ' + $('#goals').children[next].firstChild.textContent);
    return stars;
  }

  /* Only what the player writes or edits can earn stars, not an untouched idea. */
  function award() {
    var stars = showGoals();
    if (!MG.arcade.award(instrument, stars)) return;
    MG.fx.confetti();
    MG.say(stars === 3 ? 'All three goals done. You wrote a whole song!' : 'Goal complete! You earned a star.', 'good');
  }

  /* ---------- Editing ---------- */
  function change(next, name) {
    stop();
    // Opening a song also changes the name, so Undo must bring the old name back.
    history.push({ events: events, name: name === undefined ? null : $('#song-name').value });
    if (name !== undefined) $('#song-name').value = name;
    if (history.length > 200) history.shift();
    events = next;
    draw();
  }

  function add(event) {
    if (totalUnits() + event.units > MAX_UNITS) {
      stop();
      MG.say('Your song has reached 32 measures. Use Undo to make room.', 'bad');
      return false;
    }
    change(events.concat([event]));
    $('#scroller').scrollTop = $('#scroller').scrollHeight;
    var left = (16 - totalUnits() % 16) % 16;
    MG.say((event.rest ? 'Rest' : name(event.midi)) + ' added, ' + beatText(event.units) + '. ' +
      (left ? beatText(left) + ' left in this measure.' : 'This measure is full.'));
    award();
    return true;
  }

  function light(btn, ms) {
    if (!btn) return;
    btn.classList.add('on');
    setTimeout(function () { btn.classList.remove('on'); }, ms);
  }

  function tapNote(midi, btn, color) {
    if (!add({ units: units(), midi: midi })) return;
    var dur = units() * secondsPerUnit();
    var now = instrument;
    light(btn, 300);
    MG.fx.burst(btn, color, 12);
    MG.audio.unlock().then(function (ctx) {
      // If samples are still loading, a simple tone plays so the tap is never silent.
      MG.audio.loadPlayable(now);
      MG.audio.playPitch(now, sounding(midi), ctx.currentTime, dur);
    }).catch(function () { MG.say('The note was added, but sound is not available in this browser.', 'bad'); });
  }

  function clear() {
    if (events.length) {
      change([]);
      MG.say('Cleared. Press Undo if you want your song back.');
    }
  }

  /* ---------- Playback ---------- */
  function stop() {
    if (run) cancelAnimationFrame(run.frame);
    run = null;
    MG.audio.stopAll();
    drawn.forEach(function (d) { d.el.classList.remove('is-now'); });
    $('#stop').disabled = true;
    $('#play-song').disabled = !events.length;
    $('#tempo').disabled = false;
  }

  function play() {
    if (!events.length) return;
    stop();
    var r = run = { frame: 0, now: -1, ref: -1 };
    $('#play-song').disabled = true;
    $('#stop').disabled = false;
    $('#tempo').disabled = true;
    MG.say('Getting the sounds ready…');
    MG.audio.unlock().then(function (ctx) {
      return MG.audio.loadPlayable(instrument).then(function () {
        if (run !== r) return;
        var start = ctx.currentTime + 0.1;
        var spu = secondsPerUnit();
        var end = totalUnits();
        schedule().forEach(function (n) { MG.audio.playPitch(instrument, n.midi, start + n.at, n.dur); });
        if ($('#click').checked) {
          for (var b = 0; b * 4 < end; b++) MG.audio.click(start + b * 4 * spu, b % 4 === 0);
        }
        MG.say('Playing at ' + $('#tempo').value + ' BPM. Watch the ' + (instrument === 'guitar' ? 'frets' : 'keys') + ' light up.');
        (function frame() {
          if (run !== r) return;
          var pos = (MG.audio.heardTime() - start) / spu;
          if (pos >= end) { stop(); MG.say('Finished! Add more notes, or save your song.', 'good'); return; }
          if (pos >= 0) {
            var i = drawn.length - 1;
            while (i > 0 && drawn[i].start > pos) i--;
            if (i !== r.now) follow(i, r, spu);
          }
          r.frame = requestAnimationFrame(frame);
        })();
      });
    }).catch(function () {
      if (run === r) { stop(); MG.say('Sound is not available in this browser.', 'bad'); }
    });
  }

  function follow(i, r, spu) {
    if (drawn[r.now]) drawn[r.now].el.classList.remove('is-now');
    r.now = i;
    var item = drawn[i].item;
    drawn[i].el.classList.add('is-now');
    // Light the fret or key once per note, even when the note is tied.
    if (item.ref !== r.ref) {
      r.ref = item.ref;
      var btn = !item.rest && keys[item.midi];
      if (btn) {
        light(btn, Math.max(120, events[item.ref].units * spu * 1000 - 60));
        var area = $('#input'), a = area.getBoundingClientRect(), k = btn.getBoundingClientRect();
        if (k.left < a.left + 60 || k.right > a.right) area.scrollLeft += k.left - a.left - a.width / 2;
      }
    }
    var box = $('#scroller').getBoundingClientRect(), n = drawn[i].el.getBoundingClientRect();
    if (n.left < box.left || n.right > box.right) $('#scroller').scrollLeft += n.left - box.left - 60;
    if (n.top < box.top || n.bottom > box.bottom) $('#scroller').scrollTop += n.top - box.top - 60;
  }

  /* ---------- Saved songs ---------- */
  function savedSongs() {
    var list = MG.store.get('compositions', []);
    return Array.isArray(list) ? list.filter(function (s) { return s && s.id && typeof s.name === 'string'; }) : [];
  }

  function save(e) {
    e.preventDefault();
    var title = $('#song-name').value.trim();
    if (!title) { MG.say('Give your song a name first.', 'bad'); $('#song-name').focus(); return; }
    var list = savedSongs();
    // Saving with the same name updates that song.
    var old = list.filter(function (s) { return s.name === title; })[0];
    if (!old && list.length >= MAX_SONGS) { MG.say('You have 20 saved songs. Delete one to make room.', 'bad'); return; }
    var song = { id: old ? old.id : 'c' + Date.now(), name: title, tempo: +$('#tempo').value, instrument: instrument, events: events };
    if (!MG.store.set('compositions', [song].concat(list.filter(function (s) { return s !== old; })))) {
      MG.say('This browser could not save the song. Its storage may be full or blocked.', 'bad');
      return;
    }
    MG.say((old ? 'Updated “' : 'Saved “') + title + '” on this device.', 'good');
    drawSongs();
  }

  function drawSongs() {
    var list = savedSongs();
    $('#songs-empty').hidden = list.length > 0;
    $('#songs').replaceChildren.apply($('#songs'), list.map(function (song) {
      var del = el('button', { type: 'button', class: 'btn small', 'aria-label': 'Delete ' + song.name }, 'Delete');
      del.addEventListener('click', function () {
        if (!del.classList.contains('sure')) {
          del.classList.add('sure');
          del.textContent = 'Tap again';
          return;
        }
        if (MG.store.set('compositions', savedSongs().filter(function (s) { return s.id !== song.id; }))) drawSongs();
        else MG.say('The song could not be deleted.', 'bad');
      });
      del.addEventListener('blur', function () { del.classList.remove('sure'); del.textContent = 'Delete'; });
      return el('li', {}, el('b', {}, song.name), el('button', {
        type: 'button', class: 'btn small', 'aria-label': 'Open ' + song.name, onclick: function () { openSong(song); }
      }, 'Open'), del);
    }));
  }

  function setTempo(value) {
    $('#tempo').value = Number(value) || 80;
    $('#tempo-value').textContent = $('#tempo').value;
  }

  function openSong(song) {
    setInstrument(song.instrument === 'piano' ? 'piano' : 'guitar');
    setTempo(song.tempo);
    change(clean(song.events), song.name);
    MG.say('Opened “' + song.name + '”. Press Play to hear it.');
    window.scrollTo(0, 0);
  }

  /* ---------- Controls ---------- */
  function drawDurations() {
    $('#durations').replaceChildren.apply($('#durations'), DURATIONS.map(function (d) {
      var btn = el('button', {
        class: 'btn', type: 'button', 'aria-pressed': String(d.units === base),
        onclick: function () {
          base = d.units;
          if (base === 1) dotted = false;
          drawDurations();
          $('#durations').children[DURATIONS.indexOf(d)].focus();
        }
      });
      btn.innerHTML = noteIcon(d.units);
      btn.appendChild(el('span', {}, d.name));
      btn.appendChild(el('small', {}, beatText(d.units)));
      return btn;
    }));
    $('#dot').setAttribute('aria-pressed', String(dotted));
    $('#dot').disabled = base === 1; // a dotted sixteenth would need thirty-second notes
    $('#chosen').textContent = 'Next note: ' + (dotted ? 'dotted ' : '') +
      DURATIONS.filter(function (d) { return d.units === base; })[0].name.toLowerCase() + ', ' + beatText(units());
  }

  function buildPiano() {
    var piano = el('div', { class: 'piano' });
    var whites = [], m;
    for (m = 60; m <= 84; m++) if (NAMES[m % 12].length === 1) whites.push(m);
    function key(midi, cls, style) {
      var btn = el('button', {
        class: cls, type: 'button', 'aria-label': name(midi), style: style,
        onclick: function () { tapNote(midi, btn, COLORS[midi % 6]); }
      }, midi % 12 === 0 ? name(midi) : NAMES[midi % 12]);
      keys[midi] = btn;
      piano.appendChild(btn);
    }
    whites.forEach(function (w) { key(w, 'white'); });
    whites.forEach(function (w, i) {
      if (i < whites.length - 1 && whites[i + 1] - w === 2) {
        key(w + 1, 'black', 'width:' + 64 / whites.length + '%;left:' + (i + 0.68) * 100 / whites.length + '%');
      }
    });
    return piano;
  }

  function buildFrets() {
    var grid = el('div', { class: 'frets' });
    grid.appendChild(el('div', { class: 'num' }));
    for (var f = 0; f <= 12; f++) grid.appendChild(el('div', { class: 'num' }, f === 0 ? 'Open' : f));
    STRINGS.forEach(function (s, i) {
      grid.appendChild(el('div', { class: 'name', style: 'color:' + COLORS[i] }, s[1]));
      for (var fret = 0; fret <= 12; fret++) {
        (function (fret) {
          var written = s[0] + fret + 12;
          var inlay = (i === 2 && [3, 5, 7, 9].indexOf(fret) >= 0) || ((i === 1 || i === 3) && fret === 12);
          var btn = el('button', {
            type: 'button', class: (fret === 0 ? 'open' : '') + (inlay ? ' inlay' : ''),
            style: '--string:' + COLORS[i] + ';--thick:' + (1.5 + i * 0.6) + 'px',
            'aria-label': 'String ' + (i + 1) + ', ' + (fret ? 'fret ' + fret : 'open') + ', ' + NAMES[written % 12],
            onclick: function () { tapNote(written, btn, COLORS[i]); }
          }, el('span', {}, NAMES[written % 12]));
          // During playback, show the position nearest the nut.
          if (!keys[written] || fret < keys[written].fret) { btn.fret = fret; keys[written] = btn; }
          grid.appendChild(btn);
        })(fret);
      }
    });
    return grid;
  }

  function setInstrument(which) {
    stop();
    instrument = which;
    keys = {};
    $('#use-piano').setAttribute('aria-pressed', String(which === 'piano'));
    $('#use-guitar').setAttribute('aria-pressed', String(which === 'guitar'));
    $('#input').replaceChildren(which === 'piano' ? buildPiano() : buildFrets());
    $('#octave').hidden = which !== 'guitar';
    MG.store.set('draft', { events: events, tempo: +$('#tempo').value });
  }

  $('#use-piano').addEventListener('click', function () { setInstrument('piano'); });
  $('#use-guitar').addEventListener('click', function () { setInstrument('guitar'); });
  $('#dot').addEventListener('click', function () { dotted = !dotted; drawDurations(); });
  $('#rest').addEventListener('click', function () { add({ units: units(), rest: true }); });
  $('#tempo').addEventListener('input', function () { $('#tempo-value').textContent = this.value; });
  $('#tempo').addEventListener('change', function () { MG.store.set('draft', { events: events, tempo: +this.value }); });
  $('#play-song').addEventListener('click', play);
  $('#stop').addEventListener('click', function () { stop(); MG.say('Stopped.'); });
  $('#undo').addEventListener('click', function () {
    stop();
    if (!history.length) return;
    var last = history.pop();
    events = last.events;
    if (last.name !== null) $('#song-name').value = last.name;
    draw();
    MG.say('Undone.');
  });
  $('#clear').addEventListener('click', clear);
  $('#idea').addEventListener('click', function () {
    change(makeIdea());
    play();
  });
  $('#save-form').addEventListener('submit', save);
  document.addEventListener('visibilitychange', function () { if (document.hidden && run) { stop(); MG.say('Stopped.'); } });
  MG.onWidthChange($('#scroller'), function () {
    if (!$('#play').hidden) { stop(); draw(); }
  });

  // Bring back unfinished work.
  var draft = MG.store.get('draft', null);
  if (draft) {
    events = clean(draft.events);
    setTempo(draft.tempo);
  }

  MG.arcade.init({
    id: 'compose',
    plainRestart: true, // New song: a writing tool with no levels to win
    heading: 'Choose your instrument',
    levels: [
      { id: 'guitar', name: 'Guitar', about: 'Six strings and 12 frets' },
      { id: 'piano', name: 'Piano', about: 'Two octaves of keys' }
    ],
    start: function (level, restart) {
      // New Round starts an empty song. Coming from the levels keeps your work.
      setInstrument(level.id);
      drawDurations();
      drawSongs();
      if (restart) {
        if (!events.length) $('#song-name').value = '';
        else { change([], ''); MG.say('A new, empty song. Press Undo to get the last one back.'); return; }
      }
      draw();
      MG.say(events.length ? 'Welcome back! Your song is still here.' : 'Choose a note length, then tap a fret or key.');
    },
    stop: function () { stop(); }
  });
})();
