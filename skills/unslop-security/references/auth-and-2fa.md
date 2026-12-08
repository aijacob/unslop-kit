# Sign-in, two-factor authentication and sessions

Use the framework's own authentication, a maintained library or an identity provider. This page is what to check in whichever you use, and what to ask for when adding two-factor sign-in.

## Passwords

- Minimum length 12 characters, maximum at least 64. Allow every character, including spaces. No composition rules ("one capital, one symbol") and no forced periodic changes; change a password when there is a sign of compromise.
- Check new passwords against a list of breached passwords and reject matches.
- Allow paste and password managers. Blocking them weakens security and fails WCAG 2.2 criterion 3.3.8.
- Store only a hash made by a maintained library: **Argon2id** (at least 19 MiB of memory, 2 iterations, 1 thread, as the OWASP Password Storage Cheat Sheet recommends), or **bcrypt** at cost 10 or higher (it ignores everything after 72 bytes). The library adds a unique salt. Never MD5, SHA-1 or a single round of SHA-256.
- In PHP use `password_hash()` and `password_verify()`, and rehash on sign-in when `password_needs_rehash()` says so.

## Answers that do not leak

- Sign-in failure: one message for a wrong email and a wrong password, such as "Email or password is incorrect".
- Sign-up and reset: "If an account exists for that address, we have sent a link." Do not confirm which emails are registered.
- Take about the same time on both paths: hash a dummy password when the account does not exist.

## Two-factor sign-in

Offer the strongest method the audience can use, in this order:

1. **Passkeys (WebAuthn).** Resistant to phishing, nothing to type. Use the platform's or a maintained library's implementation. Can serve as the only factor or as the second.
2. **Authenticator app codes (TOTP).** Works everywhere and needs no phone signal.
3. **Codes by email or SMS.** Better than nothing, weakest of the three: SMS can be intercepted by SIM swap, and email is only as safe as the mailbox. Use as a fallback, not the default for admins.

Require two-factor sign-in for every admin and staff account. Offer it to everyone else, and give new admins a short grace period to enrol.

### Authenticator app codes done right

A reference implementation, tested against the RFC 6238 vectors, is in [assets/totp.mjs](../assets/totp.mjs).

- **Secret.** 20 random bytes from a cryptographic generator, shown as base32 and as a QR code of an `otpauth://totp/` URI. Encrypt it at rest and never show it again after enrolment.
- **Parameters.** 6 digits, 30-second step, SHA-1. These are what authenticator apps expect.
- **Enrolment.** Turn the factor on only after the user enters one valid code, so a mistyped setup cannot lock them out.
- **Checking.** Accept the current step and one step either side for clock drift. Compare in constant time.
- **No replay.** Remember the step of the last accepted code per account and refuse that step or any earlier one.
- **Attempts.** Limit code entry per account, for example 5 tries, then a growing delay (see [rate-limits.md](rate-limits.md)). Six digits can be guessed without a limit.

### Recovery

- Give 10 single-use recovery codes at enrolment, each from a cryptographic generator. Show them once, store only hashes, delete each when used, and let the user regenerate the set (which cancels the old one).
- Turning two-factor sign-in off, or changing the device, needs a current code, a recovery code or a fresh passkey check.
- A password reset must not skip the second factor.
- Support-assisted reset needs identity checks agreed in advance and is logged.
- Email the user on every change: factor added, removed, recovery codes regenerated.

### Step-up and remembered devices

- Ask for the second factor again before sensitive actions: changing email or password, changing payout details, exporting data, deleting the account, creating API keys.
- "Remember this device for 30 days" stores a random token in a cookie, tied to the account on the server, listed in the account's settings and revocable.

## Password reset

- The link carries a random token of at least 128 bits. Store only its hash. It works once and expires in 15 to 60 minutes.
- Using it ends every other session and cancels other outstanding reset links.
- Send the link only to the address on the account, and rate-limit the request per account and per IP.

## Sessions

- The session ID is long and random, created by the framework. Keep it in a cookie with `Secure`, `HttpOnly` and `SameSite=Lax` (or `Strict`), ideally with the `__Host-` name prefix.
- Issue a new session ID on sign-in and whenever the user's rights change.
- Set an idle timeout and an absolute lifetime. Shorter for admin areas (for example 30 minutes idle), longer for low-risk accounts.
- Sign-out and password change end the session on the server, not only in the browser.
- Show users their active sessions with device, approximate location from IP and last use, and let them end the others.

## Tokens instead of sessions

- Keep access tokens short-lived (5 to 15 minutes) with a refresh token that rotates and can be revoked.
- Verify the signature, the algorithm you expect, the expiry, the issuer and the audience on every request. Never accept `none`.
- Do not keep tokens in `localStorage`. Use an HttpOnly cookie or memory.

## Sign-in with another provider

- Use the authorization code flow with PKCE and a `state` value. Match redirect URIs exactly.
- Treat the provider's email as verified only if the provider says it is.

## Accessible authentication

- No puzzle that depends on memory or transcription without an alternative. Passkeys, paste and password managers satisfy WCAG 2.2 criterion 3.3.8.
- Code inputs use `inputmode="numeric"` and `autocomplete="one-time-code"`.
