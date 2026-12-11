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

  usage: eyes <url-or-file> [--out eyes] [--widths 390,768,1024,1440] [--dark] [--strict]
                            [--states] [--stress] [--no-designer] [--max-marks 30] [--no-focus] [--json]

  --out DIR       folder for screenshots, report.md and report.json (default: eyes)
  --widths LIST   viewport widths in px (default: 390,768,1024,1440)
  --states        press, hover, focus and disable each control and save a contact sheet
  --stress        rerun the layout with long text, huge numbers, empty lists and right to left
  --no-designer   skip the squint, value and outline views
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
  "no-focal-point": "Decide the one thing a visitor should see first and give it clearly more size, weight or contrast than anything near it",
  "weak-hierarchy": "Two things pull the eye equally. Make one the lead and step the other down in size, weight or color",
  "accent-word": "Set the whole heading in one color and style. Let the words carry the emphasis",
  "eyebrows": "Drop the small label above each heading unless it says something the heading does not",
  "edge-drift": "Line these left edges up on one value from the spacing scale",
  "stress-overflow": "Let this element wrap or shrink: set min-width: 0 on flex and grid children, and allow long words to break",
  "stress-clipped": "Text is cut off when it gets longer. Let it wrap, or truncate on purpose with an ellipsis and the full text in a title",
  "no-press-feedback": "Give the pressed state its own look: a darker surface or scale(0.97) for about 100ms",
  "menu-origin": "Set transform-origin to the side the menu opens from, so it grows out of its trigger",
};

// ---- Visual hierarchy ----
// What pulls the eye first above the fold, scored the way a designer squints at a page:
// bigger, bolder, higher-contrast text and larger, more colorful areas weigh more.
export const LOOK = { leadShare: 0.9, minLead: 1.5, top: 5 };

// A designer squints: blur the page and see which shapes still stand out. When eyes has the
// blurred screenshot, each item's pull is measured from its pixels (contrast with the page,
// squared so strong contrast counts far more than a large faint area, times the square root
// of its size). Without pixels it falls back to an estimate from size, weight and contrast.
export function weigh(item, { vw, vh }) {
  if (typeof item.pull === "number") return item.pull;
  if (item.kind === "text") return (item.size / 16) ** 2 * (item.weight / 400) * Math.sqrt(Math.min(21, item.contrast) / 21);
  const share = (item.rect.w * item.rect.h) / (vw * vh);
  if (item.kind === "image") return share * 30;
  return share * 30 * (1 + (2 * (item.chroma || 0)) / 255) * Math.sqrt(Math.min(21, item.contrast || 1) / 21);
}

export function hierarchy(items, { vw, vh }, rules = LOOK) {
  const ranked = items
    .filter((i) => i.rect.y < vh && i.rect.y + i.rect.h > 0 && i.rect.w > 0 && i.rect.h > 0)
    .map((i) => ({ ...i, score: Math.round(weigh(i, { vw, vh }) * 100) / 100 }))
    .sort((a, b) => b.score - a.score)
    .filter((i, n, all) => !all.slice(0, n).some((k) => i.rect.x >= k.rect.x - 2 && i.rect.y >= k.rect.y - 2 && i.rect.x + i.rect.w <= k.rect.x + k.rect.w + 2 && i.rect.y + i.rect.h <= k.rect.y + k.rect.h + 2))
    .slice(0, rules.top)
    .map((i, n) => ({ rank: n + 1, ...i }));
  const findings = [];
  const [lead, next] = ranked;
  const name = (i) => (i.kind === "text" ? `"${(i.text || "").slice(0, 32)}"` : i.kind === "image" ? "an image" : "a filled block");
  if (!lead || lead.score < rules.minLead) {
    findings.push({ id: "no-focal-point", level: "slop", where: lead ? lead.where : "page", rect: lead ? lead.rect : null,
      message: lead ? `Nothing above the fold leads. Blurred, the strongest thing is ${name(lead)}, and it barely stands out` : "Nothing above the fold to look at" });
  } else if (next && next.score >= lead.score * rules.leadShare) {
    const equal = ranked.filter((i) => i.score >= lead.score * rules.leadShare);
    findings.push({ id: "weak-hierarchy", level: "slop", where: lead.where,
      rect: { x: Math.min(...equal.map((i) => i.rect.x)), y: Math.min(...equal.map((i) => i.rect.y)), w: Math.max(...equal.map((i) => i.rect.x + i.rect.w)) - Math.min(...equal.map((i) => i.rect.x)), h: Math.max(...equal.map((i) => i.rect.y + i.rect.h)) - Math.min(...equal.map((i) => i.rect.y)) },
      message: `${equal.length} things pull the eye about equally above the fold: ${equal.slice(0, 3).map(name).join(", ")}` });
  }
  return { ranked, findings };
}

// Left edges that almost line up: off by 1 to 6px, each used at least twice.
export function edgeDrift(edges, { near = 6, minUses = 2 } = {}) {
  const counts = new Map();
  for (const e of edges) counts.set(e.x, [...(counts.get(e.x) || []), e]);
  const used = [...counts].filter(([, list]) => list.length >= minUses).sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < used.length; i++) {
    const [a, la] = used[i - 1], [b, lb] = used[i];
    if (b - a >= 1 && b - a <= near) {
      const odd = la.length <= lb.length ? la : lb;
      return [{ id: "edge-drift", level: "slop", where: odd[0].where, rect: odd[0].rect,
        message: `Content edges at ${a}px (${la.length}) and ${b}px (${lb.length}) almost line up, ${b - a}px apart` }];
    }
  }
  return [];
}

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
    // Lists hold peers, so even spacing between their items is right. Only sections are judged.
    if (el.matches("script, style, svg, svg *, p, li, a, button, span, h1, h2, h3, h4, h5, h6, label, ul, ol, dl, table, table *") || !visible(el)) continue;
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

// Runs inside the page. Gathers what a designer weighs by eye: what pulls attention,
// where content edges sit, and two type habits of generated pages.
/* c8 ignore start */
function designerLook({ vw }) {
  const findings = [];
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  const parse = (value) => {
    if (!value || value === "none" || value === "transparent") return null;
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = "rgba(0,0,0,0)"; cx.fillStyle = value; cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    return d[3] ? [d[0], d[1], d[2], d[3] / 255] : null;
  };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const behind = (el) => {
    for (let n = el.parentElement; n && n.nodeType === 1; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c && c[3] > 0.5) return c;
    }
    return parse(getComputedStyle(document.body).backgroundColor) || [255, 255, 255, 1];
  };
  const chroma = (c) => Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
  const shown = (el) => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width >= 1 && r.height >= 1 && s.visibility !== "hidden" && s.display !== "none" && Number(s.opacity) > 0.05; };
  const pathOf = (el) => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && parts.length < 3; n = n.parentElement) {
      let part = n.tagName.toLowerCase();
      if (n.id) { parts.unshift(`${part}#${n.id}`); break; }
      const cls = typeof n.className === "string" ? n.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".") : "";
      parts.unshift(cls ? `${part}.${cls}` : part);
    }
    return parts.join(" > ");
  };
  const rectOf = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) }; };
  const items = [], edges = [];
  for (const el of [...document.body.querySelectorAll("*")].slice(0, 6000)) {
    if (el.closest("script, style, noscript, template, #__eyes_marks") || !shown(el)) continue;
    const s = getComputedStyle(el);
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join(" ").replace(/\s+/g, " ").trim();
    if (own.length > 1) {
      const fg = parse(s.color);
      const range = document.createRange();
      range.selectNodeContents(el);
      const tr = range.getBoundingClientRect();
      const trect = tr.width ? { x: Math.round(tr.left + scrollX), y: Math.round(tr.top + scrollY), w: Math.round(tr.width), h: Math.round(tr.height) } : rectOf(el);
      if (fg) items.push({ kind: "text", text: own, where: pathOf(el), rect: trect, size: Math.round(parseFloat(s.fontSize)), weight: Number(s.fontWeight) || 400, contrast: Math.round(ratio(fg, behind(el)) * 100) / 100 });
    }
    const r = el.getBoundingClientRect();
    if (el.matches("img, svg, video, canvas, picture") && r.width * r.height > 4000 && !el.closest("svg svg")) items.push({ kind: "image", where: pathOf(el), rect: rectOf(el) });
    else if (/gradient|url\(/.test(s.backgroundImage) && r.width * r.height > 20000) items.push({ kind: "image", where: pathOf(el), rect: rectOf(el) });
    else {
      const bg = parse(s.backgroundColor);
      if (bg && bg[3] > 0.9 && r.width * r.height > 2000 && r.width < vw * 0.95) {
        const back = behind(el);
        const c = ratio(bg, back);
        if (c > 1.6) items.push({ kind: "surface", where: pathOf(el), rect: rectOf(el), chroma: chroma(bg), contrast: Math.round(c * 100) / 100 });
      }
    }
    if (el.matches("h1, h2, h3, h4, p, ul, ol, form, table, img, figure, blockquote, label") && r.width < vw - 2 && r.left > 2 && r.left < vw / 2) {
      const pad = parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth) || 0;
      edges.push({ x: Math.round(r.left + scrollX + (el.matches("ul, ol") ? 0 : pad)), where: pathOf(el), rect: rectOf(el) });
    }
  }

  // A heading with one word in another color, style or face.
  const heads = [...document.querySelectorAll("h1, h2")].filter(shown);
  for (const h of heads) {
    const hs = getComputedStyle(h);
    const total = h.textContent.trim().length;
    for (const child of h.querySelectorAll("span, em, i, strong, b, mark, u")) {
      const cs = getComputedStyle(child);
      const len = child.textContent.trim().length;
      if (!len || len > total * 0.6 || child.closest("a") || child.getAttribute("aria-hidden") === "true") continue;
      const differs = cs.color !== hs.color || cs.fontStyle !== hs.fontStyle || cs.fontFamily !== hs.fontFamily || /text/.test(cs.webkitBackgroundClip || cs.backgroundClip || "") || (cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== hs.backgroundColor);
      if (differs) { findings.push({ id: "accent-word", level: "slop", message: `"${child.textContent.trim().slice(0, 30)}" is set apart from the rest of the heading`, where: pathOf(child), rect: rectOf(child) }); break; }
    }
  }
  // A small label sitting just above most headings.
  const titled = [...document.querySelectorAll("h1, h2, h3")].filter(shown);
  const brows = titled.filter((h) => {
    let prev = h.previousElementSibling;
    while (prev && !shown(prev)) prev = prev.previousElementSibling;
    if (!prev || prev.children.length > 1) return false;
    const text = prev.textContent.trim();
    const ps = parseFloat(getComputedStyle(prev).fontSize), hsz = parseFloat(getComputedStyle(h).fontSize);
    const gap = h.getBoundingClientRect().top - prev.getBoundingClientRect().bottom;
    return text.length > 0 && text.length <= 40 && ps <= 14 && ps <= hsz * 0.6 && gap < 24 && prev.getBoundingClientRect().height < 40;
  });
  if (titled.length >= 3 && brows.length / titled.length >= 0.6) findings.push({ id: "eyebrows", level: "slop", message: `${brows.length} of ${titled.length} headings have a small label sitting above them`, where: pathOf(brows[0]), rect: rectOf(brows[0]) });

  // Popups that grow from their center instead of from their trigger.
  for (const m of document.querySelectorAll("[role=menu], [role=listbox], [popover], .dropdown-menu, .menu, .popover, [data-radix-popper-content-wrapper] > *")) {
    if (m.closest("dialog, [role=dialog]")) continue;
    const ms = getComputedStyle(m);
    const moves = /transform|scale|all/.test(ms.transitionProperty) && ms.transitionDuration.split(",").some((d) => parseFloat(d) > 0) || ms.animationName !== "none";
    const [ox, oy] = ms.transformOrigin.split(" ").map(parseFloat);
    const r = m.getBoundingClientRect();
    const centered = r.width > 0 ? Math.abs(ox - r.width / 2) < 2 && Math.abs(oy - r.height / 2) < 2 : /50%/.test(ms.transformOrigin);
    if (moves && centered) findings.push({ id: "menu-origin", level: "slop", message: "This popup scales from its center, so it does not appear to come from what opened it", where: pathOf(m), rect: r.width ? rectOf(m) : null });
  }
  return { items, edges, findings };
}

// Runs inside the page. Measures how much each item still stands out in the blurred screenshot.
async function pullOf({ src, items }) {
  const img = new Image();
  await new Promise((ok, fail) => { img.onload = ok; img.onerror = fail; img.src = src; });
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const at = (x, y) => { const i = (y * c.width + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
  // The page color is the most common color, sampled on a coarse grid.
  const tally = new Map();
  for (let y = 0; y < c.height; y += 8) for (let x = 0; x < c.width; x += 8) {
    const k = at(x, y).map((v) => v >> 3).join(",");
    tally.set(k, (tally.get(k) || 0) + 1);
  }
  const bg = [...tally].sort((a, b) => b[1] - a[1])[0][0].split(",").map((v) => Number(v) * 8 + 4);
  return items.map((it) => {
    const x0 = Math.max(0, it.rect.x - scrollX), y0 = Math.max(0, it.rect.y - scrollY);
    const x1 = Math.min(c.width, it.rect.x - scrollX + it.rect.w), y1 = Math.min(c.height, it.rect.y - scrollY + it.rect.h);
    if (x1 <= x0 || y1 <= y0) return 0;
    const step = Math.max(1, Math.round(Math.sqrt(((x1 - x0) * (y1 - y0)) / 4000)));
    let sum = 0, n = 0;
    for (let y = y0; y < y1; y += step) for (let x = x0; x < x1; x += step) {
      const p = at(x, y);
      const d = Math.hypot(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]) / 441.7;
      sum += d * d; n++;
    }
    return Math.round((sum / n) * Math.sqrt((x1 - x0) * (y1 - y0)) * 100) / 100;
  });
}

// Runs inside the page. Lengthens text and numbers the way real content does, then measures.
function stressText() {
  const long = " Konfigurationsübersicht Internationalisation";
  for (const el of document.body.querySelectorAll("h1, h2, h3, h4, button, a, label, th, td, dt, dd, li, figcaption, [class*=badge], [class*=tag], [class*=chip]")) {
    for (const n of [...el.childNodes].filter((x) => x.nodeType === 3 && x.nodeValue.trim())) {
      n.nodeValue = /\d/.test(n.nodeValue) ? n.nodeValue.replace(/\d[\d,.]*/g, "1,234,567,890.55") : n.nodeValue.trimEnd() + long;
    }
  }
}
function stressEmpty() {
  for (const list of document.body.querySelectorAll("ul, ol, tbody")) if (!list.closest("nav, header, footer")) list.replaceChildren();
}
function stressMeasure({ vw, label, base }) {
  const out = [];
  const pathOf = (el) => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && parts.length < 3; n = n.parentElement) {
      let part = n.tagName.toLowerCase();
      if (n.id) { parts.unshift(`${part}#${n.id}`); break; }
      const cls = typeof n.className === "string" ? n.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".") : "";
      parts.unshift(cls ? `${part}.${cls}` : part);
    }
    return parts.join(" > ");
  };
  if (base <= vw + 1 && document.documentElement.scrollWidth > vw + 1) out.push({ id: "stress-overflow", level: "broken", where: "page", rect: null, message: `With ${label}, the page is ${document.documentElement.scrollWidth}px wide in a ${vw}px viewport` });
  let clipped = 0;
  for (const el of document.body.querySelectorAll("*")) {
    const s = getComputedStyle(el);
    if (!/(hidden|clip)/.test(s.overflowX) || s.textOverflow === "ellipsis" || el.scrollWidth <= el.clientWidth + 1 || el.clientWidth < 20) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) continue;
    if (++clipped <= 4) out.push({ id: "stress-clipped", level: "slop", where: pathOf(el), rect: null, message: `With ${label}, text is cut off ${el.scrollWidth - el.clientWidth}px short and nothing says so` });
  }
  for (const el of document.body.querySelectorAll("*")) {
    const r = el.getBoundingClientRect();
    if (out.filter((f) => f.id === "stress-overflow").length >= 5) break;
    if (r.right > vw + 1 && r.width < vw * 3 && getComputedStyle(el).position !== "fixed" && el.children.length === 0) {
      let inside = false;
      for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) if (/(hidden|clip|auto|scroll)/.test(getComputedStyle(p).overflowX)) { inside = true; break; }
      if (!inside && base <= vw + 1) out.push({ id: "stress-overflow", level: "broken", where: pathOf(el), rect: null, message: `With ${label}, this runs ${Math.round(r.right - vw)}px past the right edge` });
    }
  }
  return out;
}

// Runs inside the page. Snapshot of what a pressed state can change.
// Transitions are paused while reading, so the values are where the state ends, not halfway there.
function styleOf(sel) {
  const el = document.querySelector(sel);
  if (!el) return null;
  const was = el.style.transition;
  el.style.transition = "none";
  const s = getComputedStyle(el);
  const out = [s.backgroundColor, s.color, s.borderColor, s.boxShadow, s.transform, s.scale, s.translate, s.opacity, s.filter, s.outline, s.textDecorationLine, s.backgroundImage].join("|");
  el.style.transition = was;
  return out;
}
function pickControls(max) {
  const out = [];
  const seen = new Set();
  for (const el of document.body.querySelectorAll("button, a[href], [role=button], input[type=submit], input[type=button], input:not([type=hidden]), select, textarea")) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    if (r.width < 16 || r.height < 16 || s.visibility === "hidden" || r.top + scrollY < 0) continue;
    const inline = el.matches("a") && el.closest("p, li") && s.display.startsWith("inline");
    if (inline) continue;
    const key = `${el.tagName}.${el.className}`;
    if (seen.has(key)) continue;
    seen.add(key);
    el.setAttribute("data-eyes-state", String(out.length));
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && parts.length < 3; n = n.parentElement) {
      let part = n.tagName.toLowerCase();
      if (n.id) { parts.unshift(`${part}#${n.id}`); break; }
      const cls = typeof n.className === "string" ? n.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).join(".") : "";
      parts.unshift(cls ? `${part}.${cls}` : part);
    }
    out.push({ sel: `[data-eyes-state="${out.length}"]`, where: parts.join(" > "), label: (el.getAttribute("aria-label") || el.textContent || el.getAttribute("placeholder") || el.tagName).trim().slice(0, 28), field: el.matches("input, select, textarea"), canDisable: el.matches("button, input, select, textarea") });
    if (out.length >= max) break;
  }
  return out;
}
function contactSheet(rows) {
  document.body.innerHTML = "";
  document.body.style.cssText = "margin:0;padding:24px;background:#f4f4f2;font:13px/1.4 system-ui,sans-serif;color:#222";
  const grid = document.createElement("div");
  grid.style.cssText = "display:grid;grid-template-columns:180px repeat(5, minmax(0, 1fr));gap:12px 16px;align-items:center";
  for (const head of ["", "Default", "Hover", "Focus", "Pressed", "Disabled"]) {
    const h = document.createElement("div"); h.textContent = head; h.style.cssText = "font-weight:600"; grid.append(h);
  }
  for (const row of rows) {
    const name = document.createElement("div"); name.textContent = row.label + (row.flag ? `  (${row.flag})` : ""); name.style.color = row.flag ? "#b3261e" : "#222"; grid.append(name);
    for (const shot of row.shots) {
      const cell = document.createElement("div");
      cell.style.cssText = "background:#fff;border:1px solid #ddd;border-radius:6px;padding:8px;min-height:40px;display:flex;align-items:center;justify-content:center";
      if (shot) { const img = document.createElement("img"); img.src = shot; img.style.cssText = "max-width:100%;max-height:120px"; cell.append(img); }
      else { cell.textContent = "n/a"; cell.style.color = "#999"; }
      grid.append(cell);
    }
  }
  document.body.append(grid);
}

// Runs inside the page. Must stay self-contained: it is serialized and sent to the browser.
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
    lines.push(`- As rendered: \`${v.screenshot}\``, `- With marks: \`${v.marked}\``);
    for (const [label, file] of Object.entries(v.views || {})) lines.push(`- ${label}: \`${file}\``);
    lines.push("");
    if (v.hierarchy && v.hierarchy.length) {
      lines.push("What pulls the eye first above the fold, strongest first:", "");
      for (const h of v.hierarchy) lines.push(`${h.rank}. ${h.kind === "text" ? `"${(h.text || "").slice(0, 40).replace(/\|/g, "/")}" at ${h.size}px, weight ${h.weight}` : h.kind === "image" ? "Image" : "Filled block"} (\`${h.where}\`, weight ${h.score})`);
      lines.push("");
    }
    if (!v.findings.length) { lines.push("Nothing found at this width.", ""); continue; }
    lines.push("| # | Level | Finding | Where | Fix |", "|---|---|---|---|---|");
    for (const f of v.findings) lines.push(`| ${f.n} | ${f.level} | ${f.message.replace(/\|/g, "/")} | \`${f.where}\` | ${f.fix} |`);
    for (const d of v.dropped) lines.push("", `Plus ${d.more} more \`${d.id}\` findings not listed.`);
    lines.push("", `Measured: ${v.metrics.fontSizes?.length ?? 0} font sizes, ${v.metrics.fontFamilies?.length ?? 0} families, ${v.metrics.textColors ?? 0} text colors, ${v.metrics.radii?.length ?? 0} radii, layout shift ${v.metrics.cls ?? 0}.`, "");
  }
  if (report.states) lines.push("## Control states", "", `Contact sheet: \`${report.states}\`. Each row is one control in its default, hover, focus, pressed and disabled state. A row marked in red changed nothing when pressed.`, "");
  lines.push("## How to look like a designer", "", "Open the squint view first: it is the page blurred, so only mass and contrast are left. The numbered boxes rank what pulls the eye. If number 1 is not the thing a visitor should see first, the hierarchy is wrong, whatever the code says. The value view drops color, so a layout that only works in color shows up flat. The outline view draws every box, so uneven edges and stray wrappers show up.", "");
  lines.push("## What this did not check", "", "Contrast of text over images and gradients, open menus and form errors, screen reader output, and whether the design suits the brand. Look at the screenshots for those.", "");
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
  const widths = opt("--widths", "390,768,1024,1440").split(",").map(Number).filter((n) => n >= 240 && n <= 3840);
  const maxMarks = Number(opt("--max-marks", "30")) || 30;
  const scheme = argv.includes("--dark") ? "dark" : "light";
  const strict = argv.includes("--strict");
  const designer = !argv.includes("--no-designer");
  const wantStates = argv.includes("--states");
  const wantStress = argv.includes("--stress");
  if (!widths.length) {
    console.error("eyes: --widths needs numbers between 240 and 3840");
    process.exit(2);
  }

  const { chromium } = loadPlaywright();
  const chrome = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && fs.existsSync(p));
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch(chrome ? { executablePath: chrome } : {});
  const report = { target: url, scheme, strict, viewports: [], states: null };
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
      const vh = width < 768 ? 844 : 900;
      const look = await page.evaluate(designerLook, { vw: width });
      const BLUR = "body > *:not(#__eyes_rank) { filter: blur(7px) !important; }";
      await page.evaluate((css) => { window.scrollTo(0, 0); const st = document.createElement("style"); st.id = "__eyes_view"; st.textContent = css; document.head.append(st); }, BLUR);
      const blurred = await page.screenshot();
      await page.evaluate(() => document.getElementById("__eyes_view")?.remove());
      const fold = look.items.filter((i) => i.rect.y < vh && i.rect.y + i.rect.h > 0);
      const pulls = await page.evaluate(pullOf, { src: `data:image/png;base64,${blurred.toString("base64")}`, items: fold }).catch(() => null);
      if (pulls) fold.forEach((i, n) => { i.pull = pulls[n]; });
      const ranked = hierarchy(fold, { vw: width, vh });
      raw.findings.push(...look.findings, ...ranked.findings, ...edgeDrift(look.edges));
      const views = {};
      if (designer) {
        const shoot = async (name, css, marks) => {
          await page.evaluate(({ css, marks }) => {
            const st = document.createElement("style"); st.id = "__eyes_view"; st.textContent = css; document.head.append(st);
            if (marks) {
              const layer = document.createElement("div"); layer.id = "__eyes_rank";
              layer.style.cssText = "position:absolute;left:0;top:0;z-index:2147483647;pointer-events:none;font:700 14px/1 system-ui,sans-serif";
              for (const m of marks) {
                const b = document.createElement("div");
                b.style.cssText = `position:absolute;left:${m.rect.x - 3}px;top:${m.rect.y - 3}px;width:${m.rect.w + 6}px;height:${m.rect.h + 6}px;border:3px solid #6d28d9;border-radius:4px;box-sizing:border-box`;
                const t = document.createElement("div"); t.textContent = String(m.rank);
                t.style.cssText = `position:absolute;left:${Math.max(0, m.rect.x - 3)}px;top:${Math.max(0, m.rect.y - 26)}px;width:22px;height:22px;display:flex;align-items:center;justify-content:center;background:#6d28d9;color:#fff;border-radius:11px`;
                layer.append(b, t);
              }
              document.documentElement.append(layer);
            }
          }, { css, marks });
          const file = path.join(out, `${width}.${name}.png`);
          await page.screenshot({ path: file, fullPage: name === "outline" });
          await page.evaluate(() => { document.getElementById("__eyes_view")?.remove(); document.getElementById("__eyes_rank")?.remove(); });
          return file;
        };
        views["Squint, ranked by pull"] = await shoot("squint", BLUR, ranked.ranked);
        views["Value, no color"] = await shoot("value", "html { filter: grayscale(1) contrast(1.05) !important; }");
        views["Outline of every box"] = await shoot("outline", "* { outline: 1px solid rgb(214 40 80 / 0.55) !important; outline-offset: -1px !important; }");
      }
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

      if (wantStates && width === Math.max(...widths)) {
        const controls = await page.evaluate(pickControls, 10);
        const rows = [];
        for (const c of controls) {
          const loc = page.locator(c.sel).first();
          const clip = async () => {
            const box = await loc.boundingBox();
            if (!box) return null;
            const pad = 8;
            const buf = await page.screenshot({ clip: { x: Math.max(0, box.x - pad), y: Math.max(0, box.y - pad), width: box.width + pad * 2, height: box.height + pad * 2 } }).catch(() => null);
            return buf ? `data:image/png;base64,${buf.toString("base64")}` : null;
          };
          await loc.scrollIntoViewIfNeeded().catch(() => {});
          await page.mouse.move(0, 0);
          const shots = [await clip()];
          await loc.hover().catch(() => {});
          await page.waitForTimeout(250);
          shots.push(await clip());
          const hovered = await page.evaluate(styleOf, c.sel);
          const box = await loc.boundingBox();
          let flag = "";
          if (box && !c.field) {
            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            await page.mouse.down();
            await page.waitForTimeout(220);
            const pressedShot = await clip();
            const pressed = await page.evaluate(styleOf, c.sel);
            await page.mouse.move(0, 0);
            await page.mouse.up();
            if (pressed === hovered) {
              flag = "no pressed state";
              raw.findings.push({ id: "no-press-feedback", level: "slop", message: `"${c.label}" looks the same pressed as hovered`, where: c.where, rect: null });
            }
            await page.keyboard.press("Tab").catch(() => {});
            await loc.focus().catch(() => {});
            await page.waitForTimeout(150);
            shots.push(await clip(), pressedShot);
            await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
          } else {
            await page.keyboard.press("Tab").catch(() => {});
            await loc.focus().catch(() => {});
            await page.waitForTimeout(150);
            shots.push(await clip(), null);
            await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
          }
          if (c.canDisable) {
            await page.evaluate((sel) => { const el = document.querySelector(sel); el.__eyesWas = el.disabled; el.disabled = true; }, c.sel);
            shots.push(await clip());
            await page.evaluate((sel) => { const el = document.querySelector(sel); el.disabled = el.__eyesWas; }, c.sel);
          } else shots.push(null);
          rows.push({ label: c.label, flag, shots });
        }
        const sheet = await browser.newPage({ viewport: { width: 1200, height: 400 }, deviceScaleFactor: 1 });
        await sheet.setContent("<!doctype html><html><body></body></html>");
        await sheet.evaluate(contactSheet, rows);
        report.states = path.join(out, "states.png");
        await sheet.screenshot({ path: report.states, fullPage: true });
        await sheet.close();
        await page.reload({ waitUntil: "load" }).catch(() => {});
        await page.waitForTimeout(300);
      }

      if (wantStress) {
        const passes = [
          ["long", "longer text and huge numbers", async () => page.evaluate(stressText)],
          ["rtl", "right to left text", async () => page.evaluate(() => { document.documentElement.dir = "rtl"; })],
          ["empty", "empty lists and tables", async () => page.evaluate(stressEmpty)],
        ];
        for (const [name, label, apply] of passes) {
          await page.reload({ waitUntil: "load" }).catch(() => {});
          await page.waitForTimeout(250);
          await apply();
          await page.waitForTimeout(150);
          if (name !== "empty") raw.findings.push(...(await page.evaluate(stressMeasure, { vw: width, label, base: raw.metrics.pageWidth || width })));
          views[`Stress, ${label}`] = path.join(out, `${width}.stress-${name}.png`);
          await page.screenshot({ path: views[`Stress, ${label}`], fullPage: true });
        }
        await page.reload({ waitUntil: "load" }).catch(() => {});
        await page.waitForTimeout(300);
      }

      const summary = summarize(width, raw, { strict });
      summary.hierarchy = ranked.ranked.map(({ rank, kind, text, size, weight, where, score, rect }) => ({ rank, kind, text, size, weight, where, score, rect }));
      summary.views = views;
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
  // Let piped output drain before exiting, or large --json output is cut off at 64 KB.
  process.exitCode = report.pass ? 0 : 1;
  process.stdout.write("", () => process.exit(process.exitCode));
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) await main(process.argv.slice(2));
