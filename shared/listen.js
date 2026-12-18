/* Listening through the microphone: how high a voice or a guitar string is (pitch).
   Nothing is recorded or sent anywhere: the sound is measured on this device and thrown away.

   MG.listen.start()  asks for the microphone. Resolves true, or false when it is not allowed.
   MG.listen.pitch()  { freq, midi, cents, level }: freq is null when nothing clear is heard.
   MG.listen.stop()   lets go of the microphone.
   MG.listen.fake(fn) for tests: fn() returns a frequency (or null) instead of the microphone. */
(function () {
  'use strict';
  var MG = window.MG, A = MG.audio;
  var stream = null, source = null, analyser = null, buf = null, fake = null;

  function start() {
    if (fake) return Promise.resolve(true);
    if (analyser) return Promise.resolve(true);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(false);
    return A.unlock().then(function (ctx) {
      return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (s) {
        stream = s;
        source = ctx.createMediaStreamSource(s);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 4096;
        buf = new Float32Array(analyser.fftSize);
        source.connect(analyser); // not to the speakers: no echo
        return true;
      });
    }).catch(function () { return false; });
  }
  function stop() {
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    if (source) source.disconnect();
    stream = source = analyser = null;
  }

  /* Autocorrelation: the sound compared with itself, shifted. The shift where it matches best is
     one wobble of the string or the voice. sampleRate: samples a second. */
  function detect(data, sampleRate) {
    var n = data.length, rms = 0, i;
    for (i = 0; i < n; i++) rms += data[i] * data[i];
    rms = Math.sqrt(rms / n);
    if (rms < 0.01) return { freq: null, level: rms };
    // Trim the quiet start and end.
    var lo = 0, hi = n - 1, edge = 0.2;
    for (i = 0; i < n / 2; i++) if (Math.abs(data[i]) < edge) { lo = i; break; }
    for (i = 1; i < n / 2; i++) if (Math.abs(data[n - i]) < edge) { hi = n - i; break; }
    var x = data.slice(lo, hi), m = Math.min(x.length, Math.floor(sampleRate / 55));
    if (x.length < 2 * m) m = Math.floor(x.length / 2);
    var c = new Float32Array(m);
    for (var lag = 0; lag < m; lag++) {
      var sum = 0;
      for (i = 0; i < x.length - lag; i++) sum += x[i] * x[i + lag];
      c[lag] = sum;
    }
    var d = 0;
    while (d < m - 1 && c[d] > c[d + 1]) d++;
    var best = -1, at = -1;
    for (i = d; i < m; i++) if (c[i] > best) { best = c[i]; at = i; }
    if (at <= 0 || best < c[0] * 0.5) return { freq: null, level: rms };
    // A little more exact, between two samples.
    var a = c[at - 1] || 0, b = c[at], e = c[at + 1] || 0, shift = (a - e) / (2 * (a - 2 * b + e) || 1);
    var freq = sampleRate / (at + (isFinite(shift) ? shift : 0));
    return freq > 50 && freq < 1600 ? { freq: freq, level: rms } : { freq: null, level: rms };
  }
  function describe(freq, level) {
    if (!freq) return { freq: null, midi: null, cents: 0, level: level || 0 };
    var exact = 69 + 12 * Math.log2(freq / 440), midi = Math.round(exact);
    return { freq: freq, midi: midi, cents: Math.round((exact - midi) * 100), exact: exact, level: level || 0.1 };
  }
  function pitch() {
    if (fake) return describe(fake(), 0.2);
    if (!analyser) return describe(null, 0);
    analyser.getFloatTimeDomainData(buf);
    // Half the window is enough for voices and strings, and twice as quick.
    var r = detect(buf.subarray(0, 2048), A.context().sampleRate);
    return describe(r.freq, r.level);
  }
  /* How far apart two pitches are in semitones, ignoring octaves (a child sings an octave
     higher than a man): from -6 to 6. */
  function apart(exact, midi) {
    var d = (exact - midi) % 12;
    if (d > 6) d -= 12;
    if (d < -6) d += 12;
    return d;
  }

  MG.listen = {
    start: start, stop: stop, pitch: pitch, detect: detect, apart: apart,
    fake: function (fn) { fake = fn; },
    on: function () { return !!(fake || analyser); }
  };
})();
