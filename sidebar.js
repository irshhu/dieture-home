/* Builds the desktop sidebar from window.SITEMAP (see sitemap.js). */
(function () {
  'use strict';
  var nav = document.getElementById('sidenav');
  if (!nav || !window.SITEMAP) return;

  var here = location.pathname.split('/').pop() || 'index.html';
  if (here.indexOf('.') < 0) here += '.html'; // clean URLs on some hosts
  var LOCK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.2"/></svg>';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function link(label, href, cls) {
    var cur = href === here;
    return '<a class="' + cls + (cur ? ' is-current' : '') + '" href="' + esc(href) + '"' + (cur ? ' aria-current="page"' : '') + '>' + esc(label) + '</a>';
  }

  var html = '<div class="sn-brand"><b>Dieture</b><span>App prototype</span></div><ul class="sn-list">';
  window.SITEMAP.forEach(function (sec) {
    if (sec.locked) {
      html += '<li><span class="sn-sec is-locked" title="Coming soon">' + esc(sec.title) + LOCK + '</span></li>';
      return;
    }
    var open = (sec.items || []).some(function (it) {
      return it.href === here || (it.screens || []).some(function (s) { return s[1] === here; });
    });
    html += '<li><span class="sn-sec' + (open ? ' is-open' : '') + '">' + esc(sec.title) + '</span><ul>';
    sec.items.forEach(function (it) {
      if (!it.screens) { html += '<li>' + link(it.title, it.href, 'sn-item') + '</li>'; return; }
      var inFlow = it.screens.some(function (s) { return s[1] === here; });
      if (it.screens.length === 1) { html += '<li>' + link(it.title, it.screens[0][1], 'sn-item') + '</li>'; return; }
      html += '<li><a class="sn-item' + (inFlow ? ' is-in' : '') + '" href="' + esc(it.screens[0][1]) + '">' + esc(it.title) + '</a>';
      if (inFlow) {
        html += '<ul>';
        it.screens.forEach(function (s) { html += '<li>' + link(s[0], s[1], 'sn-step') + '</li>'; });
        html += '</ul>';
      }
      html += '</li>';
    });
    html += '</ul></li>';
  });
  nav.innerHTML = html + '</ul>';
})();

/* Phones only: a v1 | v2 switch above the bottom navbar on the two home screens. */
(function () {
  'use strict';
  var here = location.pathname.split('/').pop() || 'index.html';
  if (here.indexOf('.') < 0) here += '.html';
  var V = [['v1', 'index.html'], ['v2', 'HomeV2.html']];
  if (!V.some(function (v) { return v[1] === here; })) return;

  var bar = document.createElement('div');
  bar.id = 'vtoggle';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Home version');
  bar.innerHTML = V.map(function (v) {
    var cur = v[1] === here;
    return '<a href="' + v[1] + '"' + (cur ? ' aria-current="page"' : '') + '>' + v[0] + '</a>';
  }).join('');
  document.body.appendChild(bar);

  // Step aside while a sheet or the search screen covers the home screen.
  function sync() {
    var covered = document.querySelector('#phone [role="dialog"][aria-hidden="false"], #phone section[aria-label="Search"][aria-hidden="false"]');
    bar.classList.toggle('is-covered', !!covered);
  }
  function watch() {
    var phone = document.getElementById('phone');
    if (!phone) return;
    new MutationObserver(sync).observe(phone, { subtree: true, attributes: true, attributeFilter: ['aria-hidden'] });
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
