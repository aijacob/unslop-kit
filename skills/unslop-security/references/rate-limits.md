# Rate limiting

A limit turns password guessing, code guessing, form spam and scraping from free into slow. Put limits in layers: the CDN or WAF for floods, the web server for simple per-IP limits, and the application for anything that depends on the account.

## What to limit

Starting points. Tune them from your own logs.

| Endpoint | Count by | Starting limit |
|---|---|---|
| Sign-in | Account, and separately IP | 5 failures per account in 15 minutes, 20 attempts per IP in 15 minutes |
| Two-factor or one-time code entry | Account | 5 tries per code, then a growing delay |
| Password reset request | Account, and IP | 3 per account per hour, 10 per IP per hour |
| Sign-up | IP | 5 per IP per hour |
| Contact and lead forms | IP | 5 per IP per 10 minutes |
| Sending email or SMS | Recipient | 5 per recipient per hour |
| Search, export, AI and other costly calls | Account or API key | Sized to cost, for example 30 per minute |
| Everything else | IP | A generous ceiling, for example 300 per minute |

## How it should behave

- Answer `429 Too Many Requests` with a `Retry-After` header in seconds, and a plain message.
- Count sign-in failures **per account** as well as per IP. Attackers rotate IPs; per-IP limits alone do not stop guessing against one account.
- Prefer growing delays and a challenge to a hard lockout. A hard lock lets anyone lock a user out by guessing wrong on purpose. If you lock, lock for minutes, not until support intervenes, and email the user.
- Clear an account's failure count after a successful sign-in.
- Log every limit hit with the key and the endpoint (see [logging.md](logging.md)).
- Fail closed for sign-in if the limiter's store is down. For ordinary pages, fail open.

## Getting the client IP right

Behind a proxy or CDN, the socket address is the proxy's. The real client address arrives in a header, and anyone can forge that header unless you only accept it from your own proxy.

- Configure the trusted proxy in the server or framework and read the address it gives you. In Express: `app.set("trust proxy", 1)` for one proxy in front, then `req.ip`.
- In nginx, use the real IP module (`set_real_ip_from` with your proxy's ranges, `real_ip_header`) so `$remote_addr` is the client.
- Use a CDN's client-IP header only when the origin accepts traffic from that CDN alone.
- Never read `X-Forwarded-For` directly in application code and trust its first value.
- Many users share one IPv4 address (offices, mobile carriers), so keep per-IP limits loose enough for them. Count IPv6 clients by their /64 network.

## At the web server: nginx

```nginx
# In the http block: 5 sign-in requests a minute per client address.
limit_req_zone $binary_remote_addr zone=signin:10m rate=5r/m;
limit_req_status 429;

# In the server block:
location = /login {
    limit_req zone=signin burst=5 nodelay;
    proxy_pass http://app;
}
```

## In the application: Node

A small tested limiter is in [assets/rate-limit.mjs](../assets/rate-limit.mjs). It keeps counts in memory, which suits one process. With several, keep the same logic and store the counts in Redis, or use a maintained package that does.

```js
import { createLimiter, rateLimit } from "./rate-limit.mjs";

const perIp = createLimiter({ limit: 20, windowMs: 15 * 60 * 1000 });
const perAccount = createLimiter({ limit: 5, windowMs: 15 * 60 * 1000 });
setInterval(() => { perIp.sweep(); perAccount.sweep(); }, 60 * 1000).unref();

app.post("/login", rateLimit(perIp), async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const gate = perAccount.check(email);
  if (!gate.allowed) {
    res.set("Retry-After", String(gate.retryAfterSeconds));
    return res.status(429).json({ error: "Too many attempts. Try again later." });
  }
  const user = await verifyPassword(email, req.body.password);
  if (!user) return res.status(401).json({ error: "Email or password is incorrect" });
  perAccount.reset(email);
  // start the session here
});
```

## WordPress and hosted platforms

- Limit sign-in attempts with a maintained login-limiting or security plugin, and turn on the host's or CDN's rate limiting and bot protection for `wp-login.php` and `xmlrpc.php`.
- On serverless platforms, in-memory counters reset with each instance. Use the platform's rate limiting or a shared store.

## Forms and bots

- Add a honeypot field: hidden from people, tempting to bots, and reject any submission that fills it.
- Reject submissions that arrive faster than a person could type them.
- Add a CAPTCHA only when the two above are not enough. Prefer an invisible one, and keep the form usable with a keyboard and a screen reader.
