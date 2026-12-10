---
name: ui-hero
description: Designs and builds the first screen of a landing page so it says what the product does, shows something true and loads fast, choosing between a photo-led, split, product-led or text-only layout. Use when the user asks for a hero section, above-the-fold design, landing page header, or to fix a hero that is centered and generic, uses a glossy blob or stock robot, stacks badges, chips and three buttons, or says "Supercharge your workflow".
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.0
---

# UI Hero

Part of unslop-kit by Athul Iyju Jacob. The hero has about five seconds to answer three questions: what is this, is it for me, what do I do next. Generated heroes answer none of them: a pill badge, a gradient headline that fits any product, two paragraphs, three buttons, a row of avatars and a glowing orb. This skill builds the opposite.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. What does the product do, for whom, and where? [take it from the page]
2. What is the one action a visitor should take? [the existing primary button]
3. Which real visuals exist: product screens, photos, video? May I generate an image, which can cost money? [build a product preview in code, no paid generation without a yes]
4. Which proof is real: numbers with a source, logos you may show, ratings? [show none until confirmed]

## Run it

1. **Get the facts.** What the product does, for whom, where (a city matters for local services), the one action the page wants and any real proof (numbers with a source, partner logos the user owns). Read the page and ask only for what is missing.
2. **Write the copy first.** Headline, subhead, primary and secondary action. Their length decides the layout.
3. **Pick a pattern** (below) from the visual you can actually get.
4. **Build** in the project's stack and design system, desktop and mobile.
5. **Check** the first screen at 1440, 1024, 768 and 390px, and the load speed of the hero image.

## Copy

- **Headline**, 4 to 10 words: what the product does for whom, in the product's own nouns. "Robotics and AI classes for kids in Dubai" beats "Shaping tomorrow's innovators". Swap test: with a competitor's name in place, it must stop fitting.
- **Subhead**, one or two sentences, at most 25 words: how it works or the most concrete proof. Secondary text color, at most 36rem wide.
- **Actions**: one primary that names the outcome ("Book a free class"), at most one secondary as a quieter button or text link ("See the courses"). Nothing else stacked under them.
- **Proof**, optional, one quiet line under the actions: a real number with its source, a short row of logos the user has rights to, or a rating with its platform. Never invented.
- No pill badge above the headline unless it links to real news. No emoji, no exclamation marks, no gradient text, no em dashes.

## Patterns

Pick from what you can truly show.

**Photo-led.** You have a strong, real photograph of the place, the product or the people.
- The photo runs the full width. Compose it, or crop it, so one area is plain enough to carry the text.
- Text sits only on that plain area. Where the photo is busy, add a solid or gently graded overlay, and measure the contrast: 4.5 to 1 for text.
- Keep the subject's face or the product clear of the text and the buttons at every width.

**Split.** The default when the visual is a product shot, an illustration or a smaller photo.
- Text on one side, the visual on the other, with the visual given the larger share: about 5 columns to 7 of 12.
- Line the text block up with the visual's vertical middle, so neither side leaves a large empty corner.
- Use one visual. A scatter of floating cards around it reads as a template and is hard to balance.

**Product-led.** For software, where the product is the best argument.
- A short text block first, then a large view of the real product, wide enough to read and allowed to continue past the first screen so people scroll.
- Show the one screen or moment that proves the headline, filled with believable data in the product's own words.

**Text-only.** For short pages with nothing to show, such as pricing or documentation: a left-aligned or centered headline, a subhead and the action, with generous space.

## Visuals

- Show something true: the product in use, the venue, the team (with their consent), or one object from what the product does.
- Remove decoration that could sit on any page: abstract blobs and orbs, glowing grids, floating 3D shapes, robots and brains for anything involving AI, stock handshakes.
- A product preview can be built in code from the project's own components when no screenshot exists. Fill it with realistic sample data.
- If an image has to be generated, write down first what it shows in one sentence, describe the light and colors so they match the page, ask for clear space where the text will go and for no lettering or logos in the image, and size it at twice its displayed width. Show the user the prompt and the cost before any paid generation.
- With no image and no generator, reserve the space with a plain sized block and give the user the prompt and the file name to save the image under. Never ship a labeled placeholder.

## Measurements (desktop, adjust to the design system)

| Element | Value |
|---|---|
| Hero height | Fills the first screen with `min-height: 100svh` minus the header, with no empty stretch |
| Navigation to headline | 96 to 128px stacked, centered against the visual in a split |
| Headline | 56 to 72px desktop, 36 to 44px mobile, line height 1.02 to 1.08, weight 400 to 600 |
| Subhead | 18 to 20px, line height 1.5, 24px below the headline |
| Actions | 44 to 48px tall, 32px below the subhead, 12px apart |
| Content width | Text block at most 640px |

## Mobile

- Order: headline, subhead, actions, then the visual. The primary action is visible without scrolling on a 390×800 screen.
- A full-width photo is re-cropped with `<picture>` so the subject survives, or swapped for a portrait crop.
- A dense product preview is simplified, not zoomed out. No text in it under 11px.

## Speed

- The hero image is the largest paint: serve WebP or AVIF, `width` and `height` set, `fetchpriority="high"`, never `loading="lazy"`, and preload it when it is a CSS background.
- No entrance animation that hides the headline. Background video only with a poster, muted, and never with reduced motion or on save-data.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Headline says what it does for whom and fails the swap test with a competitor's name
- [ ] One primary and at most one secondary action, nothing stacked under them
- [ ] A true visual, no filler, no fake proof
- [ ] Pattern chosen from the visual available, text on a plain area, contrast 4.5:1
- [ ] The first screen is full and balanced, and gives a reason to scroll
- [ ] Mobile order puts the action above the visual
- [ ] Hero image sized, prioritized and fast
