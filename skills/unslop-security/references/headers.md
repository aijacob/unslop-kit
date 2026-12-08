# Transport and security headers

Grade a live site you own with `node <skill folder>/scripts/headers.mjs https://example.com`, fix what fails, and grade it again.

## The set

| Header | Value to start from | Why |
|---|---|---|
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Browsers refuse plain HTTP for a year. Add `preload` only when every subdomain is HTTPS for good; it is hard to undo |
| `Content-Security-Policy` | See below | Limits what scripts and resources can load, which contains injected code |
| `X-Content-Type-Options` | `nosniff` | Stops browsers guessing a file's type |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Sends only the origin to other sites |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Turns off features you do not use |
| `Cross-Origin-Opener-Policy` | `same-origin` | Isolates the page from windows it opens. Use `same-origin-allow-popups` with popup sign-in |
| Framing | `frame-ancestors 'self'` in the CSP | Stops other sites framing yours. Add `X-Frame-Options: SAMEORIGIN` for old browsers |

Remove `X-Powered-By` and the version from `Server`. They tell an attacker what to look up.

## Content Security Policy

A policy to start from for a site that loads its own files:

```
default-src 'self';
script-src 'self';
style-src 'self';
img-src 'self' data:;
font-src 'self';
connect-src 'self';
frame-ancestors 'self';
base-uri 'self';
form-action 'self';
object-src 'none';
upgrade-insecure-requests
```

- Add each outside host you really load from to the directive it belongs to, by exact host.
- For inline scripts, use a per-response nonce or a hash. Do not add `'unsafe-inline'` or `'unsafe-eval'` to `script-src`; they remove most of the protection.
- Roll it out as `Content-Security-Policy-Report-Only` first, read what it would block, then enforce.
- Page builders and many WordPress plugins depend on inline scripts and styles, so a strict policy may not be possible there. Still enforce the parts that cost nothing: `frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests`.

## Cookies

- Session cookies: `Secure; HttpOnly; SameSite=Lax; Path=/`, with the `__Host-` name prefix where possible.
- `SameSite=Strict` for admin-only cookies. `SameSite=None; Secure` only for cookies that must be sent from other sites.
- A cookie that scripts must read (a CSRF token, a theme choice) cannot be HttpOnly. Keep nothing sensitive in it.

## CORS

- Answer with one exact allowed origin from a list, never by echoing whatever origin asked.
- `Access-Control-Allow-Origin: *` is for public, read-only resources and must never be combined with credentials.
- CORS is not access control. The server still checks who is asking.

## Where to set them

**nginx**

```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;
add_header Content-Security-Policy "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests" always;
server_tokens off;
```

An `add_header` inside a `location` block replaces the ones inherited from above, so repeat them or use an include.

**Apache, in `.htaccess`** (needs `mod_headers`)

```apache
<IfModule mod_headers.c>
  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"
  Header always set X-Content-Type-Options "nosniff"
  Header always set Referrer-Policy "strict-origin-when-cross-origin"
  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=()"
  Header always set Content-Security-Policy "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests"
  Header always unset X-Powered-By
</IfModule>
```

**Next.js, in `next.config.js`**

```js
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

module.exports = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};
```

A CDN or host dashboard can set the same headers when you cannot edit server files.

## Also

- Redirect every HTTP request to HTTPS with a 301, and renew certificates automatically.
- Publish `/.well-known/security.txt` with a `Contact:` line and an `Expires:` date, so people who find a problem know where to report it.
