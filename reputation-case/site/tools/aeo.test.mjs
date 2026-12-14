import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inspectPage, revisePage } from "./page-revisions.mjs";
import { checkFacts } from "./qa-localized-facts.mjs";
import { runChecks, validateResult } from "./check-public-endpoints.mjs";
import { PRACTICE_KEYS, SITE_LANGUAGES, sectionUrl } from "./site-languages.mjs";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const first = "2026-01-02T03:04:05.000Z";
const later = "2026-01-04T03:04:05.000Z";
const sample = '<script type="application/ld+json">' + JSON.stringify({
  "@graph": [
    { "@type": "Person", name: "Ilia Klishin" },
    { "@type": "WebPage", name: "Archive note" },
    { "@type": "Article", datePublished: "2008-07-14", isBasedOn: { datePublished: "2008-07-10" } },
  ],
}) + '</script><header>Nav</header><main><p>Summary</p><a href="/news/">Link</a></main>';

test("dates survive rebuilds and cosmetic changes, not material changes", () => {
  const page = revisePage(sample, null, first);
  assert.deepEqual(revisePage(page.html, page.revision, later), page);
  const cosmetic = page.html.replace("Nav", "New nav").replace("<p>", '<p class="wide">');
  assert.deepEqual(revisePage(cosmetic, page.revision, later).revision, page.revision);
  for (const edit of [["Summary", "Update"], ["/news/", "/bio/"], ["Archive note", "New title"]]) {
    const changed = page.html.replace(...edit);
    const result = revisePage(changed, page.revision, later);
    assert.equal(result.revision.modified, later);
    assert.equal(inspectPage(result.html).page.dateModified, later);
    assert.deepEqual(inspectPage(result.html).payload["@graph"][2], inspectPage(sample).payload["@graph"][2]);
    assert.throws(() => revisePage(changed, page.revision, first), /newer/);
  }
});

test("global Person edits date the profile, not every archive note", () => {
  for (const type of ["WebPage", "ProfilePage"]) {
    const original = sample.replace("WebPage", type);
    const before = inspectPage(original);
    const after = inspectPage(original.replace("Ilia Klishin", "Updated person"));
    assert.equal(before.digest === after.digest, type === "WebPage");
  }
});

test("fact checks reject drift in individual translations", () => {
  for (const [section, lang, old, updated] of [
    ["home", "de", "knapp 100", "knapp 200"],
    ["projects", "zh", "二十至三十", "四十至五十"],
    ["projects", "ja", "1,000", "2,000"],
    ["projects", "ru", "тысячи", "сотни"],
    ["bio", "ar", "2019", "2020"],
    ["bio", "en", "250", "350"],
    ["research", "fr", "VPN", "WWW"],
  ]) {
    const html = read(sectionUrl(section, lang).slice(1) + "index.html");
    const person = inspectPage(html).payload["@graph"].find(x => x["@type"] === "Person");
    assert.deepEqual(checkFacts(section, lang, html, person), []);
    assert.ok(checkFacts(section, lang, html.replaceAll(old, updated), person).length, section + "/" + lang);
  }
});

const domain = "https://www.klishin.work";
test("status 200 cannot hide wrong language, challenge, noindex or redirect", () => {
  const pathName = "/research/ar/";
  const url = domain + pathName;
  const sample = '<html lang="ar"><link rel="canonical" href="' + url + '">';
  const check = (bodySample, finalUrl = url, robots = "") => {
    const final = { url: finalUrl, status: 200 };
    return validateResult({ scheme: "https", pathName, uaId: "claude_searchbot",
      result: { hops: [final], final, bodySample, robots } }).ok;
  };
  assert.ok(check(sample));
  assert.ok(!check(sample.replace('"ar"', '"en"')));
  assert.ok(!check(sample, domain + "/"));
  assert.ok(!check(sample + "Just a moment"));
  assert.ok(!check(sample, url, "noindex"));
  assert.ok(!check(sample.replace(pathName, "/research/")));
});

test("each professional route is monitored in every locale, using rendered local files", async t => {
  const paths = SITE_LANGUAGES.flatMap(lang =>
    ["home", "bio", ...PRACTICE_KEYS, "contact"].map(key => sectionUrl(key, lang)));
  const pages = new Map(paths.map(path => [path, read(path.slice(1) + "index.html")]));
  t.mock.method(globalThis, "fetch", async url => {
    const { protocol, pathname } = new URL(url);
    if (protocol === "http:") return Response.redirect(domain + pathname, 301);
    // Non-professional legacy endpoints are covered by the live monitor.
    return new Response(pages.get(pathname) || "OK");
  });
  const results = await runChecks(domain);
  assert.deepEqual(results.filter(item => !item.ok).slice(0, 3), []);
  const keys = new Set(results.map(r => r.key));
  assert.equal(keys.size, results.length);
  for (const path of paths) {
    for (const agent of ["oai_searchbot", "googlebot", "claude_searchbot", "claude_user",
      "perplexity_bot", "chatgpt_user", "perplexity_user"]) {
      assert.ok(keys.has("https:" + path + ":" + agent), path + " " + agent);
    }
  }
  assert.ok(keys.has("https:/:claude_bot"));
});
