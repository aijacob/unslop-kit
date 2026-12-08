# Catalog of tells

What gives a generated interface away, and what to do instead. The scanner finds the ones marked with its check name. The rest need you to look at the rendered screen.

A tell is a default that nobody questioned. If the user or the brand chose it, it is a decision, not a tell.

## Sameness

- **Everything is the same size.** Cards, sections and headings repeat at one weight, so nothing leads. Rank the content, enlarge what is first, shrink or list what is third.
- **Three identical cards with an icon, a title and a line.** The signature of a template. Use a list, a photo with captions, or two uneven blocks, and write a specific line for each.
- **Every section looks like the last.** Same height, same centered heading, same grid. Vary the rhythm: dense then open, text left then visual left.
- **The whole page is centered.** Left-align anything longer than two lines, and set text against a visual on an uneven split.
- **It would fit any product.** Change the name in your head. If nothing else would need to change, the screen has no subject yet.

## Surfaces and color

- **Purple, violet or pink gradients** on backgrounds, buttons and cards (`hue-gradient`). Use a neutral surface. Keep color for the accent and for meaning.
- **Gradient-filled text** (`gradient-text`). One solid text color.
- **Glows**: colored shadows with wide blur around cards, buttons and icons (`glow`). Depth comes from a surface step or a small neutral shadow.
- **Frosted glass panels** over a colorful background (`frosted-glass`). A plain raised surface with a hairline.
- **Blurred blobs and orbs** behind content (`blur-blob`). Remove them, or use one real image.
- **A dozen near-identical grays and tints** (`color-sprawl`). One neutral ramp, three text roles.
- **Color on everything.** When every element is highlighted, none is. One accent, used a handful of times a screen.
- **Gray text that cannot be read,** especially on colored fills. Measure it. On color, mute with opacity of white or black, never with gray.
- **A dark theme that is the light one inverted.** Give it its own surface steps and softer accents.

## Type

- **Very heavy headings** at 800 or 900 (`heavy-weight`). Use 400 to 600 and let size and color carry the hierarchy.
- **Uppercase labels with wide tracking** above everything (`tracked-caps`). Sentence case, unless the brand system defines that label.
- **A new size for every block** (`size-sprawl`). Six to eight sizes, each with a role.
- **Tiny meta text** under 12px (`tiny-text`). Raise it.
- **Several typefaces with no reason** (`family-sprawl`). One for the interface, one partner at most.
- **A small label over every heading.** Keep one where it earns its place, remove the rest.
- **Long lines running the full width.** Cap text blocks at about 65 characters.
- **Monospace for decoration** on numbers, labels and tags. Keep it for code.

## Space and layout

- **Spacing with no system**: 13px here, 22px there (`off-grid`, `arbitrary-value`). Everything from one scale on a 4px base.
- **Boxes inside boxes.** A card in a card in a section with a border. Group by space first and remove the inner frames.
- **Lines between everything.** Keep dividers for dense tables and real boundaries.
- **Everything is a pill** (`pill-everything`). Radius by size: small for controls, larger for cards, full only for tags and avatars.
- **Too many corner radii** (`radius-sprawl`). Three or four steps.
- **Near misses.** Edges two or three pixels apart. Align them or separate them clearly.
- **An app squeezed into a narrow centered column.** Give working software a sidebar, full width and real density.

## Components

- **Clickable divs** (`div-button`). Buttons for actions, links for navigation.
- **No focus ring** (`focus-removed`). Always a visible focus style.
- **Three or more buttons side by side** with equal weight. One primary action, one quieter secondary, the rest elsewhere.
- **Badges everywhere**: New, Pro, Beta, each glowing. Remove them, or keep one as quiet text.
- **Stat cards stuffed with sparklines, rings and icons.** A label, a figure, and the change with what it compares to.
- **Rainbow charts.** One accent on the series that matters, neutral steps for the rest, labels instead of a legend where possible.
- **Hover states that grow or lift the element** (`hover-jump`). Change color or surface.
- **Components with only a happy state.** Add empty, loading and error.

## Icons and imagery

- **Emoji as icons** in navigation, buttons, headings and lists. One line icon family, or nothing.
- **A sparkle for anything involving AI.** Name what the feature does.
- **Icons in colored rounded tiles** before every heading. Remove the tiles, and usually the icons.
- **Icons from several families,** some filled and some outlined. One family, one weight.
- **Stock robots, glowing brains, abstract 3D shapes.** Show the product, the place or the result.
- **Placeholder images** from a placeholder service (`placeholder-image`). The real image, or a sized empty slot.
- **An invented logo**: a letter in a gradient square. Use the real mark, or the name set in type.

## Words

- **A greeting as the page title,** often with a waving hand. Name the page or the period.
- **A headline that fits any product.** Say what this one does, for whom.
- **Hype**: supercharge, seamless, unlock, effortless, next-level. Say the concrete result.
- **Exclamation marks** in interface text. Plain statements.
- **Invented proof**: "Trusted by 10,000+ teams", five stars with no source, logos nobody approved. Confirm it or remove it.
- **False urgency.** A real date, or nothing.
- **Changes with no reference**: "+12%". Compared with what?
- **Placeholder data**: round numbers, "Test User", bracketed names. Realistic sample data.
- **Raw machine formats** shown to people: ISO timestamps, internal IDs. Translate them.

(With `unslop-copy` installed, its scanner finds most of these.)

## Motion

- **Things that pulse, float or shimmer forever** (`endless-motion`). Motion only where something is live or loading.
- **`transition: all`** (`transition-all`). Name the properties.
- **Slow or late-starting transitions** (`slow-transition`, `ease-in`). Short, with an ease-out curve.
- **Every section animating in on scroll.** One quiet entrance at most, once.
- **No reduced-motion rule** (`no-reduced-motion`). Add one.

## Structure

- **Styles written inline on every element** (`inline-styles`). Classes that share values.
- **`!important` everywhere** (`important-sprawl`). Fix the selector order.
- **No headings, landmarks or labels.** Real structure, so the page works with a keyboard and a screen reader.

## After the cleanup

Removing the tells can leave a different kind of template: a gray page, a default typeface, one accent on one button. Check for it.

- The neutral ramp has no relation to the brand. Tint it faintly toward the brand hue, or choose the accent with more care.
- The typeface is whatever came first. Choose one for the Tone.
- The Focus is missing. A clean screen with nothing to look at is still nobody's screen.
