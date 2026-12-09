/* Confetti and sparks, drawn on one canvas over the page (or inside an open dialog).
   Nothing is drawn for people who ask their device for less motion. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Effects ---------- */
  var COLORS = ['#ff7a59', '#ffc46b', '#ff5fa2', '#b388ff', '#6ff0c0', '#74c7ff'];
  var canvas = null, pen = null, bits = [], last = 0;

  function drawFx(now) {
    var dt = Math.min(0.04, (now - last) / 1000);
    last = now;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    bits = bits.filter(function (b) {
      b.life -= dt;
      if (b.life <= 0) return false;
      b.vy += b.gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.spin * dt;
      pen.save();
      pen.translate(b.x, b.y);
      pen.rotate(b.angle);
      pen.globalAlpha = Math.min(1, b.life * 2);
      pen.fillStyle = b.color;
      pen.beginPath();
      if (b.pick) { // confetti shaped like guitar picks
        pen.scale(1, Math.cos(b.angle * 2));
        pen.moveTo(0, b.size);
        pen.quadraticCurveTo(-b.size * 1.2, -b.size * 0.6, -b.size * 0.6, -b.size * 0.8);
        pen.quadraticCurveTo(0, -b.size * 1.1, b.size * 0.6, -b.size * 0.8);
        pen.quadraticCurveTo(b.size * 1.2, -b.size * 0.6, 0, b.size);
      } else pen.arc(0, 0, b.size * Math.min(1, b.life * 2), 0, 7);
      pen.fill();
      pen.restore();
      return true;
    });
    if (bits.length) requestAnimationFrame(drawFx);
  }

  function addBits(list) {
    if (calm) return;
    if (!canvas) {
      canvas = el('canvas', { class: 'fx', 'aria-hidden': 'true' });
      pen = canvas.getContext('2d');
    }
    // An open dialog covers the page, so draw inside it.
    var host = $('dialog[open]') || document.body;
    if (canvas.parentNode !== host) host.appendChild(canvas);
    if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    var idle = !bits.length;
    bits = bits.concat(list).slice(-400);
    if (idle) {
      last = performance.now();
      requestAnimationFrame(drawFx);
    }
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  MG.fx = {
    /* Sparks from the middle of an element. */
    burst: function (node, color, count) {
      var r = node.getBoundingClientRect(), list = [];
      for (var i = 0; i < (count || 22); i++) {
        var a = rand(0, 6.3), v = rand(60, 330);
        list.push({
          x: r.left + r.width / 2, y: r.top + r.height / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          gravity: 300, life: rand(0.4, 0.9), size: rand(2, 6), angle: 0, spin: 0, color: color || MG.pick(COLORS)
        });
      }
      addBits(list);
    },
    confetti: function () {
      var list = [];
      for (var i = 0; i < 130; i++) {
        var left = i % 2 === 0;
        list.push({
          x: left ? -10 : window.innerWidth + 10, y: window.innerHeight * rand(0.35, 0.75),
          vx: (left ? 1 : -1) * rand(0.1, 0.75) * window.innerWidth, vy: -rand(250, 900),
          gravity: 900, life: rand(1.6, 3), size: rand(6, 12), angle: rand(0, 6), spin: rand(-7, 7),
          color: MG.pick(COLORS), pick: true
        });
      }
      addBits(list);
    }
  };
})();
