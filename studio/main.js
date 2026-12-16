/* Connects the stage, games, controls and pages. */
import { Stage, HOLE_Y } from './stage.js';
import { CHORDS, STRING_COLORS } from './music.js';
import { FreePlay, GAMES } from './games.js';
import * as sound from './sound.js';

const { $, el, progress, store, guide, GAMES: catalog } = window.MG;
const body = document.body;
const timers = window.MG.makeTimers();
let stage, game = null, Game = null, level = null, playing = false;
let paused = false;  // a tutorial is open, or the tab is hidden
let showingResult = false;
let askReset = () => {};  // the Reset menu, set up with pause and resume below
let waiting = null;  // a game that will start once sound is ready

const live = () => playing && !paused;

/* Everything a game may use. */
const app = {
  get stage() { return stage; },
  get speed() { return speedOf(Game); },
  isCurrent: g => g === game && playing,
  later(fn, ms) {
    const g = game;
    timers.later(() => { if (g === game) fn(); }, ms);
  },
  pluck(string, fret, velocity = 0.8, delay = 0) {
    sound.pluck(string, fret, velocity, delay);
    stage.vibrate(string, fret, velocity);
  },
  /* Plays a whole chord. dir 1 = low to high (down), -1 = high to low (up). */
  strum(frets, dir, velocity = 0.8) {
    const order = [0, 1, 2, 3, 4, 5].filter(s => frets[s] >= 0);
    if (dir < 0) order.reverse();
    order.forEach((s, i) => {
      sound.pluck(s, frets[s], velocity, i * 0.018);
      stage.vibrate(s, frets[s], velocity, stage.holePoint(s));
    });
    if (game instanceof FreePlay) stage.wave(stage.holePoint(), STRING_COLORS[order[0]], 1.5);
    dismissHint();
  },
  /* Plucks the strings a swipe crossed. */
  sweep(list, frets) {
    for (const c of list) {
      if (frets[c.string] < 0) continue;
      sound.pluck(c.string, frets[c.string], c.velocity);
      stage.vibrate(c.string, frets[c.string], c.velocity, stage.holePoint(c.string, c.y));
    }
    dismissHint();
  },
  tapString(p, frets) {
    if (!p || p.y > 0 || p.y < -6.4) return;
    let best = null;
    for (let s = 0; s < 6; s++) {
      const q = stage.guitar.worldToLocal(stage.holePoint(s, p.y));
      const d = Math.abs(q.x - p.x);
      if (d < 0.08 && (!best || d < best.d)) best = { s, d };
    }
    if (best && frets[best.s] >= 0) app.sweep([{ string: best.s, velocity: 0.8, y: p.y }], frets);
  },
  stats(values) {
    $('#stats').replaceChildren(...Object.entries(values).map(([k, v]) => el('div', {}, el('span', {}, k), el('b', {}, v))));
  },
  /* The bar at the top of the screen. */
  progress: window.MG.bar,
  /* Saves stars before the round has ended. */
  award(n) { progress.save(Game.info.id, level.id, n); },
  prompt(big, small) {
    if ($('#big').textContent !== big) {
      $('#big').textContent = big;
      $('#big').classList.remove('in');
      void $('#big').offsetWidth; // restart the animation
      $('#big').classList.add('in');
    }
    if ($('#small').textContent !== small) $('#small').textContent = small;
  },
  flash(text, kind) {
    $('#flash').replaceChildren(el('span', { class: kind }, text));
  },
  /* press (optional) runs on pointerdown, for accurate timing. */
  button(text, onClick, cls = '', press = null) {
    const b = el('button', { class: 'btn ' + cls, type: 'button' }, text);
    if (press) {
      b.addEventListener('pointerdown', e => { e.preventDefault(); press(e); });
      b.addEventListener('click', e => { if (e.detail === 0) press(e); }); // keyboard
    } else b.addEventListener('click', onClick);
    return b;
  },
  dock(nodes) { $('#dock').replaceChildren(...nodes); },
  onChord(name) {
    for (const b of $('#chords').children) b.setAttribute('aria-pressed', String(b.textContent === name));
  },
  finish(result) {
    if (!playing) return;
    progress.save(Game.info.id, level.id, result.stars);
    endGame();
    if (result.stars) { stage.celebrate(); sound.good(); }
    openPanel(result);
  }
};

function dismissHint() { $('#hint').classList.add('gone'); }

function endGame() {
  playing = false;
  waiting = null;
  timers.clear();
  if (game && game.stop) game.stop();
  sound.stopAll();
}

/* ---------- Speed choice, for games that have one ---------- */
const chosen = {}; // kept here too, in case this browser cannot save it
function speedOf({ info }) {
  if (!info.speeds) return null;
  // The difficulty of the level being played sets the speed: Easy levels are slow.
  const D = window.MG.difficulty;
  const id = (level && D.tierOf(info.id, level.id)) || D.get(info.id) || chosen[info.id] || store.get('speed.' + info.id, '');
  return info.speeds.find(s => s.id === id) || info.speeds[0];
}
function speedPicker({ info }) {
  const about = el('p', { role: 'status' });
  const buttons = info.speeds.map(s => app.button(s.name, () => {
    chosen[info.id] = s.id;
    store.set('speed.' + info.id, s.id);
    update();
  }));
  const update = () => {
    const now = speedOf({ info });
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(info.speeds[i] === now)));
    about.textContent = now.about;
  };
  update();
  return el('div', { class: 'speeds' }, el('h3', { id: 'speed-title' }, 'How fast?'),
    el('div', { role: 'group', 'aria-labelledby': 'speed-title' }, ...buttons), about);
}

/* The game's level cards, or the result of a round. */
function openPanel(result) {
  const { info } = Game;
  const panel = $('#panel');
  const entry = catalog.find(g => g.id === info.id);
  showingResult = !!result;
  if (result) {
    // One big button for the best next step, as in the other games (see arcade.js).
    const D = window.MG.difficulty;
    const step = D.after(info.id, level.id, result.stars);
    const next = step.level && info.levels.find(l => l.id === step.level);
    const tier = step.tier && D.info(step.tier);
    const up = next ? (tier ? `${tier.face} Well done! ${tier.name} levels are open now.` : '')
      : step.game || (result.stars && D.complete(info.id)) ? `🏆 You finished ${info.name}!` : '';
    const nextGame = !next && step.game ? el('a', { class: 'btn primary big', id: 'next-game', href: window.MG.playHref(step.game) }, `▶ Next game: ${step.game.name}`) : null;
    panel.replaceChildren(
      el('p', { class: 'stars', role: 'img', 'aria-label': `${result.stars} of 3 stars` },
        ...[0, 1, 2].map(i => el('span', { class: i < result.stars ? 'on' : '', style: `animation-delay:${0.15 + i * 0.18}s` }, '★'))),
      el('h2', { tabindex: '-1' }, result.title),
      up ? el('p', { class: 'result-up' + (next ? '' : ' is-done') }, up) : '',
      el('p', {}, result.text),
      el('div', { class: 'again' },
        next ? app.button(`▶ Level ${D.number(info.id, next.id)}: ${next.name}`, () => begin(next), 'primary big') : null,
        nextGame,
        app.button('Play again', () => begin(level), next || nextGame ? '' : 'primary big'),
        app.button('All levels', () => openPanel()),
        Object.assign(app.button('↺ Reset game', () => askReset(true)), { id: 'result-reset' }))
    );
    window.MG.voice.result(result.title, result.stars, up);
  } else {
    // Choosing a difficulty starts its first level without a star at once.
    const startNext = () => {
      const id = window.MG.difficulty.current(info.id);
      const first = info.levels.find(l => l.id === id);
      if (first) begin(first); else openPanel();
    };
    const chooser = window.MG.levelChooser(info.id, info.levels, begin, () => openPanel(), { tag: 'h3', onPick: startNext });
    panel.replaceChildren(
      window.MG.banner(entry, el('h2', { tabindex: '-1' }, info.name), app.button('How to play', guide.howTo)),
      // With a difficulty, the speed comes from it instead.
      info.speeds && !window.MG.difficulty.has(info.id) ? speedPicker(Game) : '',
      chooser
    );
  }
  window.MG.starBar([entry]);
  panel.classList.toggle('is-result', showingResult);
  panel.hidden = false;
  panel.scrollTop = 0;
  body.classList.add('paneled');
  app.stats({});
  app.dock([]);
  app.prompt('', '');
  $('#flash').replaceChildren();
  $('#again').hidden = true;
  $('h2', panel).focus({ preventScroll: true });
}

/* One step back: a round or result, then the levels, then the guitar games, then the main page. */
function back() {
  if (Game && (playing || waiting || showingResult)) { endGame(); openPanel(); }
  else if (Game) location.hash = '';
  else location.href = 'index.html';
}

function begin(which) {
  endGame();
  showingResult = false;
  level = which;
  progress.played(Game.info.id);
  window.MG.difficulty.follow(Game.info.id, which.id);
  const G = Game;
  const starting = waiting = game = new G(app, which);
  $('#panel').hidden = true;
  body.classList.remove('paneled');
  $('#again').hidden = false;
  $('#flash').replaceChildren();
  // Sound can stay blocked (after a phone call, for example), so do not wait for ever.
  const ready = sound.unlock().catch(() => null);
  Promise.race([ready, new Promise(r => setTimeout(() => r(null), 2500))]).then(ctx => {
    if (waiting !== starting) return;
    waiting = null;
    if (!ctx && G.info.id === 'strum') {
      openPanel();
      $('#panel').append(el('p', { role: 'alert' }, 'This game needs sound, but this browser could not start it.'));
      return;
    }
    playing = true;
    starting.start();
    canvas.focus({ preventScroll: true });
  });
}

/* #chords, #strum, #comets and #echo open a game; anything else is home. */
function route() {
  guide.close();
  endGame();
  showingResult = false;
  stage.setMarkers([]);
  Game = GAMES.find(g => '#' + g.info.id === location.hash) || null;
  body.classList.toggle('in-game', !!Game);
  body.classList.remove('paneled');
  $('#panel').hidden = true;
  $('#home').hidden = !!Game;
  $('#hud').hidden = !Game;
  scrollTo(0, 0);
  if (Game) {
    game = null;
    document.title = `${Game.info.name} | Guitarlessonslb`;
    $('#stats').replaceChildren();
    if (Game.info.id === 'strum') stage.poseStrum(); else stage.poseFrets(4, -0.12);
    openPanel();
    guide.firstTime();
  } else {
    document.title = 'Guitar Games | Guitarlessonslb';
    game = new FreePlay(app);
    playing = true;
    game.start();
    showBest();
  }
}

function showBest() {
  const games = catalog.filter(g => g.group === 'guitar');
  const D = window.MG.difficulty;
  games.forEach(g => {
    const d = D.info(D.get(g.id));
    $(`#best-${g.id}`).textContent = `★ ${progress.total(g)} of ${g.levels.length * 3}` + (d ? ` · ${d.face} ${d.name}` : '');
  });
  window.MG.starBar(games);
}

function buildHome() {
  $('#setlist').replaceChildren(...GAMES.map(g => {
    const entry = catalog.find(c => c.id === g.info.id);
    const art = el('span', { class: 'art', 'aria-hidden': 'true' });
    art.innerHTML = window.MG.levelArt(entry.id, entry.levels[0]);
    art.firstChild.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    return el('li', {}, el('a', { href: '#' + g.info.id, class: 'is-' + entry.color }, art,
      el('span', { class: 'what' }, el('b', {}, g.info.name), el('small', {}, g.info.tag),
        el('span', { class: 'best', id: 'best-' + g.info.id }))));
  }));
  $('#chords').replaceChildren(...Object.keys(CHORDS).map(name => app.button(name, () => {
    if (!(game instanceof FreePlay)) return;
    const g = game;
    g.setChord(name);
    sound.unlock().then(() => { if (game === g) app.strum(g.frets(), 1); }).catch(() => null);
  }, 'chord')));
}

/* ---------- Input ---------- */
const canvas = $('#stage');
const touches = new Map();

function onDown(e) {
  if (e.button > 0) return;
  sound.unlock().catch(() => null);
  if (canvas.setPointerCapture) { try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ } }
  const p = stage.locate(e.clientX, e.clientY);
  touches.set(e.pointerId, { p, x: e.clientX, y: e.clientY, t: e.timeStamp, moved: 0, crossed: 0 });
  if (live() && game.down) game.down(p, e);
}
function onMove(e) {
  const t = touches.get(e.pointerId);
  if (!t) return;
  const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ev of list.length ? list : [e]) {
    const p = stage.locate(ev.clientX, ev.clientY);
    const dist = Math.hypot(ev.clientX - t.x, ev.clientY - t.y);
    const speed = dist / Math.max(1, ev.timeStamp - t.t); // pixels per millisecond
    const velocity = Math.min(1, 0.45 + speed * 0.3);
    const crossed = stage.crossings(t.p, p).map(c => ({ ...c, velocity, dir: p.x > t.p.x ? 1 : -1 }));
    Object.assign(t, { p, x: ev.clientX, y: ev.clientY, t: ev.timeStamp });
    t.moved += dist;
    t.crossed += crossed.length;
    if (live() && crossed.length && game.cross) game.cross(crossed, ev);
    if (live() && game.move) game.move(p, ev);
  }
}
function onUp(e) {
  const t = touches.get(e.pointerId);
  if (!t) return;
  touches.delete(e.pointerId);
  if (!live()) return;
  if (e.type === 'pointercancel') { game.from = null; game.swipe = null; return; }
  if (game.up) game.up(t.p, e, t);
}

function onKey(e) {
  if (paused || e.ctrlKey || e.metaKey || e.altKey) return; // Escape goes back: see shared/guide.js
  // Let focused buttons and links handle their own keys.
  if (e.target.closest('a, button') && (e.code === 'Space' || e.code === 'Enter')) return;
  if (!playing || !game.key || !/^(Space|Arrow(Up|Down)|Digit\d)$/.test(e.code)) return;
  e.preventDefault();
  if (e.repeat) return;
  if (sound.running()) { game.key(e.code, e); return; }
  const g = game;
  sound.unlock().then(() => { if (g === game && live()) g.key(e.code, e); }).catch(() => null);
}

/* ---------- Start ---------- */
function init() {
  try {
    stage = new Stage(canvas);
  } catch (err) {
    console.error(err);
    body.classList.add('no-3d');
    $('#loading').remove();
    $('#unsupported').hidden = false;
    return;
  }
  buildHome();
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    endGame();
    $('#lost').hidden = false;
  });
  addEventListener('keydown', onKey);
  addEventListener('hashchange', route);
  addEventListener('resize', () => {
    stage.resize();
    if (game && game.resize) game.resize();
  });
  $('#again').addEventListener('click', () => askReset(false));
  $('#reload').addEventListener('click', () => location.reload());
  const pause = () => {
    // Not started yet: go back to the levels, so it cannot start behind the tutorial.
    if (waiting) { endGame(); openPanel(); }
    paused = true;
    touches.clear();
    timers.pause();
    window.MG.audio.pause();
  };
  const resume = () => {
    paused = false;
    timers.resume();
    window.MG.audio.resume();
    if (playing) canvas.focus({ preventScroll: true }); // so the space bar plays, not presses a button
  };
  guide.init({ id: () => (Game ? Game.info.id : 'guitar'), playing: () => !!Game && playing, pause, resume, back });
  /* Reset: restart this level or start from Level 1, during play or from the result.
     The stars stay, so finished levels stay open. */
  askReset = fromResult => {
    if (!Game || !level) return;
    const during = !fromResult && !paused;
    if (during) pause();
    const first = Game.info.levels[0];
    const go = which => () => { if (during) resume(); begin(which); };
    window.MG.resetMenu({
      level: go(level),
      first: first ? go(first) : null,
      cancel: () => { if (during) resume(); },
      cancelText: fromResult ? 'Back to my result' : 'Keep playing'
    });
  };
  // A hidden tab stops drawing, so pause rather than let a round run unseen.
  document.addEventListener('visibilitychange', () => {
    if (guide.isOpen()) return;
    if (document.hidden) pause(); else resume();
  });
  route();
  sound.load();

  let last = performance.now();
  const frame = t => {
    const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000));
    last = t;
    if (live() && game.update) game.update(dt);
    stage.update(dt);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(t => {
    frame(t);
    $('#loading').classList.add('done');
    setTimeout(() => $('#loading').remove(), 900);
  });
  // For tests
  window.STUDIO = { stage, app, sound, HOLE_Y, get game() { return game; }, get playing() { return playing; } };
}

/* Wait briefly for the fonts, because they are painted onto the beads. */
const fonts = document.fonts ? document.fonts.load('700 40px "Fredoka"').catch(() => null) : Promise.resolve();
Promise.race([fonts, new Promise(r => setTimeout(r, 1500))]).then(init);
