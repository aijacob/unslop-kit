---
name: unslop-pro
description: Finds and removes the look of generated UI from a page, app screen, Elementor block or live site, then rebuilds it so it belongs to its product. Audits with a zero-dependency scanner and a catalog of tells, agrees a short design intent with the user, and fixes in eight layers from structure to motion, or writes a fix list without touching code. Use when the user asks to unslop, polish, clean up, redesign or review a UI so it stops looking AI-generated, or when a screen shows purple gradients, glows, gradient text, emoji icons, identical icon cards, tracked uppercase labels, fake proof, pulsing elements or spacing with no system.
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.0
---

# Unslop Pro

Part of unslop-kit by Athul Iyju Jacob. Generated interfaces look alike because nobody decided anything: the gradient, the glow, the three icon cards and the excited headline are what a model produces when it has no opinion. This skill puts the decisions back. It finds what was never chosen, agrees with the user what the screen is for, and rebuilds the surface so the same product comes out looking like itself.

It keeps what the product is. Features, content, data and the order of sections stay unless the user asks otherwise. What changes is how deliberately each thing is drawn.

Two rules sit above everything here:

- **What the user and the brand chose is not slop.** A brand gradient, a display face, a label style set in capitals: if someone decided it, keep it and work with it. When you cannot tell whether something was chosen, ask.
- **A good screen is allowed to stay as it is.** If the audit finds little, say so and suggest a few small refinements. Never change a screen to justify the visit.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. How much may change: tidy what is there, rework what needs it, or rebuild the surface? [decide from the audit and say which]
2. Change the code, or write a fix list only? [change the code, after you confirm the intent]
3. What is the real brand to keep: logo, colors, typefaces, a brand book? [keep whatever is used consistently and on purpose]
4. Which numbers and claims on the page are real and have a source? [treat unsourced proof as unverified, and list it]

## Choose the mode

| The request sounds like | Mode | Changes code |
|---|---|---|
| "unslop this", "redesign", "make it stop looking generated" | `rework`: audit, intent, all eight layers | Yes |
| "polish", "tidy", "light touch" | `tidy`: fix the findings only, keep the brand, palette and layout | Yes |
| "audit", "review", "what is wrong with this" | `audit`: findings and a fix list in `unslop-plan.md` | No |
| "quick check", "scan" | `quick`: the scanner plus a look, findings in the reply | No |
| "just the color", "only the copy" | One layer, as a fix or as findings | As asked |
| "make it bolder", "more character", "it is too safe" | `bolder`: push the one memorable thing further, keep the rest quiet | Yes |
| "tone it down", "too loud", "calmer" | `quieter`: remove emphasis until one thing leads | Yes |
| "show me options", "a few directions" | `variants`: three real versions in one file with a switcher | Yes |

Audit and quick never edit source. If the user then says to fix it, switch modes on their word.

## Run it

### 1. See the screen

Judge what people see, not only the code.

- With `unslop-eyes` installed, run its `eyes.mjs` on the page with `--states`. It gives screenshots at four widths with every measured finding numbered, a squint view that ranks what pulls the eye, a grayscale view, an outline of every box, and a contact sheet of every control in each state.
- **Only a live address?** `node <skill folder>/scripts/save-page.mjs <url> work/page.html` saves the page as one HTML file with its styles inlined, plus a screenshot of the live page. Work on a copy of that file. It needs Playwright: `npm install -D playwright`, then `npx playwright install chromium`.
- **Only a screenshot?** Rebuild the screen as one static HTML file that matches it, and treat that as the original.
- **Elementor HTML blocks?** Read [references/elementor.md](references/elementor.md) first. Its rules win where they differ.

When you work from a saved page or a screenshot, the result is redesigned code for whoever owns the real site to apply. Say so in the report.

### 2. Learn the project

Before judging anything, find out what is already decided:

- **Built with:** framework, styling approach, component library, icon set.
- **The system in use:** where colors, type sizes, spacing and radii come from. If they come from nowhere, that is the first finding (with `ui-design-system` installed, extract what is there).
- **The brand:** logo, colors and typefaces that appear on purpose.
- **What must not move:** forms, tracking, legal text, anything the user or the brief marks off limits.
- **Snapshot what the page does.** With `unslop-fix` installed, run `node <fix skill folder>/scripts/preserve.mjs snapshot <path>` before you edit. It records every link, form, field, button, id, handler, label, heading and script, so step 7 can prove none of them was lost.

### 3. Audit

Gather findings from three places into one list. One line each: what it is, where it is, how bad.

1. **The scanner.** `node <skill folder>/scripts/slop-scan.mjs <path>` checks CSS and markup for the tells a script can see, with file and line: gradient text, glows, heavy black shadows, pure black surfaces, hue gradients, `transition: all`, hover jumps, removed focus outlines, clickable divs, placeholder images, linear easing on transitions, arrows typed onto labels, buttons with no pressed state, forms that go nowhere, a dark theme with no `color-scheme`, sprawl in sizes, colors, radii and spacing. The list is in [references/checks.md](references/checks.md). Node 20 or newer, no dependencies.
2. **The catalog.** Go through [references/tells.md](references/tells.md), the tells that need eyes: sameness, emphasis everywhere, decoration standing in for content.
3. **The rendered page.** The eyes report if you have it, otherwise your own look at each width.

Then check every finding before it counts. Does the line exist and render? Was it someone's decision? Is it the same problem as another finding, seen twice? Drop what does not survive, and keep one finding per cause.

### 4. Decide how far to go

- **Mostly generated:** tells across color, type, spacing and words. Rework all eight layers.
- **Mostly designed:** a handful of findings. Tidy those, keep everything else, and put larger ideas in the report as suggestions.
- **Already good:** say so, and offer at most three refinements with exact values.

### 5. Agree the intent, then wait

Write four lines, taken from the product and the brief, never from fashion:

- **Job.** What this screen is for and who uses it, in one sentence.
- **Tone.** Three plain words for how it should feel, such as "calm, exact, handmade". Not clean, modern, sleek or premium: those describe every template.
- **Focus.** The one thing each screen is built around: a number, a chart, a photo of the real thing, an action.
- **Keep.** The brand elements and content that stay exactly as they are.

Show the findings and these four lines, and wait for the user before editing. Changing the intent later means redoing the work. Skip the wait only when they have said to go ahead.

### 6. Fix in eight layers

Finish each layer across the whole screen before the next, because each one changes what the next has to do. Fix a problem where it starts: one shared value, not forty overrides. Starting values are in [references/values.md](references/values.md).

**1. Structure.** Decide what is first, second and third on the screen, and make the layout say so.
- One focal point. The thing in the Focus line is the largest or the most isolated.
- Group by closeness and alignment before drawing boxes. Remove a box inside a box.
- Break rows of identical cards: enlarge the one that matters, turn the rest into a list.
- Apps keep app proportions: a sidebar, fluid content, real density. Pages get one idea per section.
- (In depth: `ui-layout`, and `ui-landing` for whole pages.)

**2. Space.** Put every distance on one scale.
- A 4px base. Replace one-off values with steps from the scale.
- Less space inside a group than between groups, and more again between sections. Vary the gaps between sections by meaning: more before a new topic, less between related ones. With `unslop-eyes` installed, `flat-rhythm` and `group-spacing` flag the clear failures.
- The same kind of thing gets the same size and padding everywhere.
- Edges line up or sit clearly apart. A two pixel miss reads as a mistake.

**3. Type.** A few sizes, used by role.
- One family for the interface, one partner at most, each chosen for the Tone.
- Six to eight sizes. Weights from 400 to 600. Hierarchy from size and color before weight.
- Sentence case. Comfortable line height. Lines no longer than about 75 characters.
- (In depth: `ui-typography`.)

**4. Color.** Neutrals carry the interface; color is spent where it means something.
- One neutral ramp for background, surfaces, borders and text. Three text roles.
- One accent, used for the main action, the selection and the Focus. A real brand color becomes that accent.
- Remove hue-to-hue gradients, gradient text and colored glows unless the brand defines them.
- Every text and surface pair reaches 4.5 to 1.
- (In depth: `ui-color`, and `ui-dark-mode` when there is a dark theme.)

**5. Components.** One of each, with all its states.
- Merge near-duplicate buttons, inputs and cards into one definition each.
- Hover, focus, pressed, disabled, loading, empty and error exist and stay in the palette.
- One icon family at one size and weight, taking the color of its text. Emoji are content, never icons.
- Radius by size, not full rounding on everything. Shadows only on things that float.
- (In depth: `ui-components`, and `ui-depth` for shadows, edges and light.)

**6. Words.** Say what is true, plainly.
- Headings say what the product does for whom, in its own nouns.
- No greetings as titles, no exclamation marks, no hype words, no "AI-powered" as a feature.
- Numbers say what they compare to. Proof has a source or is removed. Nothing is invented.
- Realistic sample data in place of placeholders.
- (In depth: `unslop-copy`.)

**7. Imagery.** Show the real thing.
- Remove decoration that says nothing: blobs, orbs, floating shapes, stock robots.
- Show the product, the place, the people or the result, with real photos or a faithful preview built in code.
- Charts are drawn with care: one that leads, one accent on what matters, the rest quiet.
- Generate an image only when the user agrees, after showing the prompt and the cost. Otherwise leave a sized empty slot and put the prompt in the report.
- (In depth: `ui-imagery`, `ui-hero`, `ui-dashboard`.)

**8. Motion.** Keep only motion that explains.
- Remove loops on things that are not live, entrances on every section, and anything that jumps on hover.
- Name the properties that transition. One easing, short durations, a small press response.
- Add a reduced-motion rule.
- (In depth: `unslop-motion`.)

When a named skill is not installed, do the layer from the rules above and the values reference.

### 7. Check

- Rerun the scanner on the changed files. With `unslop-eyes`, look again at every width and compare with the first screenshots. With `unslop-gate`, run the gate.
- Check each theme on its own.
- With `ui-details` installed, run its finishing pass last: numbers, wrapping, alignment by eye, nested corners.
- For Arabic or other right-to-left versions, check them with `ui-rtl`.
- Confirm that everything outside the change still works: forms, links, tracking. With the snapshot from step 2, run `preserve.mjs check <path>`. Anything it lists as lost goes back, or the report says why it went and who agreed.
- Get fresh eyes. Follow [references/fresh-eyes.md](references/fresh-eyes.md): a reviewer that sees only the after screenshots and the brief says what it sees. Fix what it finds or list it.
- Apply the last test: put another product's name on the screen. If it still fits, the Focus and the words are not specific enough yet.

### 8. Report

Lead with anything that needs the user's decision. Then the four intent lines, what changed in each layer in a line or two, what was left alone and why, claims that need confirming, image prompts if any, and what you could not check.

## Bolder and quieter

Both keep the brand and the content. They move the same dial in opposite directions.

**Bolder** spends the boldness in one place:
- Pick the one element from the Focus line and make it unmistakable: a size step or two up, the only use of the accent, the most space around it, or a real image at full width.
- Give the type a point of view: a display face with character for the one heading level that carries the page, or a tighter, heavier setting of the existing face.
- Take one structural risk the product can justify: an asymmetric grid, a number set huge, a photo that bleeds off the edge.
- Everything else gets quieter to make room. Bolder never means more effects; no glows, gradients or motion are added.

**Quieter** removes emphasis until one thing leads:
- Count what is bold, colored, boxed, badged or moving. Keep one of each kind at most.
- Turn secondary buttons into text links, cards into a list, badges into plain text.
- Step type down to two or three sizes on the screen. Let space and alignment carry the grouping.
- Keep the accent for the one action that matters.

Check both with the squint view from `unslop-eyes`: bolder should make number 1 stand clearly apart, quieter should leave nothing else competing with it.

## Variants

For `variants`, follow [references/variants.md](references/variants.md): three versions that each answer the Focus line differently, in one file built from [assets/variants.html](assets/variants.html), each held to the same checks. The user picks, then you finish the one they chose and remove the rest.

## Audit mode: the fix list

Write `unslop-plan.md` with one entry per cause, most damaging first:

```
## 1. Short name of the problem
Where: file and line, or the place on screen
Seen: the current value or text, quoted
Why it matters: one sentence tied to this screen's job
Change to: the exact value, class or wording
Also touches: other places the same change applies
Check: how to confirm it worked
Needs you: yes or no, and the question if yes
```

End with a summary: counts by layer, the order to work in, and every "Needs you" pulled to the top. An entry must make sense to someone who has not seen this conversation.

## Do not

- Rename the product, change what it does, or invent features, numbers, quotes or proof.
- Add things nobody asked for. Propose them in the report.
- Replace one fashion with another: glass, grain, neon and bento grids are the next set of tells.
- Give every product the same result. The intent decides the palette, the type and the Focus.
- Edit code only to quiet the scanner. Fix the cause, or mark a real brand decision with `unslop:allow` and a note saying who decided.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] The screen was seen rendered, at more than one width
- [ ] The project's own system and brand were learned before judging
- [ ] Findings from the scanner, the catalog and the rendered page, each one checked
- [ ] Intent agreed with the user before editing
- [ ] Eight layers in order, each across the whole screen, causes fixed at the source
- [ ] Brand decisions kept, nothing invented, nothing unasked added
- [ ] Scanner rerun, each theme checked, everything outside the change still works
- [ ] The other-product test fails: this screen fits only this product
