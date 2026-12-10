import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hexToOklch, oklchToHex, palette, contrast, toCss, toTable } from "../skills/ui-color/scripts/palette.mjs";
import { scale, clamp, lineHeight, toCss as scaleCss } from "../skills/ui-typography/scripts/type-scale.mjs";
import { fixText, FIXES } from "../skills/unslop-fix/scripts/autofix.mjs";
import { summarize, toMarkdown, HINTS, rhythm, visibleGaps, RHYTHM, hierarchy, edgeDrift, weigh, LOOK } from "../skills/unslop-eyes/scripts/eyes.mjs";
import { describe } from "../skills/unslop-eyes/scripts/compare.mjs";
import { HEIGHTS, parseHex, isDark, shadowColor, layers, shadow, edges, tokens, toCss as shadowCss } from "../skills/ui-depth/scripts/shadow.mjs";
import { scanText as slopScan } from "../skills/unslop-pro/scripts/slop-scan.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const near = (a, b, tolerance) => Math.abs(a - b) <= tolerance;

test("palette: OKLCH conversion matches published values and round-trips", () => {
  const cases = { "#ff0000": [0.628, 0.2577, 29.23], "#00ff00": [0.8664, 0.2948, 142.5], "#0000ff": [0.452, 0.3132, 264.05] };
  for (const [hex, [l, c, h]] of Object.entries(cases)) {
    const o = hexToOklch(hex);
    assert.ok(near(o.l, l, 0.001) && near(o.c, c, 0.001) && near(o.h, h, 0.05), `${hex} gave ${JSON.stringify(o)}`);
  }
  assert.ok(near(hexToOklch("#ffffff").l, 1, 0.0005) && hexToOklch("#ffffff").c < 0.0005);
  for (const hex of ["#a8431f", "#6d28d9", "#0ea5e9", "#facc15", "#111111", "#f5f5f5", "#16a34a"]) assert.equal(oklchToHex(hexToOklch(hex)), hex);
  assert.equal(contrast("#000", "#fff"), 21);
  assert.throws(() => hexToOklch("purple"));
});

test("palette: every text role passes on every surface, for any brand color and tint", () => {
  for (const brand of ["#a8431f", "#facc15", "#6d28d9", "#0ea5e9", "#000000", "#ffffff", "#ff00aa", "#16a34a"]) {
    for (const tint of [0, 0.5, 1]) {
      const p = palette(brand, { tint });
      for (const row of [...p.contrast.light, ...p.contrast.dark]) assert.ok(row.ratio >= row.need, `${brand} tint ${tint}: ${row.text} on ${row.on} is ${row.ratio}`);
    }
  }
});

test("palette: keeps a usable brand color, shifts an unusable one, and prints both themes", () => {
  const kept = palette("#a8431f");
  assert.equal(kept.light.accent, "#a8431f");
  assert.equal(kept.brandKept.light, true);
  const yellow = palette("#facc15");
  assert.equal(yellow.light["accent-text"], "#111111", "dark text on a light brand color");
  assert.ok(contrast(yellow.light["accent-ink"], "#ffffff") >= 4.5, "the ink shade must read on white");
  const gray = palette("#a8431f", { tint: 0 });
  assert.ok(hexToOklch(gray.light.raised).c < 0.002, "tint 0 gives pure gray neutrals");
  const css = toCss(kept);
  assert.match(css, /--accent: #a8431f;/);
  assert.match(css, /prefers-color-scheme: dark/);
  assert.match(css, /\[data-theme="dark"\]/);
  assert.ok(!toTable(kept).includes("FAIL"));
});

test("type-scale: steps, line heights and fluid clamp are correct", () => {
  const steps = scale({ base: 16, ratio: 1.25, up: 6, down: 2 });
  assert.deepEqual(steps.map((s) => s.px), [11, 13, 16, 20, 25, 31, 39, 49, 61]);
  assert.deepEqual(steps.map((s) => s.name), ["xs", "sm", "base", "lg", "xl", "2xl", "3xl", "4xl", "5xl"]);
  assert.equal(lineHeight(16), 1.5);
  assert.ok(lineHeight(61) < lineHeight(25));
  assert.equal(steps.find((s) => s.name === "base").size, "1rem");

  const c = clamp(33, 61, 360, 1440);
  const m = /clamp\(([\d.]+)rem, ([\d.-]+)rem \+ ([\d.]+)vw, ([\d.]+)rem\)/.exec(c);
  const at = (w) => Math.min(Math.max(m[1] * 16, m[2] * 16 + (m[3] * w) / 100), m[4] * 16);
  assert.ok(near(at(360), 33, 0.05) && near(at(900), 47, 0.05) && near(at(1440), 61, 0.05) && near(at(2400), 61, 0.05));
  assert.equal(clamp(16, 16, 360, 1440), "1rem");

  const fluid = scale({ fluid: true });
  assert.ok(fluid.filter((s) => s.px > 16).every((s) => s.size.startsWith("clamp(") && s.mobilePx <= s.px));
  assert.ok(fluid.filter((s) => s.px <= 16).every((s) => !s.size.startsWith("clamp(")));
  assert.match(scaleCss(steps), /--text-base: 1rem;\n  --leading-base: 1.5;/);
});

test("autofix: each fix does its one job", () => {
  const css = fixText(".a { transition: all .3s ease-in; }\n.b { transition: opacity 200ms ease-in-out; }\n.c { transition: all; }", "s.css");
  assert.match(css.text, /\.a \{ transition: color \.3s cubic-bezier\(0\.22, 1, 0\.36, 1\), background-color/);
  assert.match(css.text, /\.b \{ transition: opacity 200ms ease-in-out; \}/, "ease-in-out is left alone");
  assert.match(css.text, /\.c \{ transition: all; \}/, "a bare transition: all has no duration and is left alone");
  assert.match(css.text, /prefers-reduced-motion: reduce/);
  assert.deepEqual(css.changes.map((c) => c.id), ["transition-all", "ease-in", "reduced-motion"]);

  const html = fixText('<html>\n<head>\n  <title>x</title>\n</head>\n<body><img src="a.png" alt=""><img src="b.png" alt=""><img src="c.png" alt="" loading="eager"><iframe src="x"></iframe></body></html>', "p.html", { lang: "en" });
  assert.match(html.text, /<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>/);
  assert.match(html.text, /<img src="a\.png" alt=""><img src="b\.png" alt="" loading="lazy" decoding="async"><img src="c\.png" alt="" loading="eager">/, "first image and explicit loading are untouched");
  assert.match(html.text, /<iframe src="x" loading="lazy">/);
  assert.ok(!fixText("<html><head></head></html>", "p.html").changes.some((c) => c.id === "lang"), "lang is set only when a language is given");
  assert.deepEqual(fixText(".a { color: red }", "s.css").changes, []);
  assert.deepEqual(fixText("<img src=a><img src=b>", "x.css").changes, [], "HTML fixes do not run on CSS files");
  assert.deepEqual(fixText(".a { transition: all .3s; }", "s.css", { only: ["ease-in"] }).changes, []);
});

test("autofix: running twice changes nothing more, and the fixed demo needs nothing", () => {
  const before = fs.readFileSync(path.join(root, "examples", "before.html"), "utf8");
  const once = fixText(before, "before.html", { lang: "en" });
  assert.ok(once.changes.length >= 4);
  const twice = fixText(once.text, "before.html", { lang: "en" });
  assert.deepEqual(twice.changes, []);
  assert.equal(twice.text, once.text);
  assert.deepEqual(fixText(fs.readFileSync(path.join(root, "examples", "after.html"), "utf8"), "after.html").changes, []);
  assert.ok(FIXES.every((f) => f.id && f.what && typeof f.run === "function"));
});

test("eyes: findings are ranked, numbered and given a fix", () => {
  const raw = {
    findings: [
      { id: "glow", level: "slop", message: "Colored glow", where: "div.card", rect: { x: 0, y: 300, w: 10, h: 10 } },
      { id: "contrast-unknown", level: "note", message: "3 text elements sit on a gradient", where: "p", rect: { x: 0, y: 0, w: 5, h: 5 } },
      { id: "contrast", level: "broken", message: "Contrast 2.10:1, needs 4.5:1", where: "p.sub", rect: { x: 0, y: 500, w: 10, h: 10 } },
      { id: "lang", level: "broken", message: "No lang attribute", where: "page", rect: null },
      { id: "overflow-page", level: "broken", message: "Page scrolls sideways", where: "page", rect: { x: 0, y: 10, w: 10, h: 10 } },
    ],
    dropped: [{ id: "glow", more: 4 }], metrics: { fontSizes: [12, 16], fontFamilies: ["Inter"], textColors: 3, radii: [8], cls: 0 },
  };
  const s = summarize(1440, raw);
  assert.deepEqual(s.findings.map((f) => f.level), ["broken", "broken", "broken", "slop", "note"]);
  assert.deepEqual(s.findings.map((f) => f.n), [1, 2, 3, 4, 5]);
  assert.equal(s.findings[0].id, "overflow-page", "within a level, higher on the page comes first");
  assert.ok(s.findings.every((f) => f.fix.length > 10));
  assert.deepEqual([s.pass, s.broken, s.slop, s.notes], [false, 3, 1, 1]);

  const clean = summarize(390, { findings: [raw.findings[0]], dropped: [], metrics: {} });
  assert.equal(clean.pass, true, "slop alone does not fail");
  assert.equal(summarize(390, { findings: [raw.findings[0]], dropped: [], metrics: {} }, { strict: true }).pass, false);
  assert.equal(summarize(390, { findings: [], dropped: [], metrics: {} }, { strict: true }).pass, true);

  const md = toMarkdown({ target: "file:///x.html", scheme: "light", viewports: [{ ...s, screenshot: "eyes/1440.png", marked: "eyes/1440.marked.png" }] });
  assert.match(md, /## 1440px wide: fail \(3 broken, 1 slop, 1 note\)/);
  assert.match(md, /\| 1 \| broken \| Page scrolls sideways \| `page` \|/);
  assert.match(md, /Plus 4 more `glow` findings/);
  assert.match(md, /What this did not check/);
});

test("eyes: every kind of finding the audit can raise has a fix hint", () => {
  const source = fs.readFileSync(path.join(root, "skills", "unslop-eyes", "scripts", "eyes.mjs"), "utf8");
  const raised = new Set([...source.matchAll(/add\("([a-z-]+)", "(?:broken|slop|note)"/g)].map((m) => m[1]));
  for (const m of source.matchAll(/id: "([a-z-]+)", level: "(?:broken|slop|note)"/g)) raised.add(m[1]);
  assert.ok(raised.size >= 25, `only ${raised.size} kinds found`);
  for (const id of raised) assert.ok(HINTS[id], `no hint for ${id}`);
  const skill = fs.readFileSync(path.join(root, "skills", "unslop-eyes", "SKILL.md"), "utf8");
  for (const id of raised) assert.ok(skill.includes(`\`${id}\``), `SKILL.md does not document ${id}`);
});

test("compare: describes where the change is", () => {
  const bands = new Array(16).fill(0);
  assert.equal(describe({ width: 10, height: 10, changed: 0, total: 100, bands, box: {}, sameSize: true }).where, "no visible change");
  const top = [...bands]; top[0] = 40; top[1] = 12;
  const d = describe({ width: 100, height: 100, changed: 520, total: 10000, bands: top, box: { x: 0, y: 0, w: 100, h: 12 }, sameSize: true });
  assert.equal(d.changedPercent, 5.2);
  assert.equal(d.where, "mostly in the top part");
  assert.equal(describe({ width: 1, height: 1, changed: 90, total: 100, bands: bands.map(() => 90), box: {}, sameSize: false }).where, "changes across the whole image");
  assert.equal(describe({ width: 1, height: 1, changed: 3, total: 10000, bands, box: {}, sameSize: true }).where, "small scattered changes");
});

test("shadow: one light above, longer and softer with height", () => {
  assert.deepEqual(parseHex("#fff"), [255, 255, 255]);
  assert.throws(() => parseHex("red"));
  assert.ok(isDark(parseHex("#0e1320")) && !isDark(parseHex("#eef1f5")));
  for (const background of ["#eef1f5", "#ffffff", "#f6efe4", "#0e1320", "#000000", "#1b1530"]) {
    let last = { y: 0, blur: 0 };
    for (let level = 1; level <= HEIGHTS.length; level++) {
      const all = layers(level, background);
      assert.ok(all.length >= 2, "every shadow is layered");
      for (const l of all) assert.ok(l.y > 0 && l.blur >= l.y && l.alpha > 0 && l.alpha <= 0.5, `${background} level ${level}: ${JSON.stringify(l)}`);
      const main = all[1];
      assert.ok(main.y >= last.y && main.blur > last.blur, "offset and blur grow with height");
      last = main;
      assert.ok(!/(^|, )-?[1-9]\d*px \d+px \d+px/.test(shadow(level, background)), "no horizontal offset");
    }
    assert.throws(() => layers(0, background));
    assert.throws(() => layers(HEIGHTS.length + 1, background));
  }
});

test("shadow: tinted from the background, never a glow, stronger in the dark", () => {
  for (const background of ["#eef1f5", "#f6efe4", "#e8e4ff", "#ffe4e6", "#0e1320", "#1b1530"]) {
    const [r, g, b] = shadowColor(background);
    assert.ok(Math.max(r, g, b) <= 40, `${background}: shadow color is dark`);
    assert.ok(Math.max(r, g, b) - Math.min(r, g, b) <= 20, `${background}: shadow color is close to neutral`);
  }
  assert.ok(layers(3, "#0e1320")[1].alpha > layers(3, "#eef1f5")[1].alpha * 4);
  const e = { light: edges("#eef1f5"), dark: edges("#0e1320") };
  assert.match(e.light.edge, /^inset 0 1px 0 rgb\(255 255 255 \/ 0\.9\)$/);
  assert.match(e.dark.edge, /^inset 0 1px 0 rgb\(255 255 255 \/ 0\.06\)$/);
  for (const theme of [e.light, e.dark]) {
    assert.match(theme.recess, /^inset 0 1px \dpx rgb\([^)]+\), inset 0 -1px 0 rgb\(255 255 255/, "recess: shade inside the top, light on the bottom lip");
    assert.match(theme.control, /^inset 0 1px 0 rgb\(255 255 255[^)]+\), inset 0 -1px 0 rgb\(0 0 0/, "control: lit top edge, shaded bottom edge");
  }
});

test("shadow: the printed CSS is complete and passes the slop scanner", () => {
  const t = tokens("#eef1f5", 3);
  assert.deepEqual(Object.keys(t), ["color-scheme", "--shadow-1", "--shadow-2", "--shadow-3", "--edge", "--recess", "--control"]);
  assert.equal(t["color-scheme"], "light");
  assert.equal(tokens("#0e1320")["color-scheme"], "dark");
  const css = shadowCss("#eef1f5", "#0e1320");
  assert.ok(css.includes(":root {") && css.includes("@media (prefers-color-scheme: dark)") && css.includes(':root[data-theme="dark"] {'));
  assert.equal((css.match(/--shadow-4:/g) || []).length, 3);
  assert.ok(!shadowCss("#eef1f5").includes("prefers-color-scheme"));
  assert.deepEqual(slopScan(css + ".card { box-shadow: var(--edge), var(--shadow-3); }", "tokens.css"), []);
});

test("shadow: the demo page uses the generated values", () => {
  const demo = fs.readFileSync(path.join(root, "examples/after.html"), "utf8");
  for (const [background, level] of [["#eef1f5", 3], ["#0e1320", 3], ["#eef1f5", 1], ["#0e1320", 1]]) assert.ok(demo.includes(shadow(level, background)), `after.html is missing shadow ${level} for ${background}`);
  for (const background of ["#eef1f5", "#0e1320"]) for (const value of Object.values(edges(background))) assert.ok(demo.includes(value), `after.html is missing ${value}`);
});

// Builds stacked blocks: each gap is the margin between blocks, padding sits inside each block.
const stackOf = (gaps, { pad = 0, h = 300, w = 1440, inner = null } = {}) => {
  const children = [];
  let y = 0;
  for (let i = 0; i <= gaps.length; i++) {
    children.push({ top: y, bottom: y + h, h, w, pt: pad, pb: pad, ...(inner ? { inner } : {}) });
    y += h + (gaps[i] || 0);
  }
  return { where: "main", rect: { x: 0, y: 0, w, h: y }, children };
};

test("eyes rhythm: visible gaps count the padding on both sides", () => {
  assert.deepEqual(visibleGaps(stackOf([0, 0], { pad: 80 }).children), [160, 160]);
  assert.deepEqual(visibleGaps(stackOf([24, 40]).children), [24, 40]);
});

test("eyes rhythm: identical gaps between sections are flagged", () => {
  const flat = rhythm([stackOf([0, 0, 0, 0], { pad: 80 })]);
  assert.deepEqual(flat.map((f) => f.id), ["flat-rhythm"]);
  assert.match(flat[0].message, /5 sections, all 160px apart/);
  assert.equal(flat[0].level, "slop");
  assert.ok(flat[0].rect.h > 0 && flat[0].rect.w === 1440);
  assert.equal(rhythm([stackOf([96, 98, 95, 97])])[0].id, "flat-rhythm", "within 4px still counts as the same");
});

test("eyes rhythm: varied gaps, small stacks, cards and few sections are left alone", () => {
  assert.deepEqual(rhythm([stackOf([96, 64, 128, 80])]), [], "varied rhythm passes");
  assert.deepEqual(rhythm([stackOf([80, 80])]), [], "three sections are too few to judge");
  assert.deepEqual(rhythm([stackOf([16, 16, 16, 16])]), [], "16px gaps are card spacing, not sections");
  assert.deepEqual(rhythm([stackOf([80, 80, 80, 80], { h: 60 })]), [], "short blocks are not sections");
  assert.deepEqual(rhythm([stackOf([80, 80, 80, 80], { w: 400 })].map((s) => ({ ...s, rect: { ...s.rect, w: 1440 } }))), [], "narrow blocks are not sections");
});

test("eyes rhythm: a section spaced like the page loses its grouping", () => {
  const inner = { where: "section > div.stack", rect: { x: 24, y: 32, w: 1392, h: 330 }, children: stackOf([64, 64, 64]).children };
  const found = rhythm([stackOf([64, 96, 64, 128], { inner })]);
  assert.deepEqual(found.map((f) => f.id), ["group-spacing"]);
  assert.match(found[0].message, /64px apart, about the same as the 64px between sections/);
  const tight = { ...inner, children: stackOf([16, 16, 16]).children };
  assert.deepEqual(rhythm([stackOf([64, 96, 64, 128], { inner: tight })]), [], "tight groups inside sections pass");
  assert.ok(RHYTHM.minSections >= 4 && RHYTHM.minSectionGap >= 32);
});

// ---- Designer eyes: hierarchy and edges ----
const textItem = (text, pull, y = 40) => ({ kind: "text", text, size: 16, weight: 400, contrast: 12, where: `p.${text}`, rect: { x: 40, y, w: 200, h: 24 }, pull });
const fold = { vw: 1440, vh: 900 };

test("eyes: a clear lead passes and the ranking comes back in order", () => {
  const out = hierarchy([textItem("body", 2, 80), textItem("Bookings", 9), textItem("nav", 1.2, 120)], fold);
  assert.deepEqual(out.ranked.map((r) => r.text), ["Bookings", "body", "nav"]);
  assert.deepEqual(out.ranked.map((r) => r.rank), [1, 2, 3]);
  assert.deepEqual(out.findings, []);
});

test("eyes: two things that pull equally are weak hierarchy", () => {
  const out = hierarchy([textItem("A", 8, 40), textItem("B", 7.6, 120), textItem("c", 1)], fold);
  assert.equal(out.findings.length, 1);
  assert.equal(out.findings[0].id, "weak-hierarchy");
  assert.match(out.findings[0].message, /^2 things pull/);
  assert.ok(out.findings[0].rect.h >= 100, "the mark covers both");
});

test("eyes: nothing that stands out is no focal point, and below the fold does not count", () => {
  assert.equal(hierarchy([textItem("a", 1), textItem("b", 0.6, 80)], fold).findings[0].id, "no-focal-point");
  assert.equal(hierarchy([textItem("low", 30, 1200)], fold).findings[0].message, "Nothing above the fold to look at");
});

test("eyes: an item inside a stronger one is not ranked twice", () => {
  const button = { kind: "surface", where: "a.button", rect: { x: 40, y: 40, w: 160, h: 40 }, pull: 12 };
  const label = { ...textItem("Add a class", 11), rect: { x: 56, y: 50, w: 100, h: 20 } };
  assert.deepEqual(hierarchy([button, label, textItem("title", 4, 200)], fold).ranked.map((r) => r.where), ["a.button", "p.title"]);
});

test("eyes: without pixels, size, weight and contrast estimate the pull", () => {
  const big = weigh({ kind: "text", size: 48, weight: 600, contrast: 21, rect: {} }, fold);
  const body = weigh({ kind: "text", size: 16, weight: 400, contrast: 21, rect: {} }, fold);
  const gray = weigh({ kind: "text", size: 16, weight: 400, contrast: 3, rect: {} }, fold);
  assert.ok(big > body * 10 && body > gray);
  assert.ok(LOOK.leadShare > 0.5 && LOOK.leadShare < 1);
});

test("eyes: edges a few pixels apart drift, edges on one line or far apart do not", () => {
  const e = (x, n) => Array.from({ length: n }, (_, i) => ({ x, where: `p.e${x}`, rect: { x, y: i * 40, w: 100, h: 20 } }));
  const drift = edgeDrift([...e(32, 5), ...e(36, 2)]);
  assert.equal(drift.length, 1);
  assert.equal(drift[0].id, "edge-drift");
  assert.equal(drift[0].where, "p.e36", "the less used edge is the one to move");
  assert.deepEqual(edgeDrift([...e(32, 5), ...e(48, 3)]), [], "16px is an offset, not a drift");
  assert.deepEqual(edgeDrift([...e(32, 5), ...e(35, 1)]), [], "one stray element is not a pattern");
});

// ---- Twelve directions ----
test("directions: twelve, each readable at AA, none of them a generated default", () => {
  const dir = path.join(root, "skills", "ui-design-system", "references");
  const { directions } = JSON.parse(fs.readFileSync(path.join(dir, "directions.json"), "utf8"));
  const doc = fs.readFileSync(path.join(dir, "directions.md"), "utf8");
  assert.equal(directions.length, 12);
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
  for (const d of directions) {
    const p = d.palette;
    assert.ok(contrast(p.ink, p.bg) >= 7 && contrast(p.ink, p.surface) >= 7, `${d.id}: ink`);
    assert.ok(contrast(p.muted, p.bg) >= 4.5 && contrast(p.muted, p.surface) >= 4.5, `${d.id}: muted`);
    assert.ok(contrast(p.accent, p.bg) >= 3, `${d.id}: accent against the page`);
    assert.ok(contrast(p.onAccent, p.accent) >= 4.5, `${d.id}: text on the accent`);
    assert.ok(!(far(p.bg, "#F4F1EA") < 20 && far(p.accent, "#D97757") < 60), `${d.id}: cream and terracotta`);
    assert.ok(!(d.scheme === "dark" && far(p.bg, "#0B0B0B") < 20), `${d.id}: near-black page`);
    assert.ok(!["Inter", "Roboto", "Space Grotesk", "Playfair Display"].includes(d.type.display), `${d.id}: default display face`);
    for (const key of ["fits", "signature", "avoid", "motion"]) assert.ok(d[key] && !/\u2014/.test(d[key]), `${d.id}: ${key}`);
    assert.ok(doc.includes(`## ${d.name}`) && doc.includes(p.accent), `${d.id}: directions.md is out of date`);
  }
  assert.equal(new Set(directions.map((d) => d.palette.accent)).size, 12, "every accent is different");
});
