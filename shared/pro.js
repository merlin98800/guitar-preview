/* Shared parts of the teen and adult games: answer buttons and a round-by-round quiz.

   MG.pro.quiz(o) runs a game of rounds on MG.arcade:
     o.id, o.levels: [{ id, name, about }]
     o.rounds(levelId): how many rounds
     o.make(levelId, n): a new round object
     o.show(round, levelId): draws the round (and plays its sound)
     o.listen: true when each round starts with a sound to hear before answering
     o.tip(levelId, stars): the line under the result
     o.start(levelId), o.stop(): optional
   A game calls quiz.done(good, heardText, replay) once a round is answered. */
(function () {
  'use strict';
  var MG = window.MG, el = MG.el, A = MG.audio, $ = MG.$;

  function stars(slips, total) {
    if (MG.arcade.gentle()) return MG.arcade.gentleStars(slips);
    var r = (total - slips) / total;
    return r >= 0.95 ? 3 : r >= 0.8 ? 2 : r >= 0.55 ? 1 : 0;
  }
  /* Answer buttons: items [{ id, title, sub, icon }]. */
  function picks(box, items, onPick, cls) {
    box.className = 'answer-row pro-picks' + (items.length > 3 ? ' has-many' : '') + (cls ? ' ' + cls : '');
    box.replaceChildren.apply(box, items.map(function (it) {
      return el('button', { type: 'button', class: 'pick', 'data-answer': String(it.id), onclick: function () { onPick(it.id); } },
        it.icon ? el('span', { class: 'big-emoji', 'aria-hidden': 'true' }, it.icon) : null, el('b', {}, it.title), it.sub ? el('small', {}, it.sub) : null);
    }));
  }
  /* Closes the buttons and marks the right one (and the wrong choice). */
  function reveal(box, right, chosen) {
    box.querySelectorAll('.pick').forEach(function (b) {
      b.disabled = true;
      if (b.dataset.answer === String(right)) b.classList.add('is-right');
      else if (b.dataset.answer === String(chosen)) b.classList.add('is-wrong');
    });
  }

  function quiz(o) {
    var level = null, played = 0, slips = 0, total = 0, round = null;
    function stats() {
      MG.arcade.stats({ Round: Math.min(played + 1, total) + '/' + total, Oops: slips });
      MG.arcade.progress(played, total, 'Round ' + Math.min(played + 1, total) + ' of ' + total);
    }
    function newRound() {
      round = o.make(level.id, played);
      stats();
      if (o.listen) MG.arcade.wait();
      o.show(round, level.id);
    }
    function next() {
      if (played >= total) {
        var s = stars(slips, total);
        round = null;
        MG.arcade.finish({ stars: s, title: (total - slips) + ' of ' + total + ' right', text: o.tip(level.id, s) });
      } else newRound();
    }
    var api = {
      round: function () { return round; },
      level: function () { return level ? level.id : null; },
      /* The round is answered: good or not, what it was, and how to hear it again. */
      done: function (good, text, replay, wait) {
        var r = round;
        if (!r || r.done) return;
        r.done = true;
        played++;
        if (!good) slips++;
        A.feedback(good);
        MG.arcade.heard(text, good, replay);
        stats();
        MG.arcade.later(function () { if (round === r) next(); }, wait || (good ? 2300 : 4200));
      }
    };
    MG.arcade.init({
      id: o.id,
      levels: o.levels.filter(function (l) { return MG.difficulty.tierOf(o.id, l.id); }),
      extra: o.extra,
      start: function (which) {
        level = which;
        played = slips = 0;
        round = null;
        total = o.rounds(which.id);
        if (o.start) o.start(which.id);
        newRound();
      },
      stop: function () { round = null; if (o.stop) o.stop(); A.stopAll(); }
    });
    return api;
  }

  /* Plays a function once the sound is unlocked (from a tap or the start of a round). */
  function withSound(fn) { A.unlock().then(fn).catch(function () {}); }

  /* The question line under the status bar: hidden while the status bar says the same words. */
  function twins() {
    var fb = document.getElementById('feedback'), ask = document.getElementById('ask');
    if (!fb || !ask || ask.closest('.case-card')) return;
    var same = function () { ask.classList.toggle('is-twin', !!ask.textContent.trim() && ask.textContent.trim() === fb.textContent.trim()); };
    new MutationObserver(same).observe(fb, { childList: true, characterData: true, subtree: true });
    new MutationObserver(same).observe(ask, { childList: true, characterData: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', twins); else twins();

  MG.pro = { stars: stars, picks: picks, reveal: reveal, quiz: quiz, withSound: withSound };
})();
