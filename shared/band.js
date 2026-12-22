/* The band, for the teen and adult games: drums, bass, keys and a lead, all synthesised, so
   they start exactly on time. Every sound can be sent to its own channel (the Mixer Desk
   gives each part its own fader); by default everything goes to the main output.

   A style is a one-bar pattern on a grid of steps: 16 steps (sixteenth notes) for 4/4, 12
   steps (triplet eighths) for shuffle and swing, and 12 for a waltz in 3/4.
     kick, snare, ghost (quiet snare), rim, hat, open (open hi-hat), ride, foot (hi-hat pedal)
     bass: [step, length in steps, note] where note is semitones above the chord root,
           or 'o' (the root an octave up)
     keys: [step, length in steps] chord hits
   A progression is one chord per bar: [semitones above the key, chord type]. */
(function () {
  'use strict';
  var MG = window.MG, A = MG.audio;

  var TYPES = { major: [0, 4, 7], minor: [0, 3, 7], dom7: [0, 4, 7, 10], min7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], power: [0, 7, 12] };
  var EIGHTHS = [0, 2, 4, 6, 8, 10, 12, 14];
  var STYLES = {
    rock: { name: 'Rock', grid: 16, beats: 4, bpm: [106, 124], kick: [0, 8, 10], snare: [4, 12], hat: EIGHTHS,
      bass: EIGHTHS.map(function (s) { return [s, 2, 0]; }), keys: [[0, 16]], prog: [[0, 'power'], [7, 'power'], [9, 'power'], [5, 'power']],
      clue: 'Straight eighth notes on the hi-hat and a hard snare on beats 2 and 4: the backbeat.' },
    halftime: { name: 'Half-time', grid: 16, beats: 4, bpm: [70, 80], kick: [0, 6], snare: [8], hat: EIGHTHS,
      bass: [[0, 6, 0], [6, 2, 0], [8, 8, 0]], keys: [[0, 16]], prog: [[9, 'minor'], [5, 'major'], [0, 'major'], [7, 'major']],
      clue: 'The snare hits only once a bar, on beat 3, so the music feels half as fast.' },
    disco: { name: 'Disco', grid: 16, beats: 4, bpm: [114, 124], kick: [0, 4, 8, 12], snare: [4, 12], hat: [0, 4, 8, 12], open: [2, 6, 10, 14],
      bass: EIGHTHS.map(function (s, i) { return [s, 2, i % 2 ? 'o' : 0]; }), keys: [[2, 1], [6, 1], [10, 1], [14, 1]], prog: [[2, 'min7'], [7, 'dom7']],
      clue: 'Four on the floor: the kick drum on every beat, with open hi-hats in between.' },
    funk: { name: 'Funk', grid: 16, beats: 4, bpm: [96, 106], kick: [0, 3, 10], snare: [4, 12], ghost: [7, 9, 14], hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      bass: [[0, 2, 0], [3, 1, 'o'], [6, 2, 0], [10, 1, 7], [11, 1, 0], [14, 2, 'o']], keys: [[2, 1], [5, 1], [10, 1], [13, 1]], prog: [[0, 'min7'], [0, 'min7'], [5, 'dom7'], [0, 'min7']],
      clue: 'Busy sixteenth notes on the hi-hat, a jumping bass and short chord stabs.' },
    reggae: { name: 'Reggae', grid: 16, beats: 4, bpm: [70, 80], kick: [8], rim: [8], hat: EIGHTHS,
      bass: [[0, 3, 0], [4, 2, 7], [8, 4, 0], [14, 2, 4]], keys: [[4, 1], [12, 1]], prog: [[0, 'major'], [5, 'major'], [0, 'major'], [7, 'major']],
      clue: 'Short chord chops on beats 2 and 4, and the drums drop on beat 3: the one drop.' },
    hiphop: { name: 'Hip-hop', grid: 16, beats: 4, bpm: [84, 94], kick: [0, 7, 10], snare: [4, 12], hat: EIGHTHS,
      bass: [[0, 4, 0], [7, 2, 0], [10, 4, 7]], keys: [[0, 8], [8, 8]], prog: [[9, 'min7'], [5, 'maj7']],
      clue: 'A laid-back boom-bap beat: deep kick, crisp snare on 2 and 4, at a slow tempo.' },
    shuffle: { name: 'Blues shuffle', grid: 12, beats: 4, bpm: [100, 116], kick: [0, 6], snare: [3, 9], hat: [0, 2, 3, 5, 6, 8, 9, 11],
      bass: [[0, 2, 0], [2, 1, 0], [3, 2, 4], [5, 1, 4], [6, 2, 7], [8, 1, 7], [9, 2, 9], [11, 1, 9]], keys: [[0, 12]], prog: [[0, 'dom7'], [5, 'dom7'], [0, 'dom7'], [7, 'dom7']],
      clue: 'Long-short pairs on every beat (a triplet feel) and a boogie bass: a blues shuffle.' },
    swing: { name: 'Swing', grid: 12, beats: 4, bpm: [132, 156], kick: [0], ride: [0, 3, 5, 6, 9, 11], foot: [3, 9],
      bass: [[0, 3, 0], [3, 3, 4], [6, 3, 7], [9, 3, 9]], keys: [[5, 1], [11, 1]], prog: [[2, 'min7'], [7, 'dom7'], [0, 'maj7'], [9, 'min7']],
      clue: 'The ride cymbal goes ding, ding-a-ding, and the bass walks one note on every beat.' },
    waltz: { name: 'Waltz', grid: 12, beats: 3, bpm: [100, 132], kick: [0], rim: [4, 8], hat: [0, 4, 8],
      bass: [[0, 4, 0]], keys: [[4, 2], [8, 2]], prog: [[0, 'major'], [5, 'major'], [7, 'major'], [0, 'major']],
      clue: 'It counts in three: ONE two three, with the bass on 1 and the chords on 2 and 3.' },
    bossa: { name: 'Bossa nova', grid: 16, beats: 4, bpm: [124, 138], kick: [0, 3, 4, 7, 8, 11, 12, 15], rim: [0, 3, 6, 10, 13], hat: EIGHTHS,
      bass: [[0, 3, 0], [3, 5, 7], [8, 3, 0], [11, 5, 7]], keys: [[0, 2], [3, 2], [6, 2], [10, 2], [13, 2]], prog: [[0, 'maj7'], [2, 'min7'], [7, 'dom7'], [0, 'maj7']],
      clue: 'Soft cross-stick clicks in a Brazilian clave pattern over a gentle, rocking bass.' }
  };
  var SOFT = { bossa: 0.55, swing: 0.7, waltz: 0.7 };

  function ctx() { return A.context(); }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  var noiseBuf = null;
  function noiseSource(c, t, end) {
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = c.createBufferSource();
    s.buffer = noiseBuf;
    s.start(t);
    s.stop(end);
    A.track(s);
    return s;
  }
  /* A gain that rises fast and dies away, connected to dest. */
  function env(c, t, peak, attack, hold, release, dest) {
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    if (hold) g.gain.setValueAtTime(peak, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
    g.connect(dest);
    return g;
  }
  function osc(c, type, freq, t, end, dest) {
    var o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.connect(dest);
    o.start(t);
    o.stop(end);
    A.track(o);
    return o;
  }
  function filt(c, type, freq, q, dest) {
    var f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q || 0.7;
    f.connect(dest);
    return f;
  }

  /* ---------- The drum kit ---------- */
  var KIT = {
    kick: function (c, t, d, g) {
      var o = osc(c, 'sine', 160, t, t + 0.45, env(c, t, 1.1 * g, 0.002, 0, 0.4, d));
      o.frequency.exponentialRampToValueAtTime(45, t + 0.16);
      noiseSource(c, t, t + 0.02).connect(filt(c, 'lowpass', 1800, 0.7, env(c, t, 0.25 * g, 0.001, 0, 0.015, d)));
    },
    snare: function (c, t, d, g) {
      noiseSource(c, t, t + 0.25).connect(filt(c, 'highpass', 1400, 0.7, env(c, t, 0.75 * g, 0.001, 0, 0.2, d)));
      osc(c, 'triangle', 190, t, t + 0.14, env(c, t, 0.5 * g, 0.001, 0, 0.11, d));
    },
    ghost: function (c, t, d, g) { KIT.snare(c, t, d, g * 0.28); },
    rim: function (c, t, d, g) {
      osc(c, 'square', 1700, t, t + 0.05, filt(c, 'bandpass', 1800, 2, env(c, t, 0.35 * g, 0.001, 0, 0.035, d)));
      noiseSource(c, t, t + 0.04).connect(filt(c, 'bandpass', 2600, 1.5, env(c, t, 0.25 * g, 0.001, 0, 0.03, d)));
    },
    hat: function (c, t, d, g) { noiseSource(c, t, t + 0.08).connect(filt(c, 'highpass', 7200, 0.7, env(c, t, 0.32 * g, 0.001, 0, 0.045, d))); },
    open: function (c, t, d, g) { noiseSource(c, t, t + 0.35).connect(filt(c, 'highpass', 6500, 0.7, env(c, t, 0.3 * g, 0.002, 0, 0.28, d))); },
    foot: function (c, t, d, g) { noiseSource(c, t, t + 0.06).connect(filt(c, 'bandpass', 5200, 1.2, env(c, t, 0.22 * g, 0.001, 0, 0.035, d))); },
    ride: function (c, t, d, g) {
      noiseSource(c, t, t + 0.5).connect(filt(c, 'bandpass', 6200, 1.1, env(c, t, 0.22 * g, 0.002, 0, 0.42, d)));
      osc(c, 'sine', 3300, t, t + 0.5, env(c, t, 0.05 * g, 0.002, 0, 0.45, d));
    }
  };
  function drum(part, t, dest, gain) {
    var c = ctx();
    if (!c || !KIT[part]) return;
    t = Math.max(t, c.currentTime);
    KIT[part](c, t, dest || A.bus(), gain == null ? 1 : gain);
    A.mark(t, 0.15);
  }

  /* ---------- Pitched parts ---------- */
  function bass(midi, t, dur, dest, gain) {
    var c = ctx();
    if (!c) return;
    t = Math.max(t, c.currentTime);
    var g = (gain == null ? 1 : gain) * 0.55, d = dest || A.bus();
    var lp = filt(c, 'lowpass', 900, 1.2, env(c, t, g, 0.006, Math.max(0.02, dur - 0.08), 0.09, d));
    lp.frequency.setValueAtTime(1400, t);
    lp.frequency.exponentialRampToValueAtTime(420, t + Math.min(dur, 0.25));
    osc(c, 'sawtooth', hz(midi), t, t + dur + 0.12, lp);
    osc(c, 'sine', hz(midi), t, t + dur + 0.12, env(c, t, g * 0.8, 0.006, Math.max(0.02, dur - 0.08), 0.09, d));
    A.mark(t, dur);
  }
  /* An electric-piano chord: notes are MIDI numbers. */
  function keys(notes, t, dur, dest, gain) {
    var c = ctx();
    if (!c) return;
    t = Math.max(t, c.currentTime);
    var g = (gain == null ? 1 : gain) * 0.16, d = dest || A.bus();
    notes.forEach(function (m) {
      var e = env(c, t, g, 0.004, Math.max(0.02, dur * 0.4), dur * 0.6 + 0.15, d);
      osc(c, 'sine', hz(m), t, t + dur + 0.2, e);
      osc(c, 'triangle', hz(m) * 2, t, t + 0.3, env(c, t, g * 0.35, 0.002, 0, 0.25, d));
    });
    A.mark(t, dur);
  }
  /* A singing lead line (for melodies and calls). */
  function lead(midi, t, dur, dest, gain) {
    var c = ctx();
    if (!c) return;
    t = Math.max(t, c.currentTime);
    var g = (gain == null ? 1 : gain) * 0.2, d = dest || A.bus();
    var lp = filt(c, 'lowpass', 2600, 1, env(c, t, g, 0.015, Math.max(0.02, dur - 0.06), 0.1, d));
    var a = osc(c, 'sawtooth', hz(midi), t, t + dur + 0.15, lp), b = osc(c, 'square', hz(midi) * 1.004, t, t + dur + 0.15, lp);
    if (dur > 0.3) {
      var lfo = osc(c, 'sine', 5.5, t + 0.15, t + dur + 0.15, c.createGain());
      var depth = c.createGain();
      depth.gain.value = 4;
      lfo.disconnect();
      lfo.connect(depth);
      depth.connect(a.frequency);
      depth.connect(b.frequency);
    }
    A.mark(t, dur);
  }

  /* The chord's notes around middle C, for the keys. */
  function voicing(key, chord) {
    var root = key + chord[0];
    return TYPES[chord[1]].map(function (s) { var m = 60 + ((root + s) % 12); return m > 70 ? m - 12 : m; }).sort(function (x, y) { return x - y; });
  }
  function bassNote(key, chord, n) {
    var root = 36 + ((key + chord[0]) % 12);
    if (root > 43) root -= 12;
    return n === 'o' ? root + 12 : root + n;
  }

  /* Plays bar number i of a style from time t.
     o: { key (0 = C), bpm, prog, mute: { drums, bass, keys }, dest: { drums, bass, keys }, gain: { ... } } */
  function bar(id, t, i, o) {
    o = o || {};
    var S = STYLES[id], step = (60 / (o.bpm || S.bpm[0])) * S.beats / S.grid, prog = o.prog || S.prog;
    var chord = prog[i % prog.length], key = o.key || 0, mute = o.mute || {}, dest = o.dest || {}, gain = o.gain || {};
    var soft = SOFT[id] || 1;
    if (!mute.drums) {
      ['kick', 'snare', 'ghost', 'rim', 'hat', 'open', 'ride', 'foot'].forEach(function (part) {
        (S[part] || []).forEach(function (s) {
          if (o.skip && o.skip[part] && o.skip[part].indexOf(s) >= 0) return;
          var accent = part === 'hat' && s % (S.grid / S.beats) === 0 ? 1.15 : 1;
          drum(part, t + s * step, dest.drums, (gain.drums == null ? 1 : gain.drums) * soft * accent);
        });
      });
    }
    if (!mute.bass) S.bass.forEach(function (b) { bass(bassNote(key, chord, b[2]), t + b[0] * step, b[1] * step * 0.92, dest.bass, gain.bass); });
    if (!mute.keys) S.keys.forEach(function (k) { keys(voicing(key, chord), t + k[0] * step, k[1] * step * 0.9, dest.keys, gain.keys); });
    return S.grid * step;
  }
  /* Plays bars of a style; returns when it ends. */
  function play(id, t, bars, o) {
    var len = 0;
    for (var i = 0; i < bars; i++) len = bar(id, t + i * len, i, o);
    return t + bars * len;
  }
  function barLength(id, bpm) { var S = STYLES[id]; return (60 / (bpm || S.bpm[0])) * S.beats; }

  /* Keeps scheduling bars just ahead of the audio clock until stop(): onBar(n, time). */
  function loop(start, barLen, onBar) {
    var next = start, n = 0, alive = true;
    function tick() {
      var c = ctx();
      if (!alive || !c) return;
      while (next < c.currentTime + 0.35) { onBar(n++, next); next += barLen; }
    }
    tick();
    var id = setInterval(tick, 50);
    return { stop: function () { alive = false; clearInterval(id); }, next: function () { return next; } };
  }

  /* A count-in on the beat: n clicks, the first accented. Returns when the music starts. */
  function countIn(t, bpm, n) {
    var beat = 60 / bpm;
    for (var i = 0; i < n; i++) A.click(t + i * beat, i === 0);
    return t + n * beat;
  }

  MG.band = {
    STYLES: STYLES, TYPES: TYPES, drum: drum, bass: bass, keys: keys, lead: lead, voicing: voicing,
    bar: bar, play: play, barLength: barLength, loop: loop, countIn: countIn, hz: hz,
    /* A tempo inside the style's usual range. */
    tempo: function (id) { var r = STYLES[id].bpm; return r[0] + Math.round(Math.random() * (r[1] - r[0])); }
  };
})();
