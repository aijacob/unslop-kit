#!/usr/bin/env node
// copy-scan: lists the tells of AI-written copy with file and line.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies. A finding is a prompt to read the line, not a verdict.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `copy-scan: find the tells of AI-written copy

  usage: copy-scan <file-or-folder> [--json] [--only id,id]

  --json        machine-readable findings on stdout
  --only ids    only these checks (${"see the list printed by --list"})
  --list        print every check id and what it looks for
  exit codes: 0 done, 2 usage error`;

const TEXT_EXT = new Set([".html", ".htm", ".md", ".mdx", ".txt", ".php"]);
const CODE_EXT = new Set([".json", ".js", ".jsx", ".ts", ".tsx", ".vue", ".svelte", ".mjs"]);
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", "vendor", "coverage"]);

const words = (list) => new RegExp(`\\b(${list.join("|")})\\b`, "i");

export const CHECKS = [
  { id: "em-dash", why: "Em dash used as a joint. Use a comma, colon, full stop or parentheses", re: /\u2014|\s--\s/ },
  { id: "not-x-but-y", why: "\"Not X, but Y\" construction. Say the positive claim once",
    re: /\bnot (just|only|simply)\b[^.!?]{1,60}\bbut\b|\b(it|this|that)(?:'s| is)\s+not\b[^.!?]{1,50}[,;:.]\s*(it|this|that)(?:'s| is)\b|\bisn'?t (just )?about\b/i },
  { id: "hype", why: "Hype word. Name the concrete result instead",
    re: words(["elevate[sd]?", "elevating", "unlock(s|ed|ing)?", "unleash(es|ed|ing)?", "empower(s|ed|ing)?", "supercharge[sd]?", "revolutioni[sz]e[sd]?", "harness(es|ed|ing)?", "leverag(e|es|ed|ing)", "streamlin(e|es|ed|ing)", "reimagine[sd]?", "game[- ]chang(er|ing)", "next[- ]level", "cutting[- ]edge", "world[- ]class", "seamless(ly)?", "robust", "effortless(ly)?", "holistic", "synerg(y|ies)", "transformative", "state[- ]of[- ]the[- ]art"]) },
  { id: "model-filler", why: "Word models overuse. Use a plain one",
    re: words(["delve[sd]?", "delving", "tapestry", "realm", "landscape", "navigat(e|ing) the", "embark(s|ed|ing)?", "testament", "beacon", "symphony", "intricate", "pivotal", "vibrant", "bustling", "ever[- ]evolving", "in the heart of"]) },
  { id: "stock-opener", why: "Stock opener. Lead with the point",
    re: /\b(in today'?s (fast[- ]paced|digital|modern)|in the (digital|modern) (age|era|world)|whether you'?re an? .{1,30} or an?|imagine a world|say goodbye to|look no further|are you ready to)\b/i },
  { id: "stock-closer", why: "Stock closer. End on the action or the fact",
    re: /\b(in conclusion|in short,|at the end of the day|the possibilities are endless|take your .{1,25} to the next level|the sky'?s the limit)\b/i },
  { id: "rhetorical-opener", why: "Rhetorical question opener. Give the answer",
    re: /(^|[>"'`]\s*)(tired of|ever wondered|what if you could|struggling (with|to)|looking for a way)\b/i },
  { id: "colon-reveal", why: "Colon or question reveal. State it plainly",
    re: /\b(the secret|here'?s the thing|the best part|the result|the catch|the answer)\s*[?:]/i },
  { id: "intensifier", why: "Intensifier that weakens the claim. Cut it",
    re: words(["truly", "incredibly", "absolutely", "literally", "extremely", "super easy", "really (great|good|easy)"]) },
  { id: "exclamation", why: "Exclamation mark. Make it a plain statement", re: /[A-Za-z0-9\u0600-\u06FF]+\)?!(?![=!])|!!/ },
  { id: "greeting", why: "Greeting headline. Name the page or period", re: /\b(welcome back|hey there|hi there|hello there)\b/i },
  { id: "ai-powered", why: "\"AI-powered\". Say what the feature does", re: /\bai[- ]powered\b|\bpowered by ai\b/i },
  { id: "unsourced-proof", why: "Proof with no visible source. Confirm it or remove it",
    re: /\b\d[\d,.]*\s*(k|m)?\+\s*(happy\s+)?(users|teams|customers|students|clients|companies|businesses|members|parents)\b|\b(trusted|loved|used) by (thousands|millions|\d[\d,.]*\+?)(\s+[a-z]+)?|\b\d+x (faster|better|more|cheaper)\b|#1\b|\bnumber one\b/i },
  { id: "false-urgency", why: "Urgency with no data behind it. Keep only a real date",
    re: /\b(only \d+ (spots|seats|places|slots) left|limited time( only)?|act now|hurry|don'?t miss out|last chance|before it'?s too late)\b/i },
  { id: "emoji", why: "Emoji in copy. Keep it only where the brand uses emoji as content", re: /(?![\u00A9\u00AE\u2122])\p{Extended_Pictographic}/u },
  { id: "placeholder", why: "Placeholder text", re: /lorem ipsum|\[(x|name|company|insert[^\]]*)\]|\bTODO\b|\bTBD\b|\bXXX\b/i },
  { id: "generic-button", why: "Generic button. Name the outcome",
    re: /<(button|a)\b[^>]*>\s*(submit|click here|learn more|read more|get started)\s*<\/(button|a)>/i },
  { id: "dot-meta", why: "Meta string joined with middle dots. Pick the one or two facts that matter and write them as words, or give each its own labelled place",
    re: /[^\s\u00B7\u2022]+\s+[\u00B7\u2022]\s+[^\s\u00B7\u2022]+[^\u00B7\u2022]{0,40}\s+[\u00B7\u2022]\s+\S/ },
];

const SMALL = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "in", "of", "on", "or", "the", "to", "vs", "with", "&"]);
export function isTitleCase(text) {
  const w = text.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter((x) => /^[A-Za-z]/.test(x));
  if (w.length < 3) return false;
  const caps = w.filter((x, i) => (i === 0 || !SMALL.has(x.toLowerCase())) && /^[A-Z][a-z]/.test(x));
  const eligible = w.filter((x, i) => i === 0 || !SMALL.has(x.toLowerCase()));
  return caps.length === eligible.length && eligible.length >= 3;
}

// Returns the human-readable text segments of one line, given the file kind and block state.
function segments(line, kind, state) {
  if (kind === "text") {
    let out = "";
    let rest = line;
    while (rest.length) {
      if (state.skip) {
        const end = rest.search(/<\/(script|style)>/i);
        if (end === -1) return [out];
        rest = rest.slice(end).replace(/^<\/(script|style)>/i, "");
        state.skip = false;
        continue;
      }
      const start = rest.search(/<(script|style)\b/i);
      if (start === -1) { out += rest; break; }
      out += rest.slice(0, start);
      rest = rest.slice(start);
      const close = rest.indexOf(">");
      rest = close === -1 ? "" : rest.slice(close + 1);
      state.skip = true;
    }
    if (/^\s*(```|~~~)/.test(out)) state.fence = !state.fence;
    if (state.fence) return [];
    return [out];
  }
  const found = [];
  const strRe = /(["'`])((?:\\.|(?!\1).){8,}?)\1/g;
  let m;
  while ((m = strRe.exec(line))) if (/\s/.test(m[2]) && !/^[\w./-]+$/.test(m[2])) found.push(m[2]);
  const jsx = line.match(/>([^<>{}]*[A-Za-z][^<>{}]*)</g) || [];
  for (const j of jsx) found.push(j.slice(1, -1));
  return found;
}

// Remove tags until none are left, so a tag split around another one cannot survive.
function stripTags(html) {
  let out = html;
  for (let prev = null; out !== prev; ) {
    prev = out;
    out = out.replace(/<[^>]*>/g, "");
  }
  return out;
}

export function scanText(source, file = "input.html") {
  const ext = path.extname(file).toLowerCase();
  const kind = CODE_EXT.has(ext) ? "code" : "text";
  const state = { skip: false, fence: false };
  const findings = [];
  source.split(/\r?\n/).forEach((line, i) => {
    for (const seg of segments(line, kind, state)) {
      if (!seg.trim()) continue;
      // Drop HTML comments, inline code spans and <code> in prose, since commands are not copy.
      const visible = kind === "text" ? seg.replace(/<!--[\s\S]*?--!?>/g, " ").replace(/`[^`]*`/g, " ").replace(/<code\b[^>]*>.*?<\/code\b[^>]*>/gi, " ") : seg;
      for (const c of CHECKS) {
        const target = c.id === "generic-button" ? line : visible.replace(c.id === "exclamation" ? /<[^>]*>/g : /$^/, " ");
        const m = target.match(c.re);
        if (m) findings.push({ file, line: i + 1, check: c.id, match: (c.id === "generic-button" ? m[2] : m[0]).trim().slice(0, 60), why: c.why });
      }
      const h = /<h[1-3]\b[^>]*>(.*?)<\/h[1-3]>/i.exec(line);
      if (h && kind === "text" && isTitleCase(h[1])) {
        findings.push({ file, line: i + 1, check: "title-case", match: stripTags(h[1]).trim().slice(0, 60), why: "Title Case heading. Use sentence case" });
      }
    }
  });
  const seen = new Set();
  return findings.filter((f) => {
    const k = `${f.line}|${f.check}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function walk(target) {
  const stat = fs.statSync(target);
  if (stat.isFile()) return [target];
  const out = [];
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (TEXT_EXT.has(path.extname(entry.name).toLowerCase()) || CODE_EXT.has(path.extname(entry.name).toLowerCase())) out.push(full);
  }
  return out;
}

export function scan(target, only = null) {
  const files = walk(path.resolve(target));
  const root = fs.statSync(target).isDirectory() ? path.resolve(target) : path.dirname(path.resolve(target));
  const all = [];
  for (const f of files) {
    if (/\.min\.|package(-lock)?\.json$/.test(f)) continue;
    const rel = path.relative(root, f) || path.basename(f);
    all.push(...scanText(fs.readFileSync(f, "utf8"), rel).map((x) => ({ ...x, file: rel })));
  }
  return { files: files.length, findings: only ? all.filter((x) => only.includes(x.check)) : all };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) return console.log(USAGE);
  if (argv.includes("--list")) {
    for (const c of CHECKS) console.log(`${c.id.padEnd(18)} ${c.why}`);
    console.log(`${"title-case".padEnd(18)} Title Case heading. Use sentence case`);
    return;
  }
  const json = argv.includes("--json");
  const oi = argv.indexOf("--only");
  const only = oi > -1 ? (argv[oi + 1] || "").split(",").filter(Boolean) : null;
  const target = argv.find((a, i) => !a.startsWith("-") && argv[i - 1] !== "--only");
  if (!target || !fs.existsSync(target)) {
    console.error(`copy-scan: ${target ? `"${target}" not found` : "missing <file-or-folder>"}\n\n${USAGE}`);
    process.exit(2);
  }
  const { files, findings } = scan(target, only);
  if (json) return console.log(JSON.stringify(findings, null, 2));
  for (const f of findings) console.log(`${f.check.padEnd(18)} ${f.file}:${f.line}  "${f.match}"`);
  console.log(`${findings.length ? "\n" : ""}${plural(findings.length, "finding")} in ${plural(files, "file")}`);
  // One line per kind of tell, most frequent first, with what to do about it.
  const kinds = new Map();
  for (const f of findings) kinds.set(f.check, { count: (kinds.get(f.check)?.count || 0) + 1, why: f.why });
  if (kinds.size) console.log("");
  for (const [check, k] of [...kinds].sort((x, y) => y[1].count - x[1].count)) console.log(`${String(k.count).padStart(3)}  ${check.padEnd(18)} ${k.why}`);
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
