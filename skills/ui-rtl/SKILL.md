---
name: ui-rtl
description: Makes an interface work in right-to-left and mixed-script languages, covering direction and language attributes, logical CSS properties, what mirrors and what does not, Arabic, Hebrew, Persian and Urdu typography, numerals, mixed-direction text, forms, icons and testing, with notes for Chinese, Japanese, Korean and Indic scripts. Use when the user asks for Arabic, Hebrew, Persian or Urdu support, RTL, a bilingual or multilingual site, localization of a layout, or when a translated page has left-aligned Arabic, arrows pointing the wrong way, broken punctuation, letter-spaced or fake-bold Arabic, or a layout that was flipped with one CSS rule.
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.0
---

# UI RTL

Part of unslop-kit by Athul Iyju Jacob. A right-to-left interface is not the left-to-right one in a mirror. Some things flip, some must not, and the type has rules of its own. Generated translations usually stop at swapping the words: the text is Arabic, the layout is still English, the arrows point backwards and the letters are spaced apart until they stop joining. This skill makes the second language a first-class version of the product.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Which languages and regions, and which is the primary one? [the languages on the page now, in the order they appear]
2. Who writes and checks the translated text? [a native speaker must review: mark all text you wrote in another language as a draft]
3. Which numerals and calendar does the audience expect? [Western digits and the Gregorian calendar, the norm for business sites in the Gulf, and say so]
4. Is there a typeface for each script? [pick one that matches the Latin face in weight and size, and list it for approval]

## Run it

1. **Set direction and language** at the root of each language version.
2. **Convert the CSS** from physical to logical properties.
3. **Go through what mirrors** and what stays.
4. **Set the type** for each script.
5. **Check mixed-direction text,** numbers and forms.
6. **Look at each language rendered** (with `unslop-eyes`) at phone and desktop widths, and have a native reader go through it.

## Direction and language

- `<html lang="ar" dir="rtl">` on the page, not `direction: rtl` in CSS on a wrapper. The attribute also sets the browser's own behavior: scrollbars, form controls, text selection.
- Each language version has its own URL, linked with `hreflang` (with `unslop-seo`).
- A passage in another language inside the page gets its own `lang`, and its own `dir` when the direction differs.
- User-written content of unknown direction uses `dir="auto"`, so a comment in English inside an Arabic page reads correctly.

## Logical properties

Write the layout once, by start and end, and it follows the direction.

| Physical | Logical |
|---|---|
| `margin-left`, `margin-right` | `margin-inline-start`, `margin-inline-end` |
| `padding-left`, `padding-right` | `padding-inline-start`, `padding-inline-end` |
| `left`, `right` | `inset-inline-start`, `inset-inline-end` |
| `text-align: left` | `text-align: start` |
| `border-left`, `border-top-left-radius` | `border-inline-start`, `border-start-start-radius` |
| `float: left` | `float: inline-start` |

Flexbox and grid already follow the direction. Check transforms, absolute positions, background positions, gradients with a direction and shadows with a horizontal offset by hand: they do not flip on their own.

## What mirrors and what does not

**Mirrors:** the reading order of the layout, navigation and sidebars, the position of icons relative to their labels, back and forward arrows, chevrons in menus and breadcrumbs, progress bars and steppers, sliders, carousels and their swipe direction, table column order.

**Does not mirror:**

- Media controls. Play, rewind and the timeline follow the tape, not the text.
- Clocks, and anything that shows physical rotation.
- Numbers, phone numbers and code, which stay left to right inside right-to-left text.
- Charts with a time axis, in most business contexts. Ask the audience when unsure.
- Logos, photos and icons of real objects. A mirrored brand mark or a left-handed pen is a mistake.
- Check marks, plus and minus signs, and symbols with no direction.
- A slash through an icon, and question marks in Latin text. The Arabic question mark is its own character.

## Type

- **Never letter-space Arabic, Persian or Urdu.** The letters join. Tracking breaks the joins and the words. Set `letter-spacing: 0` for these scripts, including on labels that are tracked in Latin.
- **No capitals exist,** so uppercase label styles need another way to stand apart: weight, size or color.
- **No fake bold or italic.** Load the weights the design uses. Arabic has no italic. Use weight or color for emphasis.
- **Larger and looser.** Arabic set at the same pixel size as Latin looks smaller. Raise it about 10 to 15%, with line height 1.6 to 1.8 for text, so marks above and below the letters do not collide.
- **A typeface that matches** the Latin face in color and proportion, covering every character the content needs, including Persian and Urdu letters if those languages are served. Urdu readers often expect Nastaliq, which needs more line height again.
- **Alignment is start,** which is the right edge here. Never justify with stretched spaces.
- **Each language is written natively,** not translated word for word. Headline length changes, so check every heading and button for wrapping.

## Numbers, dates and mixed text

- Decide once between Western digits (0 to 9) and Eastern Arabic digits, and use one everywhere. Format with `Intl.NumberFormat` and `Intl.DateTimeFormat` for the locale, never by hand.
- Wrap anything left-to-right inside right-to-left text in `<bdi>` or `<span dir="ltr">`: phone numbers, prices with Latin currency codes, email addresses, order references, brand names. Without isolation, punctuation and plus signs jump to the wrong end.
- Phone numbers stay in one direction and one piece: `<a href="tel:..." dir="ltr">`.
- Currency, units and percent signs follow the locale's order. Let `Intl` place them.
- Week start, weekend days and calendars differ by region. Take them from the locale.

## Forms and controls

- Labels, placeholders, errors and helper text align to the start. Required marks sit at the end of the label.
- Fields for email, URL, phone, card and code are `dir="ltr"` with start alignment decided on purpose, usually left. Typing an email right to left is painful.
- Checkboxes and radios sit before their label in reading order, which is the right side.
- Validation messages are translated and mention the same rule as the original, not a generic error.

## Other scripts in brief

- **Chinese, Japanese, Korean:** no italics, no letter spacing on body text, line height about 1.7, line breaks by rule not by space (`line-break: strict`, `word-break: keep-all` for Korean), a font stack per language because one glyph can differ between them, and no all-caps styling to lean on.
- **Devanagari, Tamil, Thai and other tall scripts:** more line height, around 1.6 to 1.8, and no clipping from tight `overflow: hidden` on headings.
- **German, Finnish and other long-word languages:** allow 30 to 40% more width than English and turn on hyphenation with the right `lang`.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- Text you wrote in a language you were not asked to write natively is marked as a draft for a native reader
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] `lang` and `dir` on the root of each version, `dir="auto"` on user content
- [ ] Layout written with logical properties, hand-checked for transforms, positions and offsets
- [ ] Arrows, chevrons, progress and carousels mirrored, media controls, logos and numbers not
- [ ] No letter spacing, fake bold or italic on joined scripts, larger size and looser lines
- [ ] One numeral system, dates and currency formatted by locale
- [ ] Left-to-right fragments isolated, phone numbers and emails intact
- [ ] Form fields, labels and errors aligned and translated
- [ ] Seen rendered in each language at phone and desktop widths, reviewed by a native reader
