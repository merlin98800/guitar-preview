/* My certificates: one for each music badge and a champion certificate for each skill
   (MG.certificates in catalog.js). Earned ones open big and can be printed; the others show
   how far there is to go. The name on them is the player's name, or one typed in here. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;

  var input = $('#cert-name');
  input.value = MG.store.get('certName', '') || (MG.user ? MG.user.name : '');
  input.addEventListener('input', function () { MG.store.set('certName', input.value.trim()); });
  function name() { return input.value.trim() || 'A great musician'; }

  function dateText() {
    return new Date().toLocaleDateString(document.documentElement.lang || 'en', { year: 'numeric', month: 'long', day: 'numeric' });
  }

  function show(c) {
    var box = $('#cert-view');
    box.replaceChildren(
      el('div', { class: 'cert-sheet', id: 'cert-sheet' },
        el('div', { class: 'cert-border' },
          el('p', { class: 'cert-kicker' }, 'Certificate of achievement'),
          el('div', { class: 'cert-face', 'aria-hidden': 'true' }, c.face),
          el('h2', { id: 'cert-title' }, c.title),
          el('p', { class: 'cert-given' }, 'This certificate is given to'),
          el('p', { class: 'cert-who' }, name()),
          el('p', { class: 'cert-why' }, c.why + '.'),
          el('div', { class: 'cert-foot' },
            el('span', {}, el('small', {}, 'Date'), el('b', {}, dateText())),
            el('span', { class: 'cert-seal', 'aria-hidden': 'true' }, '🎸'),
            el('span', {}, el('small', {}, 'From'), el('b', {}, 'Guitarlessonslb'))))),
      el('div', { class: 'row cert-actions' },
        el('button', { type: 'button', class: 'btn primary big', id: 'cert-print', onclick: function () { window.print(); } }, '🖨 Print'),
        el('button', { type: 'button', class: 'btn', id: 'cert-close', onclick: function () { box.close(); } }, 'Close')));
    box.showModal();
    document.body.classList.add('is-printing-cert');
    box.addEventListener('close', function () { document.body.classList.remove('is-printing-cert'); }, { once: true });
  }

  function draw() {
    var list = MG.certificates(), earned = list.filter(function (c) { return c.earned; }).length;
    $('#cert-list').replaceChildren.apply($('#cert-list'), list.map(function (c) {
      return el('li', {}, el('button', {
        type: 'button', class: 'cert-card' + (c.earned ? ' is-earned' : ''), 'data-cert': c.id, disabled: !c.earned,
        'aria-label': c.title + (c.earned ? ': earned. Open it to print' : ': not yet. Needs ' + c.need),
        onclick: function () { show(c); }
      }, el('span', { class: 'cert-card-face', 'aria-hidden': 'true' }, c.earned ? c.face : '🔒'), el('b', {}, c.title),
        el('small', {}, c.earned ? 'Earned! Tap to print' : 'Needs ' + c.need + ' (you have ' + c.got + ')')));
    }));
    $('.lead').textContent = earned
      ? 'You have earned ' + earned + (earned === 1 ? ' certificate' : ' certificates') + '! Tap one to see it big, then print it.'
      : 'Win stickers in the games to earn certificates. Your first one comes with your first sticker!';
  }
  document.addEventListener('mg-synced', draw);
  draw();
})();
