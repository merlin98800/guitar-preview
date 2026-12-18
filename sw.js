/* Lets the games work without the internet.
   When installed, it saves every game page with its scripts, styles and pictures. It finds them by
   reading the pages, so there is no list to keep up to date. Sounds and instrument pictures are
   saved the first time they are used.
   Online, the newest files always come from the website (and are saved again), so updates show at once.
   Offline, or when the website takes too long to answer, the saved copy is used. */
'use strict';

var CACHE = 'mg-offline-13';
var WAIT = 5000; // ms to wait for the website before using the saved copy (only when there is one)
var here = new URL('./', self.location.href).href;

function same(url) { return url.indexOf(here) === 0; }
function clean(url) { return url.split('#')[0].split('?')[0]; }

/* Every same-site file a page or script names. */
function linksIn(text, base, isScript) {
  var found = [], m;
  var attr = /(?:src|href)\s*=\s*["']([^"'#?]+)["']/g;
  var mod = /(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"']+)["']/g;
  var page = /href:\s*'([^'#?]+\.html)/g; // the game list in catalog.js
  var re = isScript ? [mod, page] : [attr];
  re.forEach(function (r) {
    while ((m = r.exec(text))) {
      try {
        var url = clean(new URL(m[1], isScript && r === page ? here : base).href);
        if (same(url) && /\.(html|js|css|png|jpg|jpeg|webp|svg|webmanifest|json|txt)$/.test(url)) found.push(url);
      } catch (e) { /* not a link */ }
    }
  });
  return found;
}

/* Saves the main page, then everything it leads to. */
function saveAll() {
  return caches.open(CACHE).then(function (cache) {
    var seen = {}, queue = [here + 'index.html', here + 'guitar.html', here + 'shared/catalog.js'];
    function next() {
      var batch = queue.splice(0, 6).filter(function (u) { if (seen[u]) return false; seen[u] = true; return true; });
      if (!batch.length) return queue.length ? next() : Promise.resolve();
      return Promise.all(batch.map(function (url) {
        return fetch(url, { cache: 'no-cache' }).then(function (res) {
          if (!res.ok || res.redirected) return; // a page sent to the login is not saved
          var copy = res.clone();
          var crawl = /\.(html|js|css)$/.test(url)
            ? res.text().then(function (t) { linksIn(t, url, /\.js$/.test(url)).forEach(function (u) { if (!seen[u]) queue.push(u); }); })
            : null;
          return Promise.all([cache.put(url, copy), crawl]);
        }).catch(function () { /* left for later */ });
      })).then(next);
    }
    return next();
  });
}

self.addEventListener('install', function (e) {
  e.waitUntil(saveAll().catch(function () {}).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('mg-offline') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* The website first; the saved copy when offline or slow. */
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  var url = req.url, fonts = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url);
  if (!same(url) && !fonts) return;
  var key = fonts ? url : clean(url);
  e.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(key).then(function (saved) {
      var live = fetch(req).then(function (res) {
        if ((res.ok && !res.redirected) || res.type === 'opaque') cache.put(key, res.clone()).catch(function () {});
        return res;
      });
      if (!saved) return live;
      var slow = new Promise(function (r) { setTimeout(function () { r(saved); }, WAIT); });
      return Promise.race([live.catch(function () { return saved; }), slow]);
    });
  }));
});

/* The grown-ups corner asks how many files are saved. */
self.addEventListener('message', function (e) {
  if (!e.data || e.data.ask !== 'saved' || !e.ports[0]) return;
  caches.open(CACHE).then(function (c) { return c.keys(); }).then(function (keys) { e.ports[0].postMessage({ saved: keys.length }); });
});
