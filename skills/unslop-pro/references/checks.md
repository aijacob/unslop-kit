# Scanner checks

`scripts/slop-scan.mjs` reads CSS, SCSS, HTML, PHP, Vue, Svelte, JSX, TSX and Astro files and reports these tells with file and line. Node 20 or newer, no dependencies, no network.

```
node <skill folder>/scripts/slop-scan.mjs <file-or-folder> [--json] [--only id,id]
```

Exit code 0 means nothing blocking, 1 means at least one blocking finding, 2 means the call was wrong. A finding is a prompt to look at the line, not a verdict.

When the brand or the user chose something on purpose, add `unslop:allow` on that line with a note saying who decided, and the scanner skips it.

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

Utility-class forms of the same tells are found too, such as `bg-clip-text`, `transition-all`, `hover:scale-105`, `animate-pulse` and `font-black`.

## Across a whole file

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

Colors written inside custom property definitions are not counted by `color-sprawl`: defining the palette once is the fix, not the problem.
