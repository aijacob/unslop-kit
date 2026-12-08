---
name: unslop-eyes
description: Gives the agent eyes on a UI. Opens a page, file or URL in a real browser at phone, tablet and desktop widths, measures what is actually rendered (contrast, overflow, tap targets, focus rings, spacing, type, glows, gradients, broken images, layout shift, script errors) and saves screenshots with a numbered box on every finding, plus a pixel diff between two screenshots. Use when the user asks to look at, see, check, screenshot, visually review or verify a page, says "does this look right", wants before and after proof, or before and after any UI change made by another skill.
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.1.0
---

# Unslop Eyes

Part of unslop-kit by Athul Iyju Jacob. Code tells you what was written. Only the rendered page tells you what people see: the text that turned out gray on gray, the button that wraps on a phone, the table that pushes the page sideways. This skill looks at the page the way a person would, measures it the way a person cannot, and hands back pictures you can read.

Use it twice on every UI job: before you change anything, and after.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Which page or URL, and is it running locally or live? [the file or URL in front of you]
2. Which widths matter? [390, 768 and 1440px]
3. Light theme, dark theme or both? [the theme the page opens in; both if it supports both]
4. Does anything need a sign-in or a click before it shows? [look at the page as it first loads, and say what you could not reach]

## Run it

1. **Open the page.** `node <skill folder>/scripts/eyes.mjs <url-or-file> --out eyes`. Add `--dark` for the dark theme, `--widths 360,1280` for other widths, `--strict` to fail on slop as well as on broken things. It needs Playwright in the folder you run it from: `npm install -D playwright`, then `npx playwright install chromium`. For a project that needs a dev server, start the server first and pass its localhost URL.
2. **Read the report.** `eyes/report.md` lists every finding per width with a number, a level, the measured value, where it is and how to fix it. `eyes/report.json` has the same as data.
3. **Look at the pictures.** Open each `eyes/<width>.marked.png` with your image-reading tool. Every numbered box matches a row in the report: red is broken, amber is slop, blue is a note. Then open the plain `eyes/<width>.png` and look at the page as a whole, because the script cannot judge design.
4. **Judge what the script cannot.** Go through the list under Look for yourself.
5. **Fix**, or hand the findings to the skill that owns them (with `unslop-fix` installed, it runs the whole loop).
6. **Look again.** Rerun eyes into a second folder, then prove what changed: `node <skill folder>/scripts/compare.mjs eyes/1440.png eyes-after/1440.png --out eyes-after/diff.png`. The diff image shows changed pixels in red. Check that everything outside the area you meant to change is untouched.

If the browser cannot be installed where you are working, say so plainly. Do not describe a page you have not seen. Fall back to reading the code, and name that as a limit in the report.

## What it measures

**Broken** (fails the run)

| Finding | How it is measured |
|---|---|
| `contrast` | Rendered text color against the solid color behind it, alpha and opacity included. Needs 4.5:1, or 3:1 for large text |
| `overflow-page`, `overflow-element` | Page wider than the viewport, and the elements that cause it |
| `tap-target` | Controls smaller than 24 by 24px |
| `no-focus-ring` | Presses Tab through the page and checks each control shows a visible change |
| `no-name`, `no-label` | Buttons and links with no text or label, form fields with no label |
| `img-alt`, `img-broken` | Images with no alt attribute, images that did not load |
| `layout-shift` | Cumulative layout shift above 0.1 while loading |
| `page-error` | Script errors, console errors and failed requests |
| `lang` | No lang attribute on the page |

**Slop** (reported, fails only with `--strict`)

| Finding | How it is measured |
|---|---|
| `gradient-text`, `gradient-surface`, `glow` | Text clipped to a gradient, surfaces filled with a colored gradient, colored shadows with a wide blur |
| `off-grid` | Paddings, gaps and margins that are not multiples of 4px, with the values and counts |
| `flat-rhythm` | Four or more full-width sections with the same visible space between every one, padding included, so nothing reads as more important |
| `group-spacing` | Blocks inside a section sitting as far apart as the sections themselves, so the section no longer reads as a group |
| `type-sizes`, `type-families`, `heavy-weight`, `tiny-text` | More than 8 sizes or 3 families on a screen, weights of 800 and up, text under 12px |
| `caps-tracked` | Uppercase labels with wide tracking |
| `text-colors`, `radii` | More than 8 text colors or 6 corner radii on one screen |
| `emoji-ui` | Emoji inside buttons, links, headings and labels |
| `transition-all`, `loop` | Elements that transition every property, animations that never stop |
| `tap-target` on phones | Touch targets under 44 by 44px |
| `img-oversized`, `headings` | Images far larger than shown, a missing or repeated h1, skipped levels |

**Notes** tell you what could not be measured. `contrast-unknown` counts the text that sits on an image or gradient, where no single background color exists. Check those by eye.

A finding is a measurement, not a verdict. A brand that sets labels in tracked capitals, or uses one gradient as its identity, has made a decision. Check the brief and the brand before you change it, and say in the report what you left alone and why.

## Look for yourself

Open the plain screenshots and answer these. The script cannot.

- **The squint test.** Blur your view of the page. Does one thing stand out first, and is it the right thing?
- **Five seconds.** From the first screen alone, what is this, who is it for, and what should I do next?
- **Hierarchy.** Is there a clear first, second and third level, or is everything the same weight?
- **Alignment and rhythm.** Do edges line up? Is spacing inside groups smaller than between them? `flat-rhythm` and `group-spacing` measure the clear cases; judge the rest by eye.
- **Text over images.** Can every word be read where it sits?
- **The phone screenshot.** Is the main action visible without scrolling? Did anything shrink instead of adapting?
- **Each theme.** Does the dark theme have its own contrast and depth, or is it the light one inverted?
- **The swap test.** With another product's name on it, would this page still fit? If yes, it is still a template.

States that need interaction (menus, hover, form errors, modals) are not in a first-load screenshot. Trigger them with your browser tools if you have them, or list them as not checked.

## Rules

- **See before you say.** Never report how a page looks, or that a visual fix worked, without a screenshot from this run.
- **Before and after, same widths.** A fix proven at one width proves nothing at another.
- **Only pages the user gave you.** Open their file, their dev server or their site. Do not crawl beyond the page they named.
- **Screenshots can hold private data.** Keep them in the output folder, do not commit or send them elsewhere unless the user asks, and say where they are.
- **The marks are not the design review.** Zero findings means nothing measurable is broken, not that the page is good.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- Every statement about how the page looks comes from a screenshot you opened in this run, at the width you name
- Findings you chose to leave are listed with the reason, and so is everything you could not see
- No em dashes, exclamation marks, hype words or invented observations
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] eyes run before the change, at phone, tablet and desktop widths, in each theme that exists
- [ ] report.md read, every marked screenshot opened
- [ ] The look-for-yourself questions answered from the plain screenshots
- [ ] Every broken finding fixed or explained, slop findings fixed or left with a reason
- [ ] eyes run again after the change, and compare.mjs shows nothing moved outside the intended area
- [ ] The report says where the screenshots are and what was not checked
