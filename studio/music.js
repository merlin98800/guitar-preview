/* Guitar facts shared by every studio game. Strings run 0 (low E) to 5 (high E). */
export const TUNING = [40, 45, 50, 55, 59, 64];
export const STRING_NAMES = ['E', 'A', 'D', 'G', 'B', 'E'];
export const NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const COLORS = { coral: 0xff7a59, gold: 0xffc46b, rose: 0xff5fa2, violet: 0xb388ff, mint: 0x6ff0c0, white: 0xfff3e6, red: 0xff3b4e };
/* One colour for each string, low to high. */
export const STRING_COLORS = [0xff5a4f, 0xff8a4c, 0xffc46b, 0x8ff0b0, 0x74c7ff, 0xc79bff];

export const midiAt = (string, fret) => TUNING[string] + fret;
export const noteName = midi => NOTES[((midi % 12) + 12) % 12];

/* frets and fingers: low E to high E. x = do not play. barre: [fret, first string, last string] */
const c = (name, full, frets, fingers, barre) => ({
  name, full, barre: barre || null,
  frets: [...frets].map(f => (f === 'x' ? -1 : +f)),
  fingers: [...fingers].map(f => (f === 'x' ? 0 : +f))
});
export const CHORDS = {
  Em: c('Em', 'E minor', '022000', '023000'),
  Am: c('Am', 'A minor', 'x02210', 'x02310'),
  C: c('C', 'C major', 'x32010', 'x32010'),
  G: c('G', 'G major', '320003', '210003'),
  D: c('D', 'D major', 'xx0232', 'xx0132'),
  E: c('E', 'E major', '022100', '023100'),
  A: c('A', 'A major', 'x02220', 'x01230'),
  Dm: c('Dm', 'D minor', 'xx0231', 'xx0231'),
  F: c('F', 'F major', '133211', '134211', [1, 0, 5]),
  Bm: c('Bm', 'B minor', 'x24432', 'x13421', [2, 1, 5])
};

/* Glowing beads for a chord shape. */
export function chordMarkers(chord, hollow) {
  const list = [];
  const b = chord.barre;
  if (b) list.push({ string: b[1], fret: b[0], label: 1, color: COLORS.gold, hollow, barreTo: b[2] });
  chord.frets.forEach((fret, s) => {
    if (fret > 0 && !(b && fret === b[0])) list.push({ string: s, fret, label: chord.fingers[s], color: STRING_COLORS[s], hollow });
  });
  return list;
}

/* Songs for the end of Chord Builder. Each line is one 4/4 bar:
   [chords, notes, words]. Two chords share the bar equally. Notes are the pitches you
   hear and last one beat; /8 is two beats, /16 four, /6 one and a half, /2 half a beat. */
const tune = (name, bars) => ({
  name,
  notes: bars.flatMap(([chords, line, words = ''], bar) => {
    const list = chords.split(' '), sung = words.split(' ');
    let at = 0;
    return line.split(' ').map((text, i) => {
      const [, letter, sharp, octave, length] = /^([A-G])(#?)(\d)(?:\/(\d+))?$/.exec(text);
      const units = +length || 4;
      const note = {
        bar, units, word: sung[i] || '', chord: list[Math.floor(at / (16 / list.length))],
        midi: (+octave + 1) * 12 + NOTES.indexOf(letter + (sharp && '♯'))
      };
      at += units;
      return note;
    });
  })
});
const TWINKLE = [
  ['G', 'G3 G3 D4 D4', 'Twin- kle, twin- kle,'],
  ['C G', 'E4 E4 D4/8', 'lit- tle star,'],
  ['C G', 'C4 C4 B3 B3', 'How I won- der'],
  ['D G', 'A3 A3 G3/8', 'what you are!']
];
export const TUNES = {
  // An original tune, written for this site.
  moon: tune('Walking with the Moon', [
    ['Am', 'A3 B3 C4 B3', 'Walk- ing with the'],
    ['Am', 'A3 C4 E4/8', 'moon to- night,'],
    ['Em', 'E4 D4 B3/8', 'stars a- bove'],
    ['Am', 'C4 B3 A3/8', 'shin- ing bright.'],
    ['Am', 'A3 B3 C4 B3', 'All the world is'],
    ['Am', 'A3 C4 E4/8', 'fast a- sleep,'],
    ['E', 'D4 C4 B3 G#3', 'dream- ing soft and'],
    ['Am', 'A3/16', 'deep.']
  ]),
  // The other tunes are traditional, or by Beethoven, and in the public domain.
  twinkle: tune('Twinkle, Twinkle, Little Star', [
    ...TWINKLE,
    ['G C', 'D4 D4 C4 C4', 'Up a- bove the'],
    ['G D', 'B3 B3 A3/8', 'world so high,'],
    ['G C', 'D4 D4 C4 C4', 'Like a dia- mond'],
    ['G D', 'B3 B3 A3/8', 'in the sky.'],
    ...TWINKLE
  ]),
  mary: tune('Mary Had a Little Lamb', [
    ['F', 'A3 G3 F3 G3', 'Ma- ry had a'],
    ['F', 'A3 A3 A3/8', 'lit- tle lamb,'],
    ['C', 'G3 G3 G3/8', 'lit- tle lamb,'],
    ['F', 'A3 C4 C4/8', 'lit- tle lamb.'],
    ['F', 'A3 G3 F3 G3', 'Ma- ry had a'],
    ['F', 'A3 A3 A3 A3', 'lit- tle lamb, its'],
    ['C', 'G3 G3 A3 G3', 'fleece was white as'],
    ['F', 'F3/16', 'snow.']
  ]),
  odeInD: tune('Ode to Joy', [
    ['D', 'F#3 F#3 G3 A3'], ['A', 'A3 G3 F#3 E3'], ['Bm', 'D3 D3 E3 F#3'], ['D A', 'F#3/6 E3/2 E3/8'],
    ['D', 'F#3 F#3 G3 A3'], ['A', 'A3 G3 F#3 E3'], ['Bm', 'D3 D3 E3 F#3'], ['A D', 'E3/6 D3/2 D3/8']
  ]),
  odeInG: tune('Ode to Joy', [
    ['G', 'B3 B3 C4 D4'], ['D', 'D4 C4 B3 A3'], ['Em', 'G3 G3 A3 B3'], ['G D', 'B3/6 A3/2 A3/8'],
    ['G', 'B3 B3 C4 D4'], ['D', 'D4 C4 B3 A3'], ['Em', 'G3 G3 A3 B3'], ['D G', 'A3/6 G3/2 G3/8']
  ])
};

/* Strum Along songs are slow enough for children: strums are at least half a second apart.
   D = down, U = up, X = mute, - = keep the hand moving. Eight slots to a bar. */
export const SONGS = [
  {
    id: 'first-light', name: 'First Light', level: 'Easy', about: 'Slow down strums', bpm: 66,
    bars: ['Em', 'Em', 'Am', 'Am', 'C', 'C', 'G', 'G', 'Em', 'Em', 'Am', 'G'],
    patterns: ['D---D---', 'D---D---', 'D---D---', 'D-D-D-D-']
  },
  {
    id: 'sunny-steps', name: 'Sunny Steps', level: 'Easy', about: 'Down strums that get a little busier', bpm: 68,
    bars: ['G', 'G', 'C', 'C', 'G', 'G', 'D', 'D', 'G', 'G', 'C', 'D', 'G', 'C', 'D', 'G'],
    patterns: ['D---D---', 'D---D---', 'D-D-D---', 'D-D-D-D-']
  },
  {
    id: 'cedar-road', name: 'Cedar Road', level: 'Medium', about: 'Mostly down, with a few up strums', bpm: 60,
    bars: ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'C', 'Em', 'C', 'G', 'D', 'Em', 'C', 'D', 'G'],
    patterns: ['D---D---', 'D-D-D---', 'D-D-D-D-', 'D-D-D-DU']
  },
  {
    id: 'harbour-lights', name: 'Harbour Lights', level: 'Medium', about: 'Down-up pairs, like little waves', bpm: 60,
    bars: ['C', 'Am', 'Dm', 'G', 'C', 'Am', 'Dm', 'G', 'Am', 'Em', 'C', 'G', 'C', 'Am', 'G', 'C'],
    patterns: ['D---D-DU', 'D-DUD---', 'D-DUD-DU', 'D-DU-UDU']
  },
  {
    id: 'night-train', name: 'Beirut Nights', level: 'Hard', about: 'Down, up and mute strums', bpm: 60,
    bars: ['Am', 'G', 'F', 'E', 'Am', 'G', 'F', 'E', 'Dm', 'Am', 'E', 'Am', 'F', 'G', 'E', 'Am'],
    patterns: ['D-D-X---', 'D-X-D-X-', 'D-X-D-DU', 'D-X-D-XU']
  },
  {
    id: 'desert-wind', name: 'Desert Wind', level: 'Hard', about: 'Quick up strums and mutes, all the way', bpm: 60,
    bars: ['Em', 'D', 'C', 'Bm', 'Em', 'D', 'C', 'Bm', 'Am', 'Em', 'Bm', 'Em', 'C', 'D', 'Bm', 'Em'],
    patterns: ['D-X-DUX-', 'DUX-DUX-', 'D-XUDUXU', 'DUXUDUXU']
  }
];

/* Turns a song into timed strums; t is in beats from the first bar. */
export function chart(song) {
  const out = [];
  song.bars.forEach((chord, bar) => {
    [...song.patterns[bar % song.patterns.length]].forEach((type, slot) => {
      if (type !== '-') out.push({ t: bar * 4 + slot / 2, type, chord });
    });
  });
  return out;
}

/* Every [string, fret] up to maxFret that matches. */
export function positions(maxFret, test) {
  const out = [];
  for (let s = 0; s < 6; s++) for (let f = 0; f <= maxFret; f++) if (test(midiAt(s, f), s, f)) out.push([s, f]);
  return out;
}

export const stars = (value, marks) => marks.filter(m => value >= m).length;
