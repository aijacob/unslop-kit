---
name: ui-design-system
description: Extracts, cleans and writes down the design system a site or app actually uses (colors, type, spacing, radii, shadows, motion, components) from its code, a live page or a brand book, then delivers it as a DESIGN.md plus tokens in the project's format. Use when the user asks to create, document, audit or tidy a design system, style guide or tokens, to match new work to an existing site, or before an unslop pass on a project with no written palette or scale.
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# UI Design System

Part of unslop-kit by Athul Iyju Jacob. Most generated sites have a design system nobody wrote down: forty near-identical grays, eleven font sizes and spacing typed by hand. This skill finds the system that is actually there, keeps the decisions that were real, merges the accidents and writes it down so every later screen uses it.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. When the brand book and the code disagree, which is right? [the brand book]
2. Which token format do you want? [the one the project already uses]
3. Document only, or apply the migration to the code as well? [document and propose]
4. Which themes: light, dark or both? [the ones that exist now]

## Run it

1. **Gather sources.** In order of authority: the brand book or brand guidelines the user names, existing token files (`tokens.css`, `tailwind.config`, `theme.json`, Elementor kit globals), then the code and the rendered pages.
2. **Inventory.** `node "${CLAUDE_SKILL_DIR}/scripts/extract.mjs" <folder> > inventory.md` lists every color, font family, size, weight, spacing value, radius, shadow, duration, easing and custom property with use counts, flags near-duplicate colors and lists spacing that is off the 4px grid. Add `--json` for data. For a live site with no code, save the page first (with `unslop-pro`, its `save-page.mjs`) and run the extractor on the saved file.
3. **Decide.** Turn the inventory into a system (see Decisions). Ask the user only about real forks, like two competing brand reds. When there is no brand yet, or the user wants a new look, start from the closest of the twelve directions in [references/directions.md](references/directions.md) and change it until it belongs to this product. Never ship one of them unchanged.
4. **Write it down.** `DESIGN.md` plus tokens in the project's format (see Deliverables).
5. **Map the migration.** A table of every old value and the token that replaces it, so the change can be applied mechanically.

## Decisions

**Color**
- Brand colors come from the brand book. When the code disagrees with the book, the book wins unless the user says the code is the newer truth.
- Merge near-duplicates into the most used value of each cluster.
- Build roles, not a paint box: `bg`, `surface`, `surface-raised`, `border`, `text`, `text-secondary`, `text-muted`, `accent`, `accent-text` (text on the accent), `positive`, `negative`, `warning`, `focus`. Each role is one value per theme.
- Neutrals form one ramp with a consistent tint. Check every text role against its surfaces with a contrast checker: 4.5:1 for text, 3:1 for borders that matter and the focus ring.
- Sub-brands (product lines, subsidiaries) get one accent each and share every other role.

**Type**
- One interface family and at most one partner (a display face or a mono with a defined role). List the roles each family is allowed to play.
- A scale of 6 to 8 sizes, for example 12, 14, 16, 18, 24, 32, 48, 64, with line heights. Map every size in the inventory to the nearest step.
- Two or three weights. Record which role uses which.
- Letter spacing rules: 0 under 16px, small negative only on display sizes, tracked caps only for roles the brand names.

**Space, shape, depth, motion**
- Spacing scale on 4px: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128. Map off-grid values to the nearest step.
- Radii: 3 or 4 steps (for example 6, 10, 16, 9999 for pills) plus the nested rule: inner radius equals outer radius minus padding.
- Shadows: 2 or 3 elevations, each tied to a use (raised control, popover, modal). Nothing else gets a shadow.
- Motion: one or two easings and three durations (fast, base, slow) with their uses.

**Components**
- List the components that exist and their variants: buttons (primary, secondary, ghost, sizes), inputs, cards, badges, navigation, modals, tables. Note which variants are real and which are one-off copies to fold back in.

## Deliverables

**DESIGN.md**, short enough to read in five minutes:
1. Principles: three to five lines on character, taken from the product, not generic adjectives.
2. Color roles with values for each theme and their contrast results.
3. Type families, scale, weights and roles.
4. Spacing, radii, elevation and motion tables.
5. Components and their variants, each with one line on when to use it.
6. Do and don't, with exact values.
7. The migration table from old values to tokens.

**Tokens** in whatever the project already uses:
- CSS custom properties in a `:root` block with a dark block under `@media (prefers-color-scheme: dark)` and a `[data-theme]` override.
- Tailwind: `theme.extend` values (or `@theme` in Tailwind 4) named by role, not by hue.
- JSON in the W3C design tokens format (`$value`, `$type`) when the user wants it portable to Figma or a token pipeline.
- **Projects without CSS variables**, such as self-contained Elementor HTML blocks: a palette comment to paste at the top of every block's style, and a `design-system.json` with the same values. Fixes then use the literal values, consistently.

Do not rename or restyle anything in the codebase in this skill. It documents and proposes; applying the migration is a separate, explicit step.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Sources ranked, the brand book wins over code drift
- [ ] Near-duplicates merged, every old value mapped to a token
- [ ] Color by role, one ramp, contrast measured for every text role
- [ ] Type scale of 6 to 8 steps, 2 to 3 weights, roles listed
- [ ] 4px spacing scale, 3 to 4 radii, 2 to 3 elevations, one motion set
- [ ] Tokens in the project's own format, DESIGN.md readable in five minutes
- [ ] Nothing in the codebase changed without the user asking
