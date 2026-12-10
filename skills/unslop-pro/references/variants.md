# Variants

Part of unslop-kit by Athul Iyju Jacob. When the direction is open, one finished answer forces the user to accept it or describe what they want instead. Three real versions, switchable in place, let them point.

## When to make them

- The user asks for options, alternatives, or "show me a few".
- The intent step left a real fork: two possible focal points, two tones the brief allows.
- A rework where the brand is loose and the first version would be a guess.

Not for a tidy, an audit or a fix the brief already decides.

## How

1. **Make them different on purpose.** Each version answers the Focus line differently: one leads with the schedule, one with the next action, one with a photo of the real thing. Three color swaps of one layout are one version.
2. **Same content, same brand.** Only the decision under test changes. Real copy and real data in all three, so the comparison is fair.
3. **Build them in one file.** Copy [../assets/variants.html](../assets/variants.html). Each version is a `<section data-variant data-name="...">`. The switcher at the bottom builds itself from the sections, keys 1 to 9 switch between them, and the address keeps the choice (`#v2`), so a link opens the version you mean. In a framework, render the three as one route with a query parameter instead, using the same names.
4. **Hold each one to the same bar.** Run the scanner, and eyes if it is installed, on every version. A version that would fail the gate is not an option.
5. **Name what each one bets on.** In the report, one line per version: what it puts first, who it suits, what it gives up.
6. **Remove the losers.** When the user picks, delete the other sections and the switcher, then finish the chosen one. Variants are a step, not a deliverable.
