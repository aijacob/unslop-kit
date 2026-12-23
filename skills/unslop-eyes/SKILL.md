---
name: unslop-eyes
description: Gives the agent the eyes of a designer on a UI. Opens a page, file or URL in a real browser at phone, tablet, laptop and desktop widths, measures what is actually rendered (contrast, overflow, tap targets, focus rings, spacing rhythm, edge alignment, visual hierarchy, type, glows, gradients, broken images, layout shift, script errors), saves screenshots with a numbered box on every finding plus squint, value and outline views, can press every control into a states contact sheet and stress the layout with long text and right to left, and diffs two screenshots. Use when the user asks to look at, see, check, screenshot, visually review or verify a page, says "does this look right", wants before and after proof, or before and after any UI change made by another skill.
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# Unslop Eyes

Part of unslop-kit by Athul Iyju Jacob. Code tells you what was written. Only the rendered page tells you what people see: the text that turned out gray on gray, the button that wraps on a phone, the table that pushes the page sideways. This skill looks at the page the way a person would, measures it the way a person cannot, and hands back pictures you can read.

Use it twice on every UI job: before you change anything, and after.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Which page or URL, and is it running locally or live? [the file or URL in front of you]
2. Which widths matter? [390, 768, 1024 and 1440px]
3. Light theme, dark theme or both? [the theme the page opens in; both if it supports both]
4. Does anything need a sign-in or a click before it shows? [look at the page as it first loads, and say what you could not reach]

## Run it

1. **Open the page.** `node "${CLAUDE_SKILL_DIR}/scripts/eyes.mjs" <url-or-file> --out eyes`. Add `--dark` for the dark theme, `--widths 360,1280` for other widths, `--strict` to fail on slop as well as on broken things, `--states` to press every control, `--stress` to try real-world content. It needs Playwright in the folder you run it from: `npm install -D playwright`, then `npx playwright install chromium`. For a project that needs a dev server, start the server first and pass its localhost URL.
2. **Read the report.** `eyes/report.md` lists every finding per width with a number, a level, the measured value, where it is and how to fix it. `eyes/report.json` has the same as data.
3. **Look at the pictures.** Open each `eyes/<width>.marked.png` with your image-reading tool. Every numbered box matches a row in the report: red is broken, amber is slop, blue is a note. Then open the designer views below and the plain `eyes/<width>.png`, and look at the page as a whole.
4. **Judge what the script cannot.** Go through the list under Look for yourself.
5. **Fix**, or hand the findings to the skill that owns them (with `unslop-fix` installed, it runs the whole loop).
6. **Look again.** Rerun eyes into a second folder, then prove what changed: `node "${CLAUDE_SKILL_DIR}/scripts/compare.mjs" eyes/1440.png eyes-after/1440.png --out eyes-after/diff.png`. The diff image shows changed pixels in red. Check that everything outside the area you meant to change is untouched.

If the browser cannot be installed where you are working, say so plainly. Do not describe a page you have not seen. Fall back to reading the code, and name that as a limit in the report.

## The designer views

A designer does not read a page top to bottom. They squint, they check it in grayscale, and they look at the boxes. eyes saves all three for every width, so you can do the same.

| File | What it is | What to look for |
|---|---|---|
| `<width>.squint.png` | The first screen blurred, with purple numbers ranking what pulls the eye most | Is number 1 the thing a visitor should see first? If a button outranks the headline, or two things tie, the hierarchy is wrong |
| `<width>.value.png` | The first screen in grayscale | Does the layout still read? A design that only separates things by hue falls apart here |
| `<width>.outline.png` | Every box drawn as a thin line, full page | Edges that almost line up, stray wrappers, uneven gutters, cards of slightly different widths |

The ranking is measured, not guessed. eyes blurs the page, takes the screenshot, and scores each text run, image and filled block by how far its pixels sit from the page color, weighted toward strong contrast over large faint areas. `report.md` lists the top five with their weights.

`--states` opens a second view: `states.png`, a contact sheet of up to ten controls in their default, hover, focus, pressed and disabled states, side by side. Read it row by row. A row in red changed nothing when pressed.

`--stress` reloads the page three times: once with text lengthened and numbers made huge, once right to left, once with every list and table emptied. Each run is saved as `<width>.stress-long.png`, `<width>.stress-rtl.png` and `<width>.stress-empty.png`. Open the empty one and judge the empty states yourself: does each one say what goes there and how to add it?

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
| `stress-overflow` | With `--stress`: the page or an element runs past the viewport once text gets longer, numbers get bigger or the page turns right to left |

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
| `weak-hierarchy` | Blurred, the two strongest things above the fold pull the eye within 10% of each other, so nothing leads |
| `no-focal-point` | Blurred, the strongest thing above the fold barely stands out from the page |
| `edge-drift` | Content left edges that miss each other by 1 to 6px, each used at least twice. Near misses read as mistakes; real offsets read as choices |
| `accent-word` | One word in an h1 or h2 set in another color, style or face, the most common headline habit of generated pages |
| `eyebrows` | A small label above most headings, which turns every section into the same template |
| `menu-origin` | A menu, listbox or popover that scales from its center instead of from the side it opens from |
| `no-press-feedback` | With `--states`: a control that looks the same pressed as hovered, so a click lands with no response |
| `stress-clipped` | With `--stress`: text cut off inside a box that hides overflow, with no ellipsis to say so |

**Notes** tell you what could not be measured. `contrast-unknown` counts the text that sits on an image or gradient, where no single background color exists. Check those by eye.

A finding is a measurement, not a verdict. A brand that sets labels in tracked capitals, or uses one gradient as its identity, has made a decision. Check the brief and the brand before you change it, and say in the report what you left alone and why.

## Look for yourself

Open the plain screenshots and answer these. The script cannot.

- **The squint test.** Open the squint view. eyes ranks what pulls the eye; you decide whether that order is right for this page and this brief.
- **Five seconds.** From the first screen alone, what is this, who is it for, and what should I do next?
- **Hierarchy.** Is there a clear first, second and third level, or is everything the same weight?
- **Alignment and rhythm.** Do edges line up? Is spacing inside groups smaller than between them? `flat-rhythm` and `group-spacing` measure the clear cases; judge the rest by eye.
- **Text over images.** Can every word be read where it sits?
- **The phone screenshot.** Is the main action visible without scrolling? Did anything shrink instead of adapting?
- **Each theme.** Does the dark theme have its own contrast and depth, or is it the light one inverted?
- **The swap test.** With another product's name on it, would this page still fit? If yes, it is still a template.

Hover, focus, pressed and disabled are in the `--states` contact sheet. Open menus, form errors and modals are not: trigger them with your browser tools if you have them, or list them as not checked.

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

- [ ] eyes run before the change, at phone, tablet, laptop and desktop widths, in each theme that exists
- [ ] report.md read, every marked screenshot opened
- [ ] Squint, value and outline views opened, and the hierarchy ranking matches what this page should lead with
- [ ] `--states` and `--stress` run on anything with controls or real content, and their sheets opened
- [ ] The look-for-yourself questions answered from the plain screenshots
- [ ] Every broken finding fixed or explained, slop findings fixed or left with a reason
- [ ] eyes run again after the change, and compare.mjs shows nothing moved outside the intended area
- [ ] The report says where the screenshots are and what was not checked
