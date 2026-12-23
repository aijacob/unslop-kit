---
name: unslop-gate
description: Runs the final check before work ships or is handed over, combining every installed unslop-kit scanner (design slop, AI copy tells, secrets and risky code, SEO, page speed) into one pass or fail verdict, then walks the checks no script can do. Use when the user asks "is this ready to ship", for a final review, pre-launch or pre-merge check, a quality gate or CI check, or at the end of any unslop-kit skill's work to prove its own output is clean.
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/scripts/gate.mjs" *)
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# Unslop Gate

Part of unslop-kit by Athul Iyju Jacob. Every skill in the kit is held to its own rules. The gate is how: one command that runs each scanner on the finished files and refuses to pass while a blocking finding stands. It is the last step of a job, and it can run in CI.

A pass means the scanners found nothing blocking in what they can read. It does not mean the work is good, accessible or secure; those need the manual checks below, and the report must say which of them were done.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Run it

1. **Scope.** Gate the files that were changed, or the folder that ships. Do not gate dependencies, build output or documentation that quotes slop as examples.
2. **Run.** `node "${CLAUDE_SKILL_DIR}/scripts/gate.mjs" <file-or-folder>`. It runs every scanner whose skill is installed beside this one:

   | Check | Skill | Blocks on | Warns on |
   |---|---|---|---|
   | design | `unslop-pro` | Gradient text, glows, `transition: all`, hover jumps, removed focus outlines, clickable divs, placeholder images | Every other visual tell |
   | copy | `unslop-copy` | Em dashes, hype, stock phrases, exclamation marks, greetings, fake proof, false urgency, placeholders | Emoji, Title Case, intensifiers, generic buttons, middle-dot meta strings |
   | security | `unslop-security` | High findings: secrets, string-built SQL, unescaped output, disabled TLS checks | Medium and low findings |
   | seo | `unslop-seo` | Errors: no title, description, lang, viewport, h1 or alt, JSON-LD that does not parse | Warnings |
   | perf | `unslop-perf` | Nothing | Warnings |

   A check whose skill is missing is reported as `not installed`, and one that found no file it can read as `nothing read`. Both are gaps to tell the user about, never a pass, and a run where nothing at all was read fails.
3. **Fix every blocking finding**, then rerun. Fix the cause with the skill that owns it; do not edit text to dodge a pattern.
4. **Read the warnings.** Each one is fixed or explained in a line in the report. `--strict` makes warnings fail too; use it for new work.
5. **Do the manual checks** below that apply.
6. **Report** the verdict, what was fixed, what warnings remain and why, which manual checks were done and which were not.

Each area also gets a score out of 100, and the run gets their average: a blocking finding costs 15 points, a warning 3. The score is for seeing progress between rounds and for a before and after line in the report. The verdict still comes from the blocking findings, not the score.

Options: `--strict`, `--only design,copy,security,seo,perf`, `--json`, `--max N`. Exit code 0 is a pass, 1 a fail, 2 a wrong call.

## When a finding is wrong

Scanners match patterns, so some findings are false. Do not weaken the gate to get a pass.

- A real brand decision the scanner cannot know (a brand gradient, a display face, an emoji the brand uses as content): add `unslop:allow` on that line with a note saying who decided, and name it in the report.
- A decision that holds for the whole project: the user can record it, with a reason, in `.unslop/scan.json`. `unslop-pro`'s `references/checks.md` shows the format. The gate prints how many findings it allowed; repeat that number in the report.
- A reviewed line that only looks like a secret or a risk: add `secret-scan:allow` on that line with a comment saying why.
- A quoted example of bad copy in documentation: keep it out of the gated scope.
- Never delete a check, lower a threshold or wrap text in tricks to pass.

## Manual checks no script does

- **Rendered.** Open the page at a phone width and a desktop width, in each theme. Nothing overflows, overlaps or jumps. With `unslop-eyes` installed, run its `eyes.mjs`: it measures contrast, overflow, tap targets and focus rings on the rendered page, which this gate cannot.
- **Keyboard.** Tab through everything. Focus is visible, order is logical, nothing traps.
- **Contrast.** Measure text and control colors that changed (with `unslop-a11y`, its contrast script).
- **Facts.** Every number, name, price, date and claim in the copy matches the source the user gave. Nothing invented.
- **Scope.** Nothing was added that was not asked for, and everything outside the change still works: forms submit, tracking fires, links resolve.
- **Access.** On anything with accounts, try each changed route signed out and as the wrong user.
- **The swap test.** Put a competitor's name in place of the product's. If the page still fits, it is still a template.

## In CI

The gate needs only Node.js 20 or newer and makes no network requests.

```yaml
- uses: actions/checkout@v4
- uses: actions/setup-node@v4
  with:
    node-version: 22
- run: node path/to/skills/unslop-gate/scripts/gate.mjs ./site --strict
```

Pin both actions to a commit hash in a real pipeline.

## Before you hand over

- The verdict in your report is the one the script printed, for the scope you name. Never report a pass you did not run
- Checks that were not installed, and manual checks that were not done, are listed as not done
- Remaining warnings each have a one-line reason
- No em dashes, exclamation marks or hype words in the report

## Checklist

- [ ] Scope is the shipped or changed files only
- [ ] Gate run, every blocking finding fixed at its cause, gate rerun
- [ ] Warnings fixed or explained
- [ ] Rendered, keyboard, contrast, facts, scope and access checks done where they apply
- [ ] Report states the verdict, the scope, and what was not checked
