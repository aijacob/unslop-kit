# Elementor HTML blocks

Read this before auditing or fixing a WordPress site built from Elementor HTML widgets. Its rules win where they differ from the layers.

## What the blocks are

Each section of the page is one HTML widget holding a standalone block: its markup, a scoped `<style>` and, when needed, a plain `<script>`. Blocks share no stylesheet, use no CSS variables and no framework, and lay out with Flexbox and Grid. Every class carries a site prefix and the section name, such as `athul-hero-title` or `athul-courses-card`, so blocks never leak into each other or into the theme.

Keep that convention in every fix. Do not introduce CSS variables, a shared stylesheet, a utility framework, a build step or a script library into a block unless the user asks.

## The system is the palette, not tokens

With no variables, the design system is a set of literal values used the same way in every block: the palette, the type families and sizes, the spacing steps, the radii and the easing.

- **Learn it first.** Collect the values the blocks really use, from the brand book if there is one and from the existing blocks otherwise. Put them at the top of your report as a short list.
- **Literal colors are expected.** The scanner's `color-sprawl` check counts literal colors in a file; a block that uses the site's palette is fine. The finding is a value that is nearly, but not exactly, a palette color.
- **A site-wide fix spans blocks.** Fixing a value at its source means applying the corrected value in every block that uses it, and listing each block you touched.
- **Leave a note for the next edit.** When you rewrite a block, list its palette and scale in one comment at the top of its `<style>`.

## Delivering a fix

- Deliver the whole replacement block, ready to paste into the widget. Not a diff, not a fragment. Keep the prefix and the class names unless renaming is part of the fix.
- One block per section, in page order, each named by its section.
- Keep every form endpoint, hidden field, tracking attribute, chat link, structured data block and script hook exactly as it is. Access keys for form services and tracking snippets are not slop.
- Scope every selector under the block's root class. Use `!important` only to beat a theme or Elementor rule you can name, and say which.

## Traps to check

- **Spacing between widgets.** Elementor adds its own gap between widgets and padding on containers, which breaks the rhythm between blocks. Set section spacing inside the block and tell the user to set the container's padding and gap to zero.
- **Theme fonts and colors.** Unless the default colors and default fonts are switched off in Elementor's settings, the kit can override a block's type. Check the rendered font, not only the CSS.
- **Breakpoints.** Elementor's defaults are 1024px for tablet and 767px for mobile. Use the same ones in a block's media queries.
- **Full width.** A block inside a boxed container cannot reach the edge of the screen. A full-bleed section needs a full-width container; say so when the fix depends on it.
- **Scripts.** The editor preview can run a block's script more than once. Guard the setup with a data attribute.
- **Smooth scrolling.** Anchor links can fail in embedded previews when they rely on CSS smooth scrolling alone. Scroll from the script, and jump if the page has not moved.
- **Images.** Use the media library address the user gives, with `width`, `height` and `alt`, and lazy loading below the first screen.

## Brand faces

A brand that sets its headlines in a condensed or display face, with a second face for labels, has made a decision. Keep it, use each face only for the roles the brand names, keep running text in the text face, and keep sentence case unless the brand specifies capitals for that role.
