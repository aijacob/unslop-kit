---
name: ui-typography
description: Chooses and sets type for interfaces and pages, covering typeface choice and pairing, a type scale with line heights and tracking, fluid sizes, measure, hierarchy, numerals, font loading and multilingual text, with a type scale generator. Use when the user asks about fonts, typography, font pairing, a type scale, heading sizes, readability or text hierarchy, or when a UI has ten font sizes, weight 900 headings, tracked uppercase labels, cramped line height, lines that run the full width of the screen or text that jumps when the web font loads.
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# UI Typography

Part of unslop-kit by Athul Iyju Jacob. Most of an interface is text, so most of its design is typography. Generated type has a recognizable look: a default typeface nobody chose, a new size for every block, bold everywhere, capitals with wide tracking for labels. Good type is a few decisions made once and used everywhere.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Is there a brand typeface that must stay? [keep any typeface the brand uses on purpose; a default nobody chose may change]
2. What character should the type have? [take the three words from the brief, or derive them from the product]
3. Which languages and scripts will it set? [the ones on the page now]
4. May I load web fonts, and from where? [yes, self-hosted or the source already in use, two families at most]

## Run it

1. **Inventory.** List every family, size, weight, line height and tracking value in use (with `ui-design-system`, its extractor; with `unslop-eyes`, its measurements).
2. **Choose the faces** for the character, not for fashion.
3. **Generate the scale.** `node "${CLAUDE_SKILL_DIR}/scripts/type-scale.mjs" --base 16 --ratio 1.25 --fluid` prints the steps as CSS custom properties with a line height and tracking for each, and a table. `--ratio 1.125` for dense apps, `1.2` or `1.25` for most sites, `1.333` for editorial pages.
4. **Assign roles.** Map every piece of text to a step: display, title, heading, body, secondary, caption.
5. **Set the details** below.
6. **Look at it rendered** at phone and desktop widths, with real content, in each language.

## Choosing typefaces

- **One family for the interface.** A well-made sans with several weights and tabular figures covers nearly everything.
- **At most one partner,** with a job: a display or serif face for large headlines, or a mono for code. The partner never sets labels or buttons.
- **Pair by contrast, not by similarity.** A serif headline over a sans body works. Two similar sans faces look like a mistake.
- **Match the character.** Precise and technical: Geist, Inter, IBM Plex Sans. Warm and friendly: Instrument Sans, DM Sans, Figtree. Editorial: Newsreader, Instrument Serif or Fraunces for headlines over a quiet sans. Playful: Space Grotesk, Bricolage Grotesque. All are free; none is a requirement.
- **Check the face has what the content needs:** the weights you will use, real italics if you need them, the scripts and accents of every language on the site.

## The scale

- 6 to 8 sizes. Every piece of text uses one of them.
- Body 16px on pages, 14 to 15px in dense apps. Never under 14px for text people read, never under 12px for anything.
- Size ratios shrink on phones: a 1.25 scale on desktop, 1.2 on a phone, so headlines do not swallow the screen. Fluid `clamp()` sizes do this without breakpoints.
- Hierarchy needs clear steps. If two levels differ by 2px, merge them or separate them properly.

## Details that make text readable

- **Line height** falls as size rises: about 1.5 for body, 1.3 for headings near 24px, 1.05 to 1.15 for display sizes.
- **Measure:** 45 to 75 characters a line. Cap text blocks at about `65ch`.
- **Weight:** 400 for reading, 500 for emphasis and headings, 600 rarely. Hierarchy comes from size and color before weight. No 800 or 900 headings.
- **Tracking:** zero under 16px, slightly negative only at display sizes. Never negative on small text.
- **Case:** sentence case for headings, labels and buttons. Tracked capitals only where the brand system names that style.
- **Emphasis:** weight or color, not italics, in interface text.
- **Alignment:** left for anything longer than two lines. Centered text is for short headlines. Never justify on screens.
- **Wrapping:** `text-wrap: balance` on short headings, `text-wrap: pretty` on paragraphs, and no forced line breaks that split a phrase.
- **Numerals:** tabular figures (`font-variant-numeric: tabular-nums`) where digits align in columns or change in place. One number format across a screen.
- **Punctuation:** real quotation marks and apostrophes in content. No double spaces, no ALL CAPS for emphasis.

## Loading fonts

- Two families and about four files at most. Each weight is a download.
- WOFF2, subset to the scripts in use, self-hosted where possible.
- `font-display: swap`, and preload the one file the first screen needs.
- Match the fallback's metrics with `size-adjust` and `ascent-override` so the page does not jump when the web font arrives.
- A variable font can replace several files when you use three or more weights.

## More than one script

- Choose a family drawn for each script and pair them by weight and height, not a Latin font with a system fallback.
- Arabic, Hebrew, Persian and Urdu: zero letter spacing, line height 1.6 to 1.8 for body, no fake bold or italic, `dir="rtl"` and `lang` set.
- Chinese, Japanese and Korean: no italics, line height 1.7 or more for body, line breaking set for the language.
- Set `lang` on any passage in another language so the right glyphs and hyphenation apply.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] One interface family, at most one partner with a named job
- [ ] 6 to 8 sizes from one scale, every text mapped to a role
- [ ] Body 16px on pages, nothing under 12px
- [ ] Line height by size, measure under 75 characters
- [ ] Weights 400 to 600, sentence case, no negative tracking on small text
- [ ] Tabular figures where digits align, one number format
- [ ] Fonts loaded as WOFF2 with swap, one preload, fallback matched
- [ ] Each script has its own family and settings
- [ ] Looked at rendered with real content on a phone and a desktop
