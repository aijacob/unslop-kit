# Changelog

## 1.2.1, 11 December 2026

- **`slop-scan` read `.3s` as 3 seconds.** A duration with no leading zero matched from the digit, so `.3s` became `3s` and set off `slow-transition` on ordinary 300ms transitions. Durations are now read whole, in `slop-scan` and in the `ui-design-system` inventory.
- **`--json` output was cut off at 64 KB when piped.** The scripts called `process.exit()` before a slow reader had drained stdout. Every script that prints a report now sets the exit code and waits for stdout to drain: `slop-scan`, `gate`, `eyes`, `compare`, `shots`, `preserve`, `seo-scan`, `secret-scan`, `headers`, `contrast` and the hook.
- The release workflow uploads to a release that already exists, so a release published on GitHub first no longer fails the build.

## 1.2.0, 10 December 2026

The eyes of a designer, and a kit that checks its own work while it runs.

- **Designer views in `unslop-eyes`.** Every run now saves a squint view (the first screen blurred, with what pulls the eye ranked from the pixels), a grayscale value view and an outline of every box. New measured findings:
  - `weak-hierarchy` and `no-focal-point`: two things tie for attention above the fold, or nothing stands out at all
  - `edge-drift`: content edges that miss each other by 1 to 6px
  - `accent-word` and `eyebrows`: one headline word in another color or style, and a small label above most headings
  - `menu-origin`: menus and popovers that grow from their center instead of their trigger
- **`--states`** presses, hovers, focuses and disables every control and saves a contact sheet, with `no-press-feedback` for controls that do not respond to a press.
- **`--stress`** reruns the layout with long text and huge numbers, right to left, and with empty lists, with `stress-overflow` and `stress-clipped`.
- Eyes now checks four widths by default: 390, 768, 1024 and 1440px.
- **Hooks for Claude Code.** As a plugin, the kit scans each edited UI file for blocking design tells, and runs the gate on the session's files before the agent finishes, sending it back at most three times. `UNSLOP_HOOKS=off` turns it off; `hooks/settings-snippet.json` covers other installs.
- **`preserve.mjs`** in `unslop-fix` snapshots every link, form, field, button, id, handler, label, heading and script before a redesign, and fails if any is lost.
- **Fresh eyes.** `unslop-fix` and `unslop-pro` end with a review by a subagent that sees only the screenshots and the brief.
- **Four new design checks in `slop-scan`:** `linear-easing`, `arrow-label`, `no-press` and `dead-form`. `copy-scan` adds `dot-meta` for strings joined with middle dots.
- **Gate scores.** Each area gets a score out of 100, with an average for the run, in the terminal and in `--json`.
- **`unslop-pro` modes:** `bolder`, `quieter` and `variants`, with a template that switches between three versions in place.
- **Twelve original directions** in `ui-design-system`, each from a subject and its materials, each tested for AA contrast and kept away from the usual generated defaults.
- **Usability pass** in `ui-critique`: ten questions and a 0 to 4 severity scale.
- **Learned rules.** The brief gains a section for rules the user states while working, and every skill reads it before its own defaults.
- `unslop-motion` rules out linear easing on transitions. `AGENTS.md` and install notes for Cursor, OpenCode and other agents.
- **The fixed demo, redesigned.** The first version passed every check and still looked like a template, and two more attempts made it either more generated or too plain. So the kit did what it tells agents to do: three real directions in one page with a switcher (`examples/directions.html`), and the owner picked one. The chosen one is warm and crafted: the same left panel as before in stoneware brown, sand for the page, each class shown by the pot it makes in its own glaze, the month in one strip with the waiting list called out, bars against last year, and the kiln drawn in section. It passes strict eyes with `--states` and `--stress` in both themes.
- `flat-rhythm` no longer judges lists: items in a list are peers, so even spacing between them is right.

## 1.1.0, 8 December 2026

- **Spacing rhythm in `unslop-eyes`.** Two new measured findings on the rendered page:
  - `flat-rhythm`: four or more full-width sections with the same visible space between every one, padding included. Identical gaps make every section equally important.
  - `group-spacing`: blocks inside a section sitting as far apart as the sections themselves, so the section stops reading as a group.
- `unslop-pro`, `ui-layout` and `ui-landing` now ask for gaps between sections that vary by meaning, and point to the new findings.
- Thanks to the Instagram commenter who pointed out that the scanners only checked the 4px grid, not the rhythm.

## 1.0.0, 7 December 2026

First public release.

- **See and fix:** `unslop-eyes` (rendered-page audit at three widths with numbered marks on screenshots, plus a pixel diff) and `unslop-fix` (the see, fix and verify loop, with safe automatic fixes)
- **Find and fix slop:** `unslop-pro` (scanner, catalog of tells, eight fix layers), `unslop-copy`, `unslop-a11y`, `unslop-motion`, `unslop-responsive`
- **Check before it ships:** `unslop-security`, `unslop-seo`, `unslop-perf`, `unslop-gate`
- **Build it right:** `unslop-brief`, `ui-critique`, `ui-color`, `ui-dark-mode`, `ui-depth`, `ui-typography`, `ui-layout`, `ui-components`, `ui-imagery`, `ui-details`, `ui-rtl`, `ui-landing`, `ui-design-system`, `ui-hero`, `ui-forms`, `ui-dashboard`, `elementor-blocks`
- Thirteen scripts with no dependencies (`slop-scan`, `copy-scan`, `secret-scan`, `headers`, `seo-scan`, `perf-scan`, `gate`, `autofix`, `contrast`, `extract`, `palette`, `type-scale`, `shadow`) and four that use Playwright from your project (`eyes`, `compare`, `shots`, `save-page`)
- Every skill asks up to four questions with stated defaults and checks its own output before handing over
- A demo page in light and dark themes, with shadows and lit edges generated from one light source, beside the slop version it replaces, in `examples/`; generated screenshots in `docs/screenshots/`, and a test suite that also enforces the security policy
