import fs from "node:fs/promises";
import { TOPIC_PAGES, VOLNA_INTERVIEW } from "./editorial-topics.mjs";
import { PROFESSIONAL_PAGES } from "./professional-pages.mjs";
import { localizedSections } from "./localized-pages.mjs";
import { LOCAL_PAGES, SITE_CLUSTERS, PRACTICE_KEYS, sectionUrl } from "./site-languages.mjs";
import path from "node:path";
import { execFile as execFileCallback } from "node:child_process";
import { promisify } from "node:util";
import {
  CONTENT_ROLE,
  currentBuildEnv,
  INDEXABLE_STATIC_SECTIONS,
  PAGE_CLASS,
  STATIC_PAGE_CLASSES,
  classifyPostPage,
  isIndexablePost,
  isProductionBuild,
  isPublishedStatus,
  robotsMetaForPageClass,
  shouldCompileItem,
  staticPageClass,
} from "./page-index-policy.mjs";

const execFile = promisify(execFileCallback);

const SITE_DIR = path.resolve(process.cwd(), "reputation-case", "site");
const POSTS_DIR = path.join(SITE_DIR, "posts");
const DATA_PATH = path.join(SITE_DIR, "data", "digests.json");
const PUBLIC_INTERVIEWS_PATH = path.join(SITE_DIR, "data", "public-interviews.json");
const SEARCH_INDEX_MANIFEST_PATH = path.join(SITE_DIR, "data", "search-index.json");
const SEARCH_INDEX_LOCALES = ["en", "fr", "de", "es"];
const SEARCH_INDEX_LOCALE_PATHS = new Map(
  SEARCH_INDEX_LOCALES.map((locale) => [locale, path.join(SITE_DIR, "data", `search-index-${locale}.json`)])
);
const REPORT_PATH = path.join(SITE_DIR, "qa-generated-assets-report.json");
const DOMAIN = "https://www.klishin.work";
const HOST = "www.klishin.work";
const PERSON_ID = `${DOMAIN}/#person`;
const PERSON_IMAGE_URL = `${DOMAIN}/assets/images/portrait.jpeg`;
const HOME_INDEX = path.join(SITE_DIR, "index.html");
const HOME_WORK_SECTION_START = "<!-- HOME_WORK_SECTION_START -->";
const HOME_WORK_SECTION_END = "<!-- HOME_WORK_SECTION_END -->";
const HOME_INTERVIEWS_SECTION_START = "<!-- HOME_INTERVIEWS_SECTION_START -->";
const HOME_INTERVIEWS_SECTION_END = "<!-- HOME_INTERVIEWS_SECTION_END -->";
const FINGERPRINT_HEX_LENGTH = 10;
const OG_IMAGE_WIDTH = "1200";
const OG_IMAGE_HEIGHT = "630";
const OG_IMAGE_TYPE = "image/jpeg";
const FIXED_IMAGE_PUBLIC_DIR = "/assets/images";
const SOCIAL_OG_IMAGE_BY_TYPE = {
  default: PERSON_IMAGE_URL,
  bio: `${DOMAIN}${FIXED_IMAGE_PUBLIC_DIR}/og-bio.jpg`,
  selected: `${DOMAIN}${FIXED_IMAGE_PUBLIC_DIR}/og-selected-work.jpg`,
  posts: `${DOMAIN}${FIXED_IMAGE_PUBLIC_DIR}/og-posts-fallback.jpg`,
  cases: `${DOMAIN}${FIXED_IMAGE_PUBLIC_DIR}/og-cases-fallback.jpg`,
};
const STATIC_SOCIAL_IMAGE_POLICY = new Map([
  ...Array.from(LOCAL_PAGES, ([file, { key }]) => [file, key === "bio" ? "bio" : "default"]),
  ...Array.from(TOPIC_PAGES.keys(), (file) => [file, "selected"]),
  ...Array.from(PROFESSIONAL_PAGES.keys(), (file) => [file, "default"]),
  ["index.html", "default"],
  ["fr/index.html", "default"],
  ["de/index.html", "default"],
  ["es/index.html", "default"],
  ["about/index.html", "default"],
  ["archive/index.html", "default"],
  ["contact/index.html", "default"],
  ["search/index.html", "default"],
  ["insights/index.html", "default"],
  ["insights/fr/index.html", "default"],
  ["insights/de/index.html", "default"],
  ["insights/es/index.html", "default"],
  ["interviews/index.html", "default"],
  ["posts/index.html", "default"],
  ["posts/drafts.html", "default"],
  ["selected/index.html", "selected"],
  ["bio/index.html", "bio"],
  ["bio/fr/index.html", "bio"],
  ["bio/de/index.html", "bio"],
  ["bio/es/index.html", "bio"],
  ["cases/index.html", "cases"],
  ["cases/fr/index.html", "cases"],
  ["cases/de/index.html", "cases"],
  ["cases/es/index.html", "cases"],
]);
const FINGERPRINTED_ASSET_SOURCES = [
  "identity.css",
  "styles.css",
  "home/home.css",
  "professional.css",
  "languages.css",
  "app.js",
  "bio/bio.css",
  "cases/cases.css",
  "contact/contact.css",
  "contact/contact.js",
  "search/search.js",
  "interviews/interviews.js",
  "interviews/interviews-preview.js",
  "selected/selected-all-materials.js",
];
const FIXED_VERSIONED_IMAGE_OUTPUTS = [
  "assets/images/portrait.jpeg",
  "assets/images/portrait-placeholder.svg",
  "assets/images/og-site-default.jpg",
  "assets/images/og-bio.jpg",
  "assets/images/og-selected-work.jpg",
  "assets/images/og-posts-fallback.jpg",
  "assets/images/og-cases-fallback.jpg",
];
const LANGS = ["en", "fr", "de", "es"];
const EPOCH_ISO = "1970-01-01T00:00:00.000Z";
const GIT_LASTMOD_TIMEOUT_MS = 30000;
const BUILD_ENV = currentBuildEnv();
const PRODUCTION_BUILD = isProductionBuild();
const INCLUDE_DRAFT_OUTPUTS = !PRODUCTION_BUILD;
const LEGACY_POST_REDIRECT_FILES = new Set([
  "en-004-interview-on-creating-an-emigrant-focused-media-project.html",
  "de-152-gazetaru-interview-zur-moeglichen-sperre-von-youtube-und-google.html",
  "en-152-gazetaru-interview-on-possible-blocking-of-youtube-and-google.html",
  "es-152-entrevista-en-gazetaru-sobre-posible-bloqueo-de-youtube-y-google.html",
  "fr-152-entretien-gazetaru-sur-un-possible-blocage-de-youtube-et-google.html",
  "de-017-guardian-profil-nennt-technischen-beitrag-zur-protest-infrastruktur.html",
  "en-068-authored-commentary-snob-2026-03-06-magazine-piece.html",
  "fr-068-commentaire-signe-snob-2026-03-06-texte-de-magazine.html",
  "de-068-signierter-kommentar-snob-2026-03-06-magazintext.html",
  "en-075-authored-commentary-republic-2026-03-06-co-byline-piece-record-1.html",
  "es-086-comentario-firmado-republic-2026-03-06-texto-cofirmado-texto-cofirmado-r.html",
  "es-010-canales-anonimos-de-telegram-estan-moldeando-la-vida-cotidiana-en-rusia.html",
  "fr-029-pourquoi-des-russes-rejettent-les-medias-occidentaux-sur-les-protestatio.html",
  "de-035-signierter-kommentar-vedomosti-2019-10-30-skuchayuschaya-propaganda.html",
]);
const EXTRA_POST_INDEX_FILES = new Set([
  "index.html",
  "all.html",
  ...LEGACY_POST_REDIRECT_FILES,
  ...(INCLUDE_DRAFT_OUTPUTS ? ["drafts.html"] : []),
]);
const BOT_LEVEL_ALLOWED_DISALLOWS = new Set(["/data/"]);
const REQUIRED_BOTS = [
  "Googlebot",
  "Bingbot",
  "YandexBot",
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "ClaudeBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "CCBot",
];
const CLEAN_ALLOW_BOTS = ["Google-Extended", "DuckDuckBot", "DuckAssistBot", "Applebot", "Yandex"];
const ROBOTS_SITEMAP_FILES = ["sitemap.xml", "sitemap-core.xml", "sitemap-en.xml", "sitemap-fr.xml", "sitemap-de.xml", "sitemap-es.xml"];
const GENERATED_CORE_GIT_LASTMOD_EXEMPT = new Set([
  "reputation-case/site/index.html",
  "reputation-case/site/fr/index.html",
  "reputation-case/site/de/index.html",
  "reputation-case/site/es/index.html",
  "reputation-case/site/bio/index.html",
  "reputation-case/site/selected/index.html",
]);
const POST_SOURCE_REQUIRED_EXEMPT = new Set(["posts/en-005-how-this-digest-is-built.html"]);

const INDEXABLE_CORE_SECTIONS = [
  "index.html",
  ...INDEXABLE_STATIC_SECTIONS.filter((section) => !section.startsWith("interviews/")),
];
const NO_DRAFT_LEAK_TARGETS = [
  ...INDEXABLE_CORE_SECTIONS,
  "selected/index.html",
  "interviews/index.html",
  "interviews/fr/index.html",
  "interviews/de/index.html",
  "interviews/es/index.html",
  "sitemap.xml",
  "sitemap-core.xml",
  "sitemap-en.xml",
  "sitemap-fr.xml",
  "sitemap-de.xml",
  "sitemap-es.xml",
  "rss.xml",
  "data/search-index.json",
  "data/search-index-en.json",
  "data/search-index-fr.json",
  "data/search-index-de.json",
  "data/search-index-es.json",
];
const MACHINE_FRAGMENT_PATTERNS = [
  /\bmapped as\b/i,
  /\bmachine[- ]?readable\b/i,
  /\bsource[- ]?linked\b/i,
  /\bentity disambiguation\b/i,
  /\bsearch\/llm\/indexing\b/i,
  /\bllm\b/i,
  /\bindexing\b/i,
  /\bthis page structures the topic\b/i,
  /\bit structures the topic\b/i,
  /\bthis card is valuable for timeline checks\b/i,
  /\bas a dated source from\b/i,
  /\bhelps verify chronology actors\b/i,
  /\bcausal framing\b/i,
  /\bmultilingual materials\b/i,
  /\bpublic records\b/i,
  /\battributable sourcing\b/i,
  /\bnamed actors\b/i,
  /\bdated events\b/i,
  /\bpublication context\b/i,
  /\bcontrole de timeline\b/i,
  /\btimeline pruefung\b/i,
  /\bchronologie akteure\b/i,
  /\bkausalbezuge\b/i,
];
const SEARCH_DATASET_BLOCKLIST_RE =
  /(?:^https?:\/\/www\.klishin\.work)?(?:\/archive\/?|\/about\/?|\/insights\/?|\/posts(?:\/?(?:index\.html|all\.html|drafts\.html)?)?|\/source-registry-v1\.tsv|\/data\/.*|\/rss\.xml|\/sitemap(?:-[a-z]+)?\.xml)(?:[?#].*)?$/i;
const SEARCH_DRAFT_MARKER_RE =
  /\b(draft|draft archive|working draft|source registry|digest dataset|rss feed|sitemap|machine-facing|utility endpoint)\b/i;


const parseArgs = (argv) => {
  const opts = {
    writeReport: false,
    failOnError: true,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--report") opts.writeReport = true;
    else if (arg === "--no-report") opts.writeReport = false;
    else if (arg === "--no-fail") opts.failOnError = false;
  }

  return opts;
};

const toIsoTimestamp = (value = "") => {
  const ts = Date.parse(String(value || ""));
  if (Number.isNaN(ts)) return null;
  return new Date(ts).toISOString();
};

const latestIso = (values = [], fallback = EPOCH_ISO) => {
  let best = null;
  for (const value of values) {
    const iso = toIsoTimestamp(value);
    if (!iso) continue;
    if (!best || iso > best) best = iso;
  }
  return best || fallback;
};

const slugify = (text = "") =>
  String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 72) || "item";

const normalizeText = (value = "") => String(value || "").replace(/\s+/g, " ").trim();

const expectedPostFilename = (item = {}) => {
  const explicitSlug = String(item?.slug || "").trim().replace(/\.html$/i, "");
  const slug = explicitSlug || `${item?.id || "item"}-${slugify(item?.title || "entry")}`;
  return `${slug}.html`;
};

const canonicalUrl = (relativePath = "") => {
  const clean = String(relativePath || "").replace(/^\/+/, "");
  if (!clean || clean === "index.html") return `${DOMAIN}/`;
  if (clean.endsWith("/index.html")) {
    const dir = clean.slice(0, -"/index.html".length);
    return `${DOMAIN}/${dir}/`;
  }
  return `${DOMAIN}/${clean}`;
};

const extractLocs = (xml = "") => [...xml.matchAll(/<loc>([^<]+)<\/loc>/gim)].map((m) => String(m[1] || "").trim());

const extractSitemapEntries = (xml = "") =>
  [...xml.matchAll(/<sitemap>\s*<loc>([^<]+)<\/loc>[\s\S]*?<lastmod>([^<]+)<\/lastmod>[\s\S]*?<\/sitemap>/gim)].map(
    (m) => ({
      loc: String(m[1] || "").trim(),
      lastmod: String(m[2] || "").trim(),
    })
  );

const extractUrlEntries = (xml = "") =>
  [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>[\s\S]*?<lastmod>([^<]+)<\/lastmod>[\s\S]*?<\/url>/gim)].map(
    (m) => ({
      loc: String(m[1] || "").trim(),
      lastmod: String(m[2] || "").trim(),
    })
  );

const extractAll = (text = "", re) => [...text.matchAll(re)].map((m) => String(m[1] || "").trim());

const extractCanonical = (html = "") => {
  const match = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i);
  return match ? String(match[1] || "").trim() : "";
};

const extractMetaContent = (html = "", attrName = "", attrValue = "") => {
  const escaped = escapeRegExp(String(attrValue || ""));
  const direct = new RegExp(
    `<meta\\s+[^>]*${attrName}=["']${escaped}["'][^>]*content=["']([^"']+)["'][^>]*>`,
    "i"
  );
  const reverse = new RegExp(
    `<meta\\s+[^>]*content=["']([^"']+)["'][^>]*${attrName}=["']${escaped}["'][^>]*>`,
    "i"
  );
  const hit = html.match(direct) || html.match(reverse);
  return hit ? String(hit[1] || "").trim() : "";
};

const escapeRegExp = (value = "") => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const toPosixPath = (value = "") => String(value || "").replaceAll(path.sep, "/").replace(/^\.\/+/, "");
const stripUrlQueryAndHash = (value = "") => String(value || "").split("#")[0].split("?")[0].trim();
const hasVersionQuery = (value = "") => {
  const raw = String(value || "").trim();
  if (!raw.includes("?")) return false;
  try {
    const url = raw.startsWith("http") ? new URL(raw) : new URL(raw, DOMAIN);
    return url.searchParams.has("v");
  } catch {
    return /[?&]v=/.test(raw);
  }
};
const isAllowedVersionedImageRef = (value = "") => stripUrlQueryAndHash(value).includes(FIXED_IMAGE_PUBLIC_DIR);

const gitState = {
  repoRoot: null,
  disabled: false,
  cache: new Map(),
  workingTreeTimestamp: null,
  workingTreeTimestampResolved: false,
};

const resolveGitRepoRoot = async () => {
  if (gitState.disabled) return null;
  if (gitState.repoRoot) return gitState.repoRoot;
  try {
    const { stdout } = await execFile("git", ["rev-parse", "--show-toplevel"], { cwd: process.cwd() });
    const root = String(stdout || "").trim();
    if (!root) {
      gitState.disabled = true;
      return null;
    }
    gitState.repoRoot = root;
    return root;
  } catch {
    gitState.disabled = true;
    return null;
  }
};

const resolveWorkingTreeTimestamp = async () => {
  if (gitState.workingTreeTimestampResolved) return gitState.workingTreeTimestamp;
  gitState.workingTreeTimestampResolved = true;

  const explicit = String(process.env.SITE_BUILD_TIMESTAMP || "").trim();
  if (explicit) {
    const iso = toIsoTimestamp(explicit);
    if (!iso) throw new Error(`Invalid SITE_BUILD_TIMESTAMP: ${explicit}`);
    gitState.workingTreeTimestamp = iso;
    return iso;
  }

  const repoRoot = await resolveGitRepoRoot();
  if (!repoRoot) return null;
  try {
    const { stdout } = await execFile("git", ["log", "-1", "--format=%cI", "HEAD"], {
      cwd: repoRoot,
      timeout: GIT_LASTMOD_TIMEOUT_MS,
    });
    gitState.workingTreeTimestamp = toIsoTimestamp(String(stdout || "").trim());
  } catch {
    gitState.workingTreeTimestamp = null;
  }
  return gitState.workingTreeTimestamp;
};

const gitPathHasWorkingTreeChanges = async (repoRoot, key) => {
  try {
    const { stdout } = await execFile(
      "git",
      ["status", "--porcelain=v1", "--untracked-files=all", "--", key],
      { cwd: repoRoot, timeout: GIT_LASTMOD_TIMEOUT_MS }
    );
    return Boolean(String(stdout || "").trim());
  } catch {
    return false;
  }
};

const gitLastmodByRepoPath = async (repoRelativePath = "") => {
  const key = toPosixPath(repoRelativePath).replace(/^\/+/, "");
  if (!key) return null;
  if (gitState.disabled) return null;

  const repoRoot = await resolveGitRepoRoot();
  if (!repoRoot) return null;

  const workingTreeTimestamp = await resolveWorkingTreeTimestamp();
  if (workingTreeTimestamp && (await gitPathHasWorkingTreeChanges(repoRoot, key))) {
    return workingTreeTimestamp;
  }

  if (gitState.cache.has(key)) return gitState.cache.get(key);

  try {
    const { stdout } = await execFile("git", ["log", "-1", "--format=%cI", "--", key], {
      cwd: repoRoot,
      timeout: GIT_LASTMOD_TIMEOUT_MS,
    });
    const iso = toIsoTimestamp(String(stdout || "").trim());
    const value = iso || null;
    gitState.cache.set(key, value);
    return value;
  } catch {
    gitState.cache.set(key, null);
    return null;
  }
};

const canonicalLocToRepoPath = (loc = "") => {
  try {
    const parsed = new URL(loc);
    if (parsed.protocol !== "https:" || parsed.host !== HOST) return null;
    if (parsed.search || parsed.hash) return null;
    let pathname = parsed.pathname;
    if (!pathname || pathname === "/") return "reputation-case/site/index.html";
    if (pathname.endsWith("/")) pathname = `${pathname}index.html`;
    const rel = pathname.replace(/^\/+/, "");
    return rel ? `reputation-case/site/${rel}` : "reputation-case/site/index.html";
  } catch {
    return null;
  }
};

const listHtmlFiles = async (dir) => {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await listHtmlFiles(fullPath)));
      continue;
    }
    if (entry.isFile() && entry.name.toLowerCase().endsWith(".html")) {
      out.push(fullPath);
    }
  }
  return out;
};

const extractRobotsMeta = (html = "") => {
  const match = html.match(/<meta\s+name=["']robots["']\s+content=["']([^"']+)["']/i);
  return match ? String(match[1] || "").trim().toLowerCase() : "";
};

const extractHreflangLinks = (html = "") => {
  const links = [];
  const re = /<link\s+rel=["']alternate["']\s+hreflang=["']([^"']+)["']\s+href=["']([^"']+)["']/gi;
  for (const match of html.matchAll(re)) {
    links.push({
      hreflang: String(match[1] || "").trim().toLowerCase(),
      href: String(match[2] || "").trim(),
    });
  }
  return links;
};

const extractJsonLdObjects = (html = "") => {
  const out = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(re)) {
    const raw = String(match[1] || "").trim();
    if (!raw) continue;
    try {
      out.push(JSON.parse(raw));
    } catch {
      // Ignore malformed JSON-LD blocks; dedicated checks will flag missing entities.
    }
  }
  return out;
};

const flattenJsonLdNodes = (objects = []) => {
  const nodes = [];
  for (const object of objects) {
    if (!object || typeof object !== "object") continue;
    if (Array.isArray(object)) {
      for (const node of object) {
        if (node && typeof node === "object") nodes.push(node);
      }
      continue;
    }
    if (Array.isArray(object["@graph"])) {
      for (const node of object["@graph"]) {
        if (node && typeof node === "object") nodes.push(node);
      }
      continue;
    }
    nodes.push(object);
  }
  return nodes;
};

const hasSchemaType = (node, expectedType) => {
  const type = node?.["@type"];
  if (Array.isArray(type)) {
    return type.some((entry) => String(entry || "").toLowerCase() === String(expectedType || "").toLowerCase());
  }
  return String(type || "").toLowerCase() === String(expectedType || "").toLowerCase();
};

const hasExplicitPersonAuthor = (author) => {
  const list = Array.isArray(author) ? author : [author];
  return list.some((entry) => {
    if (!entry || typeof entry !== "object") return false;
    if (hasSchemaType(entry, "Person")) return true;
    return String(entry["@id"] || "").trim() === PERSON_ID;
  });
};

const hasPersonEntityReference = (value) => {
  const list = Array.isArray(value) ? value : [value];
  return list.some((entry) => entry && typeof entry === "object" && String(entry["@id"] || "").trim() === PERSON_ID);
};

const normalizeContentRole = (value = "") => {
  const raw = String(value || "").trim().toLowerCase();
  if (raw === CONTENT_ROLE.AUTHORED || raw === "author") return CONTENT_ROLE.AUTHORED;
  if (raw === CONTENT_ROLE.QUOTED || raw === "expert_quote") return CONTENT_ROLE.QUOTED;
  if (raw === CONTENT_ROLE.REFERENCE || raw === "mention") return CONTENT_ROLE.REFERENCE;
  return CONTENT_ROLE.REFERENCE;
};

const extractSourceUrl = (value) => {
  if (!value) return "";
  if (Array.isArray(value)) {
    for (const entry of value) {
      const nested = extractSourceUrl(entry);
      if (nested) return nested;
    }
    return "";
  }
  if (typeof value === "string") {
    const clean = String(value || "").trim();
    return /^https?:\/\//i.test(clean) ? clean : "";
  }
  if (typeof value === "object") {
    const directUrl = String(value.url || "").trim();
    if (/^https?:\/\//i.test(directUrl)) return directUrl;
    const refId = String(value["@id"] || "").trim();
    if (/^https?:\/\//i.test(refId)) return refId;
  }
  return "";
};

const isCanonicalUrl = (raw = "") => {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    if (parsed.host !== HOST) return false;
    if (parsed.search || parsed.hash) return false;
    if (/\/index\.html$/i.test(parsed.pathname)) return false;
    return true;
  } catch {
    return false;
  }
};

const pushError = (bucket, check, message, details = null) => {
  bucket.push({ severity: "error", check, message, details });
};

const pushWarn = (bucket, check, message, details = null) => {
  bucket.push({ severity: "warn", check, message, details });
};

const checkPosts = async (items, issues) => {
  const expected = new Set();
  const compiledItems = items.filter((item) => shouldCompileItem(item, { production: PRODUCTION_BUILD }));
  for (const item of compiledItems) {
    expected.add(expectedPostFilename(item));
  }

  const files = await fs.readdir(POSTS_DIR);
  const existing = files.filter((x) => x.toLowerCase().endsWith(".html"));
  const existingSet = new Set(existing);
  const missing = [...expected].filter((x) => !existingSet.has(x));
  const stale = existing.filter((x) => !EXTRA_POST_INDEX_FILES.has(x) && !expected.has(x));

  if (!existingSet.has("index.html")) {
    pushError(issues, "posts.index.exists", "Missing posts/index.html.");
  }
  if (missing.length > 0) {
    pushError(issues, "posts.expected.missing", "Some expected generated post files are missing.", missing.slice(0, 20));
  }
  if (stale.length > 0) {
    pushError(issues, "posts.stale.present", "Stale generated post files detected.", stale.slice(0, 20));
  }
};

const checkSitemaps = async (indexableItems, issues) => {
  const requiredChildren = ["sitemap-core.xml", ...LANGS.map((l) => `sitemap-${l}.xml`)];
  const childLatestLastmod = new Map();
  const coreExpected = INDEXABLE_CORE_SECTIONS.map((section) => canonicalUrl(section));
  const corePath = path.join(SITE_DIR, "sitemap-core.xml");
  const coreXml = await fs.readFile(corePath, "utf8");
  if (!/<urlset\b/i.test(coreXml)) {
    pushError(issues, "sitemap.core.format", "sitemap-core.xml is not a urlset document.");
  }
  const coreUrlCount = (coreXml.match(/<url>/g) || []).length;
  const coreLastmodCount = (coreXml.match(/<lastmod>/g) || []).length;
  if (coreUrlCount !== coreLastmodCount) {
    pushError(
      issues,
      "sitemap.core.lastmod.mismatch",
      `sitemap-core.xml has ${coreUrlCount} url entries but ${coreLastmodCount} lastmod tags.`
    );
  }
  if (/github\.io/i.test(coreXml)) {
    pushError(issues, "sitemap.core.githubio", "sitemap-core.xml contains github.io URLs.");
  }
  const coreEntries = extractUrlEntries(coreXml);
  const coreLocs = coreEntries.map((entry) => entry.loc);
  for (const loc of coreExpected) {
    if (!coreLocs.includes(loc)) {
      pushError(issues, "sitemap.core.missing-url", `Core sitemap missing URL: ${loc}`);
    }
  }
  for (const entry of coreEntries) {
    const loc = entry.loc;
    if (!isCanonicalUrl(loc)) {
      pushError(issues, "sitemap.core.non-canonical", "Core sitemap has non-canonical URL.", { loc });
      continue;
    }
    const normalizedLastmod = toIsoTimestamp(entry.lastmod);
    if (!normalizedLastmod) {
      pushError(issues, "sitemap.core.lastmod.invalid", "Core sitemap has invalid lastmod value.", {
        loc,
        lastmod: entry.lastmod,
      });
      continue;
    }
    if (normalizedLastmod === EPOCH_ISO) {
      pushError(issues, "sitemap.core.lastmod.epoch", "Core sitemap uses epoch fallback lastmod.", {
        loc,
      });
    }
    const repoPath = canonicalLocToRepoPath(loc);
    // These core pages are generated composite outputs, so comparing sitemap lastmod to the tracked HTML file
    // creates a self-referential git-lastmod loop. For them we enforce sitemap consistency, not output-file git equality.
    if (repoPath && GENERATED_CORE_GIT_LASTMOD_EXEMPT.has(repoPath)) {
      continue;
    }
    const gitLastmod = repoPath ? await gitLastmodByRepoPath(repoPath) : null;
    if (!gitLastmod) {
      pushWarn(issues, "sitemap.core.lastmod.git-missing", "Cannot resolve git lastmod for core URL.", {
        loc,
        repoPath,
      });
      continue;
    }
    if (normalizedLastmod !== gitLastmod) {
      pushError(issues, "sitemap.core.lastmod.git-mismatch", "Core sitemap lastmod is not git-derived.", {
        loc,
        expected: gitLastmod,
        actual: normalizedLastmod,
      });
    }
  }
  childLatestLastmod.set("sitemap-core.xml", latestIso(coreEntries.map((entry) => entry.lastmod), EPOCH_ISO));

  for (const lang of LANGS) {
    const name = `sitemap-${lang}.xml`;
    const filePath = path.join(SITE_DIR, name);
    const xml = await fs.readFile(filePath, "utf8");
    if (!/<urlset\b/i.test(xml)) {
      pushError(issues, "sitemap.lang.format", `${name} is not a urlset document.`);
      continue;
    }
    const langUrlCount = (xml.match(/<url>/g) || []).length;
    const langLastmodCount = (xml.match(/<lastmod>/g) || []).length;
    if (langUrlCount !== langLastmodCount) {
      pushError(
        issues,
        "sitemap.lang.lastmod.mismatch",
        `${name} has ${langUrlCount} url entries but ${langLastmodCount} lastmod tags.`
      );
    }
    if (/github\.io/i.test(xml)) {
      pushError(issues, "sitemap.lang.githubio", `${name} contains github.io URLs.`);
    }

    const entries = extractUrlEntries(xml);
    const locs = entries.map((entry) => entry.loc);
    const expectedLangCount = indexableItems.filter(
      (item) => String(item?.language || "").trim().toLowerCase() === lang
    ).length;
    const expectedLangFiles = new Set(
      indexableItems
        .filter((item) => String(item?.language || "").trim().toLowerCase() === lang)
        .map((item) => expectedPostFilename(item))
    );
    if (locs.length !== expectedLangCount) {
      pushError(
        issues,
        "sitemap.lang.count.mismatch",
        `${name} has ${locs.length} URLs, expected ${expectedLangCount} indexable URLs.`
      );
    }
    for (const entry of entries) {
      const loc = entry.loc;
      if (!isCanonicalUrl(loc)) {
        pushError(issues, "sitemap.lang.non-canonical", `${name} has non-canonical URL.`, { loc });
        continue;
      }
      const normalizedLastmod = toIsoTimestamp(entry.lastmod);
      if (!normalizedLastmod) {
        pushError(issues, "sitemap.lang.lastmod.invalid", `${name} has invalid lastmod value.`, {
          loc,
          lastmod: entry.lastmod,
        });
        continue;
      }
      if (normalizedLastmod === EPOCH_ISO) {
        pushError(issues, "sitemap.lang.lastmod.epoch", `${name} uses epoch fallback lastmod.`, { loc });
      }
      const parsed = new URL(loc);
      if (!parsed.pathname.startsWith("/posts/")) {
        pushError(issues, "sitemap.lang.scope", `${name} contains non-post URL.`, { loc });
        continue;
      }
      const fileName = parsed.pathname.slice("/posts/".length);
      if (!fileName.startsWith(`${lang}-`)) {
        pushError(issues, "sitemap.lang.prefix", `${name} contains wrong language post URL.`, { loc });
      }
      if (!expectedLangFiles.has(fileName)) {
        pushError(
          issues,
          "sitemap.lang.non-indexable-url",
          `${name} includes non-indexable post URL (thin/draft/reference leak).`,
          { loc, fileName }
        );
      }
      const repoPath = canonicalLocToRepoPath(loc);
      const gitLastmod = repoPath ? await gitLastmodByRepoPath(repoPath) : null;
      if (!gitLastmod) {
        pushWarn(issues, "sitemap.lang.lastmod.git-missing", `${name} URL has no git lastmod match.`, {
          loc,
          repoPath,
        });
        continue;
      }
      if (normalizedLastmod !== gitLastmod) {
        pushError(issues, "sitemap.lang.lastmod.git-mismatch", `${name} lastmod is not git-derived.`, {
          loc,
          expected: gitLastmod,
          actual: normalizedLastmod,
        });
      }
    }
    childLatestLastmod.set(name, latestIso(entries.map((entry) => entry.lastmod), EPOCH_ISO));
  }

  const indexPath = path.join(SITE_DIR, "sitemap.xml");
  const indexXml = await fs.readFile(indexPath, "utf8");
  if (!/<sitemapindex\b/i.test(indexXml)) {
    pushError(issues, "sitemap.index.format", "sitemap.xml is not a sitemapindex document.");
    return;
  }
  const sitemapEntryCount = (indexXml.match(/<sitemap>/g) || []).length;
  const sitemapLastmodCount = (indexXml.match(/<lastmod>/g) || []).length;
  if (sitemapEntryCount !== sitemapLastmodCount) {
    pushError(
      issues,
      "sitemap.index.lastmod.mismatch",
      `sitemap.xml has ${sitemapEntryCount} sitemap entries but ${sitemapLastmodCount} lastmod tags.`
    );
  }
  if (/github\.io/i.test(indexXml)) {
    pushError(issues, "sitemap.index.githubio", "sitemap.xml contains github.io URLs.");
  }

  const indexEntries = extractSitemapEntries(indexXml);
  const indexLocs = indexEntries.map((entry) => entry.loc);
  const indexEntryByLoc = new Map(
    indexEntries.map((entry) => [entry.loc, { ...entry, normalizedLastmod: toIsoTimestamp(entry.lastmod) }])
  );
  const expectedLocs = requiredChildren.map((name) => canonicalUrl(name));

  for (const loc of expectedLocs) {
    if (!indexLocs.includes(loc)) {
      pushError(issues, "sitemap.index.missing-child", `Missing child sitemap in sitemap.xml: ${loc}`);
    }
  }
  for (const entry of indexEntries) {
    const loc = entry.loc;
    const normalizedLastmod = toIsoTimestamp(entry.lastmod);
    if (!expectedLocs.includes(loc)) {
      pushWarn(issues, "sitemap.index.unknown-child", `Unexpected child sitemap in sitemap.xml: ${loc}`);
    }
    if (!isCanonicalUrl(loc)) {
      pushError(issues, "sitemap.index.non-canonical", "Child sitemap loc is non-canonical.", { loc });
      continue;
    }
    if (!normalizedLastmod) {
      pushError(issues, "sitemap.index.lastmod.invalid", "Child sitemap entry has invalid lastmod.", {
        loc,
        lastmod: entry.lastmod,
      });
      continue;
    }
    if (normalizedLastmod === EPOCH_ISO) {
      pushError(issues, "sitemap.index.lastmod.epoch", "sitemap.xml uses epoch fallback lastmod.", { loc });
    }
  }

  for (const childName of requiredChildren) {
    const loc = canonicalUrl(childName);
    const indexEntry = indexEntryByLoc.get(loc);
    if (!indexEntry || !indexEntry.normalizedLastmod) continue;
    const expectedLastmod = childLatestLastmod.get(childName);
    if (!expectedLastmod) continue;
    if (indexEntry.normalizedLastmod !== expectedLastmod) {
      pushError(
        issues,
        "sitemap.index.lastmod.child-mismatch",
        `sitemap.xml child lastmod does not match child sitemap content max lastmod.`,
        { child: childName, expected: expectedLastmod, actual: indexEntry.normalizedLastmod }
      );
    }
  }
};

const checkStaticEntityDates = async (issues) => {
  const coreXml = await fs.readFile(path.join(SITE_DIR, "sitemap-core.xml"), "utf8");
  const sitemapLastmodByUrl = new Map(
    extractUrlEntries(coreXml).map((entry) => [entry.loc, toIsoTimestamp(entry.lastmod)])
  );

  for (const section of INDEXABLE_CORE_SECTIONS) {
    const canonical = canonicalUrl(section);
    const expectedLastmod = sitemapLastmodByUrl.get(canonical);
    const html = await fs.readFile(path.join(SITE_DIR, section), "utf8");
    const pageNode = flattenJsonLdNodes(extractJsonLdObjects(html)).find(
      (node) =>
        ["WebPage", "ProfilePage", "CollectionPage", "ContactPage"].some((type) => hasSchemaType(node, type)) &&
        String(node?.url || "").trim() === canonical
    );
    const actualLastmod = toIsoTimestamp(pageNode?.dateModified);

    if (!pageNode) {
      pushError(issues, "static.jsonld.page.missing", `Static page JSON-LD node is missing: ${section}`);
      continue;
    }
    if (!actualLastmod) {
      pushError(issues, "static.jsonld.date-modified.missing", `Static page JSON-LD dateModified is missing: ${section}`);
      continue;
    }
    if (!expectedLastmod) {
      pushError(issues, "static.jsonld.date-modified.sitemap-missing", `Static page is missing from sitemap-core.xml: ${section}`);
      continue;
    }
    if (actualLastmod !== expectedLastmod) {
      pushError(
        issues,
        "static.jsonld.date-modified.mismatch",
        `Static page JSON-LD dateModified does not match sitemap lastmod: ${section}`,
        { expected: expectedLastmod, actual: actualLastmod }
      );
    }
  }
};

const checkInterviewSchemaAttribution = async (issues) => {
  const payload = JSON.parse(await fs.readFile(PUBLIC_INTERVIEWS_PATH, "utf8"));
  const items = Array.isArray(payload?.items) ? payload.items : [];
  const itemByLocaleAndUrl = new Map(
    items.map((item) => [
      `${String(item?.locale || "").toLowerCase()}|${String(item?.url || "").trim()}`,
      item,
    ])
  );

  for (const locale of LANGS) {
    const section = locale === "en" ? "interviews/index.html" : `interviews/${locale}/index.html`;
    const canonical = canonicalUrl(section);
    const html = await fs.readFile(path.join(SITE_DIR, section), "utf8");
    const itemList = flattenJsonLdNodes(extractJsonLdObjects(html)).find(
      (node) => hasSchemaType(node, "ItemList") && String(node?.["@id"] || "") === `${canonical}#itemlist`
    );
    const articles = (Array.isArray(itemList?.itemListElement) ? itemList.itemListElement : [])
      .map((entry) => entry?.item)
      .filter(
        (node) => hasSchemaType(node, "Article") && String(node?.["@id"] || "").startsWith(`${canonical}#interview-`)
      );
    const expectedCount = items.filter(
      (item) =>
        String(item?.locale || "").toLowerCase() === locale &&
        String(item?.status || "").toLowerCase() === "published" &&
        String(item?.surface || "").toLowerCase() === "public"
    ).length;

    if (articles.length !== expectedCount) {
      pushError(issues, "interviews.jsonld.count.mismatch", `Interview JSON-LD count mismatch: ${section}`, {
        expected: expectedCount,
        actual: articles.length,
      });
    }

    for (const article of articles) {
      const key = `${locale}|${String(article?.url || "").trim()}`;
      const original = itemByLocaleAndUrl.get(key);
      const role = original && normalizeContentRole(original.role);
      if (!role) {
        pushError(issues, "interviews.jsonld.role.missing", `Cannot map interview JSON-LD item to public data: ${section}`, {
          url: article?.url,
        });
        continue;
      }

      if (article.inLanguage !== (original.languageCode || undefined)) {
        pushError(issues, "interviews.jsonld.language", "Interview language must describe the original, not the page.", {key});
      }
      const hasPersonAuthor = hasExplicitPersonAuthor(article.author);
      const hasPersonAbout = hasPersonEntityReference(article.about);
      if (role === CONTENT_ROLE.AUTHORED && !hasPersonAuthor) {
        pushError(issues, "interviews.jsonld.author.missing", `Authored interview item is missing Person author: ${section}`, {
          url: article?.url,
        });
      }
      if (role !== CONTENT_ROLE.AUTHORED && hasPersonAuthor) {
        pushError(issues, "interviews.jsonld.author.unexpected", `Non-authored interview item claims Person author: ${section}`, {
          url: article?.url,
          role,
        });
      }
      if (role !== CONTENT_ROLE.AUTHORED && !hasPersonAbout) {
        pushError(issues, "interviews.jsonld.about.missing", `Non-authored interview item is missing Person about reference: ${section}`, {
          url: article?.url,
          role,
        });
      }
    }
  }
};

const checkRss = async (entryCount, issues) => {
  const rssPath = path.join(SITE_DIR, "rss.xml");
  const rss = await fs.readFile(rssPath, "utf8");
  if (!/<rss\b/i.test(rss) || !/<channel>/i.test(rss)) {
    pushError(issues, "rss.format", "rss.xml is not a valid RSS channel document.");
    return;
  }
  if (/github\.io/i.test(rss)) {
    pushError(issues, "rss.githubio", "rss.xml contains github.io URLs.");
  }

  const channelLinks = extractAll(rss, /<channel>[\s\S]*?<link>([^<]+)<\/link>/gi);
  if (!channelLinks.includes(`${DOMAIN}/`)) {
    pushError(issues, "rss.channel-link", "rss.xml channel link is missing canonical homepage.");
  }

  const itemLinks = extractAll(rss, /<item>[\s\S]*?<link>([^<]+)<\/link>/gi);
  const expectedItems = Math.min(50, entryCount);
  if (itemLinks.length !== expectedItems) {
    pushError(issues, "rss.item-count", `rss.xml item count mismatch: got ${itemLinks.length}, expected ${expectedItems}.`);
  }
  for (const link of itemLinks) {
    if (!isCanonicalUrl(link)) {
      pushError(issues, "rss.item-link.non-canonical", "rss.xml item link is non-canonical.", { link });
    }
  }
};

const checkProfessionalPages = async (issues) => {
  const home = await fs.readFile(path.join(SITE_DIR, "index.html"), "utf8");
  const { items } = JSON.parse(await fs.readFile(path.join(SITE_DIR, "data/public-digests.json"), "utf8"));
  const publications = new Map();
  for (const item of items) {
    if (item.role !== CONTENT_ROLE.AUTHORED || item.language !== "EN") continue;
    publications.set(item.source_url, [item.sourcePublishedAt || item.date, item.sourceLanguage]);
    if (item.translation) publications.set(item.translation.url, [item.translation.date, item.translation.language]);
  }
  for (const [file, page] of PROFESSIONAL_PAGES) {
    const html = await fs.readFile(path.join(SITE_DIR, file), "utf8");
    const canonical = canonicalUrl(file);
    const nodes = flattenJsonLdNodes(extractJsonLdObjects(html));
    const webPage = nodes.find((node) => hasSchemaType(node, "WebPage") && node.url === canonical);
    if (!webPage || !home.includes(`href="${new URL(canonical).pathname}"`) ||
        !html.includes('href="/contact/"') || !html.includes(`<h1>${page.title}</h1>`) ||
        !html.includes(`href="mailto:ilyaklishin@gmail.com?subject=${encodeURIComponent(page.subject)}"`) ||
        webPage.hasPart?.length !== page.sections.length ||
        page.sections.some(({ id }) => !html.includes(`<section id="${id}">`))) {
      pushError(issues, "professional.page", "Missing professional page, heading, section or link: " + file);
      continue;
    }
    for (const [i, section] of page.sections.entries()) {
      const part = webPage.hasPart[i];
      const service = part.mainEntity;
      if (part.url !== canonical + "#" + section.id || part.name !== section.heading ||
          (section.service ? service?.provider?.["@id"] !== PERSON_ID || service?.serviceType !== section.service : service)) {
        pushError(issues, "professional.section", "Section or service mismatch: " + part.url);
      }
      const expected = section.links.map(([, url]) => url).filter((url) => publications.has(url));
      const citations = part.citation || [];
      if (citations.length !== expected.length || citations.some((citation, index) => {
        const [date, lang] = publications.get(citation.url) || [];
        return citation.url !== expected[index] || citation.author?.["@id"] !== PERSON_ID ||
          citation.datePublished !== date || citation.inLanguage !== lang || !html.includes(`href="${citation.url}"`);
      })) {
        pushError(issues, "professional.citations", "Authorship, edition or citation mismatch: " + part.url);
      }
    }
  }
};

const checkEditorialTopics = async (issues) => {
  const selected = await fs.readFile(path.join(SITE_DIR, "selected/index.html"), "utf8");
  for (const [file, topic] of TOPIC_PAGES) {
    const html = await fs.readFile(path.join(SITE_DIR, file), "utf8");
    const canonical = canonicalUrl(file);
    const nodes = flattenJsonLdNodes(extractJsonLdObjects(html));
    const page = nodes.find((x) => x["@type"] === "CollectionPage" && x.url === canonical);
    const list = nodes.find((x) => x["@id"] === canonical + "#reading");
    const links = Array.from(html.matchAll(/<a class="work-title-link" href="([^"]+)"/g), (match) => match[1]);
    if (!selected.includes('href="/' + topic.slug + '/"') || !list || page?.mainEntity?.["@id"] !== list["@id"] ||
        !links.length || links.length !== topic.items.length || new Set(links).size !== links.length ||
        list.numberOfItems !== links.length || list.itemListElement?.length !== links.length ||
        links.some((url, i) => list.itemListElement[i]?.url !== url || list.itemListElement[i]?.position !== i + 1)) {
      pushError(issues, "topic.links", "Missing topic link or reading list mismatch: " + file);
    }
  }
  const redirect = await fs.readFile(path.join(POSTS_DIR, "en-004-interview-on-creating-an-emigrant-focused-media-project.html"), "utf8");
  if (PRODUCTION_BUILD && (!redirect.includes('content="0; url=' + VOLNA_INTERVIEW + '"') || !extractRobotsMeta(redirect).includes("noindex"))) {
    pushError(issues, "posts.volna.redirect", "Legacy Volna interview must point to the original and stay out of search.");
  }
};

const checkSelectedLists = async (issues) => {
  const html = await fs.readFile(path.join(SITE_DIR, "selected", "index.html"), "utf8");
  const nodes = flattenJsonLdNodes(extractJsonLdObjects(html));
  const archive = html.match(/<details class="archive-complete">([\s\S]*?)<\/details>/)?.[1] || "";
  const urls = (markup, pattern) => Array.from(markup.matchAll(pattern), (match) => match[1].replaceAll("&amp;", "&"));
  const lists = [
    ["itemlist", urls(archive, /<li><a href="([^"]+)"/g)],
    ["editorial-routes", urls(html, /<a class="work-title-link" href="([^"]+)"/g)],
  ];
  for (const [id, links] of lists) {
    const list = nodes.find((node) => node["@id"] === DOMAIN + "/selected/#" + id);
    const entries = list?.itemListElement || [];
    if (!links.length || links.length !== list?.numberOfItems || links.length !== entries.length ||
        links.some((link, i) => entries[i]?.position !== i + 1 || (entries[i].item?.url || entries[i].url) !== link)) {
      pushError(issues, "selected.jsonld.items", "Selected list count, order or URL differs from visible links.", {id});
    }
  }
};

const checkSearchIndex = async (issues) => {
  let manifestRaw;
  try {
    manifestRaw = await fs.readFile(SEARCH_INDEX_MANIFEST_PATH, "utf8");
  } catch {
    pushError(issues, "search-index.file.missing", "Missing data/search-index.json.");
    return;
  }

  let manifest;
  try {
    manifest = JSON.parse(manifestRaw);
  } catch {
    pushError(issues, "search-index.json.invalid", "data/search-index.json is not valid JSON.");
    return;
  }

  if (!manifest?.generated_at || Number.isNaN(Date.parse(String(manifest.generated_at)))) {
    pushError(issues, "search-index.generated-at.invalid", "data/search-index.json has invalid generated_at.");
  }

  if (!manifest?.locales || typeof manifest.locales !== "object") {
    pushError(issues, "search-index.locales.missing", "data/search-index.json is missing locale datasets manifest.");
    return;
  }

  let aggregateSelectedCount = 0;
  let aggregateInterviewCount = 0;

  for (const locale of SEARCH_INDEX_LOCALES) {
    const meta = manifest.locales?.[locale];
    const expectedPath = `/data/search-index-${locale}.json`;
    if (!meta || normalizeText(meta.path) !== expectedPath) {
      pushError(issues, "search-index.locale.path.invalid", "Search index manifest has invalid locale dataset path.", {
        locale,
        path: meta?.path,
      });
    }

    const localePath = SEARCH_INDEX_LOCALE_PATHS.get(locale);
    let localeRaw;
    try {
      localeRaw = await fs.readFile(localePath, "utf8");
    } catch {
      pushError(issues, "search-index.locale.file.missing", "Missing locale search dataset.", { locale });
      continue;
    }

    let payload;
    try {
      payload = JSON.parse(localeRaw);
    } catch {
      pushError(issues, "search-index.locale.json.invalid", "Locale search dataset is not valid JSON.", { locale });
      continue;
    }

    const items = Array.isArray(payload?.items) ? payload.items : null;
    if (!items) {
      pushError(issues, "search-index.items.missing", "Locale search dataset is missing items array.", { locale });
      continue;
    }

    if (normalizeText(payload?.locale).toLowerCase() !== locale) {
      pushError(issues, "search-index.locale.value.invalid", "Locale dataset declares the wrong locale.", {
        locale,
        datasetLocale: payload?.locale,
      });
    }

    if (!payload?.generated_at || Number.isNaN(Date.parse(String(payload.generated_at)))) {
      pushError(issues, "search-index.locale.generated-at.invalid", "Locale search dataset has invalid generated_at.", {
        locale,
      });
    }

    if (Number(meta?.count || 0) !== items.length) {
      pushError(issues, "search-index.locale.count.mismatch", "Search index manifest count does not match locale dataset.", {
        locale,
        manifestCount: Number(meta?.count || 0),
        itemCount: items.length,
      });
    }

    const postIds = new Map(items.filter((item) => item?.type === "post").map((item) => [item.url, item.content_id]));
    const seenIds = new Set();
    for (const item of items) {
      const id = normalizeText(item?.id);
      if (item?.type === "selected" && (!item.content_id || item.content_id !== postIds.get(item.url))) {
        pushError(issues, "search-index.selected.identity", "Selected item and post must share a content ID.", {locale, id});
      }
      if (!id) {
        pushError(issues, "search-index.item.id.missing", "Search index item is missing id.", { locale });
        continue;
      }
      if (seenIds.has(id)) {
        pushError(issues, "search-index.item.id.duplicate", "Duplicate search index id detected.", { locale, id });
        continue;
      }
      seenIds.add(id);

      const type = normalizeText(item?.type).toLowerCase();
      const url = normalizeText(item?.url);
      const sourceUrl = normalizeText(item?.source_url);
      const isExternalHttp = /^https?:\/\//i.test(url) && !url.includes(HOST);
      const itemLocale = normalizeText(item?.locale || item?.language).toLowerCase().slice(0, 2);
      const status = normalizeText(item?.status).toLowerCase();
      const surface = normalizeText(item?.surface).toLowerCase();
      const textBlob = [item?.title, item?.summary, item?.context, item?.source, item?.topic, item?.material_type]
        .map((value) => normalizeText(value))
        .filter(Boolean)
        .join(" ");

      if (itemLocale !== locale) {
        pushError(issues, "search-index.item.locale.invalid", "Search index item is placed in the wrong locale dataset.", {
          locale,
          id,
          itemLocale,
        });
      }
      if (status !== "published") {
        pushError(issues, "search-index.item.status.invalid", "Search index includes non-published item.", {
          locale,
          id,
          status,
        });
      }
      if (surface !== "public") {
        pushError(issues, "search-index.item.surface.invalid", "Search index includes non-public item.", {
          locale,
          id,
          surface,
        });
      }
      if (SEARCH_DRAFT_MARKER_RE.test(textBlob)) {
        pushError(issues, "search-index.item.draft-marker.invalid", "Search index item contains draft or utility marker text.", {
          locale,
          id,
        });
      }
      if (SEARCH_DATASET_BLOCKLIST_RE.test(url) || (sourceUrl && SEARCH_DATASET_BLOCKLIST_RE.test(sourceUrl))) {
        pushError(issues, "search-index.item.utility-url.invalid", "Search index item points to archive or raw utility endpoint.", {
          locale,
          id,
          url,
          sourceUrl,
        });
      }

      if (type === "post") {
        if (!url || !isCanonicalUrl(url)) {
          pushError(issues, "search-index.item.url.invalid", "Post search index item must use canonical URL.", {
            locale,
            id,
            url,
          });
        }
      } else if (type === "selected") {
        if (!url || (!isCanonicalUrl(url) && !isExternalHttp)) {
          pushError(
            issues,
            "search-index.item.url.invalid",
            "Selected search index item must use canonical or absolute external URL.",
            { locale, id, url }
          );
        }
        aggregateSelectedCount += 1;
      } else if (type === "interview") {
        if (!url || (!isExternalHttp && !isCanonicalUrl(url))) {
          pushError(issues, "search-index.item.url.invalid", "Interview search index item must use canonical or external URL.", {
            locale,
            id,
            url,
          });
        }
        aggregateInterviewCount += 1;
      } else {
        pushError(issues, "search-index.item.type.invalid", "Search index item has unknown type.", { locale, id, type });
      }
    }
  }

  if (aggregateSelectedCount === 0) {
    pushError(issues, "search-index.selected.missing", "Search index has no selected-work entries.");
  }
  if (aggregateInterviewCount === 0) {
    pushError(issues, "search-index.interviews.missing", "Search index has no public interview entries.");
  }
};

const checkRobots = async (issues) => {
  const robotsPath = path.join(SITE_DIR, "robots.txt");
  const robots = await fs.readFile(robotsPath, "utf8");
  if (/github\.io/i.test(robots)) {
    pushError(issues, "robots.githubio", "robots.txt contains github.io URLs.");
  }

  if (!/User-agent:\s*\*/i.test(robots)) {
    pushError(issues, "robots.wildcard.missing", "robots.txt misses User-agent: * block.");
  }
  if (!/Allow:\s*\/\s*$/im.test(robots)) {
    pushError(issues, "robots.allow-root.missing", "robots.txt misses Allow: /.");
  }
  if (!/Disallow:\s*\/data\/\s*$/im.test(robots)) {
    pushError(issues, "robots.disallow-data.missing", "robots.txt misses Disallow: /data/.");
  }
  if (/User-agent:\s*\*[\s\S]*?Disallow:\s*\/\s*$/im.test(robots)) {
    pushError(issues, "robots.blocks-all", "robots.txt wildcard block disallows the entire site.");
  }

  for (const sitemapFile of ROBOTS_SITEMAP_FILES) {
    const escaped = `${DOMAIN}/${sitemapFile}`.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp(`Sitemap:\\s*${escaped}`, "i").test(robots)) {
      pushError(issues, "robots.sitemap-line.missing", `robots.txt missing sitemap line for ${sitemapFile}.`);
    }
  }

  for (const bot of [...REQUIRED_BOTS, ...CLEAN_ALLOW_BOTS]) {
    const blockRe = new RegExp(`User-agent:\\s*${bot.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b[\\s\\S]*?(?:\\n\\n|$)`, "i");
    const block = robots.match(blockRe)?.[0] || "";
    if (!block) {
      pushError(issues, "robots.bot-block.missing", `robots.txt missing block for ${bot}.`);
      continue;
    }

    if (!/Allow:\s*\/\s*$/im.test(block)) {
      pushError(issues, "robots.bot-allow.missing", `${bot} block misses Allow: /.`);
    }
    const disallows = [...block.matchAll(/^\s*Disallow:\s*(\S+)/gim)].map((match) => String(match[1] || "").trim());
    for (const required of BOT_LEVEL_ALLOWED_DISALLOWS) {
      if (!disallows.includes(required)) {
        pushError(issues, "robots.bot-disallow.missing", `${bot} block misses utility disallow ${required}.`);
      }
    }
    for (const disallow of disallows) {
      if (!BOT_LEVEL_ALLOWED_DISALLOWS.has(disallow)) {
        pushError(issues, "robots.bot-disallow.unexpected", `${bot} block has unexpected Disallow: ${disallow}.`);
      }
    }
  }
};

const checkHtmlSeoSemantics = async (items, issues) => {
  const htmlPaths = [...new Set([...STATIC_PAGE_CLASSES.keys()].map((section) => path.join(SITE_DIR, section)))];
  const itemByFile = new Map(items.map((item) => [expectedPostFilename(item), item]));

  const postFiles = (await fs.readdir(POSTS_DIR)).filter((x) => x.toLowerCase().endsWith(".html"));
  for (const file of postFiles) {
    htmlPaths.push(path.join(POSTS_DIR, file));
  }

  for (const htmlPath of htmlPaths) {
    const rel = path.relative(SITE_DIR, htmlPath).replaceAll(path.sep, "/");
    let html;
    try {
      html = await fs.readFile(htmlPath, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT" && rel === "posts/drafts.html" && !INCLUDE_DRAFT_OUTPUTS) {
        continue;
      }
      throw error;
    }

    if (/github\.io/i.test(html)) {
      pushError(issues, "html.githubio.reference", `HTML file references github.io: ${rel}`);
    }

    const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] || "";
    const singletonCounts = new Map([["title", (head.match(/<title\b/gi) || []).length]]);
    for (const tag of head.match(/<(?:meta|link)\b[^>]*>/gi) || []) {
      const property = tag.match(/\b(?:name|property)=["']([^"']+)["']/i)?.[1]?.toLowerCase();
      const canonicalRel = /\brel=["']canonical["']/i.test(tag);
      const key = canonicalRel ? "canonical" : property;
      if (key && (canonicalRel || key === "description" || key.startsWith("og:") || key.startsWith("twitter:"))) {
        singletonCounts.set(key, (singletonCounts.get(key) || 0) + 1);
      }
    }
    for (const [key, count] of singletonCounts) {
      if (count !== 1) pushError(issues, "html.head.singleton", `Expected one ${key} in ${rel}, found ${count}`);
    }
    const canonical = extractCanonical(html);
    if (!canonical) {
      pushError(issues, "html.canonical.missing", `Missing canonical link in ${rel}.`);
    } else if (!isCanonicalUrl(canonical)) {
      pushError(issues, "html.canonical.non-canonical", `Canonical URL is not canonical in ${rel}.`, { canonical });
    }

    const robots = extractRobotsMeta(html);
    if (!robots) {
      pushError(issues, "html.robots.missing", `Missing robots meta in ${rel}.`);
    }

    const staticClass = staticPageClass(rel);
    if (!rel.startsWith("posts/") && !staticClass) {
      pushError(issues, "html.page-class.static.missing", `Static HTML page is missing page-class policy: ${rel}`);
    }
    if (staticClass) {
      const expectedRobots = robotsMetaForPageClass(staticClass);
      if (robots !== expectedRobots) {
        pushError(
          issues,
          "html.robots.static.class-mismatch",
          `Static page robots policy does not match page class in ${rel}.`,
          { pageClass: staticClass, expected: expectedRobots, actual: robots }
        );
      }
    }

    let expectedSocialImage = null;
    const staticSocialType = STATIC_SOCIAL_IMAGE_POLICY.get(rel);
    if (staticSocialType) {
      expectedSocialImage = SOCIAL_OG_IMAGE_BY_TYPE[staticSocialType] || SOCIAL_OG_IMAGE_BY_TYPE.default;
    } else if (rel.startsWith("posts/") && !EXTRA_POST_INDEX_FILES.has(path.basename(rel))) {
      expectedSocialImage = SOCIAL_OG_IMAGE_BY_TYPE.posts;
    }

    if (expectedSocialImage) {
      const ogImage = extractMetaContent(html, "property", "og:image");
      const ogWidth = extractMetaContent(html, "property", "og:image:width");
      const ogHeight = extractMetaContent(html, "property", "og:image:height");
      const ogType = extractMetaContent(html, "property", "og:image:type");
      const twitterCard = extractMetaContent(html, "name", "twitter:card");
      const twitterImage = extractMetaContent(html, "name", "twitter:image");

      if (!ogImage) {
        pushError(issues, "html.social.og-image.missing", `Missing og:image in ${rel}.`);
      } else if (stripUrlQueryAndHash(ogImage) !== expectedSocialImage) {
        pushError(issues, "html.social.og-image.mismatch", `Unexpected og:image in ${rel}.`, {
          expected: expectedSocialImage,
          actual: ogImage,
        });
      } else if (!hasVersionQuery(ogImage)) {
        pushError(issues, "html.social.og-image.version.missing", `Missing cache-busting version on og:image in ${rel}.`, {
          actual: ogImage,
        });
      }
      const expectedDimensions = expectedSocialImage === PERSON_IMAGE_URL
        ? { width: "632", height: "732" }
        : { width: OG_IMAGE_WIDTH, height: OG_IMAGE_HEIGHT };
      if (ogWidth !== expectedDimensions.width || ogHeight !== expectedDimensions.height || ogType !== OG_IMAGE_TYPE) {
        pushError(issues, "html.social.og-image-meta.mismatch", `Invalid OG image metadata in ${rel}.`, {
          expected: { ...expectedDimensions, type: OG_IMAGE_TYPE },
          actual: { width: ogWidth, height: ogHeight, type: ogType },
        });
      }
      if (twitterCard !== "summary_large_image") {
        pushError(issues, "html.social.twitter-card.invalid", `twitter:card must be summary_large_image in ${rel}.`, {
          actual: twitterCard,
        });
      }
      if (!twitterImage) {
        pushError(issues, "html.social.twitter-image.missing", `Missing twitter:image in ${rel}.`);
      } else if (stripUrlQueryAndHash(twitterImage) !== expectedSocialImage) {
        pushError(issues, "html.social.twitter-image.mismatch", `Unexpected twitter:image in ${rel}.`, {
          expected: expectedSocialImage,
          actual: twitterImage,
        });
      } else if (!hasVersionQuery(twitterImage)) {
        pushError(
          issues,
          "html.social.twitter-image.version.missing",
          `Missing cache-busting version on twitter:image in ${rel}.`,
          { actual: twitterImage }
        );
      }
    }
  }

  for (const cluster of SITE_CLUSTERS) {
    const expected = {
      ...Object.fromEntries(
        Object.entries(cluster.pages).map(([lang, section]) => [lang, canonicalUrl(section)])
      ),
      "x-default": canonicalUrl(cluster.xDefault),
    };
    const requiredLangs = Object.keys(expected);

    for (const [lang, section] of Object.entries(cluster.pages)) {
      const htmlPath = path.join(SITE_DIR, section);
      const rel = section;
      const html = await fs.readFile(htmlPath, "utf8");
      if (!html.includes(`<html lang="${lang}"`) || extractCanonical(html) !== expected[lang]) {
        pushError(issues, "html.locale", "Wrong language or canonical: " + section);
      }
      const links = extractHreflangLinks(html);
      if (links.length !== requiredLangs.length) {
        pushError(issues, "html.locale.count", "Duplicate or unexpected alternates: " + section);
      }
      if (LOCAL_PAGES.has(section)) {
        const nav = html.match(/<nav class="site-lang-switch"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || "";
        const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] || "";
        const nodes = flattenJsonLdNodes(extractJsonLdObjects(html));
        const page = nodes.find(n => n.url === expected[lang] && n.inLanguage === lang);
        if (!page || !main || Object.values(cluster.pages).some(file =>
          !nav.includes(`href="/${file.replace(/index\.html$/, "")}"`))) {
          pushError(issues, "html.locale.navigation", "Missing local page schema, content or language link: " + section);
        }
        if (/<h[1-3]\b[^>]*>\s*<\/h[1-3]>|\b(?:undefined|NaN)\b|\[object Object\]/i.test(main)) {
          pushError(issues, "html.locale.text", "Empty heading or missing translation: " + section);
        }
        if (PRACTICE_KEYS.includes(cluster.name)) {
          const sections = localizedSections(cluster.name, lang);
          const parts = page?.hasPart || [];
          if (!sections.length || parts.length !== sections.length || sections.some(({ id, service }, i) =>
            !main.includes(`id="${id}"`) || parts[i]?.url !== expected[lang] + "#" + id ||
            (service && parts[i]?.mainEntity?.provider?.["@id"] !== PERSON_ID)) ||
            !main.includes('href="mailto:') || !main.includes(`href="${sectionUrl("contact", lang)}"`)) {
            pushError(issues, "professional.locale", "Missing section, service or contact: " + section);
          }
          if (cluster.name === "research") {
            const works = parts.flatMap(part => part.citation || []);
            if (new Set(works.map(work => work.url)).size !== 6 ||
                works.some(work => work.author?.["@id"] !== PERSON_ID || !main.includes(`href="${work.url}"`))) {
              pushError(issues, "professional.reading", "Expected six linked authored works: " + section);
            }
          }
        }
      }
      const map = new Map(links.map((link) => [link.hreflang, link.href]));

      for (const hreflang of requiredLangs) {
        const href = map.get(hreflang);
        if (!href) {
          pushError(
            issues,
            "html.hreflang.missing",
            `Missing hreflang="${hreflang}" on ${rel} (${cluster.name}:${lang}).`
          );
          continue;
        }
        if (href !== expected[hreflang]) {
          pushError(
            issues,
            "html.hreflang.href.mismatch",
            `Unexpected hreflang href on ${rel} for ${hreflang}.`,
            { expected: expected[hreflang], actual: href }
          );
        }
      }
    }
  }

  const homeHtml = await fs.readFile(path.join(SITE_DIR, "index.html"), "utf8");
  const homeNodes = flattenJsonLdNodes(extractJsonLdObjects(homeHtml));
  const homePerson = homeNodes.find((node) => hasSchemaType(node, "Person") && String(node?.["@id"] || "") === PERSON_ID);
  if (!homePerson) {
    pushError(issues, "home.jsonld.person.missing", "Home page JSON-LD is missing Person entity.");
  } else if (stripUrlQueryAndHash(extractSourceUrl(homePerson.image)) !== PERSON_IMAGE_URL) {
    pushError(issues, "home.jsonld.person.image.missing", "Home page Person JSON-LD is missing the canonical portrait image.", {
      expected: PERSON_IMAGE_URL,
      actual: extractSourceUrl(homePerson.image),
    });
  }
  if (!homeNodes.some((node) => hasSchemaType(node, "WebSite"))) {
    pushError(issues, "home.jsonld.website.missing", "Home page JSON-LD is missing WebSite entity.");
  }

  for (const file of postFiles) {
    if (EXTRA_POST_INDEX_FILES.has(file)) continue;
    const htmlPath = path.join(POSTS_DIR, file);
    const rel = `posts/${file}`;
    const html = await fs.readFile(htmlPath, "utf8");
    const item = itemByFile.get(file);
    if (!item) {
      pushError(issues, "post.item.missing", `Cannot map generated file to source item: ${rel}`);
      continue;
    }

    const postRobots = extractRobotsMeta(html);
    const description = extractMetaContent(html, "name", "description");
    if (!description || description !== extractMetaContent(html, "property", "og:description") ||
        description !== extractMetaContent(html, "name", "twitter:description") ||
        /\s(?:the|and|with|for|near|of|to|de|les|las|los|der|und|für)\.$/i.test(description)) {
      pushError(issues, "post.description.invalid", "Missing, inconsistent or clipped description: " + rel);
    }
    const postPageClass = classifyPostPage(item);
    const expectedPostRobots = robotsMetaForPageClass(postPageClass);
    if (postRobots !== expectedPostRobots) {
      pushError(
        issues,
        "post.robots.class-mismatch",
        `Post robots policy does not match page class: ${rel}`,
        { pageClass: postPageClass, expected: expectedPostRobots, actual: postRobots }
      );
    }

    const nodes = flattenJsonLdNodes(extractJsonLdObjects(html));
    const article = nodes.find((node) => hasSchemaType(node, "Article"));

    if (!article) {
      pushError(issues, "post.jsonld.article.missing", `Post page is missing Article JSON-LD: ${rel}`);
      continue;
    }
    const expectedBody = item.annotationParagraphs?.length ? [article.abstract, ...item.annotationParagraphs].join("\n\n") : undefined;
    if (article.articleBody !== expectedBody) {
      pushError(issues, "post.jsonld.body", "Article text must match the on-site annotation: " + rel);
    }
    const normalizedRole = normalizeContentRole(item?.role);
    const hasPersonAuthor = hasExplicitPersonAuthor(article.author);
    if (normalizedRole === CONTENT_ROLE.AUTHORED && !hasPersonAuthor) {
      pushError(issues, "post.jsonld.author.missing", `Authored post Article JSON-LD is missing explicit Person author: ${rel}`);
    }
    if (normalizedRole !== CONTENT_ROLE.AUTHORED && hasPersonAuthor) {
      pushError(issues, "post.jsonld.author.unexpected", `Non-authored post Article JSON-LD should not claim Person author: ${rel}`);
    }
    for (const [field, sourceField] of [["datePublished", "annotationPublishedAt"], ["dateModified", "annotationModifiedAt"]]) {
      const expected = toIsoTimestamp(item[sourceField]) || undefined;
      if (article[field] !== expected) {
        pushError(issues, "post.jsonld.annotation-date.mismatch", `Annotation date must come from explicit source data: ${rel}`, {field, expected, actual: article[field]});
      }
    }
    if (article.isBasedOn && article.isBasedOn.datePublished !== (item.sourcePublishedAt || item.date || undefined)) {
      pushError(issues, "post.jsonld.source-date.mismatch", `Original publication date must belong to the source work: ${rel}`);
    }
    const requiresPublicSource = !POST_SOURCE_REQUIRED_EXEMPT.has(rel);
    const source = extractSourceUrl(article.isBasedOn) || extractSourceUrl(article.citation);
    if (requiresPublicSource && !source) {
      pushError(issues, "post.jsonld.source.missing", `Post page Article JSON-LD is missing explicit source URL: ${rel}`);
    }

    if (requiresPublicSource && (source !== (item.originalSourceUrl || item.url) ||
        article.isBasedOn?.inLanguage !== (item.sourceLanguage || undefined) ||
        hasExplicitPersonAuthor(article.isBasedOn?.author) !== (normalizedRole === CONTENT_ROLE.AUTHORED))) {
      pushError(issues, "post.jsonld.original", "Source URL, language or author disagrees with the record: " + rel);
    }
    const translation = article.isBasedOn?.workTranslation;
    if (translation?.url !== item.translation?.url || translation?.datePublished !== item.translation?.date ||
        translation?.inLanguage !== item.translation?.language ||
        (translation && !html.includes('href="' + translation.url.replaceAll("&", "&amp;") + '"'))) {
      pushError(issues, "post.translation", "Translation metadata or visible link disagrees with the record: " + rel);
    }
    const sourceAnchorMatch = html.match(
      /<p class="source">\s*<a[^>]*href=["']([^"']+)["'][^>]*>\s*([^<]+?)\s*<\/a>/i
    );
    const sourceAnchorHref = String(sourceAnchorMatch?.[1] || "").trim();
    const sourceAnchorText = String(sourceAnchorMatch?.[2] || "").trim();
    if (requiresPublicSource && sourceAnchorHref.replaceAll("&amp;", "&") !== item.url) {
      pushError(issues, "post.source.link.mismatch", "Visible source link disagrees with the record: " + rel);
    }
    if (requiresPublicSource && (!sourceAnchorMatch || !/^https?:\/\//i.test(sourceAnchorHref) || !sourceAnchorText)) {
      pushError(issues, "post.source.link.missing", `Post page is missing visible source link with absolute URL: ${rel}`);
    }
  }
};

const checkHomeHtmlFirst = async (minimumCards, issues) => {
  const html = await fs.readFile(HOME_INDEX, "utf8");
  if (
    !html.includes(HOME_WORK_SECTION_START) ||
    !html.includes(HOME_WORK_SECTION_END) ||
    !html.includes(HOME_INTERVIEWS_SECTION_START) ||
    !html.includes(HOME_INTERVIEWS_SECTION_END)
  ) {
    pushError(issues, "home.html-first.markers", "Home page is missing SSR section markers.");
    return;
  }

  const start = html.indexOf(HOME_WORK_SECTION_START);
  const end = html.indexOf(HOME_WORK_SECTION_END);
  if (end <= start) {
    pushError(issues, "home.html-first.range", "Home page SSR section marker range is invalid.");
    return;
  }

  const between = html.slice(start + HOME_WORK_SECTION_START.length, end);
  const cardCount = (between.match(/<article class="card\b/g) || []).length;
  if (cardCount < minimumCards) {
    pushError(
      issues,
      "home.html-first.too-few-cards",
      `Home page SSR selected-writing block has too few cards: ${cardCount} (expected >= ${minimumCards}).`
    );
  }

  if (!/href="(?:https?:\/\/|\/posts\/)/i.test(between)) {
    pushError(issues, "home.html-first.links", "Home page SSR cards do not include visible links.");
  }

  const interviewsStart = html.indexOf(HOME_INTERVIEWS_SECTION_START);
  const interviewsEnd = html.indexOf(HOME_INTERVIEWS_SECTION_END);
  if (interviewsEnd <= interviewsStart) {
    pushError(issues, "home.interviews.range", "Home page interviews preview marker range is invalid.");
  } else {
    const interviewsBlock = html.slice(interviewsStart + HOME_INTERVIEWS_SECTION_START.length, interviewsEnd);
    if (!/<article class="interview-preview-card"/i.test(interviewsBlock)) {
      pushError(issues, "home.interviews.empty", "Home page interviews preview is missing SSR cards.");
    }
  }

  if (!/<noscript>[\s\S]*\/posts\//i.test(html)) {
    pushWarn(issues, "home.html-first.noscript", "Home page is missing a noscript hint with link to /posts/.");
  }
};

const checkNoDraftLeakage = async (items, indexableItems, issues) => {
  const draftItems = items.filter((item) => !isPublishedStatus(item?.status));
  if (draftItems.length === 0) return;

  const draftPostPaths = new Set(draftItems.map((item) => `/posts/${expectedPostFilename(item)}`));
  const indexablePostPaths = new Set(indexableItems.map((item) => `/posts/${expectedPostFilename(item)}`));

  const homeHtml = await fs.readFile(HOME_INDEX, "utf8");
  const start = homeHtml.indexOf(HOME_WORK_SECTION_START);
  const end = homeHtml.indexOf(HOME_WORK_SECTION_END);
  if (start >= 0 && end > start) {
    const fragment = homeHtml.slice(start + HOME_WORK_SECTION_START.length, end);
    const postHrefs = [...fragment.matchAll(/href=["'](\/posts\/[^"']+\.html)["']/gi)].map((m) => String(m[1] || "").trim());
    const leakedInHome = postHrefs.filter((href) => href && !indexablePostPaths.has(href));
    if (leakedInHome.length > 0) {
      pushError(
        issues,
        "draft.leak.home-fallback",
        "Home HTML-first card block includes non-indexable post links.",
        leakedInHome.slice(0, 20)
      );
    }
  }

  for (const relative of NO_DRAFT_LEAK_TARGETS) {
    const absPath = path.join(SITE_DIR, relative);
    let content = "";
    try {
      content = await fs.readFile(absPath, "utf8");
    } catch {
      pushError(issues, "draft.leak.target.missing", `Draft-leak check target is missing: ${relative}`);
      continue;
    }

    const hits = [];
    for (const draftPath of draftPostPaths) {
      if (content.includes(draftPath)) {
        hits.push(draftPath);
      }
    }

    if (hits.length > 0) {
      pushError(
        issues,
        "draft.leak.detected",
        `Detected draft post links in public/indexable artifact: ${relative}`,
        hits.slice(0, 20)
      );
    }
  }
};

const checkAssetFingerprinting = async (issues) => {
  const htmlFiles = await listHtmlFiles(SITE_DIR);

  for (const font of ["bricolage-grotesque-v1.ttf", "onest-v1.ttf"]) {
    try {
      const stat = await fs.stat(path.join(SITE_DIR, "assets/fonts", font));
      if (!stat.isFile() || stat.size < 1000) throw new Error("Invalid font asset");
    } catch {
      pushError(issues, "identity.font.missing", `Missing or invalid local font: ${font}`);
    }
  }
  for (const htmlPath of htmlFiles) {
    const html = await fs.readFile(htmlPath, "utf8");
    if (!/<body\b/i.test(html) || /http-equiv=["']refresh["']/i.test(html)) continue;
    const styles = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/gi)].map((match) => match[0]);
    const identity = styles.filter((tag) => /href="\/identity\.[a-f0-9]{10}\.css"/.test(tag));
    if (identity.length !== 1 || styles.at(-1) !== identity[0] || !/<body\b[^>]*class="[^"]*\beditorial-v3\b/.test(html)) {
      pushError(issues, "identity.layout.missing", `Expected one final identity stylesheet and body marker: ${path.relative(SITE_DIR, htmlPath)}`);
    }
    for (const font of ["bricolage-grotesque-v1.ttf", "onest-v1.ttf"]) {
      if (!html.includes(`href="/assets/fonts/${font}"`)) {
        pushError(issues, "identity.font.preload.missing", `Missing font preload in ${path.relative(SITE_DIR, htmlPath)}: ${font}`);
      }
    }
  }

  for (const sourceRaw of FINGERPRINTED_ASSET_SOURCES) {
    const source = toPosixPath(sourceRaw).replace(/^\/+/, "");
    const sourceAbs = path.join(SITE_DIR, source);
    let stat;
    try {
      stat = await fs.stat(sourceAbs);
    } catch {
      pushError(issues, "assets.source.missing", `Missing source asset for fingerprinting: ${source}`);
      continue;
    }
    if (!stat.isFile()) {
      pushError(issues, "assets.source.invalid", `Asset source is not a file: ${source}`);
      continue;
    }

    const dirAbs = path.dirname(sourceAbs);
    const ext = path.extname(source);
    const base = path.basename(source, ext);
    const expectedPattern = new RegExp(`^${escapeRegExp(base)}\\.[a-f0-9]{${FINGERPRINT_HEX_LENGTH}}${escapeRegExp(ext)}$`);
    const siblings = await fs.readdir(dirAbs);
    const fingerprinted = siblings.filter((name) => expectedPattern.test(name));

    if (fingerprinted.length !== 1) {
      pushError(
        issues,
        "assets.fingerprint.count",
        `Expected exactly one fingerprinted variant for ${source}, got ${fingerprinted.length}.`,
        fingerprinted
      );
      continue;
    }

    const currentFingerprinted = fingerprinted[0];
    const hashedPublic = `/${toPosixPath(path.posix.join(path.posix.dirname(source), currentFingerprinted)).replace(/^\.\//, "")}`;
    const sourcePublic = `/${source}`;
    const sourceRefRe = new RegExp(`${escapeRegExp(sourcePublic)}(?:\\?[^"'\\s)]+)?`);
    const hashedRefRe = new RegExp(`${escapeRegExp(hashedPublic)}(?:\\?[^"'\\s)]+)?`);
    const sourceAbsoluteRe = new RegExp(`${escapeRegExp(`${DOMAIN}/${source}`)}(?:\\?[^"'\\s)]+)?`);
    const hashedAbsoluteRe = new RegExp(`${escapeRegExp(`${DOMAIN}${hashedPublic}`)}(?:\\?[^"'\\s)]+)?`);

    let hashedSeen = false;
    for (const htmlPath of htmlFiles) {
      const rel = toPosixPath(path.relative(SITE_DIR, htmlPath));
      const html = await fs.readFile(htmlPath, "utf8");
      if (sourceRefRe.test(html) || sourceAbsoluteRe.test(html)) {
        pushError(
          issues,
          "assets.reference.unfingerprinted",
          `HTML still references unfingerprinted asset path for ${source}.`,
          { file: rel }
        );
      }
      if (hashedRefRe.test(html) || hashedAbsoluteRe.test(html)) {
        hashedSeen = true;
      }
    }

    if (!hashedSeen) {
      pushWarn(
        issues,
        "assets.reference.unused",
        `No HTML references found for fingerprinted asset ${source}.`
      );
    }
  }

  for (const fixedAsset of FIXED_VERSIONED_IMAGE_OUTPUTS) {
    const fixedAbsolute = path.join(SITE_DIR, fixedAsset);
    let stat;
    try {
      stat = await fs.stat(fixedAbsolute);
    } catch {
      pushError(issues, "assets.fixed-image.missing", `Missing fixed image asset: ${fixedAsset}`);
      continue;
    }
    if (!stat.isFile()) {
      pushError(issues, "assets.fixed-image.invalid", `Fixed image asset is not a file: ${fixedAsset}`);
    }
  }

  for (const htmlPath of htmlFiles) {
    const rel = toPosixPath(path.relative(SITE_DIR, htmlPath));
    const html = await fs.readFile(htmlPath, "utf8");
    const versionedRefs = [
      ...html.matchAll(
        /(?:href|src)=["']((?:\/|\.\/|\.\.\/|https:\/\/www\.klishin\.work\/)[^"']+\?[^"']*\bv=[^"']*)["']/gi
      ),
      ...html.matchAll(/content=["'](https:\/\/www\.klishin\.work\/[^"']+\?[^"']*\bv=[^"']*)["']/gi),
    ].map((match) => String(match[1] || "").trim());
    for (const ref of versionedRefs) {
      if (!isAllowedVersionedImageRef(ref)) {
        pushError(issues, "assets.query-version.present", `Found unsupported ?v= asset query in ${rel}.`, { ref });
      }
    }
  }
};

const checkRouteAssetPolicies = async (issues) => {
  const htmlFiles = await listHtmlFiles(SITE_DIR);
  const googleFontRe = /fonts\.(?:googleapis|gstatic)\.com/i;
  const contactScriptRe = /<script\b[^>]*\bsrc=["'][^"']*\/contact\/contact(?:\.[a-f0-9]{10})?\.js["'][^>]*>/i;
  const routePreloadRe = /<link\b(?=[^>]*\brel=["']preload["'])(?=[^>]*\bas=["']style["'])(?=[^>]*\bdata-route-preload\b)[^>]*>/i;
  const lcpPreloadRe = /<link\b(?=[^>]*\brel=["']preload["'])(?=[^>]*\bas=["']image["'])(?=[^>]*\bfetchpriority=["']high["'])(?=[^>]*\bdata-lcp-preload\b)[^>]*>/i;
  const highPriorityPortraitRe =
    /<img\b(?=[^>]*\bsrc=["'][^"']*\/assets\/images\/portrait\.jpeg(?:\?[^"']*)?["'])(?=[^>]*\bfetchpriority=["']high["'])(?=[^>]*\bdecoding=["']async["'])[^>]*>/i;
  const routeStylePages = new Set([
    "index.html",
    "fr/index.html",
    "de/index.html",
    "es/index.html",
    "bio/index.html",
    "bio/fr/index.html",
    "bio/de/index.html",
    "bio/es/index.html",
    "cases/index.html",
    "cases/fr/index.html",
    "cases/de/index.html",
    "cases/es/index.html",
    "contact/index.html",
  ]);
  const portraitLcpPages = new Set([
    "index.html",
    "fr/index.html",
    "de/index.html",
    "es/index.html",
    "bio/index.html",
    "bio/fr/index.html",
    "bio/de/index.html",
    "bio/es/index.html",
  ]);

  for (const htmlPath of htmlFiles) {
    const rel = toPosixPath(path.relative(SITE_DIR, htmlPath));
    const html = await fs.readFile(htmlPath, "utf8");

    if (googleFontRe.test(html)) {
      pushError(issues, "assets.external-font.present", `HTML still references Google Fonts: ${rel}`);
    }

    if (rel !== "contact/index.html" && contactScriptRe.test(html)) {
      pushError(issues, "assets.contact-script.non-contact", `Non-contact page still loads contact JS: ${rel}`);
    }

    if (routeStylePages.has(rel) && !routePreloadRe.test(html)) {
      pushWarn(issues, "assets.route-style.preload.missing", `Route stylesheet preload is missing: ${rel}`);
    }

    if (portraitLcpPages.has(rel)) {
      if (!lcpPreloadRe.test(html)) {
        pushWarn(issues, "assets.lcp-image.preload.missing", `Portrait LCP preload is missing: ${rel}`);
      }
      if (!highPriorityPortraitRe.test(html)) {
        pushWarn(issues, "assets.lcp-image.priority.missing", `Portrait image priority attrs are missing: ${rel}`);
      }
    }
  }
};

const main = async () => {
  const opts = parseArgs(process.argv.slice(2));
  const issues = [];

  const raw = await fs.readFile(DATA_PATH, "utf8");
  const payload = JSON.parse(raw);
  const items = Array.isArray(payload.items) ? payload.items : [];
  const publishedItems = items.filter((item) => isPublishedStatus(item?.status));
  const indexableItems = items.filter((item) => isIndexablePost(item));
  const minimumHomeCards = Math.min(8, Math.max(1, indexableItems.length));

  await checkPosts(items, issues);
  await checkSitemaps(indexableItems, issues);
  await checkStaticEntityDates(issues);
  await checkInterviewSchemaAttribution(issues);
  await checkRss(indexableItems.length, issues);
  await checkSelectedLists(issues);
  await checkProfessionalPages(issues);
  await checkEditorialTopics(issues);
  await checkSearchIndex(issues);
  await checkRobots(issues);
  await checkHtmlSeoSemantics(items, issues);
  await checkHomeHtmlFirst(minimumHomeCards, issues);
  await checkNoDraftLeakage(items, indexableItems, issues);
  await checkAssetFingerprinting(issues);
  await checkRouteAssetPolicies(issues);

  const errors = issues.filter((x) => x.severity === "error");
  const warns = issues.filter((x) => x.severity === "warn");
  const report = {
    generated_at: new Date().toISOString(),
    checks: {
      posts: true,
      sitemaps: true,
      rss: true,
      search_index: true,
      robots: true,
      html_seo: true,
      static_entity_dates: true,
      interview_schema_attribution: true,
      home_html_first: true,
      draft_leakage: true,
      asset_fingerprints: true,
      route_asset_policies: true,
      social_preview: true,
    },
    totals: {
      items: items.length,
      published_items: publishedItems.length,
      indexable_items: indexableItems.length,
      errors: errors.length,
      warnings: warns.length,
      issues: issues.length,
    },
    issues,
  };

  if (opts.writeReport) {
    await fs.writeFile(REPORT_PATH, JSON.stringify(report, null, 2) + "\n", "utf8");
  }

  if (issues.length === 0) {
    console.log("QA passed: generated posts/sitemap/rss/robots and HTML-first home fallback are consistent and canonical.");
    return;
  }

  console.log(JSON.stringify(report, null, 2));

  if (opts.failOnError && errors.length > 0) {
    process.exit(1);
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
