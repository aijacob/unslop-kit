---
name: ui-landing
description: Plans and builds a complete landing page that leads one visitor to one action, covering the section order, what each section must prove, offer and pricing blocks, real proof, objections, FAQ, calls to action, forms, tracking hooks and the page's mobile order. Use when the user asks for a landing page, sales page, campaign page, lead-gen or event page, course or product page, or to fix one that stacks hero, three feature cards, fake testimonials and a newsletter box, has no clear offer, or does not convert.
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.1
---

# UI Landing

Part of unslop-kit by Athul Iyju Jacob. A landing page has one job: move one kind of visitor to one action. The generated version is a template with the words swapped: a hero, three icon cards, a row of logos nobody verified, three testimonials from people who do not exist, and a newsletter box. This skill builds the page as an argument, where every section answers the question the last one raised.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Who arrives here, from where, and what do they already know? [visitors from an ad or search, who know the problem but not the product]
2. What is the one action, and what happens right after it? [the main button already on the page; say what happens next in plain words]
3. What is the offer: what they get, the price, the dates, the limits? [only what the owner has stated; nothing invented]
4. Which proof is real and usable: numbers with a source, named testimonials, logos with permission, photos? [none shown until confirmed]

## Run it

1. **Write the one-sentence promise:** who it is for, what they get, and why this one. If you cannot write it from what the owner gave you, ask before designing anything.
2. **List the visitor's questions in order.** What is this? Is it for me? What do I get? Does it work? What does it cost? What if it goes wrong? What do I do now?
3. **Give each question one section,** in that order, using the map below. Drop a section when you have nothing true to put in it.
4. **Write the copy first,** then lay it out (with `ui-hero` for the first screen, `unslop-copy` for the words, `ui-forms` for the form).
5. **Build it** in the project's stack and design system, phone layout first.
6. **Check** by reading only the headings and buttons from top to bottom. They should tell the whole story on their own.
7. **Look at it rendered** at phone and desktop widths (with `unslop-eyes`), then run the gate.

## Section map

| Order | Section | It must answer | Notes |
|---|---|---|---|
| 1 | Hero | What is this, is it for me, what do I do | Headline says what it does for whom. One primary action |
| 2 | Proof strip | Why should I believe you | One line of real proof: a number with its source, partner logos you may show, a rating with its platform. Leave it out if you have none |
| 3 | The problem or the outcome | Do you understand my situation | Two or three sentences in the visitor's words. Not a list of your features |
| 4 | What you get | What exactly is on offer | Concrete: what happens, how long, what is included. A real photo or product view beats an icon grid |
| 5 | How it works | What will happen if I say yes | Three or four steps, in order, each one sentence |
| 6 | Proof in depth | Has this worked for someone like me | Named testimonials with a role and a face or a link, a short case with numbers, or real photos of the thing |
| 7 | Offer and price | What does it cost and what are the terms | The price where one exists. Dates, places left only if true, what is included, the guarantee |
| 8 | Objections | What about my worry | An FAQ of the questions people really ask: cost, time, age or level, refunds, location |
| 9 | Final call to action | What do I do now | Repeat the promise and the one action. Same wording as the hero's button |
| 10 | Footer | Who is behind this | Company name, contact, address where relevant, privacy and terms |

Not every page needs all ten. A short page for a warm audience can be hero, offer and form.

## Rules for the argument

- **One page, one action.** Every button asks for the same thing in the same words. Remove links that lead away, including most of the navigation on a campaign page.
- **Specific beats impressive.** Dates, prices, ages, places, durations and counts, where the owner supplied them.
- **Features answer "what", benefits answer "so what".** Lead with the outcome, back it with the feature.
- **Proof is real or absent.** No invented testimonials, logos, ratings, counts or "as seen in". Say plainly to the owner what proof would help and leave the slot out until they supply it.
- **Urgency is true or absent.** A real deadline with its date is useful. An invented countdown is a lie that visitors recognize.
- **Show the thing.** Real photos of the place, the product or the people (with consent) outperform stock and generated images of nothing in particular.
- **Price is not hidden.** If the price cannot be shown, say why and what happens next ("Fees depend on the course; we will send them within a day").
- **Answer the real objections.** Ask the owner what people ask before buying, and answer those.

## Layout rhythm

- Vary the sections. Alternate dense and open, text-left and visual-left, light surface and tinted surface, so the page does not read as stacked identical bands.
- One idea per section, one heading that states it.
- 96 to 128px between sections on desktop, 56 to 72px on phones.
- Repeat the call to action after the offer and at the end, and keep it reachable on phones with a sticky bar that appears after the hero scrolls away.
- Three identical icon cards are the template's signature. Replace them with a list, a photo with captions, or two uneven blocks.

## The phone version

- Most paid traffic lands on phones. Design that order first: headline, proof line, action, then everything else.
- The action is visible on the first screen and again without long scrolling.
- Tap-to-call and chat links where the market uses them, next to the form, not instead of it.
- Forms are short, with the right keyboards, and never open a new page to finish.

## Measuring

- One conversion event for the action, fired once on success, and kept as it is if the page already has tracking.
- Campaign parameters carried into the form as hidden fields.
- Do not add trackers the owner did not ask for, and load the ones that exist after the page is usable.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] One visitor, one promise, one action, written down before design
- [ ] Sections follow the visitor's questions, and empty ones are dropped
- [ ] Headings and buttons alone tell the story
- [ ] Every number, date, price and claim came from the owner
- [ ] Proof and urgency are real or absent
- [ ] Sections vary in rhythm, with different gaps between them, and no row of identical icon cards
- [ ] Phone order designed first, action on the first screen
- [ ] Existing forms and tracking intact, conversion event fires once
- [ ] Looked at rendered on a phone and a desktop, gate run
