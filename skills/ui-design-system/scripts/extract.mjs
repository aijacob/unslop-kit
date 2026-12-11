#!/usr/bin/env node
// extract: inventories the design values a codebase actually uses.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies. Reads CSS, SCSS, HTML, PHP, JS/TS, JSX/TSX, Vue and Svelte.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `extract: inventory colors, type, spacing, radii, shadows and motion

  usage: extract <file-or-folder> [--json] [--top N]

  --json   machine-readable inventory on stdout
  --top N  rows per table in the markdown report (default 20)
  exit codes: 0 done, 2 usage error`;

const EXT = new Set([".css", ".scss", ".sass", ".less", ".html", ".htm", ".php", ".js", ".mjs", ".jsx", ".ts", ".tsx", ".vue", ".svelte"]);
const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", "vendor", "coverage"]);

export function toRgb(value) {
  const s = value.trim().toLowerCase();
  let m = /^#([0-9a-f]{3,8})$/.exec(s);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1);
  }
  m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(s);
  if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : +m[4]];
  m = /^hsla?\(\s*([\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%(?:[\s,/]+([\d.]+%?))?\s*\)$/.exec(s);
  if (m) {
    const h = +m[1] / 360, sat = +m[2] / 100, l = +m[3] / 100;
    const q = l < 0.5 ? l * (1 + sat) : l + sat - l * sat, p = 2 * l - q;
    const f = (t) => {
      t = (t + 1) % 1;
      return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
    };
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((x) => Math.round(x * 255)).concat(m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : +m[4]);
  }
  return null;
}

export const hex = ([r, g, b]) => "#" + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 * 0.3 + (a[1] - b[1]) ** 2 * 0.59 + (a[2] - b[2]) ** 2 * 0.11);

function count(map, key, file) {
  const e = map.get(key) || { value: key, count: 0, files: new Set() };
  e.count++;
  e.files.add(file);
  map.set(key, e);
}

export function inventory(sources) {
  const colors = new Map(), sizes = new Map(), families = new Map(), weights = new Map(), spacing = new Map(),
    radii = new Map(), shadows = new Map(), durations = new Map(), easings = new Map(), vars = new Map();
  for (const [file, text] of sources) {
    for (const m of text.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/g)) {
      if (text[m.index - 1] === "&") continue; // an HTML entity like &#039;, not a color
      const rgb = toRgb(m[0]);
      if (rgb) count(colors, rgb[3] < 1 ? `${hex(rgb)} @ ${Math.round(rgb[3] * 100)}%` : hex(rgb), file);
    }
    const decl = (prop, re) => [...text.matchAll(new RegExp(`(?:^|[;{\\s"'])${prop}\\s*:\\s*((?:[^;}\\n"']|'[^'\\n]*'|"[^"\\n;>=]*")+)`, "gi"))].map((m) => m[1].trim()).filter((v) => !re || re.test(v));
    for (const v of decl("font-size")) count(sizes, v, file);
    for (const v of decl("font-family")) count(families, v.split(",")[0].replace(/["']/g, "").trim(), file);
    for (const v of decl("font-weight")) count(weights, v, file);
    for (const p of ["margin", "margin-top", "margin-bottom", "margin-left", "margin-right", "padding", "padding-top", "padding-bottom", "padding-left", "padding-right", "gap", "row-gap", "column-gap"]) {
      for (const v of decl(p)) for (const n of v.match(/-?[\d.]+(px|rem|em)\b/g) || []) count(spacing, n.replace(/^-/, ""), file);
    }
    for (const v of decl("border-radius")) count(radii, v, file);
    for (const v of decl("box-shadow")) if (v !== "none") count(shadows, v, file);
    for (const v of [...decl("transition"), ...decl("transition-duration"), ...decl("animation"), ...decl("animation-duration")]) {
      for (const d of v.match(/(?<![\w.-])(?:\d+(?:\.\d+)?|\.\d+)m?s\b/g) || []) count(durations, d, file);
      for (const e of v.match(/cubic-bezier\([^)]*\)|\bease(-in-out|-in|-out)?\b|\blinear\b/g) || []) count(easings, e, file);
    }
    for (const m of text.matchAll(/(--[\w-]+)\s*:\s*([^;}\n]+)/g)) count(vars, `${m[1]}: ${m[2].trim()}`, file);
  }
  const list = (map) => [...map.values()].sort((a, b) => b.count - a.count).map((e) => ({ value: e.value, count: e.count, files: e.files.size }));
  const colorList = list(colors);
  const near = [];
  const solid = colorList.filter((c) => !c.value.includes("@"));
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
    const d = dist(toRgb(solid[i].value), toRgb(solid[j].value));
    if (d > 0 && d < 10) near.push({ keep: solid[i].value, merge: solid[j].value, uses: solid[j].count });
  }
  const px = (v) => (v.endsWith("rem") || v.endsWith("em") ? parseFloat(v) * 16 : parseFloat(v));
  const offGrid = list(spacing).filter((s) => px(s.value) % 4 !== 0 && px(s.value) > 2);
  return {
    colors: colorList, nearDuplicateColors: near, fontSizes: list(sizes), fontFamilies: list(families), fontWeights: list(weights),
    spacing: list(spacing), offGridSpacing: offGrid, radii: list(radii), shadows: list(shadows), durations: list(durations),
    easings: list(easings), customProperties: list(vars),
  };
}

function walk(target) {
  if (fs.statSync(target).isFile()) return [target];
  const out = [];
  for (const e of fs.readdirSync(target, { withFileTypes: true })) {
    if (e.name.startsWith(".") || SKIP.has(e.name)) continue;
    const full = path.join(target, e.name);
    if (e.isDirectory()) out.push(...walk(full));
    else if (EXT.has(path.extname(e.name).toLowerCase()) && !/\.min\./.test(e.name)) out.push(full);
  }
  return out;
}

function table(title, rows, top, note = "") {
  if (!rows.length) return `## ${title}\n\nNone found.\n`;
  const body = rows.slice(0, top).map((r) => `| \`${r.value}\` | ${r.count} | ${r.files} |`).join("\n");
  const more = rows.length > top ? `\n\n${rows.length - top} more not shown.` : "";
  return `## ${title}\n\n${note}${note ? "\n\n" : ""}| Value | Uses | Files |\n|---|---|---|\n${body}${more}\n`;
}

function main(argv) {
  if (!argv.length || argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    process.exit(argv.length ? 0 : 2);
  }
  const ti = argv.indexOf("--top");
  const top = ti > -1 ? Number(argv[ti + 1]) || 20 : 20;
  const target = argv.find((a, i) => !a.startsWith("-") && argv[i - 1] !== "--top");
  if (!target || !fs.existsSync(target)) {
    console.error(`extract: ${target ? `"${target}" not found` : "missing <file-or-folder>"}\n\n${USAGE}`);
    process.exit(2);
  }
  const root = fs.statSync(target).isDirectory() ? path.resolve(target) : path.dirname(path.resolve(target));
  const files = walk(path.resolve(target));
  const inv = inventory(files.map((f) => [path.relative(root, f) || path.basename(f), fs.readFileSync(f, "utf8")]));
  if (argv.includes("--json")) return console.log(JSON.stringify(inv, null, 2));
  const near = inv.nearDuplicateColors.length
    ? `## Near-duplicate colors\n\nThese pairs are almost the same color. Each is usually one intended value typed twice.\n\n| Keep | Merge | Uses of merged |\n|---|---|---|\n${inv.nearDuplicateColors.slice(0, top).map((n) => `| \`${n.keep}\` | \`${n.merge}\` | ${n.uses} |`).join("\n")}\n`
    : "## Near-duplicate colors\n\nNone found.\n";
  console.log([
    `# Design inventory\n\n${files.length} files scanned in \`${target}\`.\n`,
    table("Colors", inv.colors, top), near,
    table("Font families", inv.fontFamilies, top), table("Font sizes", inv.fontSizes, top), table("Font weights", inv.fontWeights, top),
    table("Spacing", inv.spacing, top), table("Spacing off the 4px grid", inv.offGridSpacing, top, "Values that are not multiples of 4px (rem and em counted at 16px)."),
    table("Radii", inv.radii, top), table("Shadows", inv.shadows, top), table("Durations", inv.durations, top), table("Easings", inv.easings, top),
    table("Custom properties", inv.customProperties, top),
  ].join("\n"));
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
