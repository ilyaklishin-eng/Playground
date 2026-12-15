// Offline by default. Private observations and analytics stay outside the published tree.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { questions } from "./aeo-questions.mjs";
import { SITE_LANGUAGES } from "./site-languages.mjs";

const date = value => /^\d{4}-\d\d-\d\d$/.test(value) && new Date(value).toISOString().slice(0, 10) === value;
const host = "www.klishin.work";
const questionById = new Map(questions.map(q => [q.id, q]));

export function createJournal() {
  return {
    version: 1,
    engine: null, model: null, date: null, market: null,
    observations: questions.map(q => ({ ...q, mentioned: null, recommended: null, citedUrls: null,
      errors: null, referralEvidence: null, correctiveAction: null })),
  };
}

function isSite(href) {
  const url = new URL(href);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Non-web citation");
  return [host, "klishin.work"].includes(url.hostname);
}

// A completed answer without citations is []; null means not reviewed.
export function scoreJournal(journal) {
  const { engine, model, date: day, market, observations } = journal;
  if (journal.version !== 1 || !Array.isArray(observations)) throw new Error("Missing journal");
  const groups = {};
  const seen = new Set();
  for (const row of observations) {
    const q = questionById.get(row.id);
    if (!q || q.prompt !== row.prompt || seen.has(row.id)) throw new Error("Invalid or repeated question: " + row.id);
    seen.add(row.id);
    if (row.mentioned === null && row.recommended === null && row.citedUrls === null && row.errors === null) continue;
    if (!engine || !model || !date(day) || !market || typeof row.mentioned !== "boolean" ||
        typeof row.recommended !== "boolean" || (row.recommended && !row.mentioned) ||
        !Array.isArray(row.citedUrls) || !Array.isArray(row.errors)) throw new Error("Incomplete observation: " + q.id);
    const own = row.citedUrls.map(isSite).includes(true);
    for (const label of [q.mode, q.mode + "." + q.lang, q.mode + "." + q.scenario]) {
      const group = groups[label] ||= { reviewed: 0, mentioned: 0, recommended: 0, siteCited: 0, withErrors: 0 };
      group.reviewed++;
      group.mentioned += Number(row.mentioned);
      group.recommended += Number(row.recommended);
      group.siteCited += Number(own);
      group.withErrors += Number(row.errors.length > 0);
    }
  }
  const reviewed = (groups.named?.reviewed || 0) + (groups.discovery?.reviewed || 0);
  return { engine, model, date: day, market, reviewed, pending: questions.length - reviewed, groups };
}

function pageMetric(url, metrics) {
  if (!isSite(url) || Object.values(metrics).some(value => !Number.isSafeInteger(value) || value < 0)) {
    throw new Error("Invalid page or metric");
  }
  const [, segment, subpage] = new URL(url).pathname.split("/");
  const home = !segment || SITE_LANGUAGES.includes(segment);
  const lang = home ? segment : segment === "posts" ? subpage?.split("-")[0] : subpage;
  return { url, section: home ? "home" : segment, pageLanguage: SITE_LANGUAGES.includes(lang) ? lang : "en", ...metrics };
}

export async function googleReport(startDate, endDate, token, request = fetch, property = "sc-domain:klishin.work") {
  if (!date(startDate) || !date(endDate) || startDate < "2026-05-18" || startDate > endDate ||
      !token || !["sc-domain:klishin.work", "https://" + host + "/"].includes(property)) {
    throw new Error("Check Google property, dates and read-only GSC_ACCESS_TOKEN");
  }
  const api = "https://www.googleapis.com/webmasters/v3/sites/" + encodeURIComponent(property) + "/searchAnalytics/query";
  const pages = [];
  const rowLimit = 25000;
  for (let startRow = 0; ; startRow += rowLimit) {
    const response = await request(api, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(30000),
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ type: "web", scope: "generativeAi", dimensions: ["page"],
        startDate, endDate, rowLimit, startRow }),
    });
    if (!response.ok) throw new Error("Search Console unavailable (HTTP " + response.status + ")");
    const { rows = [] } = await response.json();
    for (const { keys, clicks, impressions } of rows) {
      if (isSite(keys[0])) pages.push(pageMetric(keys[0], { clicks, impressions }));
    }
    if (rows.length < rowLimit) break;
  }
  return { source: "GSC web generativeAi", property, startDate, endDate, pages };
}

// Normalized per-page export, not an estimate of Google or ChatGPT traffic.
export function bingReport({ startDate, endDate, pages }) {
  if (!date(startDate) || !date(endDate) || startDate > endDate || !Array.isArray(pages)) {
    throw new Error("Expected Bing AI Performance dates and page rows");
  }
  return { source: "Bing AI Performance", startDate, endDate,
    pages: pages.map(({ url, citations }) => pageMetric(url, { citations })) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [mode = "questions", input, end] = process.argv.slice(2);
  const json = file => JSON.parse(readFileSync(file, "utf8"));
  let report;
  if (mode === "questions") report = createJournal();
  else if (mode === "score") report = scoreJournal(json(input));
  else if (mode === "bing") report = bingReport(json(input));
  else if (mode === "google") report = await googleReport(input, end, process.env.GSC_ACCESS_TOKEN, fetch, process.env.GSC_PROPERTY);
  else throw new Error("Use questions, score FILE, bing FILE or google START END");
  const output = JSON.stringify(report, null, 2) + "\n";
  if (mode === "questions" && input) writeFileSync(input, output, { flag: "wx" });
  else process.stdout.write(output);
}
