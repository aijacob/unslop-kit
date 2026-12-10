---
name: ui-components
description: Designs and builds interface components with every state they need, covering buttons, inputs, selects, checkboxes, cards, navigation, tabs, menus, modals, toasts, tooltips, tables, badges and empty, loading, error and success states, with sizes, anatomy and keyboard behavior. Use when the user asks for a component, a button or card style, a component library or UI kit, consistent states, or when a UI has components with no hover, focus, disabled or loading state, five different buttons, pill-shaped everything, or modals and menus that cannot be used with a keyboard.
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.0
---

# UI Components

Part of unslop-kit by Athul Iyju Jacob. A generated component is a picture of its happy state. A real one has to survive a long label, a slow network, a keyboard, an error and an empty list. This skill builds components as complete things: anatomy, sizes, every state, and the behavior that makes them usable.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Which components, and where are they used? [the ones on the screen in front of you]
2. Is there a component library or design system already? [extend what exists; never start a parallel set]
3. Which framework and styling approach? [the project's own]
4. Which sizes and themes are needed? [one default size plus a compact one, in the themes that exist]

## Run it

1. **Inventory what exists.** List every button, input and card variant in the code. Five slightly different buttons are one button and four accidents.
2. **Define each component once:** anatomy, variants, sizes, states.
3. **Build it** on the project's tokens for color, type, spacing, radius and motion. No one-off values.
4. **Exercise every state** with real content: the longest label, zero items, a thousand items, an error, a slow response.
5. **Use it with a keyboard,** then look at each state rendered (with `unslop-eyes`).
6. **Replace the accidents** with the one component.

## The state matrix

Every interactive component defines all of these, even if two look the same:

| State | What it needs |
|---|---|
| Default | Recognizable as interactive without hovering |
| Hover | A small color or surface change. No movement, no scale |
| Focus | A visible ring for keyboard users: 2px, offset 2px, 3:1 against its surroundings |
| Active | Pressed feedback, a slight scale to 0.96 or a darker surface |
| Selected or on | Clear without relying on color alone |
| Disabled | Lower contrast and no pointer. Prefer leaving a button enabled and explaining what is missing |
| Loading | Keeps its size, shows progress, blocks double submits |
| Error | Text that says what is wrong and how to fix it, linked to the field |
| Read-only | Looks different from disabled: readable, selectable, not editable |

Every view that shows data also defines **empty** (why it is empty and one action), **loading** (a skeleton shaped like the result), **error** (which part failed, and a retry) and **partial** (some data, some missing).

## Sizes and shape

- Control heights: 32px compact, 36 to 40px default, 44 to 48px for touch and for primary page actions.
- Horizontal padding about half the height. Icon-only buttons are square.
- Radius by size: 6 to 8px for controls, 12 to 16px for cards, 16 to 20px for panels and modals. Nested corners follow inner radius equals outer radius minus padding.
- Not everything is a pill. Reserve full rounding for tags and avatars, or for buttons if the brand system says so.
- One icon size and stroke per control size, with a fixed gap to the label.

## Buttons

- Three levels are enough: **primary** (one per view, the accent or the strongest neutral), **secondary** (a quiet surface with a hairline) and **tertiary** (text only). Plus a **destructive** variant for irreversible actions.
- Labels are verbs that name the outcome: "Save changes", "Book a class".
- A button does something on the page; a link goes somewhere. Use the right element.
- Buttons keep one width while their label changes between states.
- Destructive actions ask for confirmation that names what will be lost, or offer undo.

## Fields

- A visible label above, help text below, the error in the same place as the help text.
- 16px text on phones. The right `type`, `inputmode` and `autocomplete`.
- A clear boundary with 3:1 contrast. Placeholder text is an example, never the label.
- Checkboxes for several choices, radios for one of a few, a select for one of many, a switch only for settings that apply at once.
- Group related fields with a `fieldset` and `legend`.

## Navigation, tabs and menus

- Navigation shows where you are with more than color: weight, a marker or a surface.
- Tabs switch views in place and work with arrow keys. Links that go to pages are navigation, not tabs.
- Menus open from their trigger, close on Escape and on outside click, move with arrow keys, and return focus to the trigger.
- Keep labels to one or two words in sentence case.

## Overlays

- **Modals** are for decisions that block everything else. They trap focus, close on Escape, return focus to the trigger, and have a title and one primary action. Prefer the native `dialog` element.
- **Popovers and tooltips** are for extra detail. A tooltip never holds the only copy of important information, and it appears on focus as well as hover.
- **Toasts** confirm things that already happened. They do not carry errors that need action, they stay long enough to read, and they are announced to screen readers.
- Only real layers get a shadow. Animate them from their origin, in under 300ms, and let them be interrupted.

## Cards, tables and badges

- A card is one object with one main action. If the whole card is clickable, it has one link and a hover state; it does not contain five other buttons.
- Tables: text left, numbers right with tabular figures, sortable headers that show their direction, rows that do not jump when data loads.
- Badges are quiet text with a dot or a tinted background. They do not glow, and there are few of them.

## Content that breaks components

Test each with: a label three times longer than expected, a translated label, a missing image, a single item, hundreds of items, a number with seven digits, and text in a right-to-left language. Decide for each whether it wraps, truncates with the full value available, or scrolls.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Existing variants inventoried and merged into one component each
- [ ] Every state in the matrix defined and built
- [ ] Empty, loading, error and partial states for every data view
- [ ] Sizes, radius and icon rules from the tokens
- [ ] Keyboard works: focus visible, Escape closes, focus returns
- [ ] Tested with long, missing, translated and extreme content
- [ ] Each state looked at rendered
