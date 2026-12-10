---
name: elementor-blocks
description: Builds production-ready, self-contained HTML blocks for the Elementor HTML widget on WordPress, one per page section, with scoped prefixed classes, no CSS variables, no frameworks, responsive at Elementor's breakpoints and safe in the editor preview. Use when the user asks for an Elementor block, section, HTML widget, WordPress landing page built from blocks, or to convert a design, screenshot or React page into Elementor-ready HTML.
license: CC-BY-4.0 (texts) and MIT (template)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.0
---

# Elementor Blocks

Part of unslop-kit by Athul Iyju Jacob. Building a WordPress page from self-contained HTML blocks keeps full design control without fighting Elementor's widgets, and keeps each section portable between pages and sites. This skill builds those blocks so they paste in and work.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. What is the site's class prefix, palette and type scale? [read them from the existing blocks, or propose a set and state it]
2. Which sections, in which order, with which real copy? [as described, with no placeholder text]
3. Which form service, keys and tracking are already in use? [keep them exactly, add none]
4. Which fonts does the site load? [use them, with a system fallback]

## The contract

Every block is one paste into one HTML widget, and nothing outside it.

- **One root element** with the block's class, like `<section class="athul-hero">`. Every other class starts with the same prefix and section name: `athul-hero-title`, `athul-hero-cta`. Pick a short site prefix once (`asc-`, `rht-`, `gtly_`) and keep it for the whole site.
- **One `<style>`** inside the block. Every selector starts with the root class, so nothing leaks into the theme or other blocks.
- **No CSS custom properties, no Tailwind, no frameworks, no build step.** Literal values, with the site's palette and scale listed in a comment at the top of the style, and the same values reused in every block.
- **Layout with Flexbox and Grid.** No floats, no absolute positioning for layout.
- **Vanilla JS only**, in one `<script>` at the end, scoped to its own root, and only when the block needs behavior (tabs, accordion, carousel, form submit).
- **Fonts** load once for the whole site (Elementor custom fonts or one `<link>` in the header), not in every block. Blocks name the family with a system fallback.
- **Complete output.** Deliver each block whole, ready to paste, never a diff or a fragment. Name each one by section and order, like `01-hero.html`, `02-courses.html`.

Start from [assets/block-template.html](assets/block-template.html).

## Build it

1. **Palette and scale first.** Use the site's existing palette comment or brand book. With none, set one: background, surface, border, three text roles, one accent, positive and negative; a type scale; a 4px spacing scale; 3 radii; one easing. Write it as the comment block.
2. **Copy before layout.** Real headings, real button labels, real data. No lorem ipsum.
3. **Markup** with semantic elements: `section`, `h2` (the page's `h1` is usually the hero's or the theme's title, so only one block carries it), `p`, `ul`, `button`, `a href`, `form` with labels.
4. **Style** mobile first: base rules for phones, then `@media (min-width: 768px)` and `@media (min-width: 1025px)`, which line up with Elementor's default 767px and 1024px breakpoints.
5. **Behavior** in the script with the editor guard from the template.
6. **Check** in Elementor's preview and on the live page, at desktop, tablet and mobile.

## Elementor specifics

- **Container spacing.** Elementor adds padding to containers and a gap between widgets (often 10 to 20px). Put all section spacing inside the block and tell the user to set the container padding and gap to 0 and "Content width" to full width for full-bleed sections.
- **Theme styles.** Turn on "Disable default colors" and "Disable default fonts" in Elementor's settings, or the kit can override block type. Hello Elementor is the lightest theme to host blocks.
- **Editor preview** runs scripts more than once. Guard initialisation with a data attribute on the root, never rely on `DOMContentLoaded` alone, and never write to `document.body` globally.
- **Specificity.** Root-class selectors usually win. Use `!important` only to beat a named theme or Elementor rule, and say which in a comment.
- **Images** come from the media library URLs the user gives, with `width`, `height`, `alt`, `loading="lazy"` below the first screen and `fetchpriority="high"` on the hero image.
- **Links** to other pages are root-relative (`/courses/`) so blocks move between staging and live.
- **Forms** keep the existing service, access key and hidden fields untouched. Submit with `fetch`, show sending, success and error states inside the block, and keep a WhatsApp or email fallback visible.
- **Anchors** for one-page navigation use `id` on the root and JS smooth scrolling with a fallback jump, since `scroll-behavior: smooth` can fail in previews.
- **Performance.** No libraries for what CSS can do. A carousel is CSS scroll-snap plus a few lines of JS for the buttons.

## Quality bar

Every block passes the unslop rules (with `unslop-pro` installed, run it on the finished blocks):
- 4px spacing, one row height and padding per kind, aligned columns
- Palette roles only, one accent, no gradients or glows unless the brand defines them, text contrast 4.5:1
- One icon set as inline SVG at one size and stroke, `aria-hidden` when next to text, no emoji icons
- Sentence case, no exclamation marks, no em dashes, buttons that name the outcome
- Type from the site scale, weights 400 to 600
- Visible focus, 44px tap targets on mobile, `prefers-reduced-motion` respected
- No horizontal scroll at 360px

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] One root, every class prefixed, every selector scoped under the root
- [ ] No CSS variables, frameworks or global fonts in the block, palette comment on top
- [ ] Mobile first with 768 and 1025 min-width queries
- [ ] Script guarded for the editor and scoped to its root
- [ ] Existing form keys, hidden fields and tracking untouched
- [ ] Container padding, gap and width instructions given to the user
- [ ] Complete paste-ready blocks named in page order
