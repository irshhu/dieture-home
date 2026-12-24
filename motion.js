// Screen-transition direction (forward / back / tab) and the entrance class.
// Loaded in <head>, so the pagereveal listener exists before the first frame
// is shown — otherwise a page can be revealed before it is registered.
(function () {
  'use strict';
  // Depth of each screen in the app: going to a shallower one is "back".
  var DEPTH = { 'index': 0, '': 0, 'HomeV2': 0, 'Chat': 2, 'PlanMenu': 2, 'TodayMeals-detail': 2, 'Cart-done': 2 };
  function nameOf(url) {
    return (url || '').split('?')[0].split('#')[0].split('/').pop().replace(/\.html$/, '');
  }
  function depthOf(url) {
    var name = nameOf(url);
    return name in DEPTH ? DEPTH[name] : 1;
  }
  var html = document.documentElement;
  html.classList.add('intro');
  setTimeout(function () { html.classList.remove('intro'); }, 1400);
  // Bottom-nav tabs: moving between these crossfades under a still navbar.
  var TABS = { 'index': 1, '': 1, 'HomeV2': 1, 'Shop': 1, 'MyMenu': 1, 'MyMenuV1': 1, 'MyMenuV2': 1, 'MyMenuV3': 1, 'Support': 1, 'Address': 1 };
  function isTab(url) { return !!TABS[nameOf(url)]; }
  window.addEventListener('pageswap', function (e) {
    if (!e.viewTransition || !e.activation || !e.activation.entry) return;
    if (isTab(location.href) && isTab(e.activation.entry.url)) e.viewTransition.types.add('tab');
  });
  if ('onpagereveal' in window) {
    window.addEventListener('pagereveal', function (e) {
      if (!e.viewTransition) return;
      var act = window.navigation && navigation.activation;
      var from = act && act.from ? act.from.url : document.referrer;
      var back = (act && act.navigationType === 'traverse') ? depthOf(from) >= depthOf(location.href) : depthOf(location.href) < depthOf(from);
      var tab = isTab(from) && isTab(location.href);
      e.viewTransition.types.add(tab ? 'tab' : back ? 'back' : 'forward');
    });
  } else {
    html.classList.add('no-vt');
  }
})();
