import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("../", import.meta.url));
export const host = "www.klishin.work";
const origin = "https://" + host;

// This is a public ownership proof, served verbatim at /<key>.txt, not an API password.
export function proofKey(value = process.env.INDEXNOW_KEY) {
  const key = value || "b2957a8f03b54441a2d68f6aba463032";
  if (!/^[a-zA-Z0-9-]{8,128}$/.test(key)) throw new Error("Invalid IndexNow proof");
  return key;
}

function checkUrl(href) {
  const url = new URL(href);
  if (url.origin !== origin || url.username || url.password || url.search || url.hash ||
      url.href !== href || !href.startsWith(origin + "/")) {
    throw new Error("Unexpected URL in IndexNow set");
  }
}

export function sitemapRevisions(ref) {
  if (ref && !/^[a-f0-9]{40}$/.test(ref)) throw new Error("Expected the full previous deployment SHA");
  const pages = new Map();
  for (const kind of ["core", "en", "fr", "de", "es"]) {
    const file = "sitemap-" + kind + ".xml";
    const xml = ref ? execFileSync("git", ["show", ref + ":reputation-case/site/" + file], { cwd: site, encoding: "utf8" })
      : readFileSync(site + file, "utf8");
    const rows = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)];
    if (!rows.length || rows.length !== xml.split("<url>").length - 1) throw new Error("Incomplete " + file);
    for (const [, href, modified] of rows) {
      checkUrl(href);
      if (pages.has(href) || !Number.isFinite(Date.parse(modified))) throw new Error("Bad revision: " + href);
      pages.set(href, modified);
    }
  }
  return pages;
}

// A removed or de-indexed page also needs a recrawl. Ignore layout-only rebuilds.
export function changedUrls(previous, current) {
  return [...new Set([...current.keys(), ...previous.keys()])]
    .filter(url => previous.get(url) !== current.get(url)).sort();
}

export async function notify(urlList, request = fetch, pause = wait) {
  if (!urlList.length) return "No changed indexable URLs";
  if (urlList.length > 10000) throw new Error("IndexNow batch limit exceeded");
  urlList.forEach(checkUrl);
  const key = proofKey();
  const keyLocation = origin + "/" + key + ".txt";
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await pause(5000 * attempt);
    const proof = await request(keyLocation, {
      redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    if (proof?.status === 200 && (await proof.text()).trim() === key) break;
    if (attempt === 3) throw new Error("IndexNow public proof not served; no URLs submitted");
  }
  const response = await request("https://api.indexnow.org/indexnow", {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(20000),
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key, keyLocation, urlList }),
  });
  if (![200, 202].includes(response.status)) throw new Error("IndexNow HTTP " + response.status);
  return "IndexNow HTTP " + response.status + " for " + urlList.length + " URLs: " +
    (response.status === 202 ? "received, verification pending" : "received") + " (not proof of indexing)";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [base, mode] = process.argv.slice(2);
  if (!base || (mode && mode !== "--submit")) throw new Error("Usage: indexnow.mjs BASE_SHA [--submit]");
  const urls = changedUrls(sitemapRevisions(base), sitemapRevisions());
  console.log(mode ? await notify(urls) : JSON.stringify({ dryRun: true, count: urls.length, urls }, null, 2));
}
