#!/usr/bin/env node
// indexnow-submit: tell Bing, Yandex, Seznam, Naver, Yep and other IndexNow search engines
// that your pages changed. Reads URLs from your sitemap (or the command line) and submits them.
//
// Usage:
//   indexnow-submit --host example.com --key <key> [--sitemap https://example.com/sitemap.xml] [url ...]
//   indexnow-submit --new-key            print a fresh key and the file you need to upload
// Options: --key-location <url>  --endpoint <host>  --dry-run  --check-key
import { randomBytes } from "node:crypto";

const argv = process.argv.slice(2);
const opts = {}, urls = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--dry-run" || a === "--check-key" || a === "--new-key" || a === "--help" || a === "-h") opts[a.replace(/^-+/, "")] = true;
  else if (a.startsWith("--")) opts[a.slice(2)] = argv[++i];
  else urls.push(a);
}

const usage = `Usage: indexnow-submit --host example.com --key <key> [--sitemap <url>] [url ...]
       indexnow-submit --new-key
Options:
  --key-location <url>  where the key file lives (default https://<host>/<key>.txt)
  --endpoint <host>     api.indexnow.org (default), www.bing.com, yandex.com, ...
  --dry-run             list the URLs without submitting
  --check-key           only check that the key file is online and correct`;

if (opts.help || opts.h) { console.log(usage); process.exit(0); }

if (opts["new-key"]) {
  const key = randomBytes(16).toString("hex");
  console.log(`Your new IndexNow key: ${key}\n\nUpload a file named ${key}.txt to the root of your site containing exactly:\n${key}\n\nThen run: indexnow-submit --host <your-host> --key ${key} --sitemap https://<your-host>/sitemap.xml`);
  process.exit(0);
}

const fail = msg => { console.error(msg); process.exit(1); };
const host = opts.host && opts.host.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
const key = opts.key;
if (!host || !key) fail(usage);
if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) fail("The key must be 8-128 letters, digits or dashes.");
const keyLocation = opts["key-location"] || `https://${host}/${key}.txt`;
const endpoint = (opts.endpoint || "api.indexnow.org").replace(/^https?:\/\//, "").replace(/\/.*$/, "");

async function checkKey() {
  let r;
  try { r = await fetch(keyLocation, { redirect: "follow" }); } catch (e) { return `Couldn't reach ${keyLocation}: ${e.message}`; }
  if (!r.ok) return `${keyLocation} answered ${r.status}. Upload the key file first.`;
  const body = (await r.text()).trim();
  return body === key ? null : `${keyLocation} is online but doesn't contain exactly the key.`;
}

async function sitemapUrls(url, depth = 0) {
  const r = await fetch(url);
  if (!r.ok) fail(`Couldn't read the sitemap ${url} (${r.status}).`);
  const xml = await r.text();
  const locs = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1].replace(/&amp;/g, "&"));
  if (/<sitemapindex/i.test(xml) && depth < 2) {
    const out = [];
    for (const child of locs) out.push(...await sitemapUrls(child, depth + 1));
    return out;
  }
  return locs;
}

const keyProblem = await checkKey();
if (opts["check-key"]) { if (keyProblem) fail(keyProblem); console.log(`Key file OK: ${keyLocation}`); process.exit(0); }
if (keyProblem) fail(keyProblem);

if (opts.sitemap) urls.push(...await sitemapUrls(opts.sitemap));
const list = [...new Set(urls)].filter(u => { try { return new URL(u).host === host; } catch { return false; } });
const skipped = new Set(urls).size - list.length;
if (!list.length) fail(`No URLs on ${host} to submit. Pass --sitemap or URLs.`);
if (skipped) console.warn(`Skipping ${skipped} URL(s) that aren't on ${host}.`);

if (opts["dry-run"]) { console.log(`Would submit ${list.length} URL(s) to ${endpoint}:\n` + list.join("\n")); process.exit(0); }

const messages = { 200: "OK", 202: "Accepted (key will be checked)", 400: "Bad request", 403: "Key not valid for this host", 422: "URLs don't belong to the host or key mismatch", 429: "Too many requests, try later" };
let failed = false;
for (let i = 0; i < list.length; i += 10000) {
  const batch = list.slice(i, i + 10000);
  const r = await fetch(`https://${endpoint}/indexnow`, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation, urlList: batch }),
  });
  console.log(`${endpoint}: ${r.status} ${messages[r.status] || ""} (${batch.length} URL${batch.length === 1 ? "" : "s"})`);
  if (r.status >= 300) failed = true;
}
process.exit(failed ? 1 : 0);
