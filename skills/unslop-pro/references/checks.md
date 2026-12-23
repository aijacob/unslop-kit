# Scanner checks

`scripts/slop-scan.mjs` reads CSS, Sass, Less, HTML, JSX, TSX, Vue, Svelte, Astro, MDX, PHP and the common template languages (Liquid, Twig, ERB, Handlebars, Nunjucks, EJS, Razor), and plain scripts that hold markup or styled components. Node 20 or newer, no dependencies, no network, and it changes no file.

```
node <skill folder>/scripts/slop-scan.mjs <file-or-folder> [more paths] [options]
```

| Option | What it does |
|---|---|
| `--only id,id` | Run only these checks |
| `--max N` | Findings to print, 60 by default, 0 for all |
| `--json`, `--sarif`, `--github` | Findings for a program, for code scanning, or as annotations on a pull request. The receipt goes to stderr |
| `- --as html` | Read pasted code from stdin |
| `--verify ID` | Check that a receipt belongs to the files as they are now |
| `--no-config` | Ignore `.unslop/scan.json`, to see everything it silences |
| `--list` | Print every check |

Exit code 0 means nothing blocking, 1 at least one blocking finding, 2 a wrong call, and 3 that nothing was read. Code 3 is not a pass.

A finding is a prompt to look at the line, not a verdict. When you scan a folder, the files are read together: a reduced-motion rule in the global styles counts for every component, and colors are followed through their variables.

## When it was a decision

For one line, add `unslop:allow` with a note saying who decided. For the whole project, the user can keep `.unslop/scan.json` at the root:

```json
{
  "allow": { "tracked-caps": "Brand book, page 12: labels are set in capitals" },
  "colors": ["#5b2be0"],
  "fonts": ["Inter"],
  "ignore": ["legacy/**"]
}
```

`allow` needs a reason for each check, or the check stays on. `colors` and `fonts` are the brand's own, so they are no longer read as defaults. Every run prints what this file silenced, and `--no-config` shows the full result.

## In a declaration, rule or line of markup

| Check | Level | What it finds | What to do |
|---|---|---|---|
| `gradient-text` | Blocks | Text filled with a gradient | Use one solid text color |
| `glow` | Blocks | Colored glow around an element | Remove it. Show depth with a surface step or a small neutral shadow |
| `hue-gradient` | Warns | Gradient that runs from one hue to another | Use a neutral surface, or a tone shift inside one hue |
| `heavy-shadow` | Warns | One heavy black shadow | Layer two or three soft shadows from one light direction, tinted toward the background |
| `pure-black` | Warns | Pure black surface | Use a dark neutral with a little of the brand hue, and show height with lighter surfaces |
| `frosted-glass` | Warns | Frosted glass panel | Use a plain raised surface with a hairline |
| `blur-blob` | Warns | Large blurred shape used as decoration | Remove it, or replace it with one real image |
| `transition-all` | Blocks | Transition on every property | Name the properties: color, background-color, border-color, opacity, transform |
| `ease-in` | Warns | ease-in on a transition, which starts slowly | Use an ease-out curve so the interface responds at once |
| `linear-easing` | Warns | linear timing on a transition, which feels mechanical | Use an ease-out curve on transitions. Keep linear for spinners, marquees and progress bars |
| `slow-transition` | Warns | Transition longer than half a second | Keep feedback near 150ms and larger changes under 300ms |
| `hover-jump` | Blocks | Element grows or jumps on hover | Change color or surface on hover. Keep movement for presses, and small |
| `endless-motion` | Warns | Animation that never stops | Remove looping motion from anything that is not live or loading |
| `focus-removed` | Blocks | Focus outline removed with nothing in its place | Add a :focus-visible style, such as a 2px outline with a 2px offset |
| `heavy-weight` | Warns | Font weight of 800 or more | Use 400 to 600 and carry hierarchy with size and color |
| `tracked-caps` | Warns | Uppercase label with wide tracking | Use sentence case at normal tracking, unless the brand defines this label style |
| `tiny-text` | Warns | Text smaller than 12px | Use 12px at the least, and 14px or more for text people read |
| `justified` | Warns | Justified text | Align text left. Justified text opens uneven gaps on screens |
| `arbitrary-value` | Warns | One-off spacing value in a utility class | Use a step from the spacing scale |
| `div-button` | Blocks | Clickable div or span | Use a <button> for actions and an <a href> for navigation |
| `arrow-label` | Warns | Arrow typed onto the end of a link or button label | Let the words carry the action. If an arrow earns its place, use an icon from the set with aria-hidden |
| `placeholder-image` | Blocks | Image from a placeholder service | Use the real image, or leave a sized empty slot until there is one |

## Across a whole file, mostly the newer look

These need more than one line to judge: a tag and what is inside it, a color and what is behind it, the same thing repeated.

| Check | Level | What it finds | What to do |
|---|---|---|---|
| `edge-stripe` | Warns | Thick colored stripe down one edge of a card or panel | Remove the stripe and say the state in words, or use a plain full border. Keep a stripe for quotes, alerts and the current item in a menu |
| `status-dot` | Warns | Small colored dot placed beside a label | Remove it when the words already carry the status. Keep a dot only where it is the signal, such as unread or online, with a text equivalent |
| `icon-tile` | Warns | Icon set in its own tinted rounded tile | Drop the tile, and the icon too unless it tells items apart. Lead with the words, a real image or the figure |
| `accent-word` | Warns | One or two words of a heading set in another color or style | Set the whole heading in one style and let the wording carry the stress |
| `decorative-number` | Warns | 01, 02, 03 set over items that are not steps | Remove the numbers. Real steps keep theirs, in an ordered list |
| `static-badge` | Warns | New, Beta or Popular badge written into the markup | Remove it, or tie it to something that turns it off |
| `default-accent` | Warns | Accent color is the stock indigo or violet | Take the accent from the product, its material or its brand. If violet is the brand, declare it in .unslop/scan.json |
| `stock-palette` | Warns | Cream page with a terracotta accent, the palette many generated pages now share | Keep it only if the subject calls for it. Otherwise take both colors from the product |
| `default-font` | Warns | Inter, Geist or Space Grotesk is the only typeface | Choose a face for the tone of this product, or use the system stack and save the download |
| `sparkle-icon` | Warns | Sparkle or wand icon standing for an AI feature | Name what the feature does, in words |
| `stock-icons` | Warns | The usual feature icons: bolt, rocket, shield, rising arrow | Use an icon only where it tells items apart. Otherwise show the feature itself or let the words stand |
| `card-kit` | Warns | The same rounded, bordered card around five or more things | Group by space first. Frame only what is lifted, picked up or compared, and give the lead item its own form |
| `nested-cards` | Warns | Card inside a card | Remove the inner frame and group with space, a heading or one hairline |
| `entrance-everywhere` | Warns | Every section fades or slides in as it scrolls into view | Show the content at once. Keep one entrance at most, on the first screen |
| `count-up` | Warns | Figure that counts up from zero on load | Show the number. Animate it only when it changes while someone watches |
| `animate-layout` | Warns | Transition on size, position or spacing, which lays the page out again on every frame | Animate transform or opacity, or let the change happen at once |
| `low-contrast` | Warns | Text under 4.5 to 1 on its own background | Darken or lighten the text until it passes. Measure it, do not judge it by eye |
| `faint-text` | Warns | Muted text color too light for the page behind it | Move the muted step until it reaches 4.5 to 1 on the page color |

## Sprawl and missing rules

| Check | Level | What it finds | What to do |
|---|---|---|---|
| `off-grid` | Warns | Spacing values off the 4px grid | Move them to the scale: 4, 8, 12, 16, 24, 32, 48, 64 |
| `size-sprawl` | Warns | More than 8 font sizes in one file | Reduce to a scale of 6 to 8 sizes |
| `family-sprawl` | Warns | More than 3 font families in one file | Use one interface family and at most one partner |
| `color-sprawl` | Warns | More than 12 literal colors outside the token definitions | Define color roles once and use them everywhere |
| `radius-sprawl` | Warns | More than 5 corner radii in one file | Reduce to three or four steps |
| `pill-everything` | Warns | Fully rounded corners on four or more kinds of element | Keep full rounding for tags and avatars. Give controls and cards a radius by size |
| `inline-styles` | Warns | More than 10 inline style attributes | Move the styles into classes so they can share values |
| `important-sprawl` | Warns | More than 10 uses of !important | Fix the selector order instead of forcing the cascade |
| `no-color-scheme` | Warns | Dark theme with no color-scheme declared | Set color-scheme on the root for each theme, so form controls, scrollbars and the page canvas follow it |
| `no-press` | Warns | Hover styles but no pressed state | Add an :active style, such as a darker surface or scale(0.97), so a click is felt the moment it lands |
| `dead-form` | Warns | Form with no action and no submit handler | Give the form an action, or handle its submit event, so pressing Enter or the button does something |
| `no-reduced-motion` | Warns | Motion with no prefers-reduced-motion rule | Add a rule that turns non-essential motion off for people who ask for less |
