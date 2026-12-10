// Enforces what SECURITY.md promises about the scripts in this repository.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function scripts(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name.startsWith(".")) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) scripts(full, out);
    else if (e.name.endsWith(".mjs")) out.push(full);
  }
  return out;
}

const shipped = [...scripts(path.join(root, "skills")), ...scripts(path.join(root, "scripts")), ...scripts(path.join(root, "hooks"))];
const rel = (f) => path.relative(root, f).split(path.sep).join("/");

// Scripts allowed to reach the network, load Playwright or run a command, and why.
const MAY_FETCH = new Set(["skills/unslop-security/scripts/headers.mjs"]);
const MAY_SERVE = new Set(["scripts/make-screenshots.mjs"]);
const MAY_LOAD_PLAYWRIGHT = new Set(["skills/unslop-pro/scripts/save-page.mjs", "skills/unslop-responsive/scripts/shots.mjs",
  "skills/unslop-eyes/scripts/eyes.mjs", "skills/unslop-eyes/scripts/compare.mjs", "scripts/make-screenshots.mjs"]);
const MAY_RUN_COMMANDS = new Set(["scripts/make-screenshots.mjs"]);

test("there are scripts to check", () => assert.ok(shipped.length >= 18));

for (const file of shipped) {
  const name = rel(file);
  const source = fs.readFileSync(file, "utf8");
  const code = source.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");

  test(`${name}: imports only Node built-ins and local files`, () => {
    for (const m of code.matchAll(/^\s*import\s[^;]*?from\s+["']([^"']+)["']|^\s*import\s+["']([^"']+)["']/gm)) {
      const spec = m[1] || m[2];
      assert.ok(spec.startsWith("node:") || spec.startsWith("./") || spec.startsWith("../"), `imports "${spec}"`);
    }
  });

  test(`${name}: no eval and no remote code`, () => {
    assert.ok(!/(^|[^.\w])eval\s*\(/.test(code), "calls eval");
    assert.ok(!/new\s+Function\s*\(/.test(code), "builds a function from a string");
    assert.ok(!/import\s*\(\s*["'`]https?:/.test(code), "imports code from a URL");
  });

  test(`${name}: network, browser and command use is on the allowlist`, () => {
    if (/\bfetch\s*\(/.test(code)) assert.ok(MAY_FETCH.has(name), "uses fetch");
    if (/["']node:(http|https|net|tls|dgram|http2)["']/.test(code)) assert.ok(MAY_SERVE.has(name), "opens sockets");
    if (/["']node:child_process["']/.test(code)) assert.ok(MAY_RUN_COMMANDS.has(name), "runs commands");
    if (/createRequire/.test(code)) assert.ok(MAY_LOAD_PLAYWRIGHT.has(name), "loads an outside module");
  });
}

test("package.json declares no dependencies and no install scripts", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  assert.deepEqual(Object.keys(pkg.dependencies || {}), []);
  assert.deepEqual(Object.keys(pkg.devDependencies || {}), []);
  for (const hook of ["preinstall", "install", "postinstall", "prepare"]) assert.equal((pkg.scripts || {})[hook], undefined);
});

test("workflows pin actions to commit hashes and default to read-only", () => {
  const dir = path.join(root, ".github", "workflows");
  for (const f of fs.readdirSync(dir)) {
    const text = fs.readFileSync(path.join(dir, f), "utf8");
    for (const m of text.matchAll(/uses:\s*(\S+)/g)) assert.match(m[1], /@[0-9a-f]{40}$/, `${f}: ${m[1]} is not pinned to a commit`);
    assert.match(text, /^permissions:\n  contents: read$/m, `${f}: top-level permissions must be read-only`);
    assert.ok(!/pull_request_target/.test(text), `${f}: pull_request_target is not allowed`);
  }
});

test("no file in the repository looks like a committed secret", async () => {
  const { scan } = await import("../skills/unslop-security/scripts/secret-scan.mjs");
  const high = scan(root, { min: "high" }).findings;
  assert.deepEqual(high.map((f) => `${f.check} ${f.file}:${f.line}`), []);
});
