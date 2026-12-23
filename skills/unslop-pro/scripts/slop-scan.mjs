#!/usr/bin/env node
// slop-scan: finds the visual tells of generated UI in CSS and markup, with file and line.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network. It reads files and changes nothing.
// A finding is a prompt to look, not a verdict. A brand may choose any of these on purpose:
// add "unslop:allow" on the line, with a note saying who decided, and the line is skipped,
// or record the decision for the whole project in .unslop/scan.json.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LOOK_CHECKS, classesOf, colorOf, darkRanges, hsl, lineIndex, pageColor, tagsOf, varsOf, withoutStyles } from "./looks.mjs";

export const VERSION = "1.3.0";

const USAGE = `slop-scan: visual tells of generated UI in CSS and markup

  usage: slop-scan <file-or-folder> [more paths] [options]
         slop-scan - --as html      read pasted code from stdin

  --json          machine-readable findings on stdout, the receipt on stderr
  --github        findings as GitHub Actions annotations
  --sarif         findings as SARIF 2.1.0, for code scanning
  --only IDS      run only these checks
  --max N         findings to print (default 60, 0 for all)
  --verify ID     exit 0 if ID is the receipt of these files as they are now, 1 if not
  --no-config     ignore .unslop/scan.json
  --list          print every check and what to do about it

  Every run ends with a receipt: version, files read and an id made from their contents.
  Put that line in the report. It shows the scan ran, and on which version of the files.

  exit codes: 0 no blocking findings, 1 at least one blocking finding, 2 usage error,
              3 nothing was read, which is not a pass`;

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", ".nuxt", "vendor", "coverage"]);
const EXT = /\.(css|scss|less|html?|php|vue|svelte|jsx|tsx|astro|mdx|liquid|twig|erb|hbs|njk|ejs|cshtml)$/i;
// Plain scripts are read only when they hold markup or styles, such as a styled component.
const SCRIPT = /\.(m?js|ts)$/i;
const SCRIPT_UI = /\bclassName\s*=|\bstyled(?:\.\w+|\([^)]*\))\s*`|\b(?:css|createGlobalStyle|html)`/;
const NOT_UI = /\.min\.|\.(test|spec|stories|story|d)\.[cm]?[jt]sx?$/i;
const STYLE_ONLY = /\.(css|scss|less)$/i;

// ---- small color helpers ----
function rgbOf(token) {
  let m = /^#([0-9a-f]{3,8})$/i.exec(token);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    if (h.length < 6) return null;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(token);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}
function hueSat([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (d === 0) return { hue: 0, sat: 0 };
  let hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  hue = (hue * 60 + 360) % 360;
  return { hue, sat: max === 0 ? 0 : d / max };
}
const colorsIn = (text) => (text.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi) || []).map(rgbOf).filter(Boolean);
const chromatic = (rgb) => hueSat(rgb).sat > 0.3 && Math.max(...rgb) > 60;
const px = (value) => {
  const m = /^(-?[\d.]+)(px|rem|em)?$/.exec(value.trim());
  return !m ? null : m[2] === "rem" || m[2] === "em" ? Number(m[1]) * 16 : m[2] === "px" || Number(m[1]) === 0 ? Number(m[1]) : null;
};
// Opacity of the first color in a shadow layer, or null when the layer names no dark neutral color.
function darkAlpha(layer) {
  let m = /rgba?\(([^)]*)\)/i.exec(layer);
  if (m) {
    const parts = m[1].split(/[\s,\/]+/).filter(Boolean);
    if (parts.slice(0, 3).some((n) => Number(n) > 40)) return null;
    const a = parts[3];
    return a === undefined ? 1 : a.endsWith("%") ? parseFloat(a) / 100 : Number(a);
  }
  m = /#([0-9a-f]{3,8})\b/i.exec(layer);
  if (m) {
    const rgb = rgbOf(`#${m[1]}`);
    if (!rgb || rgb.some((n) => n > 40)) return null;
    return m[1].length === 8 ? parseInt(m[1].slice(6), 16) / 255 : m[1].length === 4 ? parseInt(m[1][3] + m[1][3], 16) / 255 : 1;
  }
  return /\bblack\b/i.test(layer) ? 1 : null;
}
const seconds = (value) => {
  const m = /^([\d.]+)(ms|s)$/.exec(value);
  return m ? (m[2] === "ms" ? Number(m[1]) / 1000 : Number(m[1])) : null;
};

// Each check looks at one CSS declaration, one whole rule, or one line of markup.
// level "block" fails the scan; "warn" is reported.
export const CHECKS = [
  { id: "gradient-text", level: "block", what: "Text filled with a gradient", fix: "Use one solid text color",
    decl: (p, v) => /background-clip$/.test(p) && /\btext\b/.test(v), line: (l) => /\bbg-clip-text\b/.test(l) },
  { id: "glow", level: "block", what: "Colored glow around an element", fix: "Remove it. Show depth with a surface step or a small neutral shadow",
    decl: (p, v) => {
      if (!/^(box-shadow|text-shadow|filter)$/.test(p) || /\binset\b/.test(v)) return false;
      return v.split(/,(?![^(]*\))/).some((part) => {
        const lengths = (part.replace(/rgba?\([^)]*\)|#[0-9a-f]{3,8}|drop-shadow\(|\)/gi, " ").match(/(?:^|\s)-?[\d.]+(?:px)?(?=\s|$)/g) || []).map(parseFloat);
        return colorsIn(part).some(chromatic) && (lengths[2] || 0) >= 12;
      });
    },
    line: (l) => /\bshadow-\[0_0_\d+px/.test(l) || /\bshadow-(purple|violet|fuchsia|pink|indigo|blue|cyan|emerald)-\d{3}\b/.test(l) },
  { id: "hue-gradient", level: "warn", what: "Gradient that runs from one hue to another", fix: "Use a neutral surface, or a tone shift inside one hue",
    decl: (p, v) => {
      if (!/gradient\(/.test(v)) return false;
      const hues = colorsIn(v).filter(chromatic).map((c) => hueSat(c).hue);
      return hues.some((a) => hues.some((b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b)) > 35));
    },
    line: (l) => /\bbg-gradient-to-[a-z]+\b/.test(l) && /\bfrom-[a-z]+-\d{3}\b/.test(l) && /\b(to|via)-[a-z]+-\d{3}\b/.test(l) && (l.match(/\b(?:from|via|to)-([a-z]+)-\d{3}\b/g) || []).map((c) => c.split("-")[1]).some((c, i, all) => c !== all[0]) },
  { id: "heavy-shadow", level: "warn", what: "One heavy black shadow", fix: "Layer two or three soft shadows from one light direction, tinted toward the background",
    decl: (p, v) => {
      if (p !== "box-shadow" || /\binset\b|var\(/.test(v)) return false;
      const layers = v.split(/,(?![^(]*\))/);
      if (layers.length !== 1) return false;
      const lengths = (layers[0].replace(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi, " ").match(/(?:^|\s)-?[\d.]+(?:px)?(?=\s|$)/g) || []).map(parseFloat);
      const alpha = darkAlpha(layers[0]);
      return alpha !== null && alpha >= 0.3 && (lengths[2] || 0) >= 8;
    } },
  { id: "pure-black", level: "warn", what: "Pure black surface", fix: "Use a dark neutral with a little of the brand hue, and show height with lighter surfaces",
    decl: (p, v) => /^background(-color)?$/.test(p) && /^(#000|#000000|black|rgba?\(\s*0[\s,]+0[\s,]+0\s*\))$/i.test(v.trim()) },
  { id: "frosted-glass", level: "warn", what: "Frosted glass panel", fix: "Use a plain raised surface with a hairline",
    decl: (p, v) => /backdrop-filter$/.test(p) && /blur\(/.test(v), line: (l) => /\bbackdrop-blur(-\w+)?\b/.test(l) },
  { id: "blur-blob", level: "warn", what: "Large blurred shape used as decoration", fix: "Remove it, or replace it with one real image",
    decl: (p, v) => p === "filter" && (/blur\(\s*([\d.]+)px/.exec(v) || [0, 0])[1] >= 40, line: (l) => /\bblur-(2xl|3xl)\b/.test(l) },
  { id: "transition-all", level: "block", what: "Transition on every property", fix: "Name the properties: color, background-color, border-color, opacity, transform",
    decl: (p, v) => (p === "transition" && /^all\b\s*\S/.test(v)) || (p === "transition-property" && v === "all"), line: (l) => /\btransition-all\b/.test(l) },
  { id: "ease-in", level: "warn", what: "ease-in on a transition, which starts slowly", fix: "Use an ease-out curve so the interface responds at once",
    decl: (p, v) => /^transition/.test(p) && /\bease-in\b(?!-)/.test(v) },
  { id: "linear-easing", level: "warn", what: "linear timing on a transition, which feels mechanical", fix: "Use an ease-out curve on transitions. Keep linear for spinners, marquees and progress bars",
    decl: (p, v) => /^transition(-timing-function)?$/.test(p) && /(^|[\s,])linear(?!\s*\()\b/.test(v), line: (l) => /\bease-linear\b/.test(l) && /\btransition(-\w+)?\b/.test(l) && !/\banimate-/.test(l) },
  { id: "slow-transition", level: "warn", what: "Transition longer than half a second", fix: "Keep feedback near 150ms and larger changes under 300ms",
    decl: (p, v) => /^transition(-duration)?$/.test(p) && (v.match(/(?<![\w.-])(?:\d+(?:\.\d+)?|\.\d+)m?s\b/g) || []).some((d) => seconds(d) > 0.5) },
  { id: "hover-jump", level: "block", what: "Element grows or jumps on hover", fix: "Change color or surface on hover. Keep movement for presses, and small",
    rule: (sel, body) => {
      if (!/:hover/.test(sel)) return false;
      const scale = /scale\(\s*([\d.]+)/.exec(body);
      const lift = /translateY\(\s*(-[\d.]+)px/.exec(body);
      return (scale && Number(scale[1]) > 1.02) || (lift && Number(lift[1]) <= -4);
    },
    line: (l) => /\bhover:scale-1(0[5-9]|[1-9]\d)\b/.test(l) || /\bhover:-translate-y-([2-9]|\d{2,})\b/.test(l) },
  { id: "endless-motion", level: "warn", what: "Animation that never stops", fix: "Remove looping motion from anything that is not live or loading",
    decl: (p, v) => (p === "animation" && /\binfinite\b/.test(v)) || (p === "animation-iteration-count" && v === "infinite"), line: (l) => /\banimate-(pulse|ping|bounce)\b/.test(l) },
  { id: "focus-removed", level: "block", what: "Focus outline removed with nothing in its place", fix: "Add a :focus-visible style, such as a 2px outline with a 2px offset",
    rule: (sel, body, ctx) => /(^|[;{\s])outline\s*:\s*(none|0)\b/.test(body) && !/box-shadow|border(-color)?\s*:|background/.test(body.replace(/outline\s*:[^;]*;?/, "")) && !ctx.hasFocusVisible,
    line: (l) => /\b(focus:)?outline-none\b/.test(l) && /class(Name)?\s*=/.test(l) && !/focus(-visible)?:(ring|outline|border|shadow)/.test(l) },
  { id: "heavy-weight", level: "warn", what: "Font weight of 800 or more", fix: "Use 400 to 600 and carry hierarchy with size and color",
    decl: (p, v) => p === "font-weight" && (/^(800|900|bolder)$/.test(v)), line: (l) => /\bfont-(extrabold|black)\b/.test(l) },
  { id: "tracked-caps", level: "warn", what: "Uppercase label with wide tracking", fix: "Use sentence case at normal tracking, unless the brand defines this label style",
    rule: (sel, body) => {
      const spacing = /letter-spacing\s*:\s*([\d.]+)(em|px)/.exec(body);
      return /text-transform\s*:\s*uppercase/.test(body) && spacing && (spacing[2] === "em" ? Number(spacing[1]) > 0.08 : Number(spacing[1]) >= 1.5);
    },
    line: (l) => /\buppercase\b/.test(l) && /\btracking-(wider|widest)\b/.test(l) },
  { id: "tiny-text", level: "warn", what: "Text smaller than 12px", fix: "Use 12px at the least, and 14px or more for text people read",
    decl: (p, v) => p === "font-size" && px(v) !== null && px(v) > 0 && px(v) < 12, line: (l) => (/\btext-\[(\d+)px\]/.exec(l) || [0, 99])[1] < 12 },
  { id: "justified", level: "warn", what: "Justified text", fix: "Align text left. Justified text opens uneven gaps on screens", decl: (p, v) => p === "text-align" && v === "justify" },
  { id: "arbitrary-value", level: "warn", what: "One-off spacing value in a utility class", fix: "Use a step from the spacing scale",
    line: (l) => /\b-?(?:m|p|gap|space|inset|top|left|right|bottom)[trblxyse]?-\[-?(\d+)px\]/.test(l) && (l.match(/\b-?(?:m|p|gap|space|inset|top|left|right|bottom)[trblxyse]?-\[-?(\d+)px\]/g) || []).some((u) => Number(/(\d+)px/.exec(u)[1]) % 4 !== 0) },
  { id: "div-button", level: "block", what: "Clickable div or span", fix: "Use a <button> for actions and an <a href> for navigation",
    line: (l) => /<(div|span)\b[^>]*\bon[Cc]lick\s*=/.test(l) && !/\brole\s*=\s*["']?(button|link)/.test(l) },
  { id: "arrow-label", level: "warn", what: "Arrow typed onto the end of a link or button label", fix: "Let the words carry the action. If an arrow earns its place, use an icon from the set with aria-hidden",
    line: (l) => /<(a|button)\b[^>]*>[^<]*?\S\s*(\u2192|-&gt;|->|&rarr;)\s*<\/(a|button)>/i.test(l) },
  { id: "placeholder-image", level: "block", what: "Image from a placeholder service", fix: "Use the real image, or leave a sized empty slot until there is one",
    line: (l) => /(via\.placeholder\.com|placehold\.co|placehold\.it|picsum\.photos|placekitten\.com|dummyimage\.com|source\.unsplash\.com|loremflickr\.com)/i.test(l) },
];

// Checks that look at a whole file after it is read.
export const FILE_CHECKS = [
  { id: "off-grid", level: "warn", what: "Spacing values off the 4px grid", fix: "Move them to the scale: 4, 8, 12, 16, 24, 32, 48, 64" },
  { id: "size-sprawl", level: "warn", what: "More than 8 font sizes in one file", fix: "Reduce to a scale of 6 to 8 sizes" },
  { id: "family-sprawl", level: "warn", what: "More than 3 font families in one file", fix: "Use one interface family and at most one partner" },
  { id: "color-sprawl", level: "warn", what: "More than 12 literal colors outside the token definitions", fix: "Define color roles once and use them everywhere" },
  { id: "radius-sprawl", level: "warn", what: "More than 5 corner radii in one file", fix: "Reduce to three or four steps" },
  { id: "pill-everything", level: "warn", what: "Fully rounded corners on four or more kinds of element", fix: "Keep full rounding for tags and avatars. Give controls and cards a radius by size" },
  { id: "inline-styles", level: "warn", what: "More than 10 inline style attributes", fix: "Move the styles into classes so they can share values" },
  { id: "important-sprawl", level: "warn", what: "More than 10 uses of !important", fix: "Fix the selector order instead of forcing the cascade" },
  { id: "no-color-scheme", level: "warn", what: "Dark theme with no color-scheme declared", fix: "Set color-scheme on the root for each theme, so form controls, scrollbars and the page canvas follow it" },
  { id: "no-press", level: "warn", what: "Hover styles but no pressed state", fix: "Add an :active style, such as a darker surface or scale(0.97), so a click is felt the moment it lands" },
  { id: "dead-form", level: "warn", what: "Form with no action and no submit handler", fix: "Give the form an action, or handle its submit event, so pressing Enter or the button does something" },
  { id: "no-reduced-motion", level: "warn", what: "Motion with no prefers-reduced-motion rule", fix: "Add a rule that turns non-essential motion off for people who ask for less" },
];

const lineAt = (text, index) => text.slice(0, index).split("\n").length;

// Splits CSS into rules with the line each selector and declaration starts on.
function* rulesOf(css, offsetLine = 0) {
  const dark = darkRanges(css);
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, " "));
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(clean))) {
    const selector = m[1].trim().split("\n").pop().trim();
    const bodyStart = m.index + m[1].length + 1;
    const decls = [];
    let cursor = 0;
    for (const part of m[2].split(";")) {
      const at = part.indexOf(":");
      if (at > 0) decls.push({ prop: part.slice(0, at).trim().toLowerCase().replace(/^-webkit-/, ""), value: part.slice(at + 1).trim().replace(/\s*!important$/i, ""), line: offsetLine + lineAt(clean, bodyStart + cursor + part.search(/\S/)) });
      cursor += part.length + 1;
    }
    const at = m.index;
    yield { selector, body: m[2], decls, line: offsetLine + lineAt(clean, m.index + m[1].search(/\S/)), dark: dark.some(([from, to]) => at > from && at < to) || /\bdark\b/i.test(selector) };
  }
}

function styleBlocks(text, file) {
  if (STYLE_ONLY.test(file)) return [{ css: text, offset: 0 }];
  const blocks = [];
  for (const m of text.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) blocks.push({ css: m[1], offset: lineAt(text, m.index + m[0].indexOf(m[1])) - 1 });
  // Styled components and css`` templates. Values set from props are left out.
  if (/\.(jsx|tsx|m?js|ts)$/i.test(file)) {
    for (const m of text.matchAll(/\b(styled(?:\.\w+|\([^)]*\))(?:\.attrs\([^`]*?\))?|css|createGlobalStyle)\s*`((?:[^`\\]|\\.)*)`/g)) {
      const body = m[2].replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, (x) => x.replace(/[^\n]/g, " "));
      const css = m[1] === "createGlobalStyle" ? body : `${m[1].replace(/[^\w-]/g, "_")} {${body}}`;
      blocks.push({ css: css.replace(/([;{}\n]\s*)&/g, "$1 "), offset: lineAt(text, m.index + m[0].indexOf("`")) - 1 });
    }
  }
  return blocks;
}

// What one file can settle for a whole project, such as a reduced-motion rule in the global styles.
const HAS = {
  reducedMotion: /prefers-reduced-motion|\bmotion-(?:reduce|safe):|useReducedMotion|<MotionConfig\b[^>]*reducedMotion/,
  colorScheme: /(?<!prefers-)color-scheme\s*:|name=["']color-scheme["']/,
  active: /(?:^|[\s,{}])(?:button|a|\.btn|\[role=["']?button["']?\])[^{},]*:active\b/m,
};
const near = (a, b) => {
  const [x, y] = [hsl(a), hsl(b)], d = Math.abs(x.h - y.h);
  return Math.min(d, 360 - d) <= 12 && Math.abs(x.s - y.s) <= 0.25;
};

// ---- decisions already taken, in .unslop/scan.json ----
export const NO_CONFIG = { file: null, allow: {}, ignore: [], colors: [], fonts: [], violetOk: false, notes: [] };
const globRe = (glob) => new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\/?|\*|\?/g, (g) => (g.startsWith("**") ? "(?:.*)" : g === "*" ? "[^/]*" : "[^/]"))}$`);
export function loadConfig(target) {
  let dir = path.resolve(target);
  if (!fs.statSync(dir).isDirectory()) dir = path.dirname(dir);
  for (;;) {
    const file = path.join(dir, ".unslop", "scan.json");
    if (fs.existsSync(file)) return readConfig(file, dir);
    const up = path.dirname(dir);
    if (up === dir || fs.existsSync(path.join(dir, ".git"))) return NO_CONFIG;
    dir = up;
  }
}
function readConfig(file, base) {
  const notes = [];
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (err) {
    return { ...NO_CONFIG, file, notes: [`not used, it is not valid JSON: ${err.message}`] };
  }
  const known = new Set([...CHECKS, ...FILE_CHECKS, ...LOOK_CHECKS].map((c) => c.id)), allow = {};
  for (const [id, why] of Object.entries(raw.allow && typeof raw.allow === "object" ? raw.allow : {})) {
    if (!known.has(id)) notes.push(`"${id}" is not a check`);
    else if (typeof why !== "string" || why.trim().length < 4) notes.push(`"${id}" stays on, because it has no reason saying who decided`);
    else allow[id] = why.trim();
  }
  const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
  const colors = list(raw.colors).map((v) => [v, colorOf(v)]);
  for (const [v, rgb] of colors) if (!rgb) notes.push(`"${v}" is not a color it can read`);
  const rgbs = colors.map(([, rgb]) => rgb).filter(Boolean);
  return { file, base, allow, ignore: list(raw.ignore).map(globRe), colors: rgbs, fonts: list(raw.fonts).map((f) => f.toLowerCase()), violetOk: rgbs.some((rgb) => { const { h, s } = hsl(rgb); return h >= 238 && h <= 310 && s > 0.3; }), notes };
}

export function scanText(text, file = "page.html", { only = null, config = NO_CONFIG, project = null } = {}) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  const allowed = (line) => /unslop:allow/.test(lines[line - 1] || "");
  const wanted = (id) => !only || only.includes(id);
  const add = (check, line, match) => {
    if (wanted(check.id) && !allowed(line) && !findings.some((f) => f.check === check.id && f.line === line)) findings.push({ file, line, check: check.id, level: check.level, match: String(match).trim().replace(/\s+/g, " ").slice(0, 70), why: `${check.what}. ${check.fix}` });
  };
  const blocks = styleBlocks(text, file);
  const ctx = { hasFocusVisible: /:focus-visible[^{}]*\{[^{}]*(outline|box-shadow|border)/.test(text) };

  const sizes = new Set(), families = new Set(), radii = new Set(), colors = new Set(), offGrid = new Map();
  let offGridLine = 0, pills = new Set(), pillLine = 0, motion = false;
  const rules = blocks.flatMap(({ css, offset }) => [...rulesOf(css, offset)]);
  {
    for (const rule of rules) {
      for (const check of CHECKS) if (check.rule && check.rule(rule.selector, rule.body, ctx)) add(check, rule.line, `${rule.selector} { ... }`);
      for (const d of rule.decls) {
        for (const check of CHECKS) if (check.decl && check.decl(d.prop, d.value)) add(check, d.line, `${d.prop}: ${d.value}`);
        if (d.prop === "font-size" && !/var\(|inherit|clamp\(/.test(d.value)) sizes.add(d.value);
        if (d.prop === "font-family" && !/var\(|inherit/.test(d.value)) families.add(d.value.split(",")[0].replace(/["']/g, "").trim().toLowerCase());
        if (d.prop === "border-radius" && !/var\(/.test(d.value)) {
          radii.add(d.value);
          if (/^(9{3,}px|\d{3,}px|100vmax)$/.test(d.value) && !allowed(d.line)) { pills.add(rule.selector); pillLine = pillLine || d.line; }
        }
        if (/^(padding|margin|gap|row-gap|column-gap)(-(top|right|bottom|left|inline|block))?$/.test(d.prop) && !/var\(|calc\(/.test(d.value)) {
          for (const part of d.value.split(/\s+/)) {
            const n = /em$/.test(part) && !/rem$/.test(part) ? null : px(part);
            if (n !== null && Math.abs(n) > 2 && Math.abs(n) % 4 !== 0 && !allowed(d.line)) { offGrid.set(part, (offGrid.get(part) || 0) + 1); offGridLine = offGridLine || d.line; }
          }
        }
        if (!d.prop.startsWith("--")) for (const c of d.value.match(/#[0-9a-f]{3,8}\b/gi) || []) colors.add(c.toLowerCase());
        if (/^(transition|animation)/.test(d.prop)) motion = true;
      }
    }
  }
  const markup = !STYLE_ONLY.test(file);
  if (markup) {
    let inStyle = false, inScript = false;
    lines.forEach((line, i) => {
      if (/<style\b/i.test(line)) inStyle = true;
      if (/<script\b/i.test(line)) inScript = true;
      if (!inStyle && !inScript) for (const check of CHECKS) if (check.line && check.line(line)) add(check, i + 1, line);
      if (/<\/style>/i.test(line)) inStyle = false;
      if (/<\/script>/i.test(line)) inScript = false;
    });
  }

  // Tags that run over several lines, and the checks that need the whole file.
  const lineOf = lineIndex(text);
  const plain = markup ? withoutStyles(text) : "";
  const tags = markup ? tagsOf(plain).map((t) => ({ ...t, line: lineOf(t.index), classes: t.close ? [] : classesOf(t.raw) })) : [];
  for (const t of tags) {
    if (t.close || !t.raw.includes("\n")) continue;
    const last = lineOf(t.end - 1), one = t.raw.replace(/\s+/g, " ");
    for (const check of CHECKS) if (check.line && !findings.some((f) => f.check === check.id && f.line >= t.line && f.line <= last) && check.line(one)) add(check, t.line, one);
  }
  const own = varsOf(rules);
  const vars = project ? new Map([...project.vars, ...own]) : own;
  const c = { text, file, rules, tags, markup: plain, vars, own, page: pageColor(rules, vars) || (project && project.page), lineOf, config, isBrand: (rgb) => config.colors.some((b) => near(b, rgb)) };
  for (const check of LOOK_CHECKS) if (wanted(check.id)) for (const hit of check.find(c)) add(check, hit.line, hit.match);

  const file_ = Object.fromEntries(FILE_CHECKS.map((c) => [c.id, c]));
  const top = (map) => [...map].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([v, n]) => `${v} x${n}`).join(", ");
  const total = [...offGrid.values()].reduce((a, b) => a + b, 0);
  if (total >= 3) add(file_["off-grid"], offGridLine, `${total} values: ${top(offGrid)}`);
  if (sizes.size > 8) add(file_["size-sprawl"], 1, `${sizes.size} sizes: ${[...sizes].join(", ")}`);
  if (families.size > 3) add(file_["family-sprawl"], 1, `${families.size} families: ${[...families].join(", ")}`);
  if (colors.size > 12) add(file_["color-sprawl"], 1, `${colors.size} literal colors`);
  if (radii.size > 5) add(file_["radius-sprawl"], 1, `${radii.size} radii: ${[...radii].join(", ")}`);
  if (pills.size >= 4) add(file_["pill-everything"], pillLine, `${pills.size} selectors: ${[...pills].slice(0, 4).join(", ")}`);
  const inline = markup ? (text.match(/\sstyle\s*=\s*["'{]/g) || []).length : 0;
  if (inline > 10) add(file_["inline-styles"], 1, `${inline} style attributes`);
  const important = (text.match(/!important/g) || []).length;
  if (important > 10) add(file_["important-sprawl"], 1, `${important} uses`);
  const darkTheme = /prefers-color-scheme\s*:\s*dark|\[data-theme=["']?dark|(?:^|[\s,}])(?:html|:root|body)?\.dark\b[^{}]*\{/m.test(text);
  if (darkTheme && !HAS.colorScheme.test(text) && !(project && project.colorScheme)) add(file_["no-color-scheme"], 1, "dark theme rules with no color-scheme");
  const hover = /:hover\b/.test(blocks.map((b) => b.css).join("\n")) || (markup && /\bhover:[a-z]/.test(text));
  const active = /:active\b/.test(text) || (markup && /\bactive:[a-z]/.test(text));
  if (hover && !active && !(project && project.active) && /<(button|a)\b|\.btn|button\s*[{,:]/i.test(text)) add(file_["no-press"], 1, "hover styles with no :active or active: state");
  if (markup) {
    const scripted = /addEventListener\(\s*["']submit|\bon[Ss]ubmit\s*=|@submit|on:submit|\.submit\s*\(|requestSubmit|\bv-on:submit|\(ngSubmit\)|\bform\.onsubmit/.test(text);
    for (const m of text.matchAll(/<form\b([^>]*)>/gi)) {
      if (!/\baction\s*=|\bhx-(post|get|put)|\bon[Ss]ubmit|@submit|on:submit|\(ngSubmit\)|\bmethod\s*=\s*["']?dialog/.test(m[1]) && !scripted) add(file_["dead-form"], lineAt(text, m.index), m[0]);
    }
  }
  if (motion && !HAS.reducedMotion.test(text) && !(project && project.reducedMotion)) add(file_["no-reduced-motion"], 1, "transitions or animations with no reduced-motion rule");

  return findings.sort((a, b) => (a.level === b.level ? a.line - b.line : a.level === "block" ? -1 : 1));
}

function walk(target, out = { files: [], other: new Map() }) {
  if (fs.statSync(target).isFile()) {
    out.files.push(target);
    return out;
  }
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if ((EXT.test(entry.name) || SCRIPT.test(entry.name)) && !NOT_UI.test(entry.name)) out.files.push(full);
    else out.other.set(path.extname(entry.name) || entry.name, (out.other.get(path.extname(entry.name) || entry.name) || 0) + 1);
  }
  return out;
}

const receiptOf = (sources) => {
  const hash = crypto.createHash("sha256").update(VERSION);
  for (const { rel, text } of [...sources].sort((a, b) => (a.rel < b.rel ? -1 : 1))) hash.update(`\0${rel}\0${text}`);
  return hash.digest("hex").slice(0, 10);
};

// Reads the files, then checks each one knowing what the others already settle.
export function scan(target, { only = null, useConfig = true, config: given = null } = {}) {
  const targets = (Array.isArray(target) ? target : [target]).map((t) => path.resolve(t));
  const config = given || (useConfig ? loadConfig(targets[0]) : NO_CONFIG);
  const sources = [], unread = [], other = new Map();
  let ignored = 0;
  for (const abs of targets) {
    const root = fs.statSync(abs).isDirectory() ? abs : path.dirname(abs), found = walk(abs);
    for (const [ext, n] of found.other) other.set(ext, (other.get(ext) || 0) + n);
    for (const f of found.files) {
      const rel = path.relative(targets.length > 1 ? process.cwd() : root, f).split(path.sep).join("/") || path.basename(f);
      if (sources.some((x) => x.path === f)) continue;
      if (config.base && config.ignore.some((re) => re.test(path.relative(config.base, f).split(path.sep).join("/")))) { ignored++; continue; }
      try {
        const text = fs.statSync(f).size > 2_000_000 ? null : fs.readFileSync(f, "utf8");
        if (text === null) unread.push(`${rel} (over 2 MB)`);
        else if (SCRIPT.test(f) && !SCRIPT_UI.test(text)) other.set(`${path.extname(f)} with no markup`, (other.get(`${path.extname(f)} with no markup`) || 0) + 1);
        else if (!EXT.test(f) && !SCRIPT.test(f)) other.set(path.extname(f) || path.basename(f), 1);
        else sources.push({ path: f, rel, text });
      } catch (err) {
        unread.push(`${rel} (${err.code || err.message})`);
      }
    }
  }
  const { findings, allowed } = check(sources, { only, config });
  return { files: sources.length, findings, allowed, unread, ignored, other: Object.fromEntries(other), config, receipt: receiptOf(sources) };
}

function check(sources, { only = null, config = NO_CONFIG } = {}) {
  const joined = sources.length > 1 ? projectOf(sources) : null;
  const all = sources.flatMap(({ rel, text }) => scanText(text, rel, { only, config, project: joined }));
  // A missing rule for the whole project is one finding, not one for each file.
  const once = new Set(["no-reduced-motion", "no-color-scheme"]), seen = new Set();
  const kept = joined ? all.filter((f) => !once.has(f.check) || (!seen.has(f.check) && seen.add(f.check))) : all;
  return { findings: kept.filter((f) => !config.allow[f.check]), allowed: kept.filter((f) => config.allow[f.check]) };
}
function projectOf(sources) {
  const any = (re) => sources.some((x) => re.test(x.text));
  const rules = sources.filter((x) => /--[\w-]+\s*:|<style\b/.test(x.text) || STYLE_ONLY.test(x.rel)).flatMap((x) => styleBlocks(x.text, x.rel).flatMap(({ css, offset }) => [...rulesOf(css, offset)]));
  const vars = varsOf(rules);
  return { vars, page: pageColor(rules, vars), reducedMotion: any(HAS.reducedMotion), colorScheme: any(HAS.colorScheme), active: any(HAS.active) };
}

// How many different kinds of generated look there are, which decides how far to go.
export const OLD_LOOK = new Set(["gradient-text", "glow", "hue-gradient", "heavy-shadow", "pure-black", "frosted-glass", "blur-blob", "hover-jump", "endless-motion", "heavy-weight", "tracked-caps", "placeholder-image", "pill-everything", "arrow-label", ...LOOK_CHECKS.filter((c) => c.look === "old").map((c) => c.id)]);
export const NEW_LOOK = new Set(LOOK_CHECKS.filter((c) => c.look === "new").map((c) => c.id));
export function reading(findings, files = 1) {
  // In a large project one stray file does not set the tone: a tell counts from 3 in 100 files up.
  const where = new Map();
  for (const f of findings) where.set(f.check, (where.get(f.check) || new Set()).add(f.file));
  const kinds = [...where].filter(([, set]) => set.size >= Math.ceil(files * 0.03)).map(([k]) => k);
  const old = kinds.filter((k) => OLD_LOOK.has(k)), fresh = kinds.filter((k) => NEW_LOOK.has(k)), n = old.length + fresh.length;
  return { old, new: fresh, call: n >= 6 ? "mostly generated" : n >= 3 ? "mixed" : "mostly designed" };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const ALL = [...CHECKS, ...LOOK_CHECKS, ...FILE_CHECKS];

function sarif(findings) {
  const used = ALL.filter((c) => findings.some((f) => f.check === c.id));
  return { $schema: "https://json.schemastore.org/sarif-2.1.0.json", version: "2.1.0", runs: [{
    tool: { driver: { name: "slop-scan", version: VERSION, informationUri: "https://github.com/aijacob/unslop-kit", rules: used.map((c) => ({ id: c.id, shortDescription: { text: c.what }, help: { text: c.fix }, defaultConfiguration: { level: c.level === "block" ? "error" : "warning" } })) } },
    results: findings.map((f) => ({ ruleId: f.check, level: f.level === "block" ? "error" : "warning", message: { text: f.why }, locations: [{ physicalLocation: { artifactLocation: { uri: f.file }, region: { startLine: f.line } } }] })),
  }] };
}
const annotation = (f) => {
  const data = (v) => String(v).replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A"), prop = (v) => data(v).replace(/:/g, "%3A").replace(/,/g, "%2C");
  return `::${f.level === "block" ? "error" : "warning"} file=${prop(f.file)},line=${f.line},title=${prop(f.check)}::${data(f.why)}`;
};

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) return console.log(USAGE);
  if (argv.includes("--list")) {
    for (const c of ALL) console.log(`${c.level.padEnd(6)} ${c.id.padEnd(20)} ${c.what}. ${c.fix}`);
    return;
  }
  const TAKES = ["--only", "--max", "--verify", "--as"];
  const value = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] || "" : null);
  const only = value("--only") === null ? null : value("--only").split(",").map((s) => s.trim()).filter(Boolean);
  const targets = argv.filter((a, i) => (a === "-" || !a.startsWith("-")) && !TAKES.includes(argv[i - 1]));
  const unknown = (only || []).find((id) => !ALL.some((c) => c.id === id));
  const flag = argv.find((a, i) => a.startsWith("--") && !TAKES.includes(argv[i - 1]) && ![...TAKES, "--json", "--github", "--sarif", "--no-config"].includes(a));
  const missing = targets.find((t) => t !== "-" && !fs.existsSync(t));
  if (!targets.length || missing || unknown || flag) {
    console.error(`slop-scan: ${unknown ? `unknown check "${unknown}"` : flag ? `unknown option "${flag}"` : missing ? `"${missing}" not found` : "missing <file-or-folder>"}\n\n${USAGE}`);
    process.exit(2);
  }
  let out;
  if (targets[0] === "-") {
    const source = { rel: `pasted.${(value("--as") || "html").replace(/^\./, "")}`, text: fs.readFileSync(0, "utf8") };
    const config = argv.includes("--no-config") ? NO_CONFIG : loadConfig(process.cwd());
    const read = source.text.trim() ? [source] : [];
    out = { files: read.length, ...check(read, { only, config }), unread: [], ignored: 0, other: {}, config, receipt: receiptOf(read) };
  } else out = scan(targets, { only, useConfig: !argv.includes("--no-config") });

  // Annotations and code scanning need paths from the folder the command ran in.
  if ((argv.includes("--github") || argv.includes("--sarif")) && targets.length === 1 && targets[0] !== "-") {
    const base = fs.statSync(targets[0]).isDirectory() ? targets[0] : path.dirname(targets[0]);
    for (const f of out.findings) f.file = path.relative(process.cwd(), path.resolve(base, f.file)).split(path.sep).join("/");
  }
  const { files, findings, allowed, config } = out;
  const blocks = findings.filter((f) => f.level === "block").length;
  const machine = ["--json", "--github", "--sarif"].find((f) => argv.includes(f));
  const say = machine ? console.error : console.log;
  const finish = (code) => {
    // Let piped output drain before exiting, or large --json output is cut off at 64 KB.
    process.exitCode = code;
    process.stdout.write("", () => process.exit(process.exitCode));
  };

  if (!files) {
    if (machine === "--json") console.log("[]");
    if (machine === "--sarif") console.log(JSON.stringify(sarif([]), null, 2));
    const saw = Object.entries(out.other).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([ext, n]) => `${n} ${ext}`).join(", ");
    say(`NOTHING READ: no CSS or markup this scanner understands in ${targets.join(", ")}${saw ? ` (it holds ${saw})` : ""}.${out.unread.length ? ` Not read: ${out.unread.join(", ")}.` : ""}${out.ignored ? ` ${plural(out.ignored, "file")} left out by .unslop/scan.json.` : ""}`);
    say("This is not a pass. Point it at the source of the screen, or save a live page as HTML first.");
    return finish(3);
  }
  const receipt = `slop-scan ${VERSION}, ${plural(files, "file")} read, ${only ? `${only.length} of ${ALL.length}` : ALL.length} checks, ${blocks} blocking, ${plural(findings.length - blocks, "warning")}${allowed.length ? `, ${allowed.length} allowed` : ""}, id ${out.receipt}`;
  if (value("--verify") !== null) {
    const same = value("--verify") === out.receipt;
    say(same ? `The receipt matches: these are the files that were scanned.` : `The receipt does not match. The files, their paths or the scanner changed since that scan. Current id: ${out.receipt}`);
    return finish(same ? 0 : 1);
  }
  if (machine === "--json") console.log(JSON.stringify(findings, null, 2));
  else if (machine === "--sarif") console.log(JSON.stringify(sarif(findings), null, 2));
  else if (machine === "--github") for (const f of findings) console.log(annotation(f));
  else {
    const max = value("--max") === null ? 60 : Number(value("--max")) || Infinity;
    const sorted = [...findings].sort((a, b) => (a.level === b.level ? 0 : a.level === "block" ? -1 : 1));
    for (const f of sorted.slice(0, max)) console.log(`${(f.level === "block" ? "BLOCK" : "warn").padEnd(6)} ${f.check.padEnd(20)} ${f.file}:${f.line}  ${f.match}`);
    if (sorted.length > max) console.log(`and ${sorted.length - max} more. Use --max 0 for all of them, or --only to pick checks`);
    const kinds = new Map();
    for (const f of findings) kinds.set(f.check, { count: (kinds.get(f.check)?.count || 0) + 1, why: f.why });
    if (kinds.size) console.log("");
    for (const [check, k] of [...kinds].sort((a, b) => b[1].count - a[1].count)) console.log(`${String(k.count).padStart(3)}  ${check.padEnd(20)} ${k.why}`);
    if (!only) {
      const r = reading(findings, files);
      console.log(`\nReads as ${r.call}: ${plural(r.old.length, "older tell")}, ${plural(r.new.length, "newer tell")}. The code cannot show sameness, so look at the screen before you agree.`);
    }
  }
  if (Object.keys(config.allow).length && allowed.length) for (const id of new Set(allowed.map((f) => f.check))) say(`Allowed by .unslop/scan.json: ${allowed.filter((f) => f.check === id).length} ${id} (${config.allow[id]})`);
  for (const note of config.notes) say(`.unslop/scan.json: ${note}`);
  if (out.ignored) say(`${plural(out.ignored, "file")} left out by .unslop/scan.json`);
  if (out.unread.length) say(`Not read: ${out.unread.join(", ")}`);
  say(`\nReceipt: ${receipt}`);
  finish(blocks ? 1 : 0);
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
