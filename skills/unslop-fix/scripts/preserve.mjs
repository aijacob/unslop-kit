#!/usr/bin/env node
// preserve: records what a page does before a redesign, then proves the redesign kept it.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network. It reads files and writes only the snapshot.
//
// A visual fix may change every class and color. It may not drop a link, rename a field,
// detach a handler or lose a heading. Take a snapshot first, check it after.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `preserve: prove a redesign kept every link, field, handler and heading

  usage: preserve snapshot <file-or-folder> [--out .unslop/preserve.json]
         preserve check    <file-or-folder> [--against .unslop/preserve.json] [--json]

  snapshot   record what the markup does, before you change it
  check      compare the markup now with the snapshot; anything missing fails
  exit codes: 0 nothing lost, 1 something was lost, 2 usage error`;

const EXT = /\.(html?|php|vue|svelte|jsx|tsx|astro)$/i;
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", ".nuxt", "vendor", "coverage", ".unslop"]);

// What each kind of item means, in the words the report uses.
export const KINDS = {
  link: "link", form: "form", field: "form field", button: "button", id: "id",
  heading: "heading", script: "script", handler: "event handler", label: "accessible label",
};

const attr = (tag, name) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|\\{([^}]*)\\}|([^\\s>]+))`, "i").exec(tag);
  return m ? (m[1] ?? m[2] ?? m[3] ?? m[4] ?? "").trim() : null;
};
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\{[^}]*\}/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

// Everything a page does that a visual change must not break, as a sorted list of strings.
export function inventory(source) {
  const items = new Set();
  const add = (kind, value) => value && items.add(`${kind}: ${value}`);
  const body = source.replace(/<!--[\s\S]*?-->/g, "").replace(/<style\b[\s\S]*?<\/style>/gi, "");
  for (const m of body.matchAll(/<a\b[^>]*>/gi)) add("link", attr(m[0], "href"));
  for (const m of body.matchAll(/<form\b[^>]*>/gi)) add("form", `${(attr(m[0], "method") || "get").toLowerCase()} ${attr(m[0], "action") || "(this page)"}`);
  for (const m of body.matchAll(/<(input|select|textarea)\b[^>]*>/gi)) {
    const name = attr(m[0], "name") || attr(m[0], "id");
    if (name) add("field", `${name} (${m[1].toLowerCase() === "input" ? (attr(m[0], "type") || "text").toLowerCase() : m[1].toLowerCase()})`);
  }
  for (const m of body.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) add("button", `${(attr(m[0], "type") || "submit").toLowerCase()} "${text(m[2]) || attr(m[0], "aria-label") || "(icon)"}"`);
  for (const m of body.matchAll(/<[a-z][\w-]*\b[^>]*>/gi)) {
    const tag = m[0];
    const id = attr(tag, "id");
    if (id && !/^\{|\$\{/.test(id)) add("id", id);
    for (const h of tag.matchAll(/\s(on[a-z]+|on[A-Z]\w+|@[a-z][\w.:-]*|v-on:[\w.-]+|on:[\w|-]+|\(\w+\))\s*=/g)) add("handler", `${h[1]} on <${/^<([a-z][\w-]*)/i.exec(tag)[1].toLowerCase()}${id ? `#${id}` : ""}>`);
    const label = attr(tag, "aria-label");
    if (label && !/^\{/.test(label)) add("label", label);
  }
  for (const m of body.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)) add("heading", `h${m[1]} "${text(m[2]).slice(0, 80)}"`);
  for (const m of source.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)) add("script", m[1]);
  return [...items].sort();
}

function walk(target, out = []) {
  if (fs.statSync(target).isFile()) return [target];
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (EXT.test(entry.name) && !/\.min\./.test(entry.name)) out.push(full);
  }
  return out;
}

export function snapshot(target) {
  const abs = path.resolve(target);
  const root = fs.statSync(abs).isDirectory() ? abs : path.dirname(abs);
  const files = {};
  for (const f of walk(abs)) files[path.relative(root, f).split(path.sep).join("/") || path.basename(f)] = inventory(fs.readFileSync(f, "utf8"));
  return { target: path.basename(abs), taken: new Date().toISOString(), files };
}

// Items in the snapshot that are gone now. Items that were added are listed too, but do not fail.
export function diff(before, after) {
  const lost = [], added = [];
  for (const [file, items] of Object.entries(before.files)) {
    const now = new Set(after.files[file] || []);
    if (!after.files[file]) { lost.push({ file, item: "the whole file" }); continue; }
    for (const item of items) if (!now.has(item)) lost.push({ file, item });
    const was = new Set(items);
    for (const item of after.files[file]) if (!was.has(item)) added.push({ file, item });
  }
  return { pass: lost.length === 0, lost, added };
}

function main(argv) {
  const [cmd, target] = argv;
  if (!cmd || argv.includes("--help") || argv.includes("-h") || !["snapshot", "check"].includes(cmd) || !target || !fs.existsSync(target)) {
    console.error(target && !fs.existsSync(target) ? `preserve: "${target}" not found\n\n${USAGE}` : USAGE);
    process.exit(cmd === "--help" || cmd === "-h" ? 0 : 2);
  }
  const value = (flag, fallback) => { const i = argv.indexOf(flag); return i > -1 && argv[i + 1] ? argv[i + 1] : fallback; };
  if (cmd === "snapshot") {
    const out = value("--out", path.join(".unslop", "preserve.json"));
    const snap = snapshot(target);
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
    fs.writeFileSync(out, JSON.stringify(snap, null, 2));
    const count = Object.values(snap.files).reduce((a, l) => a + l.length, 0);
    console.log(`preserve: ${count} items in ${Object.keys(snap.files).length} files recorded in ${out}`);
    return;
  }
  const from = value("--against", path.join(".unslop", "preserve.json"));
  if (!fs.existsSync(from)) {
    console.error(`preserve: no snapshot at ${from}. Run "preserve snapshot ${target}" before changing anything.`);
    process.exit(2);
  }
  const result = diff(JSON.parse(fs.readFileSync(from, "utf8")), snapshot(target));
  if (argv.includes("--json")) console.log(JSON.stringify(result, null, 2));
  else {
    for (const l of result.lost) console.log(`LOST   ${l.file}  ${l.item}`);
    for (const a of result.added.slice(0, 20)) console.log(`added  ${a.file}  ${a.item}`);
    console.log(`\n${result.pass ? "PASS" : "FAIL"}  ${result.lost.length} lost, ${result.added.length} added`);
    if (!result.pass) console.log("Put back what was lost, or say in the handover why it had to go and who agreed.");
  }
  // Let piped output drain before exiting, or large --json output is cut off at 64 KB.
  process.exitCode = result.pass ? 0 : 1;
  process.stdout.write("", () => process.exit(process.exitCode));
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
