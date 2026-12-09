/* The main page. All its content comes from shared/catalog.js. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;

  function byId(id) { return MG.GAMES.filter(function (g) { return g.id === id; })[0]; }

  // Links to the old address of the guitar games
  if (byId(location.hash.slice(1)) && byId(location.hash.slice(1)).group === 'guitar') {
    location.replace('guitar.html' + location.hash);
    return;
  }

  var playHref = MG.playHref;

  /* The first time a game with levels opens, the player chooses where to start. */
  function enter(game, e) {
    if (!MG.difficulty.canChoose(game.id)) return;
    e.preventDefault();
    var box = $('#pick');
    box.replaceChildren(
      el('button', { type: 'button', class: 'btn small close', 'aria-label': 'Close', onclick: function () { box.close(); } }, '✕'),
      el('h2', { id: 'pick-title' }, game.name),
      el('p', {}, 'Where do you want to start? When you finish those levels, the next ones open.'),
      MG.difficulty.picker(game.id, function () { location.href = playHref(game); }));
    box.showModal();
  }

  /* One play-and-learn game is picked for each day, so there is always a clear place to start.
     Games with levels still to win come first. */
  function todayId() {
    var fun = MG.GAMES.filter(function (g) { return g.group === 'fun'; });
    var open = fun.filter(function (g) { return !MG.difficulty.complete(g.id); });
    var list = open.length ? open : fun, now = new Date();
    var day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
    return list.length ? list[day % list.length].id : '';
  }

  /* The one game to play now: the last one while it has levels left, then the game after it,
     then today's game. { game, why } */
  function upNext() {
    var last = byId(MG.store.get('last', ''));
    if (last && MG.difficulty.has(last.id)) {
      if (!MG.difficulty.complete(last.id)) return { game: last, why: 'Keep going' };
      var after = MG.progress.suggest(last.id);
      if (after) return { game: after, why: 'Your next game' };
    }
    var today = byId(todayId());
    return today ? { game: today, why: 'Today’s game' } : null;
  }
  var next = null;

  /* "Level 3 of 6", for a game with levels. */
  function levelText(game) {
    if (!MG.difficulty.has(game.id)) return game.levels.length + ' ways to play';
    if (MG.difficulty.complete(game.id)) return '🏆 Finished! Play for more stars';
    return 'Level ' + MG.difficulty.number(game.id, MG.difficulty.current(game.id)) + ' of ' + game.levels.length;
  }

  function card(game) {
    var stars = MG.progress.total(game), max = game.levels.length * 3;
    var art = el('span', { class: 'art', 'aria-hidden': 'true' });
    art.innerHTML = MG.levelArt(game.id, game.levels[0]);
    var isNext = !!next && game.id === next.game.id;
    var done = MG.difficulty.has(game.id) && MG.difficulty.complete(game.id);
    return el('li', { class: 'tile-card is-' + game.color + (isNext ? ' is-today' : '') + (done ? ' is-done' : ''), 'data-id': game.id },
      el('a', { href: playHref(game), title: game.about, onclick: function (e) { enter(game, e); } },
        art,
        isNext ? el('span', { class: 'today' }, '⭐ ' + next.why) : null,
        done ? el('span', { class: 'badge' }, '🏆') : null,
        el('span', { class: 'copy' },
          el('b', { class: 'title' }, game.name),
          el('span', { class: 'about' }, game.about),
          el('span', { class: 'meter', role: 'img', 'aria-label': stars + ' of ' + max + ' stars' },
            el('i', { style: 'width:' + Math.round(stars / max * 100) + '%' })),
          el('small', {}, levelText(game)))));
  }

  /* ---------- The three kinds of games ---------- */
  var WORLDS = [
    { id: 'fun', icon: '🎈', name: 'Play and learn' },
    { id: 'guitar', icon: '🎸', name: 'Guitar' },
    { id: 'music', icon: '🎵', name: 'Music skills' }
  ];
  var world = MG.store.get('world', '');

  function drawWorlds() {
    if (!WORLDS.some(function (w) { return w.id === world; })) world = next ? next.game.group : 'fun';
    var tabs = WORLDS.map(function (w) {
      var games = MG.GAMES.filter(function (g) { return g.group === w.id; });
      var got = 0, max = 0;
      games.forEach(function (g) { got += MG.progress.total(g); max += g.levels.length * 3; });
      var on = w.id === world;
      var tab = el('button', {
        type: 'button', class: 'world', role: 'tab', id: 'tab-' + w.id, 'data-world': w.id,
        'aria-selected': String(on), 'aria-controls': 'panel-' + w.id, tabindex: on ? '0' : '-1'
      }, el('span', { class: 'w-icon', 'aria-hidden': 'true' }, w.icon), el('b', {}, w.name),
        el('small', {}, games.length + ' games · ★ ' + got));
      tab.addEventListener('click', function () { pickWorld(w.id, false); });
      return tab;
    });
    $('#worlds').replaceChildren.apply($('#worlds'), tabs);
    document.querySelectorAll('.group').forEach(function (g) { g.hidden = g.getAttribute('data-group') !== world; });
  }
  function pickWorld(id, focus) {
    world = id;
    MG.store.set('world', id);
    drawWorlds();
    if (focus) $('#tab-' + id).focus();
  }
  // Arrow keys move between the tabs.
  $('#worlds').addEventListener('keydown', function (e) {
    var i = WORLDS.map(function (w) { return w.id; }).indexOf(world);
    var to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? WORLDS.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    pickWorld(WORLDS[(to + WORLDS.length) % WORLDS.length].id, true);
  });

  function drawGames() {
    document.querySelectorAll('.group').forEach(function (group) {
      var games = MG.GAMES.filter(function (g) { return g.group === group.getAttribute('data-group'); });
      // The game to play next comes first, where it is seen straight away.
      if (next) games.sort(function (a, b) { return (b.id === next.game.id) - (a.id === next.game.id); });
      var list = group.querySelector('.cards');
      list.replaceChildren.apply(list, games.map(card));
    });
    drawWorlds();
  }

  /* The big card at the top. */
  function drawNext() {
    var a = $('#main-action');
    if (!next) {
      a.href = 'guitar.html';
      $('#next-why').textContent = 'Play now';
      $('#next-name').textContent = 'Play the guitar';
      $('#next-level').textContent = '';
      $('#next-art').innerHTML = '';
      a.onclick = null;
      return;
    }
    var game = next.game;
    a.href = playHref(game);
    a.className = 'next-up is-' + game.color;
    a.onclick = function (e) { enter(game, e); };
    $('#next-why').textContent = next.why;
    $('#next-name').textContent = game.name;
    $('#next-level').textContent = levelText(game);
    $('#next-art').innerHTML = MG.levelArt(game.id, MG.difficulty.has(game.id) ? MG.difficulty.current(game.id) : game.levels[0]);
    a.setAttribute('aria-label', next.why + ': ' + game.name + ', ' + levelText(game) + '. Play');
  }

  function drawProgress() {
    var sum = MG.progress.summary(), got = sum.stars, max = sum.maxStars;
    $('#total').textContent = '★ ' + got + ' / ' + max;
    $('#total').setAttribute('aria-label', got + ' of ' + max + ' stars earned');

    $('#path-list').replaceChildren.apply($('#path-list'), MG.PATH.map(function (step, i) {
      var game = byId(step.game);
      var done = MG.progress.stepDone(step);
      var isNext = step === sum.next;
      return el('li', { class: done ? 'is-done' : isNext ? 'is-next' : null }, el('a', {
        href: game.href, 'aria-current': isNext ? 'step' : null, onclick: function (e) { enter(game, e); }
      },
        el('span', { class: 'num', 'aria-hidden': 'true' }, done ? '✓' : i + 1),
        el('span', {}, el('b', {}, step.title), el('small', {}, game.name + (done ? ' · done' : isNext ? ' · next' : '')))));
    }));
    $('#path-title').textContent = sum.next ? 'Guitar first steps' : 'You finished the guitar first steps!';

  }

  /* ---------- The sticker book ---------- */
  /* Every level is a sticker, won with its first star; three stars make it shiny.
     Stickers climb a ladder of music badges, so each one is a step towards the next badge.
     The book shows one game's page at a time: turn the pages with the arrows, a swipe or the
     little pictures above. Tapping a sticker makes it wiggle and says what it is. */
  var RANKS = [
    { at: 0, face: '🌱', name: 'Music Seed' },
    { at: 1, face: '🌿', name: 'Music Sprout' },
    { at: 5, face: '🎵', name: 'Little Musician' },
    { at: 12, face: '🥁', name: 'Rhythm Buddy' },
    { at: 25, face: '🎸', name: 'Junior Rocker' },
    { at: 45, face: '🎤', name: 'Music Star' },
    { at: 70, face: '🏅', name: 'Super Star' },
    { at: 100, face: '👑', name: 'Music Legend' }
  ];
  function rankOf(n) {
    var r = RANKS[0];
    RANKS.forEach(function (x) { if (n >= x.at) r = x; });
    return r;
  }
  MG.ranks = { list: RANKS, of: rankOf };

  /* Every sticker won: { 'game/level': 1, or 3 when shiny } */
  function stickerMap() {
    var map = {};
    MG.GAMES.forEach(function (g) {
      g.levels.forEach(function (l) {
        var n = MG.progress.stars(g.id, l);
        if (n) map[g.id + '/' + l] = n === 3 ? 3 : 1;
      });
    });
    return map;
  }
  var page = '', fresh = {}; // the open page (a game id); stickers just won, which glow

  function stickerArt(game, level, n) {
    var art = el('span', { class: 'sticker' + (n === 3 ? ' is-shiny' : n ? '' : ' is-empty'), 'aria-hidden': 'true' });
    if (n) art.innerHTML = MG.levelArt(game, level);
    else art.textContent = '?';
    return art;
  }

  function drawRank(got) {
    var r = rankOf(got), i = RANKS.indexOf(r), up = RANKS[i + 1];
    var pct = up ? Math.round((got - r.at) / (up.at - r.at) * 100) : 100;
    var ladder = el('ol', { class: 'rank-ladder', 'aria-label': 'Music badges' });
    RANKS.forEach(function (x, k) {
      ladder.appendChild(el('li', { class: k < i ? 'is-got' : k === i ? 'is-got is-now' : null, title: x.name + (k > i ? ': ' + x.at + ' stickers' : '') },
        el('span', { 'aria-hidden': 'true' }, k > i ? '🔒' : x.face), el('span', { class: 'sr' }, x.name + (k <= i ? ', won' : ''))));
    });
    $('#rank').replaceChildren(
      el('span', { class: 'rank-badge', 'aria-hidden': 'true' }, r.face),
      el('div', { class: 'rank-copy' },
        el('small', {}, 'My music badge'),
        el('b', { id: 'rank-name' }, r.name),
        el('span', { class: 'meter', role: 'img', 'aria-label': pct + '% of the way to the next badge' }, el('i', { style: 'width:' + pct + '%' })),
        el('span', { id: 'rank-next' }, up
          ? (up.at - got) + ' more sticker' + (up.at - got === 1 ? '' : 's') + ' to become ' + up.name + ' ' + up.face
          : 'You have the top badge! Now make every sticker shiny ✨')),
      ladder);
  }

  function drawTabs() {
    var tabs = MG.GAMES.map(function (game) {
      var got = game.levels.filter(function (l) { return MG.progress.stars(game.id, l); }).length;
      var full = got === game.levels.length;
      var art = el('span', { class: 'tab-art', 'aria-hidden': 'true' });
      art.innerHTML = MG.levelArt(game.id, game.levels[0]);
      var on = game.id === page;
      return el('button', {
        type: 'button', role: 'tab', class: 'book-tab is-' + game.color + (full ? ' is-full' : '') + (got ? '' : ' is-blank'),
        'data-page': game.id, 'aria-selected': String(on), tabindex: on ? '0' : '-1', title: game.name,
        onclick: function () { turnTo(game.id); }
      }, art, el('span', { class: 'tab-count' }, full ? '🏆' : got + '/' + game.levels.length), el('span', { class: 'sr' }, game.name));
    });
    $('#book-tabs').replaceChildren.apply($('#book-tabs'), tabs);
  }

  function drawPage(dir) {
    var game = byId(page), box = $('#book-page');
    var got = 0, shiny = 0;
    var slots = el('ul', { class: 'slots' });
    game.levels.forEach(function (level, i) {
      var n = MG.progress.stars(game.id, level), key = game.id + '/' + level;
      if (n) got++;
      if (n === 3) shiny++;
      // Real stickers are never stuck on quite straight.
      var tilt = n ? ((i * 37 + game.id.length * 13) % 9) - 4 : 0;
      var slot = el('button', {
        type: 'button', class: 'slot' + (n ? ' is-got' : '') + (fresh[key] ? ' is-new' : ''), style: '--tilt:' + tilt + 'deg',
        'aria-label': 'Level ' + (i + 1) + ': ' + (n === 3 ? 'shiny sticker' : n ? 'sticker' : 'not won yet'),
        onclick: function () { tapSticker(game, level, i, n, slot); }
      }, stickerArt(game.id, level, n), el('span', { class: 'slot-num', 'aria-hidden': 'true' }, i + 1));
      slots.appendChild(el('li', {}, slot));
    });
    var full = got === game.levels.length, allShiny = shiny === game.levels.length;
    box.className = 'book-page is-' + game.color + (full ? ' is-full' : '') + (dir ? ' turn-' + dir : '');
    box.setAttribute('aria-label', game.name);
    box.replaceChildren(
      el('header', {}, el('h3', {}, game.name), el('span', { class: 'page-count' }, got + ' of ' + game.levels.length)),
      slots,
      full ? el('div', { class: 'stamp' + (allShiny ? ' is-shiny' : ''), 'aria-label': allShiny ? 'All shiny' : 'Page complete' }, allShiny ? '✨ All shiny!' : '🏆 Page complete!') : '',
      el('a', { class: 'btn small primary page-play', href: playHref(game), onclick: function (e) { enter(game, e); } }, '▶ Play ' + game.name));
    $('#sticker-tip').replaceChildren(full
      ? (allShiny ? 'Wow! Every sticker on this page is shiny!' : 'Page complete! Win 3 stars in a level to make its sticker shiny.')
      : 'Tap a sticker!');
    var at = MG.GAMES.indexOf(game);
    $('#page-prev').disabled = at === 0;
    $('#page-next').disabled = at === MG.GAMES.length - 1;
  }

  function turnTo(id, quiet) {
    var from = MG.GAMES.indexOf(byId(page)), to = MG.GAMES.indexOf(byId(id));
    if (to < 0) return;
    page = id;
    MG.store.set('bookPage', id);
    drawTabs();
    drawPage(quiet || from === to ? '' : to > from ? 'next' : 'prev');
    var tab = $('.book-tab[data-page="' + id + '"]');
    if (tab && !quiet) tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }
  function turn(by) {
    var at = MG.GAMES.indexOf(byId(page)) + by;
    if (at >= 0 && at < MG.GAMES.length) turnTo(MG.GAMES[at].id);
  }
  $('#page-prev').addEventListener('click', function () { turn(-1); });
  $('#page-next').addEventListener('click', function () { turn(1); });
  $('#book-tabs').addEventListener('keydown', function (e) {
    var by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!by) return;
    e.preventDefault();
    turn(by);
    $('.book-tab[data-page="' + page + '"]').focus();
  });
  // A swipe turns the page, as in a real book.
  (function () {
    var x0 = null, y0 = 0;
    var area = $('#book-page');
    area.addEventListener('pointerdown', function (e) { x0 = e.clientX; y0 = e.clientY; });
    area.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx < 0 ? 1 : -1);
    });
  })();

  /* A little two-note chime (only after the player has tapped, as browsers ask). */
  function chime(high) {
    if (!MG.audio || !MG.audio.context()) return;
    MG.audio.unlock().then(function (ctx) {
      var t = ctx.currentTime, f = high ? 1318.5 : 1046.5;
      MG.audio.tone(f, t, 0.18, 0.12, 'triangle');
      MG.audio.tone(f * 1.5, t + 0.09, 0.3, 0.1, 'triangle');
    }).catch(function () { /* no sound on this device */ });
  }

  function tapSticker(game, level, i, n, slot) {
    var tip = $('#sticker-tip');
    slot.classList.remove('is-wiggle');
    void slot.offsetWidth;
    slot.classList.add('is-wiggle');
    if (n) {
      chime(n === 3);
      if (MG.fx) MG.fx.burst(slot, n === 3 ? '#ffcf33' : null, n === 3 ? 30 : 16);
      tip.replaceChildren('Level ' + (i + 1) + ' ', el('span', { class: 'tip-stars', 'aria-label': n + ' of 3 stars' }, '★★★'.slice(0, n) + '☆☆☆'.slice(n)),
        n === 3 ? ' Shiny! You won all 3 stars.' : ' Win 3 stars to make it shiny!');
      return;
    }
    var open = !MG.difficulty.has(game.id) || MG.difficulty.isOpen(game.id, level);
    tip.replaceChildren(open ? 'Win a star in level ' + (i + 1) + ' to get this sticker! ' : '🔒 Win the levels before level ' + (i + 1) + ' first. ',
      el('a', { href: playHref(game), onclick: function (e) { enter(game, e); } }, '▶ Play'));
  }

  function drawStickers() {
    var map = stickerMap(), got = Object.keys(map).length;
    var all = MG.GAMES.reduce(function (s, g) { return s + g.levels.length; }, 0);
    $('#sticker-count').textContent = got + ' of ' + all;
    $('#sticker-count').setAttribute('aria-label', got + ' of ' + all + ' stickers');
    drawRank(got);
    if (!byId(page)) page = byId(MG.store.get('bookPage', '')) ? MG.store.get('bookPage', '') : next ? next.game.id : MG.GAMES[0].id;
    drawTabs();
    drawPage('');
  }

  /* Stickers won since the last visit to this page get a celebration, and a glow in the book. */
  function celebrate() {
    var now = stickerMap(), seen = MG.store.get('stickersSeen', null);
    MG.store.set('stickersSeen', now);
    if (!seen || typeof seen !== 'object') return; // the first visit: nothing to celebrate yet
    var won = Object.keys(now).filter(function (k) { return (seen[k] || 0) < now[k]; });
    if (!won.length) return;
    var before = rankOf(Object.keys(seen).filter(function (k) { return now[k]; }).length);
    var after = rankOf(Object.keys(now).length);
    var box = $('#new-stickers');
    var list = el('ul', { class: 'new-list' });
    won.slice(0, 6).forEach(function (k, i) {
      var p = k.split('/'), shiny = now[k] === 3;
      fresh[k] = true;
      list.appendChild(el('li', { style: '--i:' + i },
        stickerArt(p[0], p[1], now[k]), el('b', {}, shiny && seen[k] ? 'Shiny now!' : shiny ? 'New and shiny!' : 'New!'),
        el('small', {}, byId(p[0]).name)));
    });
    var one = won.length === 1, rankUp = after !== before;
    box.replaceChildren(
      el('h2', { id: 'new-stickers-title' }, one ? 'A new sticker!' : won.length + ' new stickers!'),
      list,
      rankUp ? el('p', { class: 'rank-up' }, el('span', { class: 'rank-badge', 'aria-hidden': 'true' }, after.face),
        el('span', {}, el('small', {}, 'New music badge'), el('b', {}, after.name))) : '',
      el('button', {
        type: 'button', class: 'btn primary big', id: 'to-book', onclick: function () {
          box.close();
          turnTo(won[0].split('/')[0], true);
          $('#stickers').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, '📒 Put ' + (one ? 'it' : 'them') + ' in my book'));
    box.showModal();
    if (MG.fx) setTimeout(MG.fx.confetti, 250);
    won.slice(0, 6).forEach(function (k, i) { setTimeout(function () { chime(now[k] === 3); }, 300 + i * 260); });
    MG.voice.speak((one ? 'You got a new sticker!' : 'You got new stickers!') + (rankUp ? ' You are now a ' + after.name + '!' : ''));
    page = won[0].split('/')[0];
  }

  function drawAll() {
    next = upNext();
    drawNext();
    drawGames();
    drawProgress();
    drawStickers();
  }

  var sure = false;
  function unsure() {
    sure = false;
    $('#reset').textContent = 'Reset my stars';
  }
  $('#reset').addEventListener('click', function () {
    if (!sure) {
      sure = true;
      $('#reset').textContent = 'Tap again to erase all stars';
      return;
    }
    MG.progress.reset();
    unsure();
    drawAll();
  });
  $('#reset').addEventListener('blur', unsure);

  /* ---------- Grown-ups corner ---------- */
  /* It opens after holding the button for two seconds, so children do not wander in. */
  var HOLD = 2000, holdStart = 0, holdFrame = 0;
  function holdStop() {
    cancelAnimationFrame(holdFrame);
    holdStart = 0;
    $('#grown-ups').style.setProperty('--hold', 0);
    $('#grown-ups').classList.remove('is-holding');
  }
  function holdTick(now) {
    var p = Math.min(1, (now - holdStart) / HOLD);
    $('#grown-ups').style.setProperty('--hold', p);
    if (p >= 1) { holdStop(); openGrown(); return; }
    holdFrame = requestAnimationFrame(holdTick);
  }
  function holdBegin(e) {
    if (holdStart) return;
    if (e && e.preventDefault) e.preventDefault();
    holdStart = performance.now();
    $('#grown-ups').classList.add('is-holding');
    holdFrame = requestAnimationFrame(holdTick);
  }
  var grownBtn = $('#grown-ups');
  grownBtn.addEventListener('pointerdown', holdBegin);
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (t) { grownBtn.addEventListener(t, holdStop); });
  grownBtn.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) holdBegin(e); });
  grownBtn.addEventListener('keyup', function (e) { if (e.key === 'Enter' || e.key === ' ') holdStop(); });
  grownBtn.addEventListener('contextmenu', function (e) { e.preventDefault(); }); // a long press on phones
  grownBtn.addEventListener('click', function (e) {
    e.preventDefault();
    if ($('#grown').open) return;
    grownBtn.setAttribute('data-tip', 'Hold for 2 seconds');
    setTimeout(function () { grownBtn.removeAttribute('data-tip'); }, 1800);
  });

  function skillRows() {
    return MG.SKILLS.slice(1).map(function (s) {
      var games = MG.GAMES.filter(function (g) { return g.skills.indexOf(s[0]) >= 0; });
      var got = 0, max = 0;
      games.forEach(function (g) { got += MG.progress.total(g); max += g.levels.length * 3; });
      var pct = max ? Math.round(got / max * 100) : 0;
      return el('li', { class: 'skill-row' },
        el('span', {}, el('b', {}, s[1]), el('small', {}, games.map(function (g) { return g.name; }).join(', '))),
        el('span', { class: 'meter', role: 'img', 'aria-label': pct + '%' }, el('i', { style: 'width:' + pct + '%' })),
        el('small', { class: 'skill-pct' }, got + ' of ' + max + ' ★'));
    });
  }

  function gameRows() {
    return MG.GAMES.map(function (g) {
      var d = MG.difficulty.info(MG.difficulty.get(g.id)), got = MG.progress.total(g), max = g.levels.length * 3;
      return el('tr', {}, el('th', { scope: 'row' }, g.name), el('td', {}, d ? d.face + ' ' + d.name : '–'), el('td', {}, got + ' / ' + max + ' ★'));
    });
  }

  /* A setting with a switch. */
  function toggle(id, label, on, set) {
    var box = el('input', { type: 'checkbox', id: id, role: 'switch', checked: on });
    box.addEventListener('change', function () { set(box.checked); });
    return el('label', { class: 'switch-row', for: id }, box, el('span', {}, label));
  }

  /* The reading voice: the device's English voices, the most natural first. */
  function voicePicker() {
    var list = MG.voice.list(), rec = MG.voice.recorded();
    if (!list.length && !rec) return null;
    var pick = el('select', { id: 'set-voice-name', 'aria-label': 'Reading voice' });
    if (rec) pick.appendChild(el('option', { value: '', selected: MG.voice.name() === '' }, 'Storyteller (most natural)'));
    list.slice(0, 12).forEach(function (v, i) {
      pick.appendChild(el('option', { value: v.name, selected: v.name === MG.voice.name() }, v.name.replace(/^Microsoft |^Google /, '') + (i === 0 && !rec ? ' (most natural)' : ' (this device)')));
    });
    var hear = function () { MG.voice.speak('Hello! Let’s play some music together.'); };
    pick.addEventListener('change', function () { MG.voice.choose(pick.value); hear(); });
    return el('div', { class: 'row reset-one' }, el('span', {}, 'Voice:'), pick,
      el('button', { type: 'button', class: 'btn small', id: 'try-voice', onclick: hear }, '▶ Try it'));
  }

  function resetOne() {
    var pick = el('select', { id: 'reset-game', 'aria-label': 'Game to reset' },
      el('option', { value: '' }, 'Choose a game…'));
    MG.GAMES.forEach(function (g) { pick.appendChild(el('option', { value: g.id }, g.name)); });
    var sure = false, btn = el('button', { type: 'button', class: 'btn small', id: 'reset-game-go' }, 'Reset this game');
    btn.addEventListener('click', function () {
      if (!pick.value) { pick.focus(); return; }
      if (!sure) { sure = true; btn.textContent = 'Tap again to erase its stars'; btn.classList.add('is-sure'); return; }
      MG.progress.resetGame(pick.value);
      sure = false;
      btn.textContent = 'Done!';
      btn.classList.remove('is-sure');
      drawAll();
      fillGrown();
    });
    pick.addEventListener('change', function () { sure = false; btn.textContent = 'Reset this game'; btn.classList.remove('is-sure'); });
    return el('div', { class: 'row reset-one' }, pick, btn);
  }

  function summaryBits() {
    var sum = MG.progress.summary(), stickers = 0, levels = 0;
    MG.GAMES.forEach(function (g) { g.levels.forEach(function (l) { levels++; if (MG.progress.stars(g.id, l)) stickers++; }); });
    var played = MG.GAMES.filter(function (g) { return MG.progress.total(g) > 0; }).length;
    var last = byId(MG.store.get('last', ''));
    return [
      el('div', {}, el('b', {}, sum.stars + ' / ' + sum.maxStars), el('small', {}, 'stars')),
      el('div', {}, el('b', {}, stickers + ' / ' + levels), el('small', {}, 'stickers')),
      el('div', {}, el('b', {}, played + ' / ' + MG.GAMES.length), el('small', {}, 'games with stars')),
      el('div', {}, el('b', {}, last ? last.name : '–'), el('small', {}, 'last played'))
    ];
  }

  function offlineBox() {
    var status = el('p', { id: 'offline-status' }, 'Checking…');
    var install = el('button', { type: 'button', class: 'btn small primary', id: 'install-app', hidden: !MG.app.canInstall() }, '📲 Install the app');
    install.addEventListener('click', function () {
      MG.app.install().then(function (ok) { install.hidden = true; if (ok) status.textContent = 'Installed. Open it from the home screen.'; });
    });
    document.addEventListener('mg-can-install', function () { install.hidden = false; });
    MG.app.saved().then(function (n) {
      status.textContent = MG.app.installed() ? 'Opened as an app. ' : '';
      status.textContent += n
        ? 'Saved for offline use: ' + n + ' files. Games work without the internet; sounds and pictures are saved the first time they are used.'
        : 'Not saved for offline use yet. This needs the website (not a file on this computer), and a moment after the first visit.';
    });
    return el('div', {}, status,
      el('p', { class: 'note' }, 'To add it to a phone or tablet home screen: open the browser menu and choose “Add to Home screen” (on iPhone and iPad, use Share, then “Add to Home Screen”).'),
      install);
  }

  function fillGrown() {
    $('#grown-stats').replaceChildren.apply($('#grown-stats'), summaryBits());
    $('#grown-skills').replaceChildren.apply($('#grown-skills'), skillRows());
    $('#grown-games').replaceChildren.apply($('#grown-games'), gameRows());
  }

  function openGrown() {
    var box = $('#grown');
    box.replaceChildren(
      el('button', { type: 'button', class: 'btn small close', 'aria-label': 'Close', onclick: function () { box.close(); } }, '✕'),
      el('h2', { id: 'grown-title' }, '👪 For grown-ups'),
      el('p', { class: 'note' }, 'What your child is learning, and settings for this device. Progress is saved only in this browser.'),
      el('div', { class: 'grown-stats', id: 'grown-stats' }),
      el('h3', {}, 'Skills'),
      el('ul', { class: 'skill-list', id: 'grown-skills' }),
      el('details', { class: 'grown-games' }, el('summary', {}, 'Every game'),
        el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Game'), el('th', { scope: 'col' }, 'Difficulty'), el('th', { scope: 'col' }, 'Stars'))),
          el('tbody', { id: 'grown-games' }))),
      el('h3', {}, 'Settings'),
      MG.voice.can() ? toggle('set-voice', 'Read words aloud (tutorials and results)', MG.voice.on(), MG.voice.set) : null,
      MG.voice.can() ? voicePicker() : null,
      toggle('set-vibrate', 'Buzz on phones for right and wrong answers', MG.store.get('vibrate', true) !== false, function (on) { MG.store.set('vibrate', on); }),
      el('p', { class: 'note' }, 'Start one game again from the beginning:'),
      resetOne(),
      el('h3', {}, 'Play without the internet'),
      offlineBox(),
      el('div', { class: 'lessons' },
        el('h3', {}, '🎸 Real guitar lessons'),
        el('p', {}, 'These games are a start. Guitarlessonslb teaches children and adults to play for real.'),
        el('a', { class: 'btn primary', id: 'lessons-link', href: MG.LESSONS, target: '_blank', rel: 'noopener' }, 'Find out about lessons')));
    fillGrown();
    box.showModal();
    box.scrollTop = 0;
  }
  // Show new stars when the browser's Back button restores this page.
  window.addEventListener('pageshow', function (e) { if (e.persisted) { celebrate(); drawAll(); } });

  celebrate();
  drawAll();
})();
