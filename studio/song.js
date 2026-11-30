/* The song at the end of Chord Builder. There is no timer: each strum plays the
   next note of the tune with its chord, and a small music sheet follows along. */
import { CHORDS, COLORS, chordMarkers, noteName } from './music.js';
import * as sound from './sound.js';

const { $, el } = window.MG;

/* The music drawing code is large, so it only loads when Chord Builder needs it. */
let loading = null;
const addScript = path => new Promise((done, fail) => {
  document.head.append(el('script', { src: window.MG.base + path, onload: done, onerror: fail }));
});
export function loadSheet() {
  if (!loading) {
    loading = addScript('shared/vendor/vexflow.js')
      .then(() => addScript('shared/notation.js'))
      .then(() => true, () => { loading = null; return false; });
  }
  return loading;
}

/* Note lengths in sixteenths, and how to count them. */
export const COUNTS = {
  2: ['eighth note', 'half a beat'],
  4: ['quarter note', 'count 1'],
  6: ['dotted quarter note', 'one and a half beats'],
  8: ['half note', 'count 1, 2'],
  12: ['dotted half note', 'count 1, 2, 3'],
  16: ['whole note', 'count 1, 2, 3, 4']
};

export class SongLesson {
  /* onEnd(finished) runs when the song ends or the player chooses Finish. */
  constructor(app, tune, onEnd) {
    Object.assign(this, { app, tune, onEnd, at: 0, shown: '', swipe: null, drawn: [], demo: 0, over: false });
  }

  start() {
    const { app, tune } = this;
    app.prompt('', '');
    app.stats({});
    app.dock([
      app.button('Strum', () => this.play(), 'primary big'),
      app.button('Hear it', () => this.hear()),
      app.button('Finish', () => { this.over = true; this.onEnd(false); })
    ]);
    $('#flash').replaceChildren();
    $('#sheet-name').textContent = tune.name;
    $('#sheet-music').replaceChildren();
    $('#sheet').hidden = false;
    // Fit the neck between the sheet and the buttons.
    app.stage.poseFrets(4, 0, () => {
      const top = $('#sheet').getBoundingClientRect().bottom + 14;
      const dock = $('#dock').getBoundingClientRect().top;
      // On a phone held sideways, the buttons sit beside the sheet instead.
      return { top, bottom: dock > top ? innerHeight - dock + 14 : 14 };
    });
    this.show();
    loadSheet().then(ok => {
      if (!ok || this.over) return; // the song still works without the sheet
      this.draw();
      app.stage.resize(); // the sheet may have changed height
      this.show();
    });
  }
  stop() {
    this.over = true;
    $('#sheet').hidden = true;
  }

  draw() {
    const { notes } = this.tune;
    const box = $('#sheet-music');
    const measures = [];
    notes.forEach((n, i) => {
      // Guitar music is written an octave higher than it sounds.
      (measures[n.bar] = measures[n.bar] || []).push({ units: n.units, midi: n.midi + 12, ref: i });
    });
    const staff = el('div', {});
    box.replaceChildren(staff);
    this.drawn = window.MG.notation.render(staff, measures, { oneRow: true, closed: true, minNoteWidth: 54, top: -6, rowHeight: 130 });
    const label = (cls, d, text) => box.append(el('span', { class: cls, style: `left:${d.x}px` }, text));
    this.drawn.forEach((d, i) => {
      const n = notes[i];
      if (!i || notes[i - 1].chord !== n.chord) label('sheet-chord', d, n.chord);
      label('sheet-letter', d, noteName(n.midi));
      if (n.word) label('sheet-word', d, n.word);
    });
  }

  frets() { return CHORDS[this.tune.notes[Math.min(this.at, this.tune.notes.length - 1)].chord].frets; }

  /* Points at one note on the sheet and shows its chord on the neck. */
  point(i) {
    const n = this.tune.notes[i];
    this.drawn.forEach((d, k) => {
      d.el.classList.toggle('is-now', k === i);
      d.el.classList.toggle('is-hit', k < this.at && k !== i);
    });
    const d = this.drawn[i];
    if (d) {
      const view = $('#sheet-scroll');
      view.scrollTo({ left: d.x - view.clientWidth * 0.4, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    if (n && n.chord !== this.shown) {
      this.shown = n.chord;
      const muted = CHORDS[n.chord].frets.flatMap((f, s) => (f < 0 ? [{ string: s, fret: 0, label: '✕', color: COLORS.rose, hollow: true }] : []));
      this.app.stage.setMarkers([...chordMarkers(CHORDS[n.chord]), ...muted]);
    }
  }
  show() {
    const { notes } = this.tune;
    const n = notes[this.at];
    this.point(this.at);
    this.app.progress(this.at, notes.length, n ? `Song: note ${this.at + 1} of ${notes.length}` : 'You played the whole song!');
    if (!n) { $('#sheet-tip').textContent = 'You played the whole song!'; return; }
    const [length, count] = COUNTS[n.units];
    $('#sheet-tip').replaceChildren('Strum ', el('b', {}, n.chord), '. Note ', el('b', {}, noteName(n.midi)), `: ${length}, ${count}.`);
  }

  /* Plays the next note. swept is true when a swipe has already sounded the strings. */
  play(swept = false) {
    const { notes } = this.tune;
    const n = notes[this.at];
    if (this.over || !n) return;
    this.demo++; // stops "Hear it"
    if (!swept) this.app.strum(this.frets(), 1, 0.45);
    sound.melody(n.midi);
    this.at++;
    this.show();
    if (this.at === notes.length) {
      this.app.flash('You played the whole song!', 'good');
      this.app.stage.celebrate();
      this.app.later(() => { if (!this.over) { this.over = true; this.onEnd(true); } }, 2200);
    }
  }

  /* Plays the tune from the start, then goes back to the player's place. */
  hear() {
    const { notes } = this.tune;
    if (this.over || this.at === notes.length) return;
    const turn = ++this.demo;
    $('#sheet-tip').textContent = 'Listen and watch the notes.';
    const step = i => {
      if (turn !== this.demo || this.over) return;
      if (i === notes.length) { this.show(); return; }
      const n = notes[i];
      this.point(i);
      if (!i || notes[i - 1].chord !== n.chord || notes[i - 1].bar !== n.bar) this.app.strum(CHORDS[n.chord].frets, 1, 0.35);
      sound.melody(n.midi);
      this.app.later(() => step(i + 1), n.units * 150);
    };
    step(0);
  }

  down() { this.swipe = null; }
  /* One swipe is one strum, once it has crossed two strings. */
  cross(list) {
    for (const c of list) {
      // Keep the same chord for the whole swipe, even if the next note changes it.
      if (!this.swipe || this.swipe.dir !== c.dir) this.swipe = { dir: c.dir, n: 0, frets: this.frets() };
      this.app.sweep([c], this.swipe.frets);
      if (++this.swipe.n === 2) this.play(true);
    }
  }
}
