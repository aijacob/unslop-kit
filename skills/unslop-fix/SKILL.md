---
name: unslop-fix
description: Runs the whole see, fix and verify loop on a UI until it is clean. Looks at the rendered page, gathers every finding from the eyes and the scanners, applies the safe mechanical fixes automatically, hands each remaining finding to the skill that owns it, then looks again and repeats, with a checkpoint before every round and proof at the end. Use when the user says "fix everything", "fix it all", "make it pass", "clean this up end to end", "do the whole thing", or wants a page taken from broken or sloppy to shippable in one go.
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# Unslop Fix

Part of unslop-kit by Athul Iyju Jacob. The other skills each fix one kind of problem. This one runs them as a loop: see the page, list everything wrong, fix it in the right order, look again, and stop only when the page passes or a decision needs the owner. It ends with before and after pictures as proof.

"Everything" means everything that can be found and safely fixed. It never means inventing facts, changing what the product is, or touching what the user marked off limits.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. How far may I go: mechanical fixes only, fixes that keep the design, or a redesign where the page needs it? [fixes that keep the design; propose anything bigger]
2. What is off limits? [forms, tracking, analytics, and anything the brief lists]
3. Is the project in git, or should I keep backup copies? [use git if it is there, otherwise keep `.bak` copies]
4. Stop and ask at each round, or run to the end and report? [run to the end, stopping only for owner decisions]

## The loop

Run at most three rounds. A round that finds nothing new to fix ends the loop.

### 1. Checkpoint

Make the work reversible before touching anything. In a git project, commit or stash the current state, or work on a new branch. Without git, copy the files you will change. Say where the checkpoint is.

Then record what the page does: `node "${CLAUDE_SKILL_DIR}/scripts/preserve.mjs" snapshot <path>`. It writes `.unslop/preserve.json` with every link, form, field, button, id, event handler, accessible label, heading and script. A visual fix may change every class; it may not lose one of these.

### 2. See

With `unslop-eyes` installed: `node "${CLAUDE_SKILL_DIR}/../unslop-eyes/scripts/eyes.mjs" <url-or-file> --out eyes/before --states --stress`. Open the marked screenshots and the plain ones. Keep this folder; it is the "before" for the final proof.

With `unslop-gate` installed: `node "${CLAUDE_SKILL_DIR}/../unslop-gate/scripts/gate.mjs" <path>` for the findings a browser cannot see in the page: copy tells, secrets, SEO tags, page weight.

If neither is installed, say so and audit by reading the code and the page, naming that as a limit.

### 3. Sort

Put every finding in one list and sort it into four piles:

| Pile | What goes in it | What happens |
|---|---|---|
| Mechanical | Fixes with one right answer and no judgement | Applied by `autofix.mjs` |
| Owned | Findings a skill in the kit knows how to fix | Fixed in the order below |
| Decisions | Anything with two legitimate answers, any claim that needs confirming, any brand choice | Asked, never guessed |
| Left alone | Brand decisions the scanners cannot know, findings in off-limits areas | Listed in the report with the reason |

### 4. Fix the mechanical pile

`node "${CLAUDE_SKILL_DIR}/scripts/autofix.mjs" <path>` lists what it would change. Read the list, then add `--write` to apply it (`--backup` keeps `.bak` copies). It fixes only:

| Fix | What it does |
|---|---|
| `transition-all` | `transition: all` becomes a named list of cheap properties |
| `ease-in` | `ease-in` on transitions becomes one ease-out curve |
| `reduced-motion` | Adds a `prefers-reduced-motion` rule where motion exists without one |
| `img-lazy`, `iframe-lazy` | Lazy loading for images after the first, and for iframes |
| `charset`, `viewport` | Adds the two meta tags a page cannot work without |
| `lang` | Sets `<html lang>`, only when you pass `--lang` with the page's language |

It is idempotent and never touches copy, color, layout or scripts.

### 5. Fix the owned pile, in this order

Earlier layers change what later ones see, so keep the order.

1. **Broken first:** script errors, failed requests, broken images, sideways scroll. Nothing else can be judged until the page works.
2. **Security:** secrets, unescaped output, string-built SQL (`unslop-security`). Changes to sign-in, sessions or stored data wait for approval.
3. **Structure and access:** labels, names, alt text, heading order, focus rings, tap targets, contrast (`unslop-a11y`).
4. **Layout at every width** (`unslop-responsive`).
5. **Design slop,** in the eight layers: structure, space, type, color, components, words, imagery, motion (`unslop-pro`, with the design skills: `ui-dark-mode` for dark themes, `ui-depth` for shadows and light, `ui-imagery` for icons and pictures, `ui-rtl` for right-to-left versions, and `ui-details` as the last pass).
6. **Search and speed:** tags, structured data, image weight, blocking scripts (`unslop-seo`, `unslop-perf`).

When a skill named here is not installed, do that step from this list's own description and say the specialist skill was not available.

Fix causes, not symptoms: one token or shared rule, not forty overrides. Never edit text or code only to dodge a scanner's pattern.

### 6. See again

Rerun the eyes into `eyes/after` and the gate on the changed files. Compare each width: `node "${CLAUDE_SKILL_DIR}/../unslop-eyes/scripts/compare.mjs" eyes/before/1440.png eyes/after/1440.png --out eyes/after/diff-1440.png`. Open the diff. Red belongs only where you meant to change something.

- New findings that your own fixes caused are fixed in the same round.
- If a fix made something worse and you cannot repair it, restore that file from the checkpoint and report it.
- `node "${CLAUDE_SKILL_DIR}/scripts/preserve.mjs" check <path>` must pass. Anything it lists as lost is put back in the same round.
- Findings still open go back to step 3 for the next round.

### 7. Fresh eyes

Before you stop, get a review from something that did not make the change. Follow [references/fresh-eyes.md](references/fresh-eyes.md): a subagent, or a separate step of your own, sees only the after screenshots and the brief and says what it sees. Fix what it raises in one short round, or list it in the report.

### 8. Stop

Stop when the eyes and the gate pass, when a round fixes nothing new, after three rounds, or when what is left needs the owner. Do not loop on a finding you cannot fix; report it.

## Report

Lead with the verdict and anything waiting on the owner. Then:

- Before and after: finding counts per width, the gate score before and after, and where the screenshots and diffs are
- The preserve check result, and the fresh-eyes answer to "what is this and what should I do next"
- What was fixed, grouped by pile and skill, with the files touched
- What was left alone and why
- Decisions needed, each with the options
- What could not be checked
- Where the checkpoint is and how to undo everything

## Rules

- **Reversible or not at all.** No fix before a checkpoint exists.
- **Smallest change that fixes the cause.** A fix loop is not a licence to redesign.
- **Off limits stays off limits,** even when a scanner complains about it.
- **Never invent to pass.** No made-up alt text for an image you have not seen, no invented description, title or claim. Ask, or write what is plainly true from the page.
- **A pass is a claim about this run.** Report the verdict the scripts printed, for the scope you name.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Checkpoint made and its location stated, preserve snapshot taken
- [ ] Before screenshots and findings saved
- [ ] Findings sorted into mechanical, owned, decisions and left alone
- [ ] autofix reviewed in dry run before `--write`
- [ ] Owned fixes done in order, causes fixed at the source
- [ ] After screenshots taken at the same widths, diffs opened
- [ ] preserve check passes, fresh-eyes review done
- [ ] No more than three rounds, nothing looped on
- [ ] Report gives verdict, proof, what was left, decisions and how to undo
