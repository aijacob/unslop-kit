# Starting values

Defaults for each layer when the project has no system of its own. When it has one that works, keep its values and fix how they are used. These are where to start, not a house style: the intent moves them.

## Space

Scale, in px: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128.

| Where | Value |
|---|---|
| Inside a control | 8 to 12 |
| Between an icon and its label | 8 |
| Between related items | 8 to 16 |
| Between groups | 24 to 32 |
| Card padding | 20 to 24 |
| Page edge | 16 on phones, 24 on tablets, 32 on desktop |
| Between sections of a page | 96 to 128 on desktop, 56 to 72 on phones |

## Layout

| Thing | Value |
|---|---|
| App sidebar | 240 to 280 wide |
| App content | Fluid, capped near 1440 to 1600 |
| Marketing container | 1200 to 1280 |
| Reading column | About 65 characters, near 720 |
| Page header in an app | 56 to 64 tall |
| Navigation row | 36 tall on desktop, 44 on touch |
| Table row | 40 to 44, or 32 to 36 when dense |
| Breakpoints | The project's own. Otherwise 640, 768, 1024, 1280 |

## Type

One family for the interface, one partner at most.

| Role | Size | Line height | Weight |
|---|---|---|---|
| Caption, meta | 12 to 13 | 1.4 | 400 |
| Body in apps | 14 to 15 | 1.5 | 400 |
| Body on pages | 16 to 18 | 1.5 to 1.6 | 400 |
| Card or panel heading | 16 to 18 | 1.3 | 500 |
| Figure in a stat card | 28 to 32 | 1 | 500 |
| Page title in an app | 24 to 32 | 1.15 | 500 |
| Section heading on a page | 32 to 40 | 1.15 | 500 |
| Hero headline | 56 to 72 on desktop, 36 to 44 on phones | 1.05 | 400 to 600 |

Tracking is zero below 16px and may go slightly negative from about 40px up. Figures that align in columns or change in place use tabular numerals.

## Color

| Role | Light theme | Dark theme |
|---|---|---|
| Page background | A step off white | Near black, the darkest surface |
| Surface | White | One step lighter than the page |
| Raised | One step darker than the surface | One step lighter again |
| Border | The text color at about 10% | The text color at about 10% |
| Text | 12 to 1 or better on every surface | The same |
| Secondary text | 7 to 1 or better | The same |
| Muted text | 4.5 to 1 or better, meta only | The same |
| Accent | The brand color, for the main action and the Focus | Often the same fill, with a lighter shade for accent-colored text |

With `ui-color` installed, its `palette.mjs` generates these roles from one brand color and proves the contrast.

## Shape and depth

| Thing | Radius |
|---|---|
| Tags, small buttons | 4 to 6 |
| Buttons, inputs, rows | 8 |
| Cards | 12 to 16 |
| Panels, modals | 16 to 20 |

A corner inside another corner uses the outer radius minus the padding between them.

Shadows belong to things that float: menus, popovers, modals, sticky bars. Light theme: a small soft neutral shadow, such as `0 1px 2px rgba(0,0,0,0.05)` for raised controls and `0 8px 24px rgba(0,0,0,0.08)` for floating layers. Dark theme: lighter surfaces and a hairline, little or no shadow.

## Controls

| Thing | Value |
|---|---|
| Button and input height | 36 to 40, compact 32, touch and page actions 44 to 48 |
| Horizontal padding | 12 to 20 |
| Icon size | 16 to 20, one size per control size |
| Icon stroke | 1.5 to 2, matched to the weight of the text beside it |
| Focus ring | 2px outline, 2px offset, 3 to 1 against its surroundings |
| Touch target | 44 by 44 at the least on phones, never under 24 by 24 |

## Motion

One easing for nearly everything: `cubic-bezier(0.22, 1, 0.36, 1)`.

| Use | Duration |
|---|---|
| Hover, press, toggle | 100 to 160ms |
| Menus, popovers, tooltips | 160 to 220ms |
| Modals, drawers | 220 to 300ms |
| A deliberate page entrance | 300 to 400ms, once |

Pressing scales a control to about 0.96 to 0.98. Entering elements travel 6 to 12px. Transition only color, background color, border color, opacity and transform, and always ship a reduced-motion rule.
