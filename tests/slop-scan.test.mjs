import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { scanText, scan, CHECKS, FILE_CHECKS } from "../skills/unslop-pro/scripts/slop-scan.mjs";
import { LOOK_CHECKS } from "../skills/unslop-pro/scripts/looks.mjs";
import { absolutize } from "../skills/unslop-pro/scripts/save-page.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "skills/unslop-pro/scripts/slop-scan.mjs");
const ids = (text, file = "a.css", options) => scanText(text, file, options).map((f) => f.check);

// One line that must trigger each check, and the file type it is read as.
const TRIGGERS = {
  "gradient-text": [".h { background: linear-gradient(90deg, #7c3aed, #ec4899); -webkit-background-clip: text; color: transparent; }", "a.css"],
  glow: [".c { box-shadow: 0 0 40px rgba(124, 58, 237, 0.6); }", "a.css"],
  "hue-gradient": [".b { background: linear-gradient(135deg, #7c3aed, #ec4899); }", "a.css"],
  "heavy-shadow": [".m { box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5); }", "a.css"],
  "pure-black": ["body { background: #000; }", "a.css"],
  "frosted-glass": [".g { backdrop-filter: blur(16px); background: rgba(255,255,255,0.1); }", "a.css"],
  "blur-blob": [".o { filter: blur(80px); }", "a.css"],
  "transition-all": [".t { transition: all 0.2s ease-out; }", "a.css"],
  "ease-in": [".e { transition: opacity 0.2s ease-in; }", "a.css"],
  "linear-easing": [".s { transition: opacity 160ms linear; }", "a.css"],
  "arrow-label": ['<a href="/docs">Read the docs \u2192</a>', "a.html"],
  "slow-transition": [".s { transition: opacity 0.8s ease-out; }", "a.css"],
  "hover-jump": [".card:hover { transform: translateY(-8px) scale(1.05); }", "a.css"],
  "endless-motion": [".p { animation: pulse 2s infinite; }", "a.css"],
  "focus-removed": ["button:focus { outline: none; }", "a.css"],
  "heavy-weight": [".w { font-weight: 900; }", "a.css"],
  "tracked-caps": [".l { text-transform: uppercase; letter-spacing: 0.2em; }", "a.css"],
  "tiny-text": [".x { font-size: 10px; }", "a.css"],
  justified: [".j { text-align: justify; }", "a.css"],
  "arbitrary-value": ['<div class="p-[13px] mt-[7px]">Athul</div>', "a.html"],
  "div-button": ['<div onclick="go()">Book</div>', "a.html"],
  "placeholder-image": ['<img src="https://via.placeholder.com/300" alt="">', "a.html"],
};

test("slop-scan: the check list is complete and well formed", () => {
  assert.equal(CHECKS.length, 22);
  assert.equal(FILE_CHECKS.length, 12);
  assert.equal(LOOK_CHECKS.length, 18);
  const all = [...CHECKS, ...FILE_CHECKS, ...LOOK_CHECKS];
  assert.equal(new Set(all.map((c) => c.id)).size, all.length, "check ids are unique");
  for (const c of all) {
    assert.match(c.id, /^[a-z-]+$/);
    assert.ok(c.level === "block" || c.level === "warn", `${c.id}: level`);
    assert.ok(c.what && c.fix, `${c.id}: needs what and fix`);
    assert.ok(!/[\u2014!]/.test(c.what + c.fix) || c.id === "important-sprawl", `${c.id}: house style`);
  }
  assert.deepEqual(CHECKS.map((c) => c.id).sort(), Object.keys(TRIGGERS).sort(), "every line check has a trigger in this test");
});

for (const [id, [source, file]] of Object.entries(TRIGGERS)) {
  test(`slop-scan: finds ${id}`, () => {
    const found = scanText(source, file).filter((f) => f.check === id);
    assert.equal(found.length, 1, `expected one ${id} finding`);
    const f = found[0];
    assert.equal(f.file, file);
    assert.equal(f.line, 1);
    assert.equal(f.level, CHECKS.find((c) => c.id === id).level);
    assert.ok(f.match && f.why);
  });
}

test("slop-scan: blocking checks are the ones the gate fails on", () => {
  const blocking = CHECKS.filter((c) => c.level === "block").map((c) => c.id).sort();
  assert.deepEqual(blocking, ["div-button", "focus-removed", "glow", "gradient-text", "hover-jump", "placeholder-image", "transition-all"]);
  assert.ok(FILE_CHECKS.every((c) => c.level === "warn"), "sprawl checks only warn");
});

test("slop-scan: stays quiet on deliberate, well-formed CSS", () => {
  const css = [
    ".btn { transition: background-color 150ms ease-out; border-radius: 8px; padding: 12px 16px; font-weight: 500; }",
    ".btn:focus-visible { outline: 2px solid #1c1a17; outline-offset: 2px; }",
    ".card { box-shadow: 0 1px 2px rgba(28,26,23,.06), 0 12px 32px rgba(28,26,23,.07); }",
    ".btn:active { transform: scale(0.97); }",
    "@media (prefers-reduced-motion: reduce) { .btn { transition: none; } }",
  ].join("\n");
  assert.deepEqual(ids(css), []);
  assert.deepEqual(ids('<button type="button">Book a class</button>\n<a href="/classes">See the classes</a>', "a.html"), []);
});

test("slop-scan: a focus rule elsewhere in the file clears focus-removed", () => {
  assert.deepEqual(ids("button:focus { outline: none; }\nbutton:focus-visible { outline: 2px solid #000; }"), []);
});

test("slop-scan: unslop:allow skips a line the brand decided", () => {
  assert.deepEqual(ids(".c { box-shadow: 0 0 40px rgba(124, 58, 237, 0.6); } /* unslop:allow brand glow, decided by Athul */"), []);
});

test("slop-scan: --only narrows the checks", () => {
  const css = TRIGGERS.glow[0] + "\n" + TRIGGERS["transition-all"][0];
  assert.deepEqual(ids(css, "a.css", { only: ["glow"] }), ["glow"]);
});

test("slop-scan: file checks catch sprawl and missing reduced-motion", () => {
  const sprawl = Array.from({ length: 10 }, (_, i) => `.s${i}{font-size:${13 + i}px;padding:${5 + i * 2}px;border-radius:${3 + i}px}`).join("\n");
  assert.deepEqual(ids(sprawl), ["off-grid", "size-sprawl", "radius-sprawl"]);
  assert.deepEqual(ids(".a{animation: fade 300ms ease-out}"), ["no-reduced-motion"]);
  assert.deepEqual(ids(".a{animation: fade 300ms ease-out}\n@media (prefers-reduced-motion: reduce){.a{animation:none}}"), []);
});

test("slop-scan: natural shadows pass, and a dark theme needs color-scheme", () => {
  assert.deepEqual(ids(".a { box-shadow: 0 1px 2px rgb(0 0 0 / 0.4), 0 8px 24px rgb(0 0 0 / 0.45); }"), [], "layered shadows are fine");
  assert.deepEqual(ids(".a { box-shadow: 0 1px 2px rgba(0, 0, 0, 0.5); }"), [], "a tight contact shadow is fine");
  assert.deepEqual(ids(".a { box-shadow: var(--lift); }"), []);
  assert.deepEqual(ids(".a { background: #0f1311; }\n.b { color: #000; }"), [], "dark neutrals and black text are fine");
  for (const css of ["@media (prefers-color-scheme: dark) { :root { --bg: #111; } }", ':root[data-theme="dark"] { --bg: #111; }', ".dark .card { background: #111; }"]) {
    assert.deepEqual(ids(css), ["no-color-scheme"], css);
  }
  assert.deepEqual(ids("@media (prefers-color-scheme: dark) { :root { color-scheme: dark; --bg: #111; } }"), []);
  assert.deepEqual(ids('<meta name="color-scheme" content="light dark">\n<style>@media (prefers-color-scheme: dark) { body { color: #eee; } }</style>', "a.html"), []);
});

test("slop-scan: linear stays fine on loops and custom linear() curves", () => {
  assert.deepEqual(ids(".spin { animation: turn 1s linear infinite; }\n@media (prefers-reduced-motion: reduce){.spin{animation:none}}"), ["endless-motion"]);
  assert.deepEqual(ids(".a { transition: transform 200ms linear(0, 0.6 20%, 1); }\n@media (prefers-reduced-motion: reduce){.a{transition:none}}"), []);
  assert.deepEqual(ids('<div class="animate-spin ease-linear"></div>', "a.html"), []);
});

test("slop-scan: buttons need a pressed state, forms need somewhere to go", () => {
  assert.deepEqual(ids("<style>.btn:hover { background: #333; }</style>\n<button class=\"btn\">Save</button>", "a.html"), ["no-press"]);
  assert.deepEqual(ids("<style>.btn:hover { background: #333; } .btn:active { background: #222; }</style>\n<button class=\"btn\">Save</button>", "a.html"), []);
  assert.deepEqual(ids('<button class="hover:bg-stone-800">Save</button>', "a.html"), ["no-press"]);
  assert.deepEqual(ids('<button class="hover:bg-stone-800 active:bg-stone-900">Save</button>', "a.html"), []);
  assert.deepEqual(ids("<form>\n<input name=q aria-label=Search>\n</form>", "a.html"), ["dead-form"]);
  assert.deepEqual(ids('<form action="/search">\n<input name=q aria-label=Search>\n</form>', "a.html"), []);
  assert.deepEqual(ids("<form id=f></form>\n<script>f.addEventListener('submit', go)</script>", "a.html"), []);
  assert.deepEqual(ids("<form onSubmit={save}></form>", "a.jsx"), []);
});

test("slop-scan: an arrow icon is fine, a typed arrow is not", () => {
  assert.deepEqual(ids('<a href="/docs">Read the docs</a>', "a.html"), []);
  assert.deepEqual(ids('<button>Next -></button>', "a.html"), ["arrow-label"]);
});

test("slop-scan: prose is not scanned as code", () => {
  assert.deepEqual(ids("`transition: all` is a tell", "notes.md"), []);
});

test("slop-scan: the demo pages behave as documented", () => {
  const before = scan(path.join(root, "examples/before.html"));
  assert.equal(before.files, 1);
  assert.ok(before.findings.filter((f) => f.level === "block").length >= 10, "the slop demo has blocking findings");
  for (const id of ["gradient-text", "glow", "transition-all", "hover-jump"]) assert.ok(before.findings.some((f) => f.check === id), `before.html should show ${id}`);
  assert.deepEqual(scan(path.join(root, "examples/after.html")).findings, []);
  assert.deepEqual(scan(path.join(root, "skills/elementor-blocks/assets")).findings, []);
});

test("slop-scan: command line exit codes and JSON", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "slop-"));
  try {
    fs.writeFileSync(path.join(dir, "bad.css"), TRIGGERS.glow[0]);
    fs.writeFileSync(path.join(dir, "good.css"), ".a { color: #1c1a17; }");
    const run = (args) => {
      try {
        return { code: 0, out: execFileSync(process.execPath, [cli, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }) };
      } catch (e) {
        return { code: e.status, out: String(e.stdout || ""), err: String(e.stderr || "") };
      }
    };
    assert.equal(run([path.join(dir, "good.css")]).code, 0);
    const bad = run([path.join(dir, "bad.css"), "--json"]);
    assert.equal(bad.code, 1);
    const data = JSON.parse(bad.out);
    assert.equal(data[0].check, "glow");
    assert.equal(data[0].file, "bad.css");
    assert.match(bad.err, /^Receipt: slop-scan /m, "the receipt stays off stdout when a program reads it");
    assert.equal(run([]).code, 2);
    assert.ok(run(["--list"]).out.split("\n").filter(Boolean).length >= 52);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the checks reference matches the scanner", () => {
  const doc = fs.readFileSync(path.join(root, "skills/unslop-pro/references/checks.md"), "utf8");
  for (const c of [...CHECKS, ...FILE_CHECKS, ...LOOK_CHECKS]) {
    assert.ok(doc.includes(`| \`${c.id}\` | ${c.level === "block" ? "Blocks" : "Warns"} | ${c.what} | ${c.fix} |`), `checks.md is out of date for ${c.id}`);
  }
});

test("save-page: relative urls in a stylesheet are made absolute", () => {
  const sheet = "https://example.com/assets/css/site.css";
  assert.equal(absolutize("a{background:url(../img/pot.webp)}", sheet), 'a{background:url("https://example.com/assets/img/pot.webp")}');
  assert.equal(absolutize("a{background:url('/hero.jpg')}", sheet), 'a{background:url("https://example.com/hero.jpg")}');
  for (const keep of ["url(data:image/png;base64,AAAA)", "url(https://cdn.example.com/a.woff2)", "url(#clip)"]) assert.equal(absolutize(keep, sheet), keep);
});

test("slop-scan: durations without a leading zero are read as fractions of a second", () => {
  const slow = (css) => scanText(css, "a.css").filter((f) => f.check === "slow-transition").length;
  assert.equal(slow(".a { transition: opacity .3s ease-out; }"), 0, ".3s is 300ms");
  assert.equal(slow(".a { transition: transform 0.2s ease-out, color .25s ease-out; }"), 0);
  assert.equal(slow(".a { transition: opacity .3s ease-out 1.2s; }"), 1, "a long delay still counts as long");
  assert.equal(slow(".a { transition-duration: .6s; }"), 1, ".6s is over half a second");
  assert.equal(slow(".a { transition: opacity 600ms ease-out; }"), 1);
});

test("slop-scan: --json survives a pipe past 64 KB", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "slop-json-"));
  try {
    const rows = Array.from({ length: 600 }, (_, i) => `.x${i} { color: #8b5cf6; background: linear-gradient(90deg, #8b5cf6, #ec4899); }`);
    fs.writeFileSync(path.join(dir, "big.css"), rows.join("\n"));
    const scanner = fileURLToPath(new URL("../skills/unslop-pro/scripts/slop-scan.mjs", import.meta.url));
    const reader = "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>setTimeout(()=>{process.stdout.write(String(JSON.parse(s).length))},0))";
    const out = execFileSync("bash", ["-c", `node "${scanner}" "${path.join(dir, "big.css")}" --json | (sleep 0.3; node -e "${reader}")`], { encoding: "utf8", maxBuffer: 1 << 26 });
    assert.equal(Number(out), 600, "every finding comes back as valid JSON");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
