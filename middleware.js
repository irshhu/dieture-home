// Password gate for the whole prototype (Vercel Routing Middleware).
// Runs on Vercel's edge before any file is served, so nothing — pages,
// images, scripts or design sources — is reachable without the password.
//
// Only hashes are stored here, never the password itself:
//   PASS_HASH = sha256(password)
//   SESSION   = sha256('dieture-session:' + password)  (the cookie value)
// To change the password, recompute both, e.g.
//   node -e "const c=require('crypto'),p='NEW';for(const s of [p,'dieture-session:'+p])console.log(c.createHash('sha256').update(s).digest('hex'))"

const PASS_HASH = '0db2204d7fc85041f45aa3b90a726517b5befcf8480cf882fa95f5e1f872589b';
const SESSION = '0499d3b8ecb806b395c1eb1f3b2cb17625e284528e14ae2b4783577120aa5a45';
const COOKIE = 'dieture_auth';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export const config = { matcher: '/:path*' };

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function cookieValue(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

function safeNext(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/';
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function loginPage(next, failed) {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Dieture · Prototype</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/icons/favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<meta name="theme-color" content="#F3F3F3">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Dieture">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; height: 100%; }
  body { display: grid; place-items: center; background: #F3F3F3; box-shadow: inset 0 env(safe-area-inset-top, 0px) 0 #0B0B0B; font-family: Poppins, system-ui, sans-serif; color: #17221B; padding: 24px; }
  form { width: 100%; max-width: 360px; background: #fff; border-radius: 24px; padding: 32px 28px; box-shadow: 0 12px 40px rgba(0,0,0,0.06); }
  h1 { margin: 0; font-size: 22px; font-weight: 600; }
  p { margin: 4px 0 24px; font-size: 14px; color: #6B746E; }
  label { display: block; font-size: 13px; font-weight: 500; margin-bottom: 8px; }
  input { width: 100%; font: inherit; font-size: 15px; padding: 12px 14px; border: 1px solid ${failed ? '#D64545' : '#DADDDB'}; border-radius: 12px; outline: none; }
  input:focus { border-color: #17221B; }
  .err { color: #D64545; font-size: 13px; margin: 8px 0 0; }
  button { margin-top: 20px; width: 100%; font: inherit; font-weight: 500; font-size: 15px; padding: 13px; border: 0; border-radius: 999px; background: #17221B; color: #fff; cursor: pointer; }
  button:active { transform: scale(0.98); }
</style>
</head>
<body>
<form method="post" action="/__login">
  <h1>Dieture</h1>
  <p>App prototype · private preview</p>
  <label for="pw">Password</label>
  <input id="pw" name="password" type="password" autocomplete="current-password" autofocus required>
  ${failed ? '<div class="err" role="alert">That password isn’t right. Try again.</div>' : ''}
  <input type="hidden" name="next" value="${escapeHtml(next)}">
  <button type="submit">View prototype</button>
</form>
</body>
</html>`;
  return new Response(html, {
    status: 401,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}

export default async function middleware(request) {
  const url = new URL(request.url);

  // Install files (app name, icons, service worker) hold nothing private, and
  // browsers fetch the manifest without cookies, so they skip the gate.
  if (url.pathname === '/manifest.webmanifest' || url.pathname === '/sw.js' || url.pathname.startsWith('/icons/')) return;

  if (url.pathname === '/__logout') {
    return new Response(null, {
      status: 303,
      headers: { location: '/', 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` },
    });
  }

  if (url.pathname === '/__login' && request.method === 'POST') {
    const form = await request.formData();
    const next = safeNext(form.get('next'));
    if ((await sha256(String(form.get('password') || ''))) !== PASS_HASH) return loginPage(next, true);
    return new Response(null, {
      status: 303,
      headers: {
        location: next,
        'cache-control': 'no-store',
        'set-cookie': `${COOKIE}=${SESSION}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }

  if (cookieValue(request, COOKIE) === SESSION) return; // signed in: serve the file as usual

  return loginPage(url.pathname + url.search, false);
}
