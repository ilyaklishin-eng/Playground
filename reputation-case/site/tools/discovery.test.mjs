import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SITE_LANGUAGES, PRACTICE_KEYS, sectionUrl } from "./site-languages.mjs";
import { PROFESSIONAL_PAGES } from "./professional-pages.mjs";
import { inspectPage } from "./page-revisions.mjs";
import { changedUrls, host, notify, proofKey, sitemapRevisions } from "./indexnow.mjs";
import { bingReport, createJournal, googleReport, scoreJournal } from "./aeo-visibility.mjs";

const origin = "https://" + host;
const person = origin + "/#person";
const read = path => readFileSync(new URL(".." + path + "index.html", import.meta.url), "utf8");

test("IndexNow compares actual revisions, including removals and excluding unchanged pages", () => {
  const pages = sitemapRevisions();
  assert.ok(pages.has(origin + "/"));
  assert.ok(!pages.has(origin + "/search/"));
  const edited = new Map(pages);
  edited.delete(origin + "/");
  edited.set(origin + "/bio/", "changed");
  edited.set(origin + "/new/", "added");
  assert.deepEqual(changedUrls(pages, edited), [origin + "/", origin + "/bio/", origin + "/new/"]);
  assert.deepEqual(changedUrls(pages, pages), []);
  assert.throws(() => proofKey("../bad-key"));
  assert.ok(proofKey(""));
});

test("no submission without an exact live proof; handle stale CDN, 202, 200 and rejection", async () => {
  const urls = [origin + "/bio/"];
  const immediate = async () => {};
  const never = () => assert.fail("unexpected request");
  await notify([], never);
  await assert.rejects(notify(["https://example.com/"], never), /Unexpected URL/);
  await assert.rejects(notify(urls, async (_, options) => {
    assert.equal(options.method, undefined);
    return new Response("wrong key");
  }, immediate), /proof not served/);
  for (const status of [202, 200, 403]) {
    let count = 0;
    const run = notify(urls, async (url, opts) => {
      count++;
      if (count === 1) return new Response("not yet", { status: 404 });
      if (count === 2) {
        assert.equal(url, origin + "/" + proofKey() + ".txt");
        return new Response(proofKey() + "\n");
      }
      assert.equal(url, "https://api.indexnow.org/indexnow");
      assert.equal(opts.method, "POST");
      assert.deepEqual(JSON.parse(opts.body), { host, key: proofKey(), keyLocation: origin + "/" + proofKey() + ".txt", urlList: urls });
      return new Response("", { status });
    }, immediate);
    if (status === 403) await assert.rejects(run, /403/);
    else assert.match(await run, status === 202 ? /pending/ : /HTTP 200/);
    assert.equal(count, 3);
  }
});

test("home bylines, press mentions, bios and current vs former roles in every language", () => {
  for (const lang of SITE_LANGUAGES) {
    const { page: home, payload } = inspectPage(read(sectionUrl("home", lang)));
    const who = payload["@graph"].find(n => n["@id"] === person);
    assert.equal(who.identifier.value, "Q21640264");
    assert.equal(new Set(who.sameAs).size, who.sameAs.length);
    assert.ok(who.sameAs.includes("https://globalvoices.org/author/ilya-klishin/"));
    assert.ok(!who.sameAs.some(url => url.includes("/articles?author=")));
    assert.deepEqual(who.affiliation.filter(o => o.endDate).map(o => o.endDate), ["2016", "2019"]);
    assert.equal(home.citation.length, 6);
    for (const work of home.citation) {
      assert.equal(work["@id"], work.url);
      if (["The Guardian", "The Atlantic", "Bloomberg"].includes(work.publisher.name)) {
        assert.equal(work.mentions["@id"], person);
        assert.equal(work.author, undefined);
      } else assert.equal(work.author["@id"], person);
    }
    assert.equal(home.citation.filter(c => c.author).length, 3);
    const { page: bio } = inspectPage(read(sectionUrl("bio", lang)));
    assert.equal(bio.mainEntity["@id"], person);
    assert.ok(bio.mentions.some(m => m["@id"] === origin + sectionUrl("consulting", lang) + "#service-project-review"));
    assert.ok(!JSON.stringify(who).includes("Greenpeace"));
  }
});

test("localized services, section links and editions are backed by actual pages", () => {
  for (const lang of SITE_LANGUAGES) {
    let services = 0;
    for (const key of PRACTICE_KEYS) {
      const html = read(sectionUrl(key, lang));
      const { page } = inspectPage(html);
      const original = PROFESSIONAL_PAGES.get(key + "/index.html");
      for (const [i, part] of page.hasPart.entries()) {
        const { links, service } = original.sections[i];
        if (service) {
          services++;
          assert.equal(part.mainEntity.provider["@id"], person);
          assert.notEqual(part.mainEntity.serviceType, part.name);
          assert.equal(part.mainEntity.name, part.mainEntity.serviceType);
          for (const target of part.mainEntity.subjectOf || []) {
            assert.ok(html.includes('href="' + target.url.slice(origin.length) + '"'));
          }
        }
        if (key === "research" && part.url.endsWith("#ai")) {
          for (const work of part.citation) {
            assert.equal(work.author["@id"], person);
            const original = work.translationOfWork || work;
            const translated = work.workTranslation || work;
            assert.equal(original.inLanguage, "ru");
            assert.equal(translated.inLanguage, "en");
            assert.notEqual(original.url, translated.url);
          }
        }
        if (lang === "en") continue;
        const segment = html.split('<section id="' + original.sections[i].id + '">')[1].split("</section>")[0];
        for (const [, href] of links.filter(([, href]) => href.startsWith("/"))) {
          const [path, anchor] = href.split("#");
          const route = path.split("/")[1];
          const localized = key === "research" ? path : sectionUrl(route, lang);
          const fragment = route === "bio" ? (read(localized).includes('id="profile"') ? "profile" : "") : anchor;
          if (fragment) assert.ok(read(localized).includes('id="' + fragment + '"'));
          const link = localized + (fragment ? "#" + fragment : "");
          assert.ok(segment.includes('href="' + link + '"'), part.url + " missing " + link);
          if (key === "research") assert.match(segment, / \(EN\)<\/a>/);
        }
      }
    }
    assert.equal(services, 4);
  }
});

test("research separates bylines, acknowledgements and third-party citations in every language", () => {
  for (const lang of SITE_LANGUAGES) {
    const { page } = inspectPage(read(sectionUrl("research", lang)));
    const works = id => page.hasPart.find(p => p.url.endsWith("#" + id)).citation;
    const [study] = works("fieldwork");
    assert.equal(study["@type"], "ScholarlyArticle");
    assert.equal(study.mentions["@id"], person);
    assert.equal(study.author, undefined);
    const sources = works("citations");
    for (const name of ["RAND", "Cambridge University Press", "Brown University"]) {
      const source = sources.find(work => work.publisher.name === name);
      assert.equal(source.author, undefined);
      assert.equal(source.citation.author["@id"], person);
    }
    const articles = works("origins");
    assert.ok(articles.every(article => article.author["@id"] === person));
    assert.ok(articles.some(article => article.translationOfWork?.inLanguage === "ru" && article.inLanguage === "en"));
  }
});

test("published translations retain reciprocal links to their original editions and notes", () => {
  const { items } = JSON.parse(readFileSync(new URL("../data/public-digests.json", import.meta.url), "utf8"));
  for (const [sourceId, translatedId] of [["en-009", "en-018"], ["en-123", "en-135"]]) {
    const original = items.find(row => row.id === sourceId);
    const translated = items.find(row => row.id === translatedId);
    assert.equal(original.translation.noteId, translated.id);
    assert.equal(original.translation.url, translated.source_url);
    assert.equal(translated.translationOfId, original.id);
    assert.equal(translated.originalEdition.url, original.source_url);
    assert.equal(translated.originalEdition.noteUrl, original.post_url);
  }
});

test("localized press references distinguish the card language from the source language", () => {
  const { items } = JSON.parse(readFileSync(new URL("../data/public-interviews.json", import.meta.url), "utf8"));
  for (const [domain, language] of [["ara.cat", "ca"], ["groene.nl", "nl"]]) {
    const cards = items.filter(row => new URL(row.url).hostname.replace(/^www\./, "") === domain);
    assert.deepEqual(cards.map(card => card.locale).sort(), ["de", "en", "es", "fr"]);
    assert.ok(cards.every(card => card.role === "quoted" && card.languageCode === language));
  }
});

test("an empty journal is not a negative result; no prompt leakage or pooled discovery scores", () => {
  const journal = createJournal();
  assert.equal(journal.observations.length, SITE_LANGUAGES.length * 8);
  assert.deepEqual(scoreJournal(journal).groups, {});
  for (const row of journal.observations.filter(q => q.mode === "discovery")) {
    assert.doesNotMatch(row.prompt, /klishin|kliszin|klišinas|klischin|клишин|клішин|クリシン|克利申|클리신|كليشين|volna|KF Agency/i);
  }
  Object.assign(journal, { engine: "test", model: "fixture", market: "LT", date: "2026-12-01" });
  Object.assign(journal.observations[0], { mentioned: true, recommended: false, citedUrls: [origin], errors: [] });
  Object.assign(journal.observations[4], { mentioned: false, recommended: false, citedUrls: [], errors: [] });
  const result = scoreJournal(journal);
  assert.equal(result.groups.named.siteCited, 1);
  assert.equal(result.groups.discovery.mentioned, 0);
  assert.equal(result.reviewed, 2);
  journal.observations[4].recommended = true;
  assert.throws(() => scoreJournal(journal));
});

test("private analytics: Google generative impressions and clicks are not Bing citations", async () => {
  const start = "2026-11-01", end = "2026-11-30";
  const report = await googleReport(start, end, "mock", async (url, options) => {
    assert.ok(url.startsWith("https://www.googleapis.com/"));
    const query = JSON.parse(options.body);
    assert.equal(query.scope, "generativeAi");
    assert.deepEqual(query.dimensions, ["page"]);
    assert.equal(query.type, "web");
    return Response.json({ rows: [{ keys: [origin + "/consulting/fr/"], impressions: 12, clicks: 1 }] });
  });
  assert.equal(report.pages[0].pageLanguage, "fr");
  assert.equal(report.pages[0].citations, undefined);
  const bing = bingReport({ startDate: start, endDate: end, pages: [{ url: origin + "/posts/de-145-example.html", citations: 1 }] });
  assert.equal(bing.pages[0].pageLanguage, "de");
  assert.equal(bing.pages[0].impressions, undefined);
  await assert.rejects(googleReport(start, end, "mock", async () => new Response("", { status: 403 })), /403/);
});
