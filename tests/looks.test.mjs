// The checks that read a whole file, the receipt, recorded decisions, and the rule that a scan of nothing is not a pass.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { scan, scanText, reading, loadConfig, CHECKS, FILE_CHECKS, OLD_LOOK, NEW_LOOK, VERSION } from "../skills/unslop-pro/scripts/slop-scan.mjs";
import { LOOK_CHECKS, classesOf, colorOf, contrast, tagsOf } from "../skills/unslop-pro/scripts/looks.mjs";
import { runGate } from "../skills/unslop-gate/scripts/gate.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(root, "skills/unslop-pro/scripts/slop-scan.mjs");
const run = (args, options = {}) => spawnSync(process.execPath, [cli, ...args], { encoding: "utf8", ...options });
function folder(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "looks-"));
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), text);
  }
  return dir;
}
const card = '<div className="rounded-xl border p-6">Glaze</div>\n';

// For each check: samples it must catch, and close relatives it must leave alone.
const SAMPLES = {
  "edge-stripe": {
    hit: [[".card { border: 1px solid #ddd; border-left: 4px solid #a33; border-radius: 8px; }", "a.css"], ['<div className="border-l-4 border-blue-600 bg-white p-4">Late</div>', "a.jsx"], [":root { --w: 3px; }\n.panel { padding: 16px; border-left: var(--w) solid #a33; }", "a.css"]],
    miss: [["blockquote { border-left: 4px solid #a33; padding: 16px; }", "a.css"], [".alert-late { border-left: 4px solid #a33; padding: 16px; }", "a.css"], [".card { border-left: 1px solid #ddd; padding: 16px; }", "a.css"], ['<div role="alert" className="border-l-4 border-red-600 p-4">Late</div>', "a.jsx"], ['<div className="animate-spin rounded-full border-t-4"></div>', "a.jsx"]],
  },
  "status-dot": {
    hit: [[".pill::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }", "a.css"], ['<span className="h-2 w-2 rounded-full bg-green-500" />', "a.jsx"], ['<span className="size-2 rounded-full bg-green-500" />', "a.jsx"]],
    miss: [[".unread { width: 8px; height: 8px; border-radius: 50%; background: #a33; }", "a.css"], [".avatar { width: 32px; height: 32px; border-radius: 50%; background: #a33; }", "a.css"], ['<span className="absolute h-2 w-2 rounded-full bg-red-500" />', "a.jsx"]],
  },
  "icon-tile": {
    hit: [[".feature-icon { width: 48px; height: 48px; display: grid; place-items: center; border-radius: 12px; background: #eef; }", "a.css"], ['{items.map((i) => (\n<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">\n<i.icon /><Kiln /></div>))}', "a.jsx"]],
    miss: [[".icon-button { width: 44px; height: 44px; display: grid; border-radius: 12px; background: #eef; }", "a.css"], [".icon { width: 20px; height: 20px; }", "a.css"], ['<div className="flex h-10 w-10 rounded-lg bg-blue-50"><Kiln /></div>', "a.jsx"]],
  },
  "accent-word": {
    hit: [['<h1>Pottery for <span class="accent">everyone</span></h1>', "a.html"], ["<h2>Bread out of the oven <em>all morning</em></h2>", "a.html"], ['<h1 className="text-5xl">\n  Track your hours\n  <span className="text-teal-600">for good</span>\n</h1>', "a.jsx"]],
    miss: [["<h1>Pottery for everyone</h1>", "a.html"], ['<h1>Studio <span class="sr-only">of Jacob</span></h1>', "a.html"], ['<h2><span class="title">Classes this week</span></h2>', "a.html"], ["<h1>{title} <em>{word}</em></h1>", "a.jsx"]],
  },
  "decorative-number": {
    hit: [["<p>01</p><h3>Clay</h3>\n<p>02</p><h3>Glaze</h3>\n<p>03</p><h3>Fire</h3>", "a.html"], ["const f = [{ num: '01' }, { num: '02' }, { num: '03' }];\n<p className='x'>{f}</p>", "a.jsx"]],
    miss: [["<ol><li><b>01</b></li><li><b>02</b></li><li><b>03</b></li></ol>", "a.html"], ["<p>01</p><p>02</p>", "a.html"], ["<table><tr><td>01</td><td>02</td><td>03</td></tr></table>", "a.html"]],
  },
  "static-badge": {
    hit: [['<span class="badge">New</span>', "a.html"], ["<Badge>Most popular</Badge>", "a.jsx"], ['<span class="pill">\u2728 New</span>', "a.html"]],
    miss: [["{isNew && <Badge>New</Badge>}", "a.jsx"], ['<span class="badge">3 seats left</span>', "a.html"], ["<p>New</p>", "a.html"], ['<span class="badge" v-if="fresh">New</span>', "a.vue"]],
  },
  "default-accent": {
    hit: [[":root { --primary: #6366f1; }", "a.css"], [":root { --primary: 262 83% 58%; }", "a.css"], [":root { --accent: oklch(0.55 0.22 285); }", "a.css"], ['<a className="bg-indigo-600 text-white hover:bg-indigo-700">a</a><p className="text-indigo-600">b</p><p className="text-violet-600">c</p><i className="bg-violet-100">d</i>', "a.jsx"]],
    miss: [[":root { --primary: #1f5fbf; }", "a.css"], [":root { --primary: #0f766e; }", "a.css"], ['<p className="text-indigo-600">b</p>', "a.jsx"], [":root { --muted: #6b6880; }", "a.css"]],
  },
  "stock-palette": {
    hit: [[":root { --bg: #f4f1ea; --accent: #d97757; }\nbody { background: var(--bg); }", "a.css"]],
    miss: [[":root { --bg: #ffffff; --accent: #d97757; }\nbody { background: var(--bg); }", "a.css"], [":root { --bg: #efe9e1; --accent: #7a5012; }\nbody { background: var(--bg); }", "a.css"]],
  },
  "default-font": {
    hit: [["body { font-family: Inter, system-ui, sans-serif; }", "a.css"], ["import { Geist, Geist_Mono } from 'next/font/google';\nexport default () => <p className='a'>a</p>", "a.tsx"], [":root { --font-sans: 'Space Grotesk', sans-serif; }\nbody { font-family: var(--font-sans); }", "a.css"]],
    miss: [["body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; }", "a.css"], ["body { font-family: Inter, sans-serif; } h1 { font-family: Bitter, serif; }", "a.css"], ["body { font-family: var(--elsewhere); }", "a.css"]],
  },
  "sparkle-icon": {
    hit: [["<Sparkles size={16} />", "a.jsx"], ['<i data-lucide="sparkles"></i>', "a.html"], ['<i class="fa-solid fa-wand-magic-sparkles"></i>', "a.html"]],
    miss: [["<SparklineChart />", "a.jsx"], ['<svg data-lucide="kiln"></svg>', "a.html"]],
  },
  "stock-icons": {
    hit: [["import { Zap, Rocket, Shield } from 'lucide-react';\nconst x = <><Zap /><Rocket /><Shield /></>;", "a.jsx"], ["import { Zap, Rocket, Shield } from 'lucide-react';\nconst f = [{ icon: Zap }, { icon: Rocket }, { icon: Shield }]; <p className='a'>a</p>", "a.tsx"]],
    miss: [["import { Zap, Rocket } from 'lucide-react';\nconst x = <><Zap /><Rocket /></>;", "a.jsx"], ["const x = <><Zap /><Rocket /><Shield /></>;", "a.jsx"]],
  },
  "card-kit": {
    hit: [[card.repeat(5), "a.jsx"]],
    miss: [[card.repeat(4), "a.jsx"], ['<button className="rounded-xl border p-6">Go</button>\n'.repeat(6), "a.jsx"]],
  },
  "nested-cards": {
    hit: [['<div className="rounded-xl border p-6"><div className="rounded-lg border p-4">a</div></div>', "a.jsx"], ['<style>.card { border: 1px solid #ddd; border-radius: 12px; padding: 16px; }</style>\n<div class="card"><p>a</p><section class="card">b</section></div>', "a.html"], ["<Card><p>a</p><Card>b</Card></Card>", "a.jsx"]],
    miss: [['<div className="rounded-xl border p-6">a</div><div className="rounded-lg border p-4">b</div>', "a.jsx"], ['<div className="rounded-xl border p-6"><button className="rounded-lg border p-4">a</button></div>', "a.jsx"], ["<Card><CardHeader>a</CardHeader></Card><Card>b</Card>", "a.jsx"]],
  },
  "entrance-everywhere": {
    hit: [['<section class="reveal">a</section>\n'.repeat(4), "a.html"], ["<motion.div whileInView={{ opacity: 1 }}>a</motion.div>\n".repeat(4), "a.jsx"]],
    miss: [['<section class="reveal">a</section>', "a.html"]],
  },
  "count-up": { hit: [["<CountUp end={400} />", "a.jsx"]], miss: [["<Counter value={400} />", "a.jsx"]] },
  "animate-layout": {
    hit: [[".menu { transition: height 200ms ease-out; }", "a.css"], [".menu { transition: opacity 200ms ease-out, padding 200ms ease-out; }", "a.css"], ['<div className="transition-[width] w-4">a</div>', "a.jsx"]],
    miss: [[".menu { transition: opacity 200ms ease-out, border-top-color 200ms ease-out; }", "a.css"], [".progress-fill { transition: width 200ms ease-out; }", "a.css"]],
  },
  "low-contrast": {
    hit: [[".note { color: #9aa0a6; background: #fff; }", "a.css"], [":root { --ink: #8a929c; --paper: #f3f4f6; }\n.note { color: var(--ink); background: var(--paper); }", "a.css"], ['<p className="bg-white text-gray-400">a</p>', "a.jsx"]],
    miss: [[".note { color: #4a4a50; background: #fff; }", "a.css"], [".btn:disabled { color: #9aa0a6; background: #fff; }", "a.css"], [".figure { color: #888; background: #fff; font-size: 32px; }", "a.css"], [".note { color: #9aa0a6; }", "a.css"]],
  },
  "faint-text": {
    hit: [[":root { --bg: #fff; --muted: #9aa0a6; }\nbody { background: var(--bg); }\n.note { color: var(--muted); }", "a.css"]],
    miss: [[":root { --bg: #fff; --muted: #5b6472; }\nbody { background: var(--bg); }\n.note { color: var(--muted); }", "a.css"], [":root { --bg: #fff; --muted: #9aa0a6; }\nbody { background: var(--bg); }", "a.css"], [":root { --bg: #fff; --side-muted: #9aa0a6; }\nbody { background: var(--bg); }\n.side p { color: var(--side-muted); }", "a.css"]],
  },
};

test("looks: every check has samples both ways", () => {
  assert.deepEqual(Object.keys(SAMPLES).sort(), LOOK_CHECKS.map((c) => c.id).sort());
  for (const c of LOOK_CHECKS) assert.ok(["old", "new", "craft"].includes(c.look) && c.level === "warn" && c.what && c.fix, c.id);
});
for (const [id, { hit, miss }] of Object.entries(SAMPLES)) {
  test(`looks: ${id}`, () => {
    for (const [text, file] of hit) assert.ok(scanText(text, file).some((f) => f.check === id), `should catch: ${text}`);
    for (const [text, file] of miss) assert.ok(!scanText(text, file).some((f) => f.check === id), `should leave alone: ${text}`);
  });
}

test("looks: colors are read in every form a theme uses", () => {
  assert.deepEqual(colorOf("#fff"), [255, 255, 255]);
  assert.deepEqual(colorOf("hsl(0 100% 50%)"), [255, 0, 0]);
  assert.deepEqual(colorOf("0 0% 100%"), [255, 255, 255]);
  assert.ok(colorOf("oklch(1 0 0)").every((v) => v >= 254));
  assert.equal(colorOf("rgba(0,0,0,.5)"), null, "a see-through color has no contrast of its own");
  assert.equal(contrast([0, 0, 0], [255, 255, 255]), 21);
  assert.ok(Math.abs(contrast(colorOf("#767676"), colorOf("#ffffff")) - 4.54) < 0.01);
});

test("looks: tags survive arrows, line breaks and types", () => {
  const tags = tagsOf('const [a] = useState<string>("");\n<Button\n  onClick={() => go(a > 1)}\n  className={cn("p-4", big && "p-6")}\n>Go</Button>');
  assert.deepEqual(tags.map((t) => (t.close ? "/" : "") + t.name), ["Button", "/Button"]);
  assert.deepEqual(classesOf(tags[0].raw), ["p-4", "p-6"]);
});

test("slop-scan: line checks see a tag that runs over several lines, once", () => {
  const found = scanText('<div\n  className="flex transition-all"\n  onClick={() => open(1)}\n>\n  Book\n</div>', "a.jsx").map((f) => f.check);
  assert.deepEqual(found.sort(), ["div-button", "transition-all"]);
});

test("slop-scan: styled components are read as CSS, on the right line", () => {
  const found = scanText("const Card = styled.div`\n  color: ${(p) => p.c};\n  transition: all 0.2s ease-out;\n`;", "card.ts").find((f) => f.check === "transition-all");
  assert.equal(found.line, 3);
});

test("slop-scan: files are judged together", () => {
  const dir = folder({
    "global.css": "@media (prefers-reduced-motion: reduce) { * { transition: none; } }\nbutton:active { opacity: .8; }\n:root { --ink: #999999; --paper: #ffffff; }",
    "Menu.vue": "<template><button class='a'>Book</button></template>\n<style>.a { transition: opacity 200ms ease-out; }\n.a:hover { opacity: .9; }\n.n { color: var(--ink); background: var(--paper); }</style>",
  });
  assert.deepEqual(scan(dir).findings.map((f) => f.check), ["low-contrast"], "the global rules count, and variables are followed across files");
  assert.ok(scan(path.join(dir, "Menu.vue")).findings.some((f) => f.check === "no-reduced-motion"));
  const bare = folder({ "a.css": ".a { transition: opacity 200ms ease-out; }", "b.css": ".b { transition: opacity 200ms ease-out; }" });
  assert.equal(scan(bare).findings.filter((f) => f.check === "no-reduced-motion").length, 1, "one finding for the project, not one for each file");
});

test("slop-scan: a scan that reads nothing is never a pass", async () => {
  const dir = folder({ "main.dart": "void main() {}", "util.js": "export const a = 1;" });
  for (const args of [[dir], [dir, "--json"], [dir, "--sarif"], ["-"]]) {
    const r = run(args, { input: "" });
    assert.equal(r.status, 3, args.join(" "));
    assert.match(r.stdout + r.stderr, /NOTHING READ/);
    assert.match(r.stdout + r.stderr, /not a pass/);
  }
  const gate = await runGate(folder({ "main.dart": "void main() {}" }), { only: ["design"] });
  assert.equal(gate.pass, false);
  assert.equal(gate.results[0].status, "nothing read");
});

test("slop-scan: the receipt follows the files", () => {
  const dir = folder({ "a.css": ".a { color: #1c1a17; }" });
  const id = (out) => /^Receipt: slop-scan [\d.]+, 1 file read, \d+ checks, 0 blocking, 0 warnings, id ([0-9a-f]{10})$/m.exec(out)[1];
  const first = id(run([dir]).stdout);
  assert.equal(id(run([dir]).stdout), first, "the same files give the same id");
  assert.equal(run([dir, "--verify", first]).status, 0);
  fs.appendFileSync(path.join(dir, "a.css"), "\n.b { color: #1c1a18; }");
  assert.equal(run([dir, "--verify", first]).status, 1);
  assert.equal(VERSION, JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version);
});

test("slop-scan: pasted code on stdin", () => {
  const r = run(["-", "--as", "tsx"], { input: '<p className="transition-all">a</p>' });
  assert.equal(r.status, 1);
  assert.match(r.stdout, /transition-all +pasted\.tsx:1/);
});

test("slop-scan: decisions in .unslop/scan.json need a reason and are always shown", () => {
  const css = ":root { --primary: #6d28d9; }\n.l { text-transform: uppercase; letter-spacing: 0.2em; }\n.t { transition: all 1s; }\nbody { font-family: Inter; }";
  const dir = folder({
    "src/a.css": css, "legacy/old.css": ".t { transition: all 1s; }",
    ".unslop/scan.json": JSON.stringify({ allow: { "tracked-caps": "Brand book, page 12", "transition-all": "", nonsense: "because" }, colors: ["#6d28d9"], fonts: ["Inter"], ignore: ["legacy/**"] }),
  });
  const out = scan(dir), kinds = out.findings.map((f) => f.check);
  assert.equal(out.files, 1);
  assert.equal(out.ignored, 1);
  assert.deepEqual(out.allowed.map((f) => f.check), ["tracked-caps"]);
  for (const id of ["default-accent", "default-font", "tracked-caps"]) assert.ok(!kinds.includes(id), `${id} was decided`);
  assert.ok(kinds.includes("transition-all"), "no reason, so the check stays on");
  assert.equal(out.config.notes.length, 2);
  const text = run([dir]).stdout;
  assert.match(text, /Allowed by \.unslop\/scan\.json: 1 tracked-caps \(Brand book, page 12\)/);
  assert.match(text, /1 allowed, id /);
  assert.ok(scan(dir, { useConfig: false }).findings.some((f) => f.check === "tracked-caps"));
  assert.equal(loadConfig(path.join(dir, "src", "a.css")).allow["tracked-caps"], "Brand book, page 12");
  fs.writeFileSync(path.join(dir, ".unslop/scan.json"), "{ nope");
  assert.match(run([dir]).stdout, /not valid JSON/);
});

test("slop-scan: SARIF and annotations carry paths from the working folder", () => {
  const dir = folder({ "src/a.css": ".t { transition: all 0.2s ease-out; }" });
  const sarif = JSON.parse(run(["src", "--sarif"], { cwd: dir }).stdout);
  assert.equal(sarif.version, "2.1.0");
  assert.equal(sarif.runs[0].results[0].locations[0].physicalLocation.artifactLocation.uri, "src/a.css");
  assert.match(run(["src", "--github"], { cwd: dir }).stdout, /^::error file=src\/a\.css,line=1,title=transition-all::/m);
});

test("slop-scan: the reading separates the older look from the newer one", () => {
  const all = [...CHECKS, ...FILE_CHECKS, ...LOOK_CHECKS].map((c) => c.id);
  for (const id of [...OLD_LOOK, ...NEW_LOOK]) assert.ok(all.includes(id), id);
  const f = (...ids) => ids.map((check) => ({ check, file: "a" }));
  assert.equal(reading(f("tiny-text", "off-grid")).call, "mostly designed");
  assert.equal(reading(f("status-dot", "edge-stripe", "accent-word")).call, "mixed");
  assert.equal(reading(f("status-dot", "edge-stripe", "accent-word", "glow", "gradient-text", "icon-tile")).call, "mostly generated");
  assert.equal(reading(f("status-dot", "edge-stripe", "accent-word"), 200).call, "mostly designed", "one stray file does not set the tone of a large project");
});

test("by hand: each search finds what the scanner finds", () => {
  const doc = fs.readFileSync(path.join(root, "skills/unslop-pro/references/by-hand.md"), "utf8");
  const rows = [.../```\n([\s\S]*?)\n```/.exec(doc)[1].matchAll(/^([\w-]+) +(block|warn) +(.+)$/gm)];
  const checks = [...CHECKS, ...LOOK_CHECKS];
  const samples = {
    "gradient-text": "-webkit-background-clip: text", glow: "box-shadow: 0 0 40px rgba(124,58,237,.6)", "transition-all": "transition: all .2s", "hover-jump": 'class="hover:scale-105"', "focus-removed": "outline: none",
    "div-button": '<div onClick={go}>', "placeholder-image": "https://picsum.photos/200", "hue-gradient": "linear-gradient(90deg, #7c3aed, #ec4899)", "default-accent": "--primary: #6366f1", "edge-stripe": "border-left: 4px solid red",
    "tracked-caps": 'class="uppercase tracking-widest"', "heavy-weight": "font-weight: 800", "tiny-text": "font-size: 10px", "sparkle-icon": "<Sparkles />", "endless-motion": "animation: pulse 2s infinite",
  };
  assert.deepEqual(rows.map((r) => r[1]).sort(), Object.keys(samples).sort());
  for (const [, id, level, pattern] of rows) {
    assert.equal(level, checks.find((c) => c.id === id).level, id);
    assert.match(samples[id], new RegExp(pattern, "i"), id);
  }
  for (const c of CHECKS.filter((x) => x.level === "block")) assert.ok(rows.some((r) => r[1] === c.id), `${c.id} blocks, so it needs a search`);
});

test("unslop-pro: the scanner comes first and the report proves it", () => {
  const text = fs.readFileSync(path.join(root, "skills/unslop-pro/SKILL.md"), "utf8");
  const at = (s) => { assert.ok(text.includes(s), `missing: ${s}`); return text.indexOf(s); };
  assert.ok(at("### 1. Run the scanner") < at("references/tells.md"), "the scanner is step 1, before the catalog");
  assert.match(text, /^allowed-tools: Bash\(node "\$\{CLAUDE_SKILL_DIR\}\/scripts\/slop-scan\.mjs" \*\)$/m, "it runs without a prompt");
  at('node "${CLAUDE_SKILL_DIR}/scripts/slop-scan.mjs" <file-or-folder>');
  at("references/by-hand.md");
  assert.match(text.slice(at("### 9. Report")), /^### 9\. Report\s+The first line is the scanner's receipt/);
  assert.ok(text.includes(`slop-scan ${VERSION}, `) && text.includes(`${CHECKS.length + FILE_CHECKS.length + LOOK_CHECKS.length} checks`), "the example receipt is current");
});

test("command line: unslop-kit hands over to each scanner", () => {
  const kit = (args) => spawnSync(process.execPath, [path.join(root, "scripts/cli.mjs"), ...args], { encoding: "utf8" });
  assert.equal(kit([]).status, 0);
  assert.equal(kit(["toString"]).status, 2);
  assert.match(kit(["scan", path.join(root, "examples/after.html")]).stdout, /Receipt: slop-scan/);
  assert.equal(kit(["scan", path.join(root, "examples/before.html")]).status, 1);
  assert.match(kit(["gate", path.join(root, "examples/after.html"), "--strict"]).stdout, /PASS {2}score 100\/100/);
});
