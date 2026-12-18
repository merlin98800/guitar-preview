/* The main page's "my week" card and the avatar.
   - My week: the days played this week, the days in a row, and the challenge of the week.
   - The avatar: a little musician to dress up. Characters, hats, instruments and colours
     unlock as the stickers climb the music badges.
   Loaded after hub.js. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var A = MG.activity;

  /* ---------- My week ---------- */
  function drawWeek() {
    var box = $('#my-week');
    if (!box || !MG.GAMES.length) { if (box) box.hidden = true; return; }
    var streak = A.streak(), days = A.thisWeek(), c = A.challenge(), certs = MG.certificates().filter(function (x) { return x.earned; }).length;
    var playedToday = days.some(function (d) { return d.today && d.played; });
    $('#streak').replaceChildren.apply($('#streak'), [
      el('span', { class: 'streak-fire' + (streak ? '' : ' is-cold'), 'aria-hidden': 'true' }, '🔥'),
      el('b', {}, streak ? streak + (streak === 1 ? ' day' : ' days') + ' in a row!' : 'Play today to start a streak!'),
      streak && !playedToday ? el('small', {}, 'Play today to keep it going.') : null].filter(Boolean));
    $('#week-days').replaceChildren.apply($('#week-days'), days.map(function (d) {
      return el('li', { class: (d.played ? 'is-played' : '') + (d.today ? ' is-today' : '') + (d.future ? ' is-future' : ''),
        'aria-label': d.name + (d.played ? ': played' : d.future ? '' : ': not played') + (d.today ? ' (today)' : '') },
        el('span', { 'aria-hidden': 'true' }, d.played ? '⭐' : ''), el('small', { 'aria-hidden': 'true' }, d.label));
    }));
    $('#challenge').classList.toggle('is-done', c.done);
    $('#challenge').replaceChildren(
      el('span', { class: 'challenge-face', 'aria-hidden': 'true' }, c.done ? '🏆' : c.face),
      el('span', { class: 'challenge-copy' }, el('small', {}, c.done ? 'Challenge done!' : 'This week’s challenge'), el('b', {}, c.text),
        el('span', { class: 'challenge-bar', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': c.need, 'aria-valuenow': c.got, 'aria-label': c.got + ' of ' + c.need },
          el('i', { style: 'width:' + Math.round(c.got / c.need * 100) + '%' })),
        el('small', { class: 'challenge-count' }, c.got + ' / ' + c.need)));
    $('#cert-link').replaceChildren.apply($('#cert-link'), [el('span', { 'aria-hidden': 'true' }, '📜 '), 'My certificates', certs ? el('b', { class: 'cert-count' }, String(certs)) : null].filter(Boolean));
    box.hidden = false;
    // A finished challenge is celebrated once.
    if (c.done && MG.store.get('challengeCheered', '') !== c.week) {
      MG.store.set('challengeCheered', c.week);
      setTimeout(function () {
        if (MG.fx) MG.fx.confetti();
        MG.voice.speak('You finished this week’s challenge!');
      }, 900);
    }
  }

  /* ---------- The avatar ---------- */
  /* Characters, hats and instruments are drawings (shared/avatar-art.js): [id, unlock at, name]. */
  var ART = MG.avatarArt;
  function parts(list) { return list.map(function (x) { return [x[0], x[2], x[1]]; }); }
  var PARTS = {
    who: parts(ART.WHO),
    hat: parts(ART.HAT),
    inst: parts(ART.INST),
    bg: [['#ffb199', 0], ['#9ad7ff', 0], ['#a8f5c8', 0], ['#ffe9a8', 3], ['#d9c2ff', 5], ['#ff8ad8', 12], ['#7ee0d2', 18], ['#ffd0e6', 35], ['#ffcf33', 70], ['rainbow', 100]]
  };
  var NAMES = { who: 'Who', hat: 'Hat', inst: 'Instrument', bg: 'Colour' };
  var DEFAULT = { who: 'sami', hat: '', inst: 'guitar', bg: '#ffb199' };
  function stickers() { return MG.ranks.stickers(); }
  function open(part, value, got) { var p = PARTS[part].filter(function (x) { return x[0] === value; })[0]; return !!p && got >= p[1]; }
  /* The saved look, with anything not unlocked (any more) put back to the default.
     Looks saved when the avatar was made of emoji are turned into the drawings. */
  function look() {
    var saved = MG.store.get('avatar', null) || {}, got = stickers(), out = {};
    Object.keys(DEFAULT).forEach(function (k) {
      var v = typeof saved[k] === 'string' && ART.OLD[saved[k]] ? ART.OLD[saved[k]] : saved[k];
      out[k] = typeof v === 'string' && open(k, v, got) ? v : DEFAULT[k];
    });
    return out;
  }
  function bgStyle(bg) { return bg === 'rainbow' ? 'background:conic-gradient(#ff8a80,#ffcf33,#a8f5c8,#9ad7ff,#d9c2ff,#ff8a80)' : 'background:' + bg; }
  function svgSpan(cls, markup) { var s = el('span', { class: cls }); s.innerHTML = markup; return s; }
  /* The avatar as a picture: size is 'small' (the top bar) or 'big' (the dress-up box).
     One drawing holds the character, the hat and the instrument, so they always line up. */
  function avatar(l, size) {
    var a = el('span', { class: 'avatar is-' + size, style: bgStyle(l.bg), 'aria-hidden': 'true' });
    a.innerHTML = ART.picture(l);
    return a;
  }
  MG.avatar = { look: look, PARTS: PARTS, draw: avatar };

  function drawButton() {
    var b = $('#avatar-btn');
    if (!b) return;
    b.hidden = !MG.GAMES.length;
    b.replaceChildren(avatar(look(), 'small'));
  }
  function dressUp() {
    var box = $('#dress'), l = look(), got = stickers();
    function choose(part, value) {
      l[part] = value;
      MG.store.set('avatar', l);
      fill();
      drawButton();
    }
    function fill() {
      box.replaceChildren.apply(box, [
        el('button', { type: 'button', class: 'btn small close', 'aria-label': 'Close', onclick: function () { box.close(); } }, '✕'),
        el('h2', { id: 'dress-title' }, '👕 Dress up'),
        el('div', { class: 'dress-preview' }, avatar(l, 'big')),
        el('p', { class: 'note' }, 'Win stickers to unlock more! You have ' + got + (got === 1 ? ' sticker.' : ' stickers.'))
      ].concat(Object.keys(PARTS).map(function (part) {
          return el('div', { class: 'dress-row' }, el('h3', {}, NAMES[part]), el('div', { class: 'dress-list', role: 'group', 'aria-label': NAMES[part] },
            PARTS[part].map(function (p) {
              var locked = got < p[1], on = l[part] === p[0];
              return el('button', { type: 'button', class: 'dress-item' + (locked ? ' is-locked' : ''), 'aria-pressed': on ? 'true' : 'false', 'data-part': part, 'data-value': p[0],
                'aria-label': (part === 'bg' ? 'Colour ' + (PARTS.bg.indexOf(p) + 1) : p[2]) + (locked ? ', unlocks at ' + p[1] + ' stickers' : ''), title: part === 'bg' ? null : p[2],
                style: part === 'bg' ? bgStyle(p[0]) : null, disabled: locked,
                onclick: function () { choose(part, p[0]); } },
                part === 'bg' ? '' : p[0] ? svgSpan('dress-art', ART.icon(part, p[0])) : '✖', locked ? el('small', { class: 'dress-lock' }, '🔒' + p[1]) : null);
            })));
        })));
    }
    fill();
    box.showModal();
  }

  var btn = $('#avatar-btn');
  if (btn) btn.addEventListener('click', dressUp);
  function drawAll() { drawWeek(); drawButton(); }
  document.addEventListener('mg-synced', drawAll);
  window.addEventListener('pageshow', function (e) { if (e.persisted) drawAll(); });
  drawAll();
})();
