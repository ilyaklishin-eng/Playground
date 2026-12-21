import { PROFESSIONAL_PAGES, PROJECT_SOURCES, SCHOOL_ACCOUNT, SOURCES } from "./professional-pages.mjs";
import { serviceName } from "./service-names.mjs";
import { PRACTICE_KEYS, PRIMARY_LANGUAGES, sectionUrl } from "./site-languages.mjs";
import { renderReaderHeader, renderReaderFooter } from "./site-layout-config.mjs";
import fr from "./locales/fr.mjs";
import de from "./locales/de.mjs";
import es from "./locales/es.mjs";
import lt from "./locales/lt.mjs";
import pl from "./locales/pl.mjs";
import uk from "./locales/uk.mjs";
import it from "./locales/it.mjs";
import pt from "./locales/pt.mjs";
import ru from "./locales/ru.mjs";
import nl from "./locales/nl.mjs";
import sv from "./locales/sv.mjs";
import fi from "./locales/fi.mjs";
import ar from "./locales/ar.mjs";
import ja from "./locales/ja.mjs";
import zh from "./locales/zh.mjs";
import ko from "./locales/ko.mjs";

export const localCopy = { fr, de, es, lt, pl, uk, it, pt, ru, nl, sv, fi, ar, ja, zh, ko };

const bySection = {
  ai: ["en-154", "en-156"],
  archives: ["en-155", "en-138"],
  audiences: ["en-157", "en-032"],
};

export const proofGroups = {
  projects: [
    ["greenpeace","Greenpeace","greenpeace.svg"],
    ["gwu","George Washington University","gwu.svg"],
    ["sse","Stockholm School of Economics","sse.svg"],
  ],
  writing: [
    ["carnegie","Carnegie","carnegie.svg","https://carnegieendowment.org/russia-eurasia/politika/2026/10/russia-AI-political-influence"],
    ["kennan","Kennan Institute","kennan.png","https://www.kennaninstitute.org/articles/vanishing-archives"],
    ["cepa","CEPA","cepa.svg","https://cepa.org/article/the-firewall-of-the-russian-popular-mind/"],
  ],
  editorial: [
    ["volna","Volna","volna.png","https://linktr.ee/volnamedia"],
    ["rain","TV Rain","rain.svg"],
    ["rtvi","RTVI","rtvi.png"],
  ],
  references: [
    ["guardian","The Guardian","guardian.svg","https://www.theguardian.com/world/2015/jun/08/30-under-30-moscows-young-power-list"],
    ["bloomberg","Bloomberg","bloomberg.svg","https://www.bloomberg.com/news/articles/2021-03-10/russia-takes-aim-at-twitter-over-content-in-unprecedented-crackdown"],
    ["atlantic","The Atlantic","atlantic-wordmark.svg","https://www.theatlantic.com/international/archive/2015/04/how-the-media-became-putins-most-powerful-weapon/391062/"],
  ],
};

function proof(copy, bio, esc) {
  return Object.entries(proofGroups).map(([key, logos]) => {
    const rows = logos.map(([id, name, file, link]) => {
      const src = "/assets/logos/" + file;
      const href = link || (key === "projects" ? "/bio/#collaborations" : bio);
      let art = `<img src="${src}" alt="${esc(name)}" />`;
      if (id === "volna") art = `<span class="proof-volna-art">${art}</span>`;
      if (id === "rain") art = `<img src="${src}" alt="" /><span>TV Rain</span>`;
      const note = name + (href.startsWith("/bio/#") ? " (EN)" : "");
      return `<li><a href="${esc(href)}" class="proof-logo proof-${id}" data-note="${esc(note)}">${art}</a></li>`;
    });
    return `<section class="proof-group"><h2>${esc(key === "editorial" ? copy.roles : copy[key])}</h2>
          <ul class="proof-logos proof-logos-${key}">${rows.join("\n          ")}</ul></section>`;
  }).join("\n        ");
}

function authoredEdition(items, id, lang, copy) {
  const item = items.find(row => row.id === id);
  if (!item || item.role !== "authored") throw new Error("Missing authored article: " + id);
  const edition = lang !== "ru" && item.translation;
  const href = edition ? edition.url : (item.originalSourceUrl || item.url);
  const language = edition ? edition.language : item.sourceLanguage;
  const date = edition ? edition.date : item.date;
  return [copy.readings[id], href, item.source + " · " + date.slice(0, 4) + " · " + language.toUpperCase()];
}

// Translations ship separately. Retain the source and service for sections still in those editions.
export function localizedSections(key, lang) {
  const { sections } = PROFESSIONAL_PAGES.get(key + "/index.html");
  const translated = localCopy[lang][key + "Page"].sections;
  if (Object.keys(translated).length !== sections.length ||
      sections.some(({ id }) => !translated[id]?.heading || !translated[id]?.text)) {
    throw new Error(`Incomplete translation: ${key}/${lang}`);
  }
  return sections;
}

// The topic archives are English-only. Translate the link label, not the destination.
const topicLabels = {
  fr: ["Propagande numérique russe", "Médias indépendants en Russie", "Médias russophones en exil"],
  de: ["Russische Digitalpropaganda", "Unabhängige Medien in Russland", "Russischsprachige Medien im Exil"],
  es: ["Propaganda digital rusa", "Medios independientes en Rusia", "Medios en lengua rusa en el exilio"],
  lt: ["Rusijos skaitmeninė propaganda", "Nepriklausoma žiniasklaida Rusijoje", "Žiniasklaida rusų kalba emigracijoje"],
  pl: ["Rosyjska propaganda cyfrowa", "Niezależne media w Rosji", "Media rosyjskojęzyczne na emigracji"],
  uk: ["Російська цифрова пропаганда", "Незалежні медіа в Росії", "Російськомовні медіа в еміграції"],
  it: ["Propaganda digitale russa", "Media indipendenti in Russia", "Media in lingua russa in esilio"],
  pt: ["Propaganda digital russa", "Meios independentes na Rússia", "Meios de língua russa no exílio"],
  ru: ["Российская цифровая пропаганда", "Независимые медиа в России", "Русскоязычные медиа в эмиграции"],
  nl: ["Russische digitale propaganda", "Onafhankelijke media in Rusland", "Russischtalige media in ballingschap"],
  sv: ["Rysk digital propaganda", "Oberoende medier i Ryssland", "Ryskspråkiga medier i exil"],
  fi: ["Venäjän digitaalinen propaganda", "Riippumattomat tiedotusvälineet Venäjällä", "Venäjänkieliset tiedotusvälineet maanpaossa"],
  ar: ["الدعاية الرقمية الروسية", "الإعلام المستقل في روسيا", "وسائل الإعلام الناطقة بالروسية في المنفى"],
  ja: ["ロシアのデジタルプロパガンダ", "ロシアの独立系メディア", "国外に拠点を移したロシア語メディア"],
  zh: ["俄羅斯的數位宣傳", "俄羅斯的獨立媒體", "流亡海外的俄語媒體"],
  ko: ["러시아의 디지털 선전", "러시아의 독립 언론", "망명 러시아어 언론"],
};

function topicLink(href, lang) {
  const index = ["/russian-digital-propaganda/", "/independent-media/", "/exile-media/"].indexOf(href);
  const label = topicLabels[lang]?.[index];
  if (!label) throw new Error("Missing topic link: " + lang + href);
  return [label + " (EN)", href];
}

const sourceNames = new Map([
  ...PROJECT_SOURCES,
  [SCHOOL_ACCOUNT, "Teen Media Lab · LinkedIn"],
  [SOURCES.early, "Vedomosti (2012, RU)"],
  [SOURCES.west, "The Moscow Times (2014, EN)"],
  [SOURCES.firstVolna, "The Fix (2022)"],
  [SOURCES.accelerator, "Univer:Media · НЭН"],
  [SOURCES.prague, "Boris Nemtsov Summer School (2018)"],
  [SOURCES.helsinki, "Parallel Societies (2024) · University of Helsinki"],
  [SOURCES.school, "Teen Media Lab · RADIO•R"],
  [SOURCES.students, "SINIČKA · Volna"],
  [SOURCES.rand, "RAND · Modern Political Warfare"],
  [SOURCES.cup, "Cambridge University Press · Russian Politics Today"],
  [SOURCES.brown, "Brown University · Cybersecurity and International Relations"],
  [SOURCES.ej, "The Economic Journal · Polarise and Rule (2026)"],
  ["https://linktr.ee/volnamedia", "Volna"],
  ["https://kf.agency/", "KF Agency"],
  ["https://about.fb.com/news/2020/08/introducing-instagram-reels/", "Instagram Reels (2020)"],
]);

function practiceLink([, href], lang, copy) {
  if (href.startsWith("https://")) {
    const name = sourceNames.get(href);
    if (!name) throw new Error("Missing source name: " + href);
    return [name === "The Fix" ? "The Fix (2026)" : name, href];
  }
  const [path, anchor] = href.split("#");
  const key = path.split("/")[1];
  if (key === "bio") return [copy.bio, sectionUrl(key, lang) + (PRIMARY_LANGUAGES.includes(lang) ? "" : "#profile")];
  if (!copy[key]) throw new Error("Missing local link label: " + lang + href);
  const url = sectionUrl(key, lang);
  if (!anchor) return [copy[key], url];
  const section = copy[key + "Page"]?.sections[anchor];
  if (!section) throw new Error("Missing local section: " + lang + href);
  return [anchor === "workshops" ? serviceName(lang, anchor) : section.heading, url + "#" + anchor];
}

function practiceData(key, lang, copy, items) {
  const content = copy[key + "Page"];
  return {
    intro: content.intro,
    sections: localizedSections(key, lang).map(({ id, service, organisations, links }) => {
      const { heading, text } = content.sections[id];
      const research = key === "research" && bySection[id];
      const sources = research
        ? (bySection[id] || []).map(article => authoredEdition(items, article, lang, copy))
        : links.map(link => practiceLink(link, lang, copy));
      const topics = research ? links.filter(([, href]) => href.startsWith("/"))
        .map(([, href]) => topicLink(href, lang)) : [];
      return { id, heading, text, organisations, service: service && serviceName(lang, id), links: sources, topics };
    }),
  };
}

export function renderLocalPage(lang, key, items, esc) {
  const c = localCopy[lang];
  const url = section => sectionUrl(section, lang);
  const a = (href, label, active = false) =>
    `<a href="${esc(href)}"${active ? ' aria-current="page"' : ""}>${esc(label)}</a>`;
  const sharedNav = PRIMARY_LANGUAGES.includes(lang);
  const nav = keys => keys.map(k => a(url(k), c[k], k === key)).join("\n          ");
  const reading = url("research") + "#reading";
  const archive = a("/selected/", c.archive + " (EN)");
  const mail = "ilyaklishin@gmail.com";
  const social = a("https://www.linkedin.com/in/ilia-klishin-20282a1b/", "LinkedIn") +
    " " + a("https://t.me/vorewig", "Telegram");
  const links = content => `<p class="practice-links">${content}</p>`;
  const portrait = `<img class="local-portrait" src="/assets/images/portrait.jpeg" alt="Ilia Klishin" width="632" height="732" loading="lazy" />`;
  const practice = PRACTICE_KEYS.includes(key) ? practiceData(key, lang, c, items) : null;
  const home = key === "home";
  const statement = key === "statement";
  const title = statement ? c.statement.title : c[key];
  const heading = home ? "Ilia Klishin | " + c.role : title + " | Ilia Klishin";
  const intro = practice?.intro || (home ? c.lead : statement ? c.statement.intro : key === "bio" ? c.background : c.contactIntro);
  const region = (id, name, body) => `<section id="${id}"><h2>${esc(name)}</h2><div>${body}</div></section>`;
  const contact = `<div class="practice-contact">
        <p>${esc(c.invitation)}</p>
        <div class="practice-links">${a("mailto:" + mail + "?subject=" + encodeURIComponent(heading), c.email)} ${a(url("contact"), c.contact)}</div>
      </div>`;
  const context = c.statement ? a(url("statement"), c.statement.title) : "";
  let body;
  if (home) {
    const [given, family] = c.displayName || ["Ilia", "Klishin"];
    const separator = lang === "ja" ? '<span class="name-separator">・</span>' : " ";
    const routes = [[reading, c.reading], [url("projects"), c.projects], [url("bio"), c.bio], [url("contact"), c.contact]];
    body = `<section class="home-hero" aria-labelledby="home-title">
      <div class="home-hero-grid">
        <div class="home-hero-copy">
          <p class="eyebrow">${esc(c.role)}</p>
          <h1 id="home-title" dir="${lang === "ar" ? "rtl" : "ltr"}"><span>${esc(given)}</span>${separator}<span class="name-highlight">${esc(family)}</span></h1>
          <p class="home-name-note">${esc(c.homeAlias || c.alias)}</p>
          <p class="lead role-line">${esc(intro)}</p>
          <p class="home-focus">${esc(c.focus)}</p>
          <nav class="practice-routes">${nav(PRACTICE_KEYS)}
          ${a(url("consulting") + "#project-review", c.audit)}</nav>
        </div>
        <aside class="home-proof">${proof(c, url("bio"), esc)}</aside>
      </div>
    </section>
    <section class="home-about local-about">
      <div class="home-about-copy">
        <h2 id="home-about-title">${esc(c.bio)}</h2>
        <p>${esc(c.background)}</p><p>${esc(c.now)}</p>
        <p>${a(url("bio"), c.bio)} · ${a(reading, c.reading)}</p>
        <p>${a("mailto:" + mail, c.email)}</p>
      </div>
      <aside class="home-hero-aside"><figure class="hero-portrait">${portrait}</figure></aside>
    </section>
    <nav class="hero-routes">
      ${routes.map(([path, label], i) => `<a href="${path}"><span class="hero-route-number">0${i+1}</span><span class="hero-route-label">${esc(label)}</span></a>`).join("\n      ")}
    </nav>`;
  } else {
    let details;
    if (practice) {
      const research = key === "research";
      details = practice.sections.map(({ id, heading, text, links: sources, topics }) => {
        const related = research && bySection[id] ? topics : sources;
        const refs = related.length ? links(related.map(([name, href]) => a(href, name)).join(" ")) : "";
        return region(id, heading, `<p>${esc(text)}</p>` + refs);
      }).join("\n      ");
      if (research) {
        const articles = practice.sections.filter(section => bySection[section.id]).flatMap(section => section.links).map(([name, href, source]) =>
          `<li>${a(href, name)}<small dir="ltr">${esc(source)}</small></li>`);
        details += region("reading", c.reading, `<ol class="reading-list">${articles.join("\n")}</ol>` + links(archive));
      }
      details += contact;
    } else if (statement) {
      details = `<p>${esc(c.statement.explanation)}</p><p>${esc(c.statement.correction)}</p>` +
        links(a("/statement/", c.statement.context + " (EN)") + " " + a("/cases/", "Public context notes (EN)"));
    } else if (key === "bio") {
      details = region("profile", c.role, `<p>${esc(c.now)}</p><p>${esc(c.portfolio)}</p><p>${esc(c.alias)}</p>` +
        links(a(url("projects") + "#tv-rain", "TV Rain") + " " + a("https://kf.agency/", "KF Agency") + " " + a("https://linktr.ee/volnamedia", "Volna") + " " +
          a(url("consulting") + "#project-review", c.consultingPage.sections["project-review"].heading)) + portrait) +
        region("epic-hero", "Epic Hero", `<p>${esc(c.epicHero)}</p>` +
          links(a(SOURCES.sale, "Lenta.ru (2011)") + " " + a(SOURCES.epic, "W-O-S (2013)"))) +
        region("book-club", c.club.heading, `<p>${esc(c.club.text)}</p>`) +
        region("publications", c.writing, `<p>${esc(c.focus)}</p>` + links(a(reading, c.reading) + " " + archive + " " + a("/bio/", c.bio + " (EN)"))) + contact;
    } else {
      details = region("email", c.email, `<p>${esc(c.invitation)}</p>` +
        links(a("mailto:" + mail, mail) + " " + social)) +
        region("interviews", c.media.heading, `<p>${esc(c.media.text)}</p>`);
    }
    body = `<nav>${nav(PRACTICE_KEYS)}</nav>
      <h1>${esc(title)}</h1>
      <p class="practice-intro">${esc(intro)}</p>
      ${details}`;
  }
  const html = `<!doctype html>
<html lang="${lang}"${lang === "ar" ? ' dir="rtl"' : ""}>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(heading)}</title>
    <meta name="description" content="${esc(intro)}" />
    <link rel="stylesheet" href="/styles.css" />
    <link rel="stylesheet" href="/${home ? "home/home" : "professional"}.css" />
  </head>
  <body${home ? ' class="home-page editorial-v3"' : ""}>
    ${sharedNav ? renderReaderHeader({ locale: lang, currentKey: key, local: true }) : `<header class="topbar" id="siteTopbar">
      <a class="brand" dir="ltr" href="${url("home")}">Ilia Klishin</a>
      <nav class="primary-nav">${nav(["home", "bio", "projects", "research", "contact"])}</nav>
      <nav class="site-lang-switch" aria-label="${esc(c.language)}"></nav>
    </header>`}
    <main class="page ${home ? "home-editorial" : "practice"}">
      ${body}
    </main>
    ${sharedNav ? renderReaderFooter({ locale: lang, local: true }) : `<footer class="footer"><nav class="secondary-nav">
      ${nav(["home", "bio", "contact"])} ${[archive, context].filter(Boolean).join(" ")}
    </nav></footer>`}
  </body>
</html>
`;
  return { html, title, practice };
}
