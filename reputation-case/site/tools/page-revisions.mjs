import { createHash } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const ledger = new URL("./page-revisions.json", import.meta.url);
const script = /<script type="application\/ld\+json">(\s*)([\s\S]*?)(\s*)<\/script>/i;
const pageTypes = new Set(["WebPage", "ProfilePage", "CollectionPage", "ContactPage"]);

export async function readRevisions() {
  // A missing ledger is a checkout error, not a reason to redate the entire site.
  const records = JSON.parse(await readFile(ledger, "utf8"));
  for (const [file, { digest, modified }] of Object.entries(records)) {
    if (!/^[a-f0-9]{64}$/.test(digest) || new Date(modified).toISOString() !== modified) {
      throw new Error("Invalid page revision: " + file);
    }
  }
  return records;
}

export function inspectPage(html) {
  const match = html.match(script);
  const payload = JSON.parse(match?.[2] || "{}");
  const nodes = payload["@graph"] || [];
  const page = nodes.find(node => pageTypes.has(node["@type"]));
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  if (!page || !main) throw new Error("Missing page JSON-LD or main content");

  // A new stylesheet, common navigation or site-wide author bio is not a new
  // revision of each article. Only count the Person itself on profile pages.
  const material = nodes.filter(node =>
    node === page || ["Article", "ItemList"].includes(node["@type"]) ||
    (page["@type"] === "ProfilePage" && node["@type"] === "Person")
  ).map(node => node === page ? { ...node, dateModified: undefined } : node);
  const body = main.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
  const text = body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const links = Array.from(body.matchAll(/\b(href|src|alt)=["']([^"']*)["']/gi), m =>
    [m[1], m[2].replace(/\?v=[a-f0-9]{10}$/, "")]);
  const digest = createHash("sha256").update(JSON.stringify([text, links, material])).digest("hex");
  return { digest, page, payload };
}

export function revisePage(html, previous, timestamp) {
  const { digest, page, payload } = inspectPage(html);
  const modified = digest === previous?.digest ? previous.modified : timestamp;
  if (previous && digest !== previous.digest && modified <= previous.modified) {
    throw new Error("Changed content requires a newer SITE_BUILD_TIMESTAMP");
  }
  page.dateModified = modified;
  const updated = html.replace(script, (_, before, raw, after) => {
    const json = JSON.stringify(payload, null, raw.includes("\n") ? 2 : 0).replaceAll("<", "\\u003c");
    return '<script type="application/ld+json">' + before + json + after + "</script>";
  });
  return { html: updated, revision: { digest, modified } };
}

export async function syncPageRevisions(siteDir, files, production) {
  const previous = await readRevisions();
  const timestamp = new Date(process.env.SITE_BUILD_TIMESTAMP || Date.now()).toISOString();
  const records = {};
  for (const file of [...new Set(files)].sort()) {
    const target = path.join(siteDir, file);
    try {
      const html = await readFile(target, "utf8");
      const result = revisePage(html, previous[file], timestamp);
      if (result.html !== html) await writeFile(target, result.html, "utf8");
      records[file] = result.revision;
    } catch (error) {
      throw new Error(file + ": " + error.message, { cause: error });
    }
  }
  if (production && JSON.stringify(records) !== JSON.stringify(previous)) {
    const temp = new URL("./page-revisions." + process.pid + ".tmp", import.meta.url);
    await writeFile(temp, JSON.stringify(records, null, 2) + "\n", "utf8");
    await rename(temp, ledger);
  }
  return records;
}
