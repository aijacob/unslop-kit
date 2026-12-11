#!/usr/bin/env node
// shots: screenshots a page at several widths and reports layout problems per width.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Needs Playwright in the project you run it from:
//   npm install -D playwright && npx playwright install chromium
import { createRequire } from "node:module";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const USAGE = `shots: responsive screenshots and checks

  usage: shots <url-or-file> [--out shots] [--widths 360,390,768,1024,1280,1440] [--dark] [--full]

  --out DIR      folder for the PNGs and report.json (default: shots)
  --widths LIST  viewport widths in px
  --dark         emulate a dark color scheme
  --full         full-page screenshots instead of the first screen
  exit codes: 0 no problems found, 1 problems found, 2 usage or setup error`;

const args = process.argv.slice(2);
if (!args.length || args.includes("--help") || args.includes("-h")) {
  console.log(USAGE);
  process.exit(args.length ? 0 : 2);
}
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i > -1 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const target = args.find((a, i) => !a.startsWith("--") && !["--out", "--widths"].includes(args[i - 1]));
if (!target) {
  console.error(`shots: missing <url-or-file>\n\n${USAGE}`);
  process.exit(2);
}
const url = /^https?:\/\//.test(target) ? target : existsSync(target) ? pathToFileURL(resolve(target)).href : null;
if (!url) {
  console.error(`shots: "${target}" is not a URL or a file on disk`);
  process.exit(2);
}
const out = resolve(opt("--out", "shots"));
const widths = opt("--widths", "360,390,768,1024,1280,1440").split(",").map(Number).filter((n) => n >= 200);
const scheme = args.includes("--dark") ? "dark" : "light";
const full = args.includes("--full");

function loadPlaywright() {
  for (const base of [process.cwd(), resolve(".")]) {
    try {
      return createRequire(join(base, "package.json"))("playwright");
    } catch {}
  }
  console.error("shots: Playwright is not installed here. Run: npm install -D playwright && npx playwright install chromium");
  process.exit(2);
}

const { chromium } = loadPlaywright();
const chrome = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p));
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(chrome ? { executablePath: chrome } : {});
const report = [];
try {
  for (const width of widths) {
    const page = await browser.newPage({ viewport: { width, height: width < 768 ? 800 : 900 }, colorScheme: scheme, deviceScaleFactor: 1 });
    await page.goto(url, { waitUntil: "networkidle", timeout: 45000 }).catch(() => page.waitForLoadState("load"));
    await page.waitForTimeout(400);
    const problems = await page.evaluate((vw) => {
      const found = [];
      const doc = document.documentElement;
      if (doc.scrollWidth > vw + 1) found.push({ type: "horizontal-scroll", detail: `page is ${doc.scrollWidth}px wide in a ${vw}px viewport` });
      const describe = (el) => {
        const id = el.id ? `#${el.id}` : "";
        const cls = typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : "";
        return `${el.tagName.toLowerCase()}${id}${cls}`;
      };
      let overflow = 0, small = 0, tiny = 0;
      for (const el of document.querySelectorAll("body *")) {
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (overflow < 8 && (r.right > vw + 1 || r.left < -1) && cs.position !== "fixed" && !el.closest("[aria-hidden='true']")) {
          let clipped = false;
          for (let p = el.parentElement; p; p = p.parentElement) {
            const ps = getComputedStyle(p);
            if (/(hidden|clip|auto|scroll)/.test(ps.overflowX)) { clipped = true; break; }
          }
          if (!clipped) { overflow++; found.push({ type: "overflow", detail: `${describe(el)} spans ${Math.round(r.left)} to ${Math.round(r.right)}px` }); }
        }
        const interactive = el.matches("a[href], button, input:not([type=hidden]), select, textarea, [role=button], summary");
        if (interactive && vw < 768 && small < 8 && (r.width < 24 || r.height < 24) && !el.closest("p, li")) {
          small++;
          found.push({ type: "small-target", detail: `${describe(el)} is ${Math.round(r.width)}x${Math.round(r.height)}px` });
        }
        const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (hasText && tiny < 8 && parseFloat(cs.fontSize) < 12) {
          tiny++;
          found.push({ type: "tiny-text", detail: `${describe(el)} at ${cs.fontSize}` });
        }
      }
      return found;
    }, width);
    const file = join(out, `${String(width).padStart(4, "0")}.png`);
    await page.screenshot({ path: file, fullPage: full });
    report.push({ width, screenshot: file, problems });
    console.log(`${String(width).padStart(5)}px  ${problems.length ? problems.length + " problems" : "ok"}`);
    for (const p of problems) console.log(`         ${p.type.padEnd(17)} ${p.detail}`);
    await page.close();
  }
} finally {
  await browser.close();
}
writeFileSync(join(out, "report.json"), JSON.stringify({ url, scheme, report }, null, 2));
console.log(`\nScreenshots and report.json in ${out}`);
// Let piped output drain before exiting, or large --json output is cut off at 64 KB.
process.exitCode = report.some((r) => r.problems.length) ? 1 : 0;
process.stdout.write("", () => process.exit(process.exitCode));
