#!/usr/bin/env node
// gate: runs every unslop-kit scanner that is installed next to this skill and gives one verdict.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network. It reads files and changes nothing.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const USAGE = `gate: one pass or fail verdict from every installed unslop-kit scanner

  usage: gate <file-or-folder> [--strict] [--only design,copy,security,seo,perf] [--json] [--max N]

  --strict   warnings fail the gate too
  --only     run only these checks
  --max N    findings to print per check (default 12)
  exit codes: 0 pass, 1 fail, 2 usage error

  A check whose skill is not installed is reported as "not installed", and one that found no file it
  can read as "nothing read". Neither is ever a pass, and a run where nothing was read fails.`;

const here = path.dirname(fileURLToPath(import.meta.url));
const skills = path.resolve(here, "..", "..");

// Copy tells that only warn: they need a human call more often than the rest.
const COPY_WARN = new Set(["emoji", "title-case", "intensifier", "generic-button", "dot-meta"]);

export const CHECKS = [
  { id: "design", skill: "unslop-pro", script: "scripts/slop-scan.mjs",
    run: (out) => out.findings.map((f) => ({ level: f.level, file: f.file, line: f.line, rule: f.check, message: f.why })) },
  { id: "copy", skill: "unslop-copy", script: "scripts/copy-scan.mjs",
    run: (out) => out.findings.map((f) => ({ level: COPY_WARN.has(f.check) ? "warn" : "block", file: f.file, line: f.line, rule: f.check, message: `"${f.match}" ${f.why}` })) },
  { id: "security", skill: "unslop-security", script: "scripts/secret-scan.mjs",
    run: (out) => out.findings.map((f) => ({ level: f.severity === "high" ? "block" : "warn", file: f.file, line: f.line, rule: f.check, message: f.why })) },
  { id: "seo", skill: "unslop-seo", script: "scripts/seo-scan.mjs",
    run: (out) => out.findings.filter((f) => f.level !== "info").map((f) => ({ level: f.level === "error" ? "block" : "warn", file: f.file, line: f.line, rule: f.check, message: f.message })) },
  { id: "perf", skill: "unslop-perf", script: "scripts/perf-scan.mjs",
    run: (out) => out.findings.filter((f) => f.level !== "info").map((f) => ({ level: "warn", file: f.file, line: f.line, rule: f.check, message: f.message })) },
];

// A score out of 100 for one area: a blocking finding costs 15 points, a warning 3.
// It is a way to see progress between passes, not a grade of the design.
export const score = (blocks = 0, warns = 0) => Math.max(0, 100 - blocks * 15 - warns * 3);

export async function runGate(target, { only = null, strict = false, skillsDir = skills } = {}) {
  const results = [];
  for (const check of CHECKS) {
    if (only && !only.includes(check.id)) continue;
    const file = path.join(skillsDir, check.skill, check.script);
    if (!fs.existsSync(file)) {
      results.push({ id: check.id, skill: check.skill, status: "not installed", findings: [] });
      continue;
    }
    try {
      const mod = await import(pathToFileURL(file).href);
      const out = mod.scan(target), findings = check.run(out);
      if (!out.files) {
        results.push({ id: check.id, skill: check.skill, status: "nothing read", files: 0, findings: [] });
        continue;
      }
      const blocks = findings.filter((f) => f.level === "block").length;
      const warns = findings.length - blocks;
      results.push({ id: check.id, skill: check.skill, status: blocks || (strict && warns) ? "fail" : warns ? "warn" : "pass", files: out.files, ...(out.receipt ? { receipt: out.receipt } : {}), ...(out.allowed?.length ? { allowed: out.allowed.length } : {}), blocks, warns, score: score(blocks, warns), findings });
    } catch (err) {
      results.push({ id: check.id, skill: check.skill, status: "error", error: err.message, findings: [] });
    }
  }
  const ran = results.filter((r) => r.status !== "not installed" && r.status !== "nothing read");
  const pass = ran.length > 0 && ran.every((r) => r.status === "pass" || r.status === "warn");
  const scored = ran.filter((r) => typeof r.score === "number");
  const overall = scored.length ? Math.round(scored.reduce((a, r) => a + r.score, 0) / scored.length) : null;
  return { pass, strict, score: overall, results };
}

// First sentence of a message, cut to fit one terminal line.
function brief(message, max = 64) {
  const first = String(message).split(/\. (?=[A-Z])/)[0];
  return first.length > max ? `${first.slice(0, max - 3)}...` : first;
}

async function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) return console.log(USAGE);
  const value = (flag) => {
    const i = argv.indexOf(flag);
    return i > -1 ? argv[i + 1] : null;
  };
  const only = value("--only") ? value("--only").split(",").map((s) => s.trim()).filter(Boolean) : null;
  const max = Number(value("--max")) || 12;
  const target = argv.find((a, i) => !a.startsWith("-") && !["--only", "--max"].includes(argv[i - 1]));
  const unknown = (only || []).filter((id) => !CHECKS.some((c) => c.id === id));
  if (!target || !fs.existsSync(target) || unknown.length) {
    console.error(`gate: ${unknown.length ? `unknown check "${unknown[0]}"` : target ? `"${target}" not found` : "missing <file-or-folder>"}\n\n${USAGE}`);
    process.exit(2);
  }
  const strict = argv.includes("--strict");
  const out = await runGate(target, { only, strict });
  if (argv.includes("--json")) console.log(JSON.stringify(out, null, 2));
  else {
    console.log(`unslop gate: ${target}${strict ? " (strict)" : ""}\n`);
    for (const r of out.results) {
      const counts = r.status === "not installed" ? `install the ${r.skill} skill to run this check` : r.status === "nothing read" ? "no file here that this check can read" : r.status === "error" ? r.error : `${r.blocks} blocking, ${r.warns} warning${r.warns === 1 ? "" : "s"}, ${r.files} file${r.files === 1 ? "" : "s"} read${r.allowed ? `, ${r.allowed} allowed by .unslop/scan.json` : ""}`;
      const mark = typeof r.score === "number" ? `${String(r.score).padStart(3)}/100  ` : "         ";
      console.log(`${r.status.toUpperCase().padEnd(14)} ${r.id.padEnd(9)} ${mark}${counts}`);
    }
    for (const r of out.results) {
      if (!r.findings.length) continue;
      console.log(`\n${r.id}`);
      const sorted = [...r.findings].sort((a, b) => (a.level === b.level ? 0 : a.level === "block" ? -1 : 1));
      for (const f of sorted.slice(0, max)) console.log(`  ${f.level === "block" ? "BLOCK" : "warn "} ${String(f.rule).padEnd(22)} ${f.file}${f.line ? ":" + f.line : ""}  ${brief(f.message)}`);
      if (sorted.length > max) console.log(`  and ${sorted.length - max} more. Run the ${r.skill} scanner for the full list`);
    }
    const missing = out.results.filter((r) => r.status === "not installed" || r.status === "nothing read").map((r) => r.id);
    if (!out.results.some((r) => r.files)) console.log("\nNothing was read, so there is nothing to pass. Point the gate at the source of the page.");
    console.log(`\n${out.pass ? "PASS" : "FAIL"}${out.score === null ? "" : `  score ${out.score}/100`}${missing.length ? `  (not checked: ${missing.join(", ")})` : ""}`);
  }
  // Let piped output drain before exiting, or large --json output is cut off at 64 KB.
  process.exitCode = out.pass ? 0 : 1;
  process.stdout.write("", () => process.exit(process.exitCode));
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) await main(process.argv.slice(2));
