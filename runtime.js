/*
 * Small renderer for the Dieture screens exported from Claude Design.
 * Each page holds its design template in <template id="dc-tpl"> and the
 * screen logic in <script type="text/x-dc" id="dc-logic">. This file turns
 * them into a live, clickable screen inside #phone.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var EVENTS = { onclick: 'click', onchange: 'input', onscroll: 'scroll', onkeydown: 'keydown', oninput: 'input',
    onpointerdown: 'pointerdown', onpointermove: 'pointermove', onpointerup: 'pointerup', onpointercancel: 'pointercancel' };
  var EXPR = /^\{\{\s*([\w$.]+)\s*\}\}$/;
  var INTERP = /\{\{\s*([\w$.]+)\s*\}\}/g;

  // ---- links between screens -------------------------------------------
  function pageHref(v) {
    if (typeof v !== 'string') return v;
    if (v === 'Home.dc.html') return 'index.html';
    return v.replace(/\.dc\.html(?=$|[#?])/, '.html');
  }

  // ---- component base ---------------------------------------------------
  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
  }
  DCLogic.prototype.setState = function (patch, cb) {
    var next = typeof patch === 'function' ? patch(this.state, this.props) : patch;
    if (next) this.state = Object.assign({}, this.state, next);
    schedule();
    if (typeof cb === 'function') afterRender.push(cb.bind(this));
  };

  // ---- scope lookup -----------------------------------------------------
  function lookup(scope, path) {
    var parts = path.split('.');
    var v = scope;
    for (var i = 0; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }
  function interpolate(str, scope) {
    return str.replace(INTERP, function (_, p) {
      var v = lookup(scope, p);
      return v == null || v === false ? '' : String(v);
    });
  }
  function child(scope, name, value) {
    var s = Object.create(scope);
    s[name] = value;
    return s;
  }

  // ---- template -> virtual nodes ---------------------------------------
  function build(node, scope, out) {
    if (node.nodeType === 3) {
      var t = node.nodeValue;
      out.push({ text: t.indexOf('{{') < 0 ? t : interpolate(t, scope) });
      return;
    }
    if (node.nodeType !== 1) return;
    var name = node.localName;
    if (name === 'sc-for') {
      var listExpr = (node.getAttribute('list') || '').match(EXPR);
      var list = listExpr ? lookup(scope, listExpr[1]) : null;
      var as = node.getAttribute('as') || 'item';
      if (list && list.length) {
        for (var i = 0; i < list.length; i++) {
          var s = child(scope, as, list[i]);
          s.$index = i;
          kids(node, s, out);
        }
      }
      return;
    }
    if (name === 'sc-if') {
      var condExpr = (node.getAttribute('value') || '').match(EXPR);
      if (condExpr && lookup(scope, condExpr[1])) kids(node, scope, out);
      return;
    }
    var attrs = {};
    for (var a = 0; a < node.attributes.length; a++) {
      var at = node.attributes[a];
      if (at.name.indexOf('hint-') === 0) continue;
      var raw = at.value, m = raw.match(EXPR);
      attrs[at.name] = m ? lookup(scope, m[1]) : (raw.indexOf('{{') < 0 ? raw : interpolate(raw, scope));
    }
    var v = { tag: name, ns: node.namespaceURI, attrs: attrs, children: [] };
    kids(node, scope, v.children);
    out.push(v);
  }
  function kids(node, scope, out) {
    var c = node.content || node; // <template> content
    for (var n = c.firstChild; n; n = n.nextSibling) build(n, scope, out);
  }

  // ---- virtual nodes -> real DOM ---------------------------------------
  function create(v) {
    if ('text' in v) return document.createTextNode(v.text);
    return v.ns === SVG_NS ? document.createElementNS(SVG_NS, v.tag) : document.createElement(v.tag);
  }
  function same(el, v) {
    if ('text' in v) return el.nodeType === 3;
    return el.nodeType === 1 && el.localName === v.tag && (el.namespaceURI === v.ns || (v.ns == null && el.namespaceURI === 'http://www.w3.org/1999/xhtml'));
  }
  function listen(el, evt) {
    var key = '__h_' + evt;
    if (!(key + '_on' in el)) {
      el[key + '_on'] = true;
      el.addEventListener(evt, function (e) { var h = el[key]; if (typeof h === 'function') h(e); });
    }
  }
  function setAttrs(el, attrs) {
    var prev = el.__attrs || {};
    var seen = {};
    for (var name in attrs) {
      var val = attrs[name];
      seen[name] = true;
      if (name in EVENTS) {
        el['__h_' + EVENTS[name]] = val;
        listen(el, EVENTS[name]);
        continue;
      }
      if (name === 'ref') { if (typeof val === 'function') refs.push([val, el]); continue; }
      if (name === 'value' && 'value' in el && el.localName !== 'button') {
        var sv = val == null ? '' : String(val);
        if (el.value !== sv) el.value = sv;
        continue;
      }
      if (name === 'checked' && el.localName === 'input') { el.checked = !!val; continue; }
      if (name === 'href') val = pageHref(val);
      if (val === true) val = name.indexOf('aria-') === 0 ? 'true' : '';
      if (val === false) { if (name.indexOf('aria-') === 0) val = 'false'; else val = null; }
      if (val == null) { if (el.hasAttribute(name)) el.removeAttribute(name); continue; }
      val = String(val);
      if (el.getAttribute(name) !== val) el.setAttribute(name, val);
    }
    for (var p in prev) {
      if (seen[p]) continue;
      if (p in EVENTS) el['__h_' + EVENTS[p]] = null;
      else if (el.hasAttribute(p)) el.removeAttribute(p);
    }
    el.__attrs = seen;
  }
  function patch(parent, vlist) {
    var i = 0;
    for (; i < vlist.length; i++) {
      var v = vlist[i], el = parent.childNodes[i];
      if (!el || !same(el, v)) {
        var fresh = create(v);
        if (el) parent.replaceChild(fresh, el); else parent.appendChild(fresh);
        el = fresh;
      }
      if ('text' in v) { if (el.nodeValue !== v.text) el.nodeValue = v.text; continue; }
      setAttrs(el, v.attrs);
      if (v.attrs['data-lottie'] != null) { mountLottie(el); continue; } // the player owns its children
      patch(el, v.children);
    }
    while (parent.childNodes.length > vlist.length) parent.removeChild(parent.lastChild);
  }

  // ---- Lottie animations: <div data-lottie="file.json" data-poster="img"> ----
  var lottieLib = null, lottieWaiting = [];
  function withLottie(fn) {
    if (window.lottie) return fn(window.lottie);
    lottieWaiting.push(fn);
    if (lottieLib) return;
    lottieLib = document.createElement('script');
    lottieLib.src = 'vendor/lottie_light.min.js';
    lottieLib.onload = function () { var w = lottieWaiting; lottieWaiting = []; w.forEach(function (f) { f(window.lottie); }); };
    document.head.appendChild(lottieLib);
  }
  function mountLottie(el) {
    if (el.__lottie) return;
    el.__lottie = true;
    var poster = el.getAttribute('data-poster');
    if (poster) el.style.backgroundImage = 'url("' + poster + '")'; // shown until the first frame draws
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    withLottie(function (lottie) {
      var anim = lottie.loadAnimation({
        container: el, renderer: 'svg', loop: !still, autoplay: !still,
        path: el.getAttribute('data-lottie'),
        rendererSettings: { preserveAspectRatio: 'xMidYMid slice' }
      });
      anim.addEventListener('DOMLoaded', function () {
        if (still) anim.goToAndStop(anim.totalFrames - 1, true);
        el.style.backgroundImage = 'none';
      });
      // Pause while the header is scrolled out of view or the tab is hidden.
      if ('IntersectionObserver' in window && !still) {
        new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) anim.play(); else anim.pause(); }); }).observe(el);
      }
    });
  }

  // ---- mount -----------------------------------------------------------
  var tpl = document.getElementById('dc-tpl');
  var logic = document.getElementById('dc-logic');
  var root = document.getElementById('phone');
  var props = {};
  try {
    var defs = JSON.parse(logic.getAttribute('data-props') || '{}');
    Object.keys(defs).forEach(function (k) { if (k.charAt(0) !== '$' && defs[k] && 'default' in defs[k]) props[k] = defs[k].default; });
  } catch (e) { /* no props */ }

  var Component = new Function('DCLogic', logic.textContent + '\n;return Component;')(DCLogic);
  var comp = new Component(props);
  var queued = false, refs = [], afterRender = [], mounted = false;

  function render() {
    queued = false;
    refs = [];
    var vals = comp.renderVals ? comp.renderVals() : {};
    var out = [];
    kids(tpl, vals || {}, out);
    patch(root, out);
    refs.forEach(function (r) { r[0](r[1]); });
    var cbs = afterRender; afterRender = [];
    cbs.forEach(function (f) { f(); });
    if (!mounted) {
      mounted = true;
      if (comp.componentDidMount) comp.componentDidMount();
    }
  }
  function schedule() {
    if (!mounted || queued) return;
    queued = true;
    (window.queueMicrotask || setTimeout)(render);
  }
  window.addEventListener('pagehide', function () { if (comp.componentWillUnmount) comp.componentWillUnmount(); });

  // ---- fit the 390 x 844 phone to the window ---------------------------
  // The real visible height. An app installed on iPhone can report a short
  // innerHeight (missing the home-indicator area), so measure a full-screen box.
  var probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position: fixed; top: 0; bottom: 0; left: 0; width: 0; visibility: hidden; pointer-events: none';
  document.body.appendChild(probe);
  function viewHeight() {
    var h = Math.max(window.innerHeight, probe.getBoundingClientRect().height || 0);
    // Installed on iPhone the app always fills the whole screen.
    if (window.navigator.standalone && window.screen) {
      var portrait = window.matchMedia('(orientation: portrait)').matches;
      h = Math.max(h, portrait ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height));
    }
    return h;
  }

  function fit() {
    var small = window.innerWidth <= 600;
    var z;
    if (small) {
      z = window.innerWidth / 390;
      root.style.zoom = z;
      root.style.height = (viewHeight() / z) + 'px';
    } else {
      z = Math.min(1, (window.innerHeight - 48) / 844);
      root.style.zoom = z;
      root.style.height = '';
    }
    document.documentElement.classList.toggle('is-phone', small);
    document.documentElement.style.setProperty('--phone-zoom', z); // keeps transition snapshots rounded like the frame
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', function () { setTimeout(fit, 300); });
  window.addEventListener('pageshow', fit);
  setTimeout(fit, 250); // iOS settles the viewport a moment after launch

  fit();
  render();
})();
