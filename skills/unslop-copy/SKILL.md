---
name: unslop-copy
description: Finds and rewrites the tells of AI-written copy in interfaces, landing pages, ads, emails, captions and posts, keeping every fact, price, date and keyword. Use when the user asks to unslop, humanize, tighten or de-AI copy, says text "sounds like ChatGPT", or when copy shows em dashes, "it's not X, it's Y", triads, hype words like elevate, unlock, seamless or supercharge, greeting headlines, emoji bullets, exclamation marks or unsourced claims.
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/scripts/copy-scan.mjs" *)
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# Unslop Copy

Part of unslop-kit by Athul Iyju Jacob. Generated copy fails in patterns a reader spots in one line. This skill finds those patterns, then rewrites the copy so it says something only this product could say, in fewer words, without losing a single fact.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Who reads this, and what should they do next? [take it from the page's main button]
2. Which tone, languages and spelling? [plain and direct, in the language and spelling already used]
3. Which facts, numbers and claims are verified? [keep every fact, flag every unsourced claim]
4. Are emoji, exclamation marks or set brand phrases allowed anywhere? [not in interface copy]

## Run it

1. **Collect the facts.** Before touching a word, list what the copy must keep: product name, offer, prices with currency, dates, locations, ages, numbers, legal lines, SEO keywords, URLs, phone numbers and names. These survive every rewrite.
2. **Know the reader and the channel.** Who reads it, where, and what one action they should take. A Meta ad, a hero, an email subject and a button each have different limits (see Channels).
3. **Scan.** Run `node "${CLAUDE_SKILL_DIR}/scripts/copy-scan.mjs" <file-or-folder>` for a first list of tells with line numbers. It reads `.html .md .txt .json .js .jsx .ts .tsx .vue .svelte .php`, skips code where it can, and is a prompt to look, not a verdict. Then read the copy yourself against the tells below. The script cannot judge vagueness.
4. **Report the tells.** One line each: the tell, where it is, the phrase.
5. **Rewrite.** Apply the rules. Keep the structure of the page unless asked. Show before and after for each changed string, or deliver the full replaced file or block when the user wants deployable output.
6. **Check.** Every fact from step 1 is still there and unchanged. Nothing new was invented. Run the scan again.

If the user has saved writing samples or a voice profile, match it. Their voice outranks these defaults (an intentional em dash in a personal essay stays if they want it).

## The tells

**Punctuation and shape**
- Em dashes used as all-purpose joints. Use a comma, colon, full stop or parentheses.
- "It's not X, it's Y", "Not just X, but Y", "X isn't about Y. It's about Z." Say the positive claim once.
- Triads by reflex: three adjectives, three benefits, three short sentences in a row. Keep two, or one strong one.
- Colon reveals and fake suspense: "The secret? Consistency." "Here's the thing:". State it.
- Rhetorical question openers: "Tired of X?" "What if you could…?" Lead with the answer.
- Mirrored pairs: "Less X, more Y." "Work smarter, not harder."
- Exclamation marks in interface and B2B copy. Never `!!`.
- Title Case Headings. Use sentence case.
- Emoji as bullets or decoration in headings, buttons and lists. Emoji belong only where the channel is casual and the brand uses them, never as structure.

**Words**
- Hype verbs and nouns: elevate, unlock, unleash, empower, supercharge, revolutionize, transform, harness, leverage, streamline, reimagine, game-changer, next-level, cutting-edge, world-class, seamless, robust, effortless, holistic, synergy.
- Filler of the model's own: delve, tapestry, realm, landscape, navigate, journey, embark, testament, beacon, symphony, intricate, pivotal, vibrant, bustling, ever-evolving.
- Stock openers: "In today's fast-paced world", "In the digital age", "Whether you're a X or a Y", "Imagine a world where", "Say goodbye to X", "Look no further".
- Stock closers: "In conclusion", "In short", "At the end of the day", "The possibilities are endless", "Ready to take your X to the next level?".
- Intensifiers that weaken: truly, really, incredibly, absolutely, literally, very, extremely, super.
- Hedge stacks: "can potentially help to", "may be able to".
- `AI-powered` on everything. Name what the feature does.

**Claims**
- Unsourced proof: "Trusted by 10,000+", "Loved by thousands", "#1", "10x faster", five stars with no source. Ask the user. Keep it quietly and specifically if real, remove it otherwise.
- False urgency: invented deadlines, "Only 3 spots left" with no data behind it. A real date stays.
- Vague benefit: "Boost your productivity", "Achieve your goals". Replace with the concrete result the page already supports.
- Invented specifics. Never add a number, client, award or quote the user did not give.

**Interface strings**
- Greeting headlines: "Welcome back, Athul! 👋". Name the page or period.
- Wordy placeholders: "Search anything…" becomes "Search".
- Trailing periods on labels, buttons, headings and captions.
- Generic buttons: "Submit", "Click here", "Learn more" everywhere. Say the action: "Book a free class", "Download the brochure".
- Errors that blame or mystify: "Oops! Something went wrong." Say what happened and what to do.
- Machine formats shown raw: ISO dates, cron strings, `null`. Translate them.
- Meta strings joined with middle dots: "Design · Engineering · Dubai". Pick the one or two facts that matter and say them in words, or give each its own labelled place.
- Arrows typed onto labels: "Read the docs →". The words already say where the link goes.

## Rewrite rules

- **Say what it does for whom.** A headline names the result and the reader using the page's own nouns. If you could swap in a competitor's name and it still fits, rewrite it.
- **One idea per sentence.** Prefer verbs to nouns. Cut the first sentence of a paragraph if the second one says the same thing better.
- **Concrete beats clever.** "Robotics classes for ages 8 to 16 in Mirdif" outranks "Building tomorrow's innovators today".
- **Keep length honest.** A rewrite is usually 20 to 40% shorter. Never pad to fill a layout; tell the user the slot can shrink.
- **Numbers.** One format per page. Currency before or after consistently (AED 1,250 or 1,250 AED, not both). Changes say what they compare to.
- **Bilingual pages.** Rewrite each language natively. Never translate an English hype line into Arabic word for word. Arabic copy follows the same rules: no hype, no greeting headlines, Arabic punctuation (، ؟).
- **Keep SEO.** Primary keywords stay in the H1, title and first paragraph, worded naturally. No keyword stuffing.

## Channels

| Channel | Limits and shape |
|---|---|
| Hero headline | 4 to 10 words, what it does for whom, no punctuation at the end |
| Hero subhead | 1 to 2 sentences, at most 25 words, the how or the proof |
| Button | 2 to 4 words, verb first, the outcome |
| Meta ad primary text | The hook in the first 125 characters, before "See more". One offer, one action |
| Meta ad headline | Up to 40 characters, the offer itself |
| Email subject | Up to 50 characters, specific, no clickbait, no ALL CAPS |
| Email preheader | Up to 90 characters, adds to the subject, never repeats it |
| Instagram caption | First line carries the point. Hashtags at the end, 3 to 8 relevant ones |
| LinkedIn post | First two lines earn the "see more". Short paragraphs. No engagement bait |
| Meta description | 140 to 160 characters, includes the primary keyword once |

## Report

List the tells found by type with counts, then the rewritten copy, then anything that needs the user: claims to confirm, facts that looked inconsistent, keywords you had to keep. Do not use em dashes anywhere in your own output.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Every fact, price, date, name and keyword from step 1 is unchanged
- [ ] No em dashes, no "not X but Y", no reflex triads, no colon reveals
- [ ] No hype words, stock openers or closers, or intensifiers
- [ ] No unsourced proof or false urgency, nothing invented
- [ ] Sentence case, no exclamation marks, no trailing periods on short strings
- [ ] Buttons name the outcome, errors say what to do
- [ ] Fits the channel limits
- [ ] Swap test: with a competitor's name in place, the headline no longer fits
