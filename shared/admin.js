/* The admin panel (admin.html): create, edit and remove players, choose their games and reset. */
(function () {
  'use strict';
  const MG = window.MG, el = MG.el, $ = s => document.querySelector(s);
  const AGES = [
    { id: 'kids', name: 'Kids', range: '5–9', face: '🧒', about: 'The bright cartoon games' },
    { id: 'teens', name: 'Teens', range: '10–15', face: '🎧', about: 'A cooler look and harder levels' },
    { id: 'adults', name: 'Adults', range: '16+', face: '🎓', about: 'A calm look and a structured course' }
  ];
  const GROUPS = [['fun', 'Ear training & theory'], ['music', 'Music & instruments'], ['guitar', 'Guitar games']];
  let users = [], games = [], free = [];

  function call(method, path, body) {
    const opts = { method, credentials: 'same-origin', headers: {} };
    if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.headers['X-MG'] = '1'; opts.body = JSON.stringify(body); }
    return fetch('/api/' + path, opts).then(res => res.json().catch(() => ({})).then(data => {
      if (res.status === 401) location.replace('login.html?next=' + encodeURIComponent(location.pathname));
      return { status: res.status, data: data || {} };
    }));
  }
  function status(text) { $('#status').textContent = text; }
  const ageOf = id => AGES.find(a => a.id === id) || AGES[0];
  const allPermissions = () => games.map(g => g.id).concat(free.map(f => f.id));

  function when(t) {
    if (!t) return 'Never';
    const days = Math.floor((Date.now() - t) / 864e5);
    if (days < 1) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 30) return days + ' days ago';
    return new Date(t).toLocaleDateString();
  }
  function gamesText(u) {
    if (!u.games) return 'All games';
    const n = u.games.length, all = allPermissions().length;
    return n === 0 ? 'None' : n + ' of ' + all;
  }

  /* ---------- The list ---------- */
  function draw() {
    const find = $('#search').value.trim().toLowerCase(), age = $('#age-filter').value;
    const shown = users.filter(u => (!age || u.age === age) && (!find || (u.name + ' ' + u.username).toLowerCase().includes(find)));
    $('#user-rows').replaceChildren(...shown.map(u => {
      const a = ageOf(u.age);
      return el('tr', { 'data-id': u.id },
        el('th', { scope: 'row', 'data-label': 'Player' }, el('b', {}, u.name), el('small', {}, '@' + u.username)),
        el('td', { 'data-label': 'Age group' }, el('span', { class: 'age-chip is-' + a.id }, a.face + ' ' + a.name + ' ' + a.range)),
        el('td', { 'data-label': 'Games', title: u.games ? u.games.map(nameOf).join(', ') : 'Every game' }, gamesText(u)),
        el('td', { 'data-label': 'Reset' }, u.canReset ? '✓ Allowed' : '✗ Off'),
        el('td', { 'data-label': 'Stars' }, '★ ' + (u.stars || 0)),
        el('td', { 'data-label': 'Last played' }, when(u.lastPlayed)),
        el('td', { class: 'actions-cell' }, el('div', { class: 'row-actions' },
          el('button', { type: 'button', class: 'btn small', 'data-act': 'edit', onclick: () => editUser(u) }, '✏️ Edit'),
          el('button', { type: 'button', class: 'btn small', 'data-act': 'reset', onclick: () => resetUser(u) }, '🔄 Reset'),
          el('button', { type: 'button', class: 'btn small danger', 'data-act': 'delete', onclick: e => deleteUser(u, e.currentTarget) }, '🗑 Delete'))));
    }));
    $('#empty').hidden = users.length > 0;
    $('#users').hidden = users.length === 0;
    const by = AGES.map(a => users.filter(u => u.age === a.id).length + ' ' + a.name.toLowerCase()).join(' · ');
    $('#counts').textContent = users.length + (users.length === 1 ? ' player' : ' players') + (users.length ? ': ' + by : '');
  }
  const nameOf = id => (games.find(g => g.id === id) || free.find(f => f.id === id) || { name: id }).name;

  function load() {
    return call('GET', 'users').then(r => {
      if (r.status !== 200) { status(r.data.error || 'Could not load the players.'); return; }
      users = r.data.users;
      draw();
    });
  }

  /* ---------- Create and edit ---------- */
  function newPassword() {
    const words = ['sun', 'drum', 'frog', 'star', 'moon', 'tune', 'bell', 'kite', 'leaf', 'wave', 'harp', 'jazz'];
    const r = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
    return words[r(words.length)] + words[r(words.length)] + (10 + r(90));
  }

  function editUser(u) {
    const creating = !u, box = $('#user-box');
    const v = u || { name: '', username: '', age: 'kids', games: null, canReset: true };
    const field = (label, input, hint) => el('label', { class: 'field' }, el('span', {}, label), input, hint ? el('small', {}, hint) : null);
    const name = el('input', { id: 'f-name', value: v.name, maxlength: '40', autocomplete: 'off', required: true });
    const username = el('input', { id: 'f-username', value: v.username, maxlength: '32', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', required: true });
    const password = el('input', { id: 'f-password', type: 'text', maxlength: '128', autocomplete: 'new-password', placeholder: creating ? '' : 'Leave empty to keep the password' });
    const make = el('button', { type: 'button', class: 'btn small', id: 'f-make', onclick: () => { password.value = newPassword(); } }, '🎲 Make one');
    const ages = el('div', { class: 'age-pick', role: 'radiogroup', 'aria-label': 'Age group' }, ...AGES.map(a =>
      el('label', { class: 'age-card is-' + a.id },
        el('input', { type: 'radio', name: 'f-age', value: a.id, checked: v.age === a.id }),
        el('span', { class: 'age-face', 'aria-hidden': 'true' }, a.face), el('b', {}, a.name + ' ' + a.range), el('small', {}, a.about))));

    const everything = el('input', { type: 'checkbox', id: 'f-all', role: 'switch', checked: !v.games });
    const lists = el('div', { class: 'perm-lists', id: 'f-games' });
    const groups = GROUPS.map(([g, label]) => [label, games.filter(x => x.group === g)]).concat([['Just play', free]]);
    groups.forEach(([label, list]) => {
      const boxes = list.map(x => el('label', { class: 'perm' },
        el('input', { type: 'checkbox', value: x.id, checked: !v.games || v.games.includes(x.id) }), el('span', {}, x.name)));
      const toggleAll = el('button', { type: 'button', class: 'link', onclick: () => {
        const on = boxes.some(b => !b.firstChild.checked);
        boxes.forEach(b => { b.firstChild.checked = on; });
      } }, 'All / none');
      lists.appendChild(el('fieldset', { class: 'perm-group' }, el('legend', {}, label, ' ', toggleAll), ...boxes));
    });
    const showLists = () => { lists.hidden = everything.checked; };
    everything.addEventListener('change', showLists);
    const canReset = el('input', { type: 'checkbox', id: 'f-reset', role: 'switch', checked: v.canReset });
    const error = el('p', { class: 'form-error', id: 'f-error', role: 'alert', hidden: true });
    const save = el('button', { type: 'submit', class: 'btn primary', id: 'f-save' }, creating ? 'Create the player' : 'Save changes');

    const form = el('form', { novalidate: true },
      el('button', { type: 'button', class: 'btn small close', 'aria-label': 'Close', onclick: () => box.close() }, '✕'),
      el('h2', { id: 'user-title' }, creating ? 'New player' : 'Edit ' + v.name),
      el('div', { class: 'two-fields' }, field('Name', name, 'Shown on the games, e.g. Sam'), field('Username', username, 'For logging in: letters and numbers, no spaces')),
      el('div', { class: 'pw-field' }, field(creating ? 'Password' : 'New password', password, 'At least 4 letters or numbers. Write it down for the player.'), make),
      el('h3', {}, 'Age group'), ages,
      el('h3', {}, 'Games this player may open'),
      el('label', { class: 'switch-row' }, everything, el('span', {}, 'Every game (and new games added later)')),
      lists,
      el('h3', {}, 'Resetting'),
      el('label', { class: 'switch-row' }, canReset, el('span', {}, 'May reset their own stars (Start over, and in the grown-ups corner)')),
      error,
      el('div', { class: 'dialog-actions' }, el('button', { type: 'button', class: 'btn', onclick: () => box.close() }, 'Cancel'), save));
    showLists();

    form.addEventListener('submit', e => {
      e.preventDefault();
      const body = {
        name: name.value.trim(), username: username.value.trim(), age: (form.querySelector('input[name=f-age]:checked') || {}).value,
        games: everything.checked ? null : [...lists.querySelectorAll('input:checked')].map(b => b.value), canReset: canReset.checked
      };
      if (creating || password.value) body.password = password.value;
      save.disabled = true;
      call(creating ? 'POST' : 'PUT', creating ? 'users' : 'users/' + u.id, body).then(r => {
        save.disabled = false;
        if (r.status === 200 || r.status === 201) {
          box.close();
          status((creating ? 'Created ' : 'Saved ') + r.data.user.name + '.' + (body.password ? ' Their password: ' + body.password : ''));
          return load();
        }
        error.textContent = r.data.error || 'Could not save.';
        error.hidden = false;
      }, () => { save.disabled = false; error.textContent = 'The server did not answer.'; error.hidden = false; });
    });
    box.replaceChildren(form);
    box.showModal();
    name.focus();
  }

  /* ---------- Reset and delete ---------- */
  function resetUser(u) {
    const box = $('#reset-box');
    const pick = el('select', { id: 'r-game', 'aria-label': 'What to reset' },
      el('option', { value: '' }, 'All their stars and difficulties'),
      ...games.filter(g => !u.games || u.games.includes(g.id)).map(g => el('option', { value: g.id }, 'Only ' + g.name)));
    let sure = false;
    const go = el('button', { type: 'button', class: 'btn danger', id: 'r-go' }, 'Reset');
    go.addEventListener('click', () => {
      if (!sure) { sure = true; go.textContent = 'Press again to reset'; return; }
      call('POST', 'users/' + u.id + '/reset', pick.value ? { game: pick.value } : {}).then(r => {
        box.close();
        status(r.status === 200 ? 'Reset ' + u.name + (pick.value ? ': ' + nameOf(pick.value) : ': all stars') + '.' : (r.data.error || 'Could not reset.'));
        load();
      });
    });
    pick.addEventListener('change', () => { sure = false; go.textContent = 'Reset'; });
    box.replaceChildren(
      el('button', { type: 'button', class: 'btn small close', 'aria-label': 'Close', onclick: () => box.close() }, '✕'),
      el('h2', { id: 'reset-title' }, 'Reset ' + u.name + '’s progress'),
      el('p', { class: 'admin-note' }, 'Their stars go back to zero and they choose a difficulty again. Their settings stay. This cannot be undone.'),
      pick,
      el('div', { class: 'dialog-actions' }, el('button', { type: 'button', class: 'btn', onclick: () => box.close() }, 'Cancel'), go));
    box.showModal();
  }

  function deleteUser(u, btn) {
    if (btn.dataset.sure !== '1') {
      btn.dataset.sure = '1';
      btn.textContent = 'Press again to delete';
      setTimeout(() => { btn.dataset.sure = ''; btn.textContent = '🗑 Delete'; }, 4000);
      return;
    }
    call('DELETE', 'users/' + u.id, {}).then(r => {
      status(r.status === 200 ? 'Deleted ' + u.name + ' and their progress.' : (r.data.error || 'Could not delete.'));
      load();
    });
  }

  /* ---------- The admin password ---------- */
  $('#pw-form').addEventListener('submit', e => {
    e.preventDefault();
    const err = $('#pw-error'), now = $('#pw-now').value, next = $('#pw-new').value;
    const fail = t => { err.textContent = t; err.hidden = false; };
    if (next.length < 10) return fail('The new password needs at least 10 letters or numbers.');
    if (next !== $('#pw-again').value) return fail('The two new passwords are not the same.');
    call('POST', 'admin/password', { current: now, next }).then(r => {
      if (r.status !== 200) return fail(r.data.error || 'Could not change it.');
      location.replace('login.html?next=' + encodeURIComponent('/music-games/admin.html'));
    });
  });

  $('#new-user').addEventListener('click', () => editUser(null));
  $('#search').addEventListener('input', draw);
  $('#age-filter').addEventListener('change', draw);
  $('#admin-out').addEventListener('click', () => {
    if (MG.account) MG.account.logout();
    else call('POST', 'logout', {}).then(() => location.replace('login.html'));
  });

  /* Only the admin may be here. */
  call('GET', 'me').then(r => {
    if (r.status === 404) { status('User management needs the game server (node server/server.mjs).'); $('#new-user').disabled = true; return; }
    if (r.status !== 200) return;
    if (r.data.user.role !== 'admin') { location.replace('index.html'); return; }
    return call('GET', 'games').then(g => {
      games = (g.data.games || []).filter(x => x.id);
      free = g.data.free || [];
      return load();
    });
  }, () => status('The game server did not answer.'));
})();
