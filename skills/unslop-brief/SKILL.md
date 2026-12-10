---
name: unslop-brief
description: Interviews the user about their product, brand, taste, stack, copy voice, working style and security needs, then saves the answers as .unslop/brief.md so every other unslop-kit skill follows their preferences instead of guessing. Use when the user starts a new project with unslop-kit, says "set up my preferences", "ask me first", "save my brand" or "update my brief", or when another skill needs answers that are not written down yet.
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.0
---

# Unslop Brief

Part of unslop-kit by Athul Iyju Jacob. Generic output comes from missing decisions. This skill collects the decisions once, in the user's own words, and writes them where every other skill reads them: `.unslop/brief.md` in the project root.

## Run it

1. **Look before you ask.** Read what the project already says: `package.json`, the framework and styling setup, token or theme files, the logo and brand files, the README, the live pages. Read an existing `.unslop/brief.md` if there is one. Fill in everything you can find, and mark each line as found, not asked.
2. **Ask only what is left.** Use the question bank in [references/questions.md](references/questions.md). Ask through a question tool when you have one, at most four questions at a time, most important first, each with choices plus room for the user's own answer. Without a question tool, ask in plain text as a short numbered list and stop.
3. **Confirm what you found.** Show the found values in one short list and let the user correct them. A found value the user does not correct counts as confirmed.
4. **Write the brief.** Copy [assets/brief-template.md](assets/brief-template.md) to `.unslop/brief.md` and fill it in. Use the user's words. Leave a line as `not decided` when they skipped it, never invent an answer.
5. **Tell the user** where the file is, that they can edit it by hand, and that committing it lets teammates and other agents follow the same decisions.

## Rules

- **Three rounds at most**, twelve questions at most. Stop earlier when the user says that is enough. Round one covers product, audience and brand. Round two covers taste and copy voice. Round three covers stack, working style and security. The three target questions at the end of the bank are asked only by the skill that needs them.
- **Never ask what the files answer.** If `tailwind.config` lists the palette, confirm it, do not ask for it.
- **One decision per question.** Offer two to four concrete choices. "What vibe do you want?" is not a question; "Which three words fit: calm, exact, warm, playful, bold, technical?" is.
- **Defaults are stated, not hidden.** When the user skips a question, write the default from the question bank and mark it `default`.
- **The user's current message always wins** over the brief. When they contradict it, follow the message and offer to update the file.
- **No secrets in the brief.** Never write passwords, API keys, tokens or personal data about customers into it. Record where secrets live ("in Hostinger environment variables"), not their values.
- **Learned rules.** When the user corrects a choice in a way that should hold next time ("never use cards for this", "our buttons are always sentence case", "stop suggesting a hero image"), any skill adds one line to the Learned rules section: the rule in the user's words, and the date. Do not add rules the user did not state, and do not add one-off fixes for a single screen. When a new rule contradicts an old one, replace the old one and say so.
- **Updating.** For "update my brief", show the current values for the section in question, ask only about that section, and keep every other line as it is. Add a dated line to the change log at the bottom.

## What the other skills read

| Section | Read by |
|---|---|
| Product and audience | Every skill |
| Brand | `unslop-pro`, `ui-design-system`, `ui-hero`, `elementor-blocks` |
| Taste | `unslop-pro`, `ui-hero`, `ui-dashboard` |
| Copy voice | `unslop-copy`, `ui-hero`, `ui-forms`, `unslop-seo` |
| Stack and constraints | Every skill that writes code |
| Working style | Every skill |
| Targets | `unslop-a11y`, `unslop-responsive`, `unslop-perf` |
| Security and data | `unslop-security`, `ui-forms` |
| Learned rules | Every skill, before any default |

## Before you hand over

- Every line in the brief is something the user said, something you found in the project (marked `found`), or a stated default (marked `default`). Nothing else
- No secrets, no invented facts, no em dashes, no hype words
- The file is at `.unslop/brief.md` and you told the user how to change it
