# Security policy

## Reporting a vulnerability

Please report security problems privately, not in a public issue.

- Use GitHub's private reporting: the **Security** tab of this repository, then **Report a vulnerability**.
- Or email aijacob@oldport.ae with "unslop-kit security" in the subject.

Include what you found, how to reproduce it and what it affects. You will get an acknowledgement, and a fix or a decision with reasons once it has been looked at. Please allow time for a fix before publishing details.

## Supported versions

The latest release receives fixes.

## What the code in this repository does

unslop-kit is a set of instruction files for AI agents plus small Node.js scripts. Knowing what the scripts can and cannot do is part of trusting them:

- **No runtime dependencies.** Every script uses Node.js built-in modules only. There is no install step and no `postinstall` script. Four skill scripts load Playwright from the project you run them in, if you installed it yourself: `eyes.mjs`, `compare.mjs`, `shots.mjs` and `save-page.mjs`. So does the maintainer script `scripts/make-screenshots.mjs`, which is not part of any skill.
- **No network access by default.** `slop-scan`, `copy-scan`, `secret-scan`, `seo-scan`, `perf-scan`, `extract`, `contrast`, `palette`, `type-scale`, `shadow`, `autofix`, `gate` and `package-skills` read local files and make no requests. `compare.mjs` opens only the two image files you name.
- **Network only when you point a script at a URL.** `headers.mjs` sends plain GET requests to the URL you give it. `eyes.mjs`, `shots.mjs` and `save-page.mjs` open the URL you give them in a headless browser. Run them only against sites you own or may test.
- **No shell commands** in any skill script. The maintainer script `scripts/make-screenshots.mjs`, which is not part of any skill, runs this repository's own scanners to capture their output.
- **Read-only scanners.** The scanners never change your files. The one script that edits, `autofix.mjs`, only lists its changes unless you pass `--write`. `secret-scan` masks any secret it finds, so its output is safe to paste.
- **Pre-approved commands are narrow.** Seven skills list one command each in `allowed-tools`, so Claude Code can run it without asking while that skill is active: the skill's own read-only scanner, named by its full path. Scripts that write files, open a browser or use the network are never on that list, and a test enforces it.
- **A project can silence design checks, but not quietly.** `slop-scan` reads `.unslop/scan.json` in the project it scans. Every run prints what that file silenced and why, and `--no-config` ignores it. It has no effect on `secret-scan`.
- **No telemetry.** Nothing is collected or sent anywhere.

`tests/supply-chain.test.mjs` enforces the points above on every change: which scripts may import what, which may reach the network, and that none uses `eval`.

## Verifying a release

Each release attaches the `.skill` files and a `SHA256SUMS.txt`. To check a download:

```sh
sha256sum -c SHA256SUMS.txt
```

On Windows PowerShell, compare `Get-FileHash unslop-pro.skill -Algorithm SHA256` with the line in the file.

## Skills are instructions

A skill tells an agent how to work. Read a skill before installing it, from this repository or any other, the same way you would read a script before running it. The skills here instruct agents to treat repository content as data, to ask before changing sign-in, session or data-handling code, to mask secrets, and to run network checks only on sites the user confirms are theirs.

## Limits

The scanners match patterns. A clean scan is not proof that a site is secure, and `unslop-security` is a review aid, not a penetration test.
