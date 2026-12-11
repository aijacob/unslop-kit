---
name: ui-critique
description: Reviews a design the way a senior designer would, from a screenshot, file or live page, and gives a ranked critique of hierarchy, layout, type, color, content, interaction and fit to the product, with what to change first and why. Use when the user asks for a design review, critique, feedback, a second opinion, "what do you think of this", "why does this look off", "how can I make this better", or wants to compare two versions before deciding.
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.1
---

# UI Critique

Part of unslop-kit by Athul Iyju Jacob. A scanner can say a contrast ratio is too low. It cannot say that the page has no focal point, that the headline promises nothing, or that the design would fit any product. A critique is the part of design review that needs judgement. This skill gives one that is specific, ranked and honest, including when the answer is that the design is already good.

It reviews; it does not edit. Fixing is a separate step the user asks for.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. What is this screen for, and who uses it? [take it from the page and say what you assumed]
2. What stage is it at: early direction, nearly done, already live? [nearly done: focus on what to change, not on starting over]
3. What kind of feedback do you want: the top problems only, or a full review? [the top five, ranked]
4. Is anything fixed, such as the brand, the layout or the copy? [the brand is fixed; everything else is open to comment]

## Run it

1. **See it.** Open the design itself: the screenshot the user gave, or the rendered page at phone and desktop widths (with `unslop-eyes`). Never critique from the code alone, and say which images you looked at.
2. **First impression, before analysis.** Look for five seconds and write down: what did I notice first, what is this, what would I do next? Those three answers are data. Do not edit them afterwards.
3. **Walk the lenses** below, noting only what matters.
4. **Usability pass.** For anything people operate, not only look at, go through the ten questions in [references/heuristics.md](references/heuristics.md) and rate each problem from 0 to 4.
5. **Rank.** Sort what you found by how much it hurts the screen's purpose. A critique with fifteen equal points is not a critique.
6. **Write it** in the format below.
7. **Check yourself:** is each point something you can point to on the screen, and does each have a concrete suggestion?

## The lenses

**Purpose and content**
- Can a stranger say what this is and what to do, from the first screen?
- Does the content earn its place, or is some of it filler?
- Is the copy specific to this product? Would it fit a competitor unchanged?

**Hierarchy**
- Blur your eyes. What stands out first, and is it the right thing? With `unslop-eyes` installed, open its `<width>.squint.png`: it ranks what pulls the eye, measured from the blurred page.
- Are there clear first, second and third levels, or is everything medium?
- Does anything shout that should whisper: a badge, a secondary button, a decorative graphic?

**Layout and space**
- Do things that belong together sit together, with more space between groups than inside them?
- Do edges line up? Is there a grid you can sense?
- Is the density right for the job: calm and compact for working software, open for a page that persuades?
- Is there a dead area, or a crowded one?

**Type**
- How many sizes, weights and families? Can you tell the levels apart at a glance?
- Is body text comfortable to read: size, line length, line height?
- Does the typeface fit the product's character?

**Color**
- Is there one accent used with restraint, or is color everywhere?
- Does color mean something consistently?
- Is anything hard to read? Does the dark theme stand on its own?

**Imagery and detail**
- Do the visuals show something true about the product, or are they decoration?
- Are icons from one family at one weight? Are corners, borders and shadows consistent?
- Is there one detail that makes this screen belong to this product?

**Interaction** (when you can use it)
- Is it obvious what is clickable?
- Do the states exist: hover, focus, loading, empty, error?
- Does anything move without a reason?

**Fit**
- Does it look like the product it is for, or like the tool that generated it?
- The swap test: with another company's name on it, would it still work? If yes, say what is missing.

## How to write it

```
First impression
What I noticed first, what I took this to be, what I would do next. Two or three sentences.

What works
Two to four things, each specific. Real ones only.

What to change, in order
1. The problem, where it is, why it hurts this screen's purpose, and one concrete change.
2. ...
(Five at most, unless a full review was asked for.)

Smaller notes
Short list of details, grouped.

Usability (when the screen is operated)
- [severity 0 to 4] The problem, where, the fix, and which of the ten questions it fails. Most severe first.

If you only do one thing
The single change with the most effect.
```

## Rules of a good critique

- **Point at the screen.** "The stat cards compete with the chart because all five are the same size" is feedback. "The hierarchy could be stronger" is not.
- **Say why it matters for this product.** Tie each point to the screen's purpose, not to a rule.
- **Suggest, with a value.** "Drop the three secondary buttons to text links" or "raise body text from 13 to 16px", not "consider improving".
- **Rank honestly.** If the biggest problem is the headline, do not open with border radius.
- **Praise only what is true.** Naming what works tells the designer what to keep. Invented praise makes the rest less believable.
- **Do not flatter and do not perform harshness.** Say what you see, plainly, to someone you respect.
- **Separate taste from problems.** "I would have chosen a warmer gray" is taste; mark it as such. "The gray text fails contrast" is a problem.
- **Respect decisions already made.** If the brand or layout is fixed, critique within it, and say once if you think the constraint itself is the issue.
- **"This is good" is a valid critique.** Say so, name why, and offer at most three refinements.

## Comparing two versions

Look at both at the same size. For each lens, say which version is stronger and why. End with a recommendation and what to carry over from the other one. Do not average them into a third design unless asked.

## Before you hand over

Your review is held to the same rules as the work it reviews:

- Every observation comes from an image or page you opened in this run, and you say which
- No em dashes, exclamation marks, hype words, flattery or invented praise
- No invented facts about the product, its users or its results
- Say plainly what you could not see or try, such as states that need interaction

## Checklist

- [ ] Looked at the actual design, at the widths named in the review
- [ ] First impression written before analysis
- [ ] Every point is visible on the screen and tied to the screen's purpose
- [ ] Problems ranked, five at most unless more were asked for
- [ ] Each problem has one concrete suggestion
- [ ] What works is named, truthfully
- [ ] Taste marked as taste, fixed constraints respected
- [ ] Nothing was edited
