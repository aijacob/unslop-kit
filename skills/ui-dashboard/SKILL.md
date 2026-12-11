---
name: ui-dashboard
description: Designs and fixes dashboards, admin panels and data-heavy app screens: layout, stat cards, chart choice and hierarchy, tables, filters, number formatting and loading, empty and error states. Use when the user asks for a dashboard, analytics or reporting screen, admin panel or KPI view, or to fix one with equal cards in a grid, sparklines in every card, rainbow charts, uppercase tracked labels, glowing pills, greeting headlines or numbers in mixed formats.
license: CC-BY-4.0
metadata:
  author: Athul Iyju Jacob
  github: https://github.com/aijacob
  site: https://athuliyjujacob.com/
  version: 1.2.1
---

# UI Dashboard

Part of unslop-kit by Athul Iyju Jacob. A dashboard is read for hours, so it has to be calm, and it is read to make a decision, so the important number has to win. Generated dashboards do the opposite: every card the same size, every chart a different color, every label shouting.

## Ask first

Read `.unslop/brief.md` in the project root if it exists and follow it. Its Learned rules section comes before every default here; when the user corrects you in a way that should hold next time, add the rule there. Ask only what it does not answer, in one batch, through a question tool when you have one. If the user said to just do it, or does not answer, use the defaults in brackets, say which you used at the top of your report, and carry on.

1. Who uses this screen, and what do they decide with it? [infer it from the data shown and say so]
2. Which one number matters most? [the most prominent one in the current design]
3. Which period and comparison? [this month against last month]
4. Real data, or plausible sample data for now? [sample data, named as sample in the report]

## Run it

1. **Name the decisions.** Ask what the person using this screen decides, and how often. A marketing lead checking spend each morning needs different things than a teacher marking attendance.
2. **Rank the data.** One primary measure, three or four supporting figures, then the detail. Everything else moves to another page or behind a filter.
3. **Lay out** with the hierarchy below, in the project's stack and design system.
4. **Fill it with plausible data** to check it, then wire the real data, with every state (loading, empty, error, partial).
5. **Check** at 1280, 1440 and 1920px, and at tablet width if the screen is used there.

## Layout

- App shell: a sidebar of 240 to 280px (collapsible to icons), a page header 56 to 64px tall, fluid content with 24 to 32px padding, capped around 1440 to 1600px.
- Page title names the context and the period ("Leads, December 2026"), never a greeting.
- Filters and the date range sit at the top right of the content in one row. The current range is always visible.
- Rhythm, top to bottom: a row of 3 or 4 stat cards, one wide primary chart (at least two thirds of the width, 280 to 360px tall) with a narrow list or table beside it, then detail tables.
- Vary widths. Equal cards in a grid, each with the same chart, read as a template.

## Stat cards

- A label, one figure, and the change with what it compares to: "AED 48,210", "+12% vs last month".
- No sparklines, mini bars, icons in tiles or progress rings added to fill the card. The number is the content.
- Figures 28 to 32px, weight 500, tabular figures so they do not jitter when they update. Label 13 to 14px in the secondary text color, sentence case.
- Positive and negative changes use toned semantic colors with a sign and an arrow, never color alone.
- Make the card clickable only if it leads somewhere (the detail of that figure), and then show it.

## Charts

- Pick the type for the question: change over time is a line, comparison of a few items is a horizontal bar, share of a whole is one stacked bar or a ranked list with bars, a goal is a progress bar. No pie with more than three slices, no 3D, no donut as decoration.
- One accent per chart on the thing that matters (this period, the tracked campaign); everything else in neutral steps of the gray ramp. Several hues only when the series must be told apart, labeled directly at the line end instead of in a legend where possible.
- Muted grid lines, 3 to 5 horizontal ones, none vertical. Axis labels 12px in the muted color, sentence case, units once in the axis title.
- Tooltips show the exact value, the date and the comparison.
- The y-axis of a bar chart starts at zero. A line chart may start elsewhere when the change is the point, with the axis labeled.

## Tables

- Text left-aligned, numbers right-aligned with tabular figures, one format per column (same decimals, same currency position).
- Row height 40 to 44px for comfortable, 32 to 36px for dense. Lines between rows only when rows are dense and wide; otherwise space separates them.
- Sticky header on long tables. Sortable columns show their sort direction. The first column sticks when the table scrolls sideways.
- Status as a small dot plus text, not glowing pills. Row actions in a trailing menu, shown on hover and always reachable by keyboard.
- Pagination or "Load more" with the total count ("Showing 1 to 50 of 1,284").

## Numbers

- One locale format across the screen: thousands separators, decimals only where they matter, compact forms ("48.2K") only on charts and when space forces it, with the exact value in the tooltip.
- Currency written one way everywhere (AED 1,250 or 1,250 AED).
- Percent changes rounded to whole numbers unless the change is small. Never "+12.3456%".
- Dates relative for recent activity ("2 hours ago"), absolute for reporting ("5 Dec 2026"), with the time zone when it matters.

## States

- **Loading**: skeletons shaped like the final cards and charts, a slow neutral pulse at most. Keep the layout stable so nothing jumps when data arrives.
- **Empty**: say why it is empty and what to do ("No leads this week. Check that the website form is connected"), with one action.
- **Error**: say which part failed, keep the rest of the dashboard working, offer a retry.
- **Partial or stale data**: show the last updated time near the title and mark incomplete periods on charts (a dashed segment for the current day).

## Chrome

- Neutral gray surfaces, one accent for the selection, the primary action and the key figure. No gradients, glows or colored shadows.
- Sidebar items 32 to 36px tall with 2 to 4px between, one icon set at one size, labels in sentence case, the active item a small surface step.
- Counts in navigation as quiet text, not badges, unless they need action.

## Before you hand over

Your own output is held to the same rules as the work you reviewed. Check the code, the copy and the report itself:

- No em dashes, exclamation marks, hype words, emoji used as icons, placeholder text or leftover TODOs
- No invented facts, numbers, names, proof or features, and nothing added that was not asked for
- Every claim in the report is something you ran or saw. Say plainly what you did not check
- If `unslop-gate` is installed, run its gate on the files you changed and fix what it finds

## Checklist

- [ ] The decision this screen serves is named, one primary measure leads
- [ ] Title names context and period, filters and range visible at top right
- [ ] Stat cards are label, figure and a change with its comparison, nothing added
- [ ] One main chart, clearly the biggest, chart type fits the question, one accent
- [ ] Tables align numbers right with tabular figures, one format per column
- [ ] Loading, empty, error and stale states designed
- [ ] Quiet neutral chrome, varied widths, no template grid
