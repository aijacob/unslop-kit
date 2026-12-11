---
name: ui-details
description: The finishing pass that makes an interface feel made by a person, covering optical alignment, numerals, text wrapping, nested corner radii, hairlines, icon and text alignment, hit areas, selection and scroll behavior, real content, and the mechanical regularities that give generated UI away. Use when the user says a screen is correct but still feels generic, templated, machine-made, stiff or unfinished, asks to make it feel crafted, human, hand-made or premium, or asks for a detail pass before launch.
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.1
---

# UI Details

Part of unslop-kit by Athul Iyju Jacob. A screen can pass every check and still feel like nobody was there. What people read as human is evidence of attention: a number column that lines up, a headline that breaks where a person would break it, a corner that follows the corner around it, one row drawn differently because its content is different. This skill is the last pass. It adds nothing new to the screen. It finishes what is there.

Run it after the larger problems are solved. Details on a broken layout are wasted.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Which screens get the pass? [the screen in front of you, at phone and desktop widths]
2. May layout and copy change, or only finish? [finish only: propose anything larger]
3. Is the content on the screen real? [treat it as sample content and say what needs real data]
4. What should people feel using it, in three plain words? [take the tone from the brief, or from the product itself]

## Run it

1. **Look at the rendered screen** at full size (with `unslop-eyes`), then zoom to 200% and move across it edge by edge. Details are found by looking, not by reading code.
2. **Go through the sections below in order** and note each miss with its place.
3. **Fix at the source:** a token or a shared component, so the detail holds everywhere.
4. **Look again** and compare with the first screenshot. Nothing outside the details should have moved.

## Numbers

- Tabular figures wherever numbers change or stack: `font-variant-numeric: tabular-nums`. Proportional figures in running text.
- Columns of numbers align right, with the same number of decimals in every row.
- Units and currency are quieter than the figure they belong to, and never wrap away from it.
- Real separators and symbols: a true minus for negatives, a multiplication sign for dimensions, a degree sign for degrees, non-breaking spaces between a number and its unit.

## Text

- Headlines break by sense. `text-wrap: balance` for headings, `text-wrap: pretty` for paragraphs, and a non-breaking space before the last short word where it still strands.
- Typographic quotes and apostrophes, not straight ones, in copy people read.
- Truncation is a decision: one line with an ellipsis and the full text available, or a set number of lines. Never a word cut by a container edge.
- Line length between 45 and 75 characters for text people read.
- Negative letter spacing only on large display sizes. Small text needs none, or slightly positive.

## Alignment by eye

- Align what the eye sees. Round and pointed shapes need to overshoot a little to look level with square ones: a play triangle sits right of center, a circle beside a square is a touch larger.
- Icons sit on the text's optical middle, usually 1px lower than the mathematical center, and match its weight and color.
- Text in a button is centered by its visible letters. Check labels in capitals and labels with descenders.
- The first baseline of neighboring columns matches, even when their font sizes differ.
- A two pixel miss is worse than a twenty pixel one. Make edges share a line, or sit clearly apart.

## Corners and lines

- **Nested corners are concentric.** Inner radius equals outer radius minus the gap between them. A 12px card with 8px padding holds a 4px element, not another 12px one.
- Radius grows with size. Small controls get small radii, large surfaces larger ones. One value on everything is a tell.
- Hairlines are 1px in the text color at 8 to 12% opacity, so they work on any surface. Fixed grays turn harsh or vanish when the surface changes.
- An image on a surface of similar value gets an inset hairline so its edge is defined.
- A line that separates nothing is removed.

## Feel

- Hit areas are at least 44px on touch screens and 24px with a pointer, even when the visible mark is smaller. Extend with padding, not with a larger icon.
- Things that can be clicked look and behave like it everywhere: one pointer rule, one hover response, one press response.
- Pressing answers at once, within 100ms, with a small change. Loading states appear only after a short delay, so fast responses do not flicker.
- Focus is visible, follows the shape of the control and never jumps to a surprising place.
- Selection color, scrollbar styling, caret color and scroll margins under a sticky header are set once and match the palette.
- Layout does not shift when content arrives. Space is reserved for images, numbers and late content.

## Real content

- Names, places, prices and dates that could exist for this product, in its market, with realistic spread: a long name, a short one, an empty value, a large number.
- Design the awkward cases the sample data hides: the 40-character title, the zero, the single item, the list of 300.
- Dates and times in the form the audience uses, with the day of the week where it helps.
- Anything on screen that is not true is marked as sample content in the report.

## What a person would not do

Generated screens are regular where a designer would respond to the content. Look for these and break each one with a reason:

- Every card the same size, whatever it holds. Size follows importance.
- The same shadow, radius and padding on every element, whatever its height or role.
- Three or four of everything, because the grid had that many columns.
- Every section opened the same way: small label, heading, one line of text.
- Icons added to every item, including the ones no icon fits.
- Perfect symmetry where the content is not symmetric.
- Emphasis on everything: bold, color and size all used at once, on several things.

A real difference in the content deserves a visible difference in the design. A difference with no reason is noise.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Seen rendered and at 200%, edge by edge
- [ ] Tabular figures, aligned columns, true symbols, units that do not wrap away
- [ ] Headings and paragraphs wrap by sense, truncation decided
- [ ] Icons, button labels and baselines aligned by eye
- [ ] Nested corners concentric, radius by size, hairlines from the text color
- [ ] Hit areas, press response, focus, selection and scroll behavior set
- [ ] No layout shift, awkward content cases designed
- [ ] Mechanical regularities found and broken with a reason
- [ ] Nothing outside the details moved
