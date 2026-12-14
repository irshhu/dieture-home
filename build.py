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
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#F3F3F3">
<title>{title} · Dieture</title>
<style>@view-transition {{ navigation: auto; }}</style>
{helmet}
<link rel="stylesheet" href="shell.css">
<script src="motion.js"></script>
</head>
<body>
<nav id="sidenav" aria-label="Screens"></nav>
<div id="stage"><div id="phone"></div></div>
<template id="dc-tpl">{template}</template>
<script type="text/x-dc" id="dc-logic" data-props='{props}'>{logic}</script>
<script src="sitemap.js"></script>
<script src="sidebar.js"></script>
<script src="runtime.js"></script>
</body>
</html>
"""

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

    html = PAGE.format(title=title, helmet=helmet, template=template.strip(), props=props, logic=logic)
    with open(os.path.join(ROOT, out_name(src)), 'w', encoding='utf-8') as f:
        f.write(html)
    print('built', out_name(src))
