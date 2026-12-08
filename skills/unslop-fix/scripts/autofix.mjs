#!/usr/bin/env node
// autofix: applies the small set of fixes that are safe to make without judgement.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network. It shows what it would change and writes
// nothing unless you pass --write. Every fix is idempotent: running it twice changes nothing more.
// Everything that needs taste or facts (copy, color, layout, hierarchy) is left to the skills.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `autofix: safe mechanical fixes for HTML and CSS

  usage: autofix <file-or-folder> [--write] [--backup] [--only id,id] [--lang CODE] [--json]

  --write       apply the fixes (default: only list them)
  --backup      with --write, keep the original next to each file as <name>.bak
  --only IDS    apply only these fixes
  --lang CODE   also set <html lang="CODE"> where it is missing, for example --lang en
  --list        print every fix and what it does
  exit codes: 0 done, 2 usage error`;

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", "vendor", "coverage"]);
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const SAFE_PROPS = ["color", "background-color", "border-color", "opacity", "transform"];
const REDUCED = `@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}`;

const isHtml = (file) => /\.html?$/i.test(file);
const hasAttr = (tag, name) => new RegExp(`\\s${name}(\\s*=|\\s|>|/)`, "i").test(tag);

export const FIXES = [
  {
    id: "transition-all", what: "transition: all becomes a named list of cheap properties",
    run(text) {
      let n = 0;
      let out = text.replace(/(transition\s*:\s*)all\b([^;}"'<]*)/gi, (whole, head, rest) => {
        const timing = rest.trim();
        if (!timing || timing.includes(",")) return whole;
        n++;
        return head + SAFE_PROPS.map((p) => `${p} ${timing}`).join(", ");
      });
      out = out.replace(/(transition-property\s*:\s*)all\b/gi, (whole, head) => { n++; return head + SAFE_PROPS.join(", "); });
      return { text: out, count: n };
    },
  },
  {
    id: "ease-in", what: "ease-in on transitions becomes one ease-out curve",
    run(text) {
      let n = 0;
      const out = text.replace(/transition[\w-]*\s*:[^;}"'<]*/gi, (decl) => decl.replace(/\bease-in\b(?!-)/g, () => { n++; return EASE; }));
      return { text: out, count: n };
    },
  },
  {
    id: "reduced-motion", what: "adds a prefers-reduced-motion rule where motion has none",
    run(text, file) {
      if (!/(transition|animation)[\w-]*\s*:|@keyframes/i.test(text) || /prefers-reduced-motion/i.test(text)) return { text, count: 0 };
      if (!isHtml(file)) return { text: `${text.replace(/\s*$/, "")}\n\n${REDUCED}\n`, count: 1 };
      const at = text.toLowerCase().lastIndexOf("</style>");
      if (at === -1) return { text, count: 0 };
      const lineStart = text.lastIndexOf("\n", at) + 1;
      const indent = /^\s*/.exec(text.slice(lineStart, at))[0];
      const block = REDUCED.split("\n").map((l) => `${indent}  ${l}`).join("\n");
      const before = text.slice(0, lineStart).replace(/\s*$/, "\n");
      return { text: `${before}${block}\n${text.slice(lineStart)}`, count: 1 };
    },
  },
  {
    id: "img-lazy", html: true, what: "images after the first get loading=\"lazy\" and decoding=\"async\"",
    run(text) {
      let n = 0, index = 0;
      const out = text.replace(/<img\b[^>]*>/gi, (tag) => {
        if (index++ === 0 || hasAttr(tag, "loading")) return tag;
        n++;
        const extra = ` loading="lazy"${hasAttr(tag, "decoding") ? "" : ' decoding="async"'}`;
        return tag.replace(/\s*\/?>$/, (end) => `${extra}${end.includes("/") ? " />" : ">"}`);
      });
      return { text: out, count: n };
    },
  },
  {
    id: "iframe-lazy", html: true, what: "iframes get loading=\"lazy\"",
    run(text) {
      let n = 0;
      const out = text.replace(/<iframe\b[^>]*>/gi, (tag) => {
        if (hasAttr(tag, "loading")) return tag;
        n++;
        return tag.replace(/>$/, ' loading="lazy">');
      });
      return { text: out, count: n };
    },
  },
  {
    id: "charset", html: true, what: "adds <meta charset=\"utf-8\"> where it is missing",
    run(text) {
      const head = /<head\b[^>]*>/i.exec(text);
      if (!head || /<meta\b[^>]*charset/i.test(text)) return { text, count: 0 };
      const at = head.index + head[0].length;
      const indent = (/\n([ \t]*)\S/.exec(text.slice(at)) || [, "  "])[1];
      return { text: `${text.slice(0, at)}\n${indent}<meta charset="utf-8">${text.slice(at)}`, count: 1 };
    },
  },
  {
    id: "viewport", html: true, what: "adds the viewport meta tag where it is missing",
    run(text) {
      const head = /<head\b[^>]*>/i.exec(text);
      if (!head || /<meta\b[^>]*name\s*=\s*["']?viewport/i.test(text)) return { text, count: 0 };
      const charset = /<meta\b[^>]*charset[^>]*>/i.exec(text);
      const at = charset ? charset.index + charset[0].length : head.index + head[0].length;
      const indent = (/\n([ \t]*)\S/.exec(text.slice(at)) || [, "  "])[1];
      return { text: `${text.slice(0, at)}\n${indent}<meta name="viewport" content="width=device-width, initial-scale=1">${text.slice(at)}`, count: 1 };
    },
  },
  {
    id: "lang", html: true, needsLang: true, what: "sets <html lang> where it is missing (only with --lang)",
    run(text, file, { lang }) {
      if (!lang) return { text, count: 0 };
      const tag = /<html\b[^>]*>/i.exec(text);
      if (!tag || hasAttr(tag[0], "lang")) return { text, count: 0 };
      return { text: text.slice(0, tag.index) + tag[0].replace(/^<html/i, `<html lang="${lang}"`) + text.slice(tag.index + tag[0].length), count: 1 };
    },
  },
];

// Applies the fixes to one file's text. Pure: returns the new text and what changed.
export function fixText(text, file = "page.html", { only = null, lang = null } = {}) {
  const changes = [];
  let current = text;
  for (const fix of FIXES) {
    if (only && !only.includes(fix.id)) continue;
    if (fix.html && !isHtml(file)) continue;
    const result = fix.run(current, file, { lang });
    if (result.count > 0 && result.text !== current) {
      changes.push({ id: fix.id, count: result.count, what: fix.what });
      current = result.text;
    }
  }
  return { text: current, changes };
}

function walk(target, out = []) {
  if (fs.statSync(target).isFile()) return [target];
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(html?|css)$/i.test(entry.name) && !/\.min\./.test(entry.name)) out.push(full);
  }
  return out;
}

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) return console.log(USAGE);
  if (argv.includes("--list")) return FIXES.forEach((f) => console.log(`${f.id.padEnd(16)} ${f.what}`));
  const value = (flag) => {
    const i = argv.indexOf(flag);
    return i > -1 ? argv[i + 1] : null;
  };
  const only = value("--only") ? value("--only").split(",").map((s) => s.trim()).filter(Boolean) : null;
  const lang = value("--lang");
  const target = argv.find((a, i) => !a.startsWith("-") && !["--only", "--lang"].includes(argv[i - 1]));
  const unknown = (only || []).filter((id) => !FIXES.some((f) => f.id === id));
  if (!target || !fs.existsSync(target) || unknown.length || (lang !== null && !/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(lang || ""))) {
    console.error(`autofix: ${unknown.length ? `unknown fix "${unknown[0]}"` : lang !== null && target && fs.existsSync(target) ? "--lang needs a language code such as en or ar-AE" : target ? `"${target}" not found` : "missing <file-or-folder>"}\n\n${USAGE}`);
    process.exit(2);
  }
  const write = argv.includes("--write");
  const root = fs.statSync(target).isDirectory() ? path.resolve(target) : path.dirname(path.resolve(target));
  const results = [];
  for (const file of walk(path.resolve(target))) {
    const before = fs.readFileSync(file, "utf8");
    const { text, changes } = fixText(before, file, { only, lang });
    if (!changes.length) continue;
    if (write) {
      if (argv.includes("--backup")) fs.writeFileSync(`${file}.bak`, before);
      fs.writeFileSync(file, text);
    }
    results.push({ file: path.relative(root, file).split(path.sep).join("/") || path.basename(file), changes });
  }
  if (argv.includes("--json")) return console.log(JSON.stringify({ written: write, results }, null, 2));
  for (const r of results) {
    console.log(r.file);
    for (const c of r.changes) console.log(`  ${write ? "fixed" : "would fix"}  ${c.id.padEnd(16)} ${c.count > 1 ? `${c.count} places: ` : ""}${c.what}`);
  }
  const total = results.reduce((n, r) => n + r.changes.reduce((m, c) => m + c.count, 0), 0);
  console.log(`${results.length ? "\n" : ""}${total} fix${total === 1 ? "" : "es"} ${write ? "applied" : "available"} in ${results.length} file${results.length === 1 ? "" : "s"}${!write && total ? ". Run again with --write to apply them" : ""}`);
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
