import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scanHtml as seo } from "../skills/unslop-seo/scripts/seo-scan.mjs";
import { scanHtml as perf } from "../skills/unslop-perf/scripts/perf-scan.mjs";
import { runGate, CHECKS, score } from "../skills/unslop-gate/scripts/gate.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ids = (findings, level) => findings.filter((f) => !level || f.level === level).map((f) => f.check);

const GOOD = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pottery classes in Dubai | Clayroom</title>
<meta name="description" content="Weekend pottery classes for adults and kids in Dubai, with all clay, tools and firing included in the price.">
<link rel="canonical" href="https://example.com/classes/">
<meta property="og:title" content="Pottery classes in Dubai"><meta property="og:description" content="Weekend classes"><meta property="og:image" content="https://example.com/og.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Course","name":"Wheel throwing"}</script>
</head><body><h1>Pottery classes in Dubai</h1><h2>Dates</h2>
<img src="a.webp" alt="A student at the wheel" width="800" height="600">
<a href="/dates/">See the course dates</a></body></html>`;

test("seo-scan passes a complete page", () => assert.deepEqual(seo(GOOD), []));

test("seo-scan reports what a bare page is missing", () => {
  const bare = `<html><head><title>Home</title><meta name="robots" content="noindex">
<script type="application/ld+json">{broken</script></head>
<body><h1>One</h1><h1>Two</h1><h4>Skip</h4><img src="a.png"><a href="#">click here</a><a href="/x"></a></body></html>`;
  const found = seo(bare);
  for (const id of ["lang", "description", "viewport", "img-alt", "structured-data"]) assert.ok(ids(found, "error").includes(id), `missing error ${id}`);
  for (const id of ["title-length", "noindex", "canonical", "open-graph", "h1", "heading-order", "empty-link", "link-text"]) assert.ok(ids(found, "warn").includes(id), `missing warning ${id}`);
  assert.ok(found.every((f) => f.line >= 1));
});

test("seo-scan gives fragments content checks only", () => {
  const block = `<section><h2>Courses</h2><p>Text</p><img src="a.webp" alt=""></section>`;
  assert.deepEqual(seo(block), []);
  assert.deepEqual(ids(seo(`<section><h2>Courses</h2><img src="a.webp"></section>`)), ["img-alt"]);
});

test("perf-scan passes a lean page", () => assert.deepEqual(perf(GOOD), []));

test("perf-scan reports the usual causes of a slow page", () => {
  const slow = `<html><head><meta charset="utf-8">
<script src="https://a.example/x.js"></script>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter">
<style>@import url("more.css");</style></head><body>
<img src="hero.jpg" loading="lazy" alt=""><img src="b.jpg" alt=""><img src="c.jpg" alt=""><img src="d.jpg" alt="">
<iframe src="https://maps.example/embed"></iframe><video autoplay src="v.mp4"></video>
<script src="/app.js" defer></script></body></html>`;
  const found = ids(perf(slow));
  for (const id of ["img-dimensions", "lcp-lazy", "img-lazy", "blocking-script", "font-display", "css-import", "iframe-lazy", "video-poster"]) assert.ok(found.includes(id), `missing ${id}`);
  assert.equal(perf(slow).filter((f) => f.check === "blocking-script").length, 1, "a deferred script is not blocking");
});

test("gate: the fixed demo passes strictly and the slop demo fails", async () => {
  const after = await runGate(path.join(root, "examples", "after.html"), { strict: true });
  assert.equal(after.pass, true);
  assert.deepEqual(after.results.map((r) => [r.id, r.status, r.findings.length]), CHECKS.map((c) => [c.id, "pass", 0]));

  const before = await runGate(path.join(root, "examples", "before.html"));
  assert.equal(before.pass, false);
  const status = Object.fromEntries(before.results.map((r) => [r.id, r.status]));
  assert.equal(status.design, "fail");
  assert.equal(status.copy, "fail");
  assert.equal(status.seo, "fail");
  assert.ok(before.results.find((r) => r.id === "security").warns >= 3);
  assert.equal(after.score, 100);
  assert.ok(before.score < 50, `the slop demo scores ${before.score}`);
});

test("gate: the score costs 15 per blocking finding and 3 per warning, never below 0", () => {
  assert.equal(score(0, 0), 100);
  assert.equal(score(1, 2), 79);
  assert.equal(score(9, 0), 0);
});

test("gate: the Elementor template passes strictly", async () => {
  const out = await runGate(path.join(root, "skills", "elementor-blocks", "assets"), { strict: true });
  assert.equal(out.pass, true);
});

test("gate: a missing skill is reported, never passed", async () => {
  const out = await runGate(path.join(root, "examples", "after.html"), { skillsDir: path.join(root, "tests") });
  assert.equal(out.pass, false);
  assert.ok(out.results.every((r) => r.status === "not installed"));
  const only = await runGate(path.join(root, "examples", "after.html"), { only: ["copy"] });
  assert.deepEqual(only.results.map((r) => r.id), ["copy"]);
});
