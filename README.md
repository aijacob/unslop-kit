<p align="center">
  <img src="docs/screenshots/banner.png" alt="unslop-kit: skills that find and fix AI-looking UI and copy, and check it before it ships" width="880">
</p>

<p align="center">
  <a href="https://github.com/aijacob/unslop-kit/actions/workflows/test.yml"><img src="https://github.com/aijacob/unslop-kit/actions/workflows/test.yml/badge.svg" alt="Test status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/code-MIT-17201c" alt="Code license: MIT"></a>
  <a href="LICENSE-CONTENT.md"><img src="https://img.shields.io/badge/texts-CC%20BY%204.0-17201c" alt="Text license: CC BY 4.0"></a>
  <img src="https://img.shields.io/badge/dependencies-0-17201c" alt="Zero dependencies">
</p>

# unslop-kit

Twenty-eight skills for Claude Code, Claude, Codex and other agents that see, find and fix what generated work gets wrong: the purple gradients, emoji icons and shouting copy, and also the parts nobody sees until launch, like a login with no attempt limit, a key pasted into the frontend, a missing page title or a 4 MB hero image.

The kit opens your page in a real browser and looks at it the way a designer does, asks for your preferences before it guesses, fixes what it finds in a loop, holds its own output to the same rules, and ends at one gate that says pass or fail.

By [Athul Iyju Jacob](https://athuliyjujacob.com/) ([@aijacob](https://github.com/aijacob)).

![The same dashboard before and after: a purple, glowing, emoji-covered screen that fails the gate, and a warm one in the studio's own colors, with each class shown by the pot it makes, a bar chart against last year and the kiln drawn in section, which passes](docs/screenshots/before-after.png)

<sub>A fictional pottery studio dashboard, built for this README. Both pages are in [examples](examples), and every image here is made by [scripts/make-screenshots.mjs](scripts/make-screenshots.mjs) from real output of the scripts in this repository.</sub>

## The scan always runs, and shows it did

A checklist is easy to nod along to. So `unslop-pro` starts with its scanner, before any opinion, and every scan ends with a receipt that opens the report:

```
Reads as mostly generated: 9 older tells, 3 newer tells.
Receipt: slop-scan 1.3.0, 1 file read, 52 checks, 18 blocking, 41 warnings, id 101ed5ad0f
```

The id is made from the contents of the files, so `--verify` can tell whether a report is about the code you have now. If the scan could not run, the report has to say so first. A folder with nothing to read is reported as nothing read, never as a pass.

It covers both generations of generated design: the purple gradients and glows, and the calm look that replaced them, with a tinted icon tile on every row, a stripe down each card, a dot beside every label, one colored word in the headline and gray text too faint to read. Try it without installing anything:

```sh
npx github:aijacob/unslop-kit scan ./src
```

What your brand decided goes in `.unslop/scan.json` with a reason, and [the check list](skills/unslop-pro/references/checks.md) shows how.

## Light and dark, lit from one side

The fixed demo is one page with two themes. The dark one is not the light one inverted: the side panel is the darkest surface, cards sit one step lighter, the glazes turn paler, and the bars in the chart step back so the current week still leads. Every shadow, edge and recess in both themes comes from one light above the screen, printed by `ui-depth`'s generator from the two background colors.

```sh
npm run shadow -- "#efe9e1" --dark "#1c1815"
```

![The fixed demo in its light and dark themes, side by side](docs/screenshots/light-dark.png)

![Terminal output of the shadow generator: three layered shadow levels, a lit edge, a recess and a control treatment, tinted from the background](docs/screenshots/shadow.png)

The page follows the system theme, remembers a choice made with its switch, and sets `color-scheme` so form controls and scrollbars follow. Open [examples/after.html](examples/after.html) to try it.

## Three directions, then one

When the direction is open, `unslop-pro` can make three real versions in one page with a switcher, so you pick by pointing instead of describing. The fixed demo was chosen this way: polished product, warm and crafted, and bold and colorful, all built from the same content. Open [examples/directions.html](examples/directions.html) and press 1, 2 or 3.

![The three directions for the demo side by side: a polished product dashboard, the warm and crafted one that was chosen, and a bold colorful one](docs/screenshots/directions.png)

## It sees like a designer

`unslop-eyes` opens a page, file or URL in a real browser at phone, tablet, laptop and desktop widths and measures what is actually rendered: contrast, sideways scroll, tap targets, keyboard focus, spacing and section rhythm, edges that almost line up, type, glows, broken images, layout shift and script errors. It saves each screenshot twice, once as rendered and once with a numbered box on every finding, so the agent reads the picture and the measurement together.

```sh
npm run eyes -- http://localhost:3000 --out eyes --states --stress
npm run compare -- eyes/1440.png eyes-after/1440.png
```

Then it looks the way a designer does. It blurs the page and ranks what still pulls the eye, measured from the pixels, and flags a page where two things tie or nothing leads. It saves a grayscale view, to show a layout that only works in color, and an outline of every box. It catches the habits of generated pages that only show once rendered: one word of a headline in another color, a small label above every heading, a menu that grows from its center.

![The squint view of both demos: the slop demo's bars and glowing buttons compete for the eye, the fixed one leads with its main action and title](docs/screenshots/squint.png)

`--states` presses every control and lays out default, hover, focus, pressed and disabled side by side, flagging any control that does not respond to a press. `--stress` reloads the page with long text and huge numbers, right to left, and with every list emptied, and reports what breaks.

![A contact sheet of the fixed demo's controls in their default, hover, focus, pressed and disabled states](docs/screenshots/states.png)

![The slop demo with numbered boxes on its measured findings](docs/screenshots/eyes-marked.png)

![Terminal output of the eyes: one broken finding and 45 slop findings at 1440px, each numbered](docs/screenshots/eyes.png)

It found a real bug while this repository was being built: the fixed demo passed every code scanner and still scrolled sideways on a phone. The eyes caught it, and the fix is in `examples/after.html`.

## It fixes in a loop

`unslop-fix` runs the whole job: checkpoint, look, sort every finding, apply the safe mechanical fixes, hand the rest to the skill that owns each one, look again, and stop when the page passes or a decision needs you. It ends with before and after screenshots and a pixel diff as proof.

```sh
npm run autofix -- ./site           # list the safe fixes
npm run autofix -- ./site --write   # apply them
```

![Terminal output of autofix in dry run: 20 safe fixes available in the slop demo](docs/screenshots/autofix.png)

The automatic fixes are the ones with a single right answer. Copy, color, layout and anything that needs a fact or a decision are fixed by the skills, with you in the loop.

## The skills

**See and fix**

| Skill | What it does |
|---|---|
| [`unslop-eyes`](skills/unslop-eyes) | Looks at the rendered page at four widths like a designer: measures it, marks every finding, ranks what pulls the eye in a squint view, shows every control's states, and stress-tests the layout. Includes a pixel diff for before and after |
| [`unslop-fix`](skills/unslop-fix) | Runs the see, fix and verify loop until the page is clean, with a checkpoint, safe automatic fixes, a check that no link, field or handler was lost, a fresh-eyes review and proof at the end |
| [`unslop-pro`](skills/unslop-pro) | The core. Audits a page, project, Elementor block or live URL with a 52-check scanner that always runs first and a catalog of tells, agrees a short design intent with you, then fixes in eight layers from structure to motion, makes it bolder or quieter, shows three variants with a switcher, or writes a fix list without touching code |
| [`unslop-copy`](skills/unslop-copy) | Finds and rewrites the tells of AI-written copy in pages, ads, emails and posts, keeping every fact |
| [`unslop-a11y`](skills/unslop-a11y) | An accessibility pass against WCAG 2.2 AA, with a contrast checker |
| [`unslop-motion`](skills/unslop-motion) | Removes motion that explains nothing and tunes the rest |
| [`unslop-responsive`](skills/unslop-responsive) | Checks every width from 360px up with a screenshot script |

**Check before it ships**

| Skill | What it does |
|---|---|
| [`unslop-security`](skills/unslop-security) | Reviews and hardens a site you own: secrets, access control, two-factor sign-in, sessions, rate limits, audit and IP logging, headers, privacy and WordPress, with a secret scanner and a header grader |
| [`unslop-seo`](skills/unslop-seo) | On-page SEO and readiness for AI search: titles, headings, links, structured data, sitemaps, multilingual tags |
| [`unslop-perf`](skills/unslop-perf) | Page speed and Core Web Vitals: images, fonts, blocking scripts, third parties, layout shift |
| [`unslop-gate`](skills/unslop-gate) | One pass or fail verdict from every scanner, plus the manual checks no script can do. Runs in CI |

**Build it right the first time**

| Skill | What it does |
|---|---|
| [`unslop-brief`](skills/unslop-brief) | Interviews you about product, brand, taste, stack, voice and security, and saves the answers for every other skill |
| [`ui-critique`](skills/ui-critique) | A ranked design review from a screenshot or a live page, the way a senior designer would give it, with a usability pass rated by severity |
| [`ui-color`](skills/ui-color) | Color systems for light and dark themes from one brand color, generated in OKLCH and proven for contrast |
| [`ui-dark-mode`](skills/ui-dark-mode) | Dark themes as their own design: surface steps, calmer accents, depth without heavy shadows, and a switch that follows the system, remembers a choice and never flashes |
| [`ui-depth`](skills/ui-depth) | Believable light: elevation levels, layered tinted shadows, lit edges, recesses and reflection from one light source, with a shadow token generator |
| [`ui-typography`](skills/ui-typography) | Typeface choice and pairing, a type scale with line heights and fluid sizes, readable text in every script |
| [`ui-layout`](skills/ui-layout) | Hierarchy, grids, spacing, grouping and density, so the eye knows where to go |
| [`ui-components`](skills/ui-components) | Buttons, fields, menus, modals, tables and the rest, each with every state it needs |
| [`ui-imagery`](skills/ui-imagery) | Icons, photos, illustration and generated images in one visual language, showing the real product instead of decoration |
| [`ui-details`](skills/ui-details) | The finishing pass that reads as made by a person: numerals, wrapping, alignment by eye, nested corners, real content |
| [`ui-rtl`](skills/ui-rtl) | Arabic, Hebrew, Persian and Urdu done properly: direction, logical CSS, what mirrors and what does not, type, numerals and mixed text |
| [`ui-landing`](skills/ui-landing) | A whole landing page as an argument: section order, offer, real proof, objections, one action |
| [`ui-design-system`](skills/ui-design-system) | Extracts the design system a codebase really uses and writes DESIGN.md plus tokens, or starts a new look from twelve original directions |
| [`ui-hero`](skills/ui-hero) | A first screen that says what the product does, shows something true and loads fast |
| [`ui-forms`](skills/ui-forms) | Forms people finish: short, accessible, kindly validated, hard to spam |
| [`ui-dashboard`](skills/ui-dashboard) | Dashboards with one clear hierarchy, honest charts and every state designed |
| [`elementor-blocks`](skills/elementor-blocks) | Self-contained, prefixed HTML blocks for Elementor's HTML widget, ready to paste |

Each skill works alone. Installed together, they hand work to each other.

## Install

### Claude Code

```sh
claude plugin marketplace add aijacob/unslop-kit
claude plugin install unslop-kit@aijacob
```

Start a new session, or run `/reload-plugins` in an open one. Update with `claude plugin update unslop-kit@aijacob`.

### Claude (claude.ai and the desktop app)

Download the `.skill` files from the [latest release](https://github.com/aijacob/unslop-kit/releases/latest) and upload the ones you want in Claude's skills settings. Each release includes a `SHA256SUMS.txt` to check the downloads against. To build the files yourself, run `npm run package`.

### Codex

```
$skill-installer install https://github.com/aijacob/unslop-kit/tree/main/skills/unslop-pro
```

Or copy every skill into `~/.agents/skills/`:

```sh
git clone https://github.com/aijacob/unslop-kit
mkdir -p ~/.agents/skills && cp -r unslop-kit/skills/* ~/.agents/skills/
```

### Cursor, OpenCode, Gemini CLI and other agents

```sh
npx skills add aijacob/unslop-kit
```

The skills follow the open SKILL.md format, so any agent that reads a skills folder can use them. [AGENTS.md](AGENTS.md) tells an agent working in this repository how the kit is laid out and which rules it keeps.

On Windows PowerShell:

```powershell
git clone https://github.com/aijacob/unslop-kit
Copy-Item -Recurse unslop-kit\skills\* "$HOME\.claude\skills\"
```

## Use

Ask in your own words, or name the skill:

```
set up my preferences for this project
look at this page and tell me what is wrong
fix everything on the landing page
review this design like a senior designer
build a color system from our brand red
add a dark theme with a switch that remembers
make the shadows and lighting look natural
this works but feels generated, do a detail pass
make the Arabic version properly right to left
unslop this dashboard
audit this repo for slop before we ship, fix list only
unslop the copy on the courses page
run a security check and add two-factor sign-in for admins
is the contact form safe, accessible and fast on mobile?
is this ready to ship?
```

## It watches while it works

Installed as a Claude Code plugin, the kit also runs on its own. After every edit to a UI file, it scans that file and tells the agent about any blocking design tell, with the line and the fix. When the agent tries to finish, it runs the gate on every file edited in the session and sends the agent back to fix what blocks, at most three times, so a session cannot end in a loop.

Set `UNSLOP_HOOKS=off` to turn it off for a session, or `UNSLOP_HOOK_LEVEL=warn` to hear about warnings too. Installed some other way, copy [hooks/settings-snippet.json](hooks/settings-snippet.json) into your `.claude/settings.json` and change the path.

## It asks before it guesses

Generic output comes from missing decisions. `unslop-brief` reads what your project already says, asks only what is left, and saves the answers to `.unslop/brief.md`. Every other skill reads that file first, asks at most four questions of its own, and states the default it used for anything you skipped. When you correct a choice in a way that should hold next time, the skill writes it to the brief's learned rules, so you say it once.

![A filled-in brief: product, brand, taste, copy voice, stack, working style, targets and security, each line marked as said, found or default](docs/screenshots/brief.png)

## One gate at the end

`unslop-gate` runs every scanner on the finished files and refuses to pass while a blocking finding stands. The skills run it on their own output, and it works the same in CI.

```sh
npm run gate -- ./site --strict
```

To mark design findings on the lines of a pull request, use the action:

```yaml
- uses: aijacob/unslop-kit@v1.3.0
  with:
    path: src
    fail-on: block # or warn, or never
```

![Terminal output of the gate on the slop demo: design, copy and SEO fail, security warns](docs/screenshots/gate-before.png)

![Terminal output of the gate on the fixed demo: every check passes](docs/screenshots/gate-after.png)

A pass means the scanners found nothing blocking in what they can read. It is not proof that a design is good or a site is secure, so the gate skill also lists the manual checks to do and reports which were done.

## Security checks

`unslop-security` reviews a project you own in layers, with references and tested examples for each: access control, password storage, two-factor sign-in with authenticator apps and passkeys, sessions, rate limiting, audit and IP logging with retention, security headers, privacy, and WordPress hardening.

```sh
npm run secret-scan -- ./my-project
npm run headers -- https://my-site.example
```

![Terminal output of secret-scan: masked keys, an env file, string-built SQL and unescaped output, each with file, line and a fix](docs/screenshots/secret-scan.png)

![Terminal output of the header grader on a local test server: missing HTTPS, CSP and cookie flags, each with a fix](docs/screenshots/headers.png)

The scanner masks every secret it finds, so its output is safe to paste. The skill also ships a reference TOTP implementation checked against the RFC 6238 test vectors and a small rate limiter, both with tests. It is a review aid, not a penetration test.

## Scripts

All scripts need Node.js 20 or newer, have no dependencies and make no network requests, except where noted.

| Command | What it does |
|---|---|
| `npm run eyes -- <url-or-file>` | Screenshots at four widths with measured, numbered findings, plus squint, value and outline views. `--states`, `--stress`, `--dark`. Needs Playwright |
| `npm run compare -- a.png b.png` | Pixel diff between two screenshots. Needs Playwright |
| `npm run autofix -- <path>` | Lists the safe mechanical fixes; `--write` applies them |
| `npm run preserve -- snapshot <path>` | Records every link, form, field, handler and heading; `check` proves a redesign kept them |
| `npm run gate -- <path>` | Every scanner, one verdict and a score out of 100 per area. `--strict`, `--only`, `--json` |
| `npm run slop-scan -- <path>` | The 52-check design slop scanner for CSS and markup, with a receipt. `--sarif`, `--github`, `--verify`, `--only`, `--json` |
| `npm run copy-scan -- <path>` | AI-copy tells with file and line |
| `npm run secret-scan -- <path>` | Committed secrets and risky code patterns |
| `npm run headers -- <url>` | Grades security headers and cookie flags. Sends GET requests to that URL |
| `npm run seo-scan -- <path>` | On-page SEO checks for HTML |
| `npm run perf-scan -- <path>` | Static page-speed checks for HTML |
| `npm run contrast -- "#6b7280/#ffffff"` | WCAG contrast ratio |
| `npm run extract -- <path>` | Inventory of colors, type, spacing, radii, shadows and motion |
| `npm run palette -- "#9a6416"` | Color roles for light and dark themes from one brand color, with a contrast proof |
| `npm run type-scale -- --fluid` | A type scale with line heights, tracking and fluid `clamp()` sizes |
| `npm run shadow -- "#efe9e1" --dark "#1c1815"` | Layered shadows, lit edges and recesses for light and dark themes, tinted from the background |
| `node skills/unslop-responsive/scripts/shots.mjs <url>` | Screenshots at six widths with layout checks. Needs Playwright |
| `node skills/unslop-pro/scripts/save-page.mjs <url> out.html` | Saves a live page as one HTML file with its styles inlined. Needs Playwright |
| `npm run package` | Builds `dist/<skill>.skill` and `SHA256SUMS.txt` |
| `npm test` | Runs the test suite |

Playwright: `npm install -D playwright` then `npx playwright install chromium`, in the folder you run the script from.

![Terminal output of copy-scan on the slop demo: each tell with its line, then a summary of what to do about each kind](docs/screenshots/copy-scan.png)

![Terminal output of the palette generator: every text role passes on every surface in both themes](docs/screenshots/palette.png)

## How this repository is kept safe

- No runtime dependencies and no install scripts.
- Scripts read local files and make no network requests, apart from the four that open a URL you give them.
- CI actions are pinned to commit hashes, with read-only permissions by default.
- Tests enforce all of the above on every change, along with a scan of the repository for committed secrets.
- Releases ship with SHA-256 checksums.

Details, and how to report a problem privately, are in [SECURITY.md](SECURITY.md).

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md).

## Author

unslop-kit is written and maintained by Athul Iyju Jacob.

- Website: [athuliyjujacob.com](https://athuliyjujacob.com/)
- GitHub: [@aijacob](https://github.com/aijacob)

## License

Code is [MIT](LICENSE). Skill and reference texts are [CC BY 4.0](LICENSE-CONTENT.md). Copyright 2026 Athul Iyju Jacob.
