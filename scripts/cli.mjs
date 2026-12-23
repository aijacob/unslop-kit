#!/usr/bin/env node
// unslop-kit: runs the kit's scanners by name, from npx or a clone.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network. It only picks the script and hands over the arguments.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const COMMANDS = {
  scan: ["unslop-pro/scripts/slop-scan.mjs", "design tells in CSS and markup"],
  copy: ["unslop-copy/scripts/copy-scan.mjs", "tells of generated writing"],
  security: ["unslop-security/scripts/secret-scan.mjs", "secrets and risky code"],
  seo: ["unslop-seo/scripts/seo-scan.mjs", "on-page SEO"],
  perf: ["unslop-perf/scripts/perf-scan.mjs", "page speed"],
  gate: ["unslop-gate/scripts/gate.mjs", "all of the above, one verdict"],
};

const [name, ...rest] = process.argv.slice(2);
if (!Object.hasOwn(COMMANDS, name || "")) {
  const help = !name || name === "--help" || name === "-h";
  const text = `unslop-kit: find what makes a page look generated\n\n  usage: unslop-kit <command> <file-or-folder> [options]\n\n${Object.entries(COMMANDS).map(([k, [, what]]) => `  ${k.padEnd(10)} ${what}`).join("\n")}\n\n  Add --help after a command for its options.`;
  (help ? console.log : console.error)(help ? text : `unslop-kit: unknown command "${name}"\n\n${text}`);
  process.exitCode = help ? 0 : 2;
} else {
  const script = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "skills", COMMANDS[name][0]);
  process.argv = [process.argv[0], script, ...rest];
  await import(pathToFileURL(script).href);
}
