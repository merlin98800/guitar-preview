/* Accounts, on the game server (server/server.mjs). Loaded by shared/ui.js on every page.
   - Checks who is logged in. If nobody is, it goes to the login page.
   - Sends every change in MG.store to the server, and brings the player's saved progress back,
     so it follows them to any device. Offline, changes wait and are sent later.
   - Without the server (a copy of the site, or a file on this computer), it does nothing. */
(function () {
  'use strict';
  var MG = window.MG = window.MG || {};
  var me = MG.user || null;
  var here = document.currentScript ? document.currentScript.src : location.href;
  var SITE = new URL('../', here); // the music-games folder
  var onLogin = /\/login\.html$/.test(location.pathname);

  function call(method, path, body, keepalive) {
    var opts = { method: method, credentials: 'same-origin', headers: {} };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.headers['X-MG'] = '1';
      opts.body = JSON.stringify(body);
    }
    if (keepalive) opts.keepalive = true;
    return fetch('/api/' + path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, data: data || {} }; });
    });
  }

  function prefix(user) { return 'mg.u' + user.id + '.'; }
  function getRaw(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function setRaw(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* full */ } }
  function dropRaw(key) { try { localStorage.removeItem(key); } catch (e) { /* blocked */ } }
  function deviceKey(key) { return !!(MG.store_device || {})[key]; }

  /* The player's keys saved on this device, without the "mg.u7." in front. */
  function localKeys(user) {
    var out = [], pre = prefix(user);
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(pre) === 0) out.push(k.slice(pre.length));
      }
    } catch (e) { /* blocked */ }
    return out;
  }

  /* The server's copy replaces this device's copy, except changes still waiting to be sent. */
  function putProgress(user, data) {
    var pre = prefix(user), changed = false, waiting = pending(user).concat(inFlight);
    localKeys(user).forEach(function (k) {
      if (deviceKey(k) || waiting.indexOf(k) >= 0 || Object.prototype.hasOwnProperty.call(data, k)) return;
      dropRaw(pre + k);
      changed = true;
    });
    Object.keys(data).forEach(function (k) {
      if (deviceKey(k) || waiting.indexOf(k) >= 0) return;
      var text = JSON.stringify(data[k]);
      if (getRaw(pre + k) !== text) { setRaw(pre + k, text); changed = true; }
    });
    return changed;
  }

  function pending(user) {
    try { return JSON.parse(getRaw(prefix(user) + '__pending') || '[]'); } catch (e) { return []; }
  }

  /* Sends the waiting changes. */
  var sending = null, timer = 0, inFlight = [];
  function flush(keepalive) {
    if (!me) return Promise.resolve();
    if (sending) return sending.then(function () { return flush(keepalive); });
    var user = me, keys = pending(user);
    if (!keys.length) return Promise.resolve();
    var set = {}, remove = [], pre = prefix(user);
    keys.forEach(function (k) {
      var raw = getRaw(pre + k);
      if (raw === null) { remove.push(k); return; }
      try { set[k] = JSON.parse(raw); } catch (e) { /* left out */ }
    });
    dropRaw(pre + '__pending');
    inFlight = keys;
    sending = call('POST', 'progress', { set: set, remove: remove }, keepalive).then(function (r) {
      if (r.status === 401) { keys.forEach(requeue); return gone(); }
      if (r.status !== 200) { keys.forEach(requeue); return; }
      // Changes the server refused (such as lowering stars without permission) are put back.
      var fix = r.data.fix || {};
      Object.keys(fix).forEach(function (k) {
        if (fix[k] === null) dropRaw(pre + k); else setRaw(pre + k, JSON.stringify(fix[k]));
      });
      if (Object.keys(fix).length) document.dispatchEvent(new CustomEvent('mg-synced'));
    }, function () { keys.forEach(requeue); }).then(function () { sending = null; inFlight = []; }, function () { sending = null; inFlight = []; });
    return sending;
    function requeue(k) {
      var list = pending(user);
      if (list.indexOf(k) < 0) { list.push(k); setRaw(pre + '__pending', JSON.stringify(list)); }
    }
  }
  function soon() { clearTimeout(timer); timer = setTimeout(flush, 700); }

  /* Logged out on the server (or the account changed): back to the login page. */
  function toLogin() {
    if (onLogin) return;
    var here = location.pathname + location.search + location.hash;
    location.replace(new URL('login.html?next=' + encodeURIComponent(here), SITE).href);
  }
  function gone() {
    dropRaw('mg.account');
    me = null;
    toLogin();
  }

  /* Logs in: saves the player and their progress on this device. */
  function login(username, password) {
    return call('POST', 'login', { username: username, password: password }).then(function (r) {
      if (r.status !== 200) return { ok: false, status: r.status, error: r.data.error || 'Could not log in.' };
      var user = r.data.user;
      setRaw('mg.server', 'true');
      return call('GET', 'progress').then(function (p) {
        if (p.status === 200) putProgress(user, p.data.data || {});
        setRaw('mg.account', JSON.stringify(user));
        return { ok: true, user: user };
      });
    });
  }

  /* Logs out: this device forgets the player and their progress (it stays on the server). */
  function logout() {
    var user = me;
    return flush().then(function () { return call('POST', 'logout', {}); }).catch(function () { /* offline */ }).then(function () {
      if (user) localKeys(user).forEach(function (k) { dropRaw(prefix(user) + k); });
      dropRaw('mg.account');
      me = null;
      location.replace(new URL('login.html', SITE).href);
    });
  }

  MG.account = {
    user: function () { return me; },
    soon: soon,
    flush: flush,
    login: login,
    logout: logout,
    call: call,
    site: SITE
  };

  /* When the page opens: who is logged in? */
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  // Shows the page again once, never in a loop.
  function reload() {
    var last = 0;
    try { last = Number(sessionStorage.getItem('mg.reloaded')) || 0; sessionStorage.setItem('mg.reloaded', String(Date.now())); } catch (e) { /* blocked */ }
    if (Date.now() - last > 10000) location.reload();
  }
  call('GET', 'me').then(function (r) {
    if (r.status === 401) {
      // This is the game server, and nobody is logged in.
      setRaw('mg.server', 'true');
      if (me) return gone();
      return toLogin();
    }
    if (r.status !== 200 || !r.data.user) return; // no server: a copy of the site
    setRaw('mg.server', 'true');
    var user = r.data.user;
    if (!me || me.id !== user.id) {
      // Logged in on the server as someone else than this device remembers.
      setRaw('mg.account', JSON.stringify(user));
      if (!onLogin) reload();
      return;
    }
    if (!same(me, user)) {
      // The admin changed this player's games, age group or reset: show the page again with them.
      setRaw('mg.account', JSON.stringify(user));
      reload();
      return;
    }
    return flush().then(function () { return call('GET', 'progress'); }).then(function (p) {
      if (p.status === 200 && putProgress(user, p.data.data || {})) document.dispatchEvent(new CustomEvent('mg-synced'));
    });
  }, function () {
    // Offline, or opened as a file. A player remembered on this device keeps playing offline;
    // on the game server, nobody plays without logging in.
    if (!me && getRaw('mg.server') === 'true' && location.protocol !== 'file:') toLogin();
  });

  // Changes made just before leaving the page are still sent.
  window.addEventListener('pagehide', function () { if (me && pending(me).length) flush(true); });
  window.addEventListener('online', function () { flush(); });
})();
