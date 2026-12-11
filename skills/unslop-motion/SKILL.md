---
name: unslop-motion
description: Audits and fixes interface motion so it feels deliberate instead of generated: easing, duration by weight, interruptible transitions, entrance and scroll animation, loading states and reduced motion. Use when the user asks to fix, polish or add animation, transitions, hover or scroll effects, or when UI shows animate-pulse on static things, transition-all, ease-in dropdowns, bouncy springs, scale(0) pop-ins, everything flying in on load, parallax or shimmer on headings.
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.1
---

# Unslop Motion

Part of unslop-kit by Athul Iyju Jacob. Generated motion moves because it can. Designed motion moves to explain something: where a thing came from, that an action worked, what changed. This skill removes the first kind and tunes the second.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Should motion be quiet or noticeable for this brand? [quiet]
2. Is there motion that must stay, such as a brand entrance or a hero video? [keep what explains something or is a named brand element]
3. May I add or remove animation libraries? [add none, remove unused ones only with your yes]

## Run it

1. **Inventory.** List every animation and transition: CSS `transition`, `animation` and `@keyframes`, Tailwind `animate-*`, `transition-*` and `duration-*`, JS libraries (GSAP, Framer Motion, AOS, Lottie), Elementor motion effects and entrance animations. With `unslop-pro` installed, its `slop-scan.mjs` finds the motion tells in code: `transition: all`, slow and `ease-in` transitions, hover jumps, endless loops and a missing reduced-motion rule.
2. **Ask of each one: what does it explain?** If the answer is nothing, remove it. If it explains something, tune it with the values below.
3. **Watch it.** Trigger each state at normal speed and, where you can, slowed down. Interrupt it halfway. Check it with reduced motion on.
4. **Fix** with the project's existing easing and duration tokens when they are good. Add a shared set when there are none, instead of tuning each element on its own.
5. **Report** what was removed, what was tuned (before and after values) and what was added.

## Remove

- Loops on things that are not live: `animate-pulse`, `animate-ping`, `animate-bounce`, breathing glows, floating cards, rotating gradients, shimmer on headings and buttons. A live status dot or an actual loading skeleton may pulse.
- `transition: all` and Tailwind `transition` or `transition-all`. Name the properties.
- `ease-in` on anything that responds to the user. It starts slow, so the UI feels late.
- Bouncy springs and overshoot on menus, buttons, cards and modals. Keep bounce for playful moments the brand owns, like a game reward.
- `scale(0)` pop-ins. Things do not appear out of nothing; start at 0.95 to 0.98 with opacity 0.
- Hover lifts and scales on cards (`hover:scale-105`, `translateY(-8px)`), and anything that moves more than 2 to 4px on hover.
- Everything entering on load from different sides, and scroll-triggered entrances on every section.
- Parallax, scroll-jacking, smooth-scroll libraries that take over the wheel, and elements that drift as you scroll.
- Animated width, height, top, left, margin, padding or large blur radius. They stutter on mid-range phones.

## Tune

**Easing.** Never `linear` on a transition: it starts and stops like a machine. Keep linear for things that really move at a constant speed, like a spinner, a marquee or a progress bar. One curve for most UI, `cubic-bezier(0.22, 1, 0.36, 1)` (a strong ease-out). Something moving from one place on screen to another uses ease-in-out, `cubic-bezier(0.65, 0, 0.35, 1)`. Something leaving can use a quick ease-in only when nothing waits on it.

**Duration follows the weight of the action.**

| Action | Duration |
|---|---|
| Hover, press, toggle, checkbox | 100 to 160ms |
| Tooltip, dropdown, popover, menu | 160 to 220ms |
| Modal, drawer, sheet, page-level UI change | 220 to 300ms |
| An intended page entrance | 300 to 400ms |
| Stagger between items | 30 to 60ms, at most six items, then the rest arrive together |

One duration for everything is itself a tell. Exits run about 20% faster than entrances.

**Press.** A small scale down on `:active`, to between 0.96 and 0.98, over about 100ms. Enough to feel, not enough to see the control shrink.

**Origin.** Menus, popovers and tooltips scale from their trigger: set `transform-origin` to the side they open from. Modals scale from the center, from 0.96.

**Distance.** Rises and slides travel 6 to 12px. A drawer travels its own width.

**Interruptible.** Interactive states (open, close, hover, selected) use CSS transitions, which reverse smoothly when the user changes their mind. Keyframe animations are for one-off sequences only.

**Properties.** Only `opacity`, `transform`, `color`, `background-color`, `border-color` and `box-shadow` (small). Use `will-change: transform` only on an element during its animation, never site-wide.

## Entrances and scroll

- No entrance on every page load unless the brand wants one. When it does: one short fade and rise for the main content, once, under 400ms in total including the stagger.
- Scroll reveals are optional and quiet: opacity 0 to 1 and 8px of rise, triggered once per element with `IntersectionObserver` at about 15% visibility, never replayed when scrolling back up. Content must be visible without JS (add the hidden state from a class JS sets).
- Never hide above-the-fold content behind an animation. It delays the largest paint and reads as slow.
- Numbers that change can count up over 600 to 900ms, once, with tabular figures so the width does not jitter.

## Loading

- Under 300ms of waiting: show nothing. 300ms to 1s: a spinner or subtle progress in the control that was used. Over 1s: a skeleton that matches the final layout, or real progress.
- Skeletons do not shimmer in a rainbow or accent color. A slow neutral pulse at most.
- Buttons keep their width while loading ("Saving" fits in the space of "Save changes").

## Reduced motion

Ship this, adapted to the project, with every motion change:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Then keep the motion that carries meaning as a crossfade (opacity only), and stop autoplaying video, Lottie and carousels. In JS, read `matchMedia('(prefers-reduced-motion: reduce)')` before starting any animation.

## Shared tokens

When the project has no motion tokens, add one small set and use it everywhere:

```css
/* motion */
--ease-out: cubic-bezier(0.22, 1, 0.36, 1);
--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
--dur-fast: 140ms;   /* hover, press */
--dur-base: 200ms;   /* menus, popovers */
--dur-slow: 280ms;   /* modals, drawers */
```

In projects that avoid CSS variables, such as self-contained Elementor blocks, write the same literal values in every block and list them in a comment at the top of the block's style.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Every remaining animation explains something
- [ ] No loops on static things, no transition-all, no ease-in on responses, no scale(0)
- [ ] Durations follow the weight table, exits faster than entrances
- [ ] Press feedback is small, origins set on popovers
- [ ] Only opacity and transform animate, no layout properties
- [ ] Entrances once and optional, content visible without JS
- [ ] Reduced-motion rule shipped and checked
