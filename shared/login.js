/* The login page. Logging in is done by shared/account.js, which ui.js loads. */
(function () {
  'use strict';
  var MG = window.MG, $ = function (s) { return document.querySelector(s); };
  var form = $('#login-form'), error = $('#login-error'), go = $('#log-in');

  /* Where to go after logging in: only a page of this site. */
  function next(user) {
    var to = new URLSearchParams(location.search).get('next') || '';
    if (/^\/[^/\\]/.test(to) && !/^\/api\//.test(to) && !/login\.html/.test(to)) return to;
    return user && user.role === 'admin' ? 'admin.html' : 'index.html';
  }
  function say(text) {
    error.textContent = text;
    error.hidden = !text;
  }

  $('#show-pw').addEventListener('click', function () {
    var pw = $('#password'), show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    this.setAttribute('aria-pressed', String(show));
    this.textContent = show ? '🙈 Hide' : '👀 Show';
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#username').value.trim(), pw = $('#password').value;
    if (!name) { say('Type your username.'); $('#username').focus(); return; }
    if (!pw) { say('Type your password.'); $('#password').focus(); return; }
    if (!MG.account) { say('Still starting. Try again in a moment.'); return; }
    say('');
    go.disabled = true;
    go.textContent = 'Logging in…';
    MG.account.login(name, pw).then(function (r) {
      if (r.ok) { location.replace(next(r.user)); return; }
      say(r.status === 404 ? 'This copy of the games has no accounts.' : r.error);
      if (r.status === 404) $('#login-static').hidden = false;
      $('#password').select();
    }, function () {
      say(navigator.onLine === false ? 'You are offline. Connect to the internet to log in.' : 'The game server did not answer. Try again in a moment.');
    }).then(function () {
      go.disabled = false;
      go.textContent = '▶ Log in';
    });
  });

  // Already logged in (or no accounts on this copy of the site)?
  fetch('/api/me', { credentials: 'same-origin' }).then(function (res) {
    if (res.status === 200) return res.json().then(function (d) { location.replace(next(d.user)); });
    if (res.status === 404) $('#login-static').hidden = false;
  }).catch(function () { /* offline: the form says so when used */ });
  $('#username').focus();
})();
