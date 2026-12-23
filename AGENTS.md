# AGENTS.md

Instructions for coding agents (Codex, Cursor, OpenCode, Gemini CLI, Claude Code and others) working with unslop-kit by Athul Iyju Jacob.

## Using the skills in your own project

Install with `npx skills add aijacob/unslop-kit`, or copy the folders under `skills/` into your agent's skills folder. Each folder holds a `SKILL.md` with a description of when to use it. Read the one that fits the request before you start, and follow its steps. Start with:

- `unslop-brief` to record the user's decisions in `.unslop/brief.md`, which every other skill reads first
- `unslop-eyes` to look at the rendered page before and after any UI change
- `unslop-fix` to run the whole see, fix and verify loop
- `unslop-gate` to get one pass or fail verdict at the end

Whatever the request, run the scanner of a skill before you judge by reading, and put its receipt in your report. If it could not run, the report says so on the first line.

The scripts need Node 20 or newer and no dependencies. Only `unslop-eyes`, `unslop-responsive` and `save-page.mjs` need Playwright.

## Working on this repository

- `npm test` runs the whole suite. It must pass before any change is done.
- Every script is plain ES modules with Node built-ins only. No dependencies, no network except `headers.mjs`, no `eval`. `tests/supply-chain.test.mjs` enforces this.
- Every skill keeps the house layout: frontmatter with name, description, license and metadata, then `## Ask first`, the steps, `## Before you hand over` and `## Checklist`. `tests/skills.test.mjs` enforces it.
- House style for every text: no em dashes, no exclamation marks, no hype words, sentence case headings, plain verbs.
- When you add a check to `slop-scan.mjs`, add its row to `skills/unslop-pro/references/checks.md` and a trigger to `tests/slop-scan.test.mjs`. A check in `looks.mjs` needs samples it must catch and close relatives it must leave alone, in `tests/looks.test.mjs`. When you add a finding to `eyes.mjs`, add a hint in `HINTS` and a row in the eyes `SKILL.md`.
- In a `SKILL.md`, write script paths as `"${CLAUDE_SKILL_DIR}/scripts/name.mjs"`. In `references/`, where the variable is not filled in, write `<skill folder>`.
- A script that finds nothing to read says so and never exits 0.
- `examples/after.html` must stay clean: `npm run gate -- examples/after.html --strict` and `npm run eyes -- examples/after.html --strict --states --stress`, in both themes.
- Versions in `package.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json` and every `SKILL.md` move together.
