/* Instruments made in the browser, with no recordings: water glasses, garden drums, a singing
   voice, orchestra sections and instruments from around the world. They use the clock and the
   mixer of audio.js, so stopAll(), pause and mute cover them too.

   MG.synth.play(voice, midi, when, seconds, volume) plays one note. midi is the pitch
   (60 is middle C); drums ignore it or use it to choose a low or high stroke. */
(function () {
  'use strict';
  var MG = window.MG, A = MG.audio;
  var plucks = {};
  var noiseBuf = null;

  function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  /* A volume shape into the mixer. hold null: strike and fade over release seconds. */
  function shape(c, t, peak, attack, hold, release, dest) {
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    if (hold) g.gain.setValueAtTime(peak, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + (hold || 0) + release);
    g.connect(dest || A.bus());
    return g;
  }
  function osc(c, type, freq, t, end, dest) {
    var o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.connect(dest);
    o.start(t);
    o.stop(end);
    return A.track(o);
  }
  function filter(c, type, freq, q, dest) {
    var f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q || 0.7;
    f.connect(dest);
    return f;
  }
  function noise(c, t, end, dest) {
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      var d = noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = c.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    s.connect(dest);
    s.start(t);
    s.stop(end);
    return A.track(s);
  }
  /* A gentle wobble of pitch (vibrato) on an oscillator, starting after delay seconds. */
  function vibrato(c, o, t, end, rate, cents, delay) {
    var lfo = c.createOscillator(), depth = c.createGain();
    lfo.frequency.value = rate;
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(o.frequency.value * (Math.pow(2, cents / 1200) - 1), t + (delay || 0.2) + 0.15);
    lfo.connect(depth);
    depth.connect(o.frequency);
    lfo.start(t);
    lfo.stop(end);
    A.track(lfo);
  }

  /* A plucked string (Karplus-Strong): a burst of noise going round a short loop.
     bright 0.5 is dark and soft, nearer 1 is bright. buzz adds the sitar's buzzing bridge. */
  function pluck(c, midi, kind) {
    var key = kind.name + midi;
    if (plucks[key]) return plucks[key];
    var sr = c.sampleRate, n = Math.floor(sr * kind.secs);
    var buf = c.createBuffer(1, n, sr), d = buf.getChannelData(0);
    var len = Math.max(2, Math.round(sr / hz(midi))), ring = new Float32Array(len);
    for (var i = 0; i < len; i++) ring[i] = Math.random() * 2 - 1;
    for (var k = 0; k < kind.soft; k++) for (var j = 1; j < len; j++) ring[j] = (ring[j] + ring[j - 1]) / 2;
    var p = 0, top = 0;
    for (i = 0; i < n; i++) {
      var a = ring[p], b = ring[(p + 1) % len];
      ring[p] = kind.decay * (kind.bright * a + (1 - kind.bright) * b);
      var v = a;
      if (kind.buzz) v = a * (1 - kind.buzz) + kind.buzz * (a < 0 ? -1 : 1) * Math.pow(Math.abs(a), 0.45) * 0.5;
      d[i] = v;
      if (Math.abs(v) > top) top = Math.abs(v);
      p = (p + 1) % len;
    }
    for (i = 0; i < n; i++) d[i] /= top || 1;
    return (plucks[key] = buf);
  }
  var STRINGS = {
    oud: { name: 'oud', secs: 1.8, bright: 0.5, decay: 0.995, soft: 2 },
    sitar: { name: 'sitar', secs: 2.6, bright: 0.93, decay: 0.998, soft: 0, buzz: 0.55 },
    koto: { name: 'koto', secs: 2.2, bright: 0.78, decay: 0.997, soft: 1 },
    pluck: { name: 'pluck', secs: 1.4, bright: 0.6, decay: 0.993, soft: 1 }
  };
  function stringVoice(kind, lowpass) {
    return function (c, midi, t, dur, g) {
      var s = c.createBufferSource();
      s.buffer = pluck(c, midi, kind);
      var out = shape(c, t, g, 0.003, Math.max(0.05, dur), 0.25);
      s.connect(lowpass ? filter(c, 'lowpass', lowpass, 0.8, out) : out);
      s.start(t);
      s.stop(t + Math.min(kind.secs, dur + 0.4));
      A.track(s);
    };
  }

  var VOICES = {
    /* A glass with water, tapped with a spoon: a pure ring with two glassy overtones. */
    glass: function (c, midi, t, dur, g) {
      var f = hz(midi), ring = Math.max(1.2, dur);
      osc(c, 'sine', f, t, t + ring + 0.1, shape(c, t, g * 0.7, 0.004, 0, ring));
      osc(c, 'sine', f * 2.32, t, t + ring, shape(c, t, g * 0.16, 0.003, 0, ring * 0.5));
      osc(c, 'sine', f * 4.25, t, t + 0.5, shape(c, t, g * 0.07, 0.002, 0, 0.3));
      noise(c, t, t + 0.04, filter(c, 'bandpass', 5000, 2, shape(c, t, g * 0.25, 0.001, 0, 0.03)));
    },
    bell: function (c, midi, t, dur, g) {
      var f = hz(midi);
      osc(c, 'sine', f, t, t + 1.2, shape(c, t, g * 0.5, 0.002, 0, 1.1));
      osc(c, 'sine', f * 3, t, t + 0.6, shape(c, t, g * 0.18, 0.002, 0, 0.5));
      osc(c, 'sine', f * 5.4, t, t + 0.3, shape(c, t, g * 0.08, 0.001, 0, 0.2));
    },
    /* Garden drums */
    kick: function (c, midi, t, dur, g) {
      var o = osc(c, 'sine', 150, t, t + 0.4, shape(c, t, g, 0.002, 0, 0.32));
      o.frequency.exponentialRampToValueAtTime(42, t + 0.3);
    },
    clap: function (c, midi, t, dur, g) {
      [0, 0.012, 0.024].forEach(function (d) {
        noise(c, t + d, t + d + 0.16, filter(c, 'bandpass', 1500, 0.9, shape(c, t + d, g * 0.9, 0.001, 0, d === 0.024 ? 0.14 : 0.02)));
      });
    },
    croak: function (c, midi, t, dur, g) {
      [0, 0.16].forEach(function (d) {
        var lp = filter(c, 'lowpass', 900, 4, shape(c, t + d, g * 0.6, 0.01, 0.06, 0.06));
        var o = osc(c, 'square', 170, t + d, t + d + 0.16, lp);
        o.frequency.linearRampToValueAtTime(120, t + d + 0.13);
        var trem = c.createOscillator(), depth = c.createGain();
        trem.frequency.value = 38;
        depth.gain.value = 0.5;
        trem.connect(depth);
        depth.connect(lp.frequency);
        trem.start(t + d);
        trem.stop(t + d + 0.16);
        A.track(trem);
      });
    },
    shaker: function (c, midi, t, dur, g) {
      noise(c, t, t + 0.12, filter(c, 'highpass', 6000, 0.7, shape(c, t, g * 0.5, 0.02, 0, 0.08)));
    },
    /* A soft singing voice that can be short and bouncy or long and smooth. */
    sing: function (c, midi, t, dur, g) { singNote(c, midi, t, dur, g); },
    /* The orchestra of Little Conductor */
    strings: function (c, midi, t, dur, g) {
      var lp = filter(c, 'lowpass', 2400, 0.6, shape(c, t, g * 0.22, 0.09, Math.max(0.01, dur - 0.09), 0.18));
      [-6, 6].forEach(function (cents) {
        var o = osc(c, 'sawtooth', hz(midi) * Math.pow(2, cents / 1200), t, t + dur + 0.3, lp);
        vibrato(c, o, t, t + dur + 0.3, 5.5, 12, 0.15);
      });
    },
    brass: function (c, midi, t, dur, g) {
      var out = shape(c, t, g * 0.25, 0.03, Math.max(0.01, dur - 0.03), 0.1);
      var lp = filter(c, 'lowpass', 600, 1.5, out);
      lp.frequency.setValueAtTime(600, t);
      lp.frequency.linearRampToValueAtTime(2600, t + 0.06);
      lp.frequency.linearRampToValueAtTime(1500, t + 0.3);
      osc(c, 'sawtooth', hz(midi), t, t + dur + 0.2, lp);
    },
    flute: function (c, midi, t, dur, g) {
      var out = shape(c, t, g * 0.4, 0.06, Math.max(0.01, dur - 0.06), 0.12);
      var o = osc(c, 'sine', hz(midi), t, t + dur + 0.2, out);
      vibrato(c, o, t, t + dur + 0.2, 5, 10, 0.25);
      noise(c, t, t + dur + 0.2, filter(c, 'bandpass', hz(midi) * 2, 3, shape(c, t, g * 0.05, 0.05, Math.max(0.01, dur - 0.05), 0.1)));
    },
    bass: stringVoice(STRINGS.pluck, 900),
    /* Around the world */
    oud: stringVoice(STRINGS.oud, 3200),
    sitar: stringVoice(STRINGS.sitar),
    koto: stringVoice(STRINGS.koto, 5000),
    steelpan: function (c, midi, t, dur, g) {
      var f = hz(midi), ring = Math.max(0.9, dur + 0.5);
      osc(c, 'sine', f, t, t + ring, shape(c, t, g * 0.45, 0.004, 0, ring));
      osc(c, 'sine', f * 2, t, t + ring, shape(c, t, g * 0.3, 0.004, 0, ring * 0.7));
      osc(c, 'sine', f * 3, t, t + 0.5, shape(c, t, g * 0.12, 0.003, 0, 0.4));
      osc(c, 'triangle', f * 4.02, t, t + 0.2, shape(c, t, g * 0.05, 0.002, 0, 0.12));
    },
    mbira: function (c, midi, t, dur, g) {
      var f = hz(midi);
      osc(c, 'sine', f, t, t + 1.4, shape(c, t, g * 0.5, 0.002, 0, 1.3));
      osc(c, 'sine', f * 5.9, t, t + 0.25, shape(c, t, g * 0.14, 0.001, 0, 0.15));
      noise(c, t, t + 0.03, filter(c, 'bandpass', 3000, 3, shape(c, t, g * 0.2, 0.001, 0, 0.02)));
    },
    panflute: function (c, midi, t, dur, g) {
      var out = shape(c, t, g * 0.4, 0.07, Math.max(0.01, dur - 0.07), 0.15);
      var o = osc(c, 'sine', hz(midi), t, t + dur + 0.25, out);
      vibrato(c, o, t, t + dur + 0.25, 5.5, 14, 0.3);
      osc(c, 'sine', hz(midi) * 2, t, t + dur + 0.25, shape(c, t, g * 0.04, 0.07, Math.max(0.01, dur - 0.07), 0.15));
      noise(c, t, t + dur + 0.25, filter(c, 'bandpass', hz(midi) * 1.5, 1.5, shape(c, t, g * 0.12, 0.02, Math.max(0.01, dur - 0.1), 0.1)));
    },
    bagpipe: function (c, midi, t, dur, g) {
      var out = shape(c, t, g * 0.16, 0.02, Math.max(0.01, dur - 0.02), 0.05);
      osc(c, 'sawtooth', hz(midi), t, t + dur + 0.1, filter(c, 'bandpass', hz(midi) * 2.5, 0.9, out));
      osc(c, 'square', hz(midi), t, t + dur + 0.1, filter(c, 'lowpass', 1800, 0.7, shape(c, t, g * 0.05, 0.02, Math.max(0.01, dur - 0.02), 0.05)));
    },
    drone: function (c, midi, t, dur, g) {
      var lp = filter(c, 'lowpass', 900, 0.7, shape(c, t, g * 0.12, 0.3, Math.max(0.01, dur - 0.3), 0.4));
      osc(c, 'sawtooth', hz(midi), t, t + dur + 0.8, lp);
      osc(c, 'sawtooth', hz(midi + 7) * 1.002, t, t + dur + 0.8, lp);
    },
    didgeridoo: function (c, midi, t, dur, g) {
      var out = shape(c, t, g * 0.5, 0.05, Math.max(0.01, dur - 0.05), 0.15);
      var lp = filter(c, 'bandpass', 500, 3, out);
      var wah = c.createOscillator(), depth = c.createGain();
      wah.frequency.value = 3;
      depth.gain.value = 300;
      wah.connect(depth);
      depth.connect(lp.frequency);
      wah.start(t);
      wah.stop(t + dur + 0.3);
      A.track(wah);
      osc(c, 'sawtooth', hz(midi), t, t + dur + 0.3, lp);
      osc(c, 'sine', hz(midi), t, t + dur + 0.3, shape(c, t, g * 0.35, 0.05, Math.max(0.01, dur - 0.05), 0.15));
    },
    taiko: function (c, midi, t, dur, g) {
      var low = midi < 50, out = shape(c, t, g, 0.003, 0, low ? 0.8 : 0.35);
      var o = osc(c, 'sine', low ? 95 : 190, t, t + 0.9, out);
      o.frequency.exponentialRampToValueAtTime(low ? 50 : 120, t + 0.4);
      noise(c, t, t + 0.25, filter(c, 'lowpass', low ? 400 : 1200, 1, shape(c, t, g * 0.5, 0.002, 0, 0.18)));
    },
    djembe: function (c, midi, t, dur, g) {
      if (midi < 55) {
        var o = osc(c, 'sine', 120, t, t + 0.4, shape(c, t, g * 0.9, 0.002, 0, 0.3));
        o.frequency.exponentialRampToValueAtTime(75, t + 0.25);
      } else {
        osc(c, 'sine', 380, t, t + 0.15, shape(c, t, g * 0.4, 0.001, 0, 0.1));
        noise(c, t, t + 0.12, filter(c, 'bandpass', 2400, 1.2, shape(c, t, g * 0.8, 0.001, 0, 0.08)));
      }
    }
  };

  function singNote(c, midi, t, dur, g, held) {
    var out = shape(c, t, g * 0.32, 0.03, held ? 0 : Math.max(0.01, dur - 0.03), held ? 600 : 0.07);
    if (held) { out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(g * 0.32, t + 0.03); }
    var lp = filter(c, 'lowpass', 2600, 0.7, out), end = held ? t + 600 : t + dur + 0.12;
    var a = osc(c, 'triangle', hz(midi), t, end, lp);
    var b = osc(c, 'sine', hz(midi) * 2, t, end, shape(c, t, g * 0.06, 0.03, held ? 600 : Math.max(0.01, dur - 0.03), 0.07, lp));
    if (dur > 0.35 || held) vibrato(c, a, t, end, 5.5, 14, 0.25);
    return { out: out, oscs: [a, b] };
  }

  MG.synth = {
    hz: hz,
    voices: Object.keys(VOICES),
    /* Plays one note. Returns false when there is no sound (no Web Audio). */
    play: function (voice, midi, when, dur, gain) {
      var c = A.context();
      if (!c || !VOICES[voice]) return false;
      var at = Math.max(when || 0, c.currentTime);
      VOICES[voice](c, midi, at, dur || 0.4, gain == null ? 0.8 : gain);
      if (A.mark) A.mark(at, dur || 0.4);
      return true;
    },
    /* A singing note that lasts until stop() is called: for pressing and holding a pad. */
    hold: function (midi, gain) {
      var c = A.context();
      if (!c) return function () {};
      var t = c.currentTime, n = singNote(c, midi, t, 0, gain == null ? 0.8 : gain, true), done = false;
      return function stop() {
        if (done) return;
        done = true;
        var at = c.currentTime;
        n.out.gain.cancelScheduledValues(at);
        n.out.gain.setValueAtTime(n.out.gain.value, at);
        n.out.gain.exponentialRampToValueAtTime(0.0001, at + 0.08);
        n.oscs.forEach(function (o) { try { o.stop(at + 0.1); } catch (e) { /* already stopped */ } });
      };
    }
  };
})();
