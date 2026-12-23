---
name: unslop-responsive
description: Checks and fixes how a page or app works from 360px phones to wide desktops, with a screenshot script that flags horizontal scroll, overflow, small tap targets and tiny text at each width. Use when the user asks for a responsive or mobile check or fix, says a site breaks on phones or tablets, or when generated UI shrinks desktop layouts, scrolls sideways, hides content behind hover, uses 100vh heroes that jump on mobile or keeps tiny text and targets on touch screens.
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# Unslop Responsive

Part of unslop-kit by Athul Iyju Jacob. Generated layouts are designed at one width and squeezed at the others. Most visitors arrive on a phone, so the small screen is a design of its own, not a shrunk desktop.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Which devices matter most? [phones first]
2. Which pages are in scope? [the page in front of you]
3. What is the smallest width to support? [360px, with no sideways scroll down to 320px]
4. Are the breakpoints fixed by the platform? [use the project's existing ones]

## Run it

1. **Shoot every width.** `node "${CLAUDE_SKILL_DIR}/scripts/shots.mjs" <url-or-file> --out shots --full` saves a screenshot at 360, 390, 768, 1024, 1280 and 1440px and prints problems per width: horizontal scroll, elements running past the viewport, tap targets under 24px on mobile and text under 12px. Add `--dark` for the dark theme and `--widths` for others. It needs Playwright in the folder you run it from: `npm install -D playwright` then `npx playwright install chromium`. Without Playwright, resize a browser through the same widths by hand. With `unslop-eyes` installed, its `eyes.mjs` adds contrast, focus and slop measurements to the same screenshots.
2. **Look at each screenshot.** The script finds mechanical failures. You find the design ones: a hero that loses its image, a table that became unreadable, a sticky bar covering a third of the screen.
3. **Fix** in the project's own breakpoints. Elementor uses 1024px for tablet and 767px for mobile, Tailwind `sm 640`, `md 768`, `lg 1024`, `xl 1280`. Do not invent a new set.
4. **Shoot again** and compare.

## Rules

**Layout**
- No horizontal scroll at 320px and up, except inside a data table or code block that scrolls on its own with a visible hint.
- Mobile first in the CSS: the base styles are the phone, `min-width` queries add columns.
- Grids collapse by content, not by count: `grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr))` keeps cards readable at every width.
- Page padding 16px on phones, 24px on tablets, 32px and up on desktop. Content never touches the screen edge.
- Text measure stays 45 to 75 characters. A full-width paragraph on a 1440px screen needs a `max-width` of about `65ch`.
- Reading order on mobile follows importance: headline, value, action, then the visual. Do not hide the primary action below a large image.

**Type**
- Fluid headings with `clamp()`, for example `font-size: clamp(2.25rem, 1.4rem + 3.6vw, 4.5rem)`. Body text stays 16px on phones so iOS does not zoom inputs, never below 14px anywhere.
- Long words and URLs wrap: `overflow-wrap: anywhere` on user content.
- Headlines break between phrases, not in the middle of one. `text-wrap: balance` on short single-sentence headings only.

**Touch**
- Tap targets at least 44×44px on touch layouts, 8px apart. Pad small links in nav and footers.
- Nothing important lives only on hover. A hover card, tooltip or menu needs a tap equivalent.
- Inputs use the right `type` and `inputmode` so the right keyboard opens, at 16px so the page does not zoom.

**Viewport**
- Full-height heroes use `min-height: 100svh` (with `100vh` as a fallback before it), not `height: 100vh`, so they do not jump when the mobile browser bar hides.
- Fixed and sticky bars respect notches: `padding-bottom: env(safe-area-inset-bottom)` with `viewport-fit=cover` in the meta tag.
- Sticky headers stay under 64px on phones and do not stack with a sticky cookie bar and a sticky CTA. One sticky element at the bottom at most.
- The viewport meta tag is `width=device-width, initial-scale=1` and never blocks zoom.

**Media**
- Images have `width` and `height` attributes and `max-width: 100%; height: auto`, plus `srcset` and `sizes` so phones load small files.
- Art-direct heroes with `<picture>` when the desktop crop loses the subject on a phone.
- Background videos do not autoplay on mobile data or with reduced motion; show the poster.

**Components**
- Navigation collapses into one menu button below the tablet breakpoint, with the primary action still visible.
- Wide tables become stacked cards per row on phones, or scroll inside their own container with the first column sticky.
- Side-by-side comparisons stack, with the recommended option first.
- Modals become full-height sheets on phones, closable by a visible button.
- Carousels show part of the next slide so people know they can swipe.

## Report

Per width: what broke and the fix, with the selector and the exact value. Then the screenshots before and after for the worst width. Say which real devices you could not test, like iOS Safari, and what to check there (the address bar, safe areas, input zoom).

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] No horizontal scroll from 320px up
- [ ] Mobile reading order puts the action before the visual
- [ ] Fluid headings, 16px body on phones, measure under 75ch
- [ ] Tap targets 44px on touch, nothing hover-only
- [ ] svh heroes, safe areas, one sticky element at the bottom at most
- [ ] Images sized, srcset set, heroes art-directed where needed
- [ ] Tables, nav, modals and carousels adapted, not shrunk
- [ ] Screenshots retaken at every width
