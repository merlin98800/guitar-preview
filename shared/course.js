/* The guitar course page (course.html). The lessons are in catalog.js (MG.COURSE).
   Each lesson explains one idea, then links to game levels that practise it. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;

  function byId(id) { return MG.GAMES.filter(function (g) { return g.id === id; })[0]; }

  /* "Frog Pond Pitch · Level 7", with its stars */
  function practiceLink(p) {
    var game = byId(p[0]), got = MG.progress.stars(p[0], p[1]);
    var n = MG.difficulty.has(p[0]) ? MG.difficulty.number(p[0], p[1]) : 0;
    var art = el('span', { class: 'practice-art', 'aria-hidden': 'true' });
    art.innerHTML = MG.levelArt(p[0], p[1]);
    return el('li', {}, el('a', { class: 'practice' + (got ? ' is-done' : ''), href: MG.course.href(p), 'data-game': p[0], 'data-level': p[1] },
      art,
      el('span', { class: 'practice-copy' }, el('b', {}, game.name), el('small', {}, n ? 'Level ' + n : 'Practice')),
      el('span', { class: 'practice-stars', 'aria-label': got + ' of 3 stars' }, got ? new Array(got + 1).join('★') + new Array(4 - got).join('☆') : '▶')));
  }

  function draw() {
    var all = MG.course.lessons(), now = MG.course.next();
    var done = all.filter(MG.course.done).length;
    $('#course-sum').replaceChildren(
      el('span', { class: 'meter', role: 'img', 'aria-label': done + ' of ' + all.length + ' lessons done' },
        el('i', { style: 'width:' + Math.round(done / Math.max(1, all.length) * 100) + '%' })),
      el('b', {}, done + ' of ' + all.length + ' lessons done'),
      now ? el('a', { class: 'btn primary', id: 'continue', href: '#lesson-' + now.lesson.id }, '▶ Continue: ' + now.lesson.title)
        : el('span', { class: 'course-done' }, '🎓 Course complete! Play any lesson again for more stars.'));
    if (!all.length) {
      $('#units').replaceChildren(el('li', { class: 'note' }, 'No lessons are open for you yet. Ask your teacher to open more games.'));
      return;
    }
    var units = [], seen = {};
    all.forEach(function (x) {
      if (!seen[x.unit.id]) { seen[x.unit.id] = { unit: x.unit, items: [] }; units.push(seen[x.unit.id]); }
      seen[x.unit.id].items.push(x);
    });
    $('#units').replaceChildren.apply($('#units'), units.map(function (u, ui) {
      var finished = u.items.every(MG.course.done);
      var list = el('ol', { class: 'course-lessons' });
      u.items.forEach(function (x) {
        var ok = MG.course.done(x), isNow = now && x.lesson.id === now.lesson.id;
        var practice = el('ul', { class: 'practice-list' });
        x.practice.forEach(function (p) { practice.appendChild(practiceLink(p)); });
        list.appendChild(el('li', { class: 'lesson' + (ok ? ' is-done' : '') + (isNow ? ' is-now' : ''), id: 'lesson-' + x.lesson.id },
          el('div', { class: 'lesson-head' },
            el('span', { class: 'lesson-num', 'aria-hidden': 'true' }, ok ? '✓' : String(x.n)),
            el('h3', {}, x.lesson.title),
            isNow ? el('span', { class: 'lesson-tag' }, 'Next') : ok ? el('span', { class: 'lesson-tag is-done' }, 'Done') : null),
          el('p', {}, x.lesson.text),
          el('p', { class: 'practice-title' }, 'Practise it:'),
          practice));
      });
      return el('li', { class: 'unit' + (finished ? ' is-done' : '') },
        el('h2', {}, el('small', {}, 'Unit ' + (ui + 1)), u.unit.title, finished ? el('span', { class: 'unit-done' }, ' ✓') : null),
        list);
    }));
  }

  draw();
  if (MG.user) $('#saved-where').textContent = 'Progress is saved in your account.';
  document.addEventListener('mg-synced', draw);
  window.addEventListener('pageshow', function (e) { if (e.persisted) draw(); });
  // Opening the page at a lesson scrolls to it.
  if (location.hash) { var target = document.getElementById(location.hash.slice(1)); if (target) target.scrollIntoView({ block: 'start' }); }
})();
