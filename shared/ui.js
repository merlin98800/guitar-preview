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
    // Children may be nodes, text, or arrays of them.
    (function add(list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (Array.isArray(c)) add(c);
        else if (c !== null && c !== undefined) node.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
      }
    })(Array.prototype.slice.call(arguments, 2));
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

  /* ---------- Drawn cartoon faces ----------
     One friendly style everywhere a thing has a face (balloons, chords): dark shiny eyes,
     pink cheeks and a soft mouth. faceArt gives SVG shapes in a box from -50 to 50, to put
     inside any SVG; faceSvg gives a whole <svg>. Moods: happy, sad, sleepy. ink: the colour
     of the eyes and mouth (light on dark things). */
  MG.faceArt = function (mood, ink) {
    ink = ink || '#3a1240';
    function eye(x) {
      return '<ellipse cx="' + x + '" cy="-4" rx="8" ry="10" fill="' + ink + '"/>' +
        '<circle cx="' + (x + 3) + '" cy="-8" r="3.4" fill="#fff"/><circle cx="' + (x - 3) + '" cy="1" r="1.6" fill="#fff"/>';
    }
    var cheeks = '<ellipse cx="-30" cy="12" rx="9" ry="5.5" fill="#ff6f9c" opacity=".55"/><ellipse cx="30" cy="12" rx="9" ry="5.5" fill="#ff6f9c" opacity=".55"/>';
    var line = 'fill="none" stroke="' + ink + '" stroke-width="5" stroke-linecap="round"';
    if (mood === 'sleepy') {
      return '<path d="M-27 -2 Q-18 7 -9 -2 M9 -2 Q18 7 27 -2" ' + line + '/>' + cheeks +
        '<ellipse cx="0" cy="17" rx="5" ry="6" fill="' + ink + '"/>';
    }
    if (mood === 'sad') {
      return eye(-18) + eye(18) + '<path d="M-26 -20 Q-19 -24 -11 -19 M11 -19 Q19 -24 26 -20" ' + line + ' stroke-width="4"/>' + cheeks +
        '<path d="M-9 21 Q0 13 9 21" ' + line + '/>';
    }
    return eye(-18) + eye(18) + cheeks +
      '<path d="M-12 10 Q0 27 12 10 Z" fill="' + ink + '" stroke="' + ink + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M-6 19 Q0 15 6 19 Q0 23 -6 19 Z" fill="#ff6f9c"/>';
  };
  MG.faceSvg = function (mood, ink) {
    return '<svg class="drawn-face" viewBox="-40 -36 80 80" aria-hidden="true" focusable="false">' + MG.faceArt(mood, ink) + '</svg>';
  };
  /* The same face as an element, for MG.el. */
  MG.face = function (mood, ink) {
    var s = document.createElement('span');
    s.className = 'drawn-face-box';
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = MG.faceSvg(mood, ink);
    return s;
  };

  /* ---------- Read aloud ---------- */
  /* Young players may not read yet, so tutorials, results and the message line can be spoken.
     Browsers only speak after the player has tapped the page; before that, nothing happens.
     Devices have several voices, and most sound like a machine. The most natural one is
     chosen: Edge's "Natural" voices, Google's voices in Chrome, Apple's Enhanced and Premium
     voices. A grown-up can choose another one in the grown-ups corner. */
  var talk = window.speechSynthesis, voiceOn = true, theVoice = null, voiceList = [];
  function voiceScore(v) {
    var n = v.name, score = 0;
    if (/Natural|Neural|Online/i.test(n)) score += 100;
    if (/Premium|Enhanced|Siri/i.test(n)) score += 80;
    if (/Google/i.test(n)) score += 60;
    if (/Jenny|Aria|Ava|Emma|Sonia|Libby|Samantha|Karen|Moira|Serena|Allison|Susan|Female/i.test(n)) score += 20;
    if (/^en[-_](US|GB)/i.test(v.lang)) score += 10;
    if (v.localService === false) score += 5;
    // Old voices that sound robotic
    if (/compact|eSpeak|Zira|David|Mark|Hazel|George|Fred|Albert|Bad News|Bells|Boing|Bubbles|Cellos|Whisper|Zarvox|Trinoids|Wobble|Jester|Organ|Superstar|Ralph|Junior/i.test(n)) score -= 60;
    return score;
  }
  function findVoice() {
    voiceList = talk.getVoices().filter(function (v) { return /^en/i.test(v.lang); })
      .sort(function (a, b) { return voiceScore(b) - voiceScore(a); });
    var wanted = MG.store ? MG.store.get('voiceName', '') : '';
    theVoice = voiceList.filter(function (v) { return v.name === wanted; })[0] || voiceList[0] || null;
  }
  if (talk) {
    findVoice();
    if (talk.addEventListener) talk.addEventListener('voiceschanged', findVoice);
  }
  /* Words as a person would say them: no emoji or symbols, "3/10" as "3 of 10". */
  function spoken(text) {
    return String(text)
      .replace(/(\d+)\s*\/\s*(\d+)/g, '$1 of $2')
      .replace(/→/g, ' to ').replace(/×\s*(\d)/g, 'times $1')
      .replace(/♯/g, ' sharp').replace(/♭/g, ' flat')
      .replace(/[★☆⬆⬇➡▶🔊🔈♪♫✓✕‹›]/g, '')
      .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')
      .replace(/\s+/g, ' ').trim();
  }
  /* ---------- The recorded voice ---------- */
  /* The sentences the games say are also saved as sound files, read by a natural voice
     (voice/clips/<key>.mp3, listed in voice/clips.json, made by tools/voice/make-voice.py).
     A message is played from those files when every sentence in it has one; otherwise
     (a song name the player typed, for example) the device's own voice reads it.
     The files are saved for offline play the first time they are heard. */
  var CLIPS = 'voice/clips/', PAUSE = 220;
  var RESULT_CHEERS = ['Good try! Let’s play again.', 'You got one star! Well done.', 'Two stars! Great job!', 'Three stars! Amazing!'];
  var clipBase = document.currentScript ? document.currentScript.src.replace(/shared\/ui\.js.*$/, '') : '';
  var clipKeys = null, player = null, playing = 0, lastWay = '';
  /* The file name for a sentence: its words in lower case, then a short hash.
     tools/voice/make-voice.py makes exactly the same names. */
  function clipKey(sentence) {
    var words = sentence.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();
    var h = 0x811c9dc5;
    for (var i = 0; i < words.length; i++) { h ^= words.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return words ? ('00000000' + h.toString(16)).slice(-8) : '';
  }
  function sentences(text) {
    return (spoken(text).match(/[^.!?…]+[.!?…]*/g) || []).map(function (s) { return s.trim(); })
      .filter(function (s) { return /[a-z0-9]/i.test(s); });
  }
  if (clipBase && window.fetch && window.Audio) {
    fetch(clipBase + 'voice/clips.json').then(function (r) { return r.ok ? r.json() : null; })
      .then(function (list) { if (list && list.length) { clipKeys = {}; list.forEach(function (k) { clipKeys[k] = true; }); } })
      .catch(function () { /* no recorded voice: the device reads */ });
    // Phones only play sound after a tap, so the player is made ready on the first one.
    var ready = function () {
      if (player) return;
      player = new window.Audio();
      player.preload = 'auto';
      // A tiny silent sound, so this player may speak later without another tap (iPhone, iPad).
      player.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
      var p = player.play();
      if (p && p.catch) p.catch(function () { /* allowed later */ });
    };
    ['pointerdown', 'keydown', 'touchend'].forEach(function (t) { window.addEventListener(t, ready, { capture: true, passive: true }); });
  }
  function recorded() { return !!clipKeys && !MG.store.get('voiceName', ''); }
  function playClips(keys) {
    var run = ++playing, at = 0;
    if (!player) player = new window.Audio();
    function next() {
      if (run !== playing || at >= keys.length) return;
      player.onended = function () { setTimeout(next, PAUSE); };
      player.onerror = function () { if (run === playing) { playing++; deviceSpeak(rest); } };
      var rest = keys.slice(at).map(function (k) { return k.text; }).join(' ');
      player.src = clipBase + CLIPS + keys[at++].key + '.mp3';
      var p = player.play();
      if (p && p.catch) p.catch(function () { /* blocked until the next tap */ });
    }
    next();
  }
  function stopClips() {
    playing++;
    if (player) try { player.pause(); } catch (e) { /* nothing playing */ }
  }
  function deviceSpeak(text) {
    if (!talk) return;
    try {
      talk.cancel();
      // One sentence at a time, with the small pause a person makes between them.
      // (Long sentences can also stop half way in some browsers.)
      sentences(text).forEach(function (part) {
        var u = new window.SpeechSynthesisUtterance(part);
        if (theVoice) u.voice = theVoice;
        u.lang = theVoice ? theVoice.lang : 'en-US';
        // Natural voices sound best at their own pitch; a little slower is easier for children.
        u.rate = theVoice && voiceScore(theVoice) >= 60 ? 0.95 : 0.9;
        u.pitch = 1;
        talk.speak(u);
      });
    } catch (e) { /* no voice on this device */ }
  }

  MG.voice = {
    can: function () { return !!talk || !!clipKeys; },
    on: function () { return MG.voice.can() && voiceOn; },
    set: function (on) {
      voiceOn = !!on;
      MG.store.set('voice', voiceOn);
      if (!voiceOn) MG.voice.stop();
    },
    /* The English voices on this device, the most natural first. */
    list: function () { return voiceList.slice(); },
    /* '' means the recorded voice (when there is one). */
    name: function () { return recorded() ? '' : theVoice ? theVoice.name : ''; },
    recorded: function () { return !!clipKeys; },
    /* How the last message was read: 'recorded' or 'device' (for the tests). */
    way: function () { return lastWay; },
    cheers: RESULT_CHEERS,
    choose: function (name) {
      MG.store.set('voiceName', name);
      findVoice();
    },
    /* The sound file name for one sentence (used by the tests and the voice maker). */
    key: function (sentence) { return clipKey(spoken(sentence)); },
    sentences: sentences,
    speak: function (text) {
      if (!MG.voice.on() || !text) return;
      MG.voice.stop();
      var keys = sentences(text).map(function (s) { return { text: s, key: clipKey(s) }; });
      if (!keys.length) return;
      if (MG.voice.has(text)) { lastWay = 'recorded'; playClips(keys); }
      else { lastWay = 'device'; deviceSpeak(text); }
    },
    /* True when the recorded voice can say all of this. */
    has: function (text) {
      var s = sentences(text);
      return recorded() && s.length > 0 && s.every(function (x) { return clipKeys[clipKey(x)]; });
    },
    /* Reads a result. A title full of numbers ("You popped 17 of 24") has no recording,
       so the recorded voice cheers for the stars instead; the title is still on the screen. */
    result: function (title, stars, up) {
      if (!recorded()) { MG.voice.speak(title + (up ? '. ' + up : '')); return; }
      // Only the storyteller reads a result: a part without a recording is left out, never
      // read by the device's robot voice.
      var say = MG.voice.has(title) ? title : RESULT_CHEERS[Math.max(0, Math.min(3, stars || 0))];
      MG.voice.speak(say + (up && MG.voice.has(up) ? '. ' + up : ''));
    },
    stop: function () {
      stopClips();
      if (talk) try { talk.cancel(); } catch (e) { /* nothing to stop */ }
    }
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

  /* ---------- The player who is logged in ---------- */
  /* On the game server everyone logs in (see shared/account.js). The player is remembered on this
     device, so the games also work offline. Each player's stars and settings are kept apart:
     "mg.u7.stars.frog.leaps" for player 7. Without the server (a copy of the site), there are no
     accounts and everything is saved as before: "mg.stars.frog.leaps". */
  var account = null;
  try { account = JSON.parse(localStorage.getItem('mg.account') || 'null'); } catch (e) { account = null; }
  if (account && typeof account.id !== 'number') account = null;
  MG.user = account;
  // Kept for everyone on this device, not for one player.
  var SHARED = { account: true, server: true };
  // Kept for this player on this device only: they depend on the device, not the player.
  var DEVICE = { voiceName: true, tapOffset: true, __pending: true };
  function fullKey(key) { return 'mg.' + (account && !SHARED[key] ? 'u' + account.id + '.' : '') + key; }
  MG.store_prefix = account ? 'mg.u' + account.id + '.' : 'mg.';
  MG.store_device = DEVICE;

  /* A change waits in a list until the server has it, so nothing is lost offline. */
  function markChanged(key) {
    if (!account || SHARED[key] || DEVICE[key]) return;
    try {
      var name = fullKey('__pending'), list = JSON.parse(localStorage.getItem(name) || '[]');
      if (list.indexOf(key) < 0) { list.push(key); localStorage.setItem(name, JSON.stringify(list)); }
    } catch (e) { /* the list will be rebuilt at the next login */ }
    if (MG.account && MG.account.soon) MG.account.soon();
  }

  /* localStorage can be blocked or full; callers check the result of set. */
  MG.store = {
    get: function (key, fallback) {
      try {
        var v = localStorage.getItem(fullKey(key));
        return v === null ? fallback : JSON.parse(v);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try {
        localStorage.setItem(fullKey(key), JSON.stringify(value));
        markChanged(key);
        return true;
      } catch (e) { return false; }
    }
  };

  /* The age group sets the look, the levels and the course: kids (5 to 9), teens (10 to 15)
     or adults (16 and over). On the game server the admin chooses it for each player. Without
     the server (a copy of the site), the main page asks once who is playing, and it can be
     changed at the bottom of the main page. */
  var AGE_IDS = /^(kids|teens|adults)$/;
  var guestAge = account ? '' : MG.store.get('age', '');
  MG.age = account && AGE_IDS.test(account.age) ? account.age : AGE_IDS.test(guestAge) ? guestAge : 'kids';
  MG.ageChosen = !!account || AGE_IDS.test(guestAge);
  MG.setAge = function (id) {
    if (account || !AGE_IDS.test(id)) return false;
    MG.store.set('age', id);
    return true;
  };
  /* A player who may not reset sees no reset buttons. */
  (function () {
    var root = document.documentElement;
    root.classList.add('age-' + MG.age);
    // Settings from the grown-ups corner: plainer letters, and colours for colour-blind players.
    root.classList.toggle('read-easy', MG.store.get('readEasy', false) === true);
    root.classList.toggle('cb-safe', MG.store.get('cbSafe', false) === true);
    if (account && !account.canReset) root.classList.add('no-reset');
    if (account) root.classList.add('signed-in');
  })();

  /* Free play pages the admin has not opened for this player go back to the main page. */
  (function () {
    if (!account || !account.games) return;
    var free = { 'strum/index.html': 'play-guitar', 'strum/': 'play-guitar', 'piano/index.html': 'play-piano', 'piano/': 'play-piano', 'painter/studio.html': 'painter' };
    var page = location.pathname.replace(/^.*\/music-games\//, '');
    if (free[page] && account.games.indexOf(free[page]) < 0) location.replace('../index.html#not-open');
  })();

  // The login, saving to the server and logging out (only on the game server).
  (function () {
    var me = document.currentScript && document.currentScript.src;
    if (!me || !/\/shared\/ui\.js/.test(me)) return;
    var tag = document.createElement('script');
    tag.src = me.replace(/ui\.js(\?.*)?$/, 'account.js');
    tag.async = true;
    document.head.appendChild(tag);
  })();
  // Children hear the words read aloud; teens and adults read them, unless they turn the voice on.
  voiceOn = MG.store.get('voice', MG.age === 'kids') !== false;
  if (talk) findVoice(); // now the saved choice of voice can be read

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

  /* Reset the game: start this level again or from Level 1, from any moment of a game.
     Stars and open levels are never touched. o: { level(), first() or null, cancel(), cancelText } */
  MG.resetMenu = function (o) {
    var el = MG.el, box = document.getElementById('reset-box');
    if (!box) {
      box = el('dialog', { id: 'reset-box', class: 'reset-box', 'aria-labelledby': 'reset-title' });
      document.body.appendChild(box);
    }
    function done(fn) { return function () { box.close(); if (fn) fn(); }; }
    box.oncancel = function (e) { e.preventDefault(); done(o.cancel)(); };
    box.replaceChildren(
      el('h2', { id: 'reset-title' }, '↺ Reset the game?'),
      el('p', {}, 'Start again from the beginning. Your stars stay, and every level you have finished stays open.'),
      el('div', { class: 'reset-row' },
        el('button', { type: 'button', class: 'btn primary', id: 'reset-level', onclick: done(o.level) }, '↺ Restart this level'),
        o.first ? el('button', { type: 'button', class: 'btn', id: 'reset-first', onclick: done(o.first) }, '⏮ Start from Level 1') : null,
        el('button', { type: 'button', class: 'btn small', id: 'reset-cancel', onclick: done(o.cancel) }, o.cancelText || 'Keep playing')));
    box.showModal();
    MG.$('#reset-level', box).focus();
  };
})();
