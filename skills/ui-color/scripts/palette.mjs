#!/usr/bin/env node
// palette: builds a role-based color system for light and dark themes from one brand color,
// in OKLCH, and proves every text role against every surface before it prints anything.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const USAGE = `palette: a contrast-checked color system from one brand color

  usage: palette <brand-hex> [--tint 0.5] [--json] [--table]

  --tint N   how far the neutrals lean toward the brand hue, 0 (pure gray) to 1 (default 0.5).
             Use 0 to 0.3 for apps and dashboards, up to 1 for landing pages
  --table    print the contrast table only
  --json     print the roles and ratios as data
  exit codes: 0 done, 2 usage error`;

// ---- OKLCH conversion, using the published OKLab matrices ----
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const fromLinear = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

export function hexToRgb(hex) {
  let h = String(hex).trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = [...h].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`"${hex}" is not a hex color like #a8431f`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
export const rgbToHex = (rgb) => "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");

export function rgbToOklch([R, G, B]) {
  const r = toLinear(R / 255), g = toLinear(G / 255), b = toLinear(B / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const C = Math.hypot(a, bb);
  return { l: L, c: C, h: C < 1e-4 ? 0 : (Math.atan2(bb, a) * 180 / Math.PI + 360) % 360 };
}

function oklchToLinear({ l, c, h }) {
  const a = c * Math.cos(h * Math.PI / 180), b = c * Math.sin(h * Math.PI / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
}
const inGamut = (lin) => lin.every((v) => v >= -0.0005 && v <= 1.0005);

// Converts to sRGB, lowering chroma until the color fits the sRGB gamut.
export function oklchToRgb(color) {
  let c = Math.max(0, color.c);
  let lin = oklchToLinear({ ...color, c });
  for (let i = 0; i < 40 && !inGamut(lin); i++) {
    c *= 0.92;
    lin = oklchToLinear({ ...color, c });
  }
  return lin.map((v) => fromLinear(Math.max(0, Math.min(1, v))) * 255);
}
export const oklchToHex = (color) => rgbToHex(oklchToRgb(color));
export const hexToOklch = (hex) => rgbToOklch(hexToRgb(hex));

// ---- WCAG contrast ----
const luminance = ([r, g, b]) => 0.2126 * toLinear(r / 255) + 0.7152 * toLinear(g / 255) + 0.0722 * toLinear(b / 255);
export function contrast(hexA, hexB) {
  const [hi, lo] = [luminance(hexToRgb(hexA)), luminance(hexToRgb(hexB))].sort((x, y) => y - x);
  return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
}

// Moves lightness in `direction` (-1 darker, +1 lighter) until the color reaches `target` against every surface.
function reach(color, surfaces, target, direction) {
  let l = color.l;
  for (let i = 0; i < 200; i++) {
    const hex = oklchToHex({ ...color, l });
    if (surfaces.every((s) => contrast(hex, s) >= target)) return hex;
    l += direction * 0.005;
    if (l <= 0 || l >= 1) break;
  }
  return oklchToHex({ ...color, l: direction < 0 ? 0 : 1 });
}

function theme(brand, tint, dark) {
  const h = brand.h;
  const nc = 0.012 * tint; // neutral chroma: low enough that a surface never reads as a color
  const n = (l, c = nc) => oklchToHex({ l, c, h });
  const surfaces = dark
    ? { bg: n(0.17), surface: n(0.205), raised: n(0.25) }
    : { bg: n(0.985, nc * 0.6), surface: "#ffffff", raised: n(0.962) };
  const all = Object.values(surfaces);
  const dir = dark ? 1 : -1;
  const roles = { ...surfaces };
  roles.text = reach({ l: dark ? 0.94 : 0.2, c: nc, h }, all, 12, dir);
  roles["text-2"] = reach({ l: dark ? 0.78 : 0.42, c: nc, h }, all, 7, dir);
  roles.muted = reach({ l: dark ? 0.68 : 0.55, c: nc, h }, all, 4.5, dir);
  roles.border = `color-mix(in srgb, ${roles.text} 10%, transparent)`;

  // The accent as a fill: keep the brand color if text can sit on it, otherwise shift its lightness.
  const white = "#ffffff", ink = dark ? surfaces.bg : "#111111";
  let accent = oklchToHex(brand);
  let onAccent = contrast(white, accent) >= contrast(ink, accent) ? white : ink;
  if (contrast(onAccent, accent) < 4.5) {
    accent = reach(brand, [onAccent], 4.5, onAccent === white ? -1 : 1);
  }
  roles.accent = accent;
  roles["accent-text"] = onAccent;
  const a = hexToOklch(accent);
  roles["accent-hover"] = oklchToHex({ ...a, l: a.l + (onAccent === white ? -0.05 : 0.05) });
  // The accent as text or an outline on the surfaces (links, focus ring).
  roles["accent-ink"] = reach({ ...brand, l: Math.min(Math.max(brand.l, dark ? 0.7 : 0.3), dark ? 0.9 : 0.55) }, all, 4.5, dir);
  for (const [name, hue] of [["positive", 150], ["negative", 27], ["warning", 75]]) {
    roles[name] = reach({ l: dark ? 0.75 : 0.5, c: 0.14, h: hue }, all, 4.5, dir);
  }
  return roles;
}

export function palette(brandHex, { tint = 0.5 } = {}) {
  const brand = hexToOklch(brandHex);
  const t = Math.max(0, Math.min(1, Number(tint)));
  const light = theme(brand, t, false), dark = theme(brand, t, true);
  const check = (roles) => {
    const rows = [];
    for (const role of ["text", "text-2", "muted", "accent-ink", "positive", "negative", "warning"]) {
      for (const surface of ["bg", "surface", "raised"]) rows.push({ text: role, on: surface, ratio: contrast(roles[role], roles[surface]), need: 4.5 });
    }
    rows.push({ text: "accent-text", on: "accent", ratio: contrast(roles["accent-text"], roles.accent), need: 4.5 });
    rows.push({ text: "accent-text", on: "accent-hover", ratio: contrast(roles["accent-text"], roles["accent-hover"]), need: 4.5 });
    return rows;
  };
  return {
    brand: rgbToHex(hexToRgb(brandHex)), tint: t,
    brandKept: { light: light.accent === rgbToHex(hexToRgb(brandHex)), dark: dark.accent === rgbToHex(hexToRgb(brandHex)) },
    light, dark, contrast: { light: check(light), dark: check(dark) },
  };
}

export function toCss(p) {
  const block = (roles, indent) => Object.entries(roles).map(([k, v]) => `${indent}--${k}: ${v};`).join("\n");
  return `/* Color roles from brand ${p.brand}, neutral tint ${p.tint}. Every text role is checked at 4.5:1 or better on every surface. */
:root {
  color-scheme: light dark;
${block(p.light, "  ")}
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
${block(p.dark, "    ")}
  }
}
:root[data-theme="dark"] {
${block(p.dark, "  ")}
}`;
}

export function toTable(p) {
  const lines = [];
  for (const name of ["light", "dark"]) {
    lines.push(`${name}${p.brandKept[name] ? "" : `  (accent shifted from ${p.brand} to ${p[name].accent} so text can sit on it)`}`);
    // One row per text role: its lowest ratio across the surfaces it can sit on.
    const groups = new Map();
    for (const r of p.contrast[name]) {
      const key = r.on.startsWith("accent") ? `${r.text} on ${r.on}` : `${r.text} on bg, surface, raised`;
      const g = groups.get(key) || { low: Infinity, need: r.need };
      g.low = Math.min(g.low, r.ratio);
      groups.set(key, g);
    }
    for (const [key, g] of groups) lines.push(`  ${g.low >= g.need ? "pass" : "FAIL"}  ${key.padEnd(36)} lowest ${g.low.toFixed(2)}:1`);
    lines.push("");
  }
  return lines.join("\n").trimEnd();
}

function main(argv) {
  if (!argv.length || argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    process.exit(argv.length ? 0 : 2);
  }
  const ti = argv.indexOf("--tint");
  const tint = ti > -1 ? Number(argv[ti + 1]) : 0.5;
  const brand = argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--tint");
  let p;
  try {
    if (!brand) throw new Error("missing <brand-hex>");
    if (Number.isNaN(tint) || tint < 0 || tint > 1) throw new Error("--tint needs a number from 0 to 1");
    p = palette(brand, { tint });
  } catch (err) {
    console.error(`palette: ${err.message}\n\n${USAGE}`);
    process.exit(2);
  }
  if (argv.includes("--json")) console.log(JSON.stringify(p, null, 2));
  else if (argv.includes("--table")) console.log(toTable(p));
  else console.log(`${toCss(p)}\n\n/*\n${toTable(p)}\n*/`);
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
