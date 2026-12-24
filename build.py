#!/usr/bin/env python3
"""Build the static site from the Claude Design screens in design/.

Each design/X.dc.html becomes X.html (Home becomes index.html). Images
referenced as /_blob/<id> are pointed at assets/<id>.<ext>.

Run:  python3 build.py
"""
import os
import re

ROOT = os.path.dirname(os.path.abspath(__file__))
DESIGN = os.path.join(ROOT, 'design')
ASSETS = os.path.join(ROOT, 'assets')

assets = {os.path.splitext(f)[0]: f for f in os.listdir(ASSETS)}


def blob(m):
    name = assets.get(m.group(1))
    if not name:
        raise SystemExit('missing image for /_blob/' + m.group(1))
    return 'assets/' + name


def out_name(src):
    base = src[: -len('.dc.html')]
    return 'index.html' if base == 'Home' else base + '.html'


PAGE = """<!doctype html>
<html lang="en" style="--sb: {sb}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="{theme}">
<title>{title} · Dieture</title>
<style>@view-transition {{ navigation: auto; }}</style>
{helmet}
<link rel="stylesheet" href="shell.css">
<script src="motion.js"></script>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Dieture">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
</head>
<body>
<nav id="sidenav" aria-label="Screens"></nav>
<div id="stage"><div id="phone"></div></div>
<template id="dc-tpl">{template}</template>
<script type="text/x-dc" id="dc-logic" data-props='{props}'>{logic}</script>
<script src="sitemap.js"></script>
<script src="sidebar.js"></script>
<script src="install.js"></script>
<script src="menu-versions.js"></script>
<script src="runtime.js"></script>
<script>if ('serviceWorker' in navigator) {{ var hadSW = !!navigator.serviceWorker.controller, reloaded = false; navigator.serviceWorker.addEventListener('controllerchange', function () {{ if (hadSW && !reloaded) {{ reloaded = true; location.reload(); }} }}); addEventListener('load', function () {{ navigator.serviceWorker.register('/sw.js'); }}); }}</script>
</body>
</html>
"""


# Colour at the top of each screen: the phone's real status bar takes it, so it
# blends with the screen once the drawn status bar is hidden (see mark_status_bar).
THEME = {'index.html': '#0B040A', 'HomeV2.html': '#030910', 'MyMenu.html': '#000000', 'MyMenuV1.html': '#000000', 'MyMenuV2.html': '#000000', 'MyMenuV3.html': '#000000',
         'PlanMenu.html': '#3D3D3D', 'TodayMeals-detail.html': '#0B0B0B'}


def add_class(tag, cls):
    if 'class="' in tag:
        return tag.replace('class="', 'class="' + cls + ' ', 1)
    return tag.replace('<' + re.match(r'<(\w+)', tag).group(1), '<' + re.match(r'<(\w+)', tag).group(1) + ' class="' + cls + '"', 1)


def mark_status_bar(tpl):
    """Tag every drawn 12:30 status bar so phones can hide it (shell.css)."""
    pos = 0
    while True:
        m = re.compile(r'<span[^>]*>12:30</span>').search(tpl, pos)
        if not m:
            return tpl
        before = tpl[:m.start()]
        opener = re.search(r'<div style="[^"]*">\s*$', before)
        if opener:  # a row/box wrapping the clock and icons
            tag = opener.group(0).rstrip()
            absolute = 'position: absolute' in tag
            tpl = tpl[:opener.start()] + add_class(tag, 'fake-sbar') + tpl[opener.start() + len(tag):]
        else:      # clock and icons placed separately
            span = m.group(0)
            absolute = 'position: absolute' in span
            tpl = tpl[:m.start()] + add_class(span, 'fake-sbar') + tpl[m.end():]
            icons = re.compile(r'<img src="assets/v2/status.svg"[^>]*>').search(tpl, m.start())
            if icons:
                tpl = tpl[:icons.start()] + add_class(icons.group(0), 'fake-sbar') + tpl[icons.end():]
        clock = tpl.index('12:30</span>', m.start())
        if absolute:  # it sat inside a header: pull that header up into the freed space
            h = tpl.rfind('<header', 0, clock)
            if h >= 0 and 'sb-pull' not in tpl[h:tpl.index('>', h)]:
                end = tpl.index('>', h) + 1
                tpl = tpl[:h] + add_class(tpl[h:end], 'sb-pull') + tpl[end:]
                clock = tpl.index('12:30</span>', h)
        pos = clock + len('12:30</span>')


for src in sorted(os.listdir(DESIGN)):
    if not src.endswith('.dc.html'):
        continue
    text = open(os.path.join(DESIGN, src), encoding='utf-8').read()
    text = re.sub(r'/_blob/([0-9a-f]+)', blob, text)
    # Sheets and toasts were pinned for an 844px-tall canvas; pin them to the
    # bottom of whatever screen height the phone actually has.
    text = text.replace('top: 844px;', 'top: 100%;').replace('top: 772px;', 'top: calc(100% - 72px);')

    title = re.search(r'<title>(.*?)</title>', text, re.S).group(1).strip()
    body = re.search(r'<x-dc>(.*?)</x-dc>', text, re.S).group(1)
    helmet_m = re.search(r'<helmet>(.*?)</helmet>', body, re.S)
    helmet = helmet_m.group(1).strip() if helmet_m else ''
    template = body.replace(helmet_m.group(0), '', 1) if helmet_m else body
    script_m = re.search(r'<script type="text/x-dc" data-dc-script data-props=\'(.*?)\'>(.*?)</script>', text, re.S)
    props, logic = script_m.group(1), script_m.group(2)

    template = mark_status_bar(template)
    html = PAGE.format(title=title, helmet=helmet, template=template.strip(), props=props, logic=logic,
                       theme=THEME.get(out_name(src), '#F3F3F3'),
                       # band behind the iPhone's white clock: the screen's own dark top, else dark
                       sb=THEME.get(out_name(src), '#0B0B0B'))
    with open(os.path.join(ROOT, out_name(src)), 'w', encoding='utf-8') as f:
        f.write(html)
    print('built', out_name(src))


# ---- service worker: precache every file the prototype needs -----------------
import hashlib
SKIP_DIRS = {'design', '.git', 'node_modules'}
files = []
for dirpath, dirnames, filenames in os.walk(ROOT):
    dirnames[:] = sorted(d for d in dirnames if d not in SKIP_DIRS and not d.startswith('.'))
    for name in sorted(filenames):
        rel = os.path.relpath(os.path.join(dirpath, name), ROOT).replace(os.sep, '/')
        if rel in ('sw.js', 'sw.template.js', 'build.py', 'middleware.js', 'README.md') or rel.startswith('.') or rel.endswith('.md'):
            continue
        files.append(rel)
digest = hashlib.sha256()
for rel in files:
    digest.update(rel.encode())
    digest.update(open(os.path.join(ROOT, rel), 'rb').read())
version = digest.hexdigest()[:12]
precache = ['/'] + ['/' + f for f in files]
sw = open(os.path.join(ROOT, 'sw.template.js'), encoding='utf-8').read()
sw = sw.replace('__VERSION__', version).replace('__PRECACHE__', ',\n  '.join("'" + u + "'" for u in precache))
with open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8') as f:
    f.write(sw)
print('built sw.js', version, len(precache), 'files')

