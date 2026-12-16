/* Free Play and the four guitar games.
   A game may define: start, stop, update(dt), down(p, e), cross(list, e), up(p, e, info), key(code, e), resize */
import {
  CHORDS, SONGS, TUNES, COLORS, STRING_COLORS, NOTES, STRING_NAMES,
  midiAt, noteName, chart, chordMarkers, positions, stars
} from './music.js';
import { SongLesson, loadSheet } from './song.js';
import { HOLE_Y } from './stage.js';
import * as sound from './sound.js';

const pick = list => list[Math.floor(Math.random() * list.length)];

/* ---------- Free Play (home page) ---------- */
export class FreePlay {
  constructor(app) { this.app = app; this.chord = null; }
  start() {
    this.app.stage.poseHome();
    this.setChord('Em');
  }
  setChord(name) {
    this.chord = CHORDS[name];
    this.app.stage.setMarkers([]);
    this.app.onChord(name);
  }
  frets() { return this.chord.frets; }
  cross(list) { this.app.sweep(list, this.frets()); }
  up(p, e, info) { if (!info.crossed) this.app.tapString(p, this.frets()); }
  key(code) {
    if (code === 'ArrowDown' || code === 'ArrowUp') { this.app.strum(this.frets(), code === 'ArrowDown' ? 1 : -1); return true; }
    const n = /^Digit([1-9])$/.exec(code);
    const name = n && Object.keys(CHORDS)[n[1] - 1];
    if (name) { this.setChord(name); this.app.strum(this.frets(), 1); return true; }
    return false;
  }
}

/* ---------- Chord Builder ---------- */
/* Build each chord, then play a whole song with them (see song.js). Songs only use
   chords from the same level or an earlier one. */
export class ChordBuilder {
  static PEEK = 1; // seconds the finger numbers show with each new chord
  static AID = 3; // seconds they show after Show aid
  static info = {
    id: 'chords', name: 'Chord Builder', tag: 'Build chords, then play a song',
    levels: [
      { id: 'first', name: 'First chords', about: 'Build Em, Am and E, then play your first song', set: ['Em', 'Am', 'E'], count: 6, songs: ['moon'] },
      { id: 'more', name: 'Three more chords', about: 'Build C, G and D, then play Ode to Joy', set: ['C', 'G', 'D'], count: 6, songs: ['odeInG'] },
      { id: 'open', name: 'Open chords', about: 'Build eight chords from memory', set: ['Em', 'Am', 'C', 'G', 'D', 'E', 'A', 'Dm'], count: 8, songs: ['twinkle'] },
      { id: 'speed', name: 'Chord changes', about: 'How many can you build in 60 seconds?', set: ['Em', 'Am', 'C', 'G', 'D', 'E', 'A', 'Dm'], seconds: 60, songs: ['odeInG'] },
      { id: 'barre', name: 'Barre chords', about: 'Hold many strings with one finger', set: ['F', 'Bm'], count: 4, songs: ['mary', 'odeInD'] },
      { id: 'master', name: 'Chord master', about: 'All ten chords, from memory', set: ['Em', 'Am', 'C', 'G', 'D', 'E', 'A', 'Dm', 'F', 'Bm'], count: 10, songs: ['mary', 'odeInD'] }
    ]
  };
  constructor(app, level) { Object.assign(this, { app, level, done: 0, tries: 0, song: null, chord: null, busy: false, time: level.seconds || 0, bag: [], guideTime: 0 }); }

  start() {
    this.app.stage.poseFrets(4, -0.12);
    // The finger numbers show for a moment with each new chord, then hide, so chords are built
    // from memory. Show aid brings them back for three seconds; pressing it again meanwhile
    // does nothing, and the next chord clears it.
    this.aidButton = this.app.button('💡 Show aid', () => this.aid());
    this.aidButton.id = 'show-aid';
    this.app.dock([
      this.app.button('Strum', () => this.check(), 'primary big'),
      this.aidButton,
      this.app.button('Clear', () => { if (!this.busy) { this.reset(); this.show(); } })
    ]);
    loadSheet(); // ready for the song
    this.next();
  }
  stop() { if (this.song) this.song.stop(); }
  reset() { this.dots = [0, 0, 0, 0, 0, 0]; this.barre = null; }
  next() {
    if (this.song) return; // time ran out just after the last chord
    if (this.level.count && this.done >= this.level.count) return this.end();
    if (!this.bag.length) {
      this.bag = [...this.level.set].sort(() => Math.random() - 0.5);
      if (this.chord && this.bag[0] === this.chord.name) this.bag.push(this.bag.shift());
    }
    this.chord = CHORDS[this.bag.shift()];
    this.reset();
    this.busy = false;
    this.app.prompt(this.chord.name, this.chord.full);
    this.guideTime = ChordBuilder.PEEK;
    this.aidShown();
    this.show();
    this.stats();
  }
  stats() {
    const { seconds, count } = this.level;
    if (seconds) {
      const left = Math.max(0, Math.ceil(this.time));
      this.app.stats({ Chords: this.done });
      this.app.progress(seconds - left, seconds, `${left} second${left === 1 ? '' : 's'} left`);
    } else {
      this.app.stats({ Tries: this.tries });
      this.app.progress(this.done, count, `Chord ${Math.min(this.done + 1, count)} of ${count}`);
    }
  }
  /* Shows the finger numbers for AID seconds. Not while they are showing already. */
  aid() {
    if (this.guideTime > 0 || this.busy || this.song || !this.chord) return;
    this.guideTime = ChordBuilder.AID;
    this.aidShown();
    this.show();
  }
  aidShown() {
    const on = this.guideTime > 0;
    if (!this.aidButton) return;
    this.aidButton.disabled = on;
    this.aidButton.setAttribute('aria-pressed', String(on));
  }
  /* The fret actually pressed on each string. */
  pressed() {
    return this.dots.map((f, s) => {
      const b = this.barre;
      return Math.max(f, b && s >= b[1] && s <= b[2] ? b[0] : 0);
    });
  }
  show(wrong = []) {
    const list = [];
    const now = this.pressed();
    if (this.barre) list.push({ string: this.barre[1], fret: this.barre[0], label: 1, color: COLORS.gold, barreTo: this.barre[2] });
    this.dots.forEach((f, s) => {
      if (!f) return;
      const right = this.chord.frets[s] === f;
      list.push({ string: s, fret: f, label: right ? this.chord.fingers[s] : '', color: wrong.includes(s) ? COLORS.red : STRING_COLORS[s] });
    });
    if (this.guideTime > 0) {
      chordMarkers(this.chord, true).forEach(m => {
        const covered = m.barreTo === undefined ? now[m.string] === m.fret
          : this.barre && this.barre.join() === this.chord.barre.join();
        if (!covered) list.push(m);
      });
    }
    this.chord.frets.forEach((f, s) => {
      if (f < 0) list.push({ string: s, fret: 0, label: '✕', color: COLORS.rose, hollow: true });
      else if (wrong.includes(s) && !this.dots[s]) list.push({ string: s, fret: f, label: f ? '!' : 'O', color: COLORS.red, hollow: true });
    });
    this.app.stage.setMarkers(list);
  }
  cell(p) { return this.app.stage.fretAt(p, 4); }
  down(p) {
    if (this.song) return this.song.down();
    this.from = this.busy ? null : this.cell(p);
    this.to = this.from;
  }
  cross(list) { if (this.song) this.song.cross(list); }
  move(p) {
    const c = this.from && this.cell(p);
    if (c) this.to = c;
  }
  up() {
    const a = this.from, b = this.to;
    this.from = null;
    if (!a || this.busy || this.song) return;
    if (a.fret > 0 && Math.abs(a.string - b.string) >= 2) {
      const lo = Math.min(a.string, b.string), hi = Math.max(a.string, b.string);
      this.barre = [a.fret, lo, hi];
      for (let s = lo; s <= hi; s++) {
        if (this.dots[s] === a.fret) this.dots[s] = 0;
        this.app.pluck(s, this.pressed()[s], 0.5, (s - lo) * 0.03);
      }
    } else if (a.fret === 0) {
      this.dots[a.string] = 0;
      this.app.pluck(a.string, this.pressed()[a.string], 0.6);
    } else {
      const bar = this.barre;
      if (bar && bar[0] === a.fret && a.string >= bar[1] && a.string <= bar[2] && !this.dots[a.string]) this.barre = null;
      else this.dots[a.string] = this.dots[a.string] === a.fret ? 0 : a.fret;
      this.app.pluck(a.string, this.pressed()[a.string], 0.7);
      this.app.stage.particles.burst(this.app.stage.at(a.string, a.fret), STRING_COLORS[a.string], 14, { speed: 0.5, size: 0.05 });
    }
    this.show();
    if (this.level.seconds && !this.wrong().length) this.check();
  }
  wrong() {
    const now = this.pressed();
    return this.chord.frets.map((f, s) => (f >= 0 && f !== now[s] ? s : -1)).filter(s => s >= 0);
  }
  check() {
    if (this.busy) return;
    const now = this.pressed();
    const wrong = this.wrong();
    this.app.strum(this.chord.frets.map((f, s) => (f < 0 ? -1 : now[s])), 1);
    if (wrong.length) {
      this.tries++;
      this.show(wrong);
      this.app.flash(wrong.length === 1 ? 'So close! Check the red string' : 'Listen… then fix the red strings', 'bad');
      this.stats();
      return;
    }
    this.busy = true;
    this.done++;
    const st = this.app.stage;
    this.chord.frets.forEach((f, s) => { if (f >= 0) st.particles.burst(st.at(s, f), STRING_COLORS[s], 26, { speed: 1, life: 1, size: 0.08 }); });
    st.wave(st.at(2, 2), COLORS.gold, 1.6);
    this.app.flash(pick(['Beautiful!', 'That rings!', 'Perfect shape!', 'Bravo!']), 'good');
    this.stats();
    this.app.later(() => this.next(), this.level.seconds ? 450 : 1500);
  }
  update(dt) {
    if (this.song) return;
    if (this.level.seconds) {
      const before = Math.ceil(this.time);
      this.time -= dt;
      if (this.time <= 0) return this.end();
      if (Math.ceil(this.time) !== before) this.stats();
    }
    if (this.guideTime > 0) {
      this.guideTime -= dt;
      if (this.guideTime <= 0) {
        this.guideTime = 0;
        this.aidShown();
        if (!this.busy) this.show();
      }
    }
  }
  end() {
    const speed = !!this.level.seconds;
    const built = `${this.done} chord${this.done === 1 ? '' : 's'}`;
    const result = {
      title: speed ? built : 'All chords built',
      text: speed ? 'in 60 seconds' : `${this.tries} wrong strum${this.tries === 1 ? '' : 's'}`,
      stars: speed ? stars(this.done, [4, 8, 13]) : Math.max(1, 3 - Math.floor(this.tries / 2))
    };
    // The stars are safe, even if the player leaves during the song.
    this.app.award(result.stars);
    const tune = TUNES[pick(this.level.songs)];
    this.song = new SongLesson(this.app, tune, finished => this.app.finish(finished
      ? { ...result, title: `You played “${tune.name}”!`, text: speed ? `You also built ${built} in 60 seconds.` : `You built every chord with ${result.text}.` }
      : result));
    this.song.start();
  }
  key(code) {
    if (code !== 'Space' && code !== 'ArrowDown') return false;
    if (this.song) this.song.play(); else this.check();
    return true;
  }
}

/* ---------- Strum Along ---------- */
const PERFECT = 0.1, GOOD = 0.2; // seconds, kept generous for children

/* Finds the strum a swipe belongs to. Exported for tests. */
export function judge(notes, time, type) {
  let best = null;
  for (const n of notes) {
    if (n.done) continue;
    const d = Math.abs(n.at - time);
    if (d <= GOOD && (!best || d < Math.abs(best.at - time))) best = n;
  }
  if (!best) return null;
  if (best.type !== type) return { note: best, result: 'wrong' };
  return { note: best, result: Math.abs(best.at - time) <= PERFECT ? 'perfect' : 'good' };
}

export class StrumAlong {
  static info = {
    id: 'strum', name: 'Strum Along', tag: 'Play rhythm guitar with a band',
    levels: SONGS.map(s => ({ id: s.id, name: s.name, about: `${s.level}: ${s.about}`, song: s }))
  };
  constructor(app, level) {
    Object.assign(this, { app, song: level.song, score: 0, combo: 0, best: 0, hits: 0, beat: 60 / level.song.bpm, ready: false, lastBeat: -99, lastBar: -1, chordName: '' });
    this.offset = Number(window.MG.store.get('tapOffset', 0)) || 0;
  }
  start() {
    const { app } = this;
    app.stage.poseStrum();
    app.stage.setMarkers([]);
    app.stage.target.visible = true;
    app.dock([
      app.button('↓ Down', null, 'primary pad', e => this.buttonStrum(1, e)),
      app.button('✕ Mute', null, 'pad violet', e => this.buttonMute(e)),
      app.button('↑ Up', null, 'pad gold', e => this.buttonStrum(-1, e))
    ]);
    app.prompt(this.song.bars[0], 'Get ready…');
    app.progress(0, this.song.bars.length, 'Get ready…');
    this.stats();
    // A metronome above the guitar: four dots for the beats of the bar, the beat now lit, in
    // time with the clicks. Under it, the next strum and a timer that runs down to zero at
    // the exact moment to strum. All of it, the picks and the scoring use the same audio clock.
    this.metro = document.createElement('div');
    this.metro.className = 'metro';
    this.metro.id = 'metro';
    this.metro.setAttribute('aria-hidden', 'true');
    this.metro.innerHTML = '<span class="metro-dots"><i></i><i></i><i></i><i></i></span>' +
      '<b class="metro-next">Get ready…</b><span class="metro-timer"><i></i></span>';
    document.querySelector('.prompt').appendChild(this.metro);
    this.dots = Array.from(this.metro.querySelectorAll('i'));
    sound.load().then(() => {
      if (!app.isCurrent(this)) return;
      const root = name => { const m = midiAt(0, 0) + ((NOTES.indexOf(name.replace('m', '')) - 4 + 12) % 12); return m; };
      this.first = sound.playBand(this.song, sound.now() + 1.2, root);
      this.notes = chart(this.song).map(n => ({ ...n, at: this.first + n.t * this.beat, mesh: null, done: false }));
      this.endAt = this.first + this.song.bars.length * 4 * this.beat + 0.8;
      this.ready = true;
    });
  }
  stats() {
    this.app.stats({ Score: this.score, Streak: this.combo, Power: '×' + this.power() });
  }
  power() { return Math.min(4, 1 + Math.floor(this.combo / 8)); }
  frets() { return CHORDS[this.chordName || this.song.bars[0]].frets; }
  time(e) { return (e ? sound.eventTime(e) : sound.heard()) - this.offset; }

  /* A swipe plucks each string it crosses, and counts once it has crossed two. */
  cross(list, e) {
    this.app.sweep(list, this.frets());
    for (const c of list) {
      if (!this.swipe || this.swipe.dir !== c.dir) this.swipe = { dir: c.dir, n: 0, at: this.time(e), judged: false };
      if (++this.swipe.n >= 2 && !this.swipe.judged) {
        this.swipe.judged = true;
        this.hit(c.dir > 0 ? 'D' : 'U', this.swipe.at);
      }
    }
  }
  down(p, e) { this.swipe = null; this.downAt = this.time(e); }
  up(p, e, info) {
    if (!info.crossed && info.moved < 14) this.doMute(this.downAt);
    this.swipe = null;
  }
  buttonStrum(dir, e) {
    this.app.strum(this.frets(), dir);
    this.hit(dir > 0 ? 'D' : 'U', this.time(e));
  }
  buttonMute(e) { this.doMute(this.time(e)); }
  doMute(at) {
    sound.mute();
    this.app.stage.strings.forEach(s => { s.amp *= 0.15; s.u.uGlow.value *= 0.3; });
    this.hit('X', at);
  }

  hit(type, at) {
    if (!this.ready) return;
    const r = judge(this.notes, at, type);
    if (!r) return;
    const st = this.app.stage;
    r.note.done = true;
    if (r.note.mesh) { st.dispose(r.note.mesh); r.note.mesh = null; }
    if (r.result === 'wrong') {
      this.combo = 0;
      this.app.flash({ D: 'That one was down ↓', U: 'That one was up ↑', X: 'That one was a mute ✕' }[r.note.type], 'bad');
    } else {
      const perfect = r.result === 'perfect';
      this.hits++;
      this.combo++;
      this.best = Math.max(this.best, this.combo);
      this.score += (perfect ? 100 : 60) * this.power();
      const color = { D: COLORS.coral, U: COLORS.gold, X: COLORS.violet }[type];
      const p = st.holePoint();
      st.target.material.uniforms.uPulse.value = perfect ? 3 : 1.6;
      st.particles.burst(p, color, perfect ? 50 : 24, { speed: 1.9, life: 0.8, size: 0.1 });
      if (perfect) st.wave(p, color, 1.3);
      if (this.combo > 0 && this.combo % 8 === 0) {
        st.celebrate();
        this.app.flash(`${this.combo} in a row!`, 'good');
      } else this.app.flash(perfect ? 'Perfect' : 'Good', 'good');
    }
    this.stats();
  }

  update() {
    if (!this.ready) return;
    const t = sound.heard(), st = this.app.stage;
    const beats = (t - this.first) / this.beat;
    const whole = Math.floor(beats);
    if (whole !== this.lastBeat) {
      this.lastBeat = whole;
      const on = ((whole % 4) + 4) % 4;
      this.dots.forEach((d, i) => {
        d.classList.toggle('is-on', i === on);
        d.classList.toggle('is-one', i === 0 && on === 0);
      });
      if (this.dots[on]) { this.dots[on].classList.remove('pulse'); void this.dots[on].offsetWidth; this.dots[on].classList.add('pulse'); }
      st.target.material.uniforms.uPulse.value = Math.max(st.target.material.uniforms.uPulse.value, 0.7);
      st.energy = Math.max(st.energy, 0.16);
    }
    // Change chord slightly early, so an early strum plays the right one.
    const bar = Math.min(this.song.bars.length - 1, Math.max(0, Math.floor((beats + 0.2) / 4)));
    const chord = this.song.bars[bar];
    if (beats < 0) this.app.prompt(chord, beats < -4 ? 'Get ready…' : String(Math.min(4, 5 + whole)));
    else {
      const next = this.song.bars[bar + 1];
      this.app.prompt(chord, next ? `Next: ${next}` : 'Last bar!');
    }
    if (bar !== this.lastBar) {
      this.lastBar = bar;
      this.app.progress(bar, this.song.bars.length, `Bar ${bar + 1} of ${this.song.bars.length}`);
    }
    this.chordName = chord;
    this.countdown(t);

    // Phones have less room, so picks fly faster and smaller to stay apart.
    const narrow = st.w < st.h;
    const lead = narrow ? Math.max(1.4, this.beat * 2) : Math.max(2, this.beat * 3.2);
    const travel = (st.view.dist * st.tan * st.camera.aspect - st.view.ox) * 1.25;
    for (const n of this.notes) {
      const left = n.at - t;
      if (left > lead) break;
      if (n.done) continue;
      if (left < -GOOD - 0.05 - Math.max(0, this.offset)) {
        n.done = true;
        if (n.mesh) { st.dispose(n.mesh); n.mesh = null; }
        if (this.combo) { this.combo = 0; this.stats(); }
        continue;
      }
      if (!n.mesh) n.mesh = st.makePick(n.type);
      const k = left / lead;
      n.mesh.position.set(0, HOLE_Y + travel * k, 0.5 + Math.max(0, k) ** 2 * 0.9);
      n.mesh.rotation.y = Math.max(0, k) * 0.7;
      n.mesh.scale.setScalar((narrow ? 0.72 : 1) * (left < 0 ? 1 + left * 2 : 1 + (0.12 * Math.max(0, 0.3 - left)) / 0.3));
    }
    if (t > this.endAt) this.end();
  }
  /* "↓ Down in 0.8 s": the next strum and the seconds until it, and a bar that empties from
     the strum before (or the start) to zero exactly at this one. During a rest it already
     counts down to the next strum. this.cue is kept for the tests: { type, left }. */
  countdown(t) {
    const box = this.metro && this.metro.querySelector('.metro-next');
    const bar = this.metro && this.metro.querySelector('.metro-timer i');
    if (!box) return;
    const i = this.notes.findIndex(n => !n.done && n.at > t - PERFECT);
    const next = this.notes[i];
    if (!next) { box.textContent = 'Last strum done!'; box.classList.remove('is-now'); bar.style.transform = 'scaleX(0)'; this.cue = null; return; }
    const from = i > 0 ? this.notes[i - 1].at : this.first - 4 * this.beat;
    const left = Math.max(0, next.at - t);
    const way = { D: '↓ Down', U: '↑ Up', X: '✕ Mute' }[next.type];
    const now = left <= 0.05;
    const text = now ? `${way}: now!` : `${way} in ${left.toFixed(1)} s`;
    if (box.textContent !== text) box.textContent = text;
    box.classList.toggle('is-now', now);
    bar.style.transform = `scaleX(${Math.min(1, left / Math.max(0.05, next.at - from)).toFixed(3)})`;
    this.cue = { type: next.type, left };
  }
  end() {
    const accuracy = Math.round((this.hits / this.notes.length) * 100);
    this.app.finish({
      title: `${this.score.toLocaleString('en')} points`,
      text: `${accuracy}% of strums played. Best streak: ${this.best}`,
      stars: stars(accuracy, [45, 70, 88])
    });
  }
  stop() {
    this.ready = false;
    if (this.metro) { this.metro.remove(); this.metro = null; }
    this.app.stage.target.visible = false;
    (this.notes || []).forEach(n => { if (n.mesh) this.app.stage.dispose(n.mesh); n.mesh = null; });
  }
  key(code, e) {
    if (code === 'ArrowDown') this.buttonStrum(1, e);
    else if (code === 'ArrowUp') this.buttonStrum(-1, e);
    else if (code === 'Space') this.buttonMute(e);
    else return false;
    return true;
  }
}

/* ---------- Note Comets ---------- */
/* fall: seconds to reach the neck. most: comets in the sky at once. */
const SPEEDS = [
  { id: 'easy', name: 'Easy', about: 'Slow comets, one at a time', fall: 14, most: 1 },
  { id: 'medium', name: 'Medium', about: 'Steady comets, up to two at a time', fall: 10, most: 2 },
  { id: 'hard', name: 'Hard', about: 'Quick comets, up to three at a time', fall: 7, most: 3 }
];
const natural = m => noteName(m).length === 1;

/* Draws a treble staff with one note. midi is the sounding pitch; guitar is
   written an octave higher. */
function drawStaff(g, midi) {
  const steps = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
  const written = midi + 12;
  const step = (Math.floor(written / 12) - 1) * 7 + steps[written % 12]; // E4, the bottom line, is 30
  const gap = 18, bottom = 152;
  const yOf = n => bottom - ((n - 30) * gap) / 2;
  g.lineWidth = 3;
  const line = (y, a, b) => { g.beginPath(); g.moveTo(a, y); g.lineTo(b, y); g.stroke(); };
  for (let i = 0; i < 5; i++) line(bottom - i * gap, 44, 212);
  for (let n = 28; n >= step; n -= 2) line(yOf(n), 106, 160);
  for (let n = 40; n <= step; n += 2) line(yOf(n), 106, 160);
  const y = yOf(step);
  g.beginPath(); g.ellipse(133, y, 12, 9, -0.35, 0, 7); g.fill();
  g.lineWidth = 4;
  const up = step < 34;
  g.beginPath(); g.moveTo(133 + (up ? 11 : -11), y); g.lineTo(133 + (up ? 11 : -11), y + (up ? -56 : 56)); g.stroke();
}

export class NoteComets {
  static info = {
    id: 'comets', name: 'Note Comets', tag: 'Learn every note on the neck', speeds: SPEEDS,
    levels: [
      { id: 'open', name: 'Open strings', about: 'E, A, D, G and B', frets: 3, test: (m, s, f) => f === 0, openOnly: true },
      { id: 'first', name: 'First position', about: 'Natural notes up to fret 3', frets: 3, test: natural },
      { id: 'far', name: 'Up to fret 5', about: 'Natural notes up to fret 5', frets: 5, test: natural },
      { id: 'sharp', name: 'Sharps too', about: 'All the notes up to fret 5', frets: 5, test: () => true },
      { id: 'read', name: 'Read the music', about: 'Find the exact note written on the staff', frets: 3, test: natural, staff: true },
      { id: 'read-far', name: 'Read higher notes', about: 'Read the staff, with notes up to fret 5', frets: 5, test: natural, staff: true }
    ]
  };
  constructor(app, level) { Object.assign(this, { app, level, comets: [], caught: 0, lives: 5, combo: 0, score: 0, wait: 1, last: null, over: false }); }
  start() {
    this.goal = 20;
    this.speed = this.app.speed;
    // Reading music takes longer than reading a letter.
    this.fall = this.speed.fall * (this.level.staff ? 1.4 : 1);
    this.app.stage.poseFrets(this.level.frets, -0.42);
    this.app.stage.setMarkers(this.labels());
    this.app.dock([]);
    this.app.prompt('', '');
    this.pool = positions(this.level.frets, this.level.test).map(([s, f]) => midiAt(s, f));
    this.stats();
  }
  labels() {
    return this.level.openOnly ? STRING_NAMES.map((n, s) => ({ string: s, fret: 0, label: n, color: STRING_COLORS[s], hollow: true })) : [];
  }
  stats() {
    this.app.progress(this.caught, this.goal, `${this.caught} of ${this.goal} notes`);
    this.app.stats({ Score: this.score, Lights: '●'.repeat(this.lives) + '○'.repeat(5 - this.lives) });
  }
  matches(comet, midi) { return this.level.staff ? comet.midi === midi : (comet.midi - midi) % 12 === 0; }

  spawn() {
    const active = this.comets.map(c => c.midi % 12);
    const free = this.pool.filter(m => m !== this.last && !active.includes(m % 12));
    if (!free.length) return;
    const midi = this.last = pick(free);
    const st = this.app.stage;
    const h = st.halfHeight(), w = h * st.camera.aspect;
    // Written notes need more room than letters.
    const size = this.level.staff ? Math.min(0.5 * h, 0.64 * w) : Math.min(0.3 * h, 0.44 * w);
    const color = pick([COLORS.coral, COLORS.violet, COLORS.mint, COLORS.rose, COLORS.gold]);
    const mesh = st.makeComet(g => {
      if (this.level.staff) return drawStaff(g, midi);
      g.font = '700 118px "Fredoka", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(noteName(midi), 128, 138);
    }, color, size);
    const comet = { midi, mesh, color, size, x: (Math.random() * 1.5 - 0.75) * (w - size / 2), k: 0, wobble: Math.random() * 6 };
    this.comets.push(comet);
    this.place(comet);
  }
  place(c) {
    const h = this.app.stage.halfHeight();
    const top = h + c.size * 0.6, bottom = this.floor();
    c.mesh.position.set(c.x + Math.sin(this.app.stage.time * 1.2 + c.wobble) * c.size * 0.2, top + (bottom - top) * c.k, 0.4);
  }
  /* Comets land on the top edge of the neck. */
  floor() { return this.app.stage.at(5, 1).y + 0.1 * this.app.stage.view.spread; }

  update(dt) {
    if (this.over) return;
    const st = this.app.stage;
    // The speed never changes during a round. An empty sky soon gets a new comet.
    this.wait -= dt;
    if (!this.comets.length) this.wait = Math.min(this.wait, 1);
    if (this.wait <= 0 && this.comets.length < this.speed.most) {
      this.spawn();
      this.wait = this.fall / this.speed.most;
    }
    for (const c of [...this.comets]) {
      c.k += dt / this.fall;
      this.place(c);
      const p = c.mesh.position.clone();
      p.y += c.size * 0.35;
      p.z -= 0.1;
      st.particles.emit(p, c.color, { speed: c.size * 0.35, life: 0.7, size: c.size * 0.34, gravity: -c.size * 2.2, spread: c.size * 0.22 });
      if (c.k >= 1) this.land(c);
      if (this.over) return;
    }
  }
  remove(c) {
    this.comets.splice(this.comets.indexOf(c), 1);
    this.app.stage.dispose(c.mesh);
  }
  land(c) {
    const st = this.app.stage;
    st.particles.burst(c.mesh.position, COLORS.red, 60, { speed: 1.6, life: 1, size: 0.12 });
    this.remove(c);
    this.lives--;
    this.combo = 0;
    sound.bad();
    const [s, f] = positions(this.level.frets, m => this.matches(c, m))[0];
    st.setMarkers([...this.labels().filter(m => m.string !== s), { string: s, fret: f, label: noteName(c.midi), color: COLORS.red }]);
    this.app.flash(`${noteName(c.midi)} was here`, 'bad');
    this.restoreLater();
    this.stats();
    if (!this.lives) this.end(false);
  }
  restoreLater() {
    const mark = this.mark = {};
    this.app.later(() => { if (this.mark === mark && !this.over) this.app.stage.setMarkers(this.labels()); }, 1500);
  }
  down(p) {
    if (this.over) return;
    const st = this.app.stage;
    const c = st.fretAt(p, this.level.frets);
    if (!c) return;
    const midi = midiAt(c.string, c.fret);
    this.app.pluck(c.string, c.fret, 0.85);
    const target = this.comets.filter(x => this.matches(x, midi)).sort((a, b) => b.k - a.k)[0];
    if (!target) {
      this.combo = 0;
      st.setMarkers([...this.labels().filter(m => m.string !== c.string), { string: c.string, fret: c.fret, label: noteName(midi), color: COLORS.violet }]);
      if (this.comets.length) this.app.flash(`That is ${noteName(midi)}`, 'bad');
      this.restoreLater();
      this.stats();
      return;
    }
    const from = st.at(c.string, c.fret), to = target.mesh.position.clone();
    st.beam(from, to, target.color);
    st.wave(to, target.color, target.size * 1.5);
    st.particles.burst(to, target.color, 80, { speed: target.size * 3.4, life: 1, size: target.size * 0.3, gravity: target.size });
    st.particles.burst(from, COLORS.white, 20, { speed: 0.8, size: 0.07 });
    this.combo++;
    this.caught++;
    this.score += 100 + Math.min(this.combo, 10) * 10 + Math.round((1 - target.k) * 50);
    this.app.flash(this.combo >= 3 ? `${noteName(midi)}! ${this.combo} in a row` : `${noteName(midi)}!`, 'good');
    this.remove(target);
    this.stats();
    if (this.caught >= this.goal) this.end(true);
  }
  end(won) {
    this.over = true;
    this.comets.slice().forEach(c => this.remove(c));
    this.app.later(() => this.app.finish({
      title: won ? 'The sky is clear!' : 'Good try!',
      text: `${this.score.toLocaleString('en')} points. You caught ${this.caught} of ${this.goal} notes`,
      stars: won ? Math.max(1, this.lives - 2) : 0
    }), 900);
  }
  stop() { this.over = true; this.comets.slice().forEach(c => this.remove(c)); }
  resize() { this.comets.forEach(c => { c.x *= 0.7; }); }
}

/* ---------- Echo Me ---------- */
/* E minor pentatonic in open position, low to high. */
const SCALE_SPOTS = [[0, 0], [0, 3], [1, 0], [1, 2], [2, 0], [2, 2], [3, 0], [3, 2], [4, 0], [4, 3], [5, 0], [5, 3]];

/* A singable melody: mostly steps, sometimes a small leap. */
export function makeMelody(length, low, high) {
  const out = [Math.floor((low + high) / 2)];
  while (out.length < length) {
    const last = out[out.length - 1];
    const next = last + pick([-2, -1, -1, 1, 1, 2]);
    if (next >= low && next <= high) out.push(next);
  }
  return out.map(i => SCALE_SPOTS[i]);
}

export class EchoMe {
  static info = {
    id: 'echo', name: 'Echo Me', tag: 'Train your ear and memory',
    levels: [
      { id: 'gentle', name: 'High strings', about: 'Melodies on three strings', low: 6, high: 11, lights: true },
      { id: 'middle', name: 'Four strings', about: 'Melodies on the four thinner strings', low: 4, high: 11, lights: true },
      { id: 'all', name: 'All six strings', about: 'A wider range of notes', low: 0, high: 11, lights: true },
      { id: 'peek', name: 'Peek at two', about: 'All six strings. You see the first two notes', low: 0, high: 11, lights: false, show: 2 },
      { id: 'ear', name: 'By ear', about: 'Three strings. You only see the first note', low: 6, high: 11, lights: false },
      { id: 'ear-all', name: 'Super ears', about: 'All six strings, and you only see the first note', low: 0, high: 11, lights: false }
    ]
  };
  constructor(app, level) { Object.assign(this, { app, level, round: 0, solved: 0, lives: 3, listening: false, marks: [], turn: 0 }); }
  start() {
    this.app.stage.poseFrets(3, -0.08);
    this.app.dock([this.app.button('Hear it again', () => { if (this.listening) this.playback(); })]);
    this.app.later(() => this.nextRound(), 1300);
    this.app.prompt('Listen', 'Watch the strings');
    this.stats();
  }
  guides() {
    return SCALE_SPOTS.slice(this.level.low, this.level.high + 1)
      .map(([string, fret]) => ({ string, fret, label: '', color: STRING_COLORS[string], hollow: true }));
  }
  stats() {
    const now = Math.max(1, this.round);
    this.app.progress(this.solved, 7, `Tune ${now} of 7`);
    this.app.stats({ Notes: this.melody ? this.melody.length : 2, Lives: '●'.repeat(this.lives) + '○'.repeat(3 - this.lives) });
  }
  nextRound() {
    if (this.round >= 7) return this.end(true);
    this.round++;
    this.melody = makeMelody(this.round + 1, this.level.low, this.level.high);
    this.stats();
    this.playback();
  }
  playback() {
    this.listening = false;
    const turn = ++this.turn;
    this.app.prompt('Listen', `${this.melody.length} notes`);
    this.app.stage.setMarkers(this.guides());
    const gap = Math.max(420, 680 - this.round * 30);
    this.melody.forEach((spot, i) => this.app.later(() => {
      if (turn === this.turn) this.sing(spot, this.level.lights || i < (this.level.show || 1));
    }, 500 + i * gap));
    this.app.later(() => {
      if (turn !== this.turn) return;
      this.step = 0;
      this.listening = true;
      this.app.stage.setMarkers(this.guides());
      this.app.prompt('Your turn', `Play ${this.melody.length} notes`);
    }, 600 + this.melody.length * gap);
  }
  sing([string, fret], light) {
    const st = this.app.stage;
    sound.pluck(string, fret, 0.85);
    if (!light) { st.energy = Math.min(1, st.energy + 0.4); st.wave(st.at(2, 2), COLORS.violet, 0.8); return; }
    st.vibrate(string, fret, 0.9);
    this.lightUp(string, fret, STRING_COLORS[string]);
  }
  lightUp(string, fret, color) {
    const st = this.app.stage, p = st.at(string, fret);
    st.setMarkers([...this.guides().filter(m => m.string !== string || m.fret !== fret),
      { string, fret, label: noteName(midiAt(string, fret)), color }]);
    st.particles.burst(p, color, 34, { speed: 0.9, life: 0.9, size: 0.08 });
    st.wave(p, color, 0.45);
  }
  down(p) {
    if (!this.listening) return;
    const c = this.app.stage.fretAt(p, 3);
    if (!c) return;
    const [s, f] = this.melody[this.step];
    const ok = midiAt(c.string, c.fret) === midiAt(s, f);
    this.app.pluck(c.string, c.fret, 0.9);
    this.lightUp(c.string, c.fret, ok ? STRING_COLORS[c.string] : COLORS.red);
    if (!ok) {
      this.listening = false;
      this.turn++;
      this.lives--;
      this.stats();
      if (!this.lives) { this.app.flash('Good try!', 'bad'); this.app.later(() => this.end(false), 900); return; }
      this.app.flash('Not quite. Listen again', 'bad');
      this.app.later(() => this.playback(), 1200);
      return;
    }
    if (++this.step < this.melody.length) {
      this.app.prompt('Your turn', `${this.melody.length - this.step} to go`);
      return;
    }
    this.listening = false;
    this.turn++;
    this.solved++;
    this.stats();
    this.app.flash(pick(['Bravo!', 'You have great ears!', 'Beautiful echo!']), 'good');
    this.app.stage.celebrate();
    this.app.later(() => this.nextRound(), 1500);
  }
  end(won) {
    const { solved } = this;
    this.app.finish({
      title: won ? 'Perfect echo!' : `${solved} ${solved === 1 ? 'melody' : 'melodies'} echoed`,
      text: solved ? `Longest melody: ${solved + 1} notes` : 'Try again. Your ears will warm up!',
      stars: stars(solved, [3, 5, 7])
    });
  }
}

export const GAMES = [ChordBuilder, StrumAlong, NoteComets, EchoMe];
