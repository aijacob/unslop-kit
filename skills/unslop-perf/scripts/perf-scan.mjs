#!/usr/bin/env node
// perf-scan: static checks for the usual causes of slow pages, with file and line.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network. It reads HTML; it does not measure a live page.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `perf-scan: static page-speed checks for HTML

  usage: perf-scan <file-or-folder> [--json]

  Every finding is a warning or a note, so the exit code is 0 unless the call is wrong.
  exit codes: 0 done, 2 usage error`;

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", "vendor", "coverage"]);
const KB = 1024;

export function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z_:][-\w:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    if (m.index === 0) continue;
    out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? "";
  }
  return out;
}

export function scanHtml(source, file = "page.html", dir = null) {
  const findings = [];
  const lineOf = (index) => source.slice(0, index).split("\n").length;
  const add = (level, check, line, message) => findings.push({ file, line, level, check, message });
  const html = source.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, " "));
  const isDocument = /<html[\s>]/i.test(html) || /<head[\s>]/i.test(html);
  const headEnd = html.search(/<\/head>/i);

  const size = Buffer.byteLength(source);
  if (size > 500 * KB) add("warn", "html-size", 1, `HTML is ${Math.round(size / KB)} KB. Move inline assets to files that can be cached`);

  if (isDocument && !/<meta\b[^>]*charset/i.test(html.slice(0, 2048))) add("warn", "charset", 1, "No charset meta tag in the first part of <head>");

  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => ({ a: attrs(m[0]), line: lineOf(m.index) }));
  imgs.forEach((img, i) => {
    const src = img.a.src || "";
    if (!(img.a.width && img.a.height)) add("warn", "img-dimensions", img.line, "Image without width and height. The layout shifts when it loads");
    if (i === 0 && isDocument && (img.a.loading || "").toLowerCase() === "lazy") add("warn", "lcp-lazy", img.line, "The first image is lazy-loaded. If it is above the fold, load it eagerly with fetchpriority=\"high\"");
    if (src.startsWith("data:") && src.length > 10 * KB) add("warn", "inline-image", img.line, `Inline base64 image of ${Math.round(src.length / KB)} KB. Serve it as a file`);
    if (dir && src && !/^(https?:)?\/\/|^data:/i.test(src)) {
      const local = path.resolve(dir, src.split(/[?#]/)[0].replace(/^\//, ""));
      try {
        const bytes = fs.statSync(local).size;
        if (bytes > 300 * KB) add("warn", "img-weight", img.line, `${path.basename(local)} is ${Math.round(bytes / KB)} KB. Resize it and serve WebP or AVIF`);
      } catch {}
    }
  });
  if (imgs.length > 3 && !imgs.slice(2).some((i) => (i.a.loading || "").toLowerCase() === "lazy")) {
    add("warn", "img-lazy", imgs[2].line, `${imgs.length} images and none load lazily. Add loading="lazy" to images below the first screen`);
  }

  const scripts = [...html.matchAll(/<script\b([^>]*)>/gi)].map((m) => ({ a: attrs(`<script ${m[1]}>`), index: m.index, line: lineOf(m.index) }));
  for (const s of scripts) {
    if (!s.a.src) continue;
    const type = (s.a.type || "").toLowerCase();
    const blocking = !("async" in s.a) && !("defer" in s.a) && type !== "module" && (type === "" || /javascript/.test(type));
    if (blocking && headEnd > -1 && s.index < headEnd) add("warn", "blocking-script", s.line, `Script in <head> blocks rendering: ${s.a.src.slice(0, 60)}. Add defer or move it to the end of <body>`);
  }
  const hosts = new Set(scripts.map((s) => (/^(?:https?:)?\/\/([^/]+)/i.exec(s.a.src || "") || [])[1]).filter(Boolean));
  if (hosts.size > 5) add("warn", "third-party-scripts", 1, `Scripts load from ${hosts.size} different hosts. Each one costs a connection and main-thread time`);

  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => ({ a: attrs(m[0]), line: lineOf(m.index) }));
  const sheets = links.filter((l) => /stylesheet/i.test(l.a.rel || ""));
  if (sheets.length > 4) add("warn", "stylesheets", sheets[4].line, `${sheets.length} stylesheets block rendering. Combine them or inline the critical part`);
  for (const l of sheets) {
    if (/fonts\.googleapis\.com/i.test(l.a.href || "")) {
      if (!/[?&]display=(swap|optional|fallback)/i.test(l.a.href)) add("warn", "font-display", l.line, "Google Fonts link without display=swap. Text stays invisible while the font loads");
      if (!links.some((p) => /preconnect/i.test(p.a.rel || "") && /fonts\.gstatic\.com/i.test(p.a.href || ""))) add("info", "font-preconnect", l.line, "No preconnect to fonts.gstatic.com");
    }
  }

  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    const at = /@import\s+(url\()?["']?[^;]+;/i.exec(m[1]);
    if (at) add("warn", "css-import", lineOf(m.index + m[0].indexOf(at[0])), "@import in CSS loads one file after another. Use <link> or bundle the file");
    if (Buffer.byteLength(m[1]) > 100 * KB) add("warn", "inline-css-size", lineOf(m.index), `Inline <style> of ${Math.round(Buffer.byteLength(m[1]) / KB)} KB`);
  }
  for (const m of html.matchAll(/<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)) {
    if (Buffer.byteLength(m[1]) > 100 * KB) add("warn", "inline-js-size", lineOf(m.index), `Inline <script> of ${Math.round(Buffer.byteLength(m[1]) / KB)} KB`);
  }

  for (const m of html.matchAll(/<iframe\b[^>]*>/gi)) {
    if ((attrs(m[0]).loading || "").toLowerCase() !== "lazy") add("warn", "iframe-lazy", lineOf(m.index), "Iframe without loading=\"lazy\". Embeds such as maps and video are heavy");
  }
  for (const m of html.matchAll(/<video\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    if ("autoplay" in a && !a.poster) add("warn", "video-poster", lineOf(m.index), "Autoplaying video without a poster image");
    if (!("autoplay" in a) && !a.preload) add("info", "video-preload", lineOf(m.index), "Video without preload. Use preload=\"none\" or \"metadata\"");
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
  for (const f of files) findings.push(...scanHtml(fs.readFileSync(f, "utf8"), path.relative(root, f).split(path.sep).join("/") || path.basename(f), path.dirname(f)));
  return { files: files.length, findings };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) return console.log(USAGE);
  const target = argv.find((a) => !a.startsWith("-"));
  if (!target || !fs.existsSync(target)) {
    console.error(`perf-scan: ${target ? `"${target}" not found` : "missing <file-or-folder>"}\n\n${USAGE}`);
    process.exit(2);
  }
  const { files, findings } = scan(target);
  if (argv.includes("--json")) console.log(JSON.stringify(findings, null, 2));
  else {
    for (const f of findings) console.log(`${f.level.toUpperCase().padEnd(6)} ${f.check.padEnd(20)} ${f.file}:${f.line}  ${f.message}`);
    const n = (l) => findings.filter((f) => f.level === l).length;
    console.log(`${findings.length ? "\n" : ""}${plural(findings.length, "finding")} in ${plural(files, "file")}: ${plural(n("warn"), "warning")}, ${plural(n("info"), "note")}`);
  }
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
