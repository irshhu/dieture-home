# Dieture app: homepage prototype

A clickable prototype of the Dieture app homepage, built from the
"Homepage" page of the Claude Design canvas. It's a plain static site, with
no build step needed to host it.

- `index.html`: Home. Every link goes to the matching screen (Search, Help,
  Chat, Shop, Cart, Progress, Play & Win, Rewards, Renew, Address, Payment, Plan
  menu, Today's meals).
- `design/`: the original design screens (`*.dc.html`), exported as-is.
- `assets/`: the images those screens use.
- `runtime.js`: renders a design screen in the browser.
- `shell.css`: phone frame on a laptop; full screen on a phone.

## Updating a screen

Edit or replace the file in `design/`, then run:

```bash
python3 build.py
```

## Hosting on Vercel

Import this repository at vercel.com → Add New → Project. Use the
"Other" framework preset, no build command, and leave the output directory
empty (the repository root). Each push to `main` redeploys.

## Password

The whole site is behind a password gate (`middleware.js`, Vercel Routing
Middleware — works on the free plan). Only hashes of the password are in the
repo; the file explains how to change it. Visit `/__logout` to sign out.
Local previews with `python3 -m http.server` are not gated.

## Install as an app (PWA)

The site is installable: `manifest.webmanifest`, `icons/`, and a service
worker. `build.py` writes `sw.js` from `sw.template.js` with the list of every
file, so after the first visit the prototype opens offline; pages are fetched
fresh when online, so new deploys show up on the next open.
