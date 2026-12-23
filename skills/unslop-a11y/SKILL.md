---
name: unslop-a11y
description: Runs an accessibility pass on a page, component, Elementor block or app screen against WCAG 2.2 AA and fixes what fails, with a bundled contrast checker. Use when the user asks for an accessibility audit or fix, a11y review, WCAG check, keyboard or screen reader support, contrast check, or when generated UI has low-contrast muted text, removed focus rings, div buttons, placeholder-only labels, tiny tap targets, missing alt text or motion with no reduced-motion fallback.
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/scripts/contrast.mjs" *)
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# Unslop A11y

Part of unslop-kit by Athul Iyju Jacob. Generated UI looks finished and fails the moment someone uses a keyboard, a screen reader, a phone in sunlight or zoom. This pass finds those failures and fixes them without changing the design's intent. The target is WCAG 2.2 level AA.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Which level is the target? [WCAG 2.2 AA]
2. Which pages and flows are in scope? [the page in front of you and its forms]
3. Report only, or fix as well? [fix what does not change the design, propose the rest]
4. Do any languages, scripts or assistive technologies matter in particular? [keyboard and screen reader basics, plus right-to-left if the page uses it]

## Run it

1. **Render and use it.** Open the page (with `unslop-eyes` installed, its `eyes.mjs` measures rendered contrast, tap targets and focus rings at four widths and marks them on screenshots, and its `--states` sheet shows every control focused, pressed and disabled). Tab through every interactive element without a mouse. Zoom to 200%. Resize to 320px wide. Turn on reduced motion. A screenshot is not enough; the failures here are in behavior.
2. **Read the markup.** Landmarks, heading order, buttons versus links, labels, alt text, ARIA.
3. **Measure contrast.** `node "${CLAUDE_SKILL_DIR}/scripts/contrast.mjs" "#8a8a8a" "#ffffff"` prints the ratio and which AA and AAA thresholds pass. Pass several pairs at once as `fg/bg` arguments. With `unslop-pro` installed, its `slop-scan.mjs` finds removed focus outlines, clickable divs and tiny text in the code.
4. **Report** each failure with the WCAG criterion, where it is, and the fix with exact values.
5. **Fix** in the project's own stack and design system: change the token or shared style, not each instance, when the failure is systemic. Keep the look. A focus ring can be on-brand; it cannot be missing.
6. **Check again** with the keyboard and the contrast script.

## What to check

**Perceivable**
- Text contrast 4.5:1, large text (24px, or 18.66px bold) 3:1 (1.4.3). Muted and placeholder text included.
- Non-text contrast 3:1 for input borders, focus indicators, icons that carry meaning and chart lines that carry data (1.4.11).
- Color is never the only cue. Errors get text and an icon, links in body text get an underline, chart series get labels or patterns (1.4.1).
- Every meaningful image has `alt` that says what it shows or does. Decorative images get `alt=""`. Icons inside labeled buttons get `aria-hidden="true"` (1.1.1).
- Text reflows at 320px with no horizontal scroll, except data tables and maps (1.4.10). Zoom to 200% loses nothing (1.4.4).
- Text spacing can grow (line height 1.5, paragraph spacing 2em, letter spacing 0.12em) without clipping (1.4.12). Avoid fixed heights on text containers.
- Video has captions. Audio that plays on its own stops within 3 seconds or has a control.

**Operable**
- Everything works with the keyboard alone, in a logical order, with no trap (2.1.1, 2.1.2, 2.4.3). Remove positive `tabindex`.
- Focus is always visible (2.4.7) and not hidden behind sticky headers (2.4.11). Use `:focus-visible` with a 2px outline in a color with 3:1 against both the element and the page, offset 2px. Never `outline: none` without a replacement.
- Targets at least 24×24 CSS px with spacing (2.5.8). Aim for 44×44 on touch layouts.
- Anything done by dragging, like a slider or a sortable list, also works with single taps or keys (2.5.7).
- A skip link to the main content as the first focusable element on content-heavy pages (2.4.1).
- Page titles name the page (2.4.2). Link text makes sense out of context: no bare "Click here" (2.4.4).
- Motion: anything that moves for more than 5 seconds can be paused (2.2.2). Parallax, zooms and auto-playing carousels respect `prefers-reduced-motion: reduce` (2.3.3, a level AAA criterion that is worth meeting anyway). Nothing flashes more than 3 times a second (2.3.1).
- Carousels and sliders have pause, previous and next controls reachable by keyboard.

**Understandable**
- `<html lang>` is set, and `dir="rtl"` for Arabic. Inline passages in another language get their own `lang` (3.1.1, 3.1.2).
- Every input has a visible `<label>` tied with `for` and `id`. A placeholder is not a label (3.3.2).
- Errors are specific, in text, next to the field, linked with `aria-describedby`, and announced. The form keeps what the user typed (3.3.1, 3.3.3).
- Inputs use the right `type` and `autocomplete` (`name`, `email`, `tel`, `postal-code`) (1.3.5).
- Nothing changes context on focus or on input alone, like a select that navigates away (3.2.1, 3.2.2).
- A multi-step form does not ask for the same information twice; it fills it in or offers it to select (3.3.7).
- Sign-in does not depend on a memory or puzzle test with no alternative. Allow paste and password managers, and offer passkeys or emailed links (3.3.8).

**Robust**
- Native elements first. A clickable `div` becomes a `<button>`; navigation is `<a href>`. "No ARIA is better than bad ARIA."
- One `<main>`, a `<nav>` with a label when there are several, `<header>` and `<footer>`. Headings go in order with no skipped levels and one `h1`.
- Custom widgets (tabs, menus, accordions, modals) follow the ARIA Authoring Practices pattern for that widget: roles, `aria-expanded`, `aria-controls`, `aria-selected`, arrow-key behavior.
- Modals move focus in, trap it, close on Escape and return focus to the trigger. Prefer `<dialog>` with `showModal()`.
- Status messages that appear without focus (added to cart, form sent) use `role="status"` or `aria-live="polite"` (4.1.3).
- `aria-label` on a link or button matches or starts with its visible text (2.5.3).

## Common fixes

| Failure | Fix |
|---|---|
| Gray `#9ca3af` text on white, 2.5:1 | `#6b7280` gives 4.8:1, or use the ramp's secondary text |
| `outline: none` on buttons | `:focus-visible { outline: 2px solid <accent>; outline-offset: 2px; }` |
| `<div onclick>` | `<button type="button">` with the same classes, reset its border and background |
| Placeholder as label | A visible label above the field, placeholder only for an example value or removed |
| Icon-only button | `aria-label="Close"` on the button, `aria-hidden="true"` on the icon |
| Auto-rotating hero slider | Stop auto-rotation, or pause on hover and focus with a visible pause button |
| Error shown only by a red border | Message text under the field plus `aria-invalid="true"` and `aria-describedby` |

## Report

Group findings as blockers (keyboard traps, missing labels, invisible focus, contrast under 3:1), serious, and minor. For each: criterion number, location, current value, fixed value. State what you could not test, such as a real screen reader, and suggest testing with NVDA or VoiceOver for anything complex.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Keyboard walk done, visible focus everywhere, no traps
- [ ] Text 4.5:1, large text and UI parts 3:1, measured not guessed
- [ ] Labels, alt text, lang and dir set
- [ ] Native elements, headings in order, landmarks present
- [ ] Targets 24px minimum, 44px on touch layouts
- [ ] Reflow at 320px, 200% zoom works
- [ ] Reduced motion respected, carousels pausable
- [ ] Errors in text, linked and announced
