---
name: ui-color
description: Builds and repairs color systems for interfaces, from one brand color to a full set of roles for light and dark themes, with a palette generator that works in OKLCH and proves every text and surface pairing for contrast. Use when the user asks for a color palette, color scheme, dark mode, theme, brand colors applied to a UI, accessible colors, or to fix a UI that is all purple gradients, has ten near-identical grays, unreadable gray text, color used with no meaning, or a dark theme that is just the light one inverted.
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# UI Color

Part of unslop-kit by Athul Iyju Jacob. Generated interfaces pick colors one element at a time, which is how a screen ends up with eleven grays, a gradient on every surface and text nobody can read. A color system is the opposite: a few roles, each with one value per theme, each checked against the surfaces it sits on. This skill builds that system and applies it.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Is there a brand color, and is it fixed? [use the one in the logo or the brief; if none, derive one from the product's world and say so]
2. Light, dark or both? [the themes that exist now]
3. Is this an app people work in for hours, or a page they visit? [an app: neutrals stay almost gray. A page: neutrals may lean toward the brand]
4. Which colors already carry meaning here, such as status or categories? [success, error and warning only]

## Run it

1. **Find the real brand color.** From the brief, the logo file or the brand book. A violet-to-blue gradient is not a brand color unless the owner says it is.
2. **Generate the roles.** `node "${CLAUDE_SKILL_DIR}/scripts/palette.mjs" "#a8431f" --tint 0.3` prints CSS custom properties for both themes and a contrast table. `--tint` sets how far the neutrals lean toward the brand hue: 0 to 0.3 for apps, up to 1 for landing pages. `--json` gives data, `--table` the contrast table alone.
3. **Adjust by eye, then re-prove.** The generator is a starting point. Change a value if the brand needs it, then check the pair again (with `unslop-a11y`, its contrast script).
4. **Apply by role.** Replace literal colors in the code with the roles. In projects without CSS variables, write the same literal values everywhere and list them in a comment.
5. **Look at it rendered** in each theme (with `unslop-eyes`), and fix what the numbers did not catch.

## The roles

| Role | Use | Rule |
|---|---|---|
| `bg` | The page behind everything | Never pure white on a white-card design; a step off, so surfaces can lift |
| `surface` | Cards, panels, inputs | One step from `bg` |
| `raised` | Hover and active rows, wells, selected items | One step from `surface` |
| `border` | Hairlines and dividers | The text color at about 10% opacity, so it adapts to any surface |
| `text` | Headings and body | 12:1 or better on every surface |
| `text-2` | Secondary text | 7:1 or better |
| `muted` | Meta and captions only | 4.5:1 or better. Never for body text |
| `accent` | The primary action, the selection, the one number that matters | A few percent of the screen |
| `accent-text` | Text on the accent | 4.5:1 on `accent` |
| `accent-ink` | The accent used as text or an outline: links, focus ring | 4.5:1 on every surface. Often a different shade from `accent` |
| `positive`, `negative`, `warning` | Meaning only | Toned to sit in the palette, always paired with text or an icon |

Three text roles, one accent. If a design seems to need a fourth gray, it needs a clearer hierarchy instead.

## Rules

- **Neutrals carry the interface.** Backgrounds, surfaces, borders and text come from one ramp with one faint tint. Color goes to the accent, to meaning and to the one or two moments the screen is built around.
- **Tint, do not dye.** Neutral chroma stays so low that no surface reads as a color on its own. If a background looks beige, blue or green, it has gone too far for an app.
- **One accent, used rarely.** If everything is highlighted, nothing is. Count the accent's appearances on a screen; more than a handful means some are decoration.
- **The brand color may need two shades.** A fill that takes white text and an ink that reads on white are often different. Keep the hue, move the lightness, and tell the owner when the fill had to shift.
- **Color is never the only signal.** Errors get words and an icon, links in text get an underline, chart series get labels.
- **Gray on color is never gray.** On an accent fill, mute text with opacity of white or black, not with a gray.
- **Gradients.** A small tone shift inside one hue is fine. Hue-to-hue gradients, gradient text and colored glows are slop unless the brand system defines them.
- **Charts.** One accent on the series that matters, neutral steps for the rest. Several hues only when series must be told apart, and then check them for color-blind readers: vary lightness as well as hue.

## Dark themes

A dark theme is its own design, not an inversion. With `ui-dark-mode` installed, use it for the full theme and the switch; the rules here cover the colors.

- The page is the darkest surface. Raised surfaces get **lighter**, in small steps. Depth comes from those steps, hairlines and a lit top edge before shadows.
- Avoid pure black backgrounds and pure white text. Near-black and off-white are easier to read for long.
- Lower the chroma of accents and status colors, and raise their lightness, or they glow against dark surfaces.
- The accent as a fill can stay; the accent as text almost always needs a lighter shade.
- Check every pair again. A palette that passes in light proves nothing about dark.
- Ship both: `prefers-color-scheme` for the default, and a `data-theme` attribute so a person can override it.

## Picking a color when there is no brand

Take it from the product's world, not from what is fashionable. Warm, human or food: amber, terracotta, coral. Technical or precise: cobalt, teal. Natural or calm: moss, sage. Money and trust: deep green, navy. Avoid the violet-to-blue family unless the brand is purple, because it is the default of every generated interface.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Brand color confirmed, or the derived one stated as derived
- [ ] Roles generated, then every text role checked on every surface in each theme
- [ ] Three text roles, one accent, status colors with a second signal
- [ ] Neutrals tinted so faintly that no surface reads as a color
- [ ] Dark theme designed with lighter raised surfaces and softened accents
- [ ] Literal colors in code replaced by roles
- [ ] Looked at rendered, in each theme
