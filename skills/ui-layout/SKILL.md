---
name: ui-layout
description: Composes pages and screens so the eye knows where to go, covering visual hierarchy, grids, spacing systems, alignment, grouping, density, whitespace and section rhythm. Use when the user asks to fix or improve a layout, spacing, alignment, hierarchy or composition, says a page feels cluttered, flat, cramped, empty or "off", or when a UI has everything centered and stacked, equal-weight cards in a grid, boxes inside boxes, no clear focal point or spacing that changes from block to block.
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.0
---

# UI Layout

Part of unslop-kit by Athul Iyju Jacob. A layout is an argument about what matters. Generated layouts make no argument: every block centered, every card the same size, every section the same height, so the eye has nowhere to start. This skill decides what comes first and arranges everything else to support it.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. What is the one thing a person must see or do on this screen? [the main action or the main number already on it]
2. May the order of sections change, or only the arrangement inside them? [only inside sections]
3. Is this dense working software or a page to read and decide? [judge from the content, and say which you chose]
4. Is there a grid or spacing scale already in use? [use the project's; otherwise a 12-column grid and a 4px scale]

## Run it

1. **Rank the content.** Write the elements of the screen in order of importance. One first, two or three second, the rest third. If you cannot rank them, the layout cannot either: ask.
2. **Look at the current page** as a whole (with `unslop-eyes`). Blur your view: what stands out first? It should be the first item on your list. When it is something else, fix that before anything smaller.
3. **Set the structure:** container, grid, regions.
4. **Give each rank its weight** with size, position, space and contrast.
5. **Set spacing from the scale,** tighter inside groups than between them.
6. **Check alignment:** every edge shares a line with something.
7. **Look again** at phone and desktop widths.

## Hierarchy

Weight comes from five things, in roughly this order of strength: size, position (top and left are read first in left-to-right languages), space around an element, contrast with its surroundings, and color.

- **One focal point per screen.** The thing ranked first is clearly the largest or the most isolated.
- **Three levels are enough.** More than three reads as noise.
- **Make differences obvious or remove them.** Two things 10% apart in size look like a mistake. Make them the same, or clearly different.
- **Whitespace is a tool, not leftover.** Space around an element says it matters. Crowding says it does not.
- **De-emphasize to emphasize.** It is usually easier to quiet the secondary things than to make the primary one louder.

## Grouping

- **Proximity first.** Things that belong together sit closer to each other than to anything else. A label is nearer to its field than to the field above.
- **Then alignment and likeness.** Shared edges and shared styling group things without drawing a box.
- **Boxes last.** A border, card or background is the strongest grouping tool and the most expensive. Use it for real objects (something clicked, dragged or with its own state), not for every section. Never a box inside a box.
- **Lines only where structure needs them:** inputs, dense tables, a real boundary. If removing a line loses nothing, remove it.

## Grid and structure

- A 12-column grid with a 24px gutter covers most pages; it divides into halves, thirds and quarters. Apps often need only a sidebar plus fluid content.
- Container widths: about 1200 to 1280px for marketing pages, 1440 to 1600px for apps, about 720px (`65ch`) for reading.
- Page padding: 16px on phones, 24px on tablets, 32px and up on desktop.
- **Break symmetry on purpose.** A 7 and 5 or 8 and 4 split usually reads better than two equal halves, because it shows which side leads.
- **Vary card sizes with their importance.** A wide chart beside a narrow list, three compact stats above one large panel. A grid of equal boxes says everything is equally unimportant.
- Let content set the height. Do not force equal-height sections or fill space because it is empty.

## Spacing

- One scale on a 4px base: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Inside a control: 4 to 12. Between related items: 8 to 16. Between groups: 24 to 32. Between sections: 64 to 128 on desktop, 48 to 64 on phones.
- The same relationship always gets the same space. Same component, same padding.
- Space between sections is larger than any space inside one, so sections read as sections without dividers.
- The gaps between sections are not all the same. Give more space before a change of topic and less between sections that continue one idea. Identical gaps everywhere make every section equally important, which means none is.
- Neighboring edges either align exactly or sit clearly apart. A 2px offset looks like an error.

## Alignment

- Pick few alignment lines and reuse them. Count the distinct left edges on a screen; fewer is calmer.
- Left-align text and anything read in a list. Center only short, isolated things.
- Align by what the eye sees, not by the box: icons and round shapes often need a nudge to look aligned, and text aligns on its baseline.
- Numbers in a column align right, with tabular figures.

## Density

- **Working software** is dense and calm: 32 to 36px rows, 14px text, quiet chrome, more on screen.
- **Pages to read and decide** are open: larger type, more space, one idea per section.
- Do not mix the two on one screen. A marketing-sized card in a dense table view looks broken.

## Common problems and what to do

| Symptom | Fix |
|---|---|
| Everything centered and stacked | Left-align, and split text from visual on a 7 and 5 grid |
| Wall of equal cards | Rank them, enlarge the first, turn the rest into a list |
| Cluttered | Remove boxes and lines, group by space, cut what ranks last |
| Flat, nothing stands out | Quiet everything secondary, give the primary more size and space |
| Cramped | Raise space between groups before space inside them |
| Empty and floating | Tighten groups, anchor content to the grid, reduce section height |
| Looks "off" | Check edges for near misses and spacing for values off the scale |

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Content ranked, one focal point per screen
- [ ] Three levels of hierarchy at most, with obvious differences
- [ ] Grouping by proximity and alignment before boxes, no box in a box
- [ ] Grid and container chosen for the kind of page
- [ ] Every space from the scale, larger between groups than inside
- [ ] Few alignment lines, no near misses
- [ ] Density fits the job and is consistent
- [ ] Looked at rendered on a phone and a desktop, with the blur test
