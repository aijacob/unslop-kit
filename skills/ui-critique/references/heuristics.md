# Usability pass

Part of unslop-kit by Athul Iyju Jacob. Ten questions about whether a screen works, to ask after the visual lenses. They are written in this kit's own words and grouped by what a person is trying to do.

Rate every problem you find on one scale, so a list of twenty can be sorted:

| Severity | Meaning | What happens |
|---|---|---|
| 0 | Not a problem on reflection | Drop it |
| 1 | Cosmetic | Fix when there is time |
| 2 | Slows people down or confuses some of them | Fix in the next round |
| 3 | Stops some people, or costs them data, money or a booking | Fix before shipping |
| 4 | Stops most people, or breaks trust | Fix now, ship nothing else first |

Rate by how often it happens, how bad it is when it does, and whether people can get around it. A rare problem with no way around it can still be a 3.

## The ten questions

**Knowing where you are**
1. **Does the screen say what is happening?** After every action there is a visible response within a moment: a pressed state, a spinner, a saved message, a changed number. Nothing happens silently.
2. **Does it speak the user's language?** Labels, order and icons follow how the user thinks about the task, not how the database is built. "Classes this week", not "Session records".

**Staying in control**
3. **Can people back out?** Every step has a clear way back, a cancel, an undo for anything destructive. Nobody is trapped in a modal or a wizard.
4. **Is it consistent?** The same action has the same name, place and look everywhere. Words, icons and patterns match the platform and the rest of the product.
5. **Does it prevent mistakes before it reports them?** Sensible defaults, constrained inputs, confirmation only for what cannot be undone, and buttons that stay disabled until a form can be sent.

**Not having to remember**
6. **Is everything needed on the screen?** Options, recent choices and instructions are visible where they are used, not in a help page or the last screen.
7. **Is there a faster way for people who come back?** Keyboard shortcuts, remembered choices, bulk actions, saved filters. Beginners never need them; regulars find them.
8. **Is each screen only as busy as its job?** Every element competes with the others. Remove or demote what does not help the main task, and keep secondary detail one click away.

**When things go wrong**
9. **Do errors explain themselves?** Plain words, at the place of the error, saying what happened and what to do, with the person's input kept. No codes, no blame, no "something went wrong".
10. **Is help there when it is needed?** Empty states say what goes here and how to add it. Complex steps carry a line of guidance in place. Help is searchable and specific.

## How to report it

Add a section after the visual critique:

```
Usability
- [3] Booking form loses the typed name when the date is invalid. Keep the input and mark only the date field. (question 9)
- [2] "Export" in the header and "Download" in the table do the same thing. Use one word. (question 4)
```

Most severe first. Every line names the place, the fix and the question it fails.
