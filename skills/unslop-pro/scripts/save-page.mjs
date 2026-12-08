#!/usr/bin/env node
// save-page: saves a live page as one HTML file with its styles inlined, plus a screenshot,
// so a page can be audited and redesigned when all you have is its address.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Needs Playwright in the folder you run it from:
//   npm install -D playwright && npx playwright install chromium
// It opens the one URL you give it. Use it on pages you own or may work on.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `save-page: a live page as one HTML file, with a screenshot

  usage: save-page <url> <out.html> [--dark] [--width 1440]

  Writes <out.html> (scripts removed, stylesheets inlined, images still loaded from the site)
  and <out>.live.png, a full-page screenshot of the live page to compare against.
  exit codes: 0 saved, 2 usage, setup or network error`;

function loadPlaywright() {
  for (const base of [process.cwd(), path.resolve(".")]) {
    try {
      return createRequire(path.join(base, "package.json"))("playwright");
    } catch {}
  }
  console.error("save-page: Playwright is not installed here. Run: npm install -D playwright && npx playwright install chromium");
  process.exit(2);
}

// Makes url(...) references inside a stylesheet absolute, so they survive being inlined.
export function absolutize(css, sheetUrl) {
  return css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (whole, quote, ref) => {
    if (/^(data:|https?:|#|about:)/i.test(ref)) return whole;
    try {
      return `url("${new URL(ref, sheetUrl).href}")`;
    } catch {
      return whole;
    }
  });
}

/* c8 ignore start */
async function collect() {
  // Scroll through the page once so lazy sections and images load.
  const step = Math.max(400, innerHeight - 100);
  for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
    scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 120));
  }
  scrollTo(0, 0);
  const sheets = [];
  for (const sheet of document.styleSheets) {
    if (sheet.ownerNode && sheet.ownerNode.tagName === "STYLE") continue; // already in the document
    try {
      sheets.push({ href: sheet.href, css: [...sheet.cssRules].map((r) => r.cssText).join("\n"), media: sheet.media.mediaText });
    } catch {
      sheets.push({ href: sheet.href, css: null, media: sheet.media.mediaText }); // cross-origin: fetched from Node instead
    }
  }
  const doc = document.documentElement.cloneNode(true);
  doc.querySelectorAll("script, noscript, link[rel~='stylesheet'], link[rel='preload'], link[rel='modulepreload'], base").forEach((n) => n.remove());
  for (const img of doc.querySelectorAll("img[loading]")) img.removeAttribute("loading");
  return { html: doc.outerHTML, sheets, base: document.baseURI, doctype: document.doctype ? `<!doctype ${document.doctype.name}>` : "<!doctype html>" };
}
/* c8 ignore stop */

async function main(argv) {
  const positional = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--width");
  if (argv.includes("--help") || argv.includes("-h") || positional.length !== 2 || !/^https?:\/\//.test(positional[0])) {
    console.log(USAGE);
    process.exit(argv.includes("--help") || argv.includes("-h") ? 0 : 2);
  }
  const [url, outFile] = positional;
  const wi = argv.indexOf("--width");
  const width = wi > -1 ? Number(argv[wi + 1]) || 1440 : 1440;
  const { chromium } = loadPlaywright();
  const chrome = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && fs.existsSync(p));
  const browser = await chromium.launch(chrome ? { executablePath: chrome } : {});
  try {
    const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: argv.includes("--dark") ? "dark" : "light" });
    await page.goto(url, { waitUntil: "networkidle", timeout: 45000 }).catch(() => page.waitForLoadState("load"));
    const data = await page.evaluate(collect);
    await page.waitForTimeout(300);
    const out = path.resolve(outFile);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await page.screenshot({ path: out.replace(/\.html?$/i, "") + ".live.png", fullPage: true });

    const styles = [];
    for (const sheet of data.sheets) {
      let css = sheet.css;
      if (css === null && sheet.href) {
        const res = await page.request.get(sheet.href).catch(() => null);
        css = res && res.ok() ? await res.text() : "";
      }
      if (!css) continue;
      const fixed = absolutize(css, sheet.href || data.base);
      styles.push(`<style${sheet.media ? ` media="${sheet.media.replace(/"/g, "&quot;")}"` : ""}>\n/* from ${sheet.href || "the page"} */\n${fixed}\n</style>`);
    }
    const head = `<base href="${data.base}">\n${styles.join("\n")}`;
    const html = /<head[^>]*>/i.test(data.html) ? data.html.replace(/<head([^>]*)>/i, (m) => `${m}\n${head}`) : data.html.replace(/<html([^>]*)>/i, (m) => `${m}<head>${head}</head>`);
    fs.writeFileSync(out, `${data.doctype}\n<!-- Saved from ${url} by unslop-kit save-page. Scripts removed, stylesheets inlined. -->\n${html}\n`);
    console.log(`Saved ${out}`);
    console.log(`Live screenshot: ${out.replace(/\.html?$/i, "")}.live.png`);
    console.log("Script-drawn content, such as canvas backgrounds and carousels, is not in the saved file. Describe it from the screenshot.");
  } catch (err) {
    console.error(`save-page: ${String(err.message).split("\n")[0]}`);
    process.exitCode = 2;
  } finally {
    await browser.close();
  }
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) await main(process.argv.slice(2));
