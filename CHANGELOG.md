# Changelog

## 1.1.0, 8 December 2026

- **Spacing rhythm in `unslop-eyes`.** Two new measured findings on the rendered page:
  - `flat-rhythm`: four or more full-width sections with the same visible space between every one, padding included. Identical gaps make every section equally important.
  - `group-spacing`: blocks inside a section sitting as far apart as the sections themselves, so the section stops reading as a group.
- `unslop-pro`, `ui-layout` and `ui-landing` now ask for gaps between sections that vary by meaning, and point to the new findings.
- Thanks to the Instagram commenter who pointed out that the scanners only checked the 4px grid, not the rhythm.

## 1.0.0, 7 December 2026

First public release.

- **See and fix:** `unslop-eyes` (rendered-page audit at three widths with numbered marks on screenshots, plus a pixel diff) and `unslop-fix` (the see, fix and verify loop, with safe automatic fixes)
- **Find and fix slop:** `unslop-pro` (scanner, catalog of tells, eight fix layers), `unslop-copy`, `unslop-a11y`, `unslop-motion`, `unslop-responsive`
- **Check before it ships:** `unslop-security`, `unslop-seo`, `unslop-perf`, `unslop-gate`
- **Build it right:** `unslop-brief`, `ui-critique`, `ui-color`, `ui-dark-mode`, `ui-depth`, `ui-typography`, `ui-layout`, `ui-components`, `ui-imagery`, `ui-details`, `ui-rtl`, `ui-landing`, `ui-design-system`, `ui-hero`, `ui-forms`, `ui-dashboard`, `elementor-blocks`
- Thirteen scripts with no dependencies (`slop-scan`, `copy-scan`, `secret-scan`, `headers`, `seo-scan`, `perf-scan`, `gate`, `autofix`, `contrast`, `extract`, `palette`, `type-scale`, `shadow`) and four that use Playwright from your project (`eyes`, `compare`, `shots`, `save-page`)
- Every skill asks up to four questions with stated defaults and checks its own output before handing over
- A demo page in light and dark themes, with shadows and lit edges generated from one light source, beside the slop version it replaces, in `examples/`; generated screenshots in `docs/screenshots/`, and a test suite that also enforces the security policy
