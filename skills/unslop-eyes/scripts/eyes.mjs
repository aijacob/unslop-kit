#!/usr/bin/env node
// eyes: opens a page in a real browser, measures what is actually rendered, and saves
// screenshots with numbered marks on every finding, so an agent can see the UI it is fixing.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Needs Playwright in the folder you run it from:
//   npm install -D playwright && npx playwright install chromium
// It loads the page you give it and nothing else, and it changes no files outside --out.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const USAGE = `eyes: see a page as rendered, with measured findings and marked screenshots

  usage: eyes <url-or-file> [--out eyes] [--widths 390,768,1440] [--dark] [--strict]
                            [--max-marks 30] [--no-focus] [--json]

  --out DIR       folder for screenshots, report.md and report.json (default: eyes)
  --widths LIST   viewport widths in px (default: 390,768,1440)
  --dark          emulate a dark color scheme
  --strict        slop findings fail the run too, not only broken ones
  --max-marks N   numbered boxes to draw per screenshot (default: 30)
  --no-focus      skip the keyboard focus walk
  --json          print report.json to stdout instead of the summary
  exit codes: 0 nothing broken, 1 something broken (or any finding with --strict), 2 usage or setup error`;

// What to do about each kind of finding. Shown in the report next to the measurement.
export const HINTS = {
  "contrast": "Darken or lighten the text until it reaches the ratio, or change the surface",
  "contrast-unknown": "Text sits on an image or gradient. Look at the screenshot and check it by eye, or add a solid scrim",
  "overflow-page": "Find the element wider than the viewport and let it wrap, shrink or scroll inside its own box",
  "overflow-element": "This element runs past the viewport edge. Constrain its width or let it wrap",
  "tap-target": "Make the target at least 24 by 24px, and 44 by 44px on touch layouts",
  "no-name": "Give the control visible text or an aria-label that says what it does",
  "no-label": "Add a visible <label> tied to this field",
  "img-alt": "Add alt text that describes the image, or alt=\"\" if it is decorative",
  "img-broken": "The image did not load. Fix its URL or remove it",
  "img-oversized": "Serve this image at the size it is displayed, at up to twice the pixel density",
  "no-focus-ring": "Add a :focus-visible style, for example a 2px outline with 2px offset",
  "page-error": "Fix the script error or the failed request shown in the detail",
  "lang": "Set the lang attribute on <html>",
  "tiny-text": "Raise text to at least 12px, and body text to 14px or more",
  "type-sizes": "Reduce to a scale of 6 to 8 sizes",
  "type-families": "Use one interface family and at most one partner",
  "heavy-weight": "Use weights 400 to 600 and carry hierarchy with size and color",
  "caps-tracked": "Use sentence case at normal tracking unless the brand system defines this label style",
  "gradient-text": "Use a solid text color",
  "gradient-surface": "Use a neutral surface. Keep gradients for one brand moment, if the brand has one",
  "glow": "Remove the colored glow. Show depth with a surface step or a small neutral shadow",
  "off-grid": "Move these values to the 4px scale",
  "radii": "Reduce to three or four radius steps, with nested radii derived from each other",
  "transition-all": "Name the properties to transition instead of all",
  "loop": "Remove looping motion from things that are not live",
  "emoji-ui": "Replace the emoji with an icon from one set, or remove it",
  "headings": "Use one h1 and do not skip heading levels",
  "layout-shift": "Reserve space for late content: set image dimensions and avoid inserting content above the fold",
  "text-colors": "Reduce to three text roles from one neutral ramp, plus the accent",
  "flat-rhythm": "Vary the space between sections by what they mean: more before a new topic, less between related ones",
  "group-spacing": "Make the space inside a section clearly smaller than the space between sections, so groups read as groups",
};

// ---- Spacing rhythm ----
// The browser side (stacks) measures blocks stacked on top of each other. This side decides,
// so the rules can be tested without a browser.
const median = (list) => {
  const s = [...list].sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};

// Space a reader sees between two stacked blocks: the margin gap plus the padding on either side.
export function visibleGaps(children) {
  return children.slice(1).map((c, i) => Math.max(0, Math.round(c.top - children[i].bottom + children[i].pb + c.pt)));
}

// Page-level sections: at least 4 full-width blocks of real height, far enough apart to be sections, not cards.
export const RHYTHM = { minSections: 4, minHeight: 160, minWidthShare: 0.9, minSectionGap: 32, sameWithin: 4, innerShare: 0.9, minInnerGap: 24 };

export function rhythm(stacks, rules = RHYTHM) {
  const findings = [];
  for (const stack of stacks) {
    const big = stack.children.filter((c) => c.h >= rules.minHeight && c.w >= stack.rect.w * rules.minWidthShare);
    if (big.length < rules.minSections || big.length !== stack.children.length) continue;
    const gaps = visibleGaps(stack.children);
    const sectionGap = Math.min(...gaps);
    if (sectionGap < rules.minSectionGap) continue;

    if (Math.max(...gaps) - sectionGap <= rules.sameWithin) {
      const first = stack.children[0];
      findings.push({
        id: "flat-rhythm", level: "slop", where: stack.where,
        message: `${stack.children.length} sections, all ${Math.round(median(gaps))}px apart, so no section reads as more important than another`,
        rect: { x: stack.rect.x, y: Math.round(first.bottom - first.pb), w: stack.rect.w, h: Math.max(4, gaps[0]) },
      });
    }
    // A section whose own blocks sit as far apart as the sections do has lost its grouping.
    for (const child of stack.children) {
      const inner = child.inner;
      if (!inner || inner.children.length < 3) continue;
      const innerGap = median(visibleGaps(inner.children));
      if (innerGap >= rules.minInnerGap && innerGap >= sectionGap * rules.innerShare) {
        findings.push({
          id: "group-spacing", level: "slop", where: inner.where,
          message: `Blocks inside this section are ${Math.round(innerGap)}px apart, about the same as the ${sectionGap}px between sections`,
          rect: inner.rect,
        });
        break;
      }
    }
  }
  return findings;
}

// Runs inside the page. Collects every element whose visible children are stacked top to bottom.
/* c8 ignore start */
function stacks() {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && !/absolute|fixed/.test(s.position) && (s.cssFloat || "none") === "none";
  };
  const pathOf = (el) => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && parts.length < 3; n = n.parentElement) {
      let part = n.tagName.toLowerCase();
      if (n.id) { parts.unshift(`${part}#${n.id}`); break; }
      const cls = typeof n.className === "string" ? n.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".") : "";
      if (cls) part += `.${cls}`;
      parts.unshift(part);
    }
    return parts.join(" > ");
  };
  const box = (el) => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    return { top: r.top + scrollY, bottom: r.bottom + scrollY, h: r.height, w: r.width, pt: parseFloat(s.paddingTop) || 0, pb: parseFloat(s.paddingBottom) || 0 };
  };
  const found = [];
  for (const el of document.body.querySelectorAll("*")) {
    if (el.matches("script, style, svg, svg *, p, li, a, button, span, h1, h2, h3, h4, h5, h6, label, table *") || !visible(el)) continue;
    const kids = [...el.children].filter(visible);
    if (kids.length < 3) continue;
    const boxes = kids.map(box);
    const stacked = boxes.every((b, i) => i === 0 || b.top >= boxes[i - 1].bottom - 1);
    if (!stacked) continue;
    const r = el.getBoundingClientRect();
    found.push({ el, kids, item: { where: pathOf(el), rect: { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) }, children: boxes } });
  }
  // Link each child to the shallowest stack inside it, so a section's own spacing can be compared.
  for (const f of found) {
    f.item.children.forEach((child, i) => {
      const host = f.kids[i];
      const inside = found.find((g) => g !== f && (g.el === host || host.contains(g.el)));
      if (inside) child.inner = { where: inside.item.where, rect: inside.item.rect, children: inside.item.children };
    });
  }
  return found.map((f) => f.item);
}
/* c8 ignore stop */

// Runs inside the page. Must stay self-contained: it is serialized and sent to the browser.
/* c8 ignore start */
function audit({ vw, perKind }) {
  const findings = [];
  const counts = {};
  const rectOf = (el) => {
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) };
  };
  const pathOf = (el) => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && parts.length < 3; n = n.parentElement) {
      let part = n.tagName.toLowerCase();
      if (n.id) { parts.unshift(`${part}#${n.id}`); break; }
      const cls = typeof n.className === "string" ? n.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".") : "";
      if (cls) part += `.${cls}`;
      parts.unshift(part);
    }
    return parts.join(" > ");
  };
  const add = (id, level, message, el, extra = {}) => {
    counts[id] = (counts[id] || 0) + 1;
    if (counts[id] > perKind) return;
    findings.push({ id, level, message, where: el ? pathOf(el) : "page", rect: el ? rectOf(el) : null, ...extra });
  };
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05;
  };

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const colorCache = new Map();
  const parse = (value) => {
    if (colorCache.has(value)) return colorCache.get(value);
    let out = null;
    const m = /^rgba?\(([^)]+)\)$/.exec(value);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      if (p.length >= 3 && !p.some(Number.isNaN)) out = [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
    }
    if (!out && value && value !== "none") {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "rgba(0,0,0,0)";
      ctx.fillStyle = value;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      out = [d[0], d[1], d[2], d[3] / 255];
    }
    colorCache.set(value, out);
    return out;
  };
  const hex = (c) => "#" + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const chroma = (c) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a, b) => {
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  // The solid color behind an element, or the reason it cannot be known from styles alone.
  const backdrop = (el) => {
    const layers = [];
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== "none") return { unknown: /gradient/.test(s.backgroundImage) ? "a gradient" : "an image" };
      const c = parse(s.backgroundColor);
      if (c && c[3] > 0.003) {
        layers.push(c);
        if (c[3] >= 0.995) break;
      }
    }
    let base = [255, 255, 255];
    if (layers.length && layers[layers.length - 1][3] >= 0.995) base = layers.pop().slice(0, 3);
    for (let i = layers.length - 1; i >= 0; i--) {
      const [r, g, b, a] = layers[i];
      base = [r * a + base[0] * (1 - a), g * a + base[1] * (1 - a), b * a + base[2] * (1 - a)];
    }
    return { color: base };
  };
  const opacityOf = (el) => {
    let o = 1;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= Number(getComputedStyle(n).opacity);
    return o;
  };

  // ---- Text: contrast, size, case, families ----
  const sizes = new Map(), families = new Map(), textColors = new Map();
  const contrastGroups = new Map();
  let unknownBackdrop = 0, firstUnknown = null;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.nodeValue.trim()) continue;
    const el = node.parentElement;
    if (!el || seen.has(el) || el.closest("script, style, noscript, template, title, #__eyes_marks")) continue;
    seen.add(el);
    if (!visible(el)) continue;
    const s = getComputedStyle(el);
    const svg = el instanceof SVGElement;
    const size = parseFloat(s.fontSize);
    const weight = Number(s.fontWeight) || 400;
    const key = Math.round(size * 2) / 2;
    sizes.set(key, (sizes.get(key) || 0) + 1);
    const family = s.fontFamily.split(",")[0].replace(/["']/g, "").trim();
    families.set(family, (families.get(family) || 0) + 1);

    const clipped = (s.webkitBackgroundClip || s.backgroundClip || "").includes("text");
    if (clipped) { add("gradient-text", "slop", "Text filled with a gradient", el); continue; }
    if (size < 12) add("tiny-text", "slop", `Text at ${key}px`, el);
    if (weight >= 800 && size >= 18) add("heavy-weight", "slop", `Weight ${weight} at ${key}px`, el);
    const spacing = parseFloat(s.letterSpacing);
    if (s.textTransform === "uppercase" && spacing / size > 0.08) add("caps-tracked", "slop", `Uppercase label tracked at ${(spacing / size).toFixed(2)}em`, el);

    const fg = parse(svg ? s.fill : s.color);
    if (!fg) continue;
    const back = backdrop(svg ? el.closest("svg") || el : el);
    if (back.unknown) { unknownBackdrop++; firstUnknown = firstUnknown || el; continue; }
    const alpha = fg[3] * opacityOf(el);
    const shown = [0, 1, 2].map((i) => fg[i] * alpha + back.color[i] * (1 - alpha));
    textColors.set(hex(shown), (textColors.get(hex(shown)) || 0) + 1);
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const need = large ? 3 : 4.5;
    const got = ratio(shown, back.color);
    if (got < need - 0.005) {
      const k = `${hex(shown)} on ${hex(back.color)}${large ? " large" : ""}`;
      const g = contrastGroups.get(k) || { el, count: 0, got, need };
      g.count++;
      contrastGroups.set(k, g);
    }
  }
  for (const [k, g] of [...contrastGroups].sort((a, b) => a[1].got - b[1].got)) {
    add("contrast", "broken", `Contrast ${g.got.toFixed(2)}:1, needs ${g.need}:1. Text ${k}${g.count > 1 ? `, ${g.count} elements` : ""}`, g.el, { ratio: Number(g.got.toFixed(2)) });
  }
  if (unknownBackdrop) add("contrast-unknown", "note", `${unknownBackdrop} text elements sit on an image or gradient, so their contrast was not measured`, firstUnknown);
  if (sizes.size > 8) add("type-sizes", "slop", `${sizes.size} font sizes on one screen: ${[...sizes.keys()].sort((a, b) => a - b).join(", ")}px`, null);
  if (families.size > 3) add("type-families", "slop", `${families.size} font families: ${[...families.keys()].join(", ")}`, null);
  if (textColors.size > 8) add("text-colors", "slop", `${textColors.size} different text colors on one screen`, null);

  // ---- Every element: surfaces, spacing, motion, targets ----
  const offGrid = new Map(), radii = new Set();
  let offGridFirst = null, transitionAll = 0, transitionFirst = null, gradients = 0, gradientFirst = null;
  const all = [...document.body.querySelectorAll("*")].slice(0, 6000);
  for (const el of all) {
    if (el.closest("#__eyes_marks") || !visible(el)) continue;
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();

    if (/gradient/.test(s.backgroundImage) && r.width * r.height > 4000 && !(s.webkitBackgroundClip || "").includes("text")) {
      const stops = (s.backgroundImage.match(/rgba?\([^)]+\)/g) || []).map(parse).filter(Boolean);
      if (stops.some((c) => chroma(c) > 60 && c[3] > 0.15)) { gradients++; gradientFirst = gradientFirst || el; }
    }
    for (const shadow of s.boxShadow === "none" ? [] : s.boxShadow.split(/,(?![^(]*\))/)) {
      const color = parse((shadow.match(/rgba?\([^)]+\)/) || [""])[0]);
      const nums = shadow.replace(/rgba?\([^)]+\)/, "").match(/-?[\d.]+px/g) || [];
      const blur = parseFloat(nums[2] || "0");
      if (color && chroma(color) > 60 && color[3] > 0.2 && blur >= 12 && !/inset/.test(shadow)) { add("glow", "slop", `Colored glow, ${Math.round(blur)}px blur`, el); break; }
    }
    for (const prop of ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "rowGap", "columnGap", "marginTop", "marginBottom"]) {
      const v = Math.round(parseFloat(s[prop]) * 2) / 2;
      if (v > 2 && v % 4 !== 0 && v < 200) { offGrid.set(v, (offGrid.get(v) || 0) + 1); offGridFirst = offGridFirst || el; }
    }
    const radius = parseFloat(s.borderTopLeftRadius);
    if (radius > 0 && radius < 500) radii.add(Math.round(radius));
    if (s.transitionProperty === "all" && s.transitionDuration.split(",").some((d) => parseFloat(d) > 0)) { transitionAll++; transitionFirst = transitionFirst || el; }

    const interactive = el.matches("a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=link], summary");
    const offCanvas = r.bottom + scrollY <= 0 || r.right + scrollX <= 0; // parked off screen until focused, like a skip link
    if (interactive && !offCanvas) {
      const inline = el.matches("a") && el.closest("p, li, td, span, label") && s.display.startsWith("inline");
      const small = Math.min(r.width, r.height);
      if (!inline && small < 24) add("tap-target", "broken", `Target is ${Math.round(r.width)} by ${Math.round(r.height)}px`, el);
      else if (!inline && vw < 768 && small < 44) add("tap-target", "slop", `Touch target is ${Math.round(r.width)} by ${Math.round(r.height)}px`, el);

      if (el.matches("a, button, [role=button], [role=link], summary")) {
        const name = (el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent || "").trim() || [...el.querySelectorAll("img[alt]")].map((i) => i.alt).join("").trim() || (el.getAttribute("aria-labelledby") ? "labelled" : "");
        if (!name) add("no-name", "broken", "Control has no text or label", el);
      } else if (!el.matches("[type=submit], [type=button], [type=reset], [type=image]")) {
        const labelled = el.getAttribute("aria-label") || el.getAttribute("aria-labelledby") || el.closest("label") || (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`));
        if (!labelled) add("no-label", "broken", "Form field has no label", el);
      }
    }
    if (el.matches("a, button, h1, h2, h3, h4, label, th, [role=button], nav *") && el.children.length === 0 || el.matches("a, button")) {
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join("");
      if (/(?![\u00A9\u00AE\u2122])\p{Extended_Pictographic}/u.test(own)) add("emoji-ui", "slop", `Emoji in interface text: "${own.trim().slice(0, 30)}"`, el);
    }
    if (r.right > vw + 1 && s.position !== "fixed" && r.width < vw * 3) {
      let clipped = false;
      for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
        if (/(hidden|clip|auto|scroll)/.test(getComputedStyle(p).overflowX)) { clipped = true; break; }
      }
      if (!clipped && document.documentElement.scrollWidth > vw + 1) add("overflow-element", "broken", `Runs ${Math.round(r.right - vw)}px past the right edge`, el);
    }
  }
  if (gradients) add("gradient-surface", "slop", `${gradients} surfaces filled with a colored gradient`, gradientFirst);
  if (offGrid.size) {
    const total = [...offGrid.values()].reduce((a, b) => a + b, 0);
    const top = [...offGrid].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([v, n]) => `${v}px x${n}`).join(", ");
    if (total >= 4) add("off-grid", "slop", `${total} spacing values off the 4px grid: ${top}`, offGridFirst);
  }
  if (radii.size > 6) add("radii", "slop", `${radii.size} different corner radii: ${[...radii].sort((a, b) => a - b).join(", ")}px`, null);
  if (transitionAll) add("transition-all", "slop", `${transitionAll} elements transition every property`, transitionFirst);

  for (const anim of document.getAnimations ? document.getAnimations() : []) {
    const timing = anim.effect && anim.effect.getComputedTiming ? anim.effect.getComputedTiming() : null;
    const target = anim.effect && anim.effect.target;
    if (timing && timing.iterations === Infinity && target && visible(target)) add("loop", "slop", "Animation loops forever", target);
  }

  // ---- Images, page structure ----
  for (const img of document.images) {
    if (!visible(img) && img.complete && img.naturalWidth > 0) continue;
    if (!img.hasAttribute("alt")) add("img-alt", "broken", "Image has no alt attribute", img);
    if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) add("img-broken", "broken", `Image did not load: ${img.getAttribute("src").slice(0, 60)}`, img);
    const shown = img.getBoundingClientRect().width;
    if (shown > 40 && img.naturalWidth > shown * devicePixelRatio * 2.5) add("img-oversized", "slop", `Image is ${img.naturalWidth}px wide, shown at ${Math.round(shown)}px`, img);
  }
  if (document.documentElement.scrollWidth > vw + 1) add("overflow-page", "broken", `Page is ${document.documentElement.scrollWidth}px wide in a ${vw}px viewport, so it scrolls sideways`, null);
  if (!document.documentElement.getAttribute("lang")) add("lang", "broken", "No lang attribute on <html>", null);
  const heads = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter(visible).map((h) => Number(h.tagName[1]));
  const h1s = heads.filter((h) => h === 1).length;
  if (h1s !== 1) add("headings", "slop", h1s ? `${h1s} h1 headings` : "No h1 heading", null);
  else if (heads.some((h, i) => i > 0 && h > heads[i - 1] + 1)) add("headings", "slop", "Heading levels are skipped", null);

  const cls = Math.round((window.__eyesCLS || 0) * 1000) / 1000;
  if (cls > 0.1) add("layout-shift", "broken", `Layout shifted while loading (CLS ${cls}, good is 0.1 or less)`, null);

  const dropped = Object.entries(counts).filter(([, n]) => n > perKind).map(([id, n]) => ({ id, more: n - perKind }));
  return {
    findings, dropped,
    metrics: {
      elements: all.length, fontSizes: [...sizes.keys()].sort((a, b) => a - b), fontFamilies: [...families.keys()],
      textColors: textColors.size, radii: [...radii].sort((a, b) => a - b), cls,
      pageWidth: document.documentElement.scrollWidth, pageHeight: document.documentElement.scrollHeight,
    },
  };
}

function drawMarks(marks) {
  const layer = document.createElement("div");
  layer.id = "__eyes_marks";
  layer.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none;font:700 12px/1 system-ui,sans-serif";
  const used = new Map();
  for (const m of marks) {
    const color = m.level === "broken" ? "#e0301e" : m.level === "slop" ? "#c77700" : "#3b6fd4";
    const box = document.createElement("div");
    box.style.cssText = `position:absolute;left:${m.rect.x - 2}px;top:${m.rect.y - 2}px;width:${m.rect.w + 4}px;height:${m.rect.h + 4}px;border:2px solid ${color};border-radius:4px;box-sizing:border-box`;
    const tag = document.createElement("div");
    tag.textContent = String(m.n);
    const spot = `${m.rect.x},${m.rect.y}`;
    const shift = (used.get(spot) || 0) * 24; // several findings on one element: tags sit side by side
    used.set(spot, (used.get(spot) || 0) + 1);
    tag.style.cssText = `position:absolute;left:${Math.max(0, m.rect.x - 2) + shift}px;top:${Math.max(0, m.rect.y - 20)}px;min-width:18px;height:18px;padding:0 4px;display:flex;align-items:center;justify-content:center;background:${color};color:#fff;border-radius:4px;box-sizing:border-box`;
    layer.append(box, tag);
  }
  document.documentElement.appendChild(layer);
}

function focusPrepare() {
  const snap = (el) => {
    const s = getComputedStyle(el);
    return [s.outlineStyle, s.outlineWidth, s.outlineColor, s.boxShadow, s.borderTopColor, s.borderBottomColor, s.backgroundColor, s.color, s.textDecorationLine].join("|");
  };
  window.__eyesSnap = snap;
  window.__eyesBefore = new Map();
  for (const el of document.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex]")) window.__eyesBefore.set(el, snap(el));
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

function focusCheck() {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return { end: true };
  if (el.__eyesVisited) return { end: true };
  el.__eyesVisited = true;
  const s = getComputedStyle(el);
  const outline = s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
  const before = window.__eyesBefore.get(el);
  const changed = before !== undefined && before !== window.__eyesSnap(el);
  const r = el.getBoundingClientRect();
  const parts = [];
  for (let n = el; n && n.nodeType === 1 && parts.length < 3; n = n.parentElement) {
    let part = n.tagName.toLowerCase();
    if (n.id) { parts.unshift(`${part}#${n.id}`); break; }
    const cls = typeof n.className === "string" ? n.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".") : "";
    parts.unshift(cls ? `${part}.${cls}` : part);
  }
  return { ok: outline || changed, where: parts.join(" > "), rect: { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) } };
}
/* c8 ignore stop */

const ORDER = { broken: 0, slop: 1, note: 2 };

// Sorts, numbers and summarizes one viewport's findings. Pure, so it can be tested without a browser.
export function summarize(width, raw, { strict = false } = {}) {
  const findings = [...raw.findings].sort((a, b) => ORDER[a.level] - ORDER[b.level] || (a.rect ? a.rect.y : 1e9) - (b.rect ? b.rect.y : 1e9));
  findings.forEach((f, i) => { f.n = i + 1; f.fix = HINTS[f.id] || ""; });
  const count = (level) => findings.filter((f) => f.level === level).length;
  const broken = count("broken"), slop = count("slop");
  return { width, pass: broken === 0 && (!strict || slop === 0), broken, slop, notes: count("note"), findings, dropped: raw.dropped || [], metrics: raw.metrics || {} };
}

export function toMarkdown(report) {
  const lines = [`# Eyes report`, "", `Target: ${report.target}`, `Scheme: ${report.scheme}`, ""];
  lines.push("Open the screenshots with your image viewer or image-reading tool. Each `.marked.png` shows the page with a numbered box on every finding below; red is broken, amber is slop, blue is a note.", "");
  for (const v of report.viewports) {
    lines.push(`## ${v.width}px wide: ${v.pass ? "pass" : "fail"} (${v.broken} broken, ${v.slop} slop, ${v.notes} ${v.notes === 1 ? "note" : "notes"})`, "");
    lines.push(`- As rendered: \`${v.screenshot}\``, `- With marks: \`${v.marked}\``, "");
    if (!v.findings.length) { lines.push("Nothing found at this width.", ""); continue; }
    lines.push("| # | Level | Finding | Where | Fix |", "|---|---|---|---|---|");
    for (const f of v.findings) lines.push(`| ${f.n} | ${f.level} | ${f.message.replace(/\|/g, "/")} | \`${f.where}\` | ${f.fix} |`);
    for (const d of v.dropped) lines.push("", `Plus ${d.more} more \`${d.id}\` findings not listed.`);
    lines.push("", `Measured: ${v.metrics.fontSizes?.length ?? 0} font sizes, ${v.metrics.fontFamilies?.length ?? 0} families, ${v.metrics.textColors ?? 0} text colors, ${v.metrics.radii?.length ?? 0} radii, layout shift ${v.metrics.cls ?? 0}.`, "");
  }
  lines.push("## What this did not check", "", "Contrast of text over images and gradients, states that need interaction (hover, open menus, form errors), screen reader output, and whether the design is good. Look at the screenshots for those.", "");
  return lines.join("\n");
}

function loadPlaywright() {
  for (const base of [process.cwd(), path.resolve(".")]) {
    try {
      return createRequire(path.join(base, "package.json"))("playwright");
    } catch {}
  }
  console.error("eyes: Playwright is not installed here. Run: npm install -D playwright && npx playwright install chromium");
  process.exit(2);
}

async function main(argv) {
  if (!argv.length || argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    process.exit(argv.length ? 0 : 2);
  }
  const valued = ["--out", "--widths", "--max-marks"];
  const opt = (name, fallback) => {
    const i = argv.indexOf(name);
    return i > -1 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
  };
  const target = argv.find((a, i) => !a.startsWith("--") && !valued.includes(argv[i - 1]));
  const url = !target ? null : /^https?:\/\//.test(target) ? target : fs.existsSync(target) ? pathToFileURL(path.resolve(target)).href : null;
  if (!url) {
    console.error(`eyes: ${target ? `"${target}" is not a URL or a file on disk` : "missing <url-or-file>"}\n\n${USAGE}`);
    process.exit(2);
  }
  const out = path.resolve(opt("--out", "eyes"));
  const widths = opt("--widths", "390,768,1440").split(",").map(Number).filter((n) => n >= 240 && n <= 3840);
  const maxMarks = Number(opt("--max-marks", "30")) || 30;
  const scheme = argv.includes("--dark") ? "dark" : "light";
  const strict = argv.includes("--strict");
  if (!widths.length) {
    console.error("eyes: --widths needs numbers between 240 and 3840");
    process.exit(2);
  }

  const { chromium } = loadPlaywright();
  const chrome = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && fs.existsSync(p));
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(chrome ? { executablePath: chrome } : {});
  const report = { target: url, scheme, strict, viewports: [] };
  try {
    for (const width of widths) {
      const page = await browser.newPage({ viewport: { width, height: width < 768 ? 844 : 900 }, colorScheme: scheme, deviceScaleFactor: 1 });
      const problems = [];
      page.on("pageerror", (err) => problems.push(`Script error: ${String(err.message).slice(0, 120)}`));
      page.on("console", (msg) => { if (msg.type() === "error") problems.push(`Console error: ${msg.text().slice(0, 120)}`); });
      page.on("requestfailed", (req) => problems.push(`Request failed: ${req.url().slice(0, 100)}`));
      page.on("response", (res) => { if (res.status() >= 400) problems.push(`HTTP ${res.status()}: ${res.url().slice(0, 100)}`); });
      await page.addInitScript(() => {
        window.__eyesCLS = 0;
        try {
          new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__eyesCLS += e.value; }).observe({ type: "layout-shift", buffered: true });
        } catch {}
      });
      await page.goto(url, { waitUntil: "networkidle", timeout: 45000 }).catch(() => page.waitForLoadState("load").catch(() => {}));
      await page.waitForTimeout(500);

      const plain = path.join(out, `${width}.png`);
      const marked = path.join(out, `${width}.marked.png`);
      await page.screenshot({ path: plain, fullPage: true });

      const raw = await page.evaluate(audit, { vw: width, perKind: 8 });
      raw.findings.push(...rhythm(await page.evaluate(stacks)));
      for (const p of [...new Set(problems)].slice(0, 8)) raw.findings.push({ id: "page-error", level: "broken", message: p, where: "page", rect: null });

      if (!argv.includes("--no-focus") && width === Math.max(...widths)) {
        await page.evaluate(focusPrepare);
        let missing = 0;
        for (let i = 0; i < 40; i++) {
          await page.keyboard.press("Tab");
          await page.waitForTimeout(40);
          const f = await page.evaluate(focusCheck);
          if (f.end) break;
          if (!f.ok && ++missing <= 8) raw.findings.push({ id: "no-focus-ring", level: "broken", message: "Keyboard focus is not visible on this control", where: f.where, rect: f.rect });
        }
        if (missing > 8) raw.dropped.push({ id: "no-focus-ring", more: missing - 8 });
        await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
      }

      const summary = summarize(width, raw, { strict });
      const marks = summary.findings.filter((f) => f.rect && f.rect.w > 0 && f.rect.h > 0).slice(0, maxMarks);
      await page.evaluate(drawMarks, marks);
      await page.screenshot({ path: marked, fullPage: true });
      await page.close();
      report.viewports.push({ ...summary, screenshot: plain, marked });
    }
  } finally {
    await browser.close();
  }

  report.pass = report.viewports.every((v) => v.pass);
  fs.writeFileSync(path.join(out, "report.json"), JSON.stringify(report, null, 2));
  fs.writeFileSync(path.join(out, "report.md"), toMarkdown(report));

  if (argv.includes("--json")) console.log(JSON.stringify(report, null, 2));
  else {
    console.log(`eyes: ${url}\n`);
    for (const v of report.viewports) {
      console.log(`${(v.pass ? "PASS" : "FAIL").padEnd(5)} ${String(v.width).padStart(4)}px  ${v.broken} broken, ${v.slop} slop, ${v.notes} ${v.notes === 1 ? "note" : "notes"}`);
      for (const f of v.findings.slice(0, 12)) console.log(`  ${String(f.n).padStart(2)} ${f.level.padEnd(6)} ${f.message.slice(0, 96)}`);
      if (v.findings.length > 12) console.log(`     and ${v.findings.length - 12} more in report.md`);
    }
    console.log(`\nScreenshots, report.md and report.json are in ${out}`);
    console.log(`Open the .marked.png files to see where each numbered finding is.`);
  }
  process.exit(report.pass ? 0 : 1);
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) await main(process.argv.slice(2));
