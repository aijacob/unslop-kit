# Audit and IP logging

An audit log answers three questions after something goes wrong: what happened, who did it, and from where. It is separate from application debug logs, and it is written for security events only.

## What to record

| Event | When |
|---|---|
| `signin.success`, `signin.failure` | Every attempt, with the reason for a failure |
| `signout`, `session.ended` | Including sessions ended by a password change or by an admin |
| `2fa.enrolled`, `2fa.removed`, `2fa.failure`, `recovery_code.used` | Every change and every failed code |
| `password.changed`, `password.reset_requested`, `password.reset_completed` | |
| `email.changed`, `profile.security_changed` | |
| `role.changed`, `user.created`, `user.deleted` | Who changed whom, from what to what |
| `admin.action` | Anything done in the admin area that changes data |
| `data.exported`, `data.deleted` | Bulk reads and deletions |
| `api_key.created`, `api_key.revoked` | |
| `rate_limit.hit`, `access.denied` | The key or route that was refused |

## Fields

| Field | Notes |
|---|---|
| `id` | Unique, ordered |
| `at` | UTC timestamp from the server clock |
| `event` | One of a fixed list, like the names above |
| `actor_id` | The signed-in account, or null |
| `target` | What was acted on: an account, record or key ID |
| `ip` | Client IP address, read as described below. Allow 45 characters for IPv6 |
| `user_agent` | Truncated to a sane length, for example 255 characters |
| `request_id` | To join with application and proxy logs |
| `outcome` | `success` or `failure` |
| `reason` | A short code such as `bad_password`, `expired_code`, `not_owner` |
| `meta` | Small structured details, never secrets |

```sql
CREATE TABLE audit_log (
  id          BIGSERIAL PRIMARY KEY,
  at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  event       TEXT NOT NULL,
  actor_id    BIGINT,
  target      TEXT,
  ip          INET,
  user_agent  VARCHAR(255),
  request_id  TEXT,
  outcome     TEXT NOT NULL CHECK (outcome IN ('success', 'failure')),
  reason      TEXT,
  meta        JSONB NOT NULL DEFAULT '{}'
);
CREATE INDEX audit_log_actor_at ON audit_log (actor_id, at DESC);
CREATE INDEX audit_log_ip_at ON audit_log (ip, at DESC);
CREATE INDEX audit_log_event_at ON audit_log (event, at DESC);
```

```js
// One function, called from every place a security event happens.
export async function audit(db, req, { event, actorId = null, target = null, outcome, reason = null, meta = {} }) {
  await db.query(
    `INSERT INTO audit_log (event, actor_id, target, ip, user_agent, request_id, outcome, reason, meta)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [event, actorId, target, req.ip, String(req.get("user-agent") || "").slice(0, 255), req.id || null, outcome, reason, JSON.stringify(meta)],
  );
}
```

## Never log

Passwords (even wrong ones), one-time codes, recovery codes, session IDs, tokens, API keys, full card numbers, security answers, or the full body of a request that might contain them. Log that a code failed, not the code.

## Reading the client IP

- Behind a proxy or CDN, configure the trusted proxy and read the address your server or framework gives you (`req.ip` in Express with `trust proxy` set; `$remote_addr` in nginx with the real IP module). Details in [rate-limits.md](rate-limits.md).
- Do not take the first value of `X-Forwarded-For` on trust. A client can write anything there.
- Record the address as received. Add a country or city lookup only if you use it, and do the lookup from a local database rather than by sending the address to another service.

## Privacy and retention

- An IP address tied to an account or a time is personal data under the GDPR and under many other privacy laws. Say in the privacy notice that you log IP addresses for security, and for how long.
- Set a retention period and enforce it with a scheduled job. A common range for raw security logs is 30 to 180 days. After that, delete the row or shorten the address (drop the last part of an IPv4 address, keep the first 48 bits of an IPv6 address). The right period depends on the law that applies to you; this is not legal advice.
- Limit who can read the log, and log reads of it for sensitive systems.

## Keeping it trustworthy

- Append only. The application's database user can insert into the table and cannot update or delete from it.
- Copy events off the web server as they happen, to a log service or a separate database, so an attacker who takes the server cannot erase them.
- Keep the server clock synchronized.

## Using it

- **Alerts.** Tell a person when there are many sign-in failures for one account or from one IP, a sign-in from a new country for an admin, two-factor sign-in removed, a new admin, a role raised, a large export, or a burst of denied requests.
- **For the user.** Show recent sign-ins and active sessions in account settings with time, device and approximate location, and email them on a sign-in from a new device.
- **Review.** Read the admin actions weekly on a small site. Nobody reading the log is the same as not having one.

## WordPress

WordPress does not keep an audit log by default. Add a maintained activity log plugin that records sign-ins, failures, user and role changes, plugin and theme changes and content edits with the IP address, and set its retention period. The web server's access log also records IP addresses; check its retention with the host.
