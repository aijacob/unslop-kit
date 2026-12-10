# Twelve directions

Part of unslop-kit by Athul Iyju Jacob. Starting points for a look, each taken from a subject and its materials. They exist so a new project does not fall into the four defaults every generated page shares: warm cream with a serif and a terracotta accent, near-black with one acid accent, newspaper columns with hairlines, and identical rounded cards with the same grey shadow.

How to use them:

1. Read the fits line of each and pick the one whose subject is closest to this product. If none is close, build from the product and use these only as proof of how different two directions can be.
2. Keep the reasoning, change the values. Shift the hue toward the brand, swap a typeface for one the brand already owns, and rewrite the bold move in this product's own terms.
3. Write the result into the token file and into the brief, and say which direction it started from.

Every palette below passes WCAG AA: ink at 7:1 or more on the page and on surfaces, muted text at 4.5:1 or more, the accent at 3:1 or more against the page, and text on the accent at 4.5:1 or more. The test suite checks this on every change. The data is in `directions.json`.

| Direction | Scheme | Fits | Type |
|---|---|---|---|
| [Clinic](#clinic) | light | Health, care, bookings, anything people use while worried or in a hurry | Atkinson Hyperlegible |
| [Greenhouse](#greenhouse) | light | Gardening, farms, food growing, local sustainability projects | Bricolage Grotesque with Work Sans |
| [Night shift](#night-shift) | dark | Monitoring, operations dashboards, developer tools used for hours | IBM Plex Sans |
| [Playroom](#playroom) | light | Children's learning, robotics and coding clubs, family activities | Baloo 2 with Nunito Sans |
| [Gallery](#gallery) | light | Portfolios, photography, architecture, anything where the work is the color | Instrument Sans |
| [Dune](#dune) | light | Gulf travel, hospitality, real estate and services that run in Arabic and English | Readex Pro |
| [Blueprint](#blueprint) | light | Engineering, construction, manufacturing, technical B2B products | Barlow Condensed with Barlow |
| [Market](#market) | light | Groceries, restaurants, bakeries, local shops that change what they sell every day | Familjen Grotesk |
| [Library](#library) | light | Courses, research, publishing, long reading | Source Sans 3 with Literata |
| [Arcade](#arcade) | dark | Games, events, nightlife, community clubs | Chakra Petch with Manrope |
| [Signal](#signal) | light | Logistics, transit, field service, anything tracked by status | Public Sans |
| [Atelier](#atelier) | light | Fashion, beauty, salons, studios that sell by appointment | Syne with Figtree |

## Clinic

<a id="clinic"></a>

For: Health, care, bookings, anything people use while worried or in a hurry.

- Colors: page `#F4F8F7`, surface `#FFFFFF`, ink `#0F2E2C`, muted `#4A6461`, accent `#0E7C70` with `#FFFFFF` on it
- Type: Atkinson Hyperlegible throughout, scale ratio 1.2
- Corners: 6, 10, 16px. Density: roomy
- Motion: Almost none. State changes fade in 150ms
- The one bold move: The next appointment time is the largest thing on the screen
- Stay away from: Stock photos of smiling doctors, red for anything but a real alarm

## Greenhouse

<a id="greenhouse"></a>

For: Gardening, farms, food growing, local sustainability projects.

- Colors: page `#F3F5EC`, surface `#FBFCF7`, ink `#1F2A14`, muted `#56603F`, accent `#3F6B1F` with `#FFFFFF` on it
- Type: Bricolage Grotesque for headings, Work Sans for text, scale ratio 1.25
- Corners: 4, 8, 14px. Density: comfortable
- Motion: Charts grow once on first view, nothing loops
- The one bold move: Real photos of the plants or produce, cropped tight, with season and date beside them
- Stay away from: Leaf icons on every heading, green gradients

## Night shift

<a id="night-shift"></a>

For: Monitoring, operations dashboards, developer tools used for hours.

- Colors: page `#16202A`, surface `#1E2A36`, ink `#E6EDF3`, muted `#9AABBC`, accent `#7FB2FF` with `#0B1620` on it
- Type: IBM Plex Sans throughout, IBM Plex Mono for code and IDs only, scale ratio 1.2
- Corners: 4, 6, 8px. Density: compact
- Motion: Only live data moves, and only when it changes
- The one bold move: Status is carried by shape and position, so it still reads in grayscale
- Stay away from: Neon glows, monospace for anything that is not code or an ID

## Playroom

<a id="playroom"></a>

For: Children's learning, robotics and coding clubs, family activities.

- Colors: page `#F2F6FF`, surface `#FFFFFF`, ink `#1B1F3B`, muted `#4D5378`, accent `#2F5BEA` with `#FFFFFF` on it, second color `#FFB020`
- Type: Baloo 2 for headings, Nunito Sans for text, scale ratio 1.333
- Corners: 10, 16, 24px. Density: roomy
- Motion: One cheerful reward animation when a child finishes something, nowhere else
- The one bold move: Each age group has its own color and shape, used the same way everywhere
- Stay away from: Cartoon mascots that are not the brand's own, rainbow gradients

## Gallery

<a id="gallery"></a>

For: Portfolios, photography, architecture, anything where the work is the color.

- Colors: page `#FFFFFF`, surface `#F5F5F4`, ink `#202020`, muted `#5C5C5C`, accent `#3A3A3A` with `#FFFFFF` on it
- Type: Instrument Sans throughout, scale ratio 1.414
- Corners: 0, 2, 4px. Density: sparse
- Motion: Images cross-fade, text never animates
- The one bold move: Work shown large and edge to edge, with text set small like a wall label
- Stay away from: Any accent color competing with the work, hover zoom on images

## Dune

<a id="dune"></a>

For: Gulf travel, hospitality, real estate and services that run in Arabic and English.

- Colors: page `#F3ECE2`, surface `#FBF7F2`, ink `#2A2118`, muted `#6B5D4E`, accent `#2E3A8C` with `#FFFFFF` on it
- Type: Readex Pro throughout, scale ratio 1.25
- Corners: 4, 12, 999px. Density: comfortable
- Motion: Panels slide from the reading direction, mirrored in Arabic
- The one bold move: Arabic and English built together from day one, with the layout mirrored, not translated
- Stay away from: Desert sunset gradients, arches as decoration on every card

## Blueprint

<a id="blueprint"></a>

For: Engineering, construction, manufacturing, technical B2B products.

- Colors: page `#F2F6FB`, surface `#FFFFFF`, ink `#0E2440`, muted `#4A5D78`, accent `#B45309` with `#FFFFFF` on it
- Type: Barlow Condensed for headings, Barlow for text, scale ratio 1.25
- Corners: 2, 4, 6px. Density: compact
- Motion: None beyond state changes
- The one bold move: Dimensions and specs drawn as annotations next to the real drawing or photo, the accent used like a redline
- Stay away from: Stock hard hats, fake 3D renders, tracked capitals on every label

## Market

<a id="market"></a>

For: Groceries, restaurants, bakeries, local shops that change what they sell every day.

- Colors: page `#FAFAF5`, surface `#FFFFFF`, ink `#1E241C`, muted `#5A6356`, accent `#B3261E` with `#FFFFFF` on it
- Type: Familjen Grotesk throughout, scale ratio 1.333
- Corners: 6, 8, 12px. Density: comfortable
- Motion: Added to basket confirms in place, 150ms
- The one bold move: Today's specials and prices first, written like a chalkboard, updated by the owner
- Stay away from: Food stock photography, a hero that hides the menu

## Library

<a id="library"></a>

For: Courses, research, publishing, long reading.

- Colors: page `#F4F5F7`, surface `#FFFFFF`, ink `#1C2230`, muted `#525B6E`, accent `#1F4E79` with `#FFFFFF` on it
- Type: Source Sans 3 for headings, Literata for text, scale ratio 1.2
- Corners: 2, 4, 8px. Density: comfortable
- Motion: None in the reading view
- The one bold move: A reading column of about 66 characters with notes in the margin on wide screens
- Stay away from: Cards for chapters, progress bars that guilt the reader

## Arcade

<a id="arcade"></a>

For: Games, events, nightlife, community clubs.

- Colors: page `#24112E`, surface `#2F1A3B`, ink `#F6EEFA`, muted `#C3AFCF`, accent `#FFC53D` with `#24112E` on it
- Type: Chakra Petch for headings, Manrope for text, scale ratio 1.333
- Corners: 0, 4, 8px. Density: comfortable
- Motion: One big entrance for the next event, then everything holds still
- The one bold move: Dates and line-ups set huge, like a poster on a wall
- Stay away from: Purple to pink gradients, glows on buttons

## Signal

<a id="signal"></a>

For: Logistics, transit, field service, anything tracked by status.

- Colors: page `#FFFFFF`, surface `#F2F4F3`, ink `#15211B`, muted `#4F5D55`, accent `#C24100` with `#FFFFFF` on it
- Type: Public Sans throughout, scale ratio 1.25
- Corners: 4, 6, 8px. Density: compact
- Motion: A status change slides once, like a departures board
- The one bold move: Tabular numbers and times in one column, aligned on the decimal and the colon
- Stay away from: Map backgrounds behind text, color as the only status signal

## Atelier

<a id="atelier"></a>

For: Fashion, beauty, salons, studios that sell by appointment.

- Colors: page `#F7F2F2`, surface `#FFFFFF`, ink `#2B1E22`, muted `#6E5A60`, accent `#8E2F55` with `#FFFFFF` on it
- Type: Syne for headings, Figtree for text, scale ratio 1.414
- Corners: 0, 0, 999px. Density: sparse
- Motion: Slow cross-fades between looks, 400ms, nothing bounces
- The one bold move: One model or product per screen, with the booking button always in the same place
- Stay away from: Marble textures, gold foil, script fonts
