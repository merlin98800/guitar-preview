/* Small helpers used by every game. */
(function () {
  'use strict';
  var MG = (window.MG = window.MG || {});

  MG.$ = function (sel, root) { return (root || document).querySelector(sel); };

  /* el('button', { class: 'btn', onclick: fn }, 'text', childNode)
     Text is always inserted as text, never as HTML. */
  MG.el = function (tag, attrs) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c !== null && c !== undefined) {
        node.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
      }
    }
    return node;
  };

  MG.shuffle = function (list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };

  MG.pick = function (list) { return list[Math.floor(Math.random() * list.length)]; };

  /* ---------- Read aloud ---------- */
  /* Young players may not read yet, so tutorials, results and the message line can be spoken.
     Browsers only speak after the player has tapped the page; before that, nothing happens. */
  var talk = window.speechSynthesis, voiceOn = true, theVoice = null;
  function findVoice() {
    var list = talk.getVoices().filter(function (v) { return /^en/i.test(v.lang); });
    var liked = /Samantha|Aria|Jenny|Zira|Google US English|Karen|Moira|Female/i;
    theVoice = list.filter(function (v) { return liked.test(v.name); })[0] || list[0] || null;
  }
  if (talk) {
    findVoice();
    if (talk.addEventListener) talk.addEventListener('voiceschanged', findVoice);
  }
  MG.voice = {
    can: function () { return !!talk; },
    on: function () { return !!talk && voiceOn; },
    set: function (on) {
      voiceOn = !!on;
      MG.store.set('voice', voiceOn);
      if (!voiceOn) MG.voice.stop();
    },
    speak: function (text) {
      if (!MG.voice.on() || !text) return;
      try {
        talk.cancel();
        var u = new window.SpeechSynthesisUtterance(String(text).replace(/[★⬆⬇➡▶🔊]/g, ''));
        if (theVoice) u.voice = theVoice;
        u.lang = theVoice ? theVoice.lang : 'en-US';
        u.rate = 0.92;
        u.pitch = 1.1;
        talk.speak(u);
      } catch (e) { /* no voice on this device */ }
    },
    stop: function () { if (talk) try { talk.cancel(); } catch (e) { /* nothing to stop */ } }
  };

  /* ---------- The message line ---------- */
  /* Right answers in a row. Every few, a cheer appears and the phone buzzes. */
  var streak = 0, CHEERS = { 3: '3 in a row!', 5: '5 in a row! Super!', 8: '8 in a row! Wow!', 12: '12 in a row! Amazing!' };
  function buzz(pattern) {
    // Phones only buzz after the player has tapped the page.
    var tapped = !navigator.userActivation || navigator.userActivation.hasBeenActive;
    if (MG.store.get('vibrate', true) === false) return;
    try { if (navigator.vibrate && tapped) navigator.vibrate(pattern); } catch (e) { /* not on this device */ }
  }
  function cheer(text, box) {
    var old = MG.$('.cheer');
    if (old) old.remove();
    var c = MG.el('div', { class: 'cheer', 'aria-hidden': 'true' }, '🔥 ' + text);
    document.body.appendChild(c);
    setTimeout(function () { c.remove(); }, 1600);
    if (MG.fx) MG.fx.burst(box, '#ffcf33', 26);
    buzz([20, 40, 20, 40, 30]);
  }
  MG.streak = {
    reset: function () { streak = 0; },
    count: function () { return streak; }
  };

  /* kind: 'good' | 'bad' | '' */
  MG.say = function (text, kind) {
    var box = MG.$('#feedback');
    box.textContent = text;
    // Start the bounce or wobble again, even when the last message was the same kind.
    box.className = 'feedback';
    if (kind) { void box.offsetWidth; box.classList.add('is-' + kind); }
    if (MG.voice.can()) {
      box.classList.add('can-speak');
      if (!box.hasAttribute('data-speak')) {
        box.setAttribute('data-speak', '');
        box.setAttribute('title', 'Tap to hear it');
        box.addEventListener('click', function () { MG.voice.speak(box.textContent); });
      }
    }
    if (kind === 'good') {
      streak++;
      buzz(12);
      if (CHEERS[streak] || (streak > 12 && streak % 5 === 0)) cheer(CHEERS[streak] || streak + ' in a row!', box);
    } else if (kind === 'bad') {
      streak = 0;
      buzz(35);
    }
  };

  /* localStorage can be blocked or full; callers check the result of set. */
  MG.store = {
    get: function (key, fallback) {
      try {
        var v = localStorage.getItem('mg.' + key);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try {
        localStorage.setItem('mg.' + key, JSON.stringify(value));
        return true;
      } catch (e) { return false; }
    }
  };
  voiceOn = MG.store.get('voice', true) !== false;

  /* Timers that can be paused while the menu is open. */
  MG.makeTimers = function () {
    var list = [], paused = false;
    function run(t) {
      t.began = performance.now();
      t.id = setTimeout(function () {
        list.splice(list.indexOf(t), 1);
        t.fn();
      }, t.left);
    }
    return {
      later: function (fn, ms) {
        var t = { fn: fn, left: ms, id: 0 };
        list.push(t);
        if (!paused) run(t);
      },
      clear: function () {
        list.forEach(function (t) { clearTimeout(t.id); });
        list = [];
      },
      pause: function () {
        if (paused) return;
        paused = true;
        list.forEach(function (t) {
          clearTimeout(t.id);
          t.left = Math.max(0, t.left - (performance.now() - t.began));
        });
      },
      resume: function () {
        if (!paused) return;
        paused = false;
        list.forEach(run);
      }
    };
  };

  /* ---------- Works offline, and installs like an app ---------- */
  var root = document.currentScript ? document.currentScript.src.replace(/shared\/ui\.js.*$/, '') : '';
  var installer = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    installer = e;
    document.dispatchEvent(new Event('mg-can-install'));
  });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && root) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register(root + 'sw.js').catch(function () { /* the games still work online */ });
    });
  }
  MG.app = {
    /* True when opened from the home screen icon. */
    installed: function () {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    },
    canInstall: function () { return !!installer; },
    install: function () {
      if (!installer) return Promise.resolve(false);
      var e = installer;
      installer = null;
      e.prompt();
      return e.userChoice.then(function (c) { return c.outcome === 'accepted'; }).catch(function () { return false; });
    },
    /* How many files are saved for offline use (0 when none, or not supported). */
    saved: function () {
      if (!('serviceWorker' in navigator)) return Promise.resolve(0);
      return navigator.serviceWorker.getRegistration(root + 'sw.js').then(function (reg) {
        var w = reg && (reg.active || reg.waiting || reg.installing);
        if (!w) return 0;
        return new Promise(function (resolve) {
          var ch = new MessageChannel();
          ch.port1.onmessage = function (e) { resolve(e.data.saved || 0); };
          w.postMessage({ ask: 'saved' }, [ch.port2]);
          setTimeout(function () { resolve(0); }, 3000);
        });
      }).catch(function () { return 0; });
    }
  };

  /* Calls fn when the element's width (not height) changes. */
  MG.onWidthChange = function (node, fn) {
    var last = node.clientWidth;
    var timer = null;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (node.clientWidth !== last) { last = node.clientWidth; fn(); }
      }, 150);
    });
  };
})();
