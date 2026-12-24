// Press and hold the My Menu tab to pick which My Menu version to show.
// A normal tap then opens the picked version. To add a version, give it an
// href (its built page, e.g. 'MyMenuV1.html') and remove `soon`.
(function () {
  'use strict';
  var VERSIONS = [
    { id: 'v0', label: 'v0', note: 'Original menu', href: 'MyMenu.html' },
    { id: 'v1', label: 'v1', note: 'Available variations', href: 'MyMenuV1.html' },
    { id: 'v2', label: 'v2', note: 'Variations collapsed', href: 'MyMenuV2.html' },
    { id: 'v3', label: 'v3', note: 'Variations with photos', href: 'MyMenuV3.html' }
  ];
  window.MENU_VERSIONS = VERSIONS;
  var KEY = 'dieture-menu-version';
  var HOLD = 450;

  function current() {
    var id; try { id = localStorage.getItem(KEY); } catch (e) {}
    for (var i = 0; i < VERSIONS.length; i++) if (VERSIONS[i].id === id && !VERSIONS[i].soon) return VERSIONS[i];
    return VERSIONS[0];
  }
  function pick(v) { try { localStorage.setItem(KEY, v.id); } catch (e) {} }
  function pageOf(href) { return (href || '').split('#')[0].split('?')[0].split('/').pop(); }
  function isMenuTab(a) {
    if (!a || !a.closest('nav.tabbar')) return false;
    var p = pageOf(a.getAttribute('href'));
    return VERSIONS.some(function (v) { return v.href && pageOf(v.href) === p; });
  }

  // ---- picker ---------------------------------------------------------------
  var sheet = null;
  function close() {
    if (!sheet) return;
    var s = sheet; sheet = null;
    s.classList.remove('on');
    setTimeout(function () { s.remove(); }, 220);
  }
  function open(anchor) {
    close();
    var cur = current(), here = pageOf(location.pathname);
    sheet = document.createElement('div');
    sheet.id = 'menu-versions';
    sheet.innerHTML = '<div class="mv-scrim" data-close></div><div class="mv-card" role="menu" aria-label="My Menu version">' +
      '<div class="mv-title">My Menu version</div>' +
      VERSIONS.map(function (v) {
        var on = v.id === cur.id;
        return '<button type="button" role="menuitemradio" aria-checked="' + on + '"' + (v.soon ? ' disabled' : '') + ' data-v="' + v.id + '">' +
          '<span class="mv-tag">' + v.label + '</span><span class="mv-note">' + v.note + '</span>' +
          '<span class="mv-check" aria-hidden="true">' + (on ? '✓' : '') + '</span></button>';
      }).join('') + '</div>';
    document.body.appendChild(sheet);
    var card = sheet.querySelector('.mv-card'), r = anchor.getBoundingClientRect();
    var w = card.offsetWidth, left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2));
    card.style.left = left + 'px';
    card.style.bottom = (innerHeight - r.top + 8) + 'px';
    card.style.transformOrigin = (r.left + r.width / 2 - left) + 'px 100%';
    sheet.addEventListener('click', function (e) {
      if (held) { held = false; return; } // the finger lifting from the hold, not a tap
      if (e.target.closest('[data-close]')) return close();
      var b = e.target.closest('button[data-v]');
      if (!b || b.disabled) return;
      var v = VERSIONS.filter(function (x) { return x.id === b.getAttribute('data-v'); })[0];
      pick(v); close();
      if (pageOf(v.href) !== here) location.href = v.href;
    });
    if (navigator.vibrate) try { navigator.vibrate(10); } catch (e) {}
    requestAnimationFrame(function () { if (sheet) sheet.classList.add('on'); });
  }
  addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  // ---- press and hold ---------------------------------------------------------
  var timer = null, held = false, start = null;
  document.addEventListener('pointerdown', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!isMenuTab(a) || (e.pointerType === 'mouse' && e.button !== 0)) return;
    held = false; start = [e.clientX, e.clientY];
    clearTimeout(timer);
    timer = setTimeout(function () { held = true; open(a); }, HOLD);
  }, true);
  document.addEventListener('pointermove', function (e) {
    if (timer && start && Math.abs(e.clientX - start[0]) + Math.abs(e.clientY - start[1]) > 10) { clearTimeout(timer); timer = null; }
  }, true);
  ['pointerup', 'pointercancel'].forEach(function (t) {
    document.addEventListener(t, function () { clearTimeout(timer); timer = null; }, true);
  });
  document.addEventListener('contextmenu', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (isMenuTab(a)) e.preventDefault();
  }, true);

  // A tap goes to the picked version; the tap that ends a hold does nothing.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!isMenuTab(a)) return;
    if (held) { held = false; e.preventDefault(); e.stopPropagation(); return; }
    var v = current();
    if (pageOf(v.href) !== pageOf(a.getAttribute('href'))) { e.preventDefault(); e.stopPropagation(); location.href = v.href; }
  }, true);
})();
