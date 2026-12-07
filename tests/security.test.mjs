import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { scanText, scan, mask } from "../skills/unslop-security/scripts/secret-scan.mjs";
import { grade } from "../skills/unslop-security/scripts/headers.mjs";
import { base32Encode, base32Decode, totp, verify, generateSecret, otpauthUri, generateRecoveryCodes, hashRecoveryCode } from "../skills/unslop-security/assets/totp.mjs";
import { createLimiter, rateLimit } from "../skills/unslop-security/assets/rate-limit.mjs";

// Fake credentials are assembled at run time so that no file in this repository
// contains a string shaped like a real one.
const fake = {
  aws: "AKIA" + "IOSFODNN7EXAMPLE",
  stripe: "sk_" + "live_" + "4eC39HqLyjWDarjtT1zdp7dc",
  github: "ghp_" + "a".repeat(36),
  db: "postgres://admin:" + "s3cretPassw0rd" + "@db.internal/app",
};
const checks = (text, file) => scanText(text, file).map((f) => f.check);

test("secret-scan finds known key formats and masks them", () => {
  const found = scanText(`const a = "${fake.aws}";\nconst b = "${fake.stripe}";\nconst c = "${fake.github}";\nconst d = "${fake.db}";`, "app.js");
  assert.deepEqual(found.map((f) => f.check), ["aws-access-key", "stripe-secret-key", "github-token", "db-url-credentials"]);
  for (const f of found) {
    assert.equal(f.severity, "high");
    for (const secret of Object.values(fake)) assert.ok(!f.match.includes(secret), "secret printed in full");
  }
  assert.equal(mask("abcdefghijkl"), "abcd***(12 chars)");
});

test("secret-scan ignores placeholders, env lookups and allowed lines", () => {
  const safe = [
    'const apiKey = process.env.API_KEY;',
    'const password = "your_password_here";',
    'const secret = "<your-secret>";',
    'const token = "${TOKEN}";',
    `const k = "${fake.aws}"; // secret-scan:allow test fixture`,
  ].join("\n");
  assert.deepEqual(checks(safe, "app.js"), []);
  assert.deepEqual(checks('const dbPassword = "hunter2hunter2";', "app.js"), ["hardcoded-credential"]);
});

test("secret-scan flags risky code and stays quiet on the safe form", () => {
  const pairs = [
    ['el.innerHTML = userInput;', 'el.innerHTML = "<b>fixed</b>";', "raw-html"], // secret-scan:allow test fixture
    ['db.query("SELECT * FROM users WHERE id = " + id);', 'db.query("SELECT * FROM users WHERE id = $1", [id]);', "sql-built-from-input"], // secret-scan:allow test fixture
    ['$wpdb->query("DELETE FROM t WHERE id = $id");', '$wpdb->query($wpdb->prepare("DELETE FROM t WHERE id = %d", $id));', "sql-built-from-input"], // secret-scan:allow test fixture
    ['<?php echo $_GET["name"]; ?>', '<?php echo esc_html($_GET["name"]); ?>', "php-output-of-input"], // secret-scan:allow test fixture
    ['const token = Math.random().toString(36);', 'const jitter = Math.random() * 10;', "predictable-random"], // secret-scan:allow test fixture
    ['$h = md5($password);', '$h = password_hash($password, PASSWORD_DEFAULT);', "weak-password-hash"], // secret-scan:allow test fixture
    ['const agent = new https.Agent({ rejectUnauthorized: false });', 'const agent = new https.Agent({ keepAlive: true });', "tls-verification-off"], // secret-scan:allow test fixture
    ['localStorage.setItem("auth_token", t);', 'localStorage.setItem("theme", t);', "token-in-web-storage"], // secret-scan:allow test fixture
    ['<img src="http://cdn.example.com/a.png" alt="">', '<img src="https://cdn.example.com/a.png" alt="">', "mixed-content"], // secret-scan:allow test fixture
    ['eval(code);', 'page.evaluate(() => 1);', "eval"], // secret-scan:allow test fixture
  ];
  for (const [bad, good, id] of pairs) {
    const file = bad.includes("<?php") || bad.includes("$wpdb") || bad.includes("md5") ? "a.php" : bad.startsWith("<img") ? "a.html" : "a.js";
    assert.ok(checks(bad, file).includes(id), `${id} did not fire on: ${bad}`);
    assert.ok(!checks(good, file).includes(id), `${id} fired on: ${good}`);
  }
});

test("secret-scan treats documentation as prose and flags stray env files", () => {
  assert.deepEqual(checks("Avoid `dangerouslySetInnerHTML` and eval(x).", "notes.md"), []);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "unslop-sec-"));
  fs.writeFileSync(path.join(dir, ".env"), "A=1\n");
  assert.equal(scan(dir).findings.find((f) => f.check === "env-file").severity, "high");
  fs.writeFileSync(path.join(dir, ".gitignore"), ".env\n");
  assert.equal(scan(dir).findings.find((f) => f.check === "env-file").severity, "low");
  fs.rmSync(dir, { recursive: true });
});

test("headers: a bare response fails and a hardened one passes", () => {
  const bare = grade({ url: "https://example.com/", headers: { "x-powered-by": "PHP/8.1" }, cookies: ["sid=1; Path=/"] });
  const level = (list, id) => list.find((r) => r.id === id).level;
  for (const id of ["hsts", "csp", "nosniff", "framing", "cookie sid"]) assert.equal(level(bare, id), "fail", id);
  assert.equal(level(bare, "version-leak"), "warn");

  const hard = grade({
    url: "https://example.com/",
    httpRedirectsToHttps: true,
    headers: {
      "strict-transport-security": "max-age=31536000; includeSubDomains",
      "content-security-policy": "default-src 'self'; script-src 'self' 'nonce-abc'; frame-ancestors 'self'",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      "permissions-policy": "camera=()",
      "cross-origin-opener-policy": "same-origin",
    },
    cookies: ["__Host-sid=1; Path=/; Secure; HttpOnly; SameSite=Lax"],
  });
  assert.deepEqual(hard.filter((r) => r.level !== "pass"), []);
});

test("headers: weak CSP, short HSTS and credentialed wildcard CORS are caught", () => {
  const r = grade({ url: "https://example.com/", headers: {
    "strict-transport-security": "max-age=300",
    "content-security-policy": "default-src * 'unsafe-inline' 'unsafe-eval'",
    "access-control-allow-origin": "*", "access-control-allow-credentials": "true",
  } });
  const level = (id) => r.find((x) => x.id === id).level;
  assert.equal(level("hsts"), "fail");
  assert.equal(level("csp"), "warn");
  assert.equal(level("cors"), "fail");
  assert.equal(grade({ url: "http://example.com/" }).find((x) => x.id === "https").level, "fail");
});

test("totp matches the RFC 6238 test vectors", () => {
  const secret = base32Encode(Buffer.from("12345678901234567890"));
  assert.equal(base32Decode(secret).toString(), "12345678901234567890");
  const vectors = [[59, "94287082"], [1111111109, "07081804"], [1111111111, "14050471"], [1234567890, "89005924"], [2000000000, "69279037"], [20000000000, "65353130"]];
  for (const [seconds, code] of vectors) assert.equal(totp(secret, { time: seconds * 1000, digits: 8 }), code);
});

test("totp verify allows one step of drift and refuses replays and junk", () => {
  const secret = generateSecret();
  assert.equal(secret.length, 32);
  const now = 1_700_000_000_000;
  const code = totp(secret, { time: now });
  const first = verify(code, secret, { time: now });
  assert.equal(first.ok, true);
  assert.equal(verify(code, secret, { time: now + 30_000 }).ok, true);
  assert.equal(verify(code, secret, { time: now + 90_000 }).ok, false);
  assert.equal(verify(code, secret, { time: now, lastUsedStep: first.step }).ok, false);
  for (const junk of ["", "12345", "abcdef", "1234567"]) assert.equal(verify(junk, secret, { time: now }).ok, false);
  assert.match(otpauthUri({ issuer: "Clayroom", account: "athul@example.com", secret }), /^otpauth:\/\/totp\/Clayroom:athul%40example\.com\?secret=[A-Z2-7]+&issuer=Clayroom/);
  const codes = generateRecoveryCodes();
  assert.equal(new Set(codes).size, 10);
  assert.equal(hashRecoveryCode(codes[0]), hashRecoveryCode(codes[0].toLowerCase().replace(/-/g, " ")));
});

test("rate limiter blocks after the limit and recovers after the window", () => {
  let time = 0;
  const limiter = createLimiter({ limit: 3, windowMs: 60_000, now: () => time });
  assert.deepEqual([1, 2, 3, 4].map(() => limiter.check("a").allowed), [true, true, true, false]);
  assert.equal(limiter.check("a").retryAfterSeconds, 60);
  assert.equal(limiter.check("b").remaining, 2);
  time = 61_000;
  assert.equal(limiter.check("a").allowed, true);
  limiter.reset("a");
  assert.equal(limiter.check("a").remaining, 2);
  time = 500_000;
  assert.equal(limiter.sweep(), 0);
  assert.throws(() => createLimiter({ limit: 0, windowMs: 1 }));

  const headers = {};
  const res = { setHeader: (k, v) => (headers[k] = v), end: (body) => (res.body = body), statusCode: 200 };
  const strict = rateLimit(createLimiter({ limit: 1, windowMs: 1000 }), (req) => req.ip);
  let passed = 0;
  strict({ ip: "1.2.3.4" }, res, () => passed++);
  strict({ ip: "1.2.3.4" }, res, () => passed++);
  assert.equal(passed, 1);
  assert.equal(res.statusCode, 429);
  assert.ok(Number(headers["Retry-After"]) >= 1);
});
