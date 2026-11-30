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

  /* kind: 'good' | 'bad' | '' */
  MG.say = function (text, kind) {
    var box = MG.$('#feedback');
    box.textContent = text;
    box.className = 'feedback' + (kind ? ' is-' + kind : '');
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
