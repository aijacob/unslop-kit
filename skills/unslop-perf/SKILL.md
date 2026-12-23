---
name: unslop-perf
description: Finds and fixes what makes a page slow to load and slow to respond, covering images, fonts, render-blocking CSS and JavaScript, third-party scripts, layout shift, caching and Core Web Vitals, with a static HTML scanner. Use when the user asks to speed up a site, fix Core Web Vitals, LCP, CLS or INP, pass PageSpeed or Lighthouse, or when generated pages ship multi-megabyte hero images, five font families, a script tag per library, layout that jumps or animation libraries loaded for one fade.
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/scripts/perf-scan.mjs" *)
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# Unslop Perf

Part of unslop-kit by Athul Iyju Jacob. Generated pages are heavy by default: a 4 MB hero image, five font families, a library for every effect, and nothing sized, so the page jumps as it loads. Most visitors are on a phone, and a slow first screen loses them before the design is seen. This skill removes weight first and tunes second.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Which page matters most, and on which devices? [the landing page, on a mid-range phone]
2. Is there a target: a Lighthouse score, Core Web Vitals in the good range, a page weight? [Core Web Vitals in the good range]
3. Which third-party scripts are required by the business (analytics, pixels, chat)? [keep them all, load them later]
4. May I change images, fonts and script loading, or only report? [fix what does not change the look; propose the rest]

## Run it

1. **Measure before changing anything.** Use Lighthouse or PageSpeed Insights on the live page for mobile, and note LCP, CLS, INP, total weight and request count. Field data from real visitors (the Chrome UX Report section of PageSpeed Insights, or Search Console) outranks a lab score when it exists. If you cannot measure from here, say so and work from the code.
2. **Scan the HTML.** `node "${CLAUDE_SKILL_DIR}/scripts/perf-scan.mjs" <file-or-folder>` flags unsized and oversized images, a lazy-loaded first image, render-blocking scripts, too many stylesheets and script hosts, font loading problems, CSS `@import`, heavy inline assets and eager iframes. It reads files; it does not time a page.
3. **Fix in order of effect:** the largest image, then blocking resources, then fonts, then third parties, then layout shift, then JavaScript.
4. **Measure again** and report before and after numbers. Never report a gain you did not measure.

## Targets

Core Web Vitals, at the 75th percentile of real visits:

| Metric | What it measures | Good |
|---|---|---|
| LCP, Largest Contentful Paint | When the main content appears | 2.5 seconds or less |
| INP, Interaction to Next Paint | How fast the page reacts to input | 200 milliseconds or less |
| CLS, Cumulative Layout Shift | How much the page jumps | 0.1 or less |

## Images

Usually the biggest win.

- Serve the size that is displayed, at up to twice the pixel density, never a 4000-pixel original into a 600-pixel slot. Use `srcset` and `sizes`.
- WebP or AVIF for photos, SVG for logos and icons. A hero photo is rarely justified above 200 KB.
- `width` and `height` on every image so space is reserved.
- The main first-screen image: no `loading="lazy"`, add `fetchpriority="high"`, and preload it when it is a CSS background.
- Everything below the first screen: `loading="lazy"` and `decoding="async"`.
- No text baked into images, and no base64 images of any real size in the HTML.

## CSS and JavaScript

- Scripts in the head get `defer` (or `type="module"`). Nothing blocks rendering without a reason.
- One stylesheet where possible. No CSS `@import` chains. Inline only the small critical part if the first paint needs it.
- Remove libraries used for one small thing: a carousel can be CSS scroll-snap, a fade can be a CSS transition, a date can be the platform's `Intl`.
- Ship less JavaScript: load code for a component when it is needed, and remove unused packages.
- Long tasks hurt INP. Break up work over 50 milliseconds, and keep handlers for taps and typing light.

## Fonts

- At most two families and three or four files in total. Each weight and style is a download.
- WOFF2 only, subset to the scripts you use, self-hosted where you can.
- `font-display: swap` (or `optional` for non-essential faces) so text is never invisible.
- Preload the one font file the first screen needs. Preconnect to the font host if it is elsewhere.
- Match the fallback font's size and spacing with `size-adjust` to cut the shift when the web font arrives.

## Third parties

- List every outside script and what it is for. Remove the ones nobody uses.
- Load analytics, pixels and chat widgets after the page is interactive. Load a chat widget or a map when the visitor reaches or clicks it.
- Replace embedded videos and maps with a static preview image that loads the real embed on click. Give every iframe `loading="lazy"`.

## Layout shift

- Sized images, video and ad slots. Reserve space for anything that loads late, including banners and embeds.
- Do not insert content above what the visitor is reading.
- Animate `transform` and `opacity`, never properties that move the layout.

## Delivery

- Compression (Brotli or gzip) on text files, and HTTP/2 or HTTP/3.
- Long cache lifetimes for files with a hash or version in their name; short ones for HTML.
- A CDN close to the visitors.
- On WordPress: one caching plugin or the host's cache, an image optimization step, a current PHP version, and fewer plugins. In Elementor, turn off the widgets, icon libraries and Google Fonts loading the site does not use.

## Do not

- Chase a lab score with tricks that make the real page worse, such as hiding content from the test.
- Lazy-load the first-screen image, or remove the business's tracking without asking.
- Add a performance library to fix a problem caused by too many libraries.

## Before you hand over

- Every number in the report was measured, with the tool and the device named. No estimated gains
- The page looks and behaves the same, apart from changes you list
- No em dashes, exclamation marks or hype words in anything you wrote
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Measured before and after on mobile, with field data where it exists
- [ ] Largest image sized, compressed, prioritized, not lazy
- [ ] Every image has dimensions, below-fold images load lazily
- [ ] No render-blocking scripts, one stylesheet, no import chains
- [ ] Two font families at most, WOFF2, swap, one preload
- [ ] Third parties listed, trimmed and deferred, embeds load on demand
- [ ] No layout shift from late content
- [ ] Compression, caching and a CDN in place
