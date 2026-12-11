#!/usr/bin/env node
// compare: pixel difference between two screenshots, with a picture of what changed.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Needs Playwright in the folder you run it from (it uses the browser to decode the images).
// Reads the two files you name and writes one diff image. No network.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `compare: what changed between two screenshots

  usage: compare <before.png> <after.png> [--out diff.png] [--tolerance 24] [--max PERCENT] [--json]

  --out FILE      where to write the diff image (default: diff.png)
  --tolerance N   per-channel difference (0 to 255) that counts as a change (default: 24)
  --max PERCENT   exit with 1 if more than this share of pixels changed
  exit codes: 0 done (or within --max), 1 over --max, 2 usage or setup error`;

// Turns per-band counts into a short description. Pure, so it can be tested without a browser.
export function describe({ width, height, changed, total, bands, box, sameSize }) {
  const percent = total ? Math.round((changed / total) * 10000) / 100 : 0;
  const hot = bands.map((share, i) => ({ share, i })).filter((b) => b.share >= 0.5);
  const names = ["top", "upper", "upper middle", "middle", "middle", "lower middle", "lower", "bottom"];
  let where = "no visible change";
  if (changed) where = hot.length === 0 ? "small scattered changes" : hot.length >= 6 ? "changes across the whole image" : `mostly in the ${[...new Set(hot.map((b) => names[Math.min(names.length - 1, Math.floor((b.i / bands.length) * names.length))]))].join(", ")} part`;
  return { width, height, sameSize, changedPixels: changed, changedPercent: percent, box: changed ? box : null, where, bands: bands.map((b) => Math.round(b * 10) / 10) };
}

function loadPlaywright() {
  for (const base of [process.cwd(), path.resolve(".")]) {
    try {
      return createRequire(path.join(base, "package.json"))("playwright");
    } catch {}
  }
  console.error("compare: Playwright is not installed here. Run: npm install -D playwright && npx playwright install chromium");
  process.exit(2);
}

/* c8 ignore start */
async function diffInPage({ before, after, tolerance }) {
  const load = (src) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("could not decode an image"));
    img.src = src;
  });
  const [a, b] = await Promise.all([load(before), load(after)]);
  const width = Math.max(a.width, b.width), height = Math.max(a.height, b.height);
  const data = (img) => {
    const c = document.createElement("canvas");
    c.width = width; c.height = height;
    const x = c.getContext("2d", { willReadFrequently: true });
    x.fillStyle = "#ffffff";
    x.fillRect(0, 0, width, height);
    x.drawImage(img, 0, 0);
    return x.getImageData(0, 0, width, height);
  };
  const da = data(a), db = data(b);
  const out = document.createElement("canvas");
  out.width = width; out.height = height;
  const ox = out.getContext("2d");
  const od = ox.createImageData(width, height);
  const bandCount = 16, bandChanged = new Array(bandCount).fill(0), bandTotal = new Array(bandCount).fill(0);
  let changed = 0, minX = width, minY = height, maxX = 0, maxY = 0;
  for (let y = 0; y < height; y++) {
    const band = Math.min(bandCount - 1, Math.floor((y / height) * bandCount));
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const diff = Math.max(Math.abs(da.data[i] - db.data[i]), Math.abs(da.data[i + 1] - db.data[i + 1]), Math.abs(da.data[i + 2] - db.data[i + 2]));
      bandTotal[band]++;
      if (diff > tolerance) {
        changed++; bandChanged[band]++;
        if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
        od.data[i] = 224; od.data[i + 1] = 48; od.data[i + 2] = 30; od.data[i + 3] = 255;
      } else {
        const gray = Math.round((db.data[i] * 0.3 + db.data[i + 1] * 0.59 + db.data[i + 2] * 0.11) * 0.35 + 255 * 0.65);
        od.data[i] = od.data[i + 1] = od.data[i + 2] = gray; od.data[i + 3] = 255;
      }
    }
  }
  ox.putImageData(od, 0, 0);
  return {
    width, height, changed, total: width * height, sameSize: a.width === b.width && a.height === b.height,
    bands: bandChanged.map((n, i) => (bandTotal[i] ? (n / bandTotal[i]) * 100 : 0)),
    box: { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 },
    png: out.toDataURL("image/png"),
  };
}
/* c8 ignore stop */

async function main(argv) {
  if (!argv.length || argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    process.exit(argv.length ? 0 : 2);
  }
  const valued = ["--out", "--tolerance", "--max"];
  const opt = (name, fallback) => {
    const i = argv.indexOf(name);
    return i > -1 && argv[i + 1] !== undefined ? argv[i + 1] : fallback;
  };
  const files = argv.filter((a, i) => !a.startsWith("--") && !valued.includes(argv[i - 1]));
  if (files.length !== 2 || files.some((f) => !fs.existsSync(f))) {
    console.error(`compare: ${files.length !== 2 ? "give two image files" : `"${files.find((f) => !fs.existsSync(f))}" not found`}\n\n${USAGE}`);
    process.exit(2);
  }
  const tolerance = Math.max(0, Math.min(255, Number(opt("--tolerance", "24")) || 0));
  const max = opt("--max", null) === null ? null : Number(opt("--max", null));
  const outFile = path.resolve(opt("--out", "diff.png"));
  const dataUrl = (f) => `data:image/${path.extname(f).slice(1).toLowerCase().replace("jpg", "jpeg") || "png"};base64,${fs.readFileSync(f).toString("base64")}`;

  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  let result;
  try {
    const page = await browser.newPage();
    result = await page.evaluate(diffInPage, { before: dataUrl(files[0]), after: dataUrl(files[1]), tolerance });
  } catch (err) {
    console.error(`compare: ${err.message.split("\n")[0]}`);
    process.exit(2);
  } finally {
    await browser.close();
  }
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, Buffer.from(result.png.split(",")[1], "base64"));
  const summary = { ...describe(result), diff: outFile };
  if (argv.includes("--json")) console.log(JSON.stringify(summary, null, 2));
  else {
    console.log(`${summary.changedPercent}% of pixels changed (${summary.changedPixels} of ${result.total}), ${summary.where}`);
    if (!summary.sameSize) console.log("The two images are different sizes, so the page length or width changed");
    if (summary.box) console.log(`Changed area: ${summary.box.w} by ${summary.box.h}px at ${summary.box.x}, ${summary.box.y}`);
    console.log(`Diff image: ${outFile} (changed pixels in red over a faded copy of the second image)`);
  }
  // Let piped output drain before exiting, or large --json output is cut off at 64 KB.
  process.exitCode = max !== null && summary.changedPercent > max ? 1 : 0;
  process.stdout.write("", () => process.exit(process.exitCode));
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) await main(process.argv.slice(2));
