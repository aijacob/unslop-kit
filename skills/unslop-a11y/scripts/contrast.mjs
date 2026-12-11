#!/usr/bin/env node
// contrast: WCAG 2.x contrast ratio between colors.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const USAGE = `contrast: WCAG contrast ratio

  usage: contrast <fg> <bg>
         contrast <fg/bg> [<fg/bg> ...] [--json]

  Colors: #rgb, #rrggbb, #rrggbbaa, rgb()/rgba(), or a CSS name like white.
  A translucent foreground is blended over the background first.
  exit codes: 0 every pair passes AA for normal text, 1 at least one fails, 2 usage error`;

const NAMES = { white: "#ffffff", black: "#000000", red: "#ff0000", green: "#008000", blue: "#0000ff", gray: "#808080", grey: "#808080", silver: "#c0c0c0", transparent: "#00000000" };

export function parseColor(input) {
  const s = String(input).trim().toLowerCase();
  const named = NAMES[s];
  if (named) return parseColor(named);
  let m = /^#([0-9a-f]{3,8})$/.exec(s);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) throw new Error(`bad hex color "${input}"`);
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
  }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(s);
  if (m) {
    let a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { r: +m[1], g: +m[2], b: +m[3], a };
  }
  throw new Error(`cannot read color "${input}"`);
}

export function blend(fg, bg) {
  const a = fg.a;
  return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
}

export function luminance({ r, g, b }) {
  const ch = (v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

export function ratio(fgInput, bgInput) {
  const bg = parseColor(bgInput);
  const solidBg = bg.a < 1 ? blend(bg, { r: 255, g: 255, b: 255, a: 1 }) : bg;
  const fg = blend(parseColor(fgInput), solidBg);
  const [l1, l2] = [luminance(fg), luminance(solidBg)].sort((x, y) => y - x);
  return Math.round(((l1 + 0.05) / (l2 + 0.05)) * 100) / 100;
}

export function grade(r) {
  return {
    ratio: r,
    "AA text": r >= 4.5,
    "AA large text": r >= 3,
    "AA UI and graphics": r >= 3,
    "AAA text": r >= 7,
    "AAA large text": r >= 4.5,
  };
}

// Splits "fg/bg" at a slash outside parentheses, so rgb(0 0 0 / 0.5) stays whole.
export function splitPair(arg) {
  let depth = 0;
  for (let i = 0; i < arg.length; i++) {
    if (arg[i] === "(") depth++;
    else if (arg[i] === ")") depth--;
    else if (arg[i] === "/" && depth === 0) return [arg.slice(0, i), arg.slice(i + 1)];
  }
  return null;
}

function main(argv) {
  if (!argv.length || argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    process.exit(argv.length ? 0 : 2);
  }
  const json = argv.includes("--json");
  const args = argv.filter((a) => a !== "--json");
  const split = args.map(splitPair);
  const pairs = split.every(Boolean) ? split : [args.slice(0, 2)];
  const results = [];
  try {
    for (const [fg, bg] of pairs) {
      if (!fg || !bg) throw new Error("each pair needs a foreground and a background");
      results.push({ fg, bg, ...grade(ratio(fg, bg)) });
    }
  } catch (err) {
    console.error(`contrast: ${err.message}\n\n${USAGE}`);
    process.exit(2);
  }
  if (json) console.log(JSON.stringify(results, null, 2));
  else for (const r of results) {
    const marks = Object.entries(r).filter(([k]) => k.startsWith("AA")).map(([k, v]) => `${v ? "pass" : "FAIL"} ${k}`).join(" | ");
    console.log(`${r.fg} on ${r.bg}: ${r.ratio.toFixed(2)}:1  ${marks}`);
  }
  // Let piped output drain before exiting, or large --json output is cut off at 64 KB.
  process.exitCode = results.every((r) => r["AA text"]) ? 0 : 1;
  process.stdout.write("", () => process.exit(process.exitCode));
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
