import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { inventory, snapshot, diff } from "../skills/unslop-fix/scripts/preserve.mjs";
import { editedPaths, postMessage, stopReason, MAX_ROUNDS } from "../hooks/unslop-hook.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hook = path.join(root, "hooks", "unslop-hook.mjs");

// ---- preserve ----
const page = `<!doctype html><html lang="en"><body>
<a href="/classes">Classes</a>
<form action="/book" method="post"><input name="email" type="email"><select name="slot"></select>
<button type="submit">Book a class</button></form>
<h1>Clayroom</h1><h2>This week</h2>
<button id="theme" onclick="toggle()" aria-label="Dark theme"></button>
<script src="/app.js" defer></script></body></html>`;

test("preserve: the inventory holds what the page does, not how it looks", () => {
  assert.deepEqual(inventory(page), [
    'button: submit "Book a class"', 'button: submit "Dark theme"', "field: email (email)", "field: slot (select)",
    "form: post /book", 'heading: h1 "Clayroom"', 'heading: h2 "This week"', "handler: onclick on <button#theme>",
    "id: theme", "label: Dark theme", "link: /classes", "script: /app.js",
  ].sort());
});

test("preserve: a restyle passes, a lost link or handler fails", () => {
  const before = { files: { "a.html": inventory(page) } };
  const restyled = page.replace("<a href", '<a class="nav-link" style="color:red" href').replace("<h1>", '<h1 class="title">');
  assert.equal(diff(before, { files: { "a.html": inventory(restyled) } }).pass, true);
  const broken = page.replace(' onclick="toggle()"', "").replace('<a href="/classes">Classes</a>', "");
  const out = diff(before, { files: { "a.html": inventory(broken) } });
  assert.equal(out.pass, false);
  assert.deepEqual(out.lost.map((l) => l.item).sort(), ["handler: onclick on <button#theme>", "link: /classes"]);
  assert.equal(diff(before, { files: {} }).lost[0].item, "the whole file");
});

test("preserve: reads JSX handlers and the shipped demo", () => {
  assert.ok(inventory('<button onClick={save} type="button">Save</button>').includes("handler: onClick on <button>"));
  const snap = snapshot(path.join(root, "examples", "after.html"));
  assert.ok(snap.files["after.html"].length >= 10);
});

// ---- hooks ----
test("hooks: hooks.json wires the post and stop scripts that exist", () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, "hooks", "hooks.json"), "utf8"));
  const commands = [...config.hooks.PostToolUse, ...config.hooks.Stop].flatMap((g) => g.hooks.map((h) => h.command));
  assert.deepEqual(commands, ['node "${CLAUDE_PLUGIN_ROOT}/hooks/unslop-hook.mjs" post', 'node "${CLAUDE_PLUGIN_ROOT}/hooks/unslop-hook.mjs" stop']);
  assert.equal(config.hooks.PostToolUse[0].matcher, "Write|Edit|MultiEdit");
});

test("hooks: edited paths come from every edit tool shape", () => {
  assert.deepEqual(editedPaths({ tool_input: { file_path: "a.html" } }), ["a.html"]);
  assert.deepEqual(editedPaths({ tool_input: { edits: [{ file_path: "b.css" }] } }), ["b.css"]);
  assert.deepEqual(editedPaths({}), []);
});

test("hooks: messages name the finding and the way out", () => {
  const f = [{ level: "block", check: "glow", line: 3, why: "Colored glow. Remove it" }, { level: "warn", check: "ease-in", line: 4, why: "x" }];
  assert.match(postMessage("a.css", f), /1 design finding/);
  assert.match(postMessage("a.css", f, "warn"), /2 design findings/);
  assert.equal(postMessage("a.css", [f[1]]), "");
  const reason = stopReason([{ id: "design", findings: [{ level: "block", rule: "glow", file: "a.css", line: 3, message: "Colored glow. Remove it" }] }], 1);
  assert.match(reason, /round 1 of 3/);
  assert.match(reason, /design: glow a\.css:3 Colored glow/);
});

test("hooks: an edit gets feedback, the stop hook sends the agent back at most three times", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "unslop-hook-"));
  fs.copyFileSync(path.join(root, "examples", "before.html"), path.join(dir, "page.html"));
  const env = { ...process.env, CLAUDE_PLUGIN_DATA: path.join(dir, "data"), UNSLOP_HOOKS: "" };
  const run = (mode, input) => spawnSync(process.execPath, [hook, mode], { input: JSON.stringify({ session_id: "t", cwd: dir, ...input }), env, encoding: "utf8" });
  const post = run("post", { tool_name: "Edit", tool_input: { file_path: "page.html" } });
  assert.equal(post.status, 2);
  assert.match(post.stderr, /design findings to fix/);
  assert.equal(run("post", { tool_input: { file_path: "notes.txt" } }).status, 0, "other files are ignored");

  const stops = [false, true, true, true].map((active) => run("stop", { stop_hook_active: active }).stdout.trim());
  assert.equal(stops.filter(Boolean).length, MAX_ROUNDS);
  assert.equal(JSON.parse(stops[0]).decision, "block");
  assert.equal(stops[3], "", "after three rounds it lets the agent finish");

  fs.copyFileSync(path.join(root, "examples", "after.html"), path.join(dir, "page.html"));
  assert.equal(run("stop", { stop_hook_active: false }).stdout.trim(), "", "a clean file lets the agent finish");
  assert.equal(spawnSync(process.execPath, [hook, "post"], { input: JSON.stringify({ cwd: dir, tool_input: { file_path: "page.html" } }), env: { ...env, UNSLOP_HOOKS: "off" } }).status, 0);
  fs.rmSync(dir, { recursive: true, force: true });
});
