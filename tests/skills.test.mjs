// Every skill is valid on its own: frontmatter, names, links, required sections and house style.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const skillsDir = path.join(root, "skills");
const skills = fs.readdirSync(skillsDir).filter((n) => fs.existsSync(path.join(skillsDir, n, "SKILL.md")));
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

const EXPECTED = ["elementor-blocks", "ui-color", "ui-components", "ui-critique", "ui-dark-mode", "ui-dashboard", "ui-depth", "ui-design-system", "ui-details", "ui-forms", "ui-hero",
  "ui-imagery", "ui-landing", "ui-layout", "ui-rtl", "ui-typography", "unslop-a11y", "unslop-brief", "unslop-copy", "unslop-eyes", "unslop-fix", "unslop-gate", "unslop-motion", "unslop-perf",
  "unslop-pro", "unslop-responsive", "unslop-security", "unslop-seo"];

function markdown(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) markdown(full, out);
    else if (e.name.endsWith(".md")) out.push(full);
  }
  return out;
}

function frontmatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
  assert.ok(m, "missing frontmatter");
  const get = (key) => (new RegExp(`^${key}:\\s*(.+)$`, "m").exec(m[1]) || [])[1];
  return { name: get("name"), description: get("description"), author: get("\\s+author"), version: get("\\s+version"), license: get("license") };
}

test("the twenty-eight skills ship", () => assert.deepEqual([...skills].sort(), EXPECTED));

for (const name of skills) {
  const dir = path.join(skillsDir, name);
  const text = fs.readFileSync(path.join(dir, "SKILL.md"), "utf8");

  test(`${name}: frontmatter`, () => {
    const fm = frontmatter(text);
    assert.equal(fm.name, name);
    assert.ok(/^[a-z0-9-]+$/.test(name) && name.length <= 64);
    assert.ok(fm.description && fm.description.length <= 1024, "description missing or too long");
    assert.ok(/\bUse when\b/.test(fm.description), "description must say when to use the skill");
    assert.ok(!/[<>]/.test(fm.description), "no angle brackets in the description");
    assert.equal(fm.author, "Athul Iyju Jacob");
    assert.equal(fm.version, pkg.version);
    assert.ok(fm.license, "license missing");
  });

  test(`${name}: required sections`, () => {
    if (name !== "unslop-brief" && name !== "unslop-gate") {
      assert.ok(text.includes("\n## Ask first\n"), "no Ask first section");
      assert.ok(text.includes(".unslop/brief.md"), "does not read the brief");
      assert.ok(/\[[^\]]+\]\n/.test(text.split("## Ask first")[1].split("\n## ")[0]), "questions need defaults in brackets");
    }
    assert.ok(text.includes("\n## Before you hand over\n"), "no hand-over section");
    assert.ok(text.includes("\n## Checklist\n") || name === "unslop-brief", "no checklist");
    assert.ok(text.split("\n").length <= 500, "SKILL.md is over 500 lines");
  });

  test(`${name}: every link resolves inside the skill`, () => {
    for (const file of markdown(dir)) {
      const body = fs.readFileSync(file, "utf8");
      for (const m of body.matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)) {
        if (/^(https?:|mailto:)/.test(m[1])) continue;
        const target = path.resolve(path.dirname(file), m[1]);
        assert.ok(target.startsWith(dir + path.sep), `${path.relative(dir, file)}: ${m[1]} points outside the skill`);
        assert.ok(fs.existsSync(target), `${path.relative(dir, file)}: ${m[1]} does not exist`);
      }
    }
  });

  test(`${name}: scripts named in SKILL.md exist`, () => {
    const named = [...text.matchAll(/\$\{CLAUDE_SKILL_DIR\}\/([\w./-]+\.mjs)/g)];
    for (const m of named) assert.ok(fs.existsSync(path.join(dir, m[1])), `${m[1]} does not exist`);
    assert.ok(!/<[\w ]*skill folder>/.test(text), "a placeholder path is easy to skip. Use ${CLAUDE_SKILL_DIR}");
    if (named.length) assert.ok(text.includes("Claude Code fills it in."), "say what the variable stands for, for agents that do not fill it in");
    // Pre-approved commands are limited to this skill's own scanner, named in full.
    const allowed = /^allowed-tools: (.+)$/m.exec(text);
    if (allowed) assert.match(allowed[1], /^Bash\(node "\$\{CLAUDE_SKILL_DIR\}\/scripts\/(slop-scan|copy-scan|gate|seo-scan|perf-scan|secret-scan|contrast)\.mjs" \*\)$/);
  });

  test(`${name}: house style`, () => {
    for (const file of markdown(dir)) {
      const body = fs.readFileSync(file, "utf8");
      assert.ok(!body.includes("\u2014"), `${path.relative(dir, file)}: em dash`);
    }
  });
}

test("plugin manifests agree", () => {
  const plugin = JSON.parse(fs.readFileSync(path.join(root, ".claude-plugin/plugin.json"), "utf8"));
  const market = JSON.parse(fs.readFileSync(path.join(root, ".claude-plugin/marketplace.json"), "utf8"));
  assert.equal(plugin.name, "unslop-kit");
  assert.equal(market.plugins[0].name, plugin.name);
  assert.equal(plugin.version, pkg.version);
  assert.equal(plugin.author.name, "Athul Iyju Jacob");
  assert.equal(market.owner.name, "Athul Iyju Jacob");
});

test("the README lists every skill", () => {
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  for (const name of EXPECTED) assert.ok(readme.includes(`skills/${name})`), `${name} is missing from the README`);
  for (const m of readme.matchAll(/\]\(((?!https?:|#)[^)\s]+)\)|src="((?!https?:)[^"]+)"/g)) {
    const target = (m[1] || m[2]).split("#")[0];
    assert.ok(fs.existsSync(path.join(root, target)), `README links to missing ${target}`);
  }
});

test("one author, one copyright line", () => {
  for (const f of ["LICENSE", "LICENSE-CONTENT.md", "SECURITY.md", "README.md", "CHANGELOG.md"]) assert.ok(fs.existsSync(path.join(root, f)), `${f} missing`);
  assert.ok(fs.readFileSync(path.join(root, "LICENSE"), "utf8").includes("Copyright (c) 2026 Athul Iyju Jacob"));
  assert.equal(pkg.author, "Athul Iyju Jacob <https://athuliyjujacob.com/>");
  for (const name of skills) {
    const text = fs.readFileSync(path.join(skillsDir, name, "SKILL.md"), "utf8");
    assert.ok(text.includes("Part of unslop-kit by Athul Iyju Jacob."), `${name}: no byline`);
  }
});
