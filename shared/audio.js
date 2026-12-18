/* Shared Web Audio engine. All timing uses the audio clock, never setTimeout. */
(function () {
  'use strict';
  var MG = (window.MG = window.MG || {});
  var script = document.currentScript;
  MG.base = script ? script.src.replace(/shared\/audio\.js.*$/, '') : '../';

  var ctx = null;
  var master = null;
  var volume = null; // the very last step to the speakers: muting sets it to 0, the clock runs on
  var noise = null;
  var cache = {};
  var active = [];
  var playToken = 0;
  /* When the sounds played so far end (audio clock), and when the last one was started.
     Games use it to keep the answers closed until the question has been heard. The
     right/wrong chimes and the metronome do not count (quiet). */
  var busyEnd = 0, startedAt = 0, quiet = 0;
  function mark(when, len) {
    if (quiet || !ctx || ctx.state !== 'running') return; // a sound that cannot be heard holds nothing
    busyEnd = Math.max(busyEnd, when + Math.min(Math.max(len || 0, 0.2), 1.5));
    startedAt = Date.now();
  }

  var NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

  function midiToName(midi) {
    return NOTE_NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
  }

  function getContext() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC({ latencyHint: 'interactive' });
      master = ctx.createDynamicsCompressor();
      volume = ctx.createGain();
      master.connect(volume);
      volume.connect(ctx.destination);
    }
    return ctx;
  }

  /* Must be called from a tap or key press (browser autoplay rules). */
  function unlock() {
    var c = getContext();
    if (!c) return Promise.reject(new Error('Web Audio is not available'));
    loadChimes();
    return c.state === 'running' ? Promise.resolve(c) : c.resume().then(function () { return c; });
  }

  /* Stops the audio clock while the menu is open, so music and timing wait too. */
  var held = false;
  function pause() {
    if (!ctx || held) return;
    held = true;
    ctx.suspend().catch(function () { /* nothing was playing */ });
  }
  function resume() {
    if (!held) return;
    held = false;
    ctx.resume().catch(function () { /* the next tap tries again */ });
  }

  /* Resolves to an AudioBuffer, or null if the clip cannot be loaded. */
  function load(path) {
    if (!cache[path]) {
      cache[path] = fetch(MG.base + 'assets/sounds/' + path)
        .then(function (r) {
          if (!r.ok) throw new Error(r.status + ' ' + path);
          return r.arrayBuffer();
        })
        .then(function (data) {
          return new Promise(function (resolve, reject) {
            getContext().decodeAudioData(data, resolve, reject);
          });
        })
        .catch(function (err) {
          console.warn('Sound not loaded:', path, err);
          delete cache[path]; // allow a retry after a network problem
          return null;
        });
    }
    return cache[path];
  }

  function track(node) {
    active.push(node);
    node.onended = function () {
      var i = active.indexOf(node);
      if (i >= 0) active.splice(i, 1);
    };
    return node;
  }

  function stopAll() {
    playToken++;
    active.slice().forEach(function (n) {
      try { n.stop(); } catch (e) { /* already stopped */ }
    });
    active = [];
    busyEnd = 0;
  }

  function envelope(when, dur, peak, release) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(peak, when);
    if (dur) {
      g.gain.setValueAtTime(peak, when + dur);
      g.gain.linearRampToValueAtTime(0.0001, when + dur + release);
    }
    g.connect(master);
    return g;
  }

  function playBuffer(buffer, opts) {
    opts = opts || {};
    var when = Math.max(opts.when || 0, ctx.currentTime);
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = opts.rate || 1;
    src.connect(envelope(when, opts.dur, opts.gain == null ? 0.9 : opts.gain, 0.08));
    src.start(when);
    if (opts.dur) src.stop(when + opts.dur + 0.1);
    mark(when, opts.dur || buffer.duration / (opts.rate || 1));
    return track(src);
  }

  /* Playable instruments for Construct Your Song: samples every 3 semitones. */
  var PLAYABLE = {
    piano: { folder: 'piano', low: 52, high: 88 },
    guitar: { folder: 'classical-guitar', low: 40, high: 76 }
  };
  var ready = { piano: {}, guitar: {} };

  function loadPlayable(name) {
    var p = PLAYABLE[name];
    var jobs = [];
    for (var m = p.low; m <= p.high; m += 3) {
      (function (midi) {
        jobs.push(load(p.folder + '/' + midiToName(midi) + '.mp3').then(function (b) {
          if (b) ready[name][midi] = b;
        }));
      })(m);
    }
    return Promise.all(jobs);
  }

  /* midi is the SOUNDING pitch. gain (optional, 0 to 1) sets how loud. Falls back to a simple tone if samples are missing. */
  function playPitch(name, midi, when, dur, gain) {
    when = Math.max(when || 0, ctx.currentTime);
    var best = null;
    Object.keys(ready[name]).forEach(function (k) {
      if (best === null || Math.abs(k - midi) < Math.abs(best - midi)) best = +k;
    });
    if (best !== null) {
      return playBuffer(ready[name][best], {
        when: when, dur: dur, rate: Math.pow(2, (midi - best) / 12), gain: gain == null ? 0.9 : gain
      });
    }
    var osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    osc.connect(envelope(when, dur, 0.35 * (gain == null ? 1 : gain), 0.05));
    osc.start(when);
    osc.stop(when + dur + 0.06);
    mark(when, dur);
    return track(osc);
  }

  function tone(freq, when, dur, peak, type, endFreq) {
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, when);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, when + dur);
    g.gain.setValueAtTime(peak, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(when);
    osc.stop(when + dur + 0.02);
    track(osc);
  }

  function burst(freq, q, when, dur, peak) {
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      var d = noise.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var src = ctx.createBufferSource();
    var f = ctx.createBiquadFilter();
    var g = ctx.createGain();
    src.buffer = noise;
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.setValueAtTime(peak, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(when);
    src.stop(when + dur + 0.02);
    track(src);
  }

  function click(when, accent) {
    tone(accent ? 1600 : 1050, when, 0.05, accent ? 0.4 : 0.25, 'square');
  }

  /* Body-percussion sounds are synthesised, so they start exactly on the beat. */
  function action(kind, when) {
    if (kind === 'clap') { burst(1500, 0.8, when, 0.14, 1.6); burst(2400, 1, when + 0.012, 0.09, 0.9); }
    else if (kind === 'legs') { burst(420, 1, when, 0.14, 2); tone(170, when, 0.1, 0.4, 'sine', 90); }
    else if (kind === 'shoulder') { burst(800, 1.2, when, 0.11, 1.8); }
    else if (kind === 'foot') { tone(120, when, 0.2, 1, 'sine', 50); burst(200, 1, when, 0.07, 1); }
    else { burst(3300, 5, when, 0.07, 3); tone(2100, when, 0.04, 0.25); }
  }

  /* Right, wrong and "level done" are real instruments, never a beep: a music-box chime
     (glockenspiel) for right, a soft wooden "uh-oh" (xylophone, down a fourth) for wrong,
     and a little glockenspiel run when a level is won. Until the notes have loaded, a
     quiet bell stands in. */
  var chimes = null;
  function loadChimes() {
    if (chimes || !getContext()) return;
    chimes = {};
    ['glockenspiel/C6', 'glockenspiel/E6', 'glockenspiel/G6', 'xylophone/C5', 'xylophone/G5'].forEach(function (p) {
      load(p + '.mp3').then(function (b) { if (b) chimes[p] = b; });
    });
  }
  function ding(path, when, gain, rate) {
    quiet++;
    try {
      if (chimes && chimes[path]) playBuffer(chimes[path], { when: when, gain: gain, rate: rate || 1, dur: 1.1 });
      else {
        var hz = { 'glockenspiel/C6': 1047, 'glockenspiel/E6': 1319, 'glockenspiel/G6': 1568, 'xylophone/C5': 523, 'xylophone/G5': 784 }[path] * (rate || 1);
        tone(hz, when, 0.9, gain * 0.25, 'sine');
      }
    } finally { quiet--; }
  }
  function feedback(good) {
    if (!ctx || ctx.state !== 'running') return;
    loadChimes();
    var t = ctx.currentTime + 0.01;
    if (good) {
      ding('glockenspiel/E6', t, 0.32);
      ding('glockenspiel/G6', t + 0.11, 0.32);
    } else {
      ding('xylophone/G5', t, 0.3);
      ding('xylophone/C5', t + 0.16, 0.3);
    }
  }
  /* A level won: C, E, G and the high C, like a music box. */
  function win() {
    if (!ctx || ctx.state !== 'running') return;
    loadChimes();
    var t = ctx.currentTime + 0.02;
    ding('glockenspiel/C6', t, 0.3);
    ding('glockenspiel/E6', t + 0.12, 0.3);
    ding('glockenspiel/G6', t + 0.24, 0.3);
    ding('glockenspiel/C6', t + 0.38, 0.34, 2);
  }

  /* Plays an instrument's identification clip. Resolves true if it sounded,
     false if its clips are missing (never substitutes another sound), and null
     if another sound replaced it before it started. */
  function playInstrument(inst) {
    stopAll();
    var token = playToken;
    return unlock().then(function () {
      var unique = inst.clip.filter(function (s, i, all) { return all.indexOf(s) === i; });
      return Promise.all(unique.map(function (s) {
        return load(inst.id + '/' + s + '.mp3');
      })).then(function (buffers) {
        if (token !== playToken) return null;
        if (buffers.some(function (b) { return !b; })) return false;
        var t = ctx.currentTime + 0.05;
        inst.clip.forEach(function (s, i) {
          var last = i === inst.clip.length - 1;
          playBuffer(buffers[unique.indexOf(s)], {
            when: t + i * inst.step,
            dur: last ? 1.6 : Math.max(inst.step, inst.ring || 0)
          });
        });
        return true;
      });
    });
  }

  /* Audio-clock time of what the listener is hearing now. */
  function heardTime() {
    return ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0);
  }

  /* Converts an input event to the audio clock, removing event-queue delay. */
  function eventTime(e) {
    var lag = e && e.timeStamp ? Math.max(0, Math.min(0.2, (performance.now() - e.timeStamp) / 1000)) : 0;
    return heardTime() - lag;
  }

  MG.audio = {
    context: getContext, unlock: unlock,
    /* Where other sound code connects, so muting covers it too. */
    output: function () { return getContext() ? volume : null; },
    /* The shared mixer input, and stopAll's list: for synthesised voices built elsewhere (synth.js). */
    bus: function () { return getContext() ? master : null; },
    track: track,
    /* Silences everything without stopping the audio clock, so games keep their timing. */
    mute: function (on) { if (getContext()) volume.gain.value = on ? 0 : 1; }, pause: pause, resume: resume, load: load, stopAll: stopAll,
    loadPlayable: loadPlayable, playPitch: playPitch, playInstrument: playInstrument,
    click: click, action: action, feedback: feedback, win: win,
    /* Seconds until the question sounds already started have been heard (0 when quiet). */
    busy: function () { return ctx && ctx.state === 'running' ? Math.max(0, busyEnd - ctx.currentTime) : 0; },
    /* When (Date.now()) the last such sound started; mark() is for sound code built elsewhere. */
    startedAt: function () { return startedAt; },
    mark: function (when, len) { mark(when, len); },
    /* A simple synthesised sound: tone(frequency, when, seconds, volume, wave, endFrequency) */
    tone: function (freq, when, dur, peak, type, endFreq) { if (getContext()) { when = Math.max(when || 0, ctx.currentTime); tone(freq, when, dur, peak, type, endFreq); mark(when, dur); } },
    /* A filtered noise burst, for pops and splashes. */
    noise: function (freq, q, when, dur, peak) { if (getContext()) { when = Math.max(when || 0, ctx.currentTime); burst(freq, q, when, dur, peak); mark(when, dur); } },
    heardTime: heardTime, eventTime: eventTime, midiToName: midiToName
  };
})();
