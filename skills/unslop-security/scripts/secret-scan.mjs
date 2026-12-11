#!/usr/bin/env node
// secret-scan: finds committed secrets and risky code patterns, with file and line.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies, no network. Secrets are masked in the output.
// A finding is a prompt to review the line, not proof of a vulnerability.
// Add "secret-scan:allow" on a line to skip it after you have reviewed it.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = `secret-scan: committed secrets and risky code patterns

  usage: secret-scan <file-or-folder> [--json] [--min high|medium|low]

  --json       machine-readable findings on stdout
  --min LEVEL  only report this severity and above (default: low)
  --list       print every check
  exit codes: 0 no high findings, 1 at least one high finding, 2 usage error`;

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", ".next", ".nuxt", "vendor", "coverage", ".venv", "venv", "__pycache__"]);
const SKIP_FILES = /(^|[\\/])(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|composer\.lock|.*\.min\.(js|css)|.*\.map)$/i;
const BINARY = /\.(png|jpe?g|gif|webp|avif|ico|svgz|pdf|zip|gz|tar|7z|rar|woff2?|ttf|otf|eot|mp[34]|mov|webm|wasm|exe|dll|so|dylib|skill|psd|ai)$/i;
const RANK = { high: 3, medium: 2, low: 1 };

const PLACEHOLDER = /^(your|my|some|example|sample|test|dummy|fake|demo|change|replace|insert|enter|todo|xxx+|\*+|\.+|null|none|undefined|true|false|password|secret|placeholder|redacted)|example|placeholder|changeme|<[^>]*>|\$\{|\{\{|%[A-Z_]+%|process\.env|getenv|env\(/i;

export function mask(value) {
  const v = String(value);
  return v.length <= 8 ? `${v.slice(0, 2)}***` : `${v.slice(0, 4)}***(${v.length} chars)`;
}

// Each secret rule returns the secret text so it can be masked.
export const SECRET_RULES = [
  { id: "private-key", sev: "high", why: "Private key in the project. Remove it, rotate it, and load it from a secret store", re: /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/ },
  { id: "aws-access-key", sev: "high", why: "AWS access key ID. Rotate it and use environment variables or a role", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { id: "github-token", sev: "high", why: "GitHub token. Revoke it and use a secret store", re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/ },
  { id: "stripe-secret-key", sev: "high", why: "Stripe secret or restricted key. Roll it and keep it server-side", re: /\b(?:sk|rk)_live_[0-9a-zA-Z]{20,}\b/ },
  { id: "slack-token", sev: "high", why: "Slack token. Revoke it and use a secret store", re: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/ },
  { id: "ai-api-key", sev: "high", why: "AI provider API key. Revoke it and call the provider from your server", re: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{32,}\b/ },
  { id: "sendgrid-key", sev: "high", why: "SendGrid API key. Revoke it and keep it server-side", re: /\bSG\.[A-Za-z0-9_-]{16,}\.[A-Za-z0-9_-]{16,}\b/ },
  { id: "google-api-key", sev: "medium", why: "Google API key. In browser code it must be restricted by referrer and by API", re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: "db-url-credentials", sev: "high", why: "Database URL with a password in it. Move it to an environment variable and rotate the password",
    re: /\b(?:postgres(?:ql)?|mysql|mariadb|mongodb(?:\+srv)?|redis|amqp)s?:\/\/[^\s:@/'"`]+:([^\s@/'"`]{3,})@[^\s/'"`]+/, group: 1 },
  { id: "hardcoded-credential", sev: "medium", why: "Value assigned to a credential-like name. If it is real, move it out of the code and rotate it",
    re: /\b[A-Za-z0-9_]*(?:password|passwd|pwd|secret|api[_-]?key|apikey|access[_-]?token|auth[_-]?token|client[_-]?secret|private[_-]?key)[A-Za-z0-9_]*["']?\s*(?:=>|[:=])\s*["'`]([^"'`\s]{8,})["'`]/i, group: 1 },
];

const has = (re) => (line) => (re.test(line) ? line : null);
const both = (a, b) => (line) => (a.test(line) && b.test(line) ? line : null);
const unless = (a, b) => (line) => (a.test(line) && !b.test(line) ? line : null);

export const CODE_RULES = [
  { id: "eval", sev: "medium", why: "Runs a string as code. Replace it, or prove the string can never contain user input", test: has(/\beval\s*\(|\bnew\s+Function\s*\(/) },
  { id: "raw-html", sev: "medium", why: "Writes raw HTML. Sanitize the value or set text instead",
    test: (line) => {
      if (/dangerouslySetInner[H]TML|\bv-html\s*=|\{@ht[m]l\b|\.insertAdjacent[H]TML\s*\(|document\.write(ln)?\s*\(/.test(line)) return line;
      const m = /\.(?:inner|outer)HTML\s*\+?=\s*(.+)$/.exec(line);
      if (!m) return null;
      const rhs = m[1].trim().replace(/;$/, "");
      const plain = /^(["'])(?:(?!\1).)*\1$/.test(rhs) || (/^`[^`]*`$/.test(rhs) && !rhs.includes("${"));
      return plain ? null : line;
    } },
  { id: "sql-built-from-input", sev: "high", why: "SQL built by joining strings. Use parameters or a prepared statement",
    test: (line) => {
      if (!/\b(select|insert|update|delete)\b/i.test(line)) return null;
      if (/\b(query|execute|exec|raw|prepare)\s*\(\s*(`[^`]*\$\{|["'][^"']*["']\s*[+.]\s*[$\w])/.test(line)) return line;
      if (/(\$wpdb->(query|get_results|get_row|get_var|get_col)|mysqli_query|->query|->exec)\s*\([^;]*"[^"]*\{?\$\w/.test(line) && !/prepare\s*\(/.test(line)) return line;
      return null;
    } },
  { id: "php-output-of-input", sev: "high", why: "Request data printed without escaping. Escape it for the context (esc_html, htmlspecialchars)",
    test: unless(/\b(echo|print|printf)\b[^;]*\$_(GET|POST|REQUEST|COOKIE|SERVER)\b/, /esc_\w+|htmlspecialchars|htmlentities|intval|absint|sanitize_\w+|wp_kses/) },
  { id: "php-include-of-input", sev: "high", why: "File path taken from the request. Use a fixed allowlist of files", test: has(/\b(include|require)(_once)?\b[^;]*\$_(GET|POST|REQUEST|COOKIE)\b/) },
  { id: "php-unserialize-of-input", sev: "high", why: "Unserializes request data. Use JSON instead", test: has(/\bunserialize\s*\(\s*\$_(GET|POST|REQUEST|COOKIE)\b/) },
  { id: "command-from-input", sev: "high", why: "Shell command built from request data. Pass arguments as a list and validate them",
    test: has(/\b(exec|shell_exec|system|passthru|popen|proc_open)\s*\([^;]*\$_(GET|POST|REQUEST|COOKIE)\b/) },
  { id: "tls-verification-off", sev: "high", why: "Certificate checks are turned off. Remove this and fix the certificate",
    test: has(/rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*["']?0|\bverify\s*=\s*False\b|CURLOPT_SSL_VERIFY(PEER|HOST)\s*,\s*(false|0)\b/) },
  { id: "jwt-none", sev: "high", why: "JWT accepted without a signature. Pin the real algorithm", test: has(/algorithms?\s*[:=]\s*\[?\s*["']none["']/i) },
  { id: "weak-password-hash", sev: "high", why: "MD5 or SHA-1 near a password. Use Argon2id or bcrypt through a maintained library", test: both(/\b(md5|sha1)\s*\(/i, /pass(word|wd)?/i) },
  { id: "predictable-random", sev: "medium", why: "Math.random near a token or code. Use crypto.randomBytes or crypto.getRandomValues",
    test: both(/Math\.random\s*\(/, /token|secret|otp|password|nonce|session|reset|invite|code/i) },
  { id: "token-in-web-storage", sev: "medium", why: "Token kept in localStorage or sessionStorage, where any script can read it. Prefer an HttpOnly cookie",
    test: has(/(localStorage|sessionStorage)\.setItem\s*\(\s*["'`][^"'`]*(token|jwt|secret|session)/i) },
  { id: "cookie-flags-off", sev: "medium", why: "Cookie protection turned off. Session cookies need HttpOnly, Secure and SameSite", test: has(/\bhttpOnly\s*:\s*false|\bsecure\s*:\s*false/) },
  { id: "cors-wildcard", sev: "low", why: "Wildcard or reflected CORS origin. Never combine it with credentials; prefer an allowlist",
    test: has(/Access-Control-Allow-Origin["']?\s*[:,]\s*["']\*["']|\borigin\s*:\s*(["']\*["']|true)\b/) },
  { id: "csrf-off", sev: "medium", why: "CSRF protection turned off. Keep it on for every state-changing request", test: has(/\bcsrf\s*:\s*false|@csrf_exem[p]t|csrf_exem[p]t\s*\(/) },
  { id: "debug-on", sev: "medium", why: "Debug mode switched on in code. It must be off in production", test: has(/define\s*\(\s*["']WP_DEBUG["']\s*,\s*true\b|^\s*DEBUG\s*=\s*True\b|\bAPP_DEBUG\s*=\s*true\b/) },
  { id: "mixed-content", sev: "medium", why: "Resource loaded over http. Use https",
    test: has(/<(script|link|img|iframe|video|audio|source)\b[^>]*\b(src|href)\s*=\s*["']http:\/\/(?!localhost|127\.0\.0\.1)/i) },
  { id: "script-without-integrity", sev: "low", why: "Third-party script without an integrity hash. Add SRI for fixed-version files, or self-host",
    test: unless(/<script\b[^>]*\bsrc\s*=\s*["'](https?:)?\/\/[^"']+["']/i, /\bintegrity\s*=/i) },
];

const SENSITIVE_NAMES = [
  { re: /^\.env(\.(?!example|sample|template|dist)[\w.-]+)?$/i, id: "env-file", why: "Environment file in the project. Keep it out of git and out of the web root" },
  { re: /^(id_rsa|id_dsa|id_ecdsa|id_ed25519)$|\.(pem|p12|pfx|key|keystore|jks)$/i, id: "key-file", why: "Key or certificate file in the project. Keep it out of git and out of the web root" },
  { re: /\.(sql|sqlite3?|dump|bak)$|\.sql\.gz$/i, id: "data-dump", why: "Database dump or backup in the project. Remove it from git and the web root" },
  { re: /^(\.htpasswd|wp-config\.php\.(bak|old|save|txt)|debug\.log|phpinfo\.php|adminer\.php)$/i, id: "sensitive-file", why: "File that should not be reachable from the web or kept in git" },
];

function gitignored(root) {
  try {
    return fs.readFileSync(path.join(root, ".gitignore"), "utf8").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  } catch {
    return [];
  }
}

const excerpt = (line, max = 60) => {
  const text = line.trim();
  return text.length > max ? `${text.slice(0, max - 3)}...` : text;
};

export function scanText(source, file = "input.js") {
  const findings = [];
  const prose = /\.(md|mdx|txt|rst)$/i.test(file); // documentation: look for secrets, not code patterns
  source.split(/\r?\n/).forEach((line, i) => {
    if (line.length > 4000 || /secret-scan:allow/.test(line)) return;
    for (const rule of SECRET_RULES) {
      const m = rule.re.exec(line);
      if (!m) continue;
      const value = rule.group ? m[rule.group] : m[0];
      if (rule.id === "hardcoded-credential" || rule.id === "db-url-credentials") {
        if (PLACEHOLDER.test(value) || /^(.)\1+$/.test(value)) continue;
      }
      findings.push({ file, line: i + 1, check: rule.id, severity: rule.sev, match: rule.id === "private-key" ? m[0] : mask(value), why: rule.why });
    }
    for (const rule of prose ? [] : CODE_RULES) {
      const hit = rule.test(line);
      if (hit) findings.push({ file, line: i + 1, check: rule.id, severity: rule.sev, match: excerpt(line), why: rule.why });
    }
  });
  const specific = new Set(findings.filter((f) => f.check !== "hardcoded-credential").map((f) => f.line));
  return findings.filter((f) => f.check !== "hardcoded-credential" || !specific.has(f.line));
}

function walk(target, out = []) {
  const stat = fs.statSync(target);
  if (stat.isFile()) return [target];
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

export function scan(target, { min = "low" } = {}) {
  const abs = path.resolve(target);
  const root = fs.statSync(abs).isDirectory() ? abs : path.dirname(abs);
  const ignored = gitignored(root);
  const files = walk(abs);
  const findings = [];
  for (const full of files) {
    const rel = path.relative(root, full).split(path.sep).join("/") || path.basename(full);
    const base = path.basename(full);
    for (const s of SENSITIVE_NAMES) {
      if (!s.re.test(base)) continue;
      const covered = ignored.some((p) => p === base || p === `/${rel}` || p === rel || (p.startsWith("*") && base.endsWith(p.slice(1))) || (p.endsWith("*") && base.startsWith(p.slice(0, -1))));
      findings.push({ file: rel, line: 0, check: s.id, severity: covered ? "low" : "high", match: base, why: covered ? `${s.why}. It is listed in .gitignore; check it is not deployed` : `${s.why}. It is not in .gitignore` });
    }
    if (BINARY.test(base) || SKIP_FILES.test(full)) continue;
    let text;
    try {
      if (fs.statSync(full).size > 1_000_000) continue;
      text = fs.readFileSync(full, "utf8");
    } catch {
      continue;
    }
    if (text.includes("\u0000")) continue;
    findings.push(...scanText(text, rel));
  }
  const kept = findings.filter((f) => RANK[f.severity] >= RANK[min]).sort((a, b) => RANK[b.severity] - RANK[a.severity] || a.file.localeCompare(b.file) || a.line - b.line);
  return { files: files.length, findings: kept };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function main(argv) {
  if (argv.includes("--help") || argv.includes("-h")) return console.log(USAGE);
  if (argv.includes("--list")) {
    for (const r of [...SECRET_RULES, ...CODE_RULES]) console.log(`${r.sev.padEnd(7)} ${r.id.padEnd(26)} ${r.why}`);
    for (const s of SENSITIVE_NAMES) console.log(`${"high".padEnd(7)} ${s.id.padEnd(26)} ${s.why}`);
    return;
  }
  const mi = argv.indexOf("--min");
  const min = mi > -1 ? argv[mi + 1] : "low";
  const target = argv.find((a, i) => !a.startsWith("-") && argv[i - 1] !== "--min");
  if (!RANK[min] || !target || !fs.existsSync(target)) {
    console.error(`secret-scan: ${!RANK[min] ? `--min must be high, medium or low` : target ? `"${target}" not found` : "missing <file-or-folder>"}\n\n${USAGE}`);
    process.exit(2);
  }
  const { files, findings } = scan(target, { min });
  if (argv.includes("--json")) console.log(JSON.stringify(findings, null, 2));
  else {
    for (const f of findings) console.log(`${f.severity.toUpperCase().padEnd(7)} ${f.check.padEnd(26)} ${f.file}${f.line ? ":" + f.line : ""}  ${f.match}\n        ${f.why}`);
    const n = (s) => findings.filter((f) => f.severity === s).length;
    console.log(`${findings.length ? "\n" : ""}${plural(findings.length, "finding")} in ${plural(files, "file")}: ${n("high")} high, ${n("medium")} medium, ${n("low")} low`);
  }
  // Let piped output drain before exiting, or large --json output is cut off at 64 KB.
  process.exitCode = findings.some((f) => f.severity === "high") ? 1 : 0;
  process.stdout.write("", () => process.exit(process.exitCode));
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) main(process.argv.slice(2));
