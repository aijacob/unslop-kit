#!/usr/bin/env node
// type-scale: builds a type scale with line heights, tracking and optional fluid clamp() sizes.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const USAGE = `type-scale: a type scale as a table and CSS custom properties

  usage: type-scale [--base 16] [--ratio 1.25] [--up 6] [--down 2] [--fluid]
                    [--mobile-ratio 1.2] [--min-width 360] [--max-width 1440] [--json]

  --base PX          body size (default 16)
  --ratio N          step ratio on desktop: 1.125 dense apps, 1.2 or 1.25 most sites, 1.333 editorial
  --up N, --down N   steps above and below the base (default 6 and 2)
  --fluid            sizes above the base scale between two viewport widths with clamp()
  --mobile-ratio N   step ratio at the small width when --fluid is set (default 1.2)
  exit codes: 0 done, 2 usage error`;

const NAMES_UP = ["base", "lg", "xl", "2xl", "3xl", "4xl", "5xl", "6xl", "7xl", "8xl"];
const NAMES_DOWN = ["sm", "xs", "2xs"];
const round = (n, places = 0) => Math.round(n * 10 ** places) / 10 ** places;

// Line height tightens and tracking closes as type gets larger.
export function lineHeight(px) {
  return px <= 18 ? 1.5 : px <= 24 ? 1.35 : px <= 32 ? 1.2 : px <= 48 ? 1.1 : 1.05;
}
export function tracking(px) {
  return px < 16 ? "0" : px < 40 ? "0" : px < 56 ? "-0.02em" : "-0.03em";
}

// clamp() that runs in a straight line from `min` at `minWidth` to `max` at `maxWidth`.
export function clamp(min, max, minWidth, maxWidth) {
  if (Math.abs(max - min) < 0.5) return `${round(max / 16, 4)}rem`;
  const slope = (max - min) / (maxWidth - minWidth);
  const intercept = min - slope * minWidth;
  return `clamp(${round(min / 16, 4)}rem, ${round(intercept / 16, 4)}rem + ${round(slope * 100, 4)}vw, ${round(max / 16, 4)}rem)`;
}

export function scale({ base = 16, ratio = 1.25, up = 6, down = 2, fluid = false, mobileRatio = 1.2, minWidth = 360, maxWidth = 1440 } = {}) {
  const steps = [];
  for (let i = -down; i <= up; i++) {
    const name = i >= 0 ? NAMES_UP[i] : NAMES_DOWN[-i - 1];
    const desktop = Math.max(11, round(base * ratio ** i));
    const mobile = fluid && i > 0 ? Math.max(11, round(base * mobileRatio ** i)) : desktop;
    steps.push({
      name, px: desktop, mobilePx: Math.min(mobile, desktop),
      size: fluid && i > 0 ? clamp(Math.min(mobile, desktop), desktop, minWidth, maxWidth) : `${round(desktop / 16, 4)}rem`,
      lineHeight: lineHeight(desktop), tracking: tracking(desktop),
    });
  }
  return steps;
}

export function toCss(steps) {
  const lines = steps.flatMap((s) => [`  --text-${s.name}: ${s.size};`, `  --leading-${s.name}: ${s.lineHeight};`, ...(s.tracking !== "0" ? [`  --tracking-${s.name}: ${s.tracking};`] : [])]);
  return `:root {\n${lines.join("\n")}\n}`;
}

export function toTable(steps) {
  const rows = steps.map((s) => `  ${s.name.padEnd(5)} ${String(s.px).padStart(3)}px${s.mobilePx !== s.px ? ` (${s.mobilePx}px on phones)`.padEnd(18) : "".padEnd(18)} line ${String(s.lineHeight).padEnd(5)} tracking ${s.tracking}`);
  return rows.join("\n");
}

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) return console.log(USAGE);
  const num = (flag, fallback) => {
    const i = argv.indexOf(flag);
    return i > -1 ? Number(argv[i + 1]) : fallback;
  };
  const options = {
    base: num("--base", 16), ratio: num("--ratio", 1.25), up: num("--up", 6), down: num("--down", 2), fluid: argv.includes("--fluid"),
    mobileRatio: num("--mobile-ratio", 1.2), minWidth: num("--min-width", 360), maxWidth: num("--max-width", 1440),
  };
  const bad = Object.entries(options).find(([k, v]) => k !== "fluid" && !(typeof v === "number" && v > 0)) ||
    (options.ratio <= 1 || options.ratio > 2 ? ["ratio"] : null) || (options.up > 9 || options.down > 3 ? ["up or down"] : null) ||
    (options.maxWidth <= options.minWidth ? ["max-width"] : null);
  if (bad) {
    console.error(`type-scale: check --${String(bad[0]).replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)} (ratio between 1 and 2, up to 9 steps up and 3 down)\n\n${USAGE}`);
    process.exit(2);
  }
  const steps = scale(options);
  if (argv.includes("--json")) console.log(JSON.stringify(steps, null, 2));
  else console.log(`${toCss(steps)}\n\n/*\n${toTable(steps)}\n*/`);
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
