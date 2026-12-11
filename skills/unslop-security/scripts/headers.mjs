#!/usr/bin/env node
// headers: grades the security headers and cookie flags a URL returns.
// Part of unslop-kit by Athul Iyju Jacob (https://github.com/aijacob). MIT.
// Node 20+, no dependencies. Sends plain GET requests to the URL you give it and nothing else.
// Run it only against sites you own or have permission to test.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const USAGE = `headers: security headers and cookie flags of a URL

  usage: headers <url> [--json]

  Sends one GET to the URL (and one to its http:// form to check the redirect).
  Use it only on sites you own or are allowed to test.
  exit codes: 0 nothing failed, 1 at least one check failed, 2 usage or network error`;

const YEAR = 31536000;

function directives(csp) {
  const out = {};
  for (const part of String(csp || "").split(";")) {
    const [name, ...values] = part.trim().split(/\s+/);
    if (name) out[name.toLowerCase()] = values;
  }
  return out;
}

// headers: plain object with lowercase names. cookies: array of Set-Cookie strings.
export function grade({ url, headers = {}, cookies = [], httpRedirectsToHttps = null }) {
  const results = [];
  const add = (id, level, detail, fix = "") => results.push({ id, level, detail, fix });
  const h = (name) => headers[name.toLowerCase()];
  const https = String(url).startsWith("https://");

  if (https) add("https", "pass", "Served over HTTPS");
  else add("https", "fail", "Served over plain HTTP", "Serve the site over HTTPS only");

  if (httpRedirectsToHttps === true) add("http-redirect", "pass", "http:// redirects to https://");
  else if (httpRedirectsToHttps === false) add("http-redirect", "fail", "http:// does not redirect to https://", "Redirect all HTTP requests to HTTPS with a 301");

  const hsts = h("strict-transport-security");
  if (!https) add("hsts", "info", "Not checked without HTTPS");
  else if (!hsts) add("hsts", "fail", "No Strict-Transport-Security header", `Send Strict-Transport-Security: max-age=${YEAR}; includeSubDomains`);
  else {
    const age = Number((/max-age=(\d+)/i.exec(hsts) || [])[1] || 0);
    if (age >= YEAR) add("hsts", "pass", `HSTS max-age ${age}`);
    else if (age >= YEAR / 2) add("hsts", "warn", `HSTS max-age ${age} is under a year`, `Raise max-age to ${YEAR}`);
    else add("hsts", "fail", `HSTS max-age ${age} is too short`, `Raise max-age to ${YEAR}`);
  }

  const csp = h("content-security-policy");
  const cspRO = h("content-security-policy-report-only");
  const d = directives(csp);
  if (!csp && cspRO) add("csp", "warn", "Content-Security-Policy is report-only", "Enforce the policy once the reports are clean");
  else if (!csp) add("csp", "fail", "No Content-Security-Policy header", "Add a policy that starts from default-src 'self' and lists each source you load");
  else {
    const script = d["script-src"] || d["default-src"] || [];
    const hasNonce = script.some((v) => /^'(nonce-|sha(256|384|512)-)/.test(v));
    const weak = [];
    if (!d["script-src"] && !d["default-src"]) weak.push("no script-src or default-src");
    if (script.includes("'unsafe-inline'") && !hasNonce) weak.push("'unsafe-inline' scripts");
    if (script.includes("'unsafe-eval'")) weak.push("'unsafe-eval'");
    if (script.some((v) => v === "*" || v === "https:" || v === "http:")) weak.push("any-host script source");
    if (weak.length) add("csp", "warn", `CSP present but allows ${weak.join(", ")}`, "Use nonces or hashes for inline scripts and list exact hosts");
    else add("csp", "pass", "Content-Security-Policy present");
  }

  const nosniff = (h("x-content-type-options") || "").toLowerCase();
  if (nosniff.includes("nosniff")) add("nosniff", "pass", "X-Content-Type-Options: nosniff");
  else add("nosniff", "fail", "No X-Content-Type-Options: nosniff", "Send X-Content-Type-Options: nosniff");

  const xfo = (h("x-frame-options") || "").toUpperCase();
  if (d["frame-ancestors"]) add("framing", "pass", `frame-ancestors ${d["frame-ancestors"].join(" ")}`);
  else if (xfo === "DENY" || xfo === "SAMEORIGIN") add("framing", "pass", `X-Frame-Options: ${xfo}`);
  else add("framing", "fail", "Page can be framed by any site", "Add frame-ancestors 'self' to the CSP, plus X-Frame-Options: SAMEORIGIN");

  const ref = (h("referrer-policy") || "").toLowerCase();
  if (!ref) add("referrer-policy", "warn", "No Referrer-Policy header", "Send Referrer-Policy: strict-origin-when-cross-origin");
  else if (/unsafe-url|no-referrer-when-downgrade/.test(ref)) add("referrer-policy", "warn", `Referrer-Policy: ${ref} leaks full URLs`, "Use strict-origin-when-cross-origin");
  else add("referrer-policy", "pass", `Referrer-Policy: ${ref}`);

  if (h("permissions-policy")) add("permissions-policy", "pass", "Permissions-Policy present");
  else add("permissions-policy", "warn", "No Permissions-Policy header", "Turn off unused features, for example camera=(), microphone=(), geolocation=()");

  if (h("cross-origin-opener-policy")) add("coop", "pass", `Cross-Origin-Opener-Policy: ${h("cross-origin-opener-policy")}`);
  else add("coop", "info", "No Cross-Origin-Opener-Policy header", "Consider same-origin, or same-origin-allow-popups if you use popup sign-in");

  for (const cookie of cookies) {
    const name = cookie.split("=")[0].trim();
    const flags = cookie.toLowerCase();
    const missing = [];
    if (https && !/;\s*secure\b/.test(flags)) missing.push("Secure");
    if (!/;\s*httponly\b/.test(flags)) missing.push("HttpOnly");
    if (!/;\s*samesite=/.test(flags)) missing.push("SameSite");
    if (!missing.length) add(`cookie ${name}`, "pass", "Secure, HttpOnly and SameSite set");
    else add(`cookie ${name}`, missing.includes("Secure") ? "fail" : "warn", `Missing ${missing.join(", ")}`, "Session cookies need Secure, HttpOnly and SameSite=Lax or Strict");
  }

  const powered = h("x-powered-by");
  const server = h("server") || "";
  if (powered) add("version-leak", "warn", `X-Powered-By: ${powered}`, "Remove the X-Powered-By header");
  else if (/\d/.test(server)) add("version-leak", "warn", `Server: ${server} shows a version`, "Hide the server version");
  else add("version-leak", "pass", "No software version in the headers");

  const acao = h("access-control-allow-origin");
  const creds = (h("access-control-allow-credentials") || "").toLowerCase() === "true";
  if (acao === "*" && creds) add("cors", "fail", "CORS allows any origin with credentials", "Return an exact allowlisted origin, never * with credentials");
  else if (acao === "*") add("cors", "info", "CORS allows any origin (fine for public, read-only resources)");

  return results;
}

async function get(url, redirect) {
  const res = await fetch(url, { method: "GET", redirect, signal: AbortSignal.timeout(10000), headers: { "user-agent": "unslop-kit-headers-check" } });
  const headers = {};
  res.headers.forEach((value, name) => (headers[name.toLowerCase()] = value));
  return { res, headers, cookies: res.headers.getSetCookie ? res.headers.getSetCookie() : [] };
}

async function main(argv) {
  const json = argv.includes("--json");
  const target = argv.find((a) => !a.startsWith("-"));
  if (!target || argv.includes("--help") || argv.includes("-h")) {
    console.log(USAGE);
    process.exit(target ? 0 : 2);
  }
  let url;
  try {
    url = new URL(/^https?:\/\//.test(target) ? target : `https://${target}`);
  } catch {
    console.error(`headers: "${target}" is not a URL`);
    process.exit(2);
  }
  let page, httpRedirectsToHttps = null;
  try {
    page = await get(url.href, "follow");
  } catch (err) {
    console.error(`headers: could not reach ${url.href} (${err.cause?.code || err.name})`);
    process.exit(2);
  }
  if (url.protocol === "https:" && !url.port) {
    try {
      const plain = await get(`http://${url.host}${url.pathname}`, "manual");
      const loc = plain.headers.location || "";
      httpRedirectsToHttps = plain.res.status >= 300 && plain.res.status < 400 && loc.startsWith("https://");
    } catch {
      httpRedirectsToHttps = null; // port 80 closed or unreachable: nothing to report
    }
  }
  const finalUrl = page.res.url || url.href;
  const results = grade({ url: finalUrl, headers: page.headers, cookies: page.cookies, httpRedirectsToHttps });
  const count = (level) => results.filter((r) => r.level === level).length;
  if (json) console.log(JSON.stringify({ url: finalUrl, status: page.res.status, results }, null, 2));
  else {
    console.log(`${finalUrl}  (HTTP ${page.res.status})\n`);
    for (const r of results) console.log(`${r.level.toUpperCase().padEnd(5)} ${r.id.padEnd(20)} ${r.detail}${r.fix && r.level !== "pass" ? `\n${" ".repeat(27)}Fix: ${r.fix}` : ""}`);
    console.log(`\n${count("pass")} passed, ${count("warn")} warnings, ${count("fail")} failed`);
  }
  // Let piped output drain before exiting, or large --json output is cut off at 64 KB.
  process.exitCode = count("fail") ? 1 : 0;
  process.stdout.write("", () => process.exit(process.exitCode));
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(self)) await main(process.argv.slice(2));
