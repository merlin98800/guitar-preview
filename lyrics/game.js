/* Fill in the Lyrics. Songs are saved on this device only. */
(function () {
  'use strict';
  var MG = window.MG, $ = MG.$, el = MG.el;
  var WORDS_PER_GAME = 8;
  /* How each level gives the word. choose: tap one of the word tiles (choices: how many;
     otherwise 2, then 3, then 4). hint: some letters are shown at the start (show: 1, or
     'half' of the word). type: the whole word from memory. words: words in one round. */
  var MODES = {
    choose: { mode: 'choose' },
    choose4: { mode: 'choose', choices: 4, words: 10 },
    half: { mode: 'hint', show: 'half' },
    hint: { mode: 'hint', show: 1 },
    type: { mode: 'type' },
    'type-all': { mode: 'type', words: 12 }
  };

  // Traditional songs, all in the public domain.
  var SAMPLES = [
    { id: 'sample', title: 'Twinkle, Twinkle, Little Star',
      text: 'Twinkle, twinkle, little star,\nHow I wonder what you are!\nUp above the world so high,\nLike a diamond in the sky.\n\nWhen the blazing sun is gone,\nWhen he nothing shines upon,\nThen you show your little light,\nTwinkle, twinkle, all the night.' },
    { id: 'sample-mary', title: 'Mary Had a Little Lamb',
      text: 'Mary had a little lamb,\nIts fleece was white as snow.\nAnd everywhere that Mary went,\nThe lamb was sure to go.\n\nIt followed her to school one day,\nWhich was against the rule.\nIt made the children laugh and play\nTo see a lamb at school.' },
    { id: 'sample-sheep', title: 'Baa, Baa, Black Sheep',
      text: 'Baa, baa, black sheep,\nHave you any wool?\nYes sir, yes sir,\nThree bags full.\n\nOne for the master,\nOne for the dame,\nAnd one for the little boy\nWho lives down the lane.' },
    { id: 'sample-bridge', title: 'London Bridge Is Falling Down',
      text: 'London Bridge is falling down,\nFalling down, falling down.\nLondon Bridge is falling down,\nMy fair lady.' },
    { id: 'sample-row', title: 'Row, Row, Row Your Boat',
      text: 'Row, row, row your boat,\nGently down the stream.\nMerrily, merrily, merrily, merrily,\nLife is but a dream.' },
    { id: 'sample-jacques', title: 'Frère Jacques (French)',
      text: 'Frère Jacques, frère Jacques,\nDormez-vous ? Dormez-vous ?\nSonnez les matines ! Sonnez les matines !\nDing, dang, dong. Ding, dang, dong.' }
  ];

  /* Finds each word with its place in the text. Surrounding punctuation stays
     outside the word; apostrophes and hyphens inside it are kept. */
  function findWords(text) {
    var re = /[\p{L}\p{N}][\p{L}\p{M}\p{N}]*(?:['’\-][\p{L}\p{N}][\p{L}\p{M}\p{N}]*)*/gu;
    var words = [], m;
    while ((m = re.exec(text))) words.push({ text: m[0], start: m.index, end: m.index + m[0].length });
    return words;
  }

  function normalise(s) {
    return s.normalize('NFC').toLowerCase().replace(/[‘’]/g, "'")
      .replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '');
  }

  function sections(text) {
    return text.replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/)
      .map(function (s) { return s.replace(/^\n+|\s+$/g, ''); })
      .filter(function (s) { return findWords(s).length; });
  }

  /* Moves through the song from start to end: splits it into total parts and picks a
     random word from part n (from 0), different from the last word if it can. */
  function pickWord(words, n, total, lastText) {
    var part = [];
    for (var i = Math.floor(n * words.length / total); i < Math.floor((n + 1) * words.length / total); i++) part.push(i);
    var best = part.filter(function (k) { return normalise(words[k].text) !== lastText; });
    return MG.pick(best.length ? best : part);
  }

  /* Two choices at the start of the song, then three, then four. */
  function choiceCount(n, total) { return 2 + Math.floor(3 * n / total); }

  /* Different words: the answer, others from the song, then common words. */
  function makeChoices(words, answer, size) {
    var spare = /\p{Script=Arabic}/u.test(answer) ? ['قلب', 'نجم', 'بحر', 'ليل'] : ['music', 'river', 'heart', 'moon'];
    var seen = [normalise(answer)], out = [answer];
    MG.shuffle(words.map(function (w) { return w.text; })).concat(spare).forEach(function (w) {
      if (out.length < size && seen.indexOf(normalise(w)) < 0) { seen.push(normalise(w)); out.push(w); }
    });
    return MG.shuffle(out);
  }

  /* Shows the first letters only: "st__" */
  function hintText(word, shown) {
    var letters = word.normalize('NFC').match(/.\p{M}*/gu) || [];
    return letters.map(function (c, i) { return i < shown || /['’\-]/.test(c) ? c : '_'; }).join(' ');
  }

  function starsFor(points, total) {
    var share = points / total;
    return share >= 0.9 ? 3 : share >= 0.65 ? 2 : share >= 0.35 ? 1 : 0;
  }

  MG.lyrics = {
    findWords: findWords, normalise: normalise, sections: sections, pickWord: pickWord,
    makeChoices: makeChoices, choiceCount: choiceCount, hintText: hintText, starsFor: starsFor
  };

  var songs = MG.store.get('songs', []);
  if (!Array.isArray(songs)) songs = [];
  var opts = MODES.choose, mode = 'choose', text = '', words = [], current = -1, done = false;
  var total = WORDS_PER_GAME, count = 0, points = 0, worth = 2, shown = 0;
  var editing = null, confirmDelete = false;

  function allSongs() { return songs.concat(SAMPLES); }
  function selected() {
    return allSongs().filter(function (s) { return s.id === $('#song').value; })[0] || SAMPLES[0];
  }

  /* ---------- Choosing a song ---------- */
  function fillSongs(id) {
    $('#song').replaceChildren.apply($('#song'), allSongs().map(function (s) {
      return el('option', { value: s.id }, s.title);
    }));
    if (id) $('#song').value = id;
    fillSections();
  }

  function fillSections() {
    var parts = sections(selected().text);
    var options = [el('option', { value: 'all' }, 'Whole song')];
    parts.forEach(function (p, i) {
      options.push(el('option', { value: i }, (i + 1) + ': ' + p.split('\n')[0].slice(0, 40)));
    });
    $('#section').replaceChildren.apply($('#section'), options);
    $('#section-field').hidden = parts.length < 2;
    $('#edit').disabled = $('#delete').disabled = SAMPLES.indexOf(selected()) >= 0;
    resetDelete();
  }

  /* ---------- Playing ---------- */
  function stats() {
    MG.arcade.stats({ Points: points });
    MG.arcade.progress(done ? count : count - 1, total, 'Word ' + count + ' of ' + total);
  }

  function start(level) {
    opts = MODES[level.id] || MODES.choose;
    mode = opts.mode;
    var parts = sections(selected().text);
    var choice = $('#section').value;
    text = choice === 'all' ? parts.join('\n\n') : parts[+choice];
    words = findWords(text);
    if (mode !== 'choose') {
      // A one-letter word would be given away by its first letter.
      var longer = words.filter(function (w) { return normalise(w.text).replace(/\p{M}/gu, '').length > 1; });
      if (longer.length) words = longer;
    }
    total = Math.min(opts.words || WORDS_PER_GAME, words.length);
    current = -1;
    count = points = 0;
    $('#song-title').textContent = selected().title;
    nextWord();
  }

  /* One paragraph per line. Only the line with the blank is bright. */
  function draw(reveal) {
    var w = words[current], at = 0;
    var blank = el('span', { class: 'blank' + (reveal ? ' is-filled' : '') });
    if (reveal) blank.textContent = w.text;
    else {
      if (mode === 'hint' || shown) blank.appendChild(el('span', { 'aria-hidden': 'true' }, hintText(w.text, shown)));
      blank.appendChild(el('span', { class: 'sr' }, 'missing word'));
    }
    $('#lyrics').replaceChildren.apply($('#lyrics'), text.split('\n').map(function (line) {
      var from = at, to = at + line.length;
      at = to + 1;
      if (w.start < from || w.end > to) return el('p', { dir: 'auto' }, line);
      return el('p', { dir: 'auto', class: 'is-now' }, text.slice(from, w.start), blank, text.slice(w.end, to));
    }));
    var box = $('#lyrics'), now = $('#lyrics .is-now');
    box.scrollTop = now.offsetTop - box.clientHeight / 2 + now.clientHeight / 2;
  }

  function nextWord() {
    if (count >= total) {
      MG.arcade.finish({
        stars: starsFor(points, total * 2), title: points + ' of ' + total * 2 + ' points',
        text: 'Earn 2 points for a correct first try, or 1 if you need a hint or another try.'
      });
      return;
    }
    var last = current >= 0 ? normalise(words[current].text) : '';
    current = pickWord(words, count, total, last);
    count++;
    done = false;
    worth = 2;
    shown = 0;
    if (mode === 'hint') {
      var size = (words[current].text.normalize('NFC').match(/.\p{M}*/gu) || []).length;
      shown = opts.show === 'half' ? Math.max(1, Math.min(size - 1, Math.ceil(size / 2))) : 1;
    }
    draw(false);
    $('#form').hidden = mode === 'choose';
    $('#tiles').hidden = mode !== 'choose';
    $('#tiles').replaceChildren.apply($('#tiles'), mode !== 'choose' ? [] : makeChoices(words, words[current].text, opts.choices || choiceCount(count - 1, total)).map(function (word) {
      var btn = el('button', { class: 'tile', type: 'button', dir: 'auto', onclick: function () { guess(word, btn); } }, word.toLocaleLowerCase());
      btn.word = word;
      return btn;
    }));
    $('#answer').value = '';
    $('#answer').disabled = $('#check').disabled = $('#reveal').disabled = false;
    $('#hint').hidden = mode === 'choose';
    $('#hint').disabled = false;
    $('#next').hidden = true;
    stats();
    MG.say(mode === 'choose' ? 'Which word is missing? Tap it.' : 'Type the missing word, then press Check.');
  }

  function finishWord(message, kind) {
    done = true;
    draw(true);
    $('#answer').disabled = $('#check').disabled = $('#reveal').disabled = $('#hint').disabled = true;
    Array.prototype.forEach.call($('#tiles').children, function (b) {
      b.disabled = true;
      if (b.word === words[current].text) b.classList.add('is-right');
    });
    $('#next').textContent = count < total ? 'Next Word' : 'See my stars';
    $('#next').hidden = false;
    $('#next').focus({ preventScroll: true });
    stats();
    MG.say(message, kind);
  }

  function guess(word, btn) {
    if (done) return;
    var entry = normalise(word);
    if (!entry) { MG.say('Type a word first.'); return; }
    var ok = entry === normalise(words[current].text);
    MG.audio.feedback(ok);
    if (ok) {
      points += worth;
      finishWord(worth === 2 ? 'Correct! 2 points.' : worth === 1 ? 'Correct! 1 point.' : 'Correct!', 'good');
      MG.fx.burst($('.blank'), '#ffc46b', 40);
      return;
    }
    worth = Math.max(0, worth - 1);
    if (btn) {
      btn.disabled = true;
      btn.classList.add('is-wrong');
      MG.say('Not that one. Read the whole line, then try again.', 'bad');
    } else {
      MG.say('Not quite. Try again, or use a hint.', 'bad');
      $('#answer').select();
    }
  }

  function hint() {
    if (done) return;
    var letters = (words[current].text.normalize('NFC').match(/.\p{M}*/gu) || []).length;
    worth = Math.min(worth, 1);
    shown = Math.min(shown + 1, letters);
    if (shown >= letters) worth = 0;
    draw(false);
    MG.say('Here is another letter.');
    $('#answer').focus();
  }

  /* ---------- Teacher setup ---------- */
  function openSetup(song) {
    editing = song;
    $('#title').value = song ? song.title : '';
    $('#text').value = song ? song.text : '';
    $('#setup-message').textContent = '';
    $('#setup').hidden = false;
    $('#title').focus();
  }

  function save(e) {
    e.preventDefault();
    var title = $('#title').value.trim();
    var body = $('#text').value.replace(/\r\n?/g, '\n');
    if (!title || findWords(body).length < 2) {
      $('#setup-message').textContent = 'Add a title and at least two words of lyrics.';
      return;
    }
    var song = { id: editing ? editing.id : 's' + Date.now(), title: title, text: body };
    var updated = songs.filter(function (s) { return s.id !== song.id; }).concat([song]);
    if (!MG.store.set('songs', updated)) {
      $('#setup-message').textContent = 'This browser could not save the song. Its storage may be full or blocked.';
      return;
    }
    songs = updated;
    $('#setup').hidden = true;
    fillSongs(song.id);
    $('#teacher-message').textContent = 'Saved “' + title + '”. It is now selected, so choose a level to play it.';
  }

  function resetDelete() {
    confirmDelete = false;
    $('#delete').textContent = 'Delete Song';
  }

  function remove() {
    if (!confirmDelete) {
      confirmDelete = true;
      $('#delete').textContent = 'Tap again to delete';
      return;
    }
    var title = selected().title;
    var updated = songs.filter(function (s) { return s.id !== selected().id; });
    if (!MG.store.set('songs', updated)) {
      $('#teacher-message').textContent = 'The song could not be deleted.';
      return;
    }
    songs = updated;
    $('#setup').hidden = true;
    fillSongs();
    $('#teacher-message').textContent = 'Deleted “' + title + '”.';
  }

  $('#song').addEventListener('change', function () { $('#teacher-message').textContent = ''; fillSections(); });
  $('#form').addEventListener('submit', function (e) { e.preventDefault(); guess($('#answer').value); });
  $('#reveal').addEventListener('click', function () {
    if (!done) finishWord('The word is “' + words[current].text + '”. You’ll get the next one!');
  });
  $('#hint').addEventListener('click', hint);
  $('#next').addEventListener('click', function () {
    if (!done) return;
    nextWord();
    if (mode !== 'choose' && !$('#result').open) $('#answer').focus();
  });
  $('#add').addEventListener('click', function () { openSetup(null); });
  $('#edit').addEventListener('click', function () { openSetup(selected()); });
  $('#delete').addEventListener('click', remove);
  $('#delete').addEventListener('blur', resetDelete);
  $('#cancel').addEventListener('click', function () { $('#setup').hidden = true; });
  $('#setup').addEventListener('submit', save);

  MG.arcade.init({
    id: 'lyrics',
    levels: [
      { id: 'choose', name: 'Pick the word', about: 'Tap the word that fits' },
      { id: 'choose4', name: 'Pick from four', about: 'Four words to choose from, and more blanks' },
      { id: 'half', name: 'Half the word', about: 'Half the letters are shown. Type the rest' },
      { id: 'hint', name: 'Type with help', about: 'The first letter is shown' },
      { id: 'type', name: 'From memory', about: 'Type the whole word yourself' },
      { id: 'type-all', name: 'Song master', about: 'Twelve words from memory. Do you know the whole song?' }
    ],
    extra: $('#song-picker'), after: $('#teacher'),
    start: start, stop: function () { MG.audio.stopAll(); }
  });
  fillSongs();
})();
