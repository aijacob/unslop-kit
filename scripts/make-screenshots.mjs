#!/usr/bin/env node
// make-screenshots: rebuilds the images in docs/screenshots from the demo pages and real scanner output.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Maintainer tool, not part of any skill. Needs Playwright in the folder you run it from:
//   npm install -D playwright && npx playwright install chromium
// Everything shown is produced by the scripts in this repository on the fictional demo in examples/.
import { createRequire } from "node:module";
import { execFile, execFileSync } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "docs", "screenshots");
const work = fs.mkdtempSync(path.join(os.tmpdir(), "unslop-shots-"));
fs.mkdirSync(out, { recursive: true });

function loadPlaywright() {
  for (const base of [process.cwd(), root]) {
    try {
      return createRequire(path.join(base, "package.json"))("playwright");
    } catch {}
  }
  console.error("make-screenshots: Playwright is not installed here. Run: npm install -D playwright && npx playwright install chromium");
  process.exit(2);
}

// Runs one of the kit's scripts and returns what it printed, whatever its exit code.
function run(script, args, cwd = root) {
  try {
    return execFileSync(process.execPath, [path.join(root, script), ...args], { cwd, encoding: "utf8" });
  } catch (err) {
    return String(err.stdout || "") + String(err.stderr || "");
  }
}

// The same, without blocking, for when this process must keep serving requests meanwhile.
function runAsync(script, args, cwd = root) {
  return new Promise((resolve) => {
    execFile(process.execPath, [path.join(root, script), ...args], { cwd, encoding: "utf8" }, (err, stdout, stderr) => resolve(String(stdout || "") + String(stderr || "")));
  });
}

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const FONT = `Seravek, "Gill Sans Nova", "Fira Sans", Ubuntu, "Segoe UI", Calibri, sans-serif`;
const MONO = `"DejaVu Sans Mono", "Cascadia Mono", Menlo, Consolas, monospace`;
const PAPER = "#efe9e1", SHEET = "#fbf8f4", INK = "#2a2420", MUTED = "#6b5f55", ACCENT = "#7a5012", ATTENTION = "#973a23";
const LIFT = "0 2px 3px rgb(36 29 20 / 0.05), 0 6px 12px rgb(36 29 20 / 0.05), 0 12px 24px -3px rgb(36 29 20 / 0.08)";

function colorize(line) {
  let html = esc(line);
  html = html.replace(/^(\s*)(PASS|pass)\b/, '$1<b class="ok">$2</b>');
  html = html.replace(/^(\s*\d+ )(broken)\b/, '$1<b class="bad">$2</b>').replace(/^(\s*\d+ )(slop|note)\b/, '$1<b class="mid">$2</b>');
  html = html.replace(/^(\s*)(would fix|fixed)\b/, '$1<b class="mid">$2</b>');
  html = html.replace(/^(\s*)(FAIL|BLOCK|HIGH|ERROR)\b/, '$1<b class="bad">$2</b>');
  html = html.replace(/^(\s*)(WARN|warn|MEDIUM|LOW|INFO|NOT INSTALLED)\b/, '$1<b class="mid">$2</b>');
  if (/^\s{8,}\S/.test(line) || /^\s+and \d+ more/.test(line)) html = `<i>${html}</i>`; // explanations and fixes are dimmed
  return html;
}

function terminal(command, output, { width = 1000 } = {}) {
  const lines = output.replace(/\s+$/, "").split("\n").map(colorize).join("\n");
  return `<!doctype html><meta charset="utf-8"><style>
    body { margin: 0; padding: 32px; background: ${PAPER}; width: ${width}px; box-sizing: border-box; }
    .win { background: ${INK}; border-radius: 12px; overflow: hidden; }
    .bar { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 16px; border-bottom: 1px solid rgba(255,255,255,.08); }
    .bar i { width: 10px; height: 10px; border-radius: 50%; background: rgba(255,255,255,.18); }
    .bar span { margin-left: 8px; font: 400 13px/1 ${FONT}; color: rgba(255,255,255,.55); }
    pre { margin: 0; padding: 20px 20px 24px; font: 400 13px/1.6 ${MONO}; color: #e4eae6; white-space: pre-wrap; word-break: break-word; }
    .cmd { color: #ffffff; } .cmd::before { content: "$ "; color: rgba(255,255,255,.45); }
    b { font-weight: 700; } .ok { color: #8ecf9a; } .bad { color: #f08a72; } .mid { color: #e3b75a; }
    pre i { font-style: normal; color: rgba(228,234,230,.6); }
  </style><div class="win"><div class="bar"><i></i><i></i><i></i><span>Terminal</span></div><pre><span class="cmd">${esc(command)}</span>\n\n${lines}</pre></div>`;
}

function banner() {
  return `<!doctype html><meta charset="utf-8"><style>
    body { margin: 0; width: 1280px; height: 640px; background: ${PAPER}; color: ${INK}; font-family: ${FONT}; display: grid; grid-template-columns: 1fr 1fr; align-items: center; }
    .left { padding: 0 0 0 80px; }
    h1 { margin: 0; font: 600 88px/1 ${FONT}; letter-spacing: -0.03em; }
    h1 span { position: relative; color: ${MUTED}; }
    h1 span::after { content: ""; position: absolute; left: -4px; right: -4px; top: 58%; height: 6px; background: ${ACCENT}; border-radius: 3px; transform: rotate(-2deg); }
    .tag { margin: 24px 0 0; font-size: 26px; line-height: 1.35; color: #44514a; max-width: 480px; text-wrap: balance; }
    .meta { margin: 40px 0 0; font-size: 17px; color: ${MUTED}; }
    .right { padding: 0 80px 0 24px; }
    .proof { background: ${SHEET}; border-radius: 16px; padding: 40px 40px 36px; box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.9), ${LIFT}; }
    .label { font-size: 14px; color: ${MUTED}; margin: 0 0 12px; }
    .old { position: relative; display: inline-block; font-size: 24px; line-height: 1.3; font-weight: 700; color: ${MUTED}; white-space: nowrap; }
    .old::after { content: ""; position: absolute; left: -6px; right: -6px; top: 52%; height: 3px; background: ${ACCENT}; border-radius: 2px; transform: rotate(-1.2deg); }
    .new { margin: 28px 0 0; font-size: 32px; line-height: 1.2; font-weight: 600; letter-spacing: -0.015em; }
    .note { margin: 20px 0 0; padding-top: 16px; border-top: 1px solid rgb(23 32 28 / 0.1); font-size: 15px; line-height: 1.5; color: ${ATTENTION}; }
  </style>
  <div class="left"><h1>un<span>slop</span>-kit</h1>
    <p class="tag">Skills that find and fix AI-looking UI and copy, and check it before it ships.</p>
    <p class="meta">28 skills. Eyes on the page. Light and dark. One gate.</p></div>
  <div class="right"><div class="proof">
    <p class="label">Before</p><span class="old">Supercharge your studio with AI ✨</span>
    <p class="label" style="margin-top:32px">After</p><p class="new" style="margin-top:0">Pottery classes in Dubai, booked in a minute</p>
    <p class="note">hype word, emoji as decoration, headline fits any product</p>
  </div></div>`;
}

function compare(leftPng, rightPng, left = ["Before", "bad", "gate: fail"], right = ["After", "ok", "gate: pass"]) {
  const img = (file) => pathToFileURL(file).href;
  return `<!doctype html><meta charset="utf-8"><style>
    body { margin: 0; padding: 32px; width: 1600px; box-sizing: border-box; background: ${PAPER}; font-family: ${FONT}; color: ${INK}; display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    figure { margin: 0; } figcaption { display: flex; justify-content: space-between; align-items: baseline; margin: 0 0 12px; font-size: 18px; font-weight: 500; }
    figcaption span { font-size: 15px; font-weight: 400; color: ${MUTED}; }
    .bad { color: ${ATTENTION}; } .ok { color: ${ACCENT}; }
    img { display: block; width: 100%; border-radius: 10px; box-shadow: ${LIFT}; }
  </style>
  <figure><figcaption>${left[0]} <span class="${left[1]}">${left[2]}</span></figcaption><img src="${img(leftPng)}" alt=""></figure>
  <figure><figcaption>${right[0]} <span class="${right[1]}">${right[2]}</span></figcaption><img src="${img(rightPng)}" alt=""></figure>`;
}

function brief(markdown) {
  const html = markdown.split("\n").slice(5).map((line) => {
    if (line.startsWith("## ")) return `<h2>${esc(line.slice(3))}</h2>`;
    if (line.startsWith("- ")) {
      const m = /^- ([^:]+): (.*?)(?: \((said|found|default)\))?$/.exec(line);
      if (!m) return `<p>${esc(line.slice(2))}</p>`;
      const value = esc(m[2]).replace(/`([^`]+)`/g, "<code>$1</code>");
      return `<p><span>${esc(m[1])}</span><b>${value}</b>${m[3] ? `<em class="${m[3]}">${m[3]}</em>` : ""}</p>`;
    }
    return "";
  }).join("");
  return `<!doctype html><meta charset="utf-8"><style>
    body { margin: 0; padding: 32px; width: 920px; box-sizing: border-box; background: ${PAPER}; font-family: ${FONT}; color: ${INK}; }
    .doc { background: ${SHEET}; border-radius: 12px; padding: 32px 36px 20px; box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.9), ${LIFT}; columns: 2; column-gap: 40px; }
    .path { column-span: all; margin: 0 0 20px; font: 400 13px/1 ${MONO}; color: ${MUTED}; }
    h2 { margin: 0 0 8px; font-size: 15px; font-weight: 600; break-after: avoid; }
    p { margin: 0 0 8px; font-size: 13px; line-height: 1.45; break-inside: avoid; }
    p + h2 { margin-top: 20px; }
    span { display: block; color: ${MUTED}; } b { font-weight: 400; }
    code { font: 400 12px ${MONO}; }
    em { font-style: normal; font-size: 11px; margin-left: 6px; padding: 1px 6px; border-radius: 4px; background: #e6eae6; color: #44514a; }
    em.said { background: #d9e8e1; color: #225343; }
  </style><div class="doc"><p class="path">.unslop/brief.md</p>${html}</div>`;
}

async function shoot(browser, html, file, { width, height = 100, fullPage = true, url = null, scale = 2, dark = false }) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, colorScheme: dark ? "dark" : "light" });
  if (url) await page.goto(url, { waitUntil: "load" });
  else {
    const tmp = path.join(work, `${path.basename(file, ".png")}.html`);
    fs.writeFileSync(tmp, html);
    await page.goto(pathToFileURL(tmp).href, { waitUntil: "load" });
  }
  await page.waitForTimeout(250);
  await page.screenshot({ path: path.join(out, file), fullPage, animations: "disabled" });
  await page.close();
  console.log(`docs/screenshots/${file}`);
}

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
try {
  // 1. The demo pages themselves.
  await shoot(browser, null, "before.png", { width: 1440, height: 960, fullPage: false, scale: 1, url: pathToFileURL(path.join(root, "examples", "before.html")).href });
  await shoot(browser, null, "after.png", { width: 1440, height: 960, fullPage: false, scale: 1, url: pathToFileURL(path.join(root, "examples", "after.html")).href });
  await shoot(browser, null, "after-dark.png", { width: 1440, height: 960, fullPage: false, scale: 1, dark: true, url: pathToFileURL(path.join(root, "examples", "after.html")).href });
  await shoot(browser, compare(path.join(out, "before.png"), path.join(out, "after.png")), "before-after.png", { width: 1600 });
  await shoot(browser, compare(path.join(out, "after.png"), path.join(out, "after-dark.png"), ["Light", "ok", "gate: pass"], ["Dark", "ok", "same page, same light"]), "light-dark.png", { width: 1600 });
  await shoot(browser, banner(), "banner.png", { width: 1280, height: 640, fullPage: false });

  // 2. Real scanner output on the demo pages.
  await shoot(browser, terminal("node skills/unslop-gate/scripts/gate.mjs examples/before.html --max 3", run("skills/unslop-gate/scripts/gate.mjs", ["examples/before.html", "--max", "3"])), "gate-before.png", { width: 1000 });
  await shoot(browser, terminal("node skills/unslop-gate/scripts/gate.mjs examples/after.html --strict", run("skills/unslop-gate/scripts/gate.mjs", ["examples/after.html", "--strict"])), "gate-after.png", { width: 1000 });
  const copy = run("skills/unslop-copy/scripts/copy-scan.mjs", ["examples/before.html"]).trimEnd().split("\n").filter((l) => !/^emoji /.test(l));
  const total = copy.findIndex((l) => /^\d+ findings? in /.test(l));
  await shoot(browser, terminal("node skills/unslop-copy/scripts/copy-scan.mjs examples/before.html", [...copy.slice(0, 10), "...", "", ...copy.slice(total)].join("\n")), "copy-scan.png", { width: 1000 });

  // 3. Security scanners on a throwaway project. The fake credentials are assembled here,
  //    at run time, so this repository never contains a string shaped like a real one.
  const demo = path.join(work, "shop");
  fs.mkdirSync(demo);
  fs.writeFileSync(path.join(demo, ".env"), "DB_PASS=example\n");
  fs.writeFileSync(path.join(demo, "server.js"), [
    `const stripe = require("stripe")("${"sk_" + "live_" + "4eC39HqLyjWDarjtT1zdp7dc"}");`,
    `const aws = { accessKeyId: "${"AKIA" + "IOSFODNN7EXAMPLE"}" };`,
    `app.get("/order", (req, res) => db.query("SELECT * FROM orders WHERE id = " + req.query.id));`, // secret-scan:allow demo input
    `const resetToken = Math.random().toString(36).slice(2);`,
    `res.cookie("session", id, { httpOnly: false });`,
  ].join("\n"));
  fs.writeFileSync(path.join(demo, "search.php"), `<?php echo "Results for " . $_GET["q"]; ?>\n`); // secret-scan:allow demo input
  await shoot(browser, terminal("node skills/unslop-security/scripts/secret-scan.mjs ./shop", run("skills/unslop-security/scripts/secret-scan.mjs", [demo])), "secret-scan.png", { width: 1000 });

  const server = http.createServer((req, res) => {
    res.setHeader("X-Powered-By", "PHP/8.1.2");
    res.setHeader("Set-Cookie", "session=abc; Path=/");
    res.end("ok");
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const headers = (await runAsync("skills/unslop-security/scripts/headers.mjs", [`http://127.0.0.1:${port}`])).replaceAll(`127.0.0.1:${port}`, "localhost:8080");
  server.close();
  await shoot(browser, terminal("node skills/unslop-security/scripts/headers.mjs http://localhost:8080", headers), "headers.png", { width: 1000 });

  // 4. The eyes: the slop demo as rendered, with a numbered box on every measured finding.
  const eyesOut = path.join(work, "eyes");
  const eyesLog = (await runAsync("skills/unslop-eyes/scripts/eyes.mjs", [path.join(root, "examples", "before.html"), "--out", eyesOut, "--widths", "1440"], process.cwd()))
    .replaceAll(pathToFileURL(root).href + "/", "").replaceAll(eyesOut, "eyes");
  fs.copyFileSync(path.join(eyesOut, "1440.marked.png"), path.join(out, "eyes-marked.png"));
  console.log("docs/screenshots/eyes-marked.png");

  // 5. Designer eyes: the squint view of both demos, ranked by what pulls the eye, and the control states sheet.
  const afterEyes = path.join(work, "eyes-after");
  await runAsync("skills/unslop-eyes/scripts/eyes.mjs", [path.join(root, "examples", "after.html"), "--out", afterEyes, "--widths", "1440", "--states"], process.cwd());
  await shoot(browser, compare(path.join(eyesOut, "1440.squint.png"), path.join(afterEyes, "1440.squint.png"), ["Before", "bad", "squint view"], ["After", "ok", "squint view"]), "squint.png", { width: 1600 });
  fs.copyFileSync(path.join(afterEyes, "states.png"), path.join(out, "states.png"));

  // 6. Variants: the three directions the demo was chosen from, side by side.
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 920 }, deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(path.join(root, "examples", "directions.html")).href);
    await page.evaluate(() => { document.querySelector(".switcher").style.visibility = "hidden"; });
    const shots = [];
    for (const n of ["1", "2", "3"]) {
      await page.keyboard.press(n);
      await page.waitForTimeout(150);
      const file = path.join(work, `direction-${n}.png`);
      await page.screenshot({ path: file, clip: { x: 0, y: 0, width: 1440, height: 920 } });
      shots.push(file);
    }
    await page.close();
    const img = (f) => pathToFileURL(f).href;
    const names = ["Polished product", "Warm and crafted, chosen", "Bold and colorful"];
    const html = `<!doctype html><meta charset="utf-8"><style>
      body { margin: 0; padding: 32px; width: 2400px; box-sizing: border-box; background: ${PAPER}; font-family: ${FONT}; color: ${INK}; display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
      figure { margin: 0; } figcaption { margin: 0 0 12px; font-size: 22px; font-weight: 500; }
      img { display: block; width: 100%; border-radius: 10px; box-shadow: ${LIFT}; }
    </style>${shots.map((f, i) => `<figure><figcaption>${names[i]}</figcaption><img src="${img(f)}" alt=""></figure>`).join("")}`;
    await shoot(browser, html, "directions.png", { width: 2400, scale: 1 });
  }
  console.log("docs/screenshots/states.png");
  await shoot(browser, terminal("node skills/unslop-eyes/scripts/eyes.mjs examples/before.html --widths 1440", eyesLog), "eyes.png", { width: 1000 });

  // 5. The safe mechanical fixes, as a dry run.
  await shoot(browser, terminal("node skills/unslop-fix/scripts/autofix.mjs examples/before.html", run("skills/unslop-fix/scripts/autofix.mjs", ["examples/before.html"])), "autofix.png", { width: 1000 });

  // 6. A palette from one brand color, with its contrast proof.
  await shoot(browser, terminal('node skills/ui-color/scripts/palette.mjs "#9a6416" --tint 0.3 --table', run("skills/ui-color/scripts/palette.mjs", ["#9a6416", "--tint", "0.3", "--table"])), "palette.png", { width: 1000 });

  // 6b. Shadows, edges and recesses from one light source, tinted from the page background.
  await shoot(browser, terminal('node skills/ui-depth/scripts/shadow.mjs "#efe9e1" --levels 3', run("skills/ui-depth/scripts/shadow.mjs", ["#efe9e1", "--levels", "3"]), { width: 1120 }), "shadow.png", { width: 1120 });

  // 7. The preference brief.
  await shoot(browser, brief(fs.readFileSync(path.join(root, "examples", "brief.example.md"), "utf8")), "brief.png", { width: 920 });
} finally {
  await browser.close();
  fs.rmSync(work, { recursive: true, force: true });
}
