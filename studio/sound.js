/* Guitar, reverb and backing band, built on the sample loader in shared/audio.js. */
import { TUNING } from './music.js';

const A = window.MG.audio;
const guitar = new Map(); // midi -> { buffer, at }
const band = {};
const voices = [null, null, null, null, null, null];
let lead = null; // the melody note in the Chord Builder song
let ctx = null, out = null, wet = null, loading = null;
let scheduled = [];

/* Recordings start with a little silence; skip it so notes land on time. */
function onset(buffer) {
  const d = buffer.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < d.length; i += 4) peak = Math.max(peak, Math.abs(d[i]));
  let i = 0;
  while (i < d.length && Math.abs(d[i]) < peak * 0.04) i++;
  return Math.max(0, i / buffer.sampleRate - 0.002);
}

function setup() {
  if (ctx) return true;
  ctx = A.context();
  if (!ctx) return false;
  out = ctx.createDynamicsCompressor();
  out.threshold.value = -16;
  out.connect(A.output() || ctx.destination);
  // A small concert hall, made from fading noise.
  const len = Math.floor(ctx.sampleRate * 2);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  const hall = ctx.createConvolver();
  hall.buffer = ir;
  wet = ctx.createGain();
  wet.gain.value = 0.2;
  wet.connect(hall);
  hall.connect(out);
  return true;
}

export function load() {
  if (!setup()) return Promise.resolve();
  if (!loading) {
    const jobs = [];
    for (let m = 40; m <= 76; m += 3) {
      jobs.push(A.load(`classical-guitar/${A.midiToName(m)}.mp3`).then(b => { if (b) guitar.set(m, { buffer: b, at: onset(b) }); }));
    }
    for (const [key, file] of [['kick', 'drum-kit/kick'], ['snare', 'drum-kit/snare'], ['bass', 'bass-guitar/A2']]) {
      jobs.push(A.load(file + '.mp3').then(b => { if (b) band[key] = { buffer: b, at: onset(b) }; }));
    }
    loading = Promise.all(jobs).then(() => { if (guitar.size < 13) loading = null; });
  }
  return loading;
}

export function unlock() {
  if (!setup()) return Promise.reject(new Error('Web Audio is not available'));
  load();
  return A.unlock();
}

export const running = () => !!ctx && ctx.state === 'running';
export const now = () => (ctx ? ctx.currentTime : 0);
export const heard = () => (ctx ? A.heardTime() : 0);
export const eventTime = e => A.eventTime(e);

function play(sample, when, rate, gain, dur, send) {
  const src = ctx.createBufferSource();
  const g = ctx.createGain();
  src.buffer = sample.buffer;
  src.playbackRate.value = rate;
  g.gain.setValueAtTime(gain, when);
  g.gain.setTargetAtTime(0.0001, when + dur, 0.12);
  src.connect(g);
  g.connect(out);
  if (send) g.connect(wet);
  src.start(when, sample.at);
  src.stop(when + dur + 0.8);
  return { src, g };
}

/* The closest recorded note, or null while they are still loading. */
function nearest(midi) {
  let best = null;
  for (const m of guitar.keys()) if (best === null || Math.abs(m - midi) < Math.abs(best - midi)) best = m;
  return best;
}

/* One clear melody note over a chord. */
export function melody(midi) {
  const best = running() ? nearest(midi) : null;
  if (best === null) return;
  if (lead) lead.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
  lead = play(guitar.get(best), ctx.currentTime, 2 ** ((midi - best) / 12), 1, 2.4, true);
}

/* Plucks one string. Like a real string, a new note replaces the old one. */
export function pluck(string, fret, velocity = 0.8, delay = 0, dur = 3) {
  if (!running()) return;
  const when = ctx.currentTime + delay;
  const midi = TUNING[string] + fret;
  const old = voices[string];
  if (old) {
    old.g.gain.cancelScheduledValues(when);
    old.g.gain.setTargetAtTime(0.0001, when, 0.012);
    try { old.src.stop(when + 0.1); } catch (e) { /* already stopped */ }
  }
  const best = nearest(midi);
  if (best !== null) {
    voices[string] = play(guitar.get(best), when, 2 ** ((midi - best) / 12), velocity * 0.8, dur, true);
    return;
  }
  // Samples are still loading: use a plain plucked tone.
  const src = ctx.createOscillator();
  const g = ctx.createGain();
  src.type = 'triangle';
  src.frequency.value = 440 * 2 ** ((midi - 69) / 12);
  g.gain.setValueAtTime(velocity * 0.25, when);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 1.2);
  src.connect(g);
  g.connect(out);
  g.connect(wet);
  src.start(when);
  src.stop(when + 1.3);
  voices[string] = { src, g };
}

/* A muted strum: damp every string and add a percussive tap. */
export function mute() {
  if (!running()) return;
  for (let s = 0; s < 6; s++) pluck(s, 0, 0.35, s * 0.004, 0.02);
  A.action('legs', ctx.currentTime);
}

export const good = () => A.feedback(true);
export const bad = () => A.feedback(false);

/* Schedules a count-in and the backing band. start = audio time of the count-in. */
export function playBand(song, start, rootOf) {
  const beat = 60 / song.bpm;
  const first = start + 4 * beat;
  for (let b = 0; b < 4; b++) A.click(start + b * beat, b === 0);
  song.bars.forEach((chord, bar) => {
    const t = first + bar * 4 * beat;
    for (let b = 0; b < 4; b++) {
      const at = t + b * beat;
      if (band.kick && b % 2 === 0) scheduled.push(play(band.kick, at, 1, 0.55, 0.5).src);
      if (band.snare && b % 2 === 1) scheduled.push(play(band.snare, at, 1, 0.16, 0.25).src);
      A.click(at, b === 0); // the metronome: every beat, the first of the bar a little stronger
      if (band.bass && b % 2 === 0) {
        scheduled.push(play(band.bass, at, 2 ** ((rootOf(chord) - 45) / 12), 0.42, beat * 1.7).src);
      }
    }
  });
  return first;
}

export function stopAll() {
  if (!ctx) return;
  A.stopAll();
  scheduled.forEach(s => { try { s.stop(); } catch (e) { /* already stopped */ } });
  scheduled = [];
  [...voices, lead].forEach(v => { if (v) v.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05); });
}
