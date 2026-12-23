---
name: ui-depth
description: Gives an interface believable depth from one light source, covering elevation levels, layered and tinted shadows, lit edges, recessed wells, pressed states, gloss and reflection, and when to use a border or a surface step instead, with a generator that prints matched shadow tokens for light and dark themes. Use when the user asks for natural or realistic shadows, lighting, reflection, depth, elevation, a less flat or less fake look, or when a UI has the same gray shadow under everything, heavy black drop shadows, colored glows, glass panels, shadows pointing in different directions or cards that look pasted on.
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# UI Depth

Part of unslop-kit by Athul Iyju Jacob. Depth on a screen is a picture of light. When it looks fake, the light is wrong: the same shadow under a tooltip and a page, a glow that comes from nowhere, a highlight on the bottom of a button. Generated UI gets this wrong because it copies shadows as decoration. This skill sets one light, decides how high each thing sits, and derives every shadow, edge and reflection from those two facts.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. How much depth suits the product: flat with hairlines, soft and layered, or tactile controls? [soft and layered, with tactile detail only on primary controls]
2. Which themes exist? [build for the themes that exist now]
3. Are there shadow or elevation tokens already? [use and repair the project's; otherwise create four levels]
4. Is glass, blur or gloss part of the brand? [no: keep surfaces opaque]

## Run it

1. **List what floats.** For each kind of element, write its height: on the page, slightly raised, a card, a menu, a dialog. Most things are on the page. If everything is raised, nothing is.
2. **Look at the current shadows** (with `unslop-eyes`, and the `slop-scan` checks `glow` and `heavy-shadow` from `unslop-pro`). Note every direction, color and blur in use.
3. **Generate one set of tokens:** `node "${CLAUDE_SKILL_DIR}/scripts/shadow.mjs" "<light background>" --dark "<dark background>"`. It prints four shadow levels, a lit edge, a recess and a control treatment for each theme, tinted from the background you give it. Node 20 or newer, no dependencies.
4. **Assign levels by height,** replace one-off shadows with the tokens, and remove shadows from things that do not float.
5. **Add edges and recesses** where the product is meant to feel tactile.
6. **Look at it rendered** in each theme. Squint: raised things should separate from the page without any one shadow drawing the eye.

## The light

- **One light, above the screen, slightly in front.** Shadows fall straight down. Every shadow in the product has a zero or near-zero horizontal offset and a positive vertical one.
- **Height sets the shadow.** Higher means a longer offset, a wider blur and a fainter edge. A tooltip and a dialog never share a shadow.
- **Top edges are lit, bottom edges are shaded.** A highlight on the lower edge reads as light from below, which looks wrong at once.
- **Light is neutral.** A shadow is the background with light removed, so it carries the background's hue at low saturation. A purple shadow under a white card is a glow, not a shadow.

## Shadows

- **Layer them.** Real shadows have a tight dark part near the object and a wide faint part further out. Two or three layers at 4 to 8% opacity each look natural. One layer at 30% looks like a sticker.
- **Tint them** toward the surface they fall on. Pure black shadows look dirty on warm or colored backgrounds.
- **Four levels cover most products:** a resting control, a card, a menu or popover, a dialog. Name them by level, not by component.
- **Shadows fall on something.** A shadow needs a background lighter than itself to show. On dark themes, see below.
- **Movement changes height.** A pressed button sits lower: smaller shadow, 1px down. A dragged card sits higher: larger shadow. Hover is a color or surface change, not a jump.

## Edges and recesses

- **A lit top edge** makes a surface feel like it has thickness: `inset 0 1px 0` in white, strong on light surfaces that are not already white, 4 to 8% on dark ones.
- **A tactile control** has the lit top edge, a shaded bottom edge and a small contact shadow. Use it on the primary action, not on every element.
- **A recess** is the reverse: shadow inside the top edge, a faint light line along the bottom lip. Use it for wells, tracks, inputs and anything content is put into.
- **Raised and recessed parts agree.** A switch has a recessed track and a raised knob, lit from the same side.

## Reflection and gloss

- **Most interface surfaces are matte.** Paper, card and brushed surfaces do not reflect. Matte is the default.
- **Gloss is a material claim.** If something shines, it shines because of the one light: a short soft highlight near its top edge, never a diagonal white stripe and never a mirrored copy fading below it.
- **Glass and blur** belong to layers that really sit over moving content, such as a bar over a scrolling page. As a card style on a flat background, blur has nothing to blur and reads as decoration.
- **Product photos** bring their own light. Match the direction: a photo lit from the left beside controls lit from above looks pasted in. Choose or request images lit from above and in front.

## Border, step or shadow

| The element | Use |
|---|---|
| Sits on the page as part of it: a section, a table, a list | Space, or a hairline. No shadow |
| Is a distinct object at rest: a card you can open | A surface step and a hairline, or the first shadow level. Not both at full strength |
| Floats over other content: menu, popover, toast | A shadow level, plus a hairline in dark themes |
| Takes over the screen: dialog, sheet | The top level, and a dimmed backdrop |
| Receives content: input, well, track | A recess |

## Depth in dark themes

Dark shadows on dark surfaces barely show, so the order of tools changes: first a lighter surface for anything raised, then the lit top edge, then a stronger layered shadow for things that float over other content. With `ui-dark-mode` installed, follow it for the rest of the theme.

## Common problems

| Symptom | Fix |
|---|---|
| Same soft gray shadow under everything | Assign heights, keep shadows only for what floats |
| Heavy black drop shadow | Split it into two or three faint layers and tint it |
| Colored glow | Remove it. Depth is a surface step and a neutral shadow |
| Shadows going different ways | One light: zero horizontal offset everywhere |
| Cards look pasted on | Add the contact layer, the tight shadow close to the edge |
| Flat and lifeless after removing shadows | Add surface steps and a lit edge on the few raised things |
| Glass panels on a plain background | Opaque raised surface with a hairline |

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Every element has a height, and most sit on the page
- [ ] One light: shadows fall straight down, top edges lit, bottom edges shaded
- [ ] Shadows layered and tinted from the background, from one set of tokens
- [ ] No glows, no single heavy shadow, no shadow on things that do not float
- [ ] Pressed and dragged states change height, hover does not jump
- [ ] Recesses for wells, tracks and inputs where the product is tactile
- [ ] Gloss and glass only where the material and the layer are real
- [ ] Dark theme uses surface steps and lit edges first
- [ ] Seen rendered in each theme
