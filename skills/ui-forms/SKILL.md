---
name: ui-forms
description: Designs, builds and fixes forms, from lead-gen and contact forms to sign-up, checkout and settings, so they are short, accessible, validated kindly and hard to spam. Use when the user asks for a form, registration or booking page, enquiry or lead form, or to fix one that uses placeholders as labels, asks for too much, shows errors only in red, disables the submit button, loses input on error or says "Oops! Something went wrong".
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.0
---

# UI Forms

Part of unslop-kit by Athul Iyju Jacob. A form is where a visitor becomes a lead or a customer, and where generated UI loses them: twelve fields, floating labels that vanish, a grayed-out button nobody can explain and an error that blames the user. This skill builds forms people finish.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. What happens to a submission: who receives it and how fast do they answer? [it goes to the owner, promise no reply time]
2. Which fields does the business use before the first conversation? [a name, one contact method, one qualifying question]
3. Which endpoint or form service, and which existing keys and tracking must stay? [keep everything that is there]
4. Which consent and privacy wording is required? [link the privacy notice, marketing consent unticked]

## Run it

1. **Cut the fields.** List each field and what the business does with it. If nobody uses it before the first conversation, remove it. A lead form usually needs a name, one contact method and one qualifying question.
2. **Pick the endpoint.** The project's existing handler, a form service (Web3Forms, Formspree, Netlify Forms, a CRM embed) or a WhatsApp handoff. Keep any existing keys, hidden fields and tracking events exactly as they are.
3. **Build** with the rules below in the project's stack and design system.
4. **Test** every state: empty submit, each wrong format, slow network, server error, success, keyboard only, screen reader labels, mobile keyboard types.

## Fields

- **Labels are visible, above the field**, tied with `for` and `id`. No placeholder-as-label and no floating labels that shrink into unreadable text. A placeholder, if any, shows an example ("e.g. 050 123 4567").
- **One column.** Side by side only for pairs read together (first and last name, city and postcode).
- **The right input**: `type="email"`, `type="tel"` with `inputmode="tel"`, `type="number"` only for real quantities (never phone numbers or IDs), `type="date"` for dates people pick.
- **Autocomplete** on every personal field: `name`, `given-name`, `email`, `tel`, `organization`, `street-address`, `postal-code`, `country`. It halves typing on phones.
- **Phone numbers**: a country code selector or a clear hint defaulting to the audience's country (for the UAE, +971), accepting spaces and dashes. Store in E.164.
- **Choices**: 2 to 5 options as radio buttons or segmented buttons, more as a select. A single yes or no is one checkbox.
- **Mark the minority.** If most fields are required, mark the optional ones "(optional)". Avoid red asterisks with no legend.
- **Size**: fields 44 to 48px tall, 16px text so iOS does not zoom, 16 to 24px between fields, label 6 to 8px above its field.
- **Names** accept any script and length, including Arabic and single-word names. Do not split into first and last unless the business needs it.

## Validation and errors

- Validate on blur and on submit, not on every keystroke. Clear an error as soon as the value becomes valid.
- The error message sits under its field in text, says what is wrong and how to fix it ("Enter an email like name@example.com"), and is linked with `aria-describedby`; the field gets `aria-invalid="true"`. A red border alone is not an error message.
- On submit with errors, move focus to the first invalid field and show a short summary at the top for long forms.
- Never clear what the user typed when something fails.
- Keep the submit button enabled. A disabled button gives no reason; let the submit show the errors instead.
- Server errors say what happened and what to do next ("We could not send your enquiry. Check your connection and try again, or message us on WhatsApp."), with the fallback contact visible.

## Submit and success

- The button names the outcome: "Book my free class", "Send enquiry", "Create account". Not "Submit".
- While sending: a spinner or "Sending" in the same button, same width, and a guard against double submits.
- Success replaces the form with a clear confirmation: what happens next, when, and from whom ("We'll call you within one working day from +971 …"). Fire the conversion event here, once.
- After a booking, offer the next useful step (add to calendar, WhatsApp the team), not a dead end.

## Spam and privacy

- A honeypot field (visually hidden, `tabindex="-1"`, `autocomplete="off"`) and a minimum fill time catch most bots. Add a CAPTCHA only if spam still gets through, and prefer an invisible one.
- Never put personal data in the URL. Post over HTTPS.
- Consent checkboxes for marketing are unticked by default and separate from the terms. Link the privacy policy next to the button.

## On the server

The browser's checks are for convenience. The server's are the real ones.

- Validate every field again on the server for type, length and range, and reject anything else.
- Escape submitted values wherever they are shown, including in the notification email and the admin screen.
- Protect state-changing requests against CSRF, and limit submissions per IP (with `unslop-security` installed, see its rate limiting and checklist references).
- Sign-in, sign-up and reset forms need more than this page covers: two-factor sign-in, attempt limits and audit logging. Use `unslop-security` for those.
- A multi-step form never asks for the same thing twice (WCAG 3.3.7), and sign-in fields allow paste and password managers (WCAG 3.3.8).

## Lead-gen specifics

- Above the form, one line on what the person gets and how fast. Under the button, one line that lowers the risk ("Free, no card needed", "We reply within a day").
- Pass campaign data with hidden fields (UTM source, medium, campaign, page URL) and keep them out of sight.
- A WhatsApp alternative next to the form helps in markets where people prefer chat; it opens `https://wa.me/<number>?text=<encoded message>` with a prefilled message that names the page.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] Every field earns its place, one column, visible labels above
- [ ] Right types, inputmode and autocomplete, 16px text, 44px fields
- [ ] Errors in text under the field, linked, focus moved, input kept
- [ ] Submit enabled, names the outcome, guards double submits
- [ ] Success says what happens next and fires the conversion once
- [ ] Honeypot, HTTPS, consent unticked, existing keys and tracking intact
- [ ] Server validates and escapes every field, with CSRF protection and a submission limit
- [ ] Tested by keyboard, on a phone and with a failing server
