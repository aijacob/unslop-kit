# Contributing

Thanks for helping make generated UI less generic.

## Ways to help

- **Report slop the skills miss.** Open an issue with a screenshot or a snippet, what gives it away, and what a designer would do instead.
- **Report false positives.** A finding that flags something good is a bug. Include the file and line.
- **Improve a skill.** Keep the voice: plain sentences, exact values, no hype, no em dashes.
- **Add a skill.** Open an issue first to agree on scope, so skills do not overlap.

## Rules for changes

1. Fork, branch, change.
2. Run `npm test`. A new script or scanner check gets tests in `tests/`.
3. Scripts use Node built-ins only and make no network requests. `tests/supply-chain.test.mjs` enforces this, and any change to its allowlists needs a reason in the pull request.
4. Never commit a string shaped like a real credential, even a fake one. Build test values at run time, as `tests/security.test.mjs` does.
5. A `SKILL.md` keeps its frontmatter (`name` matching the folder, a `description` under 1024 characters that says what it does and when to use it, the `metadata` block) and its `Ask first` and `Before you hand over` sections.
6. Every link in a skill resolves inside that skill's folder, because each skill is installed on its own.
7. Contribute only work that is your own or that you have the right to license here. Do not paste text or code from other projects.
8. After changing a demo page or a scanner's output, rebuild the images with `npm run screenshots` (needs Playwright).
9. Add a line to `CHANGELOG.md`.

## Running the scripts

Node.js 20 or newer. On Windows, use PowerShell or Git Bash; every script runs with `node` and needs no shell tools.
