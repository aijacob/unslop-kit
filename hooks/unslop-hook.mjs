#!/usr/bin/env node
// unslop-hook: runs the kit's scanners on their own while an agent edits UI.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network. It reads the edited files and changes none of them.
//
//   post   after each Write or Edit: scans that one file for design tells and tells the agent
//   stop   when the agent tries to finish: runs the gate on every file edited this session
//          and sends the agent back to fix blocking findings, at most three times
//
// Turn it off for a session with UNSLOP_HOOKS=off. UNSLOP_HOOK_LEVEL=warn also reports warnings
// after each edit. UNSLOP_GATE_ONLY=design,copy,security,seo,perf picks the gate checks.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const skills = path.resolve(here, "..", "skills");
export const UI = /\.(html?|css|scss|less|php|vue|svelte|jsx|tsx|astro|mdx|liquid|twig|erb|hbs|njk|ejs|cshtml)$/i;
export const COPY = /\.(mdx?)$/i;
export const MAX_ROUNDS = 3;

const stateFile = (session) => {
  const dir = process.env.CLAUDE_PLUGIN_DATA || path.join(os.tmpdir(), "unslop-kit");
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, `session-${String(session || "none").replace(/[^\w-]/g, "").slice(0, 64)}.json`);
};
const load = (file) => { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return { files: [], rounds: 0 }; } };
const save = (file, state) => { try { fs.writeFileSync(file, JSON.stringify(state)); } catch {} };

// Paths an edit tool touched, from its input.
export function editedPaths(input) {
  const t = input.tool_input || {};
  return [t.file_path, t.path, ...(Array.isArray(t.edits) ? t.edits.map((e) => e.file_path) : [])].filter((p) => typeof p === "string");
}

// One message for the agent from the scan of one file.
export function postMessage(file, findings, level = "block") {
  const shown = findings.filter((f) => f.level === "block" || level === "warn");
  if (!shown.length) return "";
  const lines = shown.slice(0, 8).map((f) => `  ${f.level === "block" ? "BLOCK" : "warn "} ${f.check} line ${f.line}: ${f.why}`);
  if (shown.length > 8) lines.push(`  and ${shown.length - 8} more. Run slop-scan on the file for the full list`);
  return `unslop: ${path.basename(file)} has ${shown.length} design ${shown.length === 1 ? "finding" : "findings"} to fix before you move on:\n${lines.join("\n")}\nIf one is a brand decision, add "unslop:allow" with a note on that line.`;
}

// The reason sent back to the agent when the gate fails at the end of a turn.
export function stopReason(results, round) {
  const lines = [];
  for (const r of results) for (const f of r.findings.filter((x) => x.level === "block").slice(0, 6)) lines.push(`  ${r.id}: ${f.rule} ${f.file}${f.line ? ":" + f.line : ""} ${String(f.message).split(". ")[0]}`);
  return `unslop gate failed on the files you edited (round ${round} of ${MAX_ROUNDS}). Fix these, or mark a deliberate one with "unslop:allow" and a reason, then finish:\n${lines.slice(0, 14).join("\n")}`;
}

async function readInput() {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  try { return JSON.parse(raw || "{}"); } catch { return {}; }
}

async function main(mode) {
  if (/^(off|0|false)$/i.test(process.env.UNSLOP_HOOKS || "")) return 0;
  const input = await readInput();
  const file = stateFile(input.session_id);
  const state = load(file);
  const cwd = input.cwd || process.cwd();

  if (mode === "post") {
    const paths = editedPaths(input).map((p) => path.resolve(cwd, p)).filter((p) => (UI.test(p) || COPY.test(p)) && fs.existsSync(p));
    if (!paths.length) return 0;
    state.files = [...new Set([...state.files, ...paths])].slice(-200);
    save(file, state);
    const { scanText, loadConfig } = await import(pathToFileURL(path.join(skills, "unslop-pro", "scripts", "slop-scan.mjs")).href);
    // Decisions recorded in .unslop/scan.json hold here too, or the agent is asked to undo them.
    const scanOne = (p) => {
      const config = loadConfig(p);
      return scanText(fs.readFileSync(p, "utf8"), path.basename(p), { config }).filter((f) => !config.allow[f.check]);
    };
    const messages = paths.filter((p) => UI.test(p)).map((p) => postMessage(p, scanOne(p), process.env.UNSLOP_HOOK_LEVEL)).filter(Boolean);
    if (!messages.length) return 0;
    process.stderr.write(messages.join("\n\n") + "\n");
    return 2;
  }

  if (mode === "stop") {
    if (!input.stop_hook_active) state.rounds = 0;
    const files = state.files.filter((p) => fs.existsSync(p));
    if (!files.length || state.rounds >= MAX_ROUNDS) return 0;
    const { runGate } = await import(pathToFileURL(path.join(skills, "unslop-gate", "scripts", "gate.mjs")).href);
    const only = (process.env.UNSLOP_GATE_ONLY || "design,copy,security").split(",").map((s) => s.trim()).filter(Boolean);
    const results = [];
    for (const f of files) {
      const out = await runGate(f, { only });
      results.push(...out.results.filter((r) => r.findings && r.findings.some((x) => x.level === "block")));
    }
    if (!results.length) { state.files = []; save(file, state); return 0; }
    state.rounds += 1;
    save(file, state);
    process.stdout.write(JSON.stringify({ decision: "block", reason: stopReason(results, state.rounds) }) + "\n");
    return 0;
  }
  process.stderr.write("usage: unslop-hook <post|stop>  (reads the hook event JSON on stdin)\n");
  return 0;
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) {
  process.exitCode = await main(process.argv[2]);
  process.stdout.write("", () => process.exit(process.exitCode));
}
