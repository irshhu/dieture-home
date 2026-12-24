// "Add to home screen" helper. Browsers only offer installing in some places
// (Safari on iPhone, Chrome and similar on Android); links opened inside
// WhatsApp, Instagram, Gmail and other apps can't be installed at all. This
// shows the step that works in the browser the page is open in.
(function () {
  'use strict';
  var ua = navigator.userAgent || '';
  var standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  if (standalone) return;

  var ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var android = /Android/.test(ua);
  var inApp = /FBAN|FBAV|Instagram|Line\/|WhatsApp|Snapchat|LinkedInApp|GSA\/|Twitter|MicroMessenger|Slack|; wv\)/.test(ua);
  var iosSafari = ios && !inApp && /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/.test(ua);
  var iosOther = ios && !iosSafari;
  var phone = matchMedia('(max-width: 600px)').matches;
  var KEY = 'dieture-install-later';
  var deferred = null, bar = null;

  function snoozed() {
    try { return Date.now() < Number(localStorage.getItem(KEY) || 0); } catch (e) { return false; }
  }
  function snooze() {
    try { localStorage.setItem(KEY, String(Date.now() + 3 * 864e5)); } catch (e) {}
  }

  var SHARE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 11v8.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V11"/></svg>';
  var PLUS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  var DOTS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>';

  function help() {
    if (iosSafari) return '<ol><li>Tap ' + SHARE + ' <b>Share</b> in Safari’s toolbar</li><li>Scroll down, tap ' + PLUS + ' <b>Add to Home Screen</b></li><li>Tap <b>Add</b></li></ol>';
    if (iosOther || (android && inApp)) return '<p>This browser can’t add apps to your home screen. Open this page in <b>' + (ios ? 'Safari' : 'Chrome') + '</b>, then add it from there.</p><button type="button" class="ib-btn" data-act="copy">Copy link</button>';
    return '<ol><li>Tap ' + DOTS + ' the browser menu</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b></li></ol>';
  }

  function show(open) {
    if (bar || snoozed()) return;
    bar = document.createElement('div');
    bar.id = 'install-bar';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'Add Dieture to your home screen');
    bar.innerHTML =
      '<div class="ib-row"><img src="icons/icon-192.png" alt="" width="40" height="40">' +
      '<div class="ib-text"><b>Get the Dieture app</b><span>Add it to your home screen</span></div>' +
      '<button type="button" class="ib-btn" data-act="go">' + (deferred ? 'Install' : 'How?') + '</button>' +
      '<button type="button" class="ib-x" data-act="close" aria-label="Not now">×</button></div>' +
      '<div class="ib-help"' + (open ? '' : ' hidden') + '>' + help() + '</div>';
    bar.addEventListener('click', function (e) {
      var act = e.target.closest('[data-act]');
      if (!act) return;
      act = act.getAttribute('data-act');
      if (act === 'close') { snooze(); hide(); }
      else if (act === 'go') {
        if (deferred) {
          deferred.prompt();
          deferred.userChoice.then(function () { deferred = null; hide(); });
        } else bar.querySelector('.ib-help').hidden = !bar.querySelector('.ib-help').hidden;
      } else if (act === 'copy') {
        var done = function () { e.target.textContent = 'Link copied'; };
        if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, done); else done();
      }
    });
    document.body.appendChild(bar);
    requestAnimationFrame(function () { bar.classList.add('on'); });
  }
  function hide() {
    if (!bar) return;
    var b = bar; bar = null;
    b.classList.remove('on');
    setTimeout(function () { b.remove(); }, 300);
  }

  // Chrome / Edge / Samsung Internet: a real install prompt.
  addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
    if (bar) { var b = bar.querySelector('[data-act="go"]'); if (b) b.textContent = 'Install'; }
    else if (phone) show(false);
    addSidebarButton();
  });
  addEventListener('appinstalled', function () { deferred = null; hide(); });

  // Phones without a prompt (iPhone, in-app browsers): show the steps after a moment.
  if (phone && (ios || inApp)) setTimeout(function () { show(false); }, 1200);
  // Android browsers that never offer the prompt: show the menu steps instead.
  else if (phone && android) setTimeout(function () { if (!deferred) show(false); }, 3500);

  // Desktop: an "Install app" entry under the screen list.
  function addSidebarButton() {
    var nav = document.getElementById('sidenav');
    if (!nav || phone || nav.querySelector('.sn-install')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sn-install';
    btn.textContent = 'Install app';
    btn.addEventListener('click', function () { if (deferred) deferred.prompt(); });
    nav.appendChild(btn);
  }

  // Lets the sidebar or a link open the helper on demand.
  window.dietureInstall = function () { try { localStorage.removeItem(KEY); } catch (e) {} show(true); };
})();
