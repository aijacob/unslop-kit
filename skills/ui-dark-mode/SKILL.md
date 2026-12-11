---
name: ui-dark-mode
description: Designs and repairs dark themes as their own design, covering surface steps, text and accent colors, depth without heavy shadows, images, charts and form controls in the dark, and the switching mechanism with color-scheme, a system default, a saved choice and no flash on load. Use when the user asks for a dark mode, dark theme, dark UI, night mode or a theme toggle, or when a dark screen is pure black with pure white text, is the light theme inverted, has glowing saturated colors, invisible borders, white form controls and scrollbars, or flashes white before it loads.
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.1
---

# UI Dark Mode

Part of unslop-kit by Athul Iyju Jacob. A dark theme is a second design of the same product, not the first one with the colors flipped. Generated dark themes give themselves away fast: black and white at full strength, accents that glow, shadows nobody can see, a white date picker in the middle of a dark form. This skill builds the dark theme from how dark screens are read, then wires the switch so it never shows the wrong theme.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Which theme do people get first: the system's, light or dark? [the system's, with a switch that remembers the choice]
2. Is there a light theme to match, and may it change too? [match the light theme and leave it as it is]
3. Where is it used: a bright office, a dim room, outdoors on a phone? [mixed, so keep contrast comfortable at both ends]
4. Do logos, photos, charts and embeds have dark versions? [no: adapt them with the rules below and list what needs a real asset]

## Run it

1. **Look at what exists** in each theme (with `unslop-eyes`, run it once plain and once with `--dark`). List every surface, text role, border, shadow and state the light theme uses. The dark theme needs an answer for each one.
2. **Find how colors are set.** Tokens or custom properties make this a values job. Colors written straight into components must be moved into tokens first, or the dark theme will have holes.
3. **Build the surfaces,** then text, then accents and status colors, then depth, then media.
4. **Wire the switch** and the first-paint behavior.
5. **Check every pair for contrast** in the dark theme on its own. Passing in light proves nothing about dark.
6. **Look at it rendered** at phone and desktop widths, with the screen brightness low and high.

## Surfaces

- **The page is the darkest surface. Things that rise get lighter.** Three or four steps are enough: page, raised surface, a surface on top of that, and a recessed well darker than the page.
- **No pure black for the page,** unless the product is a media viewer where the screen should disappear. Use a dark neutral around 8 to 12% lightness, carrying a little of the brand hue so it belongs to the product.
- **Small steps.** 3 to 5% lightness between neighbors. Big steps turn a calm screen into stripes.
- **Hairlines replace most shadows.** A 1px line at 8 to 12% white separates surfaces that sit close in value.

## Text and color

- **No pure white for body text.** Around 90% lightness for primary text, about 70% for secondary and 60% for muted, each checked against the surface it sits on. 4.5 to 1 for text, 3 to 1 for large text and for the edges of controls.
- **Light text looks heavier on dark.** If the type feels bold, go down one weight or add a little letter spacing before changing color.
- **Lower the chroma and raise the lightness of accents.** A brand color tuned for white paper vibrates on a dark surface. The dark accent is a paler, calmer relative of the light one.
- **A filled accent button usually flips its text.** Pale accent with dark text reads better than a saturated fill with white text.
- **Status colors get the same treatment,** and still never carry meaning alone. Keep the icon or the word.
- **Tinted fills** (a selected row, a badge) are the accent at 12 to 20% over the surface, not a new color.

## Depth in the dark

Shadows are dark on dark, so they do less. Depth comes from three things, in this order:

1. The lighter surface step.
2. A lit top edge: `box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.06)`. One light above the screen catches the upper edge of anything raised.
3. A shadow below that is stronger than in light (around 35 to 50% black) and still layered, for menus and dialogs that float over other content.

With `ui-depth` installed, its `shadow.mjs` prints a matched light and dark set.

## Media and components

- **Photos:** leave them alone, or dim very slightly (`filter: brightness(0.9)`) when a bright image glares. Never invert a photo.
- **Logos and illustrations** drawn for white need a dark version. A black logo on a dark page is a bug. Use `currentColor` in inline SVG where you can, and list what needs a real asset.
- **Screenshots with white backgrounds** get a hairline border so their edge is visible, or a dark capture.
- **Charts:** grid lines at the hairline color, series colors from the dark palette, labels in the text roles. Check that two series are still told apart.
- **Form controls, scrollbars and the page canvas** follow `color-scheme`. Without it they stay light.
- **Focus rings** use the dark accent and must show on every surface step.
- **Embeds and maps** often have their own dark mode setting. Use it, or frame the embed so the light box looks intended.

## The switch

```css
:root { color-scheme: light; /* light tokens */ }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { color-scheme: dark; /* dark tokens */ }
}
:root[data-theme="dark"] { color-scheme: dark; /* dark tokens */ }
```

- **Follow the system first.** `prefers-color-scheme` decides until the person chooses.
- **A choice is remembered** and beats the system. Store it, and set `data-theme` on the root from a small inline script in the head, before the stylesheet paints, so the page never flashes the other theme.
- **The control says what it does.** A switch named "Dark theme" with `role="switch"` and `aria-checked`, or three options: System, Light, Dark. Not a bare sun or moon with no name.
- **Add `<meta name="color-scheme" content="light dark">`** so the browser paints the right canvas before CSS arrives, and a `theme-color` meta per scheme for the browser chrome on phones.
- **Where support allows,** `light-dark(lightValue, darkValue)` keeps both values on one line and follows `color-scheme`. Check the project's browser targets first.
- **Transitions:** do not animate the whole page between themes. A sudden, complete change is clearer than a half-second of mud.

## Common problems

| Symptom | Fix |
|---|---|
| Black page, white text, hard to read for long | Dark neutral page, text near 90% lightness |
| Looks like the light theme inverted | Rebuild the surface steps: darkest at the back, lighter as things rise |
| Accents and status colors glow | Lower chroma, raise lightness, flip button text to dark |
| Cards vanish into the page | Add a surface step and a hairline, then a lit top edge |
| White date picker, select or scrollbar | Set `color-scheme: dark` on the root for the dark theme |
| Flash of white on load | Set the theme from an inline head script and add the color-scheme meta |
| Logo or icon disappears | `currentColor`, or a dark asset |
| Borders that were fine in light are harsh | Use white at low opacity, not a fixed gray |

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Every surface, text role, border, shadow and state has a dark value, from tokens
- [ ] Page is a dark neutral, raised surfaces are lighter in small steps
- [ ] Text near 90, 70 and 60% lightness, every pair checked for contrast in the dark theme
- [ ] Accents and status colors calmer and paler than in light
- [ ] Depth from surface steps, a lit top edge and layered shadows only where things float
- [ ] Photos untouched, logos, charts and screenshots adapted, missing assets listed
- [ ] `color-scheme` set for each theme, controls and scrollbars follow
- [ ] System default, remembered choice, no flash on load, a named control
- [ ] Seen rendered in both themes at phone and desktop widths
