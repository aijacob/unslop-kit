---
name: unslop-security
description: Reviews and hardens the security of a website or web app the user owns, covering secrets, access control, sign-in, two-factor authentication, sessions, rate limiting, input handling, security headers, audit and IP logging, dependencies, privacy and WordPress hardening, with a secret and risky-code scanner and a header grader. Use when the user asks for a security check, audit or hardening, to add 2FA, rate limits, login protection, audit logs or IP logging, to secure a form, API, admin area or WordPress site, or before shipping generated code that handles accounts or personal data.
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/scripts/secret-scan.mjs" *)
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# Unslop Security

Part of unslop-kit by Athul Iyju Jacob. Generated code looks finished long before it is safe: keys pasted into the frontend, a login with no attempt limit, SQL joined from strings, an admin page behind nothing but a hidden link. This skill finds those gaps and closes them in layers, so one mistake does not open the whole site.

It is a defensive review of the user's own project. It reads code and configuration, grades response headers and proposes fixes. It never attacks, probes or scans systems the user has not said are theirs, and it is not a penetration test or a guarantee. Say so in every report, and recommend an independent test for anything that holds payments, health data or many accounts.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Is this your site or one you are authorized to review? Without a yes, review only the code they share and run no network checks. [code only]
2. What does it protect: forms, accounts, payments, an admin area? [every form collects personal data; admins exist]
3. Where does it run: host, CDN or WAF, CMS, framework? [read it from the project]
4. Review only, or fix as well? Changes to sign-in, sessions and data handling always wait for approval. [review, then propose fixes]

## Run it

1. **Map the surface.** List every way in: pages and routes, forms, sign-in and password reset, file uploads, the admin area, APIs and webhooks, third-party scripts, cron jobs, and where secrets and personal data live.
2. **Scan the code.** `node "${CLAUDE_SKILL_DIR}/scripts/secret-scan.mjs" <path>` lists committed secrets (masked) and risky patterns with file and line: string-built SQL, raw HTML output, `eval`, disabled TLS checks, weak password hashing, tokens in web storage, debug flags, env files and database dumps in the project. A finding is a prompt to read the line, not proof.
3. **Grade the live headers**, only on a site the user confirmed is theirs: `node "${CLAUDE_SKILL_DIR}/scripts/headers.mjs" https://example.com`. It sends plain GET requests and reports HTTPS, HSTS, CSP, framing, cookies and version leaks.
4. **Review by hand** against [references/checklist.md](references/checklist.md). The scanners cannot see missing access checks, which are the most common serious flaw. For each route and action, ask: who may do this, and where does the server check it?
5. **Report by severity.** Critical (exploitable now, data or accounts at risk), high, medium, low. Each finding has the place, what an attacker could do in one sentence, and the exact fix. Never print a secret in full.
6. **Fix in layers**, with approval for anything that touches sign-in, sessions, permissions or stored data. Use the project's framework features and maintained libraries, never hand-written crypto.
7. **Verify.** Rerun the scanners, test the fix as the wrong user and as no user, and confirm nothing else broke.

If you find a live secret: tell the user at once, treat it as leaked, and have them rotate it at the provider. Removing it from the file is not enough because it stays in git history and in every clone.

## The layers

Each has a reference with the details and working examples.

| Layer | What good looks like | Reference |
|---|---|---|
| Access control | Every request is checked on the server against the signed-in user's rights, and denied by default | [checklist.md](references/checklist.md) |
| Sign-in and 2FA | Strong password storage, two-factor sign-in with passkeys or an authenticator app, safe recovery, sessions that expire | [auth-and-2fa.md](references/auth-and-2fa.md) |
| Rate limiting | Limits on sign-in, reset, sign-up, codes, forms and costly endpoints, per account and per IP | [rate-limits.md](references/rate-limits.md) |
| Audit and IP logging | Security events recorded with time, actor, IP and outcome, kept safe, watched, and deleted on schedule | [logging.md](references/logging.md) |
| Headers and transport | HTTPS only, HSTS, a real Content Security Policy, safe cookies, no version leaks | [headers.md](references/headers.md) |
| Input and output | Parameterized queries, output escaped for its context, uploads restricted, CSRF protection on | [checklist.md](references/checklist.md) |
| Secrets and dependencies | Nothing secret in code or the frontend, dependencies patched and pinned | [checklist.md](references/checklist.md) |
| Privacy | Collect less, say what is collected, keep it only as long as needed | [privacy.md](references/privacy.md) |
| WordPress and Elementor | Updates, few plugins, two-factor admins, login limits, locked-down config and uploads | [wordpress.md](references/wordpress.md) |

## Rules

- **The server decides.** Hiding a button, disabling a field or checking a role in JavaScript protects nothing. Every check that matters runs on the server.
- **Deny by default.** A new route is private until someone decides otherwise.
- **Do not invent crypto, sessions or sign-in.** Use the framework's own, or a maintained library or provider.
- **Not every key is a secret.** Publishable keys made for the browser (a Stripe publishable key, a form service's public access key, an analytics ID) are fine in frontend code. A key that can spend money, read private data or send mail is not.
- **Do not weaken a control to make something work.** No `unsafe-inline` to silence a CSP error, no disabled certificate checks, no wildcard CORS with credentials. Fix the cause.
- **Logs are sensitive too.** Never log passwords, codes, tokens or full card numbers. An IP address is personal data in many jurisdictions.
- **Say what you did not check.** A code review cannot see the host's configuration, the DNS, the backups or what other plugins do.

## Before you hand over

- Every finding names a real line or setting you read. Nothing is assumed from the framework's reputation
- No secret appears in full in the report, in a commit or in a log
- Every fix was tested as an unauthorized user, and the scanners were rerun
- The report says what was not checked and that this is not a penetration test
- No em dashes, exclamation marks or scare language. State the risk plainly

## Checklist

- [ ] Authorization confirmed before any network check
- [ ] Surface mapped: routes, forms, sign-in, uploads, admin, APIs, third-party scripts, secrets
- [ ] secret-scan run, every high finding read and resolved or explained
- [ ] Access checked on the server for every route and action, deny by default
- [ ] Passwords hashed with Argon2id or bcrypt, two-factor sign-in available and required for admins
- [ ] Sessions in Secure, HttpOnly, SameSite cookies, rotated on sign-in, ended on sign-out and password change
- [ ] Rate limits on sign-in, reset, sign-up, code entry, forms and costly endpoints
- [ ] Queries parameterized, output escaped, uploads restricted, CSRF protection on
- [ ] HTTPS only, HSTS, CSP, nosniff, framing, referrer and permissions headers set
- [ ] Security events logged with IP and outcome, no secrets in logs, retention set
- [ ] Dependencies patched, debug off, no env files, dumps or backups reachable
- [ ] Privacy notice matches what is collected, including IP addresses
