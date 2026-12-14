import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { PRACTICE_KEYS, SITE_CLUSTERS } from "./site-languages.mjs";

const ROOT = path.resolve(process.cwd());
const REPORT_PATH = path.join(ROOT, "reputation-case", "site", "seo-endpoint-check-report.json");

const DEFAULT_DOMAIN = "https://www.klishin.work";
const localeByPath = new Map();
for (const { name, pages } of SITE_CLUSTERS) {
  if (!["home", "bio", ...PRACTICE_KEYS, "contact"].includes(name)) continue;
  for (const [lang, file] of Object.entries(pages)) {
    localeByPath.set("/" + file.replace(/index\.html$/, ""), lang);
  }
}

const IMPORTANT_PATHS = [
  "/",
  "/fr/",
  "/de/",
  "/es/",
  "/bio/",
  "/bio/fr/",
  "/bio/de/",
  "/bio/es/",
  "/cases/",
  "/cases/fr/",
  "/cases/de/",
  "/cases/es/",
  "/contact/",
  "/interviews/",
  "/interviews/fr/",
  "/interviews/de/",
  "/interviews/es/",
  "/selected/",
  "/search/",
  "/insights/",
  "/posts/",
  "/posts/index.html",
  "/posts/all.html",
  "/robots.txt",
  "/llms.txt",
  "/rss.xml",
  "/sitemap.xml",
  "/sitemap-core.xml",
  "/sitemap-en.xml",
  "/sitemap-fr.xml",
  "/sitemap-de.xml",
  "/sitemap-es.xml",
];

const USER_AGENTS_BASE = [
  {
    id: "browser",
    value: "Mozilla/5.0 (compatible; klishin-work-monitor/1.0; +https://www.klishin.work/)",
  },
  {
    id: "googlebot",
    value: "Googlebot/2.1 (+http://www.google.com/bot.html)",
  },
  {
    id: "bingbot",
    value: "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
  },
  {
    id: "yandexbot",
    value: "Mozilla/5.0 (compatible; YandexBot/3.0; +http://yandex.com/bots)",
  },
  {
    id: "chatgpt_user",
    value: "ChatGPT-User/1.0 (+https://openai.com/bot)",
  },
  {
    id: "oai_searchbot",
    value: "OAI-SearchBot/1.0; +https://openai.com/searchbot",
  },
  {
    id: "perplexity_bot",
    value: "PerplexityBot/1.0 (+https://www.perplexity.com/perplexitybot)",
  },
  {
    id: "perplexity_user",
    value: "Perplexity-User/1.0 (+https://www.perplexity.com/perplexity-user)",
  },
  {
    id: "gptbot",
    value: "GPTBot/1.0 (+https://openai.com/gptbot)",
  },
  {
    id: "claude_bot",
    value: "ClaudeBot/1.0 (+https://www.anthropic.com/)",
  },
  { id: "claude_searchbot", value: "Claude-SearchBot/1.0 (+https://www.anthropic.com/)" },
  { id: "claude_user", value: "Claude-User/1.0 (+https://www.anthropic.com/)" },
  {
    id: "anthropic_ai",
    value: "anthropic-ai/1.0 (+https://www.anthropic.com/)",
  },
];
const USER_AGENTS = USER_AGENTS_BASE;
// Retain the full redirect/status matrix for established paths. Probe every
// other professional edition over HTTPS with search and retrieval agents.
const DISCOVERY = new Set(["googlebot", "oai_searchbot", "claude_searchbot", "perplexity_bot",
  "chatgpt_user", "claude_user", "perplexity_user"]);
export const monitoredPaths = [...new Set([...IMPORTANT_PATHS, ...localeByPath.keys()])];
const BOT_USER_AGENT_IDS = USER_AGENTS.filter((ua) => ua.id !== "browser").map((ua) => ua.id);

const ALLOWED_STATUS = new Set([200, 301, 302, 303, 307, 308]);
const BLOCKED_STATUS = new Set([401, 403, 406, 409, 410, 423, 429, 451, 500, 502, 503, 504, 520, 521, 522, 523, 524]);
const BLOCKED_ALERT_STATUS = new Set([403, 429]);
const CHALLENGE_PATTERNS = [/cf-chl/i, /challenge-platform/i, /just a moment/i, /captcha/i, /attention required/i];

const parseArgs = (argv) => {
  const opts = {
    domain: DEFAULT_DOMAIN,
    writeReport: true,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--domain" && argv[i + 1]) {
      opts.domain = argv[i + 1];
      i += 1;
    } else if (arg === "--no-report") {
      opts.writeReport = false;
    } else if (arg === "--report") {
      opts.writeReport = true;
    }
  }

  return opts;
};

const normalizeDomain = (input) => {
  const raw = String(input || "").trim() || DEFAULT_DOMAIN;
  const parsed = new URL(raw);
  parsed.pathname = "";
  parsed.search = "";
  parsed.hash = "";
  return parsed.toString().replace(/\/$/, "");
};

const shortBody = async (response) => {
  try {
    const text = await response.text();
    return String(text || "").slice(0, 16384);
  } catch {
    return "";
  }
};

const requestWithRedirects = async (url, ua, maxHops = 5) => {
  const hops = [];
  let current = url;

  for (let i = 0; i <= maxHops; i += 1) {
    const response = await fetch(current, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
      headers: {
        "user-agent": ua,
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    const status = response.status;
    const location = response.headers.get("location");
    const record = { url: current, status, location: location || null };
    hops.push(record);

    const isRedirect = status >= 300 && status < 400;
    if (!isRedirect) {
      const bodySample = await shortBody(response);
      return { hops, final: record, bodySample, robots: response.headers.get("x-robots-tag") };
    }

    if (!location || i === maxHops) {
      const bodySample = await shortBody(response);
      return { hops, final: record, bodySample };
    }

    await response.body?.cancel();
    current = new URL(location, current).toString();
  }

  return { hops, final: hops[hops.length - 1], bodySample: "" };
};

export const validateResult = ({ scheme, pathName, uaId, result }) => {
  const issues = [];
  const finalStatus = Number(result?.final?.status || 0);
  const sample = String(result?.bodySample || "");
  const allStatuses = result.hops.map((x) => Number(x.status));

  for (const status of allStatuses) {
    if (BLOCKED_STATUS.has(status)) {
      issues.push(`blocked status ${status}`);
    }
    if (!ALLOWED_STATUS.has(status)) {
      issues.push(`unexpected status ${status}`);
    }
  }

  if (scheme === "https" && finalStatus !== 200) {
    issues.push(`https final status should be 200, got ${finalStatus}`);
  }
  const lang = localeByPath.get(pathName);
  if (lang && finalStatus === 200) {
    const final = new URL(result.final.url);
    const canonical = sample.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)/i)?.[1];
    const actualLang = sample.match(/<html\b[^>]*\blang=["']([^"']+)/i)?.[1];
    if (final.protocol !== "https:" || final.pathname !== pathName || canonical !== DEFAULT_DOMAIN + pathName) {
      issues.push("unexpected redirect or canonical for " + pathName);
    }
    if (actualLang !== lang) issues.push("expected HTML language " + lang);
    if (/\bnoindex\b/i.test(sample.match(/<meta[^>]*name=["']robots["'][^>]*>/i)?.[0] || "") ||
        /\bnoindex\b/i.test(result.robots || "")) issues.push("unexpected noindex");
  }

  for (const pattern of CHALLENGE_PATTERNS) {
    if (pattern.test(sample)) {
      issues.push(`challenge marker detected (${pattern.source})`);
      break;
    }
  }

  return {
    key: `${scheme}:${pathName}:${uaId}`,
    scheme,
    path: pathName,
    user_agent: uaId,
    hops: result.hops,
    final_status: finalStatus,
    ok: issues.length === 0,
    issues,
  };
};

export const runChecks = async (domain, paths = monitoredPaths) => {
  const jobs = [];
  for (const pathName of paths) {
    const full = IMPORTANT_PATHS.includes(pathName);
    for (const ua of USER_AGENTS) {
      if (!full && !DISCOVERY.has(ua.id)) continue;
      for (const scheme of full ? ["https", "http"] : ["https"]) {
        const url = domain.replace(/^https?:/i, scheme + ":") + pathName;
        jobs.push({ scheme, pathName, ua, url });
      }
    }
  }

  const checks = [];
  let cursor = 0;
  async function worker() {
    while (cursor < jobs.length) {
      const index = cursor++;
      const { scheme, pathName, ua, url } = jobs[index];
      const result = await requestWithRedirects(url, ua.value);
      checks[index] = validateResult({ scheme, pathName, uaId: ua.id, result });
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return checks;
};

const buildBlockedSummary = (checks) => {
  const blockedChecks = [];
  const byUa = new Map();
  const byPath = new Map();
  const byStatus = new Map();

  for (const check of checks) {
    const statuses = Array.isArray(check?.hops) ? check.hops.map((hop) => Number(hop?.status || 0)) : [];
    const matchedStatuses = [...new Set(statuses.filter((status) => BLOCKED_ALERT_STATUS.has(status)))];
    if (matchedStatuses.length === 0) continue;

    const userAgent = String(check?.user_agent || "");
    const pathName = String(check?.path || "");
    const isBot = BOT_USER_AGENT_IDS.includes(userAgent);
    const entry = {
      path: pathName,
      scheme: check?.scheme || "unknown",
      user_agent: userAgent,
      final_status: Number(check?.final_status || 0),
      statuses: matchedStatuses,
      hops: Array.isArray(check?.hops) ? check.hops : [],
      ok: Boolean(check?.ok),
      bot: isBot,
    };
    blockedChecks.push(entry);

    if (isBot) {
      byUa.set(userAgent, (byUa.get(userAgent) || 0) + 1);
      byPath.set(pathName, (byPath.get(pathName) || 0) + 1);
      for (const status of matchedStatuses) {
        byStatus.set(String(status), (byStatus.get(String(status)) || 0) + 1);
      }
    }
  }

  const toSortedEntries = (map) =>
    [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([key, count]) => ({ key, count }));

  const botBlockedChecks = blockedChecks.filter((entry) => entry.bot);

  return {
    all: {
      total: blockedChecks.length,
      entries: blockedChecks,
      sample: blockedChecks.slice(0, 50),
    },
    bots: {
      total: botBlockedChecks.length,
      by_user_agent: toSortedEntries(byUa),
      by_path: toSortedEntries(byPath),
      by_status: toSortedEntries(byStatus),
      entries: botBlockedChecks,
      sample: botBlockedChecks.slice(0, 50),
    },
  };
};

const main = async () => {
  const opts = parseArgs(process.argv.slice(2));
  const domain = normalizeDomain(opts.domain);
  const checks = await runChecks(domain);

  const failed = checks.filter((x) => !x.ok);
  const blockedSummary = buildBlockedSummary(checks);
  const report = {
    generated_at: new Date().toISOString(),
    domain,
    paths: monitoredPaths,
    user_agents: USER_AGENTS.map((x) => x.id),
    totals: {
      checks: checks.length,
      passed: checks.length - failed.length,
      failed: failed.length,
      bot_403_429: blockedSummary.bots.total,
      any_403_429: blockedSummary.all.total,
    },
    blocked_403_429: blockedSummary,
    checks,
  };

  if (opts.writeReport) {
    await fs.writeFile(REPORT_PATH, JSON.stringify(report, null, 2) + "\n", "utf8");
  }

  if (failed.length > 0) {
    console.log(JSON.stringify(report, null, 2));
    process.exit(1);
  }

  console.log(
    `Endpoint access check passed (${domain}): ${checks.length} checks across ${monitoredPaths.length} paths and ${USER_AGENTS.length} user-agents.`
  );
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
