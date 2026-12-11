import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { ratio, parseColor, splitPair, grade } from "../skills/unslop-a11y/scripts/contrast.mjs";
import { scanText, isTitleCase } from "../skills/unslop-copy/scripts/copy-scan.mjs";
import { inventory, toRgb, hex } from "../skills/ui-design-system/scripts/extract.mjs";
import { zip, crc32 } from "../scripts/package-skills.mjs";

test("contrast matches known WCAG values", () => {
  assert.equal(ratio("#000000", "#ffffff"), 21);
  assert.equal(ratio("#ffffff", "#ffffff"), 1);
  assert.equal(ratio("#6b7280", "#ffffff"), 4.83);
  assert.equal(ratio("#767676", "#ffffff"), 4.54);
  assert.ok(grade(4.5)["AA text"] && !grade(4.49)["AA text"]);
});

test("contrast parses colors and pairs", () => {
  assert.deepEqual(parseColor("#fff"), { r: 255, g: 255, b: 255, a: 1 });
  assert.equal(parseColor("rgb(0 0 0 / 50%)").a, 0.5);
  assert.deepEqual(splitPair("rgb(0 0 0 / 0.5)/white"), ["rgb(0 0 0 / 0.5)", "white"]);
  assert.equal(splitPair("#000"), null);
  assert.ok(ratio("rgba(0,0,0,0.5)", "#ffffff") < ratio("#000", "#fff"));
});

test("copy-scan finds the common tells", () => {
  const html = [
    "<h1>Supercharge Your Learning Journey Today</h1>",
    "<p>In today's fast-paced world, it's not just a class, it's a movement \u2014 truly!</p>",
    "<p>Trusted by 10,000+ parents. Only 3 spots left</p>",
    "<button>Submit</button>",
  ].join("\n");
  const checks = new Set(scanText(html, "a.html").map((f) => f.check));
  for (const id of ["hype", "title-case", "em-dash", "not-x-but-y", "stock-opener", "intensifier", "exclamation", "unsourced-proof", "false-urgency", "generic-button"]) {
    assert.ok(checks.has(id), `missing ${id}`);
  }
});

test("copy-scan flags middle-dot meta strings, not a single dot", () => {
  assert.deepEqual(scanText("<p>Design \u00B7 Engineering \u00B7 Dubai</p>", "a.html").map((f) => f.check), ["dot-meta"]);
  assert.deepEqual(scanText("<p>Athul \u00B7 4 min read</p>", "b.html"), []);
});

test("copy-scan stays quiet on plain copy and skips code blocks", () => {
  const html = "<style>.a::after{content:'Unlock!'}</style>\n<h2>Robotics classes for ages 8 to 16</h2>\n<p>Book a free trial class in Mirdif.</p>\n<script>if (a !== b) run()</script>";
  assert.deepEqual(scanText(html, "b.html"), []);
  assert.deepEqual(scanText("Run `npm run slop-scan -- <path>` to scan.\n```\nUnlock it now!\n```", "c.md"), []);
  assert.deepEqual(scanText("<p>\u00A9 2026 Jacob\u2122</p>", "d.html"), [], "legal marks are not emoji");
  assert.deepEqual(scanText("<p>Great \u2728</p>", "e.html").map((f) => f.check), ["emoji"]);
  assert.equal(isTitleCase("Robotics classes for kids"), false);
  assert.equal(isTitleCase("Build The Future Today"), true);
});

test("extract inventories values and flags near duplicates", () => {
  const css = ".a{color:#1f1f1f;padding:13px 24px;font-family:'Barlow Condensed',sans-serif;border-radius:12px}\n.b{color:#1e1e1f;gap:8px;transition:opacity 200ms ease-out}\n.c{content:'&#039;'}";
  const inv = inventory([["s.css", css]]);
  assert.deepEqual(inv.colors.map((c) => c.value).sort(), ["#1e1e1f", "#1f1f1f"]);
  assert.equal(inv.nearDuplicateColors.length, 1);
  assert.deepEqual(inv.offGridSpacing.map((s) => s.value), ["13px"]);
  assert.equal(inv.fontFamilies[0].value, "Barlow Condensed");
  assert.equal(inv.durations[0].value, "200ms");
  assert.equal(hex(toRgb("hsl(0 0% 100%)")), "#ffffff");
});

test("package-skills writes a valid zip", () => {
  assert.equal(crc32(Buffer.from("123456789")), 0xcbf43926);
  const data = Buffer.from("hello unslop ".repeat(50));
  const buf = zip([{ name: "x/SKILL.md", data }, { name: "x/a.txt", data: Buffer.from("a") }]);
  assert.equal(buf.readUInt32LE(0), 0x04034b50);
  const end = buf.length - 22;
  assert.equal(buf.readUInt32LE(end), 0x06054b50);
  assert.equal(buf.readUInt16LE(end + 10), 2);
  const nameLen = buf.readUInt16LE(26);
  const size = buf.readUInt32LE(18);
  const body = buf.subarray(30 + nameLen, 30 + nameLen + size);
  assert.equal(buf.readUInt16LE(8), 8);
  assert.deepEqual(zlib.inflateRawSync(body), data);
  const tmp = path.join(os.tmpdir(), `unslop-kit-${process.pid}.zip`);
  fs.writeFileSync(tmp, buf);
  fs.rmSync(tmp);
});

test("extract reads durations without a leading zero", () => {
  const inv = inventory([["s.css", ".a{transition:opacity .3s ease-out}\n.b{transition:transform .3s ease-out}\n.c{animation:spin 1.5s ease-in-out}"]]);
  assert.deepEqual(inv.durations.map((d) => d.value).sort(), [".3s", "1.5s"]);
});
