#!/usr/bin/env node
// shadow: builds a set of layered, tinted shadows and edge highlights from the color they fall on.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Zero dependencies. Reads nothing, writes nothing, prints CSS custom properties.
//
// The model is one light above the screen. A raised surface catches it on its top edge
// and drops a shadow straight down that gets longer, softer and fainter with height.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const USAGE = `Usage: shadow <background> [--dark <background>] [--levels 4] [--json]

  <background>   The color the shadows fall on in the light theme, as #rgb or #rrggbb
  --dark <hex>   Also print the dark theme, for this page background
  --levels <n>   How many heights to print, 1 to 5 (default 4)
  --json         Print the values as JSON instead of CSS

Example: shadow "#eef1ee" --dark "#121614"`;

// Height above the surface in px for each level: hairline lift, control, card, menu, dialog.
export const HEIGHTS = [2, 6, 12, 24, 48];

export function parseHex(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex).trim());
  if (!m) throw new Error(`"${hex}" is not a hex color such as #eef1ee`);
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

function toHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = (max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  return { h: (h + 360) % 360, s, l };
}

function fromHsl({ h, s, l }) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [r, g, b].map((v) => Math.round((v + m) * 255));
}

export const isDark = (rgb) => toHsl(rgb).l < 0.3;

// A shadow is the background with the light taken away, so it keeps the background's hue.
// Capped saturation keeps it from reading as a colored glow.
export function shadowColor(background) {
  const hsl = toHsl(parseHex(background));
  const dark = hsl.l < 0.3;
  return fromHsl({ h: hsl.h, s: Math.min(hsl.s * 1.5, dark ? 0.2 : 0.3), l: dark ? 0.02 : 0.11 });
}

const round = (n, places = 2) => Number(n.toFixed(places));

// The layers of one shadow: a tight contact line, the main shadow, and from card height up a wide soft one.
export function layers(level, background) {
  if (!Number.isInteger(level) || level < 1 || level > HEIGHTS.length) throw new Error(`level must be 1 to ${HEIGHTS.length}`);
  const height = HEIGHTS[level - 1];
  const dark = isDark(parseHex(background));
  const base = dark ? 0.36 : 0.05;
  const out = [
    { y: Math.max(1, Math.round(height / 8)), blur: Math.max(1, Math.round(height / 4)), spread: 0, alpha: round(base) },
    { y: Math.round(height / 2), blur: height, spread: 0, alpha: round(base) },
  ];
  if (height >= 12) out.push({ y: height, blur: height * 2, spread: -Math.round(height / 4), alpha: round(base * (dark ? 1.25 : 1.6)) });
  return out;
}

export function shadow(level, background) {
  const [r, g, b] = shadowColor(background);
  return layers(level, background).map((l) => `0 ${l.y}px ${l.blur}px ${l.spread ? `${l.spread}px ` : ""}rgb(${r} ${g} ${b} / ${l.alpha})`).join(", ");
}

// The lit top edge of a raised surface, and the shaded top and lit bottom lip of a recessed one.
export function edges(background) {
  const dark = isDark(parseHex(background));
  const [r, g, b] = shadowColor(background);
  return {
    edge: `inset 0 1px 0 rgb(255 255 255 / ${dark ? 0.06 : 0.9})`,
    recess: `inset 0 1px ${dark ? 3 : 2}px rgb(${r} ${g} ${b} / ${dark ? 0.55 : 0.1}), inset 0 -1px 0 rgb(255 255 255 / ${dark ? 0.04 : 0.7})`,
    control: `inset 0 1px 0 rgb(255 255 255 / ${dark ? 0.3 : 0.2}), inset 0 -1px 0 rgb(0 0 0 / ${dark ? 0.2 : 0.18}), 0 1px 2px rgb(${r} ${g} ${b} / ${dark ? 0.5 : 0.24})`,
  };
}

export function tokens(background, levels = 4) {
  const out = { "color-scheme": isDark(parseHex(background)) ? "dark" : "light" };
  for (let i = 1; i <= levels; i++) out[`--shadow-${i}`] = shadow(i, background);
  const e = edges(background);
  out["--edge"] = e.edge;
  out["--recess"] = e.recess;
  out["--control"] = e.control;
  return out;
}

const block = (selector, map, indent = "") => `${indent}${selector} {\n${Object.entries(map).map(([k, v]) => `${indent}  ${k}: ${v};`).join("\n")}\n${indent}}`;

export function toCss(light, dark = null, levels = 4) {
  const parts = [
    "/* One light above the screen. Raised: box-shadow: var(--edge), var(--shadow-2). Recessed: box-shadow: var(--recess). */",
    block(":root", tokens(light, levels)),
  ];
  if (dark) {
    parts.push(`@media (prefers-color-scheme: dark) {\n${block(':root:not([data-theme="light"])', tokens(dark, levels), "  ")}\n}`);
    parts.push(block(':root[data-theme="dark"]', tokens(dark, levels)));
  }
  return parts.join("\n") + "\n";
}

function main(argv) {
  if (!argv.length || argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    process.exit(argv.length ? 0 : 2);
  }
  const value = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : null);
  const light = argv.find((a, i) => !a.startsWith("-") && !["--dark", "--levels"].includes(argv[i - 1]));
  const dark = value("--dark");
  const levels = Number(value("--levels") || 4);
  try {
    if (!light) throw new Error("give the background color the shadows fall on");
    if (!Number.isInteger(levels) || levels < 1 || levels > HEIGHTS.length) throw new Error(`--levels must be 1 to ${HEIGHTS.length}`);
    if (isDark(parseHex(light))) console.error("shadow: the first color is dark. Pass the light background first, and the dark one with --dark.");
    if (dark && !isDark(parseHex(dark))) console.error("shadow: the --dark color is light. Dark theme shadows are built for a dark page.");
    if (argv.includes("--json")) console.log(JSON.stringify({ light: tokens(light, levels), ...(dark ? { dark: tokens(dark, levels) } : {}) }, null, 2));
    else process.stdout.write(toCss(light, dark, levels));
  } catch (err) {
    console.error(`shadow: ${err.message}\n\n${USAGE}`);
    process.exit(2);
  }
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
