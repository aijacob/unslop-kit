---
name: unslop-seo
description: Checks and fixes on-page SEO and readiness for AI search on a page, site or Elementor block, covering titles, descriptions, headings, links, image alt text, canonical and Open Graph tags, structured data, sitemaps, multilingual tags and answer-first content, with an HTML scanner. Use when the user asks for an SEO check, audit or fix, meta tags, schema markup, better ranking or visibility in AI answers, or when generated pages ship with a title of "Home", no description, several h1s, "click here" links or keyword-stuffed copy.
allowed-tools: Bash(node "${CLAUDE_SKILL_DIR}/scripts/seo-scan.mjs" *)
license: CC-BY-4.0 (texts) and MIT (scripts)
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.3.0
---

# Unslop SEO

Part of unslop-kit by Athul Iyju Jacob. Generated pages are often invisible to search: the title says "Home", there is no description, three headings claim to be the h1, and the copy repeats a keyword until it reads like spam. This skill fixes the page so a search engine, an AI assistant and a person all understand what it is and why it deserves the click.

It works on what is on the page. It does not promise rankings, and it never invents reviews, ratings, statistics or awards for markup or copy.

Commands here use `${CLAUDE_SKILL_DIR}` for the folder that holds this file. Claude Code fills it in. If yours shows the variable, put that folder's path in its place. Skills from the kit sit side by side, so `../` reaches the next one.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. What should this page be found for, and by whom? One main topic and the place, if local. [take it from the page's own headline]
2. Which pages or sections are in scope? [the page in front of you]
3. Which languages and regions does the site serve? [the language the page is written in]
4. May I change visible copy, or only tags and markup? [tags and markup; propose copy changes]

## Run it

1. **Scan.** `node "${CLAUDE_SKILL_DIR}/scripts/seo-scan.mjs" <file-or-folder>` checks every HTML file for the items under On the page, with file and line. Full pages get document checks; fragments such as Elementor blocks get content checks only. For a live site with no code, save the page first (with `unslop-pro`, its `save-page.mjs`).
2. **Read the page as a searcher.** What question does it answer? Is the answer in the first screen? Would the title and description earn the click next to nine other results?
3. **Fix** tags and markup, then propose copy changes. Keep every fact. With `unslop-copy` installed, use it for the copy.
4. **Check the site level** (below) when you have access.
5. **Scan again** and report what changed, what needs the owner, and what you could not check from here: rankings, Search Console data, backlinks, real crawl behavior.

## On the page

- **Title.** One per page, 15 to 60 characters, the main topic first and the brand last: "Robotics classes for kids in Dubai | Jacob Academy". Unique across the site.
- **Meta description.** 70 to 160 characters that say what the visitor gets and why to click. Unique per page. It does not affect ranking directly; it sells the click.
- **One h1** that states the topic in the visitor's words. Headings below it in order, with no skipped levels, each describing its section.
- **Answer first.** The opening paragraph answers the page's main question in plain sentences before any story. Assistants and featured results quote passages that stand on their own.
- **Links.** Descriptive text ("see the course dates"), never "click here". Every important page reachable by a real `<a href>` link, not only by a script.
- **Images.** `alt` text that describes the image, or `alt=""` when decorative. File names in words. `width` and `height` set.
- **URL.** Short, lowercase, words separated by hyphens, stable.
- **Canonical.** One `<link rel="canonical">` with the page's preferred absolute URL.
- **Open Graph and Twitter tags.** `og:title`, `og:description`, `og:image` (1200 by 630 pixels), `og:url`, `twitter:card`, so shared links look deliberate.
- **Basics.** `<html lang>`, a viewport tag, a charset, no accidental `noindex`.
- **Keywords** belong in the title, the h1, the first paragraph and where they fall naturally. Repeating them is a tell and a penalty risk.

## Structured data

Add JSON-LD that describes what is really on the page, using schema.org types:

| Page | Type |
|---|---|
| Home or about | `Organization` or `LocalBusiness` with name, URL, logo, address, opening hours, `sameAs` profiles |
| Article or post | `Article` or `BlogPosting` with headline, author, dates, image |
| Course or class | `Course`, with `Event` for dated sessions |
| Product | `Product` with `Offer` (price, currency, availability) |
| Questions and answers shown on the page | `FAQPage` |
| Any deep page | `BreadcrumbList` |

- Mark up only what a visitor can see. No ratings, review counts or prices that are not on the page and real.
- Validate the JSON (the scanner checks that it parses), then test it with Google's Rich Results Test.

## The site level

- **robots.txt** allows what should be crawled and points to the sitemap. Check that it does not block the whole site, a common leftover from staging.
- **XML sitemap** lists the canonical, indexable URLs and is submitted in Google Search Console and Bing Webmaster Tools.
- **One version of each URL.** HTTP redirects to HTTPS, and www and non-www resolve to one. No duplicate pages reachable under several addresses.
- **Status codes.** Missing pages return 404, moved pages 301 to the new address, and nothing important hides behind a chain of redirects.
- **Speed and mobile.** Search engines index the mobile version. Use `unslop-perf` and `unslop-responsive`.
- **Internal links.** Every important page is linked from somewhere relevant with descriptive text. Orphan pages do not rank.

## Several languages

- Each language has its own URL, with `<html lang>` and `dir="rtl"` set for Arabic, Hebrew, Persian and Urdu.
- Link the versions with `hreflang` tags on every version, each listing all versions including itself, plus an `x-default`.
- Translate titles, descriptions, alt text and structured data, not only the body. Write each language natively.

## AI search

Assistants answer from pages they can fetch, parse and trust. The same things help:

- Content in the HTML that the server sends, not text that only appears after scripts run or sits inside images.
- Clear question-shaped headings with a direct answer underneath, specific facts (names, places, prices, dates), and a visible date of last update.
- Who is behind the page: an author or organization with real contact details and an about page.
- Structured data, a sitemap, and a robots.txt that does not block the crawlers you want to be quoted by.
- An `llms.txt` file is a newer convention some sites publish to point assistants at their key pages. It is optional and not a standard that every assistant reads; add it only if the owner wants it.

## Do not

- Stuff keywords, hide text, or build pages for search engines that say nothing to people.
- Invent reviews, ratings, statistics, awards, authors or dates.
- Copy text from competitors, or publish many near-identical pages that differ only by a city name.
- Change a URL without a 301 redirect from the old one.

## Before you hand over

- Every title, description and claim you wrote is true to the page and to the brief. Nothing invented
- No em dashes, exclamation marks, hype words or keyword stuffing in anything you wrote
- The scanner was rerun, and the report says what you could not check from here
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] One unique title of 15 to 60 characters, one description of 70 to 160
- [ ] One h1, headings in order, answer in the first paragraph
- [ ] Descriptive link text, real href links, alt text on every image
- [ ] Canonical, Open Graph and Twitter tags, lang, viewport, no stray noindex
- [ ] JSON-LD that parses and describes only what is on the page
- [ ] robots.txt, sitemap, one URL per page, correct redirects and status codes
- [ ] hreflang and dir on multilingual sites
- [ ] Nothing invented, nothing stuffed
