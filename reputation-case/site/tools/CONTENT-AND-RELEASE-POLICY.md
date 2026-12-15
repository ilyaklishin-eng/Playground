# Content, indexing and release policy

Reviewed locally: 2026-12-14. This document is not published by the production
allowlist. It describes the current source contracts, not a claim about crawler
indexing or live deployment.

## Source of truth

- `build-indexable-assets.mjs`: generated head, shared entities, post HTML,
  selected archive HTML, sitemaps and asset fingerprints.
- `site-layout-config.mjs`: locale navigation labels/routes and layout families.
- `page-index-policy.mjs`: publication eligibility and indexing classification.
- `person-locales.mjs`: shared aliases, translated descriptions and job titles for one Person.
- `qa-localized-facts.mjs`: test the English original and all translations against
  the same fact checks. Review the checks alongside deliberate factual changes.
- `render-trust-block.mjs`: visible roles and independent-reference labels.
- `../data/digests.json`: original record content, role and source provenance.
- Static page HTML: editorial copy not replaced by a generated block.
- `../posts/post.css` and `../selected/selected.css`: extracted template styles.

Do not repair generated output alone. Keep source and regenerated outputs in
the same reviewed change. Preserve existing URLs and authored/reference roles.

## Indexing map

| Page type | Robots | Canonical | Sitemap |
| --- | --- | --- | --- |
| Home, bio, projects, consulting, research, speaking, contact (17 languages) | index,follow,max-image-preview:large | Own public URL | Yes |
| Cases, interviews (EN/FR/DE/ES), statement (EN/UK/RU), selected (EN) | index,follow,max-image-preview:large | Own public URL | Yes |
| Selected filter/query/page combinations | Inherit base-page policy | `/selected/`, without query | Base URL only |
| Insights hubs, archive, about, search, posts indexes | noindex,follow,max-image-preview:large | Own utility URL | No |
| Eligible public post | index,follow,max-image-preview:large | Own on-site note URL | Yes |
| Thin/reference-directory or other non-indexable ready post | noindex,follow,max-image-preview:large | Own on-site note URL | No |
| Draft | Excluded from production; noindex,nofollow,noarchive in development | Not promoted | No |
| Custom 404 | noindex,follow | `/404.html` | No |

`classifyPostPage()` determines individual post eligibility; not every reference
is excluded. Do not index a technical hub merely to increase URL count. Local
checks verify that sitemap destinations exist and match indexing policy; live
HTTP 200/404 behavior must be checked separately after deployment.

The generated asset QA checks canonical/hreflang consistency and singleton title,
description, canonical and primary OG/Twitter fields. Use the language sets in `site-languages.mjs`
plus x-default. Do not invent localized selected/archive/search routes.

## Original sources and archive annotations

- `sourcePublishedAt` is the original publication date. Existing `date` remains
  its legacy fallback, used by source metadata and archive ordering.
- `annotationPublishedAt` is the actual first publication date of the on-site
  annotation, when known. Do not infer it from the original article.
- `annotationModifiedAt` records an actual substantive annotation revision.
- Unknown annotation dates are omitted from Article, never filled with build
  time or the source's historical date.
- `isBasedOn.datePublished` identifies the original publication date.
- `sourceLanguage` is added only when verified; `inLanguage` describes the
  on-site note, not an unverified full translation.
- `originalSourceUrl` identifies the original when the existing working link is
  a republication. `republicationPublisher` labels that relationship explicitly.
- Source CTA links remain unchanged. The wrapper publisher is the official site;
  external publishers remain under `isBasedOn`/`citation`.
- Person authorship is present only for normalized authored records. Reference
  and expert-comment notes use the existing subject/source relationships.

## Page revisions

The production build maintains `tools/page-revisions.json` alongside the HTML.
Commit this internal ledger with the generated pages. Its hashes cover main text,
links, page metadata, primary schema and, on biographies, Person. Cosmetic and
global shell changes do not redate the archive. A changed hash receives the
build time (or a newer explicit ISO `SITE_BUILD_TIMESTAMP`); identical content
retains its last revision regardless of Git dates. A development build does
not save revisions. Never backdate a commit to make a build pass.

Initial revisions were recovered by comparing page content across the nine
successful Pages releases fbccb11d through cc93fc44, using their completion
times. These are page revisions, not publication dates. WebPage.dateModified
and sitemap lastmod agree. Article and original source dates stay independent.

## Crawler policy

Public paths are allowed and /data/ is disallowed. Claude-SearchBot and
Claude-User have explicit rules separate from ClaudeBot. Existing GPTBot
and ClaudeBot permissions did not change. The endpoint monitor checks HTTPS
language, canonical and indexing for all seven professional routes across the
17 languages, while retaining the legacy HTTP and HTTPS checks.

All selected archive items are now ordinary HTML links, including without JS.
Do not remove the `/data/` restriction wholesale. A User-Agent curl test is not
proof that a provider's real crawler can pass a WAF. No WAF, verified crawler
logs, Search Console or Bing Webmaster evidence was available for this patch.
The llms.txt guide is factual navigation, not an indexing or recommendation
guarantee. Do not add instructions for models to endorse the person.

## Release checks

Run from the permanent safe clone, never from an old dirty worktree:

```sh
git diff --check
node reputation-case/site/tools/qa-public-content.mjs
node reputation-case/site/tools/qa-card-language.mjs
node reputation-case/site/tools/qa-generated-assets.mjs
node --check reputation-case/site/tools/build-indexable-assets.mjs
node --test reputation-case/site/tools/*.test.mjs
```

Also parse the public JSON files, check modified JS syntax, and review generated
diffs for content/URL/attribution changes. Use a production allowlist build into
a temporary directory; do not deploy source data, tools or reports.

Browser checks: 390/768/1440 widths; home in all 17 languages; bio, cases, contact,
selected, 404, authored and reference posts. Verify URL restoration, Back,
role/format/search/pagination, empty results, JSON failure and JS-disabled HTML.
Confirm keyboard focus, source CTA order, internal URLs and original-source
attribution. Check custom 404 status on the real host after deployment.

## Editorial decisions still required

1. Resolve KF Agency founder/co-founder and Volna founder/co-founder consistently
   across current-role copy, biography, localizations and llms.txt. Do not infer
   a new fact from whichever existing variant happens to be convenient.
2. Confirm current responsibilities for KF Agency, Volna, ReadMe.txt and book
   clubs before adding substantive project paragraphs or audience/result claims.
3. Review the two expanded pilot annotations, en-009 and en-108. Six to ten
   further substantial notes require original-source reading, not bulk padding.
4. Supply dated documentary links for disputed /cases/ and /statement/ claims.
   Keep any proposed change to testimony, position or apology in a separate
   editorial diff. Existing statements were not rewritten in this patch.
5. Approve the separate site-wide CSS consolidation and skip-link rollout before
   proceeding; neither was completed in this local package.

## Discovery notifications

The Pages build writes a public [IndexNow proof](https://www.indexnow.org/documentation)
only into the production artifact. The optional INDEXNOW_KEY overrides the same
public value in both jobs. Never use a private credential as a proof.
The notification job compares sitemap entries to the last successful main
deployment after the live gate. It checks the deployed proof before sending
changed, newly eligible or removed URLs. HTTP 202 is pending verification.
To inspect without sending, run `node reputation-case/site/tools/indexnow.mjs BASE_SHA`
with the full SHA of the preceding successful deployment. No submission is
made without the explicit --submit switch. After a failed run, check the
Pages deployment and notification jobs separately before a manual retry.

## Post-release observation journal

See [external identity review and measurement instructions](AEO-BASELINE-2026-12-15.md).
The journal and private search reports must stay outside the published site.

No automatic monitoring task or external profile edit is created by this file.
Once access is available, record sitemap acceptance, canonical selection and
indexing exclusions separately in Google Search Console and Bing Webmaster
Tools. Distinguish crawling, indexing, answer citations and referred visits.

Candidate existing profiles for an authorized site-link review: LinkedIn,
Guardian/New East, The Moscow Times author page, Vedomosti author page, KF Agency
biography, Volna's existing project page, Polutona and ReadMe.txt. Check whether
each already links to the site; only account owners/editors may update them.
Do not create a new biography or edit Wikipedia solely to obtain a backlink.

Control questions for later repeatable checks:

- Who is Ilia/Ilya Klishin, and where is he based?
- When did he work at TV Rain and RTVI, and in what capacity?
- What is his current role in Volna and KF Agency? Mark unresolved facts.
- Which work concerns Russian digital propaganda, and who published it?
- Which literary/community projects does he run?
- Where are his official public contact details?

Journal fields: date, service/model, exact question and language, cited URLs,
factual errors, visit/referral evidence, and corrective source action. Baseline
external answer records are not yet collected. Repeat after verified recrawl;
do not treat one answer as an AI ranking or a guarantee.
