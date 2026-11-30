(function () {
  'use strict';
  var MG = window.MG, el = MG.el, list = MG.$('#pictures');
  MG.INSTRUMENTS.forEach(function (inst) {
    var c = MG.IMAGE_CREDITS[inst.id];
    if (!c) return;
    list.appendChild(el('li', {}, inst.name + ': ', el('a', { href: c.page }, c.title),
      ' by ' + (c.artist || 'unknown author') + ', ',
      c.licenseUrl ? el('a', { href: c.licenseUrl }, c.license) : c.license));
  });
})();
