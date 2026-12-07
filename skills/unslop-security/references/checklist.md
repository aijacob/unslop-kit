# Security checklist

Work through every section that applies. Each line is a question to answer by reading the code or configuration, not by assuming. The areas follow the OWASP Top 10 and the OWASP Application Security Verification Standard; use those for depth.

## Access control

- Is every route, API endpoint and server action checked on the server for a signed-in user and for that user's right to do it? Checks in the browser do not count.
- Are routes private by default, with public ones listed on purpose?
- Can a user read or change another user's record by changing an ID in the URL or the request body? Every query for user-owned data filters by the signed-in user.
- Are admin functions checked for the admin role on each request, not only hidden from the menu?
- Are files that need permission served through a check, not from a guessable public URL?
- Do webhooks verify the sender's signature before acting?
- Are the database's own rules on (row-level security in hosted databases), and is the service key kept on the server only?

## Sign-in, sessions and recovery

Details in [auth-and-2fa.md](auth-and-2fa.md).

- Are passwords hashed with Argon2id or bcrypt by a maintained library?
- Is two-factor sign-in available, and required for admins?
- Do sign-in, sign-up and reset give the same answer whether or not the account exists?
- Are reset links single-use, short-lived and random?
- Do sessions live in Secure, HttpOnly, SameSite cookies, rotate on sign-in and end on sign-out and password change?

## Rate limits and abuse

Details in [rate-limits.md](rate-limits.md).

- Are sign-in, reset, sign-up, code entry, contact forms and costly endpoints limited per account and per IP?
- Do limits answer with 429 and Retry-After, and are hits logged?
- Do public forms have a honeypot or another bot check?

## Input and output

- **SQL.** Is every query parameterized or built by the ORM? No string joining or interpolation of request data.
- **HTML output.** Is every value escaped for where it lands (HTML, attribute, URL, JavaScript)? Is raw HTML output (`innerHTML`, `dangerouslySetInnerHTML`, `v-html`) fed only sanitized content?
- **CSRF.** Do state-changing requests need a CSRF token or rely on SameSite cookies plus an origin check? Are GET requests free of side effects?
- **Uploads.** Is the type checked by content, not only by extension? Is there a size limit, a random stored name, storage outside the web root or on object storage, and no way to run an uploaded file?
- **Redirects.** Do redirect targets come from an allowlist, never straight from a parameter?
- **Server-side requests.** If the server fetches a URL a user supplies, are internal addresses blocked and the scheme limited to https?
- **Commands and paths.** Is user input ever passed to a shell, to `eval`, to a file path or to an include? Replace with fixed choices.
- **Validation.** Is every input validated on the server for type, length and range, whatever the browser already checked?
- **Errors.** Do users see a plain message while the stack trace goes only to the log?

## Secrets and configuration

- Are secrets out of the repository, out of frontend bundles and out of public files? Check git history as well as the current files.
- Are they loaded from environment variables or a secret manager, with different values for development and production?
- Is anything prefixed for the browser (`NEXT_PUBLIC_`, `VITE_`, `PUBLIC_`) safe to publish?
- Is debug mode off in production, with no directory listing, sample files, `phpinfo`, database tools or backups reachable?
- Do the database and other services accept connections only from the application, with least-privilege accounts?
- Is every default password changed?

## Transport and headers

Details in [headers.md](headers.md).

- Is the whole site HTTPS, with HTTP redirecting and HSTS set?
- Is there a Content Security Policy, and are nosniff, framing, referrer and permissions headers present?
- Is CORS limited to named origins, never a wildcard with credentials?

## Frontend

- Are third-party scripts few, loaded from their official host, and pinned with an integrity hash where the file is versioned?
- Are tokens kept out of `localStorage` and `sessionStorage`?
- Do `postMessage` handlers check the sender's origin?
- Are forms posted over HTTPS to an endpoint you control or a service you chose, with no personal data in URLs?

## Logging and monitoring

Details in [logging.md](logging.md).

- Are sign-ins, failures, permission changes, admin actions and exports logged with time, account, IP and outcome?
- Are logs free of passwords, codes, tokens and card numbers?
- Does someone get alerted on bursts of failures or a new admin?
- Is there a retention period, and are logs stored where an attacker on the web server cannot erase them?

## Dependencies and supply chain

- Is there a lockfile, and are dependencies installed from it in CI and production?
- Does `npm audit`, `composer audit` or the platform's equivalent run on every change, and are known vulnerabilities patched?
- Are unused packages, plugins and themes removed?
- Are CI actions and container images pinned to exact versions or commit hashes, with least-privilege tokens?
- Do deploy credentials live only in the CI secret store, limited to what the deploy needs?

## Data and recovery

Details in [privacy.md](privacy.md).

- Is personal data limited to what is used, encrypted in transit, and encrypted at rest where the platform supports it?
- Are backups automatic, stored off the server, encrypted, and has a restore been tested?
- Is there a short written plan for an incident: who is told, how keys are rotated, how users are notified?
