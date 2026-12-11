#!/usr/bin/env node
// seo-scan: on-page SEO checks for HTML files, with file and line.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network. Full pages get document checks;
// fragments such as Elementor blocks get content checks only.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `seo-scan: on-page SEO checks for HTML

  usage: seo-scan <file-or-folder> [--json]

  exit codes: 0 no errors, 1 at least one error, 2 usage error`;

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", "vendor", "coverage"]);
const GENERIC_LINK = /^(click here|here|read more|learn more|more|link|this)$/i;

export function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z_:][-\w:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    if (m.index === 0) continue;
    out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  }
  return out;
}

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

export function scanHtml(source, file = "page.html") {
  const findings = [];
  const lineOf = (index) => source.slice(0, index).split("\n").length;
  const add = (level, check, line, message) => findings.push({ file, line, level, check, message });
  const body = source.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, " "));
  const visible = body.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, (c) => c.replace(/[^\n]/g, " "));
  const isDocument = /<html[\s>]/i.test(body) || /<head[\s>]/i.test(body);

  if (isDocument) {
    const htmlTag = /<html\b[^>]*>/i.exec(body);
    if (!htmlTag || !attrs(htmlTag[0]).lang) add("error", "lang", htmlTag ? lineOf(htmlTag.index) : 1, "No lang attribute on <html>");

    const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(body);
    if (!title || !text(title[1])) add("error", "title", title ? lineOf(title.index) : 1, "No <title>");
    else {
      const n = text(title[1]).length;
      if (n < 15 || n > 60) add("warn", "title-length", lineOf(title.index), `Title is ${n} characters. Aim for 15 to 60`);
    }

    const metas = [...body.matchAll(/<meta\b[^>]*>/gi)].map((m) => ({ a: attrs(m[0]), line: lineOf(m.index) }));
    const meta = (key) => metas.find((m) => (m.a.name || m.a.property || "").toLowerCase() === key);
    const desc = meta("description");
    if (!desc || !desc.a.content) add("error", "description", desc ? desc.line : 1, "No meta description");
    else if (desc.a.content.length < 70 || desc.a.content.length > 160) add("warn", "description-length", desc.line, `Meta description is ${desc.a.content.length} characters. Aim for 70 to 160`);

    if (!meta("viewport")) add("error", "viewport", 1, "No viewport meta tag");
    const robots = meta("robots");
    if (robots && /noindex/i.test(robots.a.content || "")) add("warn", "noindex", robots.line, "Page is set to noindex. Remove it if the page should rank");

    const links = [...body.matchAll(/<link\b[^>]*>/gi)].map((m) => attrs(m[0]));
    if (!links.some((l) => (l.rel || "").toLowerCase() === "canonical" && l.href)) add("warn", "canonical", 1, "No canonical link");

    const missingOg = ["og:title", "og:description", "og:image"].filter((k) => !meta(k) || !meta(k).a.content);
    if (missingOg.length) add("warn", "open-graph", 1, `Missing ${missingOg.join(", ")}`);
    if (!meta("twitter:card")) add("info", "twitter-card", 1, "No twitter:card meta tag");

    const ld = [...body.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    if (!ld.length) add("info", "structured-data", 1, "No JSON-LD structured data");
    for (const block of ld) {
      try {
        JSON.parse(block[1]);
      } catch (err) {
        add("error", "structured-data", lineOf(block.index), `JSON-LD does not parse: ${err.message.slice(0, 60)}`);
      }
    }
  }

  const headings = [...visible.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({ level: Number(m[1]), text: text(m[2]), line: lineOf(m.index) }));
  const h1s = headings.filter((h) => h.level === 1);
  if (isDocument && !h1s.length) add("error", "h1", 1, "No <h1>");
  if (h1s.length > 1) add("warn", "h1", h1s[1].line, `${h1s.length} <h1> elements. Use one per page`);
  for (const h of headings) if (!h.text) add("warn", "empty-heading", h.line, `Empty <h${h.level}>`);
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level > headings[i - 1].level + 1) add("warn", "heading-order", headings[i].line, `<h${headings[i - 1].level}> is followed by <h${headings[i].level}>. Do not skip levels`);
  }

  for (const m of visible.matchAll(/<img\b[^>]*>/gi)) {
    if (!("alt" in attrs(m[0]))) add("error", "img-alt", lineOf(m.index), "Image without an alt attribute. Describe it, or use alt=\"\" if it is decorative");
  }

  for (const m of visible.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const a = attrs(`<a ${m[1]}>`);
    const label = text(m[2]) || a["aria-label"] || (/<img\b[^>]*\balt\s*=\s*["'][^"']+/i.test(m[2]) ? "image" : "");
    const line = lineOf(m.index);
    if ("href" in a && (a.href === "" || a.href === "#" || /^javascript:/i.test(a.href))) add("warn", "empty-link", line, `Link goes nowhere (href="${a.href}")`);
    if (!label) add("warn", "link-text", line, "Link has no text or label");
    else if (GENERIC_LINK.test(label)) add("warn", "link-text", line, `Link text "${label}" says nothing about the destination`);
  }
  return findings;
}

function walk(target, out = []) {
  if (fs.statSync(target).isFile()) return [target];
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.html?$/i.test(entry.name)) out.push(full);
  }
  return out;
}

export function scan(target) {
  const abs = path.resolve(target);
  const root = fs.statSync(abs).isDirectory() ? abs : path.dirname(abs);
  const files = walk(abs);
  const findings = [];
  for (const f of files) findings.push(...scanHtml(fs.readFileSync(f, "utf8"), path.relative(root, f).split(path.sep).join("/") || path.basename(f)));
  return { files: files.length, findings };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) return console.log(USAGE);
  const target = argv.find((a) => !a.startsWith("-"));
  if (!target || !fs.existsSync(target)) {
    console.error(`seo-scan: ${target ? `"${target}" not found` : "missing <file-or-folder>"}\n\n${USAGE}`);
    process.exit(2);
  }
  const { files, findings } = scan(target);
  if (argv.includes("--json")) console.log(JSON.stringify(findings, null, 2));
  else {
    for (const f of findings) console.log(`${f.level.toUpperCase().padEnd(6)} ${f.check.padEnd(20)} ${f.file}:${f.line}  ${f.message}`);
    const n = (l) => findings.filter((f) => f.level === l).length;
    console.log(`${findings.length ? "\n" : ""}${plural(findings.length, "finding")} in ${plural(files, "file")}: ${plural(n("error"), "error")}, ${plural(n("warn"), "warning")}, ${plural(n("info"), "note")}`);
  }
  // Let piped output drain before exiting, or large --json output is cut off at 64 KB.
  process.exitCode = findings.some((f) => f.level === "error") ? 1 : 0;
  process.stdout.write("", () => process.exit(process.exitCode));
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
