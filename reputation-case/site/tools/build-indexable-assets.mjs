import fs from "node:fs/promises";
import { EDITORIAL_TOPICS, TOPIC_PAGES, VOLNA_INTERVIEW } from "./editorial-topics.mjs";
import { PROFESSIONAL_PAGES, PROJECT_SOURCES, SCHOOL_ACCOUNT, SOURCES } from "./professional-pages.mjs";
import { SITE_CLUSTERS, LOCAL_PAGES, PRIMARY_LANGUAGES, LANGUAGE_NAMES, SITE_LANGUAGES, sectionUrl } from "./site-languages.mjs";
import { renderLocalPage, localCopy, proofGroups } from "./localized-pages.mjs";
import crypto from "node:crypto";
import path from "node:path";
import { PERSON_ALT_NAMES, PERSON_LOCALES } from "./person-locales.mjs";
import { syncPageRevisions } from "./page-revisions.mjs";
import interviewsData from "../data/interviews-data.js";
import { localizeInterviewItem } from "../interviews/interviews-localize.js";
import {
  CONTENT_ROLE,
  CONTENT_STATUS,
  CONTENT_SURFACE,
  INDEXABLE_STATIC_SECTIONS,
  PAGE_CLASS,
  STATIC_PAGE_CLASSES,
  classifyPostPage,
  currentBuildEnv,
  isPublicRenderableItem,
  isIndexablePost,
  isDraftLikeItem,
  isProductionBuild,
  isPublishedStatus,
  isRenderableOnLocale,
  normalizeContentItem,
  normalizeLocale,
  isReferenceCard,
  isShowcaseCandidate,
  robotsMetaForPageClass,
  shouldCompileItem,
} from "./page-index-policy.mjs";
import { replaceTrustBlock } from "./render-trust-block.mjs";
import {
  ARCHIVE_LAYOUT_CSS,
  LAYOUT_FAMILY,
  renderArchiveFooter,
  renderArchiveHeader,
  renderReaderFooter,
  renderReaderHeader,
  resolveStaticLayout,
} from "./site-layout-config.mjs";


const siteDir = path.resolve(process.cwd(), "reputation-case", "site");
const dataPath = path.join(siteDir, "data", "digests.json");
const publicDigestsPath = path.join(siteDir, "data", "public-digests.json");
const publicInterviewsPath = path.join(siteDir, "data", "public-interviews.json");
const searchIndexManifestPath = path.join(siteDir, "data", "search-index.json");
const searchIndexLocalePath = (locale = "en") => path.join(siteDir, "data", `search-index-${locale}.json`);
const selectedPagePath = path.join(siteDir, "selected", "index.html");
const interviewsDir = path.join(siteDir, "interviews");
const postsDir = path.join(siteDir, "posts");
const homeIndexPath = path.join(siteDir, "index.html");
const homeFrIndexPath = path.join(siteDir, "fr", "index.html");
const homeDeIndexPath = path.join(siteDir, "de", "index.html");
const homeEsIndexPath = path.join(siteDir, "es", "index.html");
const bioIndexPath = path.join(siteDir, "bio", "index.html");
const contactIndexPath = path.join(siteDir, "contact", "index.html");
const sourceUrlHealthPath = path.join(siteDir, "data", "source-url-health.json");
const baseUrl = "https://www.klishin.work";
const FINGERPRINT_HEX_LENGTH = 10;
const EPOCH_ISO = "1970-01-01T00:00:00.000Z";
const OG_IMAGE_WIDTH = "1200";
const OG_IMAGE_HEIGHT = "630";
const OG_IMAGE_TYPE = "image/jpeg";
const FIXED_IMAGE_PUBLIC_DIR = "/assets/images";
const FIXED_IMAGE_ASSETS = [
  {
    key: "portrait",
    source: "bio/ilia-klishin-portrait.jpeg",
    target: "assets/images/portrait.jpeg",
    aliases: ["/bio/ilia-klishin-portrait.jpeg", "./ilia-klishin-portrait.jpeg", "../ilia-klishin-portrait.jpeg"],
  },
  {
    key: "portraitPlaceholder",
    source: "bio/portrait-placeholder.svg",
    target: "assets/images/portrait-placeholder.svg",
    aliases: ["/bio/portrait-placeholder.svg", "./portrait-placeholder.svg", "../portrait-placeholder.svg"],
  },
  {
    key: "ogDefault",
    source: "og/site-default.jpg",
    target: "assets/images/og-site-default.jpg",
    aliases: ["/og/site-default.jpg"],
  },
  {
    key: "ogBio",
    source: "og/bio.jpg",
    target: "assets/images/og-bio.jpg",
    aliases: ["/og/bio.jpg"],
  },
  {
    key: "ogSelected",
    source: "og/selected-work.jpg",
    target: "assets/images/og-selected-work.jpg",
    aliases: ["/og/selected-work.jpg"],
  },
  {
    key: "ogPosts",
    source: "og/posts-fallback.jpg",
    target: "assets/images/og-posts-fallback.jpg",
    aliases: ["/og/posts-fallback.jpg"],
  },
  {
    key: "ogCases",
    source: "og/cases-fallback.jpg",
    target: "assets/images/og-cases-fallback.jpg",
    aliases: ["/og/cases-fallback.jpg"],
  },
];
const FIXED_IMAGE_PATHS = Object.freeze({
  portrait: `${FIXED_IMAGE_PUBLIC_DIR}/portrait.jpeg`,
  portraitPlaceholder: `${FIXED_IMAGE_PUBLIC_DIR}/portrait-placeholder.svg`,
  ogDefault: `${FIXED_IMAGE_PUBLIC_DIR}/og-site-default.jpg`,
  ogBio: `${FIXED_IMAGE_PUBLIC_DIR}/og-bio.jpg`,
  ogSelected: `${FIXED_IMAGE_PUBLIC_DIR}/og-selected-work.jpg`,
  ogPosts: `${FIXED_IMAGE_PUBLIC_DIR}/og-posts-fallback.jpg`,
  ogCases: `${FIXED_IMAGE_PUBLIC_DIR}/og-cases-fallback.jpg`,
});
let FIXED_IMAGE_VERSION = "1";
const fixedImageAbsoluteUrl = (publicPath = "") => `${baseUrl}${String(publicPath || "").trim()}`;
const SOCIAL_OG_IMAGE_BY_TYPE = {
  default: fixedImageAbsoluteUrl(FIXED_IMAGE_PATHS.portrait),
  bio: fixedImageAbsoluteUrl(FIXED_IMAGE_PATHS.ogBio),
  selected: fixedImageAbsoluteUrl(FIXED_IMAGE_PATHS.ogSelected),
  posts: fixedImageAbsoluteUrl(FIXED_IMAGE_PATHS.ogPosts),
  cases: fixedImageAbsoluteUrl(FIXED_IMAGE_PATHS.ogCases),
};
const FINGERPRINTABLE_ASSETS = [
  { source: "identity.css", aliases: ["/identity.css"] },
  { source: "posts/post.css", aliases: ["/posts/post.css"] },
  { source: "selected/selected.css", aliases: ["/selected/selected.css"] },
  { source: "professional.css", aliases: ["/professional.css"] },
  { source: "languages.css", aliases: ["/languages.css"] },
  { source: "styles.css", aliases: ["/styles.css", "./styles.css"] },
  { source: "home/home.css", aliases: ["/home/home.css", "./home.css", "../home.css"] },
  // app.js is the canonical home-feed source; the build fingerprints it into /app.<hash>.js and rewrites HTML references.
  { source: "app.js", aliases: ["/app.js", "./app.js"] },
  { source: "bio/bio.css", aliases: ["/bio/bio.css", "./bio.css", "../bio.css"] },
  { source: "cases/cases.css", aliases: ["/cases/cases.css", "./cases.css", "../cases.css"] },
  { source: "contact/contact.css", aliases: ["/contact/contact.css", "./contact.css", "../contact.css"] },
  { source: "contact/contact.js", aliases: ["/contact/contact.js", "./contact.js", "../contact.js"] },
  { source: "search/search.js", aliases: ["/search/search.js", "./search.js", "../search.js"] },
  {
    source: "interviews/interviews.js",
    aliases: ["/interviews/interviews.js", "./interviews.js", "../interviews.js"],
  },
  {
    source: "interviews/interviews-preview.js",
    aliases: ["/interviews/interviews-preview.js", "./interviews-preview.js", "../interviews-preview.js"],
  },
  {
    source: "selected/selected-all-materials.js",
    aliases: ["/selected/selected-all-materials.js", "./selected-all-materials.js", "../selected-all-materials.js"],
  },
];
const HOME_FALLBACK_LIMIT = 8;
const HOME_FALLBACK_MAX_PER_SOURCE = 1;
const HOME_WORK_SECTION_START = "<!-- HOME_WORK_SECTION_START -->";
const HOME_WORK_SECTION_END = "<!-- HOME_WORK_SECTION_END -->";
const HOME_INTERVIEWS_SECTION_START = "<!-- HOME_INTERVIEWS_SECTION_START -->";
const HOME_INTERVIEWS_SECTION_END = "<!-- HOME_INTERVIEWS_SECTION_END -->";
const SELECTED_ALL_GRID_START = "<!-- SELECTED_ALL_GRID_START -->";
const SELECTED_ALL_GRID_END = "<!-- SELECTED_ALL_GRID_END -->";
const SELECTED_INITIAL_RENDER_LIMIT = 12;
const SELECTED_SECTION_CARD_LIMIT = 2;
const SELECTED_ROLE_SECTION_CARD_LIMIT = 3;
const SEARCH_INITIAL_RENDER_LIMIT = 12;
const PERSON_NAME = "Ilia Klishin";
const SITE_NAME = "Ilia Klishin";
const SITE_PUBLISHER_NAME = "Ilia Klishin official site";
const PUBLICATIONS_FEED_TITLE = "Ilia Klishin Publications Feed";
const LEGACY_PUBLICATIONS_FEED_TITLE = ["Ilia Klishin", "Digest RSS"].join(" ");
const DEFAULT_SOCIAL_IMAGE = fixedImageAbsoluteUrl(FIXED_IMAGE_PATHS.portrait);
const SOCIAL_IMAGE_WIDTH = "632";
const SOCIAL_IMAGE_HEIGHT = "732";
const PERSON_IMAGE_URL = fixedImageAbsoluteUrl(FIXED_IMAGE_PATHS.portrait);
const DEFAULT_TWITTER_CARD = "summary_large_image";
const DEFAULT_TWITTER_CREATOR = "@vorewig";
const PERSON_ID = `${baseUrl}/#person`;
const BUILD_ENV = currentBuildEnv();
const PRODUCTION_BUILD = isProductionBuild();
const INCLUDE_DRAFT_OUTPUTS = !PRODUCTION_BUILD;
const WEBSITE_ID = `${baseUrl}/#website`;
const ORGANIZATION_ID = `${baseUrl}/#organization`;
const pageFragmentForType = (pageType = "WebPage") =>
  (
    {
      WebPage: "webpage",
      ContactPage: "contactpage",
      ProfilePage: "profilepage",
      CollectionPage: "collectionpage",
    }[String(pageType || "").trim()] || "webpage"
  );
const buildPageNodeId = (canonical = "", pageType = "WebPage") => `${canonical}#${pageFragmentForType(pageType)}`;
const PERSON_SAME_AS = [
  "https://www.wikidata.org/wiki/Q21640264",
  "https://www.linkedin.com/in/ilia-klishin-20282a1b/",
  "https://x.com/Vorewig",
  "https://www.instagram.com/vorewig/",
  "https://www.facebook.com/ilya.klishin",
  "https://t.me/vorewig",
  "https://ru.wikipedia.org/wiki/%D0%9A%D0%BB%D0%B8%D1%88%D0%B8%D0%BD,_%D0%98%D0%BB%D1%8C%D1%8F_%D0%A1%D0%B5%D1%80%D0%B3%D0%B5%D0%B5%D0%B2%D0%B8%D1%87",
  "https://carnegieendowment.org/russia-eurasia/people/ilya-klishin",
  "https://cepa.org/author/ilia-klishin/",
  "https://globalvoices.org/author/ilya-klishin/",
  "https://muckrack.com/ilya-klishin",
  "https://www.themoscowtimes.com/authors/ilya-klishin",
  "https://www.vedomosti.ru/authors/ilya-klishin",
  "https://theins.press/en/opinions/ilya-klishin",
  "https://snob.ru/profile/28206/about/",
];
const PERSON_KNOWS_ABOUT = [
  "Media strategy",
  "Editorial leadership",
  "Audience development",
  "Strategic communications",
  "AI search and journalism",
  "Information integrity",
  "Public trust",
  "Media literacy",
  "Research communication",
  "Independent media",
  "Russian digital propaganda",
  "Russian politics",
  "Information warfare",
  "Public language",
  "Protest politics",
  "Russian-speaking exile communities",
];
const PERSON_AFFILIATIONS = [
  {
    "@type": "OrganizationRole",
    roleName: "Former editor-in-chief of the TV Rain / Dozhd website",
    startDate: "2013",
    endDate: "2016",
    affiliation: { "@type": "Organization", name: "TV Rain / Dozhd", url: "https://tvrain.tv/" },
  },
  {
    "@type": "OrganizationRole",
    roleName: "Former digital editorial leader",
    startDate: "2016",
    endDate: "2019",
    affiliation: { "@type": "Organization", name: "RTVI", url: "https://rtvi.com/" },
  },
  {
    "@type": "Organization",
    name: "KF Agency",
    url: "https://kf.agency/",
  },
  {
    "@type": "Organization",
    name: "Volna",
    url: "https://linktr.ee/volnamedia",
  },
  {
    "@type": "Organization",
    name: "ReadMe.txt",
    url: "https://t.me/bookswithklishin",
  },
];
const WEBSITE_HAS_PART = [
  ...Array.from(PROFESSIONAL_PAGES.keys(), (file) => buildPageNodeId(canonicalUrl(file), "WebPage")),
  buildPageNodeId(`${baseUrl}/`, "WebPage"),
  buildPageNodeId(`${baseUrl}/bio/`, "ProfilePage"),
  buildPageNodeId(`${baseUrl}/cases/`, "WebPage"),
  buildPageNodeId(`${baseUrl}/statement/`, "WebPage"),
  buildPageNodeId(`${baseUrl}/contact/`, "ContactPage"),
  buildPageNodeId(`${baseUrl}/interviews/`, "CollectionPage"),
  buildPageNodeId(`${baseUrl}/selected/`, "CollectionPage"),
  buildPageNodeId(`${baseUrl}/search/`, "WebPage"),
  buildPageNodeId(`${baseUrl}/insights/`, "CollectionPage"),
  buildPageNodeId(`${baseUrl}/archive/`, "CollectionPage"),
  buildPageNodeId(`${baseUrl}/posts/`, "CollectionPage"),
];
const STATIC_ENTITY_SECTIONS = [
  ...LOCAL_PAGES.keys(),
  ...PROFESSIONAL_PAGES.keys(),
  ...TOPIC_PAGES.keys(),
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
  "statement/index.html",
  "selected/index.html",
  "interviews/index.html",
  "interviews/fr/index.html",
  "interviews/de/index.html",
  "interviews/es/index.html",
  "archive/index.html",
  "insights/index.html",
  "insights/fr/index.html",
  "insights/de/index.html",
  "insights/es/index.html",
  "contact/index.html",
  "about/index.html",
  "search/index.html",
];
const STATIC_SOCIAL_IMAGE_POLICY = new Map([
  ...Array.from(LOCAL_PAGES, ([file, { key }]) => [file, key === "bio" ? "bio" : "default"]),
  ...Array.from(PROFESSIONAL_PAGES.keys(), (file) => [file, "default"]),
  ...Array.from(TOPIC_PAGES.keys(), (file) => [file, "selected"]),
  ["index.html", "default"],
  ["fr/index.html", "default"],
  ["de/index.html", "default"],
  ["es/index.html", "default"],
  ["about/index.html", "default"],
  ["archive/index.html", "default"],
  ["contact/index.html", "default"],
  ["search/index.html", "default"],
  ["statement/index.html", "default"],
  ["insights/index.html", "default"],
  ["insights/fr/index.html", "default"],
  ["insights/de/index.html", "default"],
  ["insights/es/index.html", "default"],
  ["interviews/index.html", "default"],
  ["interviews/fr/index.html", "default"],
  ["interviews/de/index.html", "default"],
  ["interviews/es/index.html", "default"],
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
const LANGS = ["EN", "FR", "DE", "ES"];
const LANGUAGE_PRIORITY = ["EN", "FR", "DE", "ES"];
const HREFLANG_ORDER = ["en", "fr", "de", "es"];
const X_DEFAULT = "x-default";
const SELECTED_SECTION_CONFIG = [
  {
    id: "information-war",
    title: "Information War",
    intro:
      "Who writes the comments, who hosts the sites, and what happens when an AI assistant cites them?",
    itemIds: ["en-156", "en-154", "en-108", "en-107"],
  },
  {
    id: "russian-politics",
    title: "Russian Politics",
    intro:
      "In 2020, Russia got a new prime minister and voted on constitutional changes that allowed Vladimir Putin to run again.",
    itemIds: ["en-121", "en-134", "en-135", "en-002"],
  },
  {
    id: "media-under-pressure",
    title: "Media Under Pressure",
    intro:
      "What happens to a newsroom’s archives after a takeover? How did TV Rain respond when the Russian government named it a “foreign agent”?",
    itemIds: ["en-155", "en-019", "en-024", "en-137"],
  },
  {
    id: "exile-diaspora",
    title: "Exile / Diaspora",
    intro:
      "Who gets to speak for the Russian language? How can journalists in exile reach readers back home?",
    itemIds: ["en-157", "en-122", "en-139", "en-132"],
  },
];
const SELECTED_ROLE_SECTION_CONFIG = {
  quoted: {
    id: "expert-comments",
    title: "Expert comments",
    intro: "Outside reporting and features that use Klishin as an analyst, quoted source, or commentator.",
  },
  reference: {
    id: "references",
    title: "References",
    intro: "Institutional records, profiles, and third-party references kept separate from authored work.",
  },
};
const INTERVIEWS_PAGE_CONFIG = {
  en: {
    path: path.join(interviewsDir, "index.html"),
    lang: "en",
    eyebrow: "Interviews",
    pageTitle: "Interviews",
    pageDescription:
      "Interviews and podcasts with Ilia Klishin on independent journalism, Russian-language media in exile, life in Lithuania and literature.",
    structuredListName: "Interviews and materials with Ilia Klishin",
    title: "Interviews and public conversations",
    intro:
      "How do you start a local publication in a new country? What brings people to a book club in Vilnius? Ilia Klishin discusses Volna, books and his years in television.",
    filtersAria: "Interview filters",
    filterGroupAria: "Format filter",
    filters: {
      all: "All",
      text: "Text",
      video: "Video",
      podcasts: "Podcasts",
    },
    sections: {
      interviews: {
        id: "interviews-main-title",
        title: "Interviews and conversations",
        intro: "Text and video conversations, podcasts, and broadcast appearances.",
      },
      features: {
        id: "interviews-features-title",
        title: "In the press",
        intro: "Profiles, reporting and expert commentary.",
      },
      archive: {
        id: "interviews-archive-title",
        title: "Archive",
        intro: "Early records and archival appearances where exact dating may require additional checks.",
      },
    },
    cta: "Open material",
  },
  fr: {
    path: path.join(interviewsDir, "fr", "index.html"),
    lang: "fr",
    eyebrow: "Entretiens",
    pageTitle: "Entretiens",
    pageDescription:
      "Entretiens et podcasts avec Ilia Klishin sur le journalisme indépendant, les médias russophones en exil, la vie en Lituanie et la littérature.",
    structuredListName: "Entretiens et interventions avec Ilia Klishin",
    title: "Entretiens et conversations publiques",
    intro:
      "Comment lancer un média local dans un nouveau pays ? Pourquoi rejoindre un club de lecture à Vilnius ? Ilia Klishin parle de Volna, de livres et de ses années à la télévision.",
    filtersAria: "Filtres",
    filterGroupAria: "Filtre par format",
    filters: {
      all: "Tous",
      text: "Texte",
      video: "Vidéo",
      podcasts: "Podcasts",
    },
    sections: {
      interviews: {
        id: "interviews-main-title",
        title: "Entretiens et conversations",
        intro: "Entretiens écrits et vidéo, podcasts et interventions publiques.",
      },
      features: {
        id: "interviews-features-title",
        title: "Dans la presse",
        intro: "Portraits, reportages et avis d’expert.",
      },
      archive: {
        id: "interviews-archive-title",
        title: "Archive",
        intro: "Archives et apparitions plus anciennes dont la datation exacte peut encore demander vérification.",
      },
    },
    cta: "Voir l’entretien →",
  },
  de: {
    path: path.join(interviewsDir, "de", "index.html"),
    lang: "de",
    eyebrow: "Interviews",
    pageTitle: "Interviews und Podcasts",
    pageDescription:
      "Interviews und Podcasts mit Ilia Klishin über unabhängigen Journalismus, russischsprachige Medien im Exil, das Leben in Litauen und Literatur.",
    structuredListName: "Interviews und Beiträge mit Ilia Klishin",
    title: "Interviews und öffentliche Gespräche",
    intro:
      "Wie gründet man ein lokales Medium in einem neuen Land? Was führt Menschen in einem Vilniuser Lesekreis zusammen? Ilia Klishin erzählt von Volna, von Büchern und von seiner Zeit beim Fernsehen.",
    filtersAria: "Filter",
    filterGroupAria: "Formatfilter",
    filters: {
      all: "Alle",
      text: "Text",
      video: "Video",
      podcasts: "Podcasts",
    },
    sections: {
      interviews: {
        id: "interviews-main-title",
        title: "Interviews und Gespräche",
        intro: "Interviews in Text und Video, Podcasts und öffentliche Auftritte.",
      },
      features: {
        id: "interviews-features-title",
        title: "In der Presse",
        intro: "Porträts, Reportagen und Einschätzungen.",
      },
      archive: {
        id: "interviews-archive-title",
        title: "Archiv",
        intro: "Frühere Auftritte und Archivmaterialien, deren genaue Datierung teils noch bestätigt werden muss.",
      },
    },
    cta: "Beitrag öffnen →",
  },
  es: {
    path: path.join(interviewsDir, "es", "index.html"),
    lang: "es",
    eyebrow: "Entrevistas",
    pageTitle: "Entrevistas",
    pageDescription:
      "Entrevistas y pódcasts con Ilia Klishin sobre periodismo independiente, medios en ruso en el exilio, la vida en Lituania y la literatura.",
    structuredListName: "Entrevistas e intervenciones con Ilia Klishin",
    title: "Entrevistas y conversaciones públicas",
    intro:
      "¿Cómo se pone en marcha un medio local en otro país? ¿Qué reúne a los lectores de un club de lectura en Vilna? Ilia Klishin habla de Volna, de libros y de sus años en televisión.",
    filtersAria: "Filtros",
    filterGroupAria: "Filtro por formato",
    filters: {
      all: "Todos",
      text: "Texto",
      video: "Vídeo",
      podcasts: "Podcasts",
    },
    sections: {
      interviews: {
        id: "interviews-main-title",
        title: "Entrevistas y conversaciones",
        intro: "Entrevistas en texto y en vídeo, podcasts e intervenciones públicas.",
      },
      features: {
        id: "interviews-features-title",
        title: "En la prensa",
        intro: "Perfiles, reportajes y comentarios de experto.",
      },
      archive: {
        id: "interviews-archive-title",
        title: "Archivo",
        intro: "Registros tempranos y apariciones de archivo cuya fecha exacta aún puede requerir verificación.",
      },
    },
    cta: "Ver la entrevista →",
  },
};
const INTERVIEW_SECTION_ORDER = ["interviews", "features", "archive"];
const toHtmlLang = (value = "") => {
  const lang = String(value || "").toUpperCase();
  if (lang === "EN") return "en";
  if (lang === "FR") return "fr";
  if (lang === "DE") return "de";
  if (lang === "ES") return "es";
  return "en";
};

const htmlEscape = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const normalizeInterviewIsoDate = (raw = "") => {
  const value = String(raw || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (/^\d{4}-\d{2}$/.test(value)) return `${value}-01`;
  const year = value.match(/\d{4}/)?.[0] || "";
  return year ? `${year}-01-01` : "";
};

const formatInterviewDisplayDate = (raw = "", locale = "en") => {
  const value = String(raw || "").trim();
  const normalizedLocale = ["en", "fr", "de", "es"].includes(locale) ? locale : "en";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00Z`);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat(normalizedLocale, {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(date);
    }
  }
  if (/^\d{4}-\d{2}$/.test(value)) {
    const date = new Date(`${value}-01T00:00:00Z`);
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat(normalizedLocale, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(date);
    }
  }
  if (/^\d{4}$/.test(value)) return value;
  const range = value.match(/^(\d{4})-(\d{4})$/);
  if (range) return `${range[1]}/${range[2]}`;
  return value;
};

const parseInterviewTimestamp = (raw = "") => {
  const value = String(raw || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return Date.parse(`${value}T00:00:00Z`) || 0;
  }
  if (/^\d{4}-\d{2}$/.test(value)) {
    return Date.parse(`${value}-01T00:00:00Z`) || 0;
  }
  if (/^\d{4}$/.test(value)) {
    return Date.parse(`${value}-01-01T00:00:00Z`) || 0;
  }
  const range = value.match(/^(\d{4})-(\d{4})$/);
  if (range) {
    return Date.parse(`${range[2]}-01-01T00:00:00Z`) || 0;
  }
  const looseYear = value.match(/(\d{4})/);
  if (looseYear) {
    return Date.parse(`${looseYear[1]}-01-01T00:00:00Z`) || 0;
  }
  return 0;
};

const inferInterviewOutlet = (url = "") => {
  const value = String(url || "").trim().toLowerCase();
  if (!value) return "External source";
  if (value.includes("groene.nl/")) return "De Groene Amsterdammer";
  if (value.includes("ara.cat/")) return "ARA";
  if (value.includes("bx8mv4fw2xi")) return "Delfi";
  if (value.includes("youtube.com")) return "YouTube";
  if (value.includes("podcasts.apple.com")) return "Apple Podcasts";
  if (value.includes("semnasem.org")) return "7x7";
  if (value.includes("rss.com/podcasts/radiotochka")) return "Radio Tochka";
  if (value.includes("holod.media")) return "Holod";
  if (value.includes("thefix.media")) return "The Fix";
  if (value.includes("rferl.org")) return "RFE/RL";
  if (value.includes("radiobaltica.eu")) return "Radio Baltica";
  if (value.includes("ambivert.club")) return "Ambivert Club";
  if (value.includes("cossa.ru")) return "Cossa";
  if (value.includes("theguardian.com")) return "The Guardian";
  if (value.includes("vb.kg")) return "VB.KG";
  return value.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
};

const normalizeInterviewFormatTokens = (value = "") => {
  const raw = String(value || "").toLowerCase();
  const tokens = [];
  if (/(text|feature|текст)/.test(raw)) tokens.push("text");
  if (/(video|видео)/.test(raw)) tokens.push("video");
  if (/(podcast|подкаст)/.test(raw)) tokens.push("podcasts");
  return [...new Set(tokens)];
};

const GERMAN_AUF_INTERVIEW_OUTLETS = new Set(["apple podcasts", "youtube"]);

const composeInterviewCtaLabel = (locale = "en", outlet = "") => {
  const normalizedLocale = normalizeLocale(locale, "en");
  const source = normalizeText(outlet);
  if (!source) {
    if (normalizedLocale === "fr") return "Voir le contenu";
    if (normalizedLocale === "de") return "Material öffnen";
    if (normalizedLocale === "es") return "Ver el contenido";
    return "Open material";
  }
  if (normalizedLocale === "fr") return `Voir le contenu sur ${source}`;
  if (normalizedLocale === "de") {
    const preposition = GERMAN_AUF_INTERVIEW_OUTLETS.has(source.toLowerCase()) ? "auf" : "bei";
    return `Material ${preposition} ${source} öffnen`;
  }
  if (normalizedLocale === "es") return `Ver el contenido en ${source}`;
  return `Open material on ${source}`;
};

const xmlEscape = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const slugify = (text = "") =>
  String(text)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 72) || "item";

const toIsoTimestamp = (value = "") => {
  const ts = Date.parse(String(value || ""));
  if (Number.isNaN(ts)) return null;
  return new Date(ts).toISOString();
};

function canonicalUrl(relativePath = "") {
  const clean = String(relativePath || "").replace(/^\/+/, "");
  if (!clean || clean === "index.html") return `${baseUrl}/`;
  if (clean.endsWith("/index.html")) {
    const dir = clean.slice(0, -"/index.html".length);
    return `${baseUrl}/${dir}/`;
  }
  return `${baseUrl}/${clean}`;
}

const stripUrlQueryAndHash = (value = "") => String(value || "").split("#")[0].split("?")[0].trim();

const isFixedImageUrl = (value = "") => {
  const normalized = stripUrlQueryAndHash(value);
  return (
    normalized.startsWith(fixedImageAbsoluteUrl(FIXED_IMAGE_PUBLIC_DIR)) ||
    normalized.startsWith(FIXED_IMAGE_PUBLIC_DIR)
  );
};

const withFixedImageVersion = (value = "") => {
  const raw = String(value || "").trim();
  if (!raw || !isFixedImageUrl(raw)) return raw;
  const [withoutHash, hash = ""] = raw.split("#");
  const [basePart, queryPart = ""] = withoutHash.split("?");
  const params = new URLSearchParams(queryPart);
  params.set("v", FIXED_IMAGE_VERSION);
  const next = `${basePart}?${params.toString()}`;
  return hash ? `${next}#${hash}` : next;
};

const extractTitleTag = (html = "") => {
  const match = String(html || "").match(/<title>([\s\S]*?)<\/title>/i);
  return htmlToText(match?.[1] || "").trim();
};

const extractMetaTagContent = (html = "", attrName = "", attrValue = "") => {
  const escapedAttr = escapeRegExpSafe(String(attrValue || ""));
  const match = String(html || "").match(
    new RegExp(
      `<meta\\s+[^>]*${attrName}=["']${escapedAttr}["'][^>]*content=["']([^"']*)["'][^>]*\\/?>|<meta\\s+[^>]*content=["']([^"']*)["'][^>]*${attrName}=["']${escapedAttr}["'][^>]*\\/?>`,
      "i"
    )
  );
  return htmlToText(match?.[1] || match?.[2] || "").trim();
};

const extractLinkHref = (html = "", relValue = "") => {
  const escapedRel = escapeRegExpSafe(String(relValue || ""));
  const match = String(html || "").match(
    new RegExp(
      `<link\\s+[^>]*rel=["']${escapedRel}["'][^>]*href=["']([^"']*)["'][^>]*\\/?>|<link\\s+[^>]*href=["']([^"']*)["'][^>]*rel=["']${escapedRel}["'][^>]*\\/?>`,
      "i"
    )
  );
  return htmlToText(match?.[1] || match?.[2] || "").trim();
};

const socialImageDimensionsForUrl = (imageUrl = "") => {
  const normalized = stripUrlQueryAndHash(imageUrl);
  if (normalized === DEFAULT_SOCIAL_IMAGE) {
    return { width: SOCIAL_IMAGE_WIDTH, height: SOCIAL_IMAGE_HEIGHT };
  }
  return { width: OG_IMAGE_WIDTH, height: OG_IMAGE_HEIGHT };
};

const buildSocialMetaSpec = ({
  title = "",
  socialTitle = "",
  description = "",
  canonical = "",
  type = "website",
  imageUrl = "",
  twitterCard = DEFAULT_TWITTER_CARD,
  twitterCreator = DEFAULT_TWITTER_CREATOR,
  siteName = SITE_NAME,
} = {}) => {
  const normalizedTitle = String(title || "").trim();
  const normalizedDescription = String(description || "").trim();
  const normalizedCanonical = String(canonical || "").trim();
  const normalizedType = String(type || "").trim() || "website";
  const normalizedImageUrl = withFixedImageVersion(String(imageUrl || "").trim() || DEFAULT_SOCIAL_IMAGE);
  const normalizedSocialTitle = String(socialTitle || "").trim() || normalizedTitle;
  const { width, height } = socialImageDimensionsForUrl(normalizedImageUrl);

  return {
    title: normalizedTitle,
    socialTitle: normalizedSocialTitle,
    description: normalizedDescription,
    canonical: normalizedCanonical,
    type: normalizedType,
    imageUrl: normalizedImageUrl,
    imageWidth: width,
    imageHeight: height,
    twitterCard: String(twitterCard || "").trim() || DEFAULT_TWITTER_CARD,
    twitterCreator: String(twitterCreator || "").trim() || DEFAULT_TWITTER_CREATOR,
    siteName: String(siteName || "").trim() || SITE_NAME,
  };
};

const renderSocialMetaTags = (meta = {}) => {
  const spec = buildSocialMetaSpec(meta);
  return [
    `<meta property="og:type" content="${htmlEscape(spec.type)}" />`,
    `<meta property="og:title" content="${htmlEscape(spec.socialTitle)}" />`,
    `<meta property="og:description" content="${htmlEscape(spec.description)}" />`,
    `<meta property="og:url" content="${htmlEscape(spec.canonical)}" />`,
    `<meta property="og:site_name" content="${htmlEscape(spec.siteName)}" />`,
    `<meta property="og:image" content="${htmlEscape(spec.imageUrl)}" />`,
    `<meta property="og:image:width" content="${htmlEscape(spec.imageWidth)}" />`,
    `<meta property="og:image:height" content="${htmlEscape(spec.imageHeight)}" />`,
    `<meta property="og:image:type" content="${OG_IMAGE_TYPE}" />`,
    `<meta property="og:image:secure_url" content="${htmlEscape(spec.imageUrl)}" />`,
    `<meta name="twitter:card" content="${htmlEscape(spec.twitterCard)}" />`,
    `<meta name="twitter:title" content="${htmlEscape(spec.socialTitle)}" />`,
    `<meta name="twitter:description" content="${htmlEscape(spec.description)}" />`,
    `<meta name="twitter:image" content="${htmlEscape(spec.imageUrl)}" />`,
    `<meta name="twitter:image:src" content="${htmlEscape(spec.imageUrl)}" />`,
    `<meta name="twitter:creator" content="${htmlEscape(spec.twitterCreator)}" />`,
    `<link rel="image_src" href="${htmlEscape(spec.imageUrl)}" />`,
  ].join("\n    ");
};

const decodeHtmlEntities = (value = "") =>
  String(value || "")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#34;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");

const htmlToText = (value = "") =>
  decodeHtmlEntities(String(value || "").replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

const normalizeSourceUrl = (value = "") => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  try {
    return new URL(raw, `${baseUrl}/`).toString();
  } catch {
    return raw;
  }
};

const isInternalSiteUrl = (value = "") => {
  const normalized = normalizeSourceUrl(value);
  if (!normalized) return false;
  try {
    return new URL(normalized, `${baseUrl}/`).origin === new URL(`${baseUrl}/`).origin;
  } catch {
    return false;
  }
};

const publicSourceUrl = (value = "") => {
  const normalized = normalizeSourceUrl(value);
  if (!normalized || isInternalSiteUrl(normalized)) return "";
  return normalized;
};

const homeEntryInternalPostUrl = (entry = {}) => {
  if (entry?.postPath) return canonicalUrl(`posts/${entry.postPath}`);
  const slug = String(entry?.item?.slug || "").trim().replace(/\.html$/i, "");
  if (!slug) return "";
  return canonicalUrl(`posts/${slug}.html`);
};

const getHomeEntryNoteUrl = (entry = {}) => {
  const explicitPostUrl = normalizeSourceUrl(entry?.item?.post_url || "");
  if (isInternalSiteUrl(explicitPostUrl)) return explicitPostUrl;
  const internal = homeEntryInternalPostUrl(entry);
  if (isInternalSiteUrl(internal)) return normalizeSourceUrl(internal);
  return "";
};

const getHomeEntryPrimarySourceUrl = (entry = {}) => {
  const externalSource = normalizeSourceUrl(entry?.item?.source_url || entry?.item?.url || "");
  if (!externalSource || isInternalSiteUrl(externalSource)) return "";
  return externalSource;
};

// Home cards are source-first; note links stay separate so the card can open the original publication while the CTA opens the on-site note.
const getHomeEntrySourceHealthUrl = (entry = {}) => getHomeEntryPrimarySourceUrl(entry);

const getHomeEntryPrimaryUrl = (entry = {}, brokenSourceUrls = new Set()) => {
  const sourceUrl = getHomeEntryPrimarySourceUrl(entry);
  if (sourceUrl && !brokenSourceUrls.has(sourceUrl)) return sourceUrl;
  return getHomeEntryNoteUrl(entry);
};

const loadSourceUrlHealth = async () => {
  try {
    const raw = await fs.readFile(sourceUrlHealthPath, "utf8");
    const payload = JSON.parse(raw);
    const brokenUrls = new Set(
      (Array.isArray(payload?.broken_urls) ? payload.broken_urls : [])
        .map((value) => normalizeSourceUrl(value))
        .filter(Boolean)
    );
    return {
      brokenUrls,
      report: payload,
    };
  } catch (error) {
    if (error?.code === "ENOENT") {
      return { brokenUrls: new Set(), report: null };
    }
    throw error;
  }
};

const extractOriginalUrlFromWayback = (sourceUrl = "") => {
  const normalizedUrl = normalizeSourceUrl(sourceUrl);
  if (!normalizedUrl) return "";
  try {
    const parsed = new URL(normalizedUrl);
    if (!/^web\.archive\.org$/i.test(parsed.hostname)) return "";
    const match = parsed.pathname.match(/^\/web\/\d+(?:[a-z_]+)?\/(https?:\/\/.+)$/i);
    return match?.[1] || "";
  } catch {
    return "";
  }
};

const sourceEntityUrl = (sourceUrl = "") => extractOriginalUrlFromWayback(sourceUrl) || normalizeSourceUrl(sourceUrl);

const sourceEntitySeed = (sourceName = "", sourceUrl = "") => {
  const normalizedUrl = sourceEntityUrl(sourceUrl);
  if (normalizedUrl) {
    try {
      const parsed = new URL(normalizedUrl);
      return parsed.hostname.replace(/^www\./i, "");
    } catch {
      return normalizedUrl;
    }
  }
  return normalizeText(sourceName || "source");
};

const buildSourceEntityId = (sourceName = "", sourceUrl = "") =>
  `${baseUrl}/#source-${slugify(sourceEntitySeed(sourceName, sourceUrl))}`;

const toPosixPath = (value = "") => String(value || "").replaceAll(path.sep, "/").replace(/^\.\/+/, "");

const latestIso = (values = [], fallback = EPOCH_ISO) => {
  let best = null;
  for (const value of values) {
    const iso = toIsoTimestamp(value);
    if (!iso) continue;
    if (!best || iso > best) best = iso;
  }
  return best || fallback;
};

const escapeRegExpSafe = (value = "") => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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

const computeFixedImageVersion = async () => {
  const hash = crypto.createHash("sha256");
  for (const asset of FIXED_IMAGE_ASSETS) {
    const raw = await fs.readFile(path.join(siteDir, asset.source));
    hash.update(asset.key);
    hash.update(raw);
  }
  return hash.digest("hex").slice(0, FINGERPRINT_HEX_LENGTH) || "1";
};

const materializeFixedImageAssets = async () => {
  for (const asset of FIXED_IMAGE_ASSETS) {
    const sourceAbsolute = path.join(siteDir, asset.source);
    const targetAbsolute = path.join(siteDir, asset.target);
    const raw = await fs.readFile(sourceAbsolute);
    await fs.mkdir(path.dirname(targetAbsolute), { recursive: true });
    await fs.writeFile(targetAbsolute, raw);
  }
};

const cleanupDeprecatedFingerprintedKeyImages = async () => {
  const staleConfigs = [
    { dir: path.join(siteDir, "bio"), base: "ilia-klishin-portrait", ext: ".jpeg" },
    { dir: path.join(siteDir, "bio"), base: "portrait-placeholder", ext: ".svg" },
  ];
  for (const config of staleConfigs) {
    let siblings = [];
    try {
      siblings = await fs.readdir(config.dir);
    } catch {
      continue;
    }
    const stalePattern = new RegExp(
      `^${escapeRegExpSafe(config.base)}\\.[a-f0-9]{${FINGERPRINT_HEX_LENGTH}}${escapeRegExpSafe(config.ext)}$`
    );
    for (const sibling of siblings) {
      if (!stalePattern.test(sibling)) continue;
      await fs.unlink(path.join(config.dir, sibling));
    }
  }
};

const rewriteFixedImageLinksInHtml = async () => {
  const htmlFiles = await listHtmlFiles(siteDir);
  for (const htmlPath of htmlFiles) {
    let html = await fs.readFile(htmlPath, "utf8");
    const original = html;

    for (const asset of FIXED_IMAGE_ASSETS) {
      const targetPublic = `/${asset.target}`;
      const versionedTarget = withFixedImageVersion(targetPublic);
      const absoluteTarget = withFixedImageVersion(fixedImageAbsoluteUrl(targetPublic));
      const ext = path.posix.extname(asset.source);
      const baseName = path.posix.basename(asset.source, ext);
      const sourceDir = path.posix.dirname(asset.source);
      const hashPattern = `[a-f0-9]{${FINGERPRINT_HEX_LENGTH}}`;

      const patterns = [
        ...asset.aliases.map((alias) => new RegExp(`${escapeRegExpSafe(alias)}(?:\\?[^"'\\s)]+)?`, "g")),
        new RegExp(`/${escapeRegExpSafe(sourceDir)}/${escapeRegExpSafe(baseName)}\\.${hashPattern}${escapeRegExpSafe(ext)}(?:\\?[^"'\\s)]+)?`, "g"),
        new RegExp(
          `${escapeRegExpSafe(baseUrl)}/${escapeRegExpSafe(sourceDir)}/${escapeRegExpSafe(baseName)}\\.${hashPattern}${escapeRegExpSafe(ext)}(?:\\?[^"'\\s)]+)?`,
          "g"
        ),
        new RegExp(`${escapeRegExpSafe(baseUrl)}${escapeRegExpSafe(targetPublic)}(?:\\?[^"'\\s)]+)?`, "g"),
      ];

      for (const pattern of patterns) {
        html = html.replace(pattern, (match) => (match.startsWith(baseUrl) ? absoluteTarget : versionedTarget));
      }
    }

    if (html !== original) {
      await fs.writeFile(htmlPath, html, "utf8");
    }
  }
};

const fingerprintSingleAsset = async (sourceRelativePath = "") => {
  const normalizedSource = toPosixPath(sourceRelativePath).replace(/^\/+/, "");
  const sourceAbsolute = path.join(siteDir, normalizedSource);
  let raw;
  try {
    raw = await fs.readFile(sourceAbsolute);
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }

  const hash = crypto.createHash("sha256").update(raw).digest("hex").slice(0, FINGERPRINT_HEX_LENGTH);
  const ext = path.extname(normalizedSource);
  const dirPosix = path.posix.dirname(normalizedSource);
  const baseName = path.posix.basename(normalizedSource, ext);
  const fingerprintName = `${baseName}.${hash}${ext}`;
  const fingerprintRelative = dirPosix === "." ? fingerprintName : `${dirPosix}/${fingerprintName}`;
  const fingerprintAbsolute = path.join(siteDir, fingerprintRelative);

  await fs.writeFile(fingerprintAbsolute, raw);

  const sourceDir = path.dirname(sourceAbsolute);
  const siblings = await fs.readdir(sourceDir);
  const stalePattern = new RegExp(
    `^${escapeRegExpSafe(baseName)}\\.[a-f0-9]{${FINGERPRINT_HEX_LENGTH}}${escapeRegExpSafe(ext)}$`
  );
  for (const sibling of siblings) {
    if (!stalePattern.test(sibling)) continue;
    if (sibling === fingerprintName) continue;
    await fs.unlink(path.join(sourceDir, sibling));
  }

  return {
    sourceRelative: normalizedSource,
    fingerprintRelative,
    fingerprintPublicPath: `/${fingerprintRelative}`,
    sourceCanonicalAbsolute: `${baseUrl}/${normalizedSource}`,
    fingerprintCanonicalAbsolute: `${baseUrl}/${fingerprintRelative}`,
  };
};

const rewriteAssetLinksInHtml = async (assets) => {
  const htmlFiles = await listHtmlFiles(siteDir);
  for (const htmlFile of htmlFiles) {
    let html = await fs.readFile(htmlFile, "utf8");
    const original = html;

    for (const asset of assets) {
      const aliases = new Set([
        `/${asset.sourceRelative}`,
        ...((asset.aliases || []).map((value) => String(value || "").trim()).filter(Boolean)),
      ]);
      const orderedAliases = [...aliases].sort((a, b) => b.length - a.length);
      const ext = path.posix.extname(asset.sourceRelative);
      const baseName = path.posix.basename(asset.sourceRelative, ext);
      const dirName = path.posix.dirname(asset.sourceRelative);
      const publicDir = dirName === "." ? "" : `/${dirName}`;
      const canonicalDir = dirName === "." ? "" : `/${dirName}`;
      const hashPattern = `[a-f0-9]{${FINGERPRINT_HEX_LENGTH}}`;

      const canonicalAbsoluteRe = new RegExp(
        `${escapeRegExpSafe(asset.sourceCanonicalAbsolute)}(?:\\?[^"'\\s)]+)?`,
        "g"
      );
      html = html.replace(canonicalAbsoluteRe, asset.fingerprintCanonicalAbsolute);

      // Rewrite any previous fingerprinted absolute canonical URL.
      const oldCanonicalFingerprintedRe = new RegExp(
        `${escapeRegExpSafe(baseUrl)}${escapeRegExpSafe(canonicalDir)}\\/${escapeRegExpSafe(baseName)}\\.${hashPattern}${escapeRegExpSafe(ext)}(?:\\?[^"'\\s)]+)?`,
        "g"
      );
      html = html.replace(oldCanonicalFingerprintedRe, asset.fingerprintCanonicalAbsolute);

      for (const alias of orderedAliases) {
        const re = new RegExp(`${escapeRegExpSafe(alias)}(?:\\?[^"'\\s)]+)?`, "g");
        html = html.replace(re, asset.fingerprintPublicPath);
      }

      // Rewrite any previous fingerprinted root-relative public path.
      const oldPublicFingerprintedRe = new RegExp(
        `${escapeRegExpSafe(publicDir)}\\/${escapeRegExpSafe(baseName)}\\.${hashPattern}${escapeRegExpSafe(ext)}(?:\\?[^"'\\s)]+)?`,
        "g"
      );
      html = html.replace(oldPublicFingerprintedRe, asset.fingerprintPublicPath);

      const relativeFingerprintedRe = new RegExp(
        `(?:\\./|\\.\\./)+${escapeRegExpSafe(asset.fingerprintRelative)}(?:\\?[^"'\\s)]+)?`,
        "g"
      );
      html = html.replace(relativeFingerprintedRe, asset.fingerprintPublicPath);
    }

    if (html !== original) {
      await fs.writeFile(htmlFile, html, "utf8");
    }
  }
};

const fingerprintStaticAssets = async () => {
  const mapped = [];
  for (const config of FINGERPRINTABLE_ASSETS) {
    const result = await fingerprintSingleAsset(config.source);
    if (!result) continue;
    mapped.push({
      ...result,
      aliases: config.aliases,
    });
  }
  await rewriteAssetLinksInHtml(mapped);
  return mapped;
};

const latestBuildIso = (entries) => {
  let latest = null;
  for (const entry of entries) {
    const iso = toIsoTimestamp(entry?.item?.date);
    if (!iso) continue;
    if (!latest || iso > latest) latest = iso;
  }
  return latest || EPOCH_ISO;
};

const truncateChars = (text = "", max = 220) => {
  const plain = String(text || "").replace(/\s+/g, " ").trim();
  if (plain.length <= max) return plain;
  return `${plain.slice(0, max - 1).trim()}…`;
};

const normalizedArray = (value) => {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of value) {
    const next = String(raw || "").replace(/\s+/g, " ").trim();
    if (!next) continue;
    const key = next.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(next);
  }
  return out;
};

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
  /\bthe narrative avoids reductive labels\b/i,
  /\bso readers can separate reported facts from interpretation\b/i,
  /\binstead of categorical labeling\b/i,
];

const TECHNICAL_TAG_PATTERNS = [
  /^language-[a-z]{2}$/i,
  /^reference-\d+$/i,
  /^year-\d{4}$/i,
  /^source-verification$/i,
  /^machine-readable$/i,
  /^source-linked$/i,
  /^entity-disambiguation$/i,
  /^indexing$/i,
  /^llm$/i,
];

const normalizeText = (value = "") => String(value || "").replace(/\s+/g, " ").trim();

const cleanDisplayTitle = (rawTitle = "") => {
  const raw = normalizeText(rawTitle);
  if (!raw) return "Untitled";
  const cleaned = raw
    .replace(/\s+\(\d{4}-\d{2}-\d{2}\)\s*$/i, "")
    .replace(/^(.{3,120}?)\s*\(\d{4}-\d{2}-\d{2}\)\s*-\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || raw;
};

const normalizeTopicLabel = (value = "") => {
  const normalized = normalizeText(value).replace(/[_-]+/g, " ").trim();
  if (!normalized) return "Article";
  return toTitleCase(normalized);
};

const isInterviewLike = (item = {}) => {
  const text = normalizeText(
    [item?.title, item?.topic, item?.source, item?.url, item?.relation, item?.material_type].join(" ")
  ).toLowerCase();
  if (!text) return false;
  if (
    /\b(interview|podcast|conversation|q&a|video interview|audio interview|roundtable)\b/.test(text)
  ) {
    return true;
  }
  if (/youtube\.com|youtu\.be|podcasts\.apple\.com|rss\.com\/podcasts/.test(text)) return true;
  return false;
};

const classifySelectedSection = (item = {}) => {
  const source = normalizeText(item?.source).toLowerCase();
  const title = normalizeText(item?.title).toLowerCase();
  const topic = normalizeText(item?.topic).toLowerCase();
  const blob = `${title} ${topic} ${source}`;

  if (/\b(volna|diaspora|emigre|emigrant|exile|refugee|migration|language politics|who owns russian|new decembrists)\b/.test(blob)) {
    return "exile-diaspora";
  }
  if (
    /\b(media freedom|media ethics|media ecosystem|media labor|independent media|journalists?|editorial|public opinion|social network regulation|platform governance|private authoritarianism)\b/.test(
      blob
    )
  ) {
    return "media-under-pressure";
  }
  if (
    /\b(disinformation|propaganda|troll|bot army|information control|information systems|information war|soft power|tik ?tok|telegram channels?|social media)\b/.test(
      blob
    )
  ) {
    return "information-war";
  }
  if (
    /\b(politics|constitutional|election|electoral|protest|repression|opposition|navalny|putin|kremlin|belarus|moldova|urban politics|public discourse|elite discourse)\b/.test(
      blob
    )
  ) {
    return "russian-politics";
  }
  if (["human rights watch", "los angeles times", "news24"].includes(source)) {
    return "media-under-pressure";
  }
  return "russian-politics";
};

const selectedSectionLabelById = (sectionId = "") =>
  SELECTED_SECTION_CONFIG.find((section) => section.id === sectionId)?.title || "Selected Work";

const selectedSectionIntroById = (sectionId = "") =>
  SELECTED_SECTION_CONFIG.find((section) => section.id === sectionId)?.intro || "";

const extractYear = (value = "") => {
  const match = String(value || "").trim().match(/^(\d{4})/);
  return match ? match[1] : "";
};

const PLACEHOLDER_TITLE_RE = [
  /^(vedomosti|the moscow times ru|ru\.themoscowtimes|snob|tv rain)$/i,
  /^(signed column in|chronique signee dans|signierter beitrag in|texto firmado en)\b/i,
  /^(interview on|entretien dans|interview in|entrevista en)\b/i,
  /^(author page|autorenprofil|profil d auteur|perfil de autor)\b/i,
  /^(editorial piece|texte editorial|redaktioneller text|texto editorial)$/i,
  /^(magazine piece|texte de magazine|magazintext|texto de revista)$/i,
  /^(interview|interview byline|co-authored report)$/i,
  /\b(record|notice|entry|mirror domain|canonical variant)\b/i,
];

const SMALL_TITLE_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "of",
  "to",
  "in",
  "on",
  "for",
  "at",
  "by",
  "with",
  "from",
  "de",
  "la",
  "el",
  "y",
  "en",
  "von",
  "und",
]);

const toTitleCase = (value = "") =>
  String(value || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((word, idx) => {
      const lowerWord = word.toLowerCase();
      if (idx > 0 && SMALL_TITLE_WORDS.has(lowerWord)) return lowerWord;
      return lowerWord.charAt(0).toUpperCase() + lowerWord.slice(1);
    })
    .join(" ");

const humanizeSourceSlug = (value = "") => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (!/[a-z]/i.test(raw)) return "";
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    decoded = raw;
  }
  decoded = decoded
    .replace(/\.html?$/i, "")
    .replace(/^[a-z]{2}-\d{3}-/i, "")
    .replace(/-a\d+$/i, "")
    .replace(/^\d{3,}-/i, "")
    .replace(/-\d{3,}$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!decoded || decoded.length < 6) return "";
  if (/^\d+(\.phtml)?$/i.test(decoded)) return "";
  const words = decoded.split(/\s+/).filter(Boolean);
  if (words.length < 2) return "";
  if (/^(authors?|profile|selected|entry|tag|posts|opinion|columns|news|articles)$/i.test(decoded)) return "";
  if (/^(klishin|details|interview|about|blog|material)$/i.test(decoded)) return "";
  return toTitleCase(decoded);
};

const extractTitleFromSourceUrl = (sourceUrl = "") => {
  const url = normalizeSourceUrl(sourceUrl);
  if (!url) return "";
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return "";
  }

  const host = String(parsed.hostname || "").toLowerCase();
  const pathname = String(parsed.pathname || "");
  const segments = pathname.split("/").filter(Boolean);
  const last = segments[segments.length - 1] || "";
  const prev = segments[segments.length - 2] || "";

  if (/authors?|author/.test(last) || /authors?|author/.test(prev)) {
    if (host.includes("snob")) return "Snob author page";
    if (host.includes("vedomosti")) return "Vedomosti author page";
    if (host.includes("moscowtimes")) return "The Moscow Times author page";
    return "Author page";
  }

  const fromLast = humanizeSourceSlug(last);
  if (fromLast) return fromLast;
  const fromPrev = humanizeSourceSlug(prev);
  if (fromPrev) return fromPrev;
  return "";
};

const fallbackTitleFromContext = (item = {}) => {
  const source = normalizeText(item?.source || "Source");
  const relation = normalizeText(item?.relation || "").toLowerCase();

  if (/author_profile/.test(relation)) return `${source} author page`;
  if (/interview/.test(relation)) return `Interview in ${source}`;
  if (/opinion|column/.test(relation)) return `Column in ${source}`;
  if (/republic/i.test(source)) return "Republic opinion column";
  if (/open.?space|colta/i.test(source)) return "OpenSpace/Colta co-authored report";
  if (/lenta/i.test(source)) return "Interview in Lenta";
  if (/the village/i.test(source)) return "Interview in The Village";
  if (/the moscow times ru/i.test(source)) return "Column in The Moscow Times RU";
  return `Article in ${source}`;
};

const resolveDisplayTitle = (item = {}) => {
  const cleaned = cleanDisplayTitle(item?.title || "");
  const looksPlaceholder = PLACEHOLDER_TITLE_RE.some((re) => re.test(cleaned));
  if (!looksPlaceholder) return cleaned;

  const recovered = extractTitleFromSourceUrl(item?.url || "");
  if (recovered) return recovered;

  return fallbackTitleFromContext(item);
};

const smartTrim = (text = "", max = 80) => {
  const value = normalizeText(text);
  if (!value) return "";
  if (value.length <= max) return value;
  const clipped = value.slice(0, max).replace(/\s+\S*$/, "").trim();
  return clipped || value.slice(0, max).trim();
};

const trimMetaDescription = (text = "", max = 170) => {
  const value = normalizeText(text);
  if (!value) return "";
  const hasTerminalPunctuation = (candidate = "") => /[.!?](?:["'”’»)\]]*)$/.test(candidate);
  const punctuate = (candidate = "") => (hasTerminalPunctuation(candidate) ? candidate : `${candidate}.`);
  if (punctuate(value).length <= max) return punctuate(value);

  const sentenceEnds = [...value.matchAll(/[.!?](?:["'”’»)\]]*)(?=\s|$)/g)];
  const sentence = sentenceEnds
    .map((match) => value.slice(0, match.index + match[0].length).trim())
    .filter((candidate) => candidate.length <= max)
    .pop();
  if (sentence && sentence.length >= 60) return punctuate(sentence);

  const clipped = value.slice(0, max).replace(/\s*\S+$/, "").trim();
  if (!clipped) return punctuate(value.slice(0, max - 1).trim());
  let clean = clipped.replace(/[,:;–—-]\s*$/, "").trim();
  while (/\s(?:the|a|an|in|on|near|of|to|for|with|and|or|de|du|des|la|le|les|un|une|et|en|sur|el|los|las|del|y|con|para|que|der|das|die|dem|den|mit|für|und|von|zu)$/i.test(clean)) {
    clean = clean.replace(/\s+\S+$/, "").replace(/[,:;–—-]\s*$/, "").trim();
  }
  return punctuate(clean || clipped);
};

const buildPostMetaSourceSuffix = (lang, source = "", date = "") => {
  if (lang === "FR") return `Publié dans ${source}${date ? ` (${date})` : ""}.`;
  if (lang === "DE") return `Veröffentlicht bei ${source}${date ? ` (${date})` : ""}.`;
  if (lang === "ES") return `Publicado en ${source}${date ? ` (${date})` : ""}.`;
  return `Published in ${source}${date ? ` (${date})` : ""}.`;
};

const buildPostMetaDateSuffix = (lang, date = "") => {
  if (lang === "FR") return `Date de publication: ${date}.`;
  if (lang === "DE") return `Veröffentlicht: ${date}.`;
  if (lang === "ES") return `Publicado: ${date}.`;
  return `Published: ${date}.`;
};

const appendMetaSuffixIfFits = (text = "", suffix = "", max = 170) => {
  const base = trimMetaDescription(text, max);
  const cleanSuffix = normalizeText(suffix);
  if (!base || !cleanSuffix) return base;
  const value = normalizeText(`${base} ${cleanSuffix}`);
  return value.length <= max ? value : base;
};


const GENERIC_SOURCE_TITLE_RE =
  /^(?:The Moscow Times(?:\s+(?:RU|EN))?|Vedomosti|Snob|Republic|OpenSpace\/Colta|MEL\.?fm|News24|Wikinews|Lenta|The Village|AdIndex|Ambivert|7x7|RTVI|TV Rain|Freedom House|TEDx\s*\/\s*TED\.com|YouTube\s*\/\s*TED)\s*\(\d{4}-\d{2}-\d{2}\)(?:\s*-\s*.+)?$/i;
const SOURCE_ONLY_TITLE_RE =
  /^(?:The Moscow Times(?:\s+(?:RU|EN))?|Vedomosti|Snob|Republic|OpenSpace\/Colta|MEL\.?fm|News24|Wikinews|Lenta|The Village|AdIndex|Ambivert|7x7|RTVI|TV Rain|Freedom House|TEDx\s*\/\s*TED\.com|YouTube\s*\/\s*TED)$/i;
const buildPostMetaTitle = (item = {}, displayTitle = "") => {
  const source = normalizeText(item?.source || "Publication");
  const topic = normalizeText(item?.topic || "");
  const date = normalizeText(item?.date || "");
  const raw = normalizeText(displayTitle || item?.title || "");
  const looksGeneric =
    !raw ||
    raw.length < 12 ||
    /^untitled$/i.test(raw) ||
    /^entry$/i.test(raw) ||
    GENERIC_SOURCE_TITLE_RE.test(raw) ||
    SOURCE_ONLY_TITLE_RE.test(raw);

  let core = raw;
  if (looksGeneric) {
    if (source && topic) {
      core = `${source}: ${topic}`;
    } else if (source && date) {
      core = `${source} (${date})`;
    } else {
      core = source || "Publication";
    }
  }

  return smartTrim(core, 82);
};

const buildPostMetaDescription = (item = {}) => {
  const lang = normalizeLang(item?.language);
  const source = normalizeText(item?.source || "");
  const date = normalizeText(item?.date || "");
  let value = extractMetaSentence(item) || previewSummary(item) || resolveDisplayTitle(item);
  if (source && !new RegExp(source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i").test(value)) {
    value = appendMetaSuffixIfFits(value, buildPostMetaSourceSuffix(lang, source, date), 170);
  } else if (date && !value.includes(date)) {
    value = appendMetaSuffixIfFits(value, buildPostMetaDateSuffix(lang, date), 170);
  }
  return trimMetaDescription(value, 170);
};

const composeCardMeta = (item = {}) => {
  const source = normalizeText(item?.source || "-");
  return [source, normalizeText(item?.date)].filter(Boolean).join(" • ");
};

const MATERIAL_KIND_LABELS = {
  en: {
    article: "Article",
    analysis: "Analysis",
    commentary: "Commentary",
    essay: "Essay",
    interview: "Interview",
    note: "Note",
    podcast: "Podcast",
    video: "Video",
    expert_comment: "Expert comment",
    reference: "Reference",
  },
  fr: {
    article: "Article",
    analysis: "Analyse",
    commentary: "Commentaire",
    essay: "Essai",
    interview: "Entretien",
    note: "Note",
    podcast: "Podcast",
    video: "Vidéo",
    expert_comment: "Commentaire",
    reference: "Référence",
  },
  de: {
    article: "Artikel",
    analysis: "Analyse",
    commentary: "Kommentar",
    essay: "Essay",
    interview: "Interview",
    note: "Notiz",
    podcast: "Podcast",
    video: "Video",
    expert_comment: "Kommentar",
    reference: "Referenz",
  },
  es: {
    article: "Artículo",
    analysis: "Análisis",
    commentary: "Comentario",
    essay: "Ensayo",
    interview: "Entrevista",
    note: "Nota",
    podcast: "Podcast",
    video: "Video",
    expert_comment: "Comentario",
    reference: "Referencia",
  },
};

const inferMaterialKindKey = (item = {}) => {
  const role = normalizeText(item?.role || "").toLowerCase();
  const blob = [
    item?.material_type,
    item?.format,
    item?.title,
  ]
    .map((value) => String(value || ""))
    .join(" ")
    .toLowerCase();

  if (role === "reference") return "reference";
  if (item.format === "podcasts") return "podcast";
  if (item.format === "video" || /youtube\.com|youtu\.be/.test(item.url || "")) {
    return /\b(?:interview|conversation|podcast)\b/.test(blob) ? "interview" : "video";
  }
  if (role === "quoted") return /\b(?:interview|conversation|feature)\b/.test(blob) ? "interview" : "expert_comment";
  if (/\b(?:interview|conversation|q&a)\b/.test(blob)) return "interview";
  if (/\bessay\b/.test(blob)) return "essay";
  if (/\bcommentary|column|opinion\b/.test(blob)) return "commentary";
  if (/\banalysis|analytical\b/.test(blob)) return "analysis";
  if (/\bnote|notes\b/.test(blob)) return "note";
  return "article";
};

const materialKindLabel = (item = {}, locale = "en") => {
  const normalizedLocale = normalizeLocale(locale, "en");
  const copy = MATERIAL_KIND_LABELS[normalizedLocale] || MATERIAL_KIND_LABELS.en;
  const key = inferMaterialKindKey(item);
  return copy[key] || MATERIAL_KIND_LABELS.en[key] || MATERIAL_KIND_LABELS.en.article;
};

const POST_UI_LABELS = {
  en: {
    continueOnSite: "Continue on site",
    home: "Home",
    biography: "Biography",
    selectedWork: "Selected Work",
    selectedSection: "Selected section:",
    interviews: "Interviews",
    publishedPostsIndex: "Published posts index",
    fullArchive: "Full archive",
    fullArchiveWithDrafts: "Full archive (including drafts)",
    researchArchive: "Publications and interviews",
    archive: "Archive",
    search: "Search",
    contact: "Contact",
    availableLanguages: "Available languages",
    relatedTopic: "Related topic",
    relatedSection: "Related section",
    fromThisSource: "From this source",
    samePeriod: "Same period",
    timelineInThisLanguage: "Timeline in this language",
    timelineFromThisSource: "Timeline from this source",
    recentInThisLanguage: "Recent in this language",
    moreFromThisArchive: "More from this archive",
    readPiece: "Read piece",
    originalSource: "Original source",
    watchVideo: "Watch video",
    newer: "Newer:",
    older: "Older:",
  },
  fr: {
    continueOnSite: "Continuer sur le site",
    home: "Accueil",
    biography: "Biographie",
    selectedWork: "Travaux sélectionnés (archive en anglais)",
    selectedSection: "Section sélectionnée :",
    interviews: "Entretiens",
    publishedPostsIndex: "Index des publications",
    fullArchive: "Archive complète",
    fullArchiveWithDrafts: "Archive complète (brouillons inclus)",
    researchArchive: "Publications et entretiens",
    archive: "Archives",
    search: "Recherche",
    contact: "Contact",
    availableLanguages: "Langues disponibles",
    relatedTopic: "Sujet lié",
    relatedSection: "Section liée",
    fromThisSource: "De cette source",
    samePeriod: "Même période",
    timelineInThisLanguage: "Chronologie dans cette langue",
    timelineFromThisSource: "Chronologie de cette source",
    recentInThisLanguage: "Récent dans cette langue",
    moreFromThisArchive: "Plus dans cette archive",
    readPiece: "Lire le texte",
    originalSource: "Source originale",
    watchVideo: "Voir la vidéo",
    newer: "Plus récent :",
    older: "Plus ancien :",
  },
  de: {
    continueOnSite: "Weiter auf der Website",
    home: "Startseite",
    biography: "Biografie",
    selectedWork: "Ausgewählte Arbeiten (englisches Archiv)",
    selectedSection: "Ausgewählter Abschnitt:",
    interviews: "Interviews",
    publishedPostsIndex: "Index veröffentlichter Beiträge",
    fullArchive: "Vollständiges Archiv",
    fullArchiveWithDrafts: "Vollständiges Archiv (einschließlich Entwürfe)",
    researchArchive: "Publikationen und Interviews",
    archive: "Archiv",
    search: "Suche",
    contact: "Kontakt",
    availableLanguages: "Verfügbare Sprachen",
    relatedTopic: "Verwandtes Thema",
    relatedSection: "Verwandter Abschnitt",
    fromThisSource: "Aus dieser Quelle",
    samePeriod: "Gleicher Zeitraum",
    timelineInThisLanguage: "Chronologie in dieser Sprache",
    timelineFromThisSource: "Chronologie aus dieser Quelle",
    recentInThisLanguage: "Neuere Beiträge in dieser Sprache",
    moreFromThisArchive: "Mehr aus diesem Archiv",
    readPiece: "Text lesen",
    originalSource: "Originalquelle",
    watchVideo: "Video ansehen",
    newer: "Neuer:",
    older: "Älter:",
  },
  es: {
    continueOnSite: "Continuar en el sitio",
    home: "Inicio",
    biography: "Biografía",
    selectedWork: "Trabajo seleccionado (archivo en inglés)",
    selectedSection: "Sección seleccionada:",
    interviews: "Entrevistas",
    publishedPostsIndex: "Índice de publicaciones",
    fullArchive: "Archivo completo",
    fullArchiveWithDrafts: "Archivo completo (incluidos borradores)",
    researchArchive: "Publicaciones y entrevistas",
    archive: "Archivo",
    search: "Búsqueda",
    contact: "Contacto",
    availableLanguages: "Idiomas disponibles",
    relatedTopic: "Tema relacionado",
    relatedSection: "Sección relacionada",
    fromThisSource: "De esta fuente",
    samePeriod: "Mismo período",
    timelineInThisLanguage: "Cronología en este idioma",
    timelineFromThisSource: "Cronología de esta fuente",
    recentInThisLanguage: "Reciente en este idioma",
    moreFromThisArchive: "Más de este archivo",
    readPiece: "Leer el texto",
    originalSource: "Fuente original",
    watchVideo: "Ver video",
    newer: "Más reciente:",
    older: "Anterior:",
  },
};

const postUiLabels = (locale = "en") => POST_UI_LABELS[normalizeLocale(locale, "en")] || POST_UI_LABELS.en;

const sourceActionLabel = (item = {}, locale = "en") => {
  const labels = postUiLabels(locale);
  const source = normalizeText(item?.source || "").toLowerCase();
  const topic = normalizeText(item?.topic || "").toLowerCase();
  const url = normalizeSourceUrl(item?.url || "").toLowerCase();
  const looksVideo =
    item.format === "video" ||
    /\b(youtube|tedx)\b/.test(source) ||
    /\bpublic speaking\b/.test(topic) ||
    /youtube\.com|youtu\.be|ted\.com/.test(url);
  if (looksVideo) return labels.watchVideo;
  if (isReferenceCard(item)) return labels.originalSource;
  return labels.readPiece;
};

const sanitizeSemanticTags = (tags = []) =>
  normalizedArray(tags).filter((tag) => {
    const value = normalizeText(tag).toLowerCase();
    if (!value) return false;
    if (TECHNICAL_TAG_PATTERNS.some((pattern) => pattern.test(value))) return false;
    return true;
  });

const hasMachineText = (text = "") => {
  const value = normalizeText(text);
  if (!value) return false;
  return MACHINE_FRAGMENT_PATTERNS.some((pattern) => pattern.test(value));
};

const quoteCount = (item = {}) => {
  const list = Array.isArray(item?.quotes) ? item.quotes : [item?.quote].filter(Boolean);
  return list.map((x) => normalizeText(x)).filter(Boolean).length;
};

const stripLeadScaffolding = (text = "") =>
  normalizeText(text)
    .replace(
      /^This\s+.+?\s+piece\s+\(\d{4}-\d{2}-\d{2}\)\s+examines\s+a\s+concrete\s+case\s+related\s+to\s+Ilia\s+Klishin\s+and\s+situates\s+the\s+stakes\s+of\s+.+?\.\s*/i,
      ""
    )
    .replace(
      /^In\s+this\s+\d{4}-\d{2}-\d{2}\s+.+?\s+article,\s+the\s+central\s+argument\s+is\s+how\s+/i,
      ""
    )
    .replace(/^Published in .+? this text is mapped as .+?\.\s*/i, "")
    .replace(/^Publie par .+? le \d{4}-\d{2}-\d{2},\s*/i, "")
    .replace(/^Dieser Beitrag in .+? \(\d{4}-\d{2}-\d{2}\)\s+untersucht.+?\.\s*/i, "")
    .replace(/\s*In the \d{4}-\d{2}-\d{2} context, Ilia Klishin connects.+$/i, "")
    .trim();

const splitSentences = (text = "") => {
  const abbreviationDot = "__ABBR_DOT__";
  const prepared = String(text || "")
    .replace(/(?<=[\p{L}\d])\.(?=[\p{L}\d])/gu, abbreviationDot)
    .replace(/\b(?:[A-Z]\.){2,}/g, (match) => match.replace(/\./g, abbreviationDot))
    .replace(/\b(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\./gi, "$1");
  const matches = prepared.match(/[^.!?]+[.!?]+(?:["'”’»)\]]+)?|[^.!?]+$/g);
  if (!Array.isArray(matches)) return [];
  return matches
    .map((sentence) => sentence.replaceAll(abbreviationDot, ".").replace(/\s+/g, " ").trim())
    .filter(Boolean);
};

const hasMachineFragments = (sentence = "") =>
  MACHINE_FRAGMENT_PATTERNS.some((pattern) => pattern.test(String(sentence || "").trim()));

const TEMPLATE_SENTENCE_PATTERNS = [
  /^(la fiche|la carte|der eintrag)\b/i,
  /\bexamines a concrete case related to ilia klishin\b/i,
  /\bexamine un cas concret lie a ilia klishin\b/i,
  /\bexamina un caso concreto vinculado con ilia klishin\b/i,
  /\buntersucht einen konkreten fall mit bezug zu ilia klishin\b/i,
  /\bthe text rebuilds the discussion\b/i,
  /\bla fiche recompone el caso\b/i,
  /\bla carte reconstitue le dossier\b/i,
  /\bder eintrag ordnet das thema\b/i,
  /^im kontext \d{4}-\d{2}-\d{2}\s+verbindet ilia klishin/i,
  /^dans le contexte \d{4}-\d{2}-\d{2}\s+ilia klishin/i,
  /^en el contexto \d{4}-\d{2}-\d{2}\s+ilia klishin/i,
  /^in the \d{4}-\d{2}-\d{2} context,\s+ilia klishin/i,
  /\bis outlined from the source\b/i,
  /\bwith the key contextual markers\b/i,
  /\bthe piece examines .+ through events, actors, and editorial framing\b/i,
];

const SUMMARY_BOILERPLATE_PATTERNS = [
  /\bentry added to include\b/i,
  /\bthe summary gives a clear reference point for later comparisons\b/i,
  /\buseful reference card\b/i,
  /\bthis (?:card|entry|piece) is included as\b/i,
  /\bit is included as\b/i,
  /\bkeep this as\b/i,
  /\bsource record\b/i,
  /\bexternal analytical reference\b/i,
  /\bexternal profile context source\b/i,
  /\binstitutional context source\b/i,
  /\binstitutional record in the wider timeline\b/i,
  /\bconservee? comme source\b/i,
  /\best incluse? comme\b/i,
  /\bdiese? (?:karte|eintrag) .*referenz\b/i,
  /\bals (?:referenz|nachweis|quelle)\b/i,
  /\bfor later comparisons\b/i,
  /\bopen on-site note\b/i,
  /\bdirect link to the original publication\b/i,
  /\bdirectly to the primary source\b/i,
];

const isTemplateSentence = (sentence = "") =>
  TEMPLATE_SENTENCE_PATTERNS.some((pattern) => pattern.test(normalizeText(sentence)));

const isSummaryBoilerplate = (sentence = "") =>
  SUMMARY_BOILERPLATE_PATTERNS.some((pattern) => pattern.test(normalizeText(sentence)));

const normalizeSummarySentence = (sentence = "") =>
  normalizeText(sentence)
    .replace(/\bPublished:\s*\d{4}-\d{2}-\d{2}\.?\s*$/i, "")
    .replace(/\bPublie le\s+\d{4}-\d{2}-\d{2}\.?\s*$/i, "")
    .replace(/\bVeröffentlicht:\s*\d{4}-\d{2}-\d{2}\.?\s*$/i, "")
    .replace(/\bPublicado:\s*\d{4}-\d{2}-\d{2}\.?\s*$/i, "")
    .trim();

const collectCleanSummarySentences = (item = {}, rawText = "", options = {}) => {
  const maxSentences = Number.isFinite(options.maxSentences) ? options.maxSentences : 2;
  const cleaned = stripLeadScaffolding(normalizeText(rawText || "")) || normalizeText(rawText || "");
  const unique = new Set();
  const sentences = [];

  for (const sentence of splitSentences(cleaned)) {
    const value = normalizeSummarySentence(sentence);
    if (!value) continue;
    if (value.length < 24) continue;
    if (hasMachineFragments(value)) continue;
    if (isTemplateSentence(value)) continue;
    if (isSummaryBoilerplate(value)) continue;
    const key = value.toLowerCase();
    if (unique.has(key)) continue;
    unique.add(key);
    sentences.push(value);
    if (sentences.length >= Math.max(1, maxSentences)) break;
  }

  return sentences;
};

const finalizeSummaryText = (sentences = [], fallback = "") => {
  const preview = normalizeText(sentences.join(" ")) || normalizeText(fallback);
  if (!preview) return "";
  if (preview.length <= 320) {
    return /[.!?](?:["'”’»)\]]*)$/.test(preview) ? preview : `${preview}.`;
  }

  const boundedSentences = splitSentences(preview);
  if (boundedSentences.length > 1) {
    let joined = "";
    for (const sentence of boundedSentences) {
      const next = normalizeText(`${joined} ${sentence}`.trim());
      if (next.length > 320) break;
      joined = next;
    }
    if (joined) return /[.!?](?:["'”’»)\]]*)$/.test(joined) ? joined : `${joined}.`;
  }

  const clauses = preview.split(/(?<=[,;:])\s+/).map((part) => normalizeText(part)).filter(Boolean);
  if (clauses.length > 1) {
    let joined = "";
    for (const clause of clauses) {
      const next = normalizeText(`${joined} ${clause}`.trim());
      if (next.length > 320) break;
      joined = next;
    }
    if (joined && joined.length >= 80) {
      const clean = joined.replace(/[,:;]\s*$/, "").trim();
      return /[.!?](?:["'”’»)\]]*)$/.test(clean) ? clean : `${clean}.`;
    }
  }

  const fallbackValue = normalizeText(fallback);
  if (fallbackValue && fallbackValue.length <= 320) {
    return /[.!?](?:["'”’»)\]]*)$/.test(fallbackValue) ? fallbackValue : `${fallbackValue}.`;
  }

  return /[.!?](?:["'”’»)\]]*)$/.test(preview) ? preview : `${preview}.`;
};

const extractMetaSentence = (item = {}) => {
  const pools = [item?.summary, item?.digest, item?.value_context];
  for (const pool of pools) {
    const cleaned = stripLeadScaffolding(normalizeText(pool || ""));
    if (!cleaned) continue;
    for (const sentence of splitSentences(cleaned)) {
      const value = normalizeSummarySentence(sentence);
      if (!value || value.length < 40) continue;
      if (hasMachineFragments(value)) continue;
      if (isTemplateSentence(value)) continue;
      if (isSummaryBoilerplate(value)) continue;
      return value;
    }
  }
  return "";
};


const previewSummary = (item = {}, options = {}) => {
  const raw = normalizeText(item?.digest || item?.summary || "");
  if (!raw) return "";
  const maxSentences = Number.isFinite(options?.maxSentences) ? options.maxSentences : 2;
  const sentences = collectCleanSummarySentences(item, raw, { maxSentences });
  return finalizeSummaryText(sentences, "");
};


const sanitizeSelectedIntro = (text = "", item = {}) => {
  let value = finalizeSummaryText(collectCleanSummarySentences(item, text, { maxSentences: 2 }), "");
  if (!value) return "";

  const markerPatterns = [
    /\bThis card summarizes\b/i,
    /\bEntry added to include\b/i,
    /\bThis card is included as\b/i,
    /\bIt is included as\b/i,
  ];

  value = value
    .replace(/\bEntry added to include[^.]*\.\s*/gi, "")
    .replace(/\bThis card is included as[^.]*\.\s*/gi, "")
    .replace(/\bThis card summarizes\b[^.]*\.\s*/gi, "")
    .replace(/\bIt is included as[^.]*\.\s*/gi, "")
    .replace(/\bReference card\b[^.]*\.\s*/gi, "")
    .replace(/\bThe card is included as\b[^.]*\.\s*/gi, "")
    .trim();

  for (const re of markerPatterns) {
    const hit = value.match(re);
    if (!hit || typeof hit.index !== "number") continue;
    value = value.slice(0, hit.index).trim();
  }

  if (markerPatterns.some((re) => re.test(value))) {
    value = "";
  }

  if (!value || value.length < 24) {
    return "";
  }

  return value;
};

const pickCardQuote = (item = {}) => {
  const candidates =
    Array.isArray(item?.quotes) && item.quotes.length > 0
      ? item.quotes
      : [item?.quote].filter(Boolean);
  for (const raw of candidates) {
    const value = normalizeText(raw);
    if (!value) continue;
    if (hasMachineFragments(value)) continue;
    const quoteCore = value
      .replace(/^["'“”]+|["'“”]+$/g, "")
      .replace(/\s*[-–—]\s*[^-–—]+$/g, "")
      .trim();
    const quoteComparable = quoteCore.toLowerCase().replace(/[^a-z0-9]+/g, "");
    const titleComparable = String(item?.title || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    if (quoteComparable && titleComparable) {
      const shorter = Math.min(quoteComparable.length, titleComparable.length);
      const longer = Math.max(quoteComparable.length, titleComparable.length);
      const mostlySame = shorter > 10 && longer > 0 && shorter / longer >= 0.8;
      if (
        quoteComparable === titleComparable ||
        (mostlySame && (quoteComparable.includes(titleComparable) || titleComparable.includes(quoteComparable)))
      ) {
        continue;
      }
    }
    return value;
  }
  return "";
};

const escapeRegExp = (value = "") => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const lower = (value = "") => String(value || "").replace(/\s+/g, " ").trim().toLowerCase();

const normalizeLang = (value = "") => {
  const lang = String(value || "").trim().toUpperCase();
  if (LANGS.includes(lang)) return lang;
  return "EN";
};

const parseDateForSort = (value = "") => {
  const ts = Date.parse(String(value || ""));
  return Number.isNaN(ts) ? 0 : ts;
};

const sortEntriesByDateDesc = (a, b) => {
  const delta = parseDateForSort(b?.item?.date) - parseDateForSort(a?.item?.date);
  if (delta !== 0) return delta;
  return String(a?.item?.id || "").localeCompare(String(b?.item?.id || ""));
};

const sortHreflangAlternates = (items) =>
  items
    .slice()
    .sort((a, b) => {
      const aPos = HREFLANG_ORDER.indexOf(a.hreflang);
      const bPos = HREFLANG_ORDER.indexOf(b.hreflang);
      return (aPos === -1 ? 99 : aPos) - (bPos === -1 ? 99 : bPos);
    });

const buildContentTranslationMaps = (items = []) => {
  const idToCluster = new Map();
  const idToContentId = new Map();
  const contentIdToCluster = new Map();
  const claimedIds = new Set();

  const assignCluster = (contentId, rawCluster = {}) => {
    const normalizedCluster = {};
    for (const [rawLang, rawId] of Object.entries(rawCluster || {})) {
      const lang = normalizeLang(rawLang);
      const id = String(rawId || "").trim();
      if (!id) continue;
      if (!normalizedCluster[lang]) normalizedCluster[lang] = id;
    }

    const clusterIds = Object.values(normalizedCluster).filter(Boolean);
    if (clusterIds.length === 0) return;

    const stableContentId = String(contentId || "").trim() || `content:${clusterIds.slice().sort()[0]}`;
    contentIdToCluster.set(stableContentId, normalizedCluster);
    for (const id of clusterIds) {
      idToCluster.set(id, normalizedCluster);
      idToContentId.set(id, stableContentId);
      claimedIds.add(id);
    }
  };

  for (const item of items) {
    const itemId = String(item?.id || "").trim();
    if (!itemId || claimedIds.has(itemId)) continue;

    const cluster = { [normalizeLang(item?.language)]: itemId };
    for (const [rawLang, rawId] of Object.entries(item?.copies || {})) {
      const lang = normalizeLang(rawLang);
      const id = String(rawId || "").trim();
      if (!id) continue;
      cluster[lang] = id;
    }
    if (Object.keys(cluster).length > 1 || Object.keys(item?.copies || {}).length > 0) {
      const preferredClusterId = String(cluster.EN || itemId || "").trim();
      assignCluster(`content:${preferredClusterId}`, cluster);
    }
  }

  const registryGroups = new Map();
  for (const item of items) {
    const id = String(item?.id || "").trim();
    const registryId = String(item?.registry_id ?? "").trim();
    if (!id || !registryId || claimedIds.has(id)) continue;
    if (!registryGroups.has(registryId)) registryGroups.set(registryId, {});
    const group = registryGroups.get(registryId);
    const lang = normalizeLang(item?.language);
    if (!group[lang]) group[lang] = id;
  }

  for (const [registryId, cluster] of registryGroups.entries()) {
    assignCluster(`registry:${registryId}`, cluster);
  }

  for (const item of items) {
    const id = String(item?.id || "").trim();
    if (!id || claimedIds.has(id)) continue;
    assignCluster(`content:${id}`, { [normalizeLang(item?.language)]: id });
  }

  return { idToCluster, idToContentId, contentIdToCluster };
};

const buildLanguageClusters = (items) => buildContentTranslationMaps(items).idToCluster;

const languagePriorityRank = (lang = "") => {
  const normalized = normalizeLang(lang);
  const idx = LANGUAGE_PRIORITY.indexOf(normalized);
  return idx === -1 ? 99 : idx;
};

const buildEntryGroupKey = (entry, idToCluster) => {
  const item = entry?.item || {};
  const itemId = String(item?.id || "").trim();
  const cluster = idToCluster?.get(itemId);
  if (cluster) {
    const clusterIds = Object.values(cluster)
      .map((id) => String(id || "").trim())
      .filter(Boolean)
      .sort();
    if (clusterIds.length > 0) return `cluster:${clusterIds.join("|")}`;
  }

  const registry = String(item?.registry_id || "").trim();
  if (registry) return `registry:${registry}`;

  const sourceUrl = normalizeSourceUrl(item?.url || "");
  if (sourceUrl) return `source:${sourceUrl.toLowerCase()}`;

  return `fallback:${lower(item?.source)}|${String(item?.date || "").trim()}|${lower(item?.title)}`;
};

const pickGroupRepresentative = (entries = []) =>
  entries
    .slice()
    .sort((a, b) => {
      const langDelta = languagePriorityRank(a?.item?.language) - languagePriorityRank(b?.item?.language);
      if (langDelta !== 0) return langDelta;
      return sortEntriesByDateDesc(a, b);
    })[0];

const groupEntriesForListing = (entries = [], idToCluster = new Map()) => {
  const buckets = new Map();
  for (const entry of entries) {
    const key = buildEntryGroupKey(entry, idToCluster);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(entry);
  }

  const groups = [];
  for (const [key, groupEntries] of buckets.entries()) {
    const representative = pickGroupRepresentative(groupEntries);
    if (!representative) continue;
    const variants = groupEntries
      .slice()
      .sort((a, b) => languagePriorityRank(a?.item?.language) - languagePriorityRank(b?.item?.language))
      .map((entry) => ({
        language: normalizeLang(entry?.item?.language),
        postPath: entry.postPath,
        id: String(entry?.item?.id || "").trim(),
      }))
      .filter((variant, idx, arr) => arr.findIndex((x) => x.language === variant.language) === idx);
    groups.push({ key, representative, entries: groupEntries, variants });
  }

  return groups.sort((a, b) => sortEntriesByDateDesc(a.representative, b.representative));
};

const getAlternatesForItem = (item, idToPostPath, idToCluster, idToStatus = new Map(), onlyPublished = false) => {
  const itemId = String(item?.id || "").trim();
  const selfLang = toHtmlLang(item?.language);
  const cluster = idToCluster.get(itemId) || { [normalizeLang(item?.language)]: itemId };
  const rawAlternates = [];

  for (const [clusterLang, clusterId] of Object.entries(cluster)) {
    if (onlyPublished) {
      const pageClass = String(idToStatus.get(clusterId) || "").toLowerCase();
      if (pageClass !== PAGE_CLASS.INDEXABLE) continue;
    }
    const postPath = idToPostPath.get(clusterId);
    if (!postPath) continue;
    rawAlternates.push({
      hreflang: toHtmlLang(clusterLang),
      href: canonicalUrl(`posts/${postPath}`),
      id: clusterId,
    });
  }

  if (!rawAlternates.some((alt) => alt.id === itemId)) {
    const selfPath = idToPostPath.get(itemId);
    if (selfPath) {
      rawAlternates.push({
        hreflang: selfLang,
        href: canonicalUrl(`posts/${selfPath}`),
        id: itemId,
      });
    }
  }

  const dedupe = new Map();
  for (const alt of rawAlternates) {
    const key = `${alt.hreflang}::${alt.href}`;
    if (!dedupe.has(key)) dedupe.set(key, alt);
  }
  const alternates = sortHreflangAlternates([...dedupe.values()]);

  const preferredXDefaultId = String(cluster.EN || itemId || "").trim();
  const preferredPath = idToPostPath.get(preferredXDefaultId) || idToPostPath.get(itemId);
  const xDefaultHref = preferredPath ? canonicalUrl(`posts/${preferredPath}`) : null;

  return { alternates, xDefaultHref };
};

const buildCardAlternatesForItem = (item, idToPostPath, idToCluster, idToStatus = new Map(), onlyPublished = false) => {
  const { alternates, xDefaultHref } = getAlternatesForItem(item, idToPostPath, idToCluster, idToStatus, onlyPublished);
  const locales = alternates.map((alt) => String(alt.hreflang || "").trim().toLowerCase()).filter(Boolean);
  return {
    alternates: alternates.map((alt) => ({
      locale: String(alt.hreflang || "").trim().toLowerCase(),
      href: alt.href,
    })),
    available_locales: [...new Set(locales)],
    x_default: xDefaultHref || "",
  };
};

const buildHeadHreflangLinks = (alternates, xDefaultHref) => {
  const out = [];
  for (const alt of alternates) {
    out.push(`<link rel="alternate" hreflang="${alt.hreflang}" href="${alt.href}" />`);
  }
  if (xDefaultHref) {
    out.push(`<link rel="alternate" hreflang="${X_DEFAULT}" href="${xDefaultHref}" />`);
  }
  return out.join("\n    ");
};

const buildCoreEntities = (lang = "en") => {
  const person = {
    "@type": "Person",
    "@id": PERSON_ID,
    name: PERSON_NAME,
    alternateName: PERSON_ALT_NAMES,
    identifier: { "@type": "PropertyValue", propertyID: "Wikidata", value: "Q21640264" },
    url: canonicalUrl("index.html"),
    image: {
      "@type": "ImageObject",
      "@id": `${PERSON_ID}-portrait`,
      url: PERSON_IMAGE_URL,
      contentUrl: PERSON_IMAGE_URL,
      width: Number(SOCIAL_IMAGE_WIDTH),
      height: Number(SOCIAL_IMAGE_HEIGHT),
      caption: "Portrait of Ilia Klishin",
    },
    description: PERSON_LOCALES[lang].description,
    jobTitle: PERSON_LOCALES[lang].jobTitle,
    homeLocation: {
      "@type": "Place",
      name: "Vilnius, Lithuania",
    },
    knowsAbout: PERSON_KNOWS_ABOUT,
    worksFor: {
      "@type": "Organization",
      name: "KF Agency",
      url: "https://kf.agency/",
    },
    affiliation: PERSON_AFFILIATIONS,
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "MGIMO University",
    },
    sameAs: PERSON_SAME_AS,
  };
  const organization = {
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: SITE_PUBLISHER_NAME,
    url: canonicalUrl("index.html"),
    founder: { "@id": PERSON_ID },
  };
  const website = {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    url: canonicalUrl("index.html"),
    inLanguage: SITE_LANGUAGES,
    publisher: { "@id": ORGANIZATION_ID },
    about: { "@id": PERSON_ID },
    hasPart: WEBSITE_HAS_PART.map((id) => ({ "@id": id })),
    potentialAction: {
      "@type": "SearchAction",
      target: `${canonicalUrl("search/index.html")}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
  return { person, organization, website };
};

const buildBreadcrumbList = (id, items = []) => ({
  "@type": "BreadcrumbList",
  "@id": id,
  itemListElement: items.map((item, idx) => ({
    "@type": "ListItem",
    position: idx + 1,
    name: item.name,
    item: item.url,
  })),
});

const normalizeSearchUrl = (href = "") => {
  const raw = String(href || "").trim();
  if (!raw) return canonicalUrl("selected/index.html");
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith("//")) return `https:${raw}`;
  if (raw.startsWith("/")) return canonicalUrl(raw.slice(1));
  return canonicalUrl(raw);
};

const normalizeCardRole = (value = "") => {
  const raw = String(value || "").trim().toLowerCase();
  if (raw === CONTENT_ROLE.AUTHORED || raw === "author") return CONTENT_ROLE.AUTHORED;
  if (raw === CONTENT_ROLE.QUOTED || raw === "expert_quote") return CONTENT_ROLE.QUOTED;
  if (raw === CONTENT_ROLE.REFERENCE || raw === "mention") return CONTENT_ROLE.REFERENCE;
  return CONTENT_ROLE.REFERENCE;
};

const buildRoleBadgeSpec = (value = "") => {
  const role = normalizeCardRole(value);
  if (role === CONTENT_ROLE.AUTHORED) {
    return { role, label: "Authored", cssClass: "work-role-badge-authored" };
  }
  if (role === CONTENT_ROLE.QUOTED) {
    return { role, label: "Expert comment", cssClass: "work-role-badge-quoted" };
  }
  return { role, label: "Reference", cssClass: "work-role-badge-reference" };
};

const buildSelectedCardHtml = (entry, idToPostPath = new Map()) => {
  const item = entry?.item || {};
  const displayTitle = htmlEscape(resolveDisplayTitle(item));
  const intro = htmlEscape(sanitizeSelectedIntro(previewSummary(item), item));
  const source = htmlEscape(normalizeText(item?.source || "-"));
  const date = htmlEscape(normalizeText(item?.date || "-"));
  const badge = buildRoleBadgeSpec(item?.role);
  const digestHref = canonicalUrl(`posts/${idToPostPath.get(item?.id) || entry?.postPath || ""}`);
  const sourceHrefRaw = publicSourceUrl(item?.url || "");
  const sourceLink =
    sourceHrefRaw && sourceHrefRaw !== digestHref
      ? `<a href="${htmlEscape(sourceHrefRaw)}" target="_blank" rel="noopener noreferrer">Original source</a>`
      : "";

  return `          <article class="work-card" data-role="${badge.role}" data-status="${htmlEscape(String(item?.status || CONTENT_STATUS.PUBLISHED))}" data-surface="${htmlEscape(String(item?.surface || CONTENT_SURFACE.PUBLIC))}">
            <p class="work-role"><span class="work-role-badge ${badge.cssClass}">${badge.label}</span></p>
            <h3><a class="work-title-link" href="${htmlEscape(digestHref)}">${displayTitle}</a></h3>
            <p class="work-intro">${intro}</p>
            <p class="work-meta"><strong>Publication:</strong> ${source}</p>
            <p class="work-meta"><strong>Date:</strong> ${date}</p>
            <p class="work-meta"><a href="${htmlEscape(digestHref)}">Open on-site note</a>${sourceLink ? ` · ${sourceLink}` : ""}</p>
          </article>`;
};

const buildCuratedSectionEntries = (scopedEntries = [], section = {}, usedIds = new Set()) => {
  const byId = new Map();
  for (const entry of scopedEntries) {
    const id = String(entry?.item?.id || "").trim();
    if (id) byId.set(id, entry);
  }

  const picked = [];
  const addEntry = (entry) => {
    const id = String(entry?.item?.id || "").trim();
    if (!entry || !id || usedIds.has(id) || picked.some((candidate) => candidate?.item?.id === id)) return;
    picked.push(entry);
  };

  for (const id of section.itemIds || []) {
    addEntry(byId.get(id));
    if (picked.length >= SELECTED_SECTION_CARD_LIMIT) break;
  }

  if (picked.length < SELECTED_SECTION_CARD_LIMIT) {
    for (const entry of scopedEntries) {
      if (classifySelectedSection(entry?.item) !== section.id) continue;
      addEntry(entry);
      if (picked.length >= SELECTED_SECTION_CARD_LIMIT) break;
    }
  }

  for (const entry of picked) {
    const id = String(entry?.item?.id || "").trim();
    if (id) usedIds.add(id);
  }

  return picked;
};

const writeProfessionalPages = async () => {
  for (const [file, page] of PROFESSIONAL_PAGES) {
    const navigation = Array.from(PROFESSIONAL_PAGES, ([target, item]) =>
      `<a href="/${target.replace(/index\.html$/, "")}"${target === file ? ' aria-current="page"' : ""}>${htmlEscape(item.label)}</a>`);
    const rows = page.sections.map(({ id, heading, text, detail, links }) => {
      const reading = links.map(([label, url]) => `<a href="${htmlEscape(url)}">${htmlEscape(label)}</a>`);
      return `      <section id="${id}">
        <h2>${htmlEscape(heading)}</h2>
        <div>
          <p>${htmlEscape(text)}</p>${detail ? `\n          <p>${htmlEscape(detail)}</p>` : ""}
          <p class="practice-links">${reading.join(" ")}</p>
        </div>
      </section>`;
    });
    const target = path.join(siteDir, file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${htmlEscape(page.title)} | Ilia Klishin</title>
    <meta name="description" content="${htmlEscape(page.description)}" />
    <link rel="stylesheet" href="/styles.css" />
    <link rel="stylesheet" href="/professional.css" />
  </head>
  <body>
    ${renderReaderHeader()}
    <main class="page practice">
      <nav aria-label="Professional work">${navigation.join(" ")}</nav>
      <h1>${htmlEscape(page.title)}</h1>
      <p class="practice-intro">${htmlEscape(page.intro)}</p>
${rows.join("\n")}
      <div class="practice-contact">
        <p>${htmlEscape(page.invitation)}</p>
        <div class="practice-links">
          <a href="mailto:ilyaklishin@gmail.com?subject=${encodeURIComponent(page.subject)}">${htmlEscape(page.action)}</a>
          <a href="/contact/">Other ways to get in touch</a>
        </div>
      </div>
    </main>
    ${renderReaderFooter()}
  </body>
</html>
`, "utf8");
  }
};

const writeEditorialTopics = async (entries) => {
  const byId = new Map(entries.map((entry) => [entry.item.id, entry]));
  for (const [file, topic] of TOPIC_PAGES) {
    const works = topic.items.map((id) => {
      const entry = byId.get(id);
      if (!entry || entry.item.locale !== "en" || !isPublicRenderableItem(entry.item) ||
          normalizeCardRole(entry.item.role) !== CONTENT_ROLE.AUTHORED || !publicSourceUrl(entry.item.url)) {
        throw new Error(`Invalid publication in ${file}: ${id}`);
      }
      return entry;
    });
    const list = {
      "@type": "ItemList",
      "@id": canonicalUrl(file) + "#reading",
      name: topic.title + ": writing by Ilia Klishin",
      numberOfItems: works.length,
      itemListElement: works.map((entry, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: resolveDisplayTitle(entry.item),
        url: homeEntryInternalPostUrl(entry),
      })),
    };
    const articles = works.map((entry) => {
      const { item } = entry;
      const edition = item.translation;
      const original = publicSourceUrl(item.url);
      const language = item.sourceLanguage?.toUpperCase() || "EN";
      return `        <article class="work-card">
          <h3><a class="work-title-link" href="${htmlEscape(homeEntryInternalPostUrl(entry))}">${htmlEscape(resolveDisplayTitle(item))}</a></h3>
          <p>${htmlEscape(previewSummary(item))}</p>
          <p class="work-meta">${htmlEscape(item.source)} · <time datetime="${htmlEscape(item.date)}">${htmlEscape(item.date)}</time> · <a href="${htmlEscape(original)}">Original (${htmlEscape(language)})</a>${edition ? ` · <a href="${htmlEscape(edition.url)}" hreflang="${htmlEscape(edition.language)}">${htmlEscape(edition.language.toUpperCase())} translation</a>` : ""}</p>
        </article>`;
    });
    const further = topic.further.map(([label, url]) =>
      `          <li><a href="${htmlEscape(url)}">${htmlEscape(label)}</a></li>`);
    const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${htmlEscape(topic.title)} | Ilia Klishin</title>
    <meta name="description" content="${htmlEscape(topic.description)}" />
    <link rel="stylesheet" href="/styles.css" />
    <link rel="stylesheet" href="/selected/selected.css" />
    <script type="application/ld+json">${JSON.stringify(list).replaceAll("<", "\\u003c")}</script>
  </head>
  <body>
    ${renderReaderHeader()}
    <main class="page selected-page">
      <section class="selected-hero">
        <h1>${htmlEscape(topic.title)}</h1>
        <p>${htmlEscape(topic.intro)}</p>
        <h2>${htmlEscape(topic.heading)}</h2>
        <p>${htmlEscape(topic.context)}</p>
      </section>
      <section class="cluster">
        <h2>Writing by <a href="/bio/">Ilia Klishin</a></h2>
${articles.join("\n")}
      </section>
      <section class="cluster">
        <h2>Further reading</h2>
        <ul>
${further.join("\n")}
          <li><a href="/selected/#${topic.section}">Selected work by subject</a></li>
        </ul>
      </section>
    </main>
    ${renderReaderFooter()}
  </body>
</html>
`;
    const target = path.join(siteDir, file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, html, "utf8");
  }
};

const buildSelectedSectionsHtml = (entries, idToPostPath = new Map()) => {
  const scoped = entries
    .filter((entry) => entry?.item?.locale === "en")
    .filter((entry) => isPublicRenderableItem(entry?.item))
    .filter((entry) => isShowcaseCandidate(entry?.item))
    .filter((entry) => !isInterviewLike(entry?.item))
    .slice()
    .sort(sortEntriesByDateDesc);

  const usedIds = new Set();
  const sections = SELECTED_SECTION_CONFIG.map((section) => {
    const topic = EDITORIAL_TOPICS.find((item) => item.section === section.id);
    const cards = buildCuratedSectionEntries(scoped, section, usedIds);
    if (cards.length === 0) return "";
    const cardsHtml = cards.map((entry) => buildSelectedCardHtml(entry, idToPostPath)).join("\n\n");

    return `<section class="cluster" id="${section.id}">
        <div class="cluster-copy">
          <h2>${section.title}</h2>
          <p class="cluster-intro">${section.intro}</p>
          <a href="/${topic.slug}/">${htmlEscape(topic.title)}</a>
        </div>
        <div class="cluster-grid">
${cardsHtml}
        </div>
      </section>`;
  }).filter(Boolean);

  return {
    html: sections.join("\n\n"),
    itemCount: scoped.length,
  };
};

const buildSelectedEditorialRoutesSchema = (entries, idToPostPath = new Map()) => {
  const scoped = entries
    .filter((entry) => entry?.item?.locale === "en")
    .filter((entry) => isPublicRenderableItem(entry?.item))
    .filter((entry) => isShowcaseCandidate(entry?.item))
    .filter((entry) => !isInterviewLike(entry?.item))
    .slice()
    .sort(sortEntriesByDateDesc);

  const usedIds = new Set();
  const routeItems = [];
  for (const section of SELECTED_SECTION_CONFIG) {
    const cards = buildCuratedSectionEntries(scoped, section, usedIds);
    for (const entry of cards) {
      routeItems.push({ section, entry });
    }
  }

  return {
    "@type": "ItemList",
    "@id": `${canonicalUrl("selected/index.html")}#editorial-routes`,
    name: "Selected editorial routes",
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    numberOfItems: routeItems.length,
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": PERSON_ID },
    itemListElement: routeItems.map(({ section, entry }, index) => {
      const item = entry?.item || {};
      const id = String(item?.id || "").trim() || entry?.postPath?.replace(/\.html$/i, "");
      const role = normalizeCardRole(item?.role);
      const digestHref = canonicalUrl(`posts/${idToPostPath.get(id) || entry?.postPath || ""}`);
      const sourceHref = publicSourceUrl(item?.url || "");
      const source = normalizeText(item?.source || "");
      const work = {
        "@type": "CreativeWork",
        name: resolveDisplayTitle(item),
        url: digestHref,
        description: sanitizeSelectedIntro(previewSummary(item), item) || undefined,
        datePublished: normalizeText(item?.date || "") || undefined,
        publisher: source
          ? {
              "@type": "Organization",
              name: source,
            }
          : undefined,
        isBasedOn: sourceHref || undefined,
        genre: [section.title, role, materialKindLabel(item, "en")].filter(Boolean),
      };

      if (role === CONTENT_ROLE.AUTHORED) {
        work.author = { "@id": PERSON_ID };
      } else {
        work.about = { "@id": PERSON_ID };
      }

      return {
        "@type": "ListItem",
        position: index + 1,
        item: work,
      };
    }),
  };
};

const buildSelectedAllDefaultState = (entries, idToPostPath = new Map()) => {
  const items = entries
    .filter(({ item }) => !item.translation?.noteId)
    .filter((entry) => normalizeLang(entry?.item?.language) === "EN")
    .filter((entry) => isPublicRenderableItem(entry?.item))
    .filter((entry) => normalizeCardRole(entry?.item?.role) === CONTENT_ROLE.AUTHORED)
    .filter((entry) => isShowcaseCandidate(entry?.item))
    .filter((entry) => !isInterviewLike(entry?.item))
    .slice()
    .sort(sortEntriesByDateDesc)
    .map((entry) => {
      const item = entry?.item || {};
      const id = String(item?.id || "").trim() || entry.postPath.replace(/\.html$/i, "");
      const url = canonicalUrl(`posts/${idToPostPath.get(id) || entry.postPath}`);
      const sourceUrl = publicSourceUrl(item?.url || "");
      return {
        id,
        date: normalizeText(item?.date || ""),
        source: normalizeText(item?.source || ""),
        role: CONTENT_ROLE.AUTHORED,
        title: resolveDisplayTitle(item),
        summary: sanitizeSelectedIntro(previewSummary(item, { maxSentences: 2 }), item),
        originalEdition: item.originalEdition,
        url,
        sourceUrl,
      };
    });

  const initialItems = items.slice(0, SELECTED_INITIAL_RENDER_LIMIT);
  const cardsHtml = initialItems
    .map((item, index) => {
      const sourceLink =
        item.sourceUrl && item.sourceUrl !== item.url
          ? item.originalEdition
            ? ` · <a href="${htmlEscape(item.sourceUrl)}" hreflang="en">English</a> · <a href="${htmlEscape(item.originalEdition.url)}" hreflang="ru">Original (RU)</a>`
            : ` · <a href="${htmlEscape(item.sourceUrl)}" target="_blank" rel="noopener noreferrer">Original source</a>`
          : "";
      const featuredClass = index === 0 ? " selected-all-card-featured" : "";
      const typeLabel = htmlEscape(materialKindLabel(item, "en"));
      const summary = htmlEscape(
        sanitizeSelectedIntro(previewSummary(item, { maxSentences: index === 0 ? 2 : 1 }), item) || "No summary available."
      );

      return `          <article class="selected-all-card${featuredClass}" data-role="authored">
            <p class="selected-all-meta">${htmlEscape(`${item.date || "-"} · ${item.source || "Source"}`)}</p>
            <p class="selected-all-role"><span class="role-badge role-badge-authored">Authored</span><span class="selected-all-type">${typeLabel}</span></p>
            <h3><a href="${htmlEscape(item.url)}">${htmlEscape(item.title || "Untitled")}</a></h3>
            <p class="selected-all-summary">${summary}</p>
            <p class="selected-all-cta"><a href="${htmlEscape(item.url)}">${selectedPrimaryCtaLabel(item.url)}</a>${sourceLink}</p>
          </article>`;
    })
    .join("\n");

  return {
    countText: `${initialItems.length} of ${items.length} shown · Authored`,
    gridHtml: cardsHtml,
  };
};

const isSelectedOnSitePostUrl = (value = "") => {
  const raw = normalizeText(value);
  if (!raw) return false;
  if (/^\/posts\//i.test(raw)) return true;
  try {
    const url = new URL(raw, baseUrl);
    return /(^|\.)klishin\.work$/i.test(url.hostname) && /^\/posts\//i.test(url.pathname);
  } catch {
    return false;
  }
};

const selectedPrimaryCtaLabel = (url = "") => (isSelectedOnSitePostUrl(url) ? "Open on-site note" : "Open material");

const dedupeSelectedArchiveItems = (items = []) => {
  const byUrl = new Map();
  for (const item of items) {
    const key = normalizeText(item?.url || item?.sourceUrl || item?.title).toLowerCase();
    if (!key) continue;

    const existing = byUrl.get(key);
    if (!existing) {
      byUrl.set(key, item);
      continue;
    }

    const existingScore = (existing.format !== "text" ? 2 : 0) + (existing.summary?.length || 0);
    const nextScore = (item.format !== "text" ? 2 : 0) + (item.summary?.length || 0);
    if (nextScore > existingScore) {
      byUrl.set(key, item);
    }
  }
  return Array.from(byUrl.values());
};

const buildSelectedArchiveSchemaSummary = (entries = [], idToPostPath = new Map(), publicInterviews = { items: [] }) => {
  const digestItems = entries
    .filter(({ item }) => !item.translation?.noteId)
    .filter((entry) => normalizeLang(entry?.item?.language) === "EN")
    .filter((entry) => isPublicRenderableItem(entry?.item))
    .map((entry) => {
      const item = entry?.item || {};
      const id = String(item?.id || "").trim() || entry.postPath.replace(/\.html$/i, "");
      return {
        title: resolveDisplayTitle(item),
        role: normalizeCardRole(item?.role),
        summary: normalizeText(item?.summary || item?.digest || ""),
        url: canonicalUrl(`posts/${idToPostPath.get(id) || entry.postPath}`),
        originalNote: item.originalEdition?.noteUrl,
        sourceUrl: publicSourceUrl(item?.url || ""),
        format: item.format || "text",
      };
    })
    .filter((item) => item.title && item.url);

  const interviewItems = (Array.isArray(publicInterviews?.items) ? publicInterviews.items : [])
    .filter((item) => String(item?.status || "").toLowerCase() === "published")
    .filter((item) => String(item?.surface || "").toLowerCase() === "public")
    .filter((item) => String(item?.locale || "").toLowerCase() === "en")
    .map((item) => ({
      title: normalizeText(item?.title || ""),
      role: normalizeCardRole(item?.role || CONTENT_ROLE.QUOTED),
      summary: normalizeText(item?.description || ""),
      url: normalizeText(item?.url || ""),
      sourceUrl: normalizeText(item?.source_url || item?.url || ""),
      format: normalizeInterviewFormatTokens(item?.format || "").includes("podcasts")
        ? "podcasts"
        : normalizeInterviewFormatTokens(item?.format || "").includes("video")
          ? "video"
          : "text",
    }))
    .filter((item) => item.title && item.url);

  const combined = dedupeSelectedArchiveItems([...digestItems, ...interviewItems]);
  const counts = {
    authored: combined.filter((item) => normalizeCardRole(item.role) === CONTENT_ROLE.AUTHORED).length,
    quoted: combined.filter((item) => normalizeCardRole(item.role) === CONTENT_ROLE.QUOTED).length,
    reference: combined.filter((item) => normalizeCardRole(item.role) === CONTENT_ROLE.REFERENCE).length,
  };

  return {
    total: combined.length,
    counts,
    items: combined,
  };
};

const buildSelectedAllSectionHtml = (entries, idToPostPath = new Map(), archiveItems = []) => {
  const selectedAllState = buildSelectedAllDefaultState(entries, idToPostPath);
  return `<section class="selected-all" aria-labelledby="all-materials-title">
        <h2 id="all-materials-title">Full archive by role and format</h2>
        <p>Authored work is by Ilia Klishin. Expert comments are interviews and quotations. References are other people’s accounts of his work.</p>
        <form id="selectedSearch" method="get" action="/selected/">
          <label for="selectedQuery">Search this archive</label>
          <input id="selectedQuery" name="q" type="search" />
          <button type="submit">Search</button>
        </form>
        <div class="selected-all-controls">
          <div class="selected-all-filter-stack">
            <div class="selected-all-filters selected-all-role-filters" role="group" aria-label="Role filter">
              <button class="filter-btn active" type="button" data-role-filter="authored" aria-pressed="true">Authored</button>
              <button class="filter-btn" type="button" data-role-filter="quoted" aria-pressed="false">Expert comment</button>
              <button class="filter-btn" type="button" data-role-filter="reference" aria-pressed="false">References</button>
            </div>
            <div class="selected-all-filters" role="group" aria-label="Format filter">
              <button class="filter-btn active" type="button" data-format="all" aria-pressed="true">All</button>
              <button class="filter-btn" type="button" data-format="text" aria-pressed="false">Text</button>
              <button class="filter-btn" type="button" data-format="video" aria-pressed="false">Video</button>
              <button class="filter-btn" type="button" data-format="podcasts" aria-pressed="false">Podcasts</button>
            </div>
          </div>
          <p class="selected-all-count" id="selectedAllCount" role="status" aria-live="polite">${htmlEscape(selectedAllState.countText)}</p>
        </div>
        <div class="selected-all-grid" id="selectedAllGrid">
          ${SELECTED_ALL_GRID_START}
${selectedAllState.gridHtml}
${SELECTED_ALL_GRID_END}
        </div>
        <details class="archive-complete">
          <summary>Complete archive (${archiveItems.length} materials)</summary>
          <ul>${archiveItems.map((item) => `<li><a href="${htmlEscape(item.url)}">${htmlEscape(item.title)}</a>${item.originalNote ? ` · <a href="${htmlEscape(item.originalNote)}">Russian edition</a>` : ""} <span>${htmlEscape(buildRoleBadgeSpec(item.role).label)}</span></li>`).join("\n")}</ul>
        </details>
      </section>`;
};

const injectSelectedLists = (html, editorialRoutesSchema, archiveItems) => {
  const match = String(html || "").match(FIRST_JSONLD_SCRIPT_RE);
  if (!match) {
    throw new Error(`Unable to locate JSON-LD block in ${selectedPagePath}`);
  }

  const payload = JSON.parse(match[1]);
  const graph = Array.isArray(payload?.["@graph"]) ? payload["@graph"] : [];
  const schemaId = String(editorialRoutesSchema?.["@id"] || "");
  const archiveListId = `${canonicalUrl("selected/index.html")}#itemlist`;
  const withoutExisting = graph.filter((node) => String(node?.["@id"] || "") !== schemaId);
  const archiveIndex = withoutExisting.findIndex((node) => String(node?.["@id"] || "") === archiveListId);
  if (archiveIndex < 0) throw new Error("Missing Selected Work archive list");
  const archiveList = {
    ...withoutExisting[archiveIndex],
    numberOfItems: archiveItems.length,
    itemListElement: archiveItems.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.title,
      url: item.url,
      description: buildRoleBadgeSpec(item.role).label,
    })),
  };
  const nextGraph = [...withoutExisting];
  nextGraph.splice(archiveIndex, 1, archiveList, editorialRoutesSchema);

  return replaceFirstJsonLdScript(html, {
    ...payload,
    "@graph": nextGraph,
  });
};

const updateSelectedWorkPage = async (entries, idToPostPath = new Map(), publicInterviews = { items: [] }) => {
  let html;
  try {
    html = await fs.readFile(selectedPagePath, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return;
    throw error;
  }

  const { html: sectionsHtml } = buildSelectedSectionsHtml(entries, idToPostPath);
  const archiveSchema = buildSelectedArchiveSchemaSummary(entries, idToPostPath, publicInterviews);
  const editorialRoutesSchema = buildSelectedEditorialRoutesSchema(entries, idToPostPath);
  const selectedAllSectionHtml = buildSelectedAllSectionHtml(entries, idToPostPath, archiveSchema.items);
  const blockRe =
    /(<section class="selected-hero">[\s\S]*?<\/section>\s*)[\s\S]*?(?=\s*<section class="selected-contact")/m;
  if (!blockRe.test(html)) {
    throw new Error(`Unable to locate Selected Work editorial block in ${selectedPagePath}`);
  }

  let next = html.replace(blockRe, `$1\n\n${sectionsHtml}\n\n${selectedAllSectionHtml}\n`);
  next = next.replace(/\n{3,}(?=\s*<section class="selected-contact")/m, "\n\n");
  next = next.replace(
    /("description":\s*")Manually curated route through key materials by Ilia Klishin\.(")/,
    '$1A curated archive of Ilia Klishin’s writing and commentary on Russian digital propaganda, protest politics, pressure on independent media, and the Russian-speaking exile context.$2'
  );
  next = next.replace(
    /("description":\s*")Section-based index of published articles by Ilia Klishin, excluding interview materials\.(")/,
    '$1A curated archive of Ilia Klishin’s writing and commentary on Russian digital propaganda, protest politics, pressure on independent media, and the Russian-speaking exile context.$2'
  );
  next = next.replace(
    /("description":\s*")Section-based index of published articles, interviews, and format-grouped materials by Ilia Klishin\.(")/,
    '$1A curated archive of Ilia Klishin’s writing and commentary on Russian digital propaganda, protest politics, pressure on independent media, and the Russian-speaking exile context.$2'
  );
  next = next.replace(/("name":\s*")Selected Work clusters(")/, "$1Selected Work archive$2");
  next = injectSelectedLists(next, editorialRoutesSchema, archiveSchema.items);
  next = next.replace(
    /<h1>Selected work by Ilia \(Ilya\) Klishin<\/h1>/,
    `<h1>Selected work by Ilia Klishin</h1>`
  );

  if (next !== html) {
    await fs.writeFile(selectedPagePath, next, "utf8");
  }
};

const buildInterviewStructuredData = (canonical, locale, items = []) => {
  const itemListId = `${canonical}#itemlist`;
  const config = INTERVIEWS_PAGE_CONFIG[locale] || INTERVIEWS_PAGE_CONFIG.en;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ItemList",
        "@id": itemListId,
        name: config.structuredListName,
        itemListOrder: "https://schema.org/ItemListOrderDescending",
        numberOfItems: items.length,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
        itemListElement: items.map((item, index) => {
          const role = normalizeCardRole(item?.role);
          const isAuthored = role === CONTENT_ROLE.AUTHORED;
          return {
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "Article",
              "@id": `${canonical}#interview-${index + 1}`,
              headline: item.title,
              inLanguage: item.languageCode || undefined,
              datePublished: item.isoDate || undefined,
              url: item.url,
              description: item.description,
              author: isAuthored ? { "@id": PERSON_ID } : undefined,
              about: isAuthored ? undefined : { "@id": PERSON_ID },
              publisher: {
                "@type": "Organization",
                name: item.outlet,
              },
            },
          };
        }),
      },
    ],
  };
};

const buildInterviewCardHtml = (item, locale) => {
  const dataFormatTags = item.formatTokens.join(" ");
  const actionLabel = composeInterviewCtaLabel(locale, item.outlet);
  return `          <article class="interview-card" data-section="${htmlEscape(item.section)}" data-format-tags="${htmlEscape(dataFormatTags)}" data-status="${htmlEscape(String(item?.status || CONTENT_STATUS.PUBLISHED))}" data-surface="${htmlEscape(String(item?.surface || CONTENT_SURFACE.PUBLIC))}" lang="${htmlEscape(locale)}" itemscope itemtype="http://schema.org/Article">
            <meta itemprop="inLanguage" content="${htmlEscape(item.languageCode)}" />
            <p class="interview-meta">
              <span class="chip chip-source"><span itemprop="publisher">${htmlEscape(item.outlet)}</span></span>
              <time class="chip chip-date" itemprop="datePublished" datetime="${htmlEscape(item.isoDate)}">${htmlEscape(item.displayDate)}</time>
              <span class="chip chip-lang">${htmlEscape(item.languageLabel)}</span>
              <span class="chip chip-format">${htmlEscape(item.formatLabel)}</span>
            </p>
            <h3 class="interview-title" itemprop="headline">
              <a class="interview-title-link" href="${htmlEscape(item.url)}" target="_blank" rel="noopener noreferrer" itemprop="url">${htmlEscape(item.title)}</a>
            </h3>
            <p class="interview-description" itemprop="description">${htmlEscape(item.description)}</p>
            <p class="interview-open-wrap">
              <a class="interview-open" href="${htmlEscape(item.url)}" target="_blank" rel="noopener noreferrer">${htmlEscape(actionLabel)}</a>
            </p>
          </article>`;
};

const buildInterviewsMainHtml = (locale, items = []) => {
  const config = INTERVIEWS_PAGE_CONFIG[locale] || INTERVIEWS_PAGE_CONFIG.en;
  const sectionsHtml = INTERVIEW_SECTION_ORDER
    .map((sectionKey) => {
      const sectionItems = items.filter((item) => item.section === sectionKey);
      if (!sectionItems.length) return "";
      const sectionConfig = config.sections[sectionKey];
      const cardsHtml = sectionItems.map((item) => buildInterviewCardHtml(item, locale)).join("\n");
      return `      <section class="interviews-section" id="interviews-section-${sectionKey}" aria-labelledby="${htmlEscape(sectionConfig.id)}">
        <div class="section-head">
          <h2 id="${htmlEscape(sectionConfig.id)}">${htmlEscape(sectionConfig.title)}</h2>
          <p>${htmlEscape(sectionConfig.intro)}</p>
        </div>
        <div class="interviews-grid" data-section="${htmlEscape(sectionKey)}">
${cardsHtml}
        </div>
      </section>`;
    })
    .filter(Boolean)
    .join("\n\n");

  const structuredData = buildInterviewStructuredData(
    canonicalUrl(locale === "en" ? "interviews/index.html" : `interviews/${locale}/index.html`),
    locale,
    items
  );
  const structuredDataJson = JSON.stringify(structuredData).replace(/</g, "\\u003c");

  return `    <main class="page interviews-page">
      <section class="interviews-hero">
        <p class="eyebrow">${htmlEscape(config.eyebrow)}</p>
        <h1>${htmlEscape(config.title)}</h1>
        <p>${htmlEscape(config.intro)}</p>
      </section>

      <section class="interviews-filters" aria-label="${htmlEscape(config.filtersAria)}">
        <div class="filter-group" role="group" aria-label="${htmlEscape(config.filterGroupAria)}">
          <button class="filter-btn active" type="button" data-format="all" aria-pressed="true">${htmlEscape(config.filters.all)}</button>
          <button class="filter-btn" type="button" data-format="text" aria-pressed="false">${htmlEscape(config.filters.text)}</button>
          <button class="filter-btn" type="button" data-format="video" aria-pressed="false">${htmlEscape(config.filters.video)}</button>
          <button class="filter-btn" type="button" data-format="podcasts" aria-pressed="false">${htmlEscape(config.filters.podcasts)}</button>
        </div>
      </section>

${sectionsHtml}
      <script type="application/ld+json">${structuredDataJson}</script>
    </main>`;
};

const buildPreparedInterviewItems = (locale = "en", brokenSourceUrls = new Set()) => {
  const localizedLocale = ["en", "fr", "de", "es"].includes(locale) ? locale : "en";
  const prepared = interviewsData
    .filter((item) => {
      const sourceUrl = normalizeSourceUrl(item?.url || "");
      if (!sourceUrl) return true;
      return !brokenSourceUrls.has(sourceUrl);
    })
    .map((item) => {
      const localized = localizeInterviewItem(item, localizedLocale);
      const normalized = normalizeContentItem(
        {
          ...item,
          status: item?.status || CONTENT_STATUS.PUBLISHED,
          role: item?.role || CONTENT_ROLE.QUOTED,
          surface: item?.surface || (String(item?.section || "").trim().toLowerCase() === "archive" ? CONTENT_SURFACE.ARCHIVE : CONTENT_SURFACE.PUBLIC),
        },
        { locale: localizedLocale }
      );
      return {
        ...localized,
        status: normalized.status,
        surface: normalized.surface,
        role: normalized.role,
        locale: normalized.locale,
        language: localizedLocale.toUpperCase(),
        outlet: inferInterviewOutlet(item?.url || ""),
        isoDate: normalizeInterviewIsoDate(item?.date || ""),
        displayDate: formatInterviewDisplayDate(item?.date || "", localizedLocale),
        formatTokens: normalizeInterviewFormatTokens(item?.format || ""),
        ts: parseInterviewTimestamp(item?.date || ""),
      };
    })
    .sort((a, b) => {
      if (b.ts !== a.ts) return b.ts - a.ts;
      return String(a.title || "").localeCompare(String(b.title || ""), localizedLocale);
    });

  return prepared;
};

const updateInterviewPages = async (sourceUrlHealth = { brokenUrls: new Set() }) => {
  for (const [locale, config] of Object.entries(INTERVIEWS_PAGE_CONFIG)) {
    let html;
    try {
      html = await fs.readFile(config.path, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") continue;
      throw error;
    }

    const preparedItems = buildPreparedInterviewItems(locale, sourceUrlHealth.brokenUrls || new Set()).filter((item) =>
      isPublicRenderableItem(item)
    );
    html = html
      .replace(/<title>[^<]*<\/title>/, `<title>${htmlEscape(config.pageTitle)} | ${SITE_NAME}</title>`)
      .replace(/(<meta\s+name="description"\s+content=")[^"]*"/, '$1' + htmlEscape(config.pageDescription) + '"');
    const nextMain = buildInterviewsMainHtml(locale, preparedItems);
    let next = html.replace(/<main class="page interviews-page">[\s\S]*?<\/main>/m, nextMain);
    next = next.replace(/\s*<template id="interviewCardTemplate">[\s\S]*?<\/template>\s*/m, "\n\n");

    if (next !== html) {
      await fs.writeFile(config.path, next, "utf8");
    }
  }
};

const buildSelectedSearchCards = (entries, idToPostPath = new Map()) => {
  const scoped = entries
    .filter((entry) => entry?.item?.locale === "en")
    .filter((entry) => isPublicRenderableItem(entry?.item))
    .filter((entry) => normalizeCardRole(entry?.item?.role) === CONTENT_ROLE.AUTHORED)
    .filter((entry) => isShowcaseCandidate(entry?.item))
    .filter((entry) => !isInterviewLike(entry?.item))
    .slice()
    .sort(sortEntriesByDateDesc);

  return scoped.map((entry, index) => {
    const item = entry?.item || {};
    const role = CONTENT_ROLE.AUTHORED;
    const sectionId = classifySelectedSection(item);
    const sectionTitle = selectedSectionLabelById(sectionId);
    const sectionIntro = selectedSectionIntroById(sectionId);
    const id = String(item?.id || "").trim() || entry.postPath.replace(/\.html$/i, "");
    const preferredLink = canonicalUrl(`posts/${idToPostPath.get(id) || entry.postPath}`);
    const originalLink = publicSourceUrl(item?.url || "");

    return {
      id: `selected-${sectionId}-${index + 1}`,
      type: "selected",
      language: "EN",
      locale: "en",
      status: String(item?.status || CONTENT_STATUS.PUBLISHED).trim().toLowerCase(),
      surface: String(item?.surface || CONTENT_SURFACE.PUBLIC).trim().toLowerCase(),
      role,
      title: resolveDisplayTitle(item),
      summary: sanitizeSelectedIntro(previewSummary(item), item),
      context: "",
      topic: sectionTitle,
      source: "Selected Work",
      date: normalizeText(item?.date || ""),
      material_type: "Curated card",
      section: sectionTitle,
      section_intro: sectionIntro,
      url: normalizeSearchUrl(preferredLink),
      source_url: normalizeSearchUrl(originalLink || preferredLink),
    };
  });
};

const buildSearchPostCardsForLocale = (
  locale,
  entries,
  idToCluster = new Map(),
  idToContentId = new Map(),
  idToPostPath = new Map(),
  idToStatus = new Map()
) => {
  const publishedGroups = groupEntriesForListing(
    entries
      .filter((entry) => isRenderableOnLocale(entry?.item, locale))
      .filter((entry) => isShowcaseCandidate(entry?.item)),
    idToCluster
  );

  return publishedGroups.map((group) => {
    const entry = group.representative;
    const item = entry?.item || {};
    const translationMeta = buildCardAlternatesForItem(item, idToPostPath, idToCluster, idToStatus, false);
    return {
      id: String(item.id || "").trim() || entry.postPath.replace(/\.html$/i, ""),
      content_id: idToContentId.get(String(item.id || "").trim()) || `content:${String(item.id || "").trim()}`,
      type: "post",
      language: normalizeLang(item.language),
      locale: item.locale || toHtmlLang(item.language),
      status: item.status || CONTENT_STATUS.PUBLISHED,
      surface: item.surface || CONTENT_SURFACE.PUBLIC,
      role: item.role || CONTENT_ROLE.AUTHORED,
      alternates: translationMeta.alternates,
      available_locales: translationMeta.available_locales,
      x_default: translationMeta.x_default,
      title: resolveDisplayTitle(item),
      summary: previewSummary(item),
      context: "",
      topic: normalizeText(item.topic || ""),
      source: normalizeText(item.source || ""),
      date: normalizeText(item.date || ""),
      display_date: normalizeText(item.date || ""),
      material_type: "Digest card",
      url: canonicalUrl(`posts/${entry.postPath}`),
      source_url: publicSourceUrl(item.url),
      semantic_tags: sanitizeSemanticTags(normalizedArray(item.semantic_tags)),
    };
  });
};

const buildSearchSelectedCardsForLocale = (locale, selectedCards = []) =>
  (Array.isArray(selectedCards) ? selectedCards : []).filter((item) => isRenderableOnLocale(item, locale));

const buildSearchInterviewCardsForLocale = (locale, sourceUrlHealth = { brokenUrls: new Set() }) => {
  const localizedConfig = INTERVIEWS_PAGE_CONFIG[locale] || INTERVIEWS_PAGE_CONFIG.en;
  return buildPreparedInterviewItems(locale, sourceUrlHealth.brokenUrls || new Set())
    .filter((item) => isPublicRenderableItem(item))
    .map((item, index) => ({
      id: `interview-${locale}-${index + 1}`,
      content_id: `interview:${crypto
        .createHash("sha1")
        .update(normalizeText(item.url || item.title || `${locale}-${index + 1}`))
        .digest("hex")
        .slice(0, 16)}`,
      type: "interview",
      language: normalizeLang(item.language),
      locale: item.locale || locale,
      status: item.status || CONTENT_STATUS.PUBLISHED,
      surface: item.surface || CONTENT_SURFACE.PUBLIC,
      role: item.role || CONTENT_ROLE.QUOTED,
      title: item.title,
      summary: item.description,
      context: "",
      topic: normalizeText(localizedConfig?.sections?.[item.section]?.title || item.sectionLabel || item.section || ""),
      source: normalizeText(item.outlet || ""),
      date: normalizeText(item.isoDate || ""),
      display_date: normalizeText(item.displayDate || item.isoDate || ""),
      material_type: normalizeText(item.formatLabel || item.format || "Interview"),
      url: normalizeSearchUrl(item.url),
      source_url: publicSourceUrl(item.url),
      semantic_tags: sanitizeSemanticTags([...normalizedArray(item.formatTokens), normalizeText(item.section || "")]),
    }));
};

const sortSearchIndexItems = (items = []) =>
  items.slice().sort((a, b) => {
    const dateDelta = parseDateForSort(b?.date) - parseDateForSort(a?.date);
    if (dateDelta) return dateDelta;
    return normalizeText(a?.id).localeCompare(normalizeText(b?.id));
  });

const buildSearchIndexForLocale = (
  locale,
  entries,
  selectedCards,
  sourceUrlHealth,
  idToCluster = new Map(),
  idToContentId = new Map(),
  idToPostPath = new Map(),
  idToStatus = new Map()
) => {
  const posts = buildSearchPostCardsForLocale(locale, entries, idToCluster, idToContentId, idToPostPath, idToStatus);
  const contentByUrl = new Map(posts.map((post) => [post.url, post.content_id]));
  const selected = buildSearchSelectedCardsForLocale(locale, selectedCards).map((card) => ({
    ...card,
    content_id: contentByUrl.get(card.url),
  }));
  const interviews = buildSearchInterviewCardsForLocale(locale, sourceUrlHealth);
  const items = sortSearchIndexItems([...posts, ...selected, ...interviews]);
  const generatedAt = latestIso(
    items.map((item) => item.date || item.display_date || "").filter(Boolean),
    latestBuildIso(entries)
  );

  return {
    locale,
    generated_at: generatedAt,
    counts: {
      total: items.length,
      posts: posts.length,
      selected: selected.length,
      interviews: interviews.length,
    },
    items,
  };
};

const buildSearchIndexes = (
  entries,
  selectedCards,
  sourceUrlHealth,
  idToCluster = new Map(),
  idToContentId = new Map(),
  idToPostPath = new Map(),
  idToStatus = new Map()
) => {
  const itemsByLocale = Object.fromEntries(
    HREFLANG_ORDER.map((locale) => [
      locale,
      buildSearchIndexForLocale(
        locale,
        entries,
        selectedCards,
        sourceUrlHealth,
        idToCluster,
        idToContentId,
        idToPostPath,
        idToStatus
      ),
    ])
  );
  const locales = Object.fromEntries(
    HREFLANG_ORDER.map((locale) => [
      locale,
      {
        path: `/data/search-index-${locale}.json`,
        count: itemsByLocale[locale]?.counts?.total || 0,
        generated_at: itemsByLocale[locale]?.generated_at || latestBuildIso(entries),
      },
    ])
  );
  const counts = Object.fromEntries(HREFLANG_ORDER.map((locale) => [locale, Number(locales[locale]?.count || 0)]));
  const total = Object.values(counts).reduce((sum, value) => sum + Number(value || 0), 0);
  const generatedAt = latestIso(
    HREFLANG_ORDER.map((locale) => locales[locale]?.generated_at).filter(Boolean),
    latestBuildIso(entries)
  );

  return {
    generated_at: generatedAt,
    counts: {
      total,
      locales: counts,
    },
    locales,
    itemsByLocale,
  };
};

const searchResultBadge = (item = {}) => {
  if (item.type === "selected") return "Selected";
  if (item.type === "interview") return "Interview";
  return "Post";
};

const searchResultMeta = (item = {}) => {
  return [item.source, item.display_date || item.date, item.topic].map((value) => normalizeText(value)).filter(Boolean).join(" • ");
};

const sanitizeSearchSummary = (item = {}) =>
  normalizeText(item.summary || "")
    .replace(
      /\b(entry added to include|the summary gives a clear reference point for later comparisons|useful reference card|this (?:card|entry|piece) is included as|it is included as|keep this as|source record|external analytical reference|institutional context source)\b[^.]*\.?/gi,
      ""
    )
    .trim();

const buildSearchResultCardHtml = (item = {}) => {
  const title = htmlEscape(normalizeText(item.title || "Untitled"));
  const summary = htmlEscape(sanitizeSearchSummary(item));
  const context = htmlEscape(normalizeText(item.context || ""));
  const meta = htmlEscape(searchResultMeta(item));
  const url = htmlEscape(normalizeText(item.url || "#"));
  const sourceUrl = normalizeText(item.source_url || "");
  const escapedSourceUrl = htmlEscape(sourceUrl);
  const language = htmlEscape(normalizeLang(item.language || item.locale));
  const badge = htmlEscape(searchResultBadge(item));
  const isInterview = item.type === "interview";
  const primaryLabel = isInterview ? "Open material" : "Open note";
  const targetAttrs = isInterview ? ' target="_blank" rel="noopener noreferrer"' : "";
  const showSourceLink = sourceUrl && sourceUrl !== normalizeText(item.url || "");

  return `        <article class="result-card">
          <div class="result-head">
            <span class="result-badge">${language}</span>
            <span class="result-badge">${badge}</span>
          </div>
          <h2><a href="${url}"${targetAttrs}>${title}</a></h2>
          <p class="result-meta">${meta}</p>
          ${summary ? `<p class="result-summary">${summary}</p>` : ""}
          ${context ? `<p class="result-context">${context}</p>` : ""}
          <p class="result-links">
            <a href="${url}"${targetAttrs}>${htmlEscape(primaryLabel)}</a>
            ${showSourceLink ? `<a href="${escapedSourceUrl}" rel="noreferrer noopener" target="_blank">Open original source</a>` : ""}
          </p>
        </article>`;
};

const buildSearchInitialItems = (searchIndexes = {}) => {
  const allItems = Object.values(searchIndexes.itemsByLocale || {})
    .flatMap((payload) => (Array.isArray(payload?.items) ? payload.items : []))
    .filter((item) => String(item?.status || "").trim().toLowerCase() === CONTENT_STATUS.PUBLISHED)
    .filter((item) => String(item?.surface || "").trim().toLowerCase() === CONTENT_SURFACE.PUBLIC);

  const sorted = allItems.slice().sort((a, b) => {
    const dateDelta = parseDateForSort(b?.date) - parseDateForSort(a?.date);
    if (dateDelta) return dateDelta;
    const localeDelta = HREFLANG_ORDER.indexOf(normalizeLocale(a?.locale || a?.language)) -
      HREFLANG_ORDER.indexOf(normalizeLocale(b?.locale || b?.language));
    if (localeDelta !== 0) return localeDelta;
    return normalizeText(a?.id).localeCompare(normalizeText(b?.id));
  });

  const seen = new Set();
  const deduped = [];
  for (const item of sorted) {
    const key = normalizeText(item.content_id || item.url || item.id);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    deduped.push({
      id: normalizeText(item.id || key),
      content_id: normalizeText(item.content_id || ""),
      type: normalizeText(item.type || "post"),
      language: normalizeLang(item.language || item.locale),
      locale: normalizeLocale(item.locale || item.language),
      status: CONTENT_STATUS.PUBLISHED,
      surface: CONTENT_SURFACE.PUBLIC,
      role: normalizeCardRole(item.role),
      title: normalizeText(item.title || ""),
      summary: sanitizeSearchSummary(item),
      context: normalizeText(item.context || ""),
      topic: normalizeText(item.topic || ""),
      source: normalizeText(item.source || ""),
      date: normalizeText(item.date || ""),
      display_date: normalizeText(item.display_date || item.date || ""),
      material_type: normalizeText(item.material_type || ""),
      url: normalizeText(item.url || ""),
      source_url: normalizeText(item.source_url || ""),
      semantic_tags: sanitizeSemanticTags(normalizedArray(item.semantic_tags)).slice(0, 4),
    });
    if (deduped.length >= SEARCH_INITIAL_RENDER_LIMIT) break;
  }
  return deduped;
};

const applySearchInitialResults = async (searchIndexes = {}) => {
  const searchPath = path.join(siteDir, "search", "index.html");
  let html;
  try {
    html = await fs.readFile(searchPath, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return;
    throw error;
  }

  const initialItems = buildSearchInitialItems(searchIndexes);
  if (!initialItems.length) return;

  const cardsHtml = initialItems.map((item) => buildSearchResultCardHtml(item)).join("\n");
  const summaryText = `Showing ${initialItems.length} latest publications.`;
  const resultsHtml = `<p class="search-summary" id="searchSummary" aria-live="polite">${htmlEscape(summaryText)}</p>
      <section class="search-results" id="searchResults" aria-live="polite">
${cardsHtml}
      </section>`;

  let next = html
    .replace(/\s*<script type="application\/json" id="searchInitialItems">[\s\S]*?<\/script>/m, "")
    .replace(
      /<p class="search-summary" id="searchSummary" aria-live="polite">[\s\S]*?<\/p>\s*<section class="search-results" id="searchResults" aria-live="polite">[\s\S]*?<\/section>/m,
      resultsHtml
    );

  if (next !== html) {
    await fs.writeFile(searchPath, next, "utf8");
  }
};

const pickUniqueEntries = (entries, max, used) => {
  const out = [];
  for (const entry of entries) {
    const id = String(entry?.item?.id || "").trim();
    if (!id || used.has(id)) continue;
    used.add(id);
    out.push(entry);
    if (out.length >= max) break;
  }
  return out;
};

const buildPublicDigestsDataset = (
  entries = [],
  idToCluster = new Map(),
  idToContentId = new Map(),
  idToPostPath = new Map(),
  idToStatus = new Map()
) => ({
  generated_at: latestBuildIso(entries),
  counts: {
    total: entries.length,
  },
  items: entries
    .slice()
    .sort(sortEntriesByDateDesc)
    .map((entry) => {
      const item = entry?.item || {};
      const translationMeta = buildCardAlternatesForItem(item, idToPostPath, idToCluster, idToStatus, false);
      const sourceUrl = publicSourceUrl(item.url || "");
      return {
        ...item,
        url: sourceUrl,
        content_id: idToContentId.get(String(item.id || "").trim()) || `content:${String(item.id || "").trim()}`,
        language: normalizeLang(item.language),
        locale: item.locale || toHtmlLang(item.language),
        status: item.status || CONTENT_STATUS.PUBLISHED,
        surface: item.surface || CONTENT_SURFACE.PUBLIC,
        role: item.role || CONTENT_ROLE.AUTHORED,
        alternates: translationMeta.alternates,
        available_locales: translationMeta.available_locales,
        x_default: translationMeta.x_default,
        post_path: entry.postPath,
        post_url: canonicalUrl(`posts/${entry.postPath}`),
        source_url: sourceUrl,
      };
    }),
});

const buildPublicInterviewsDataset = (sourceUrlHealth = { brokenUrls: new Set() }) => {
  const items = HREFLANG_ORDER.flatMap((locale) =>
    buildPreparedInterviewItems(locale, sourceUrlHealth.brokenUrls || new Set()).filter((item) => isPublicRenderableItem(item))
  );
  return {
    generated_at: latestIso(items.map((item) => item.isoDate).filter(Boolean), new Date().toISOString()),
    counts: {
      total: items.length,
    },
    items,
  };
};

const buildRelatedPostGroups = (item, entries) => {
  const itemId = String(item?.id || "").trim();
  const itemLang = normalizeLang(item?.language);
  const itemTopic = lower(item?.topic);
  const itemSource = lower(item?.source);
  const itemYear = extractYear(item?.date);
  const itemSectionId = classifySelectedSection(item);

  const candidates = entries.filter(
    (entry) => String(entry?.item?.id || "").trim() !== itemId && isShowcaseCandidate(entry?.item)
  );
  const sameLang = candidates
    .filter((entry) => normalizeLang(entry?.item?.language) === itemLang)
    .sort(sortEntriesByDateDesc);

  const sameTopicLang = sameLang.filter((entry) => lower(entry?.item?.topic) === itemTopic);
  const sameTopicAny = candidates
    .filter((entry) => lower(entry?.item?.topic) === itemTopic)
    .sort(sortEntriesByDateDesc);

  const sameSourceLang = sameLang.filter((entry) => lower(entry?.item?.source) === itemSource);
  const sameSourceAny = candidates
    .filter((entry) => lower(entry?.item?.source) === itemSource)
    .sort(sortEntriesByDateDesc);

  const sameSectionLang = sameLang.filter((entry) => classifySelectedSection(entry?.item) === itemSectionId);
  const sameSectionAny = candidates
    .filter((entry) => classifySelectedSection(entry?.item) === itemSectionId)
    .sort(sortEntriesByDateDesc);

  const sameYearLang =
    itemYear.length === 4
      ? sameLang.filter((entry) => extractYear(entry?.item?.date) === itemYear)
      : [];
  const sameYearAny =
    itemYear.length === 4
      ? candidates.filter((entry) => extractYear(entry?.item?.date) === itemYear).sort(sortEntriesByDateDesc)
      : [];

  const latestAcrossArchive = candidates.slice().sort(sortEntriesByDateDesc);

  const used = new Set();
  const relatedByTopic = [
    ...pickUniqueEntries(sameTopicLang, 4, used),
    ...pickUniqueEntries(sameTopicAny, 4, used),
  ].slice(0, 4);

  const relatedBySource = [
    ...pickUniqueEntries(sameSourceLang, 4, used),
    ...pickUniqueEntries(sameSourceAny, 4, used),
  ].slice(0, 4);

  const relatedBySection = [
    ...pickUniqueEntries(sameSectionLang, 4, used),
    ...pickUniqueEntries(sameSectionAny, 4, used),
  ].slice(0, 4);

  const relatedByYear = [
    ...pickUniqueEntries(sameYearLang, 4, used),
    ...pickUniqueEntries(sameYearAny, 4, used),
  ].slice(0, 4);

  const languageTimeline = entries
    .filter((entry) => isShowcaseCandidate(entry?.item))
    .filter((entry) => normalizeLang(entry?.item?.language) === itemLang)
    .sort(sortEntriesByDateDesc);
  const languageTimelineIndex = languageTimeline.findIndex(
    (entry) => String(entry?.item?.id || "").trim() === itemId
  );
  const newerInLanguage = languageTimelineIndex > 0 ? languageTimeline[languageTimelineIndex - 1] : null;
  const olderInLanguage =
    languageTimelineIndex > -1 && languageTimelineIndex < languageTimeline.length - 1
      ? languageTimeline[languageTimelineIndex + 1]
      : null;

  const sourceTimeline = itemSource
    ? entries
        .filter((entry) => isShowcaseCandidate(entry?.item))
        .filter((entry) => lower(entry?.item?.source) === itemSource)
        .sort(sortEntriesByDateDesc)
    : [];
  const sourceTimelineIndex = sourceTimeline.findIndex(
    (entry) => String(entry?.item?.id || "").trim() === itemId
  );
  const newerFromSource = sourceTimelineIndex > 0 ? sourceTimeline[sourceTimelineIndex - 1] : null;
  const olderFromSource =
    sourceTimelineIndex > -1 && sourceTimelineIndex < sourceTimeline.length - 1
      ? sourceTimeline[sourceTimelineIndex + 1]
      : null;

  const latestSameLanguage = pickUniqueEntries(sameLang, 4, used);
  const latestAcrossSite = pickUniqueEntries(latestAcrossArchive, 4, used);

  return {
    relatedByTopic,
    relatedBySource,
    relatedBySection,
    relatedByYear,
    newerInLanguage,
    olderInLanguage,
    newerFromSource,
    olderFromSource,
    latestSameLanguage,
    latestAcrossSite,
  };
};

const buildRelatedLinks = (entries) =>
  entries.map((entry) => {
    const href = canonicalUrl(`posts/${entry.postPath}`);
    const title = htmlEscape(resolveDisplayTitle(entry?.item || {}));
    const source = htmlEscape(String(entry?.item?.source || "-"));
    const date = htmlEscape(String(entry?.item?.date || "-"));
    return `<li><a href="${href}">${title}</a> — ${source} • ${date}</li>`;
  });

const buildDirectionalRelatedLink = (label, entry) => {
  if (!entry) return "";
  const href = canonicalUrl(`posts/${entry.postPath}`);
  const title = htmlEscape(resolveDisplayTitle(entry?.item || {}));
  const source = htmlEscape(String(entry?.item?.source || "-"));
  const date = htmlEscape(String(entry?.item?.date || "-"));
  return `<li>${htmlEscape(label)} <a href="${href}">${title}</a> — ${source} • ${date}</li>`;
};

const homeStatusRank = (value = "") => (isPublishedStatus(value) ? 0 : 1);
const HOME_PINNED_IDS = {
  EN: ["en-154", "en-155", "en-157", "en-156", "en-009", "en-141", "en-107", "en-108", "en-002"],
};
const HOME_EXCLUDED_IDS = {
  EN: new Set(["en-017"]),
};
const HOME_FALLBACK_COPY = {
  en: {
    empty: "No published cards are available in the public feed yet.",
    openNote: "Open on-site note",
    originalSource: "Original source",
  },
  fr: {
    empty: "Aucune fiche publiée n’est disponible dans ce flux pour le moment.",
    openNote: "Ouvrir la fiche du site",
    originalSource: "Source originale",
  },
  de: {
    empty: "Derzeit sind in diesem Feed keine veröffentlichten Karten verfügbar.",
    openNote: "Interne Seite öffnen",
    originalSource: "Originalquelle",
  },
  es: {
    empty: "Todavía no hay fichas publicadas disponibles en este flujo.",
    openNote: "Abrir ficha del sitio",
    originalSource: "Fuente original",
  },
};
const HOME_SECTION_COPY = {
  en: {
    workTitle: "Selected writing and analysis",
    workLink: "Browse selected work",
    moreWork: "Further reading",
    interviewsAria: "Interviews",
    interviewsTitle: "Interviews and public conversations",
    interviewsIntro: "Recent interviews, podcasts, and long-form discussions.",
    interviewsLink: "View interviews",
    interviewsHref: "/interviews/",
    interviewOpen: "Open material",
  },
  fr: {
    workTitle: "Travaux sélectionnés",
    workLink: "Travaux sélectionnés (archive en anglais)",
    moreWork: "Autres lectures",
    interviewsAria: "Entretiens",
    interviewsTitle: "Entretiens et conversations",
    interviewsIntro: "Entretiens récents, podcasts et conversations au long cours.",
    interviewsLink: "Voir tous les entretiens",
    interviewsHref: "/interviews/fr/",
    interviewOpen: "Voir l’entretien →",
  },
  de: {
    workTitle: "Ausgewählte Arbeiten",
    workLink: "Ausgewählte Arbeiten (englisches Archiv)",
    moreWork: "Weitere Texte",
    interviewsAria: "Interviews",
    interviewsTitle: "Interviews und Gespräche",
    interviewsIntro: "Aktuelle Interviews, Podcasts und ausführlichere Gespräche.",
    interviewsLink: "Alle Interviews ansehen",
    interviewsHref: "/interviews/de/",
    interviewOpen: "Beitrag öffnen →",
  },
  es: {
    workTitle: "Trabajo seleccionado",
    workLink: "Trabajo seleccionado (archivo en inglés)",
    moreWork: "Más lecturas",
    interviewsAria: "Entrevistas",
    interviewsTitle: "Entrevistas y conversaciones",
    interviewsIntro: "Entrevistas recientes, podcasts y conversaciones en profundidad.",
    interviewsLink: "Ver todas las entrevistas",
    interviewsHref: "/interviews/es/",
    interviewOpen: "Ver la entrevista →",
  },
};

const sortEntriesForHome = (a, b) => {
  const statusDelta = homeStatusRank(a?.item?.status) - homeStatusRank(b?.item?.status);
  if (statusDelta !== 0) return statusDelta;
  return sortEntriesByDateDesc(a, b);
};

const pickHomeFallbackEntries = (entries, locale = "en", limit, brokenSourceUrls = new Set()) => {
  const targetLocale = normalizeLocale(locale, "en");
  const targetLang = normalizeLang(targetLocale);
  const published = entries
    .slice()
    .sort(sortEntriesForHome)
    .filter((entry) => isRenderableOnLocale(entry?.item, targetLocale))
    .filter((entry) => isShowcaseCandidate(entry?.item))
    .filter((entry) => normalizeCardRole(entry?.item?.role) === CONTENT_ROLE.AUTHORED)
    .filter((entry) => {
      const sourceUrl = getHomeEntrySourceHealthUrl(entry);
      if (!sourceUrl) return true;
      if (getHomeEntryNoteUrl(entry)) return true;
      return !brokenSourceUrls.has(sourceUrl);
    });
  if (!published.length) return [];

  const nativeEntries = published.filter((entry) => normalizeLang(entry?.item?.language) === targetLang);
  const fallbackEntries = published.filter((entry) => normalizeLang(entry?.item?.language) !== targetLang);
  const excludedForLang = HOME_EXCLUDED_IDS[targetLang] || new Set();
  const preferred = [...nativeEntries, ...fallbackEntries].filter(
    (entry) => !excludedForLang.has(String(entry?.item?.id || ""))
  );
  const pinnedIds = HOME_PINNED_IDS[targetLang] || [];
  if (pinnedIds.length > 0) {
    const rank = new Map(pinnedIds.map((id, index) => [id, index]));
    preferred.sort((a, b) => {
      const rankA = rank.has(String(a?.item?.id || "")) ? rank.get(String(a?.item?.id || "")) : Number.POSITIVE_INFINITY;
      const rankB = rank.has(String(b?.item?.id || "")) ? rank.get(String(b?.item?.id || "")) : Number.POSITIVE_INFINITY;
      if (rankA !== rankB) return rankA - rankB;
      return sortEntriesByDateDesc(a, b);
    });
  }
  const selected = [];
  const selectedSet = new Set();
  const perSource = new Map();
  const sourceKey = (entry) => {
    const source = String(entry?.item?.source || "").trim().toLowerCase();
    return source || `source:${String(entry?.item?.id || "")}`;
  };
  const tryAdd = (entry, perSourceCap) => {
    if (selectedSet.has(entry)) return;
    const key = sourceKey(entry);
    const count = perSource.get(key) || 0;
    if (count >= perSourceCap) return;
    selected.push(entry);
    selectedSet.add(entry);
    perSource.set(key, count + 1);
  };

  for (const entry of preferred) {
    if (selected.length >= limit) break;
    tryAdd(entry, 1);
  }
  for (const entry of preferred) {
    if (selected.length >= limit) break;
    tryAdd(entry, HOME_FALLBACK_MAX_PER_SOURCE);
  }
  for (const entry of preferred) {
    if (selected.length >= limit) break;
    tryAdd(entry, Number.POSITIVE_INFINITY);
  }

  return selected;
};

const buildFeaturedDigestParagraphs = (item = {}) => {
  const raw = String(item?.summary || item?.digest || "").trim();
  if (!raw) return [];

  const paragraphs = raw
    .split(/\n\s*\n/)
    .map((paragraph) =>
      finalizeSummaryText(collectCleanSummarySentences(item, paragraph, { maxSentences: 4 }), "")
    )
    .filter(Boolean);

  if ((item?.id || "") === "en-009") {
    const emphasis = "accurately predicted the weaponization of social media";
    for (let index = 0; index < paragraphs.length; index += 1) {
      if (!paragraphs[index].includes(emphasis)) continue;
      paragraphs[index] = paragraphs[index].replace(emphasis, `__EMPH__${emphasis}__EMPH__`);
      break;
    }
  }

  return paragraphs;
};

const buildFeaturedDigestHtml = (item = {}) => {
  const paragraphs = buildFeaturedDigestParagraphs(item);
  if (!paragraphs.length) {
    return `<p>${htmlEscape(previewSummary(item))}</p>`;
  }

  return paragraphs
    .map((paragraph) => {
      const escaped = htmlEscape(paragraph).replace(/__EMPH__(.*?)__EMPH__/g, "<strong>$1</strong>");
      return `<p>${escaped}</p>`;
    })
    .join("");
};

const buildHomeRenderedCardHtml = (entry, variant, locale = "en", brokenSourceUrls = new Set()) => {
  const item = entry?.item || {};
  const copy = HOME_FALLBACK_COPY[normalizeLocale(locale, "en")] || HOME_FALLBACK_COPY.en;
  const lang = htmlEscape(normalizeLang(item?.language));
  const feedLang = normalizeLang(locale);
  const showLangTag = Boolean(lang && lang !== feedLang);
  const materialLabel = htmlEscape(materialKindLabel(item, locale));
  const edition = item.translation?.language === locale && !brokenSourceUrls.has(item.translation.url) ? item.translation : null;
  const title = htmlEscape(cleanDisplayTitle(edition?.title || item?.title || ""));
  const meta = htmlEscape(composeCardMeta(edition ? { ...item, date: edition.date, source: edition.publisher || item.source } : item));
  const primaryUrl = edition?.url || getHomeEntryPrimaryUrl(entry, brokenSourceUrls);
  const sourceUrl = getHomeEntryPrimarySourceUrl(entry);
  const noteUrl = getHomeEntryNoteUrl(entry);
  // Home fallback stays source-first, but can fall back to the on-site note instead of shipping a dead source click target.
  const canNavigate = Boolean(primaryUrl);
  const showNoteCta = Boolean(noteUrl && noteUrl !== primaryUrl);
  const showSourceCta = Boolean(showNoteCta && sourceUrl && !brokenSourceUrls.has(sourceUrl));
  const digestHtml =
    variant === "featured"
      ? buildFeaturedDigestHtml(item)
      : `<p>${htmlEscape(previewSummary(item, { maxSentences: 1 }))}</p>`;
  const quote = variant === "featured" && item?.id !== "en-009" ? normalizeText(pickCardQuote(item)) : "";
  const articleClass = `card card-${variant}${canNavigate ? " card-clickable" : ""}`;
  const dataUrlAttr = canNavigate ? ` data-url="${htmlEscape(primaryUrl)}"` : "";
  const titleHtml = canNavigate
    ? `<a class="card-title-link" href="${htmlEscape(primaryUrl)}">${title}</a>`
    : title;
  const links = [];
  if (showNoteCta) {
    links.push(`<a class="card-link" href="${htmlEscape(noteUrl)}">${htmlEscape(copy.openNote)}</a>`);
  }
  if (edition && locale === "en") {
    links.push(`<a class="card-link-secondary" href="${htmlEscape(edition.url)}" hreflang="en">Read in English</a>`);
  }
  if (showSourceCta) {
    links.push(
      `<a class="card-link-secondary" href="${htmlEscape(sourceUrl)}" target="_blank" rel="noopener noreferrer">${htmlEscape(copy.originalSource)}${edition ? " (" + htmlEscape(item.sourceLanguage.toUpperCase()) + ")" : ""}</a>`
    );
  }
  const ctaHtml =
    links.length > 0 ? `\n          <div class="card-links">\n            ${links.join("\n            ")}\n          </div>` : "";

  return `        <article class="${articleClass}"${dataUrlAttr}>
${showLangTag || materialLabel ? `          <div class="card-head">\n            <span class="lang-tag"${showLangTag ? "" : " hidden"}>${showLangTag ? lang : ""}</span>\n            <span class="card-kicker"${materialLabel ? "" : " hidden"}>${materialLabel}</span>\n          </div>\n` : ""}          <h3 class="card-title">${titleHtml}</h3>
          <p class="card-meta">${meta}</p>
          <div class="card-digest">${digestHtml}</div>
          <blockquote class="card-quote"${quote ? "" : " hidden"}>${quote ? htmlEscape(quote) : ""}</blockquote>
${ctaHtml}
        </article>`;
};

const buildHomeWorkSectionHtml = (entries, locale = "en", sourceUrlHealth = { brokenUrls: new Set() }) => {
  const copy = HOME_SECTION_COPY[normalizeLocale(locale, "en")] || HOME_SECTION_COPY.en;
  const brokenSourceUrls = sourceUrlHealth?.brokenUrls || new Set();
  const top = pickHomeFallbackEntries(entries, locale, HOME_FALLBACK_LIMIT, brokenSourceUrls);
  if (top.length === 0) return "";

  const featured = top.slice(0, 1);
  const supporting = top.slice(1, 3);
  const additional = top.slice(3);
  const featuredHtml = featured[0]
    ? buildHomeRenderedCardHtml(featured[0], "featured", locale, brokenSourceUrls)
    : "";
  const supportingHtml = supporting.length
    ? `        <div class="supporting-stack">\n${supporting
        .map((entry) => buildHomeRenderedCardHtml(entry, "supporting", locale, brokenSourceUrls))
        .join("\n")}\n        </div>`
    : "";
  const gridHtml = additional.length
    ? `        <div class="more-work-head" id="moreWorkHead">
          <h3>${htmlEscape(copy.moreWork)}</h3>
        </div>
        <section class="digest-grid" id="digestGrid" aria-live="polite">
${additional.map((entry) => buildHomeRenderedCardHtml(entry, "standard", locale, brokenSourceUrls)).join("\n")}
        </section>`
    : "";

  return `      <section class="work-section" id="curated-feed" aria-labelledby="work-title">
        <div class="home-latest">
        <div class="cards-intro">
          <div>
            <h2 id="work-title">${htmlEscape(copy.workTitle)}</h2>
          </div>
          <a class="cards-intro-link" href="/selected/">${htmlEscape(copy.workLink)}</a>
        </div>

        <section class="digest-showcase" id="digestShowcase" aria-live="polite">
${[featuredHtml, supportingHtml].filter(Boolean).join("\n")}
        </section>
        </div>
${gridHtml}
      </section>`;
};

const buildHomeInterviewPreviewCardHtml = (item, locale = "en") => {
  const actionLabel = composeInterviewCtaLabel(locale, item.outlet);
  return `          <article class="interview-preview-card">
            <p class="interview-preview-meta">${htmlEscape(`${item.displayDate} · ${item.languageLabel} · ${item.formatLabel}`)}</p>
            <h3 class="interview-preview-title">
              <a href="${htmlEscape(item.url)}" target="_blank" rel="noopener noreferrer">${htmlEscape(item.title)}</a>
            </h3>
            <p class="interview-preview-description">${htmlEscape(item.description)}</p>
            <a class="interview-preview-open" href="${htmlEscape(item.url)}" target="_blank" rel="noopener noreferrer">${htmlEscape(actionLabel)}</a>
          </article>`;
};

const buildHomeInterviewsPreviewSectionHtml = (locale = "en", sourceUrlHealth = { brokenUrls: new Set() }) => {
  const copy = HOME_SECTION_COPY[normalizeLocale(locale, "en")] || HOME_SECTION_COPY.en;
  const items = buildPreparedInterviewItems(locale, sourceUrlHealth?.brokenUrls || new Set())
    .filter((item) => isPublicRenderableItem(item))
    .filter((item) => item.section === "interviews" || item.section === "features")
    .slice(0, 6);

  if (!items.length) return "";

  return `      <section class="interviews-preview" aria-label="${htmlEscape(copy.interviewsAria)}">
        <div class="interviews-preview-head">
          <h2>${htmlEscape(copy.interviewsTitle)}</h2>
          <p>${htmlEscape(copy.interviewsIntro)}</p>
        </div>
        <div class="interviews-preview-grid" id="interviewsPreviewGrid">
${items.map((item) => buildHomeInterviewPreviewCardHtml(item, locale)).join("\n")}
        </div>
        <div class="interviews-preview-actions">
          <a class="cta-btn cta-primary" href="${htmlEscape(copy.interviewsHref)}">${htmlEscape(copy.interviewsLink)}</a>
        </div>
      </section>`;
};

const replaceMarkedBlock = (html, startMarker, endMarker, innerHtml = "") => {
  const re = new RegExp(`${escapeRegExp(startMarker)}[\\s\\S]*?${escapeRegExp(endMarker)}`, "m");
  if (!re.test(html)) {
    throw new Error(`Missing marked block ${startMarker} ... ${endMarker}`);
  }
  const body = String(innerHtml || "").trim();
  return html.replace(re, `${startMarker}\n${body ? `${body}\n` : ""}${endMarker}`);
};

const updateHomeHtmlFirstCards = async (entries, sourceUrlHealth) => {
  const homePages = [
    { path: homeIndexPath, locale: "en" },
    { path: homeFrIndexPath, locale: "fr" },
    { path: homeDeIndexPath, locale: "de" },
    { path: homeEsIndexPath, locale: "es" },
  ];

  for (const page of homePages) {
    const html = await fs.readFile(page.path, "utf8");
    let next = replaceMarkedBlock(
      html,
      HOME_WORK_SECTION_START,
      HOME_WORK_SECTION_END,
      buildHomeWorkSectionHtml(entries, page.locale, sourceUrlHealth)
    );
    next = replaceMarkedBlock(
      next,
      HOME_INTERVIEWS_SECTION_START,
      HOME_INTERVIEWS_SECTION_END,
      buildHomeInterviewsPreviewSectionHtml(page.locale, sourceUrlHealth)
    );
    await fs.writeFile(page.path, next, "utf8");
  }
};

const stripCanonicalLinks = (html = "") =>
  String(html || "").replace(
    /<link\s+[^>]*rel=["']canonical["'][^>]*href=["'][^"']*["'][^>]*\/?>|<link\s+[^>]*href=["'][^"']*["'][^>]*rel=["']canonical["'][^>]*\/?>/gi,
    ""
  );

const stripAlternateHreflangLinks = (html = "") =>
  String(html || "").replace(
    /<link\s+[^>]*rel=["']alternate["'][^>]*hreflang=["'][^"']+["'][^>]*href=["'][^"']*["'][^>]*\/?>|<link\s+[^>]*href=["'][^"']*["'][^>]*hreflang=["'][^"']+["'][^>]*rel=["']alternate["'][^>]*\/?>/gi,
    ""
  );

const applyEditorialIdentity = async () => {
  for (const file of await listHtmlFiles(siteDir)) {
    const original = await fs.readFile(file, "utf8");
    if (!/<body\b/i.test(original) || /http-equiv=["']refresh["']/i.test(original)) continue;
    let html = original.replace(/\s*<link\b[^>]*data-editorial-identity[^>]*>/gi, "");
    html = html.replace(/<body\b([^>]*)>/i, (_tag, attrs) => {
      const classes = attrs.match(/\bclass="([^"]*)"/i);
      if (!classes) return `<body${attrs} class="editorial-v3">`;
      const names = new Set(classes[1].split(/\s+/).filter(Boolean));
      names.add("editorial-v3");
      return `<body${attrs.replace(classes[0], `class="${[...names].join(" ")}"`)}>`;
    });
    // Keep identity last so legacy inline layouts cannot restore old fonts/colors.
    html = appendHeadMarkup(html, [
      '<link data-editorial-identity rel="preload" href="/assets/fonts/bricolage-grotesque-v1.ttf" as="font" type="font/ttf" crossorigin />',
      '<link data-editorial-identity rel="preload" href="/assets/fonts/onest-v1.ttf" as="font" type="font/ttf" crossorigin />',
      '<link data-editorial-identity rel="stylesheet" href="/identity.css" />',
    ]);
    if (html !== original) await fs.writeFile(file, html, "utf8");
  }
};

const appendHeadMarkup = (html = "", lines = []) => {
  const normalized = lines.map((line) => String(line || "").trim()).filter(Boolean);
  if (normalized.length === 0) return html;
  const compactHead = String(html || "").replace(/\n(?:[ \t]*\n){2,}(?=[ \t]*<\/head>)/gi, "\n");
  return compactHead.replace(/<\/head>/i, `    ${normalized.join("\n    ")}\n  </head>`);
};

const HOME_PERFORMANCE_PAGES = new Set(["index.html", "fr/index.html", "de/index.html", "es/index.html"]);
const BIO_PERFORMANCE_PAGES = new Set(["bio/index.html", "bio/fr/index.html", "bio/de/index.html", "bio/es/index.html"]);
const CONTACT_SCRIPT_PAGE = "contact/index.html";
const ROUTE_STYLESHEET_RE = /^\/(?:home|bio|cases|contact)\/[^"']+\.css(?:\?[^"']*)?$/i;
const GOOGLE_FONT_LINK_RE = /\n?[ \t]*<link\b[^>]*(?:fonts\.googleapis\.com|fonts\.gstatic\.com)[^>]*>\s*/gi;
const CONTACT_SCRIPT_RE =
  /\n?[ \t]*<script\b[^>]*\bsrc=["'][^"']*\/contact\/contact(?:\.[a-f0-9]{10})?\.js["'][^>]*>\s*<\/script>\s*/gi;
const ROUTE_PRELOAD_RE = /^[ \t]*<link\b[^>]*\bdata-route-preload\b[^>]*>[ \t]*\n?/gim;
const LCP_PRELOAD_RE = /^[ \t]*<link\b[^>]*\bdata-lcp-preload\b[^>]*>[ \t]*\n?/gim;

const cleanupHeadWhitespace = (html = "") =>
  String(html || "")
    .replace(/\n[ \t]+(?=\n)/g, "\n")
    .replace(/\n{2,}([ \t]*>)/g, "\n$1")
    .replace(/(<\/script>)([ \t]*)(<\/body>)/gi, "$1\n  $3")
    .replace(/(<\/style>)([ \t]*)(<\/head>)/gi, "$1\n  $3")
    .replace(
      /(<link\b[^>]*\/?>|<meta\b[^>]*\/?>|<\/script>|<\/style>)([ \t]*)(?=<(?:link|meta|script|style|title)\b)/gi,
      "$1\n    "
    )
    .replace(/(<\/footer>)\s*(?=<script\b)/gi, "$1\n    ")
    .replace(/\n[ \t]*\n([ \t]*)(?=<link\b[^>]*\brel=["']canonical["'])/gi, "\n$1")
    .replace(/\n[ \t]*\n[ \t]*\n(?=[ \t]*<(?:link|meta|script|style|title)\b)/gi, "\n\n")
    .replace(/\n{4,}/g, "\n\n\n");

const addAttributeToTag = (tag = "", attrName = "", attrValue = "") => {
  const name = String(attrName || "").trim();
  if (!name || new RegExp(`\\s${escapeRegExpSafe(name)}(?:=|\\s|>)`, "i").test(tag)) return tag;
  const value = String(attrValue || "").trim();
  const insertion = value ? ` ${name}="${htmlEscape(value)}"` : ` ${name}`;
  return String(tag || "").replace(/\s*\/?>$/, (ending) => `${insertion}${ending}`);
};

const removeClassToken = (html = "", classToken = "") =>
  String(html || "").replace(/\sclass=["']([^"']*)["']/gi, (match, rawClasses) => {
    const classes = String(rawClasses || "")
      .split(/\s+/)
      .map((className) => className.trim())
      .filter(Boolean)
      .filter((className) => className !== classToken);
    return classes.length ? ` class="${htmlEscape(classes.join(" "))}"` : "";
  });

const stripContactEnhancementAttributes = (html = "") =>
  removeClassToken(String(html || ""), "js-email").replace(
    /\sdata-(?:user|domain|label|subject|copy-label|copied-label)=["'][^"']*["']/gi,
    ""
  );

const replacePhoneEnhancementLinks = (html = "") =>
  String(html || "").replace(
    /<a\b[^>]*\bclass=["'][^"']*\bjs-phone\b[^"']*["'][^>]*>[\s\S]*?<\/a\s*>/gi,
    '<a href="/contact/">phone via contact page</a>'
  );

const extractStylesheetHrefs = (html = "") => {
  const hrefs = [];
  const stylesheetRe =
    /<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/gi;
  for (const match of String(html || "").matchAll(stylesheetRe)) {
    const href = String(match[1] || "").trim();
    if (href) hrefs.push(href);
  }
  return hrefs;
};

const insertBeforeFirstStylesheet = (html = "", line = "") => {
  const markup = String(line || "").trim();
  if (!markup) return html;
  const stylesheetRe = /^[ \t]*<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["'][^"']+["'])[^>]*>/im;
  if (stylesheetRe.test(html)) {
    return html.replace(stylesheetRe, (match) => `    ${markup}\n    ${match.trimStart()}`);
  }
  return appendHeadMarkup(html, [markup]);
};

const addRouteStylesheetPreloads = (html = "") => {
  let next = String(html || "").replace(ROUTE_PRELOAD_RE, "");
  for (const href of extractStylesheetHrefs(next)) {
    if (!ROUTE_STYLESHEET_RE.test(href)) continue;
    next = insertBeforeFirstStylesheet(
      next,
      `<link rel="preload" as="style" href="${htmlEscape(href)}" data-route-preload />`
    );
  }
  return next;
};

const addLcpImagePreload = (html = "", publicPath = "") => {
  const href = withFixedImageVersion(publicPath);
  if (!href) return html;
  const stripped = String(html || "").replace(LCP_PRELOAD_RE, "");
  return insertBeforeFirstStylesheet(
    stripped,
    `<link rel="preload" as="image" href="${htmlEscape(href)}" fetchpriority="high" data-lcp-preload />`
  );
};

const prioritizeFirstImage = (html = "", publicPath = "") => {
  const cleanPublicPath = stripUrlQueryAndHash(publicPath);
  if (!cleanPublicPath) return html;
  let applied = false;
  return String(html || "").replace(/<img\b[^>]*>/gi, (tag) => {
    if (applied || !stripUrlQueryAndHash(tag).includes(cleanPublicPath)) return tag;
    applied = true;
    return addAttributeToTag(
      addAttributeToTag(addAttributeToTag(tag, "fetchpriority", "high"), "decoding", "async"),
      "loading",
      "eager"
    );
  });
};

const applyStaticPerformancePolicies = async () => {
  const htmlFiles = await listHtmlFiles(siteDir);
  for (const fullPath of htmlFiles) {
    const relativePath = toPosixPath(path.relative(siteDir, fullPath));
    let html = await fs.readFile(fullPath, "utf8");
    const original = html;

    html = html.replace(GOOGLE_FONT_LINK_RE, "");

    if (relativePath !== CONTACT_SCRIPT_PAGE) {
      html = html.replace(CONTACT_SCRIPT_RE, "");
      html = stripContactEnhancementAttributes(html);
      html = replacePhoneEnhancementLinks(html);
    }

    html = addRouteStylesheetPreloads(html);

    if (HOME_PERFORMANCE_PAGES.has(relativePath) || BIO_PERFORMANCE_PAGES.has(relativePath)) {
      html = addLcpImagePreload(html, FIXED_IMAGE_PATHS.portrait);
      html = prioritizeFirstImage(html, FIXED_IMAGE_PATHS.portrait);
    }

    const changedBeforeCleanup = html !== original;
    if (changedBeforeCleanup || !relativePath.startsWith("posts/")) {
      html = cleanupHeadWhitespace(html);
    }

    if (html !== original) {
      await fs.writeFile(fullPath, html, "utf8");
    }
  }
};

const staticHreflangConfigForPath = (relativePath = "") => {
  const normalizedPath = String(relativePath || "").trim().replace(/^\/+/, "");
  for (const cluster of SITE_CLUSTERS) {
    if (Object.values(cluster.pages).includes(normalizedPath)) return cluster;
  }
  return null;
};

const buildStaticHeadHreflangLinks = (relativePath = "") => {
  const cluster = staticHreflangConfigForPath(relativePath);
  if (!cluster) return [];
  const lines = [];
  for (const hreflang of Object.keys(cluster.pages)) {
    const targetPath = cluster.pages?.[hreflang];
    if (!targetPath) continue;
    lines.push(`<link rel="alternate" hreflang="${hreflang}" href="${canonicalUrl(targetPath)}" />`);
  }
  if (cluster.xDefault) {
    lines.push(`<link rel="alternate" hreflang="${X_DEFAULT}" href="${canonicalUrl(cluster.xDefault)}" />`);
  }
  return lines;
};

const applyStaticHeadSeoPolicies = async () => {
  for (const [relativePath, pageClass] of STATIC_PAGE_CLASSES.entries()) {
    const fullPath = path.join(siteDir, relativePath);
    let html;
    try {
      html = await fs.readFile(fullPath, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") continue;
      throw error;
    }
    html = stripCanonicalLinks(html);
    html = stripAlternateHreflangLinks(html);
    html = appendHeadMarkup(html, [
      `<link rel="canonical" href="${htmlEscape(canonicalUrl(relativePath))}" />`,
      ...buildStaticHeadHreflangLinks(relativePath),
    ]);
    html = html.replace(
      new RegExp(`title=["']${escapeRegExpSafe(LEGACY_PUBLICATIONS_FEED_TITLE)}["']`, "g"),
      `title="${PUBLICATIONS_FEED_TITLE}"`
    );
    const robotsValue = robotsMetaForPageClass(pageClass);
    html = upsertMetaTag(html, "name", "robots", robotsValue);
    await fs.writeFile(fullPath, html, "utf8");
  }
};

const upsertMetaTag = (html = "", attrName = "", attrValue = "", content = "") => {
  const normalizedContent = String(content || "").trim();
  if (!normalizedContent) return html;
  const tag = `<meta ${attrName}="${attrValue}" content="${htmlEscape(normalizedContent)}" />`;
  const escapedAttr = escapeRegExpSafe(String(attrValue || ""));
  const pairRe = new RegExp(
    `<meta\\s+[^>]*${attrName}=["']${escapedAttr}["'][^>]*content=["'][^"']*["'][^>]*\\/?>|<meta\\s+[^>]*content=["'][^"']*["'][^>]*${attrName}=["']${escapedAttr}["'][^>]*\\/?>`,
    "gi"
  );
  if (pairRe.test(html)) {
    let inserted = false;
    return html.replace(pairRe, () => {
      if (inserted) return "";
      inserted = true;
      return tag;
    });
  }
  return html.replace(/<\/head>/i, `    ${tag}\n  </head>`);
};

const upsertLinkRel = (html = "", relValue = "", href = "") => {
  const normalizedHref = String(href || "").trim();
  if (!normalizedHref) return html;
  const rel = String(relValue || "").trim();
  if (!rel) return html;
  const tag = `<link rel="${htmlEscape(rel)}" href="${htmlEscape(normalizedHref)}" />`;
  const escapedRel = escapeRegExpSafe(rel);
  const relRe = new RegExp(
    `<link\\s+[^>]*rel=["']${escapedRel}["'][^>]*href=["'][^"']*["'][^>]*\\/?>|<link\\s+[^>]*href=["'][^"']*["'][^>]*rel=["']${escapedRel}["'][^>]*\\/?>`,
    "i"
  );
  if (relRe.test(html)) {
    return html.replace(relRe, tag);
  }
  return html.replace(/<\/head>/i, `    ${tag}\n  </head>`);
};

const SITE_LANG_SWITCH_RE = /<(nav|div)\b([^>]*)\bclass=["']site-lang-switch["']([^>]*)>([\s\S]*?)<\/\1>/i;
const RAW_UI_HREF_PATTERNS = [
  /^\/rss\.xml$/i,
  /^\/sitemap(?:-[a-z]+)?\.xml$/i,
  /^\/data\/.+\.(?:json|tsv)$/i,
];
const BIO_CASE_LINK_BY_LOCALE = {
  en: '<li><a href="/cases/">Public context notes</a></li>',
  fr: '<li><a href="/cases/fr/">Notes de contexte public</a></li>',
  de: '<li><a href="/cases/de/">Notizen zum öffentlichen Kontext</a></li>',
  es: '<li><a href="/cases/es/">Notas de contexto público</a></li>',
};
const LEGACY_BIO_CASE_LINKS_BY_LOCALE = {
  en: [`<li><a href="/cases/">${["Case", "notes and clarifications"].join(" ")}</a></li>`],
  fr: [`<li><a href="/cases/fr/">${["Notes de", "cas et clarifications"].join(" ")}</a></li>`],
  de: [`<li><a href="/cases/de/">${["Fall", "dokumentation und Klarstellungen"].join("")}</a></li>`],
  es: [`<li><a href="/cases/es/">${["Notas de", "casos y aclaraciones"].join(" ")}</a></li>`],
};
const STATIC_TRUST_BLOCKS = [
  { path: homeIndexPath, marker: "home", variant: "full", locale: "en" },
  { path: homeFrIndexPath, marker: "home", variant: "full", locale: "fr" },
  { path: homeDeIndexPath, marker: "home", variant: "full", locale: "de" },
  { path: homeEsIndexPath, marker: "home", variant: "full", locale: "es" },
  { path: bioIndexPath, marker: "bio", variant: "minimal", locale: "en" },
  { path: contactIndexPath, marker: "contact", variant: "minimal", locale: "en" },
];

const extractAlternateHrefMap = (html = "") => {
  const out = new Map();
  const matches = String(html || "").matchAll(
    /<link\s+[^>]*rel=["']alternate["'][^>]*hreflang=["']([^"']+)["'][^>]*href=["']([^"']+)["'][^>]*\/?>|<link\s+[^>]*href=["']([^"']+)["'][^>]*hreflang=["']([^"']+)["'][^>]*rel=["']alternate["'][^>]*\/?>/gi
  );
  for (const match of matches) {
    const hreflang = String(match[1] || match[4] || "")
      .trim()
      .toLowerCase();
    const href = String(match[2] || match[3] || "").trim();
    if (!hreflang || !href) continue;
    out.set(hreflang, href);
  }
  return out;
};

const toSiteRelativeHref = (href = "") => {
  const raw = String(href || "").trim();
  if (!raw) return "";
  try {
    const url = new URL(raw, baseUrl);
    if (url.origin !== baseUrl) return raw;
    return `${url.pathname}${url.search}${url.hash}` || "/";
  } catch {
    return raw;
  }
};

const buildSiteLanguageSwitchHtml = (html = "", fallbackRelativePath = "index.html") => {
  const match = String(html || "").match(SITE_LANG_SWITCH_RE);
  if (!match) return html;

  const tagName = String(match[1] || "div").toLowerCase();
  const rawAttrs = `${String(match[2] || "")} class="site-lang-switch"${String(match[3] || "")}`;
  const ariaLabel = rawAttrs.match(/\baria-label=["']([^"']+)["']/i)?.[1] || "Site language";
  const attrsWithoutAria = rawAttrs.replace(/\s*\baria-label=["'][^"']+["']/i, "").replace(/\s+/g, " ").trim();

  const alternates = extractAlternateHrefMap(html);
  const htmlLang = extractHtmlLang(html);
  const currentHref = extractCanonicalHref(html, fallbackRelativePath);
  if (!alternates.has(htmlLang)) alternates.set(htmlLang, currentHref);

  const links = PRIMARY_LANGUAGES.filter(lang => alternates.has(lang)).map((lang) => {
    const href = toSiteRelativeHref(alternates.get(lang));
    const isActive = lang === htmlLang;
    return `<a${isActive ? ` class="active"` : ""} href="${htmlEscape(href)}"${isActive ? ` aria-current="page"` : ""}>${lang.toUpperCase()}</a>`;
  });

  const more = SITE_LANGUAGES.filter(lang => !PRIMARY_LANGUAGES.includes(lang) && alternates.has(lang));
  if (more.length) {
    const isExtra = more.includes(htmlLang);
    const label = isExtra ? htmlLang.toUpperCase() : localCopy[htmlLang]?.more || "More";
    const choices = more.map(lang => {
      const current = lang === htmlLang ? ' aria-current="page"' : "";
      return `<a lang="${lang}" dir="auto" href="${htmlEscape(toSiteRelativeHref(alternates.get(lang)))}"${current}>${LANGUAGE_NAMES[lang]}</a>`;
    });
    links.push(`<button class="more-languages${isExtra ? " current-language" : ""}" type="button" popovertarget="language-list">${label}</button>
        <div id="language-list" popover>${choices.join("\n          ")}</div>`);
  }

  if (links.length === 0) return html;

  const replacement = `<${tagName}${attrsWithoutAria ? ` ${attrsWithoutAria}` : ""} aria-label="${htmlEscape(
    ariaLabel
  )}">\n        ${links.join("\n        ")}\n      </${tagName}>`;

  return html.replace(SITE_LANG_SWITCH_RE, replacement);
};

const applyStaticLanguageSwitchPolicies = async () => {
  for (const relativePath of STATIC_ENTITY_SECTIONS) {
    const fullPath = path.join(siteDir, relativePath);
    let html;
    try {
      html = await fs.readFile(fullPath, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") continue;
      throw error;
    }
    let nextHtml = buildSiteLanguageSwitchHtml(html, relativePath);
    if (nextHtml.includes('id="language-list"')) {
      nextHtml = nextHtml.replace(/^[ \t]*<link data-languages [^>]+>\n?/gm, "");
      nextHtml = appendHeadMarkup(nextHtml, ['<link data-languages rel="stylesheet" href="/languages.css" />']);
    }
    if (nextHtml !== html) {
      await fs.writeFile(fullPath, nextHtml, "utf8");
    }
  }
};

const READER_HEADER_RE = /<header\b[^>]*class=["'][^"']*topbar[^"']*["'][^>]*>[\s\S]*?<\/header>\s*/i;
const ARCHIVE_HEADER_RE = /<header\b[^>]*class=["'][^"']*archive-header[^"']*["'][^>]*>[\s\S]*?<\/header>\s*/i;
const PRIMARY_NAV_RE = /<nav\b(?![^>]*class=["'][^"']*site-lang-switch[^"']*["'])[^>]*aria-label=["']Primary(?: navigation)?["'][^>]*>[\s\S]*?<\/nav>\s*/i;
const FOOTER_RE =
  /<footer\b[^>]*class=["'][^"']*(?:footer|secondary-nav|selected-secondary|archive-footer)[^"']*["'][^>]*>[\s\S]*?<\/footer>\s*/i;
const FOOTER_UTILITY_RE = /<details\b[^>]*class=["'][^"']*footer-utility[^"']*["'][^>]*>[\s\S]*?<\/details>\s*/gi;
const ARCHIVE_LAYOUT_STYLE_RE = /^[ \t]*<style id=["']archive-layout-styles["'][^>]*>[\s\S]*?<\/style>/im;

const appendBodyClass = (html = "", className = "") =>
  String(html || "").replace(/<body\b([^>]*)>/i, (match, attrs) => {
    const classMatch = String(attrs || "").match(/\bclass=["']([^"']*)["']/i);
    if (!classMatch) return `<body${attrs || ""} class="${className}">`;
    const existing = new Set(
      String(classMatch[1] || "")
        .split(/\s+/)
        .map((token) => token.trim())
        .filter(Boolean)
    );
    existing.add(className);
    return match.replace(classMatch[0], `class="${Array.from(existing).join(" ")}"`);
  });

const insertAfterBodyLead = (html = "", markup = "") => {
  const ornamentRe = /(<body\b[^>]*>\s*(?:<div\b[^>]*class=["'][^"']*bg-ornament[^"']*["'][^>]*><\/div>\s*)?)/i;
  if (ornamentRe.test(html)) {
    return html.replace(ornamentRe, `$1${markup}\n`);
  }
  return html.replace(/<body\b[^>]*>/i, (match) => `${match}\n${markup}\n`);
};

const appendFooterBeforeBodyClose = (html = "", markup = "") => {
  const source = String(html || "");
  const bodyOpenMatch = source.match(/<body\b[^>]*>/i);
  const bodyCloseIndex = source.toLowerCase().lastIndexOf("</body>");
  if (!bodyOpenMatch || bodyCloseIndex === -1) return source;
  const bodyOpenEnd = (bodyOpenMatch.index || 0) + bodyOpenMatch[0].length;
  const beforeBodyContent = source.slice(0, bodyOpenEnd);
  const bodyInner = source.slice(bodyOpenEnd, bodyCloseIndex);
  const afterClose = source.slice(bodyCloseIndex);
  const trailingScriptsMatch = bodyInner.match(/((?:\s*<script\b[\s\S]*?<\/script>\s*)+)$/i);
  if (trailingScriptsMatch) {
    const scripts = trailingScriptsMatch[1];
    const bodyContentWithoutScripts = bodyInner.slice(0, bodyInner.length - scripts.length);
    return `${beforeBodyContent}${bodyContentWithoutScripts}${markup}\n${scripts}${afterClose}`;
  }
  return `${beforeBodyContent}${bodyInner}${markup}\n  ${afterClose}`;
};

const ensureArchiveLayoutStyles = (html = "") => {
  const styleBlock = `    <style id="archive-layout-styles">\n${ARCHIVE_LAYOUT_CSS.trim()}\n    </style>`;
  if (ARCHIVE_LAYOUT_STYLE_RE.test(html)) return html.replace(ARCHIVE_LAYOUT_STYLE_RE, styleBlock);
  return html.replace(/<\/head>/i, `${styleBlock}\n  </head>`);
};

const EXPLICIT_SELECTED_FOOTER_PATHS = new Set([
  "fr/index.html",
  "de/index.html",
  "es/index.html",
  "bio/fr/index.html",
  "bio/de/index.html",
  "bio/es/index.html",
  "insights/fr/index.html",
  "insights/de/index.html",
  "insights/es/index.html",
  "interviews/fr/index.html",
  "interviews/de/index.html",
  "interviews/es/index.html",
]);

const selectedFooterLabelContextForPath = (relativePath = "") =>
  EXPLICIT_SELECTED_FOOTER_PATHS.has(String(relativePath || "").replace(/^\/+/, "")) ? "footer" : "";

const injectLayoutChrome = (html = "", relativePath = "") => {
  const layout = resolveStaticLayout(relativePath);
  if (!layout) return html;

  const htmlLang = extractHtmlLang(html);
  const footerLabelContext = selectedFooterLabelContextForPath(relativePath);
  let next = String(html || "");
  next = next.replace(FOOTER_UTILITY_RE, "");

  if (layout.family === LAYOUT_FAMILY.READER) {
    next = next.replace(READER_HEADER_RE, "");
    next = next.replace(FOOTER_RE, "");
    next = insertAfterBodyLead(next, renderReaderHeader({ locale: htmlLang, currentKey: layout.currentKey }));
    const local = htmlLang !== "en" && ["home", "bio"].includes(layout.currentKey);
    next = appendFooterBeforeBodyClose(next, renderReaderFooter({ locale: htmlLang, labelContext: footerLabelContext, local }));
    return next;
  }

  next = appendBodyClass(next, "archive-layout");
  next = ensureArchiveLayoutStyles(next);
  next = next.replace(ARCHIVE_HEADER_RE, "");
  next = next.replace(READER_HEADER_RE, "");
  next = next.replace(PRIMARY_NAV_RE, "");
  next = next.replace(FOOTER_RE, "");
  next = insertAfterBodyLead(next, renderArchiveHeader({ locale: htmlLang, currentKey: layout.currentKey }));
  next = appendFooterBeforeBodyClose(next, renderArchiveFooter({ locale: htmlLang, labelContext: footerLabelContext, showResources: layout.currentKey === "insights" }));
  return next;
};

const ensureBioCaseLink = (html = "", locale = "en") => {
  const caseLink = BIO_CASE_LINK_BY_LOCALE[locale] || BIO_CASE_LINK_BY_LOCALE.en;
  let next = String(html);
  for (const legacyLink of LEGACY_BIO_CASE_LINKS_BY_LOCALE[locale] || []) {
    next = next.replace(new RegExp(`\\s*${escapeRegExpSafe(legacyLink)}\\n?`, "g"), "\n");
  }
  if (next.includes(caseLink)) return next;
  const start = next.indexOf("<h3>Additional references</h3>");
  if (start !== -1) {
    const ulOpen = next.indexOf("<ul>", start);
    const ulClose = next.indexOf("</ul>", ulOpen);
    if (ulOpen !== -1 && ulClose !== -1) {
      return `${next.slice(0, ulClose)}          ${caseLink}\n        ${next.slice(ulClose)}`;
    }
  }
  const refsStart = next.indexOf('<section class="refs-card">');
  if (refsStart === -1) return next;
  const ulOpen = next.indexOf("<ul>", refsStart);
  const ulClose = next.indexOf("</ul>", ulOpen);
  if (ulOpen === -1 || ulClose === -1) return next;
  return `${next.slice(0, ulClose)}          ${caseLink}\n        ${next.slice(ulClose)}`;
};

const listHtmlFilesRecursively = async (dir) => {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const out = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await listHtmlFilesRecursively(fullPath)));
      continue;
    }
    if (entry.isFile() && entry.name.toLowerCase().endsWith(".html")) {
      out.push(fullPath);
    }
  }
  return out;
};

const applyNavigationUiPolicies = async () => {
  const htmlFiles = await listHtmlFilesRecursively(siteDir);
  for (const fullPath of htmlFiles) {
    let html = await fs.readFile(fullPath, "utf8");
    const relativePath = path.relative(siteDir, fullPath).replace(/\\/g, "/");
    html = injectLayoutChrome(html, relativePath);
    if (relativePath === "bio/index.html") html = ensureBioCaseLink(html, "en");
    if (relativePath === "bio/fr/index.html") html = ensureBioCaseLink(html, "fr");
    if (relativePath === "bio/de/index.html") html = ensureBioCaseLink(html, "de");
    if (relativePath === "bio/es/index.html") html = ensureBioCaseLink(html, "es");
    await fs.writeFile(fullPath, html, "utf8");
  }
};

const applyStaticTrustBlockPolicies = async () => {
  for (const block of STATIC_TRUST_BLOCKS) {
    let html;
    try {
      html = await fs.readFile(block.path, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") continue;
      throw error;
    }
    const next = replaceTrustBlock(html, block.marker, {
      variant: block.variant,
      locale: block.locale,
    });
    await fs.writeFile(block.path, next, "utf8");
  }
};

const applyStaticSocialPreviewPolicies = async () => {
  for (const [relativePath, imageType] of STATIC_SOCIAL_IMAGE_POLICY.entries()) {
    const fullPath = path.join(siteDir, relativePath);
    let html;
    try {
      html = await fs.readFile(fullPath, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") continue;
      throw error;
    }

    const title = extractTitleTag(html);
    const description = extractMetaTagContent(html, "name", "description");
    const canonical = extractLinkHref(html, "canonical") || canonicalUrl(relativePath);
    const type = extractMetaTagContent(html, "property", "og:type") || "website";
    const existingImage = extractMetaTagContent(html, "property", "og:image");
    const preferredImage = SOCIAL_OG_IMAGE_BY_TYPE[imageType] || SOCIAL_OG_IMAGE_BY_TYPE.default || DEFAULT_SOCIAL_IMAGE;
    const imageUrl = preferredImage || existingImage || DEFAULT_SOCIAL_IMAGE;
    const socialMeta = buildSocialMetaSpec({
      title,
      socialTitle: title,
      description,
      canonical,
      type,
      imageUrl,
    });

    html = upsertMetaTag(html, "property", "og:type", socialMeta.type);
    html = upsertMetaTag(html, "property", "og:title", socialMeta.socialTitle);
    html = upsertMetaTag(html, "property", "og:description", socialMeta.description);
    html = upsertMetaTag(html, "property", "og:url", socialMeta.canonical);
    html = upsertMetaTag(html, "property", "og:site_name", socialMeta.siteName);
    html = upsertMetaTag(html, "property", "og:image", socialMeta.imageUrl);
    html = upsertMetaTag(html, "property", "og:image:width", socialMeta.imageWidth);
    html = upsertMetaTag(html, "property", "og:image:height", socialMeta.imageHeight);
    html = upsertMetaTag(html, "property", "og:image:type", OG_IMAGE_TYPE);
    html = upsertMetaTag(html, "property", "og:image:secure_url", socialMeta.imageUrl);
    html = upsertMetaTag(html, "name", "twitter:card", socialMeta.twitterCard);
    html = upsertMetaTag(html, "name", "twitter:title", socialMeta.socialTitle);
    html = upsertMetaTag(html, "name", "twitter:description", socialMeta.description);
    html = upsertMetaTag(html, "name", "twitter:image", socialMeta.imageUrl);
    html = upsertMetaTag(html, "name", "twitter:image:src", socialMeta.imageUrl);
    html = upsertMetaTag(html, "name", "twitter:creator", socialMeta.twitterCreator);
    html = upsertLinkRel(html, "image_src", socialMeta.imageUrl);

    await fs.writeFile(fullPath, html, "utf8");
  }
};

const FIRST_JSONLD_SCRIPT_RE = /<script type=["']application\/ld\+json["']>\s*([\s\S]*?)\s*<\/script>/i;

const STATIC_ENTITY_RETENTION_TYPES = new Set(["FAQPage", "ItemList", "QAPage", "ClaimReview"]);

const STATIC_SECTION_LABELS = {
  en: {
    home: "Home",
    bio: "Bio",
    cases: "Public context notes",
    selected: "Selected Work",
    interviews: "Interviews",
    contact: "Contact",
    archive: "Archive",
    insights: "Publications and interviews",
    search: "Search",
    about: "About",
    posts: "Posts",
    page: "Page",
  },
  fr: {
    home: "Accueil",
    bio: "Biographie",
    cases: "Notes de contexte public",
    selected: "Travaux sélectionnés",
    interviews: "Entretiens",
    contact: "Contact",
    archive: "Archives",
    insights: "Publications et entretiens",
    search: "Recherche",
    about: "À propos",
    posts: "Publications",
    page: "Page",
  },
  de: {
    home: "Startseite",
    bio: "Biografie",
    cases: "Notizen zum öffentlichen Kontext",
    selected: "Ausgewählte Arbeiten",
    interviews: "Interviews",
    contact: "Kontakt",
    archive: "Archiv",
    insights: "Publikationen und Interviews",
    search: "Suche",
    about: "Über",
    posts: "Beiträge",
    page: "Seite",
  },
  es: {
    home: "Inicio",
    bio: "Biografía",
    cases: "Notas de contexto público",
    selected: "Trabajo seleccionado",
    interviews: "Entrevistas",
    contact: "Contacto",
    archive: "Archivo",
    insights: "Publicaciones y entrevistas",
    search: "Búsqueda",
    about: "Acerca de",
    posts: "Publicaciones",
    page: "Página",
  },
};

const extractHtmlLang = (html = "") => {
  const match = String(html || "").match(/<html[^>]*\blang=["']([^"']+)["']/i);
  const lang = String(match?.[1] || "en").trim().slice(0, 2).toLowerCase();
  return SITE_LANGUAGES.includes(lang) ? lang : "en";
};

const extractCanonicalHref = (html = "", fallbackRelativePath = "index.html") => {
  const source = String(html || "");
  const match = source.match(
    /<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*\/?>|<link\s+[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*\/?>/i
  );
  const href = String(match?.[1] || match?.[2] || "").trim();
  return href || canonicalUrl(fallbackRelativePath);
};

const extractHeadTitle = (html = "") => {
  const match = String(html || "").match(/<title>([\s\S]*?)<\/title>/i);
  return htmlToText(match?.[1] || "").trim();
};

const extractMetaDescription = (html = "") => {
  const match = String(html || "").match(
    /<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*\/?>|<meta\s+[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*\/?>/i
  );
  return decodeHtmlEntities(String(match?.[1] || match?.[2] || "")).trim();
};

const parseFirstJsonLdGraph = (html = "") => {
  const match = String(html || "").match(FIRST_JSONLD_SCRIPT_RE);
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[1]);
    if (Array.isArray(parsed?.["@graph"])) return parsed["@graph"];
    if (parsed && typeof parsed === "object") return [parsed];
    return [];
  } catch {
    return [];
  }
};

const inferStaticSectionKey = (relativePath = "") => {
  const clean = String(relativePath || "").replace(/^\/+/, "");
  if (!clean) return "home";
  if (clean === "index.html" || /^(fr|de|es)\/index\.html$/i.test(clean)) return "home";
  const first = clean.split("/")[0].toLowerCase();
  if (
    ["bio", "cases", "selected", "interviews", "contact", "archive", "insights", "search", "about", "posts"].includes(
      first
    )
  ) {
    return first;
  }
  return "page";
};

const inferStaticPageType = (relativePath = "") => {
  const clean = String(relativePath || "").replace(/^\/+/, "").toLowerCase();
  if (clean.startsWith("contact/")) return "ContactPage";
  if (clean.startsWith("bio/")) return "ProfilePage";
  if (TOPIC_PAGES.has(clean)) return "CollectionPage";
  if (
    clean.startsWith("selected/") ||
    clean.startsWith("interviews/") ||
    clean.startsWith("archive/") ||
    clean.startsWith("insights/") ||
    clean.startsWith("posts/")
  ) {
    return "CollectionPage";
  }
  return "WebPage";
};

const inferPageNodeId = (canonical = "", relativePath = "", pageType = "WebPage") => {
  return buildPageNodeId(canonical, pageType);
};

const languageHomeUrl = (htmlLang = "en") =>
  htmlLang === "en" ? canonicalUrl("index.html") : canonicalUrl(`${htmlLang}/index.html`);

const sectionLabelForLang = (sectionKey = "page", htmlLang = "en") => {
  if (sectionKey === "home" && localCopy[htmlLang]) return localCopy[htmlLang].home;
  const pack = STATIC_SECTION_LABELS[htmlLang] || STATIC_SECTION_LABELS.en;
  return pack[sectionKey] || pack.page;
};

const retainedStaticNodes = (nodes = []) => {
  const retained = [];
  const seen = new Set();
  for (const node of Array.isArray(nodes) ? nodes : []) {
    if (!node || typeof node !== "object") continue;
    const type = String(node["@type"] || "").trim();
    if (!STATIC_ENTITY_RETENTION_TYPES.has(type)) continue;
    const key = String(node["@id"] || `${type}:${JSON.stringify(node)}`);
    if (seen.has(key)) continue;
    seen.add(key);
    retained.push(node);
  }
  return retained;
};

const replaceFirstJsonLdScript = (html = "", payload = {}) => {
  const script = `<script type="application/ld+json">\n${JSON.stringify(payload, null, 2).replaceAll("<", "\\u003c")}\n    </script>`;
  if (FIRST_JSONLD_SCRIPT_RE.test(html)) {
    return html.replace(FIRST_JSONLD_SCRIPT_RE, () => script);
  }
  return html.replace(/<\/head>/i, `    ${script}\n  </head>`);
};

// Match the linked edition, not the language of the site's archive note.
const professionalCitations = (entries) => {
  const works = new Map();
  for (const { item } of entries) {
    if (item.locale !== "en" || !isPublicRenderableItem(item) ||
        normalizeCardRole(item.role) !== CONTENT_ROLE.AUTHORED || !item.source) continue;
    const original = publicSourceUrl(item.originalSourceUrl || item.url);
    if (!original) continue;
    if (item.originalEdition) continue; // Registered with the original below.
    const addEdition = (url, name, date, language, outlet = item.source) => {
      if (!url || !name || !date || !language) return;
      const publisher = { "@type": "Organization", "@id": buildSourceEntityId(outlet, url), name: outlet };
      works.set(url, {
        "@type": "Article", "@id": url, url, name, datePublished: date, inLanguage: language,
        author: { "@id": PERSON_ID }, publisher,
      });
    };
    addEdition(original, item.sourceTitle || resolveDisplayTitle(item), item.sourcePublishedAt || item.date, item.sourceLanguage);
    const edition = item.translation;
    if (edition) {
      const url = publicSourceUrl(edition.url);
      addEdition(url, edition.title, edition.date, edition.language, edition.publisher);
      if (!works.has(original) || !works.has(url) || original === url) throw new Error("Invalid edition: " + item.id);
      const ref = ({ "@id": id, name, inLanguage, datePublished }) =>
        ({ "@type": "Article", "@id": id, url: id, name, inLanguage, datePublished });
      works.get(url).translationOfWork = ref(works.get(original));
      works.get(original).workTranslation = ref(works.get(url));
    }
  }
  return works;
};

const citedWorks = new Map([
  [SOURCES.rand, SOURCES.west],
  [SOURCES.brown, "https://carnegieendowment.org/posts/2016/01/web-of-control-the-future-of-the-russian-internet"],
  [SOURCES.cup, "https://www.themoscowtimes.com/2020/09/28/anonymous-telegram-channels-are-shaping-russias-reality-a71588"],
]);

const evidenceFor = (href, works) => {
  if (works.has(href)) return works.get(href);
  if (href === SCHOOL_ACCOUNT) {
    return { "@type": "SocialMediaPosting", "@id": href, url: href, author: { "@id": PERSON_ID } };
  }
  const name = PROJECT_SOURCES.get(href);
  if (!name) return;
  const cited = citedWorks.get(href);
  if (cited && !works.has(cited)) throw new Error("Missing cited work: " + cited);
  return {
    "@type": href === SOURCES.ej ? "ScholarlyArticle" : "CreativeWork",
    "@id": href, url: href, publisher: { "@type": "Organization", name },
    ...(cited ? { citation: works.get(cited) } : {}),
    ...(href === SOURCES.ej ? { mentions: { "@id": PERSON_ID } } : {}),
  };
};

const homepageCitations = (html, works) => [
  ...proofGroups.writing.map(([, , , href]) => {
    if (!works.has(href) || !html.includes('href="' + href + '"')) throw new Error("Missing byline: " + href);
    return works.get(href);
  }),
  ...proofGroups.references.map(([, name, , href]) => {
    if (!html.includes('href="' + href + '"')) throw new Error("Missing reference: " + href);
    return {
      "@type": "Article", "@id": href, url: href, mentions: { "@id": PERSON_ID },
      publisher: { "@type": "Organization", "@id": buildSourceEntityId(name, href), name },
    };
  }),
];

// These are mentions in the public biography, not affiliations or endorsements.
// The separate consulting example deliberately does not identify a client.
const profileEvidence = (html, lang, works) => {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || "";
  const urls = new Set([...main.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(match => match[1]));
  const citation = [...urls].map(href => evidenceFor(href, works)).filter(Boolean);
  const consulting = baseUrl + sectionUrl("consulting", lang);
  const mentions = [
    { "@id": "https://kf.agency/" },
    { "@type": "Organization", name: "Greenpeace Russia" },
    { "@type": "CollegeOrUniversity", name: "Stockholm School of Economics" },
  ];
  if (urls.has(sectionUrl("consulting", lang) + "#project-review")) {
    mentions.push({ "@type": "Service", "@id": consulting + "#service-project-review",
      url: consulting + "#project-review", provider: { "@id": PERSON_ID } });
  }
  return { mentions, ...(citation.length ? { citation } : {}) };
};

const professionalParts = (page, canonical, works, affiliations) =>
  page.sections.map(({ id, heading, links, service, organisations = [] }) => {
    const url = canonical + "#" + id;
    const part = { "@type": "WebPageElement", "@id": url, url, name: heading };
    if (service) {
      const projects = links.filter(([, href]) => href.startsWith("/projects/") && href.includes("#"))
        .map(([, href]) => ({ "@type": "WebPageElement", "@id": baseUrl + href, url: baseUrl + href }));
      part.mainEntity = {
        "@type": "Service", "@id": canonical + "#service-" + id, serviceType: service,
        name: service, url, provider: { "@id": PERSON_ID },
        ...(projects.length ? { subjectOf: projects } : {}),
      };
    }
    if (organisations.length) {
      part.mentions = organisations.map((name) => {
        const org = affiliations.find((org) => org.name === name);
        return org ? { "@id": org["@id"] } : { "@type": "Organization", name };
      });
    }
    const citations = links.map(([, href]) => evidenceFor(href, works)).filter(Boolean);
    if (citations.length) part.citation = citations;
    return part;
  });

const applyStaticEntityLayer = async (entries, localPages) => {
  const works = professionalCitations(entries);
  for (const relativePath of STATIC_ENTITY_SECTIONS) {
    const fullPath = path.join(siteDir, relativePath);
    let html;
    try {
      html = await fs.readFile(fullPath, "utf8");
    } catch (error) {
      if (error?.code === "ENOENT") continue;
      throw error;
    }

    const htmlLang = extractHtmlLang(html);
    const canonical = extractCanonicalHref(html, relativePath);
    const local = localPages.get(relativePath);
    const title = extractHeadTitle(html) || sectionLabelForLang(inferStaticSectionKey(relativePath), htmlLang);
    const description = extractMetaDescription(html);
    const sectionKey = inferStaticSectionKey(relativePath);
    const pageType = inferStaticPageType(relativePath);
    const pageId = inferPageNodeId(canonical, relativePath, pageType);
    const breadcrumbId = `${canonical}#breadcrumb`;
    const homeUrl = languageHomeUrl(htmlLang);
    const breadcrumbItems = [{ name: sectionLabelForLang("home", htmlLang), url: homeUrl }];
    if (canonical !== homeUrl) {
      const topic = TOPIC_PAGES.get(relativePath);
      if (topic) breadcrumbItems.push({ name: "Selected Work", url: canonicalUrl("selected/index.html") });
      const label = local?.title || topic?.title || PROFESSIONAL_PAGES.get(relativePath)?.title || sectionLabelForLang(sectionKey, htmlLang);
      breadcrumbItems.push({ name: label, url: canonical });
    }

    const existingGraph = parseFirstJsonLdGraph(html);
    const preservedNodes = retainedStaticNodes(existingGraph);
    const firstItemListId = preservedNodes.find((node) => node?.["@type"] === "ItemList" && node?.["@id"])?.["@id"];

    const { person, organization, website } = buildCoreEntities(htmlLang);
    const breadcrumb = buildBreadcrumbList(breadcrumbId, breadcrumbItems);
    const pageNode = {
      "@type": pageType,
      "@id": pageId,
      url: canonical,
      name: title,
      description: description || undefined,
      inLanguage: htmlLang,
      isPartOf: { "@id": WEBSITE_ID },
      about: { "@id": PERSON_ID },
      author: { "@id": PERSON_ID },
      publisher: { "@id": ORGANIZATION_ID },
      breadcrumb: { "@id": breadcrumbId },
    };

    const professional = local?.practice || PROFESSIONAL_PAGES.get(relativePath);
    const home = canonical === homeUrl;
    if (home || professional || pageType === "ProfilePage") {
      // Link current and former organisations without turning past roles into jobs.
      person.affiliation = person.affiliation.map((entry) => {
        const org = entry.affiliation || entry;
        const linked = { ...org, "@id": org.url };
        if (org.name === "KF Agency" || org.name === "Volna") linked.founder = { "@id": PERSON_ID };
        return entry.affiliation ? { ...entry, affiliation: linked } : linked;
      });
      person.worksFor["@id"] = person.worksFor.url;
      person.mainEntityOfPage = {
        "@id": professional || home ? buildPageNodeId(baseUrl + sectionUrl("bio", htmlLang), "ProfilePage") : pageId,
      };
    }
    if (home) {
      pageNode.citation = homepageCitations(html, works);
    } else if (professional) {
      const affiliations = person.affiliation.map((entry) => entry.affiliation || entry);
      pageNode.hasPart = professionalParts(professional, canonical, works, affiliations);
    } else if (pageType === "ProfilePage") {
      pageNode.mainEntity = { "@id": PERSON_ID };
      if (sectionKey === "bio") Object.assign(pageNode, profileEvidence(html, htmlLang, works));
    } else if (pageType === "CollectionPage" && firstItemListId) {
      pageNode.mainEntity = { "@id": firstItemListId };
    }

    const nextHtml = replaceFirstJsonLdScript(html, {
      "@context": "https://schema.org",
      "@graph": [person, organization, website, breadcrumb, pageNode, ...preservedNodes],
    });
    await fs.writeFile(fullPath, nextHtml, "utf8");
  }
};

const buildPostHtml = (item, postPath, idToPostPath, idToCluster, entries, idToStatus = new Map()) => {
  const itemId = String(item?.id || "").trim();
  const pageClass = String(idToStatus.get(itemId) || classifyPostPage(item)).toLowerCase();
  const displayTitle = resolveDisplayTitle(item);
  const metaTitle = buildPostMetaTitle(item, displayTitle);
  const title = `${metaTitle} | ${SITE_NAME}`;
  const summary = previewSummary(item);
  const description = buildPostMetaDescription(item) || "Publication summary with source context and key claims.";
  const semanticTags = normalizedArray(item.semantic_tags);
  const publicSemanticTags = sanitizeSemanticTags(semanticTags);
  const canonical = canonicalUrl(postPath);
  const postSocialImage =
    normalizeSourceUrl(item?.social_image || item?.og_image || item?.image || item?.card_image || "") ||
    SOCIAL_OG_IMAGE_BY_TYPE.posts ||
    DEFAULT_SOCIAL_IMAGE;
  const postSocialMeta = buildSocialMetaSpec({
    title,
    socialTitle: metaTitle,
    description,
    canonical,
    type: "article",
    imageUrl: postSocialImage,
  });
  const sourceLink = publicSourceUrl(item.url);
  const htmlLang = toHtmlLang(item.language);
  const postLabels = postUiLabels(htmlLang);
  const sourceCtaLabel = sourceActionLabel(item, htmlLang);
  const editorialTopic = EDITORIAL_TOPICS.find((topic) => topic.items.includes(itemId));
  const topicRoute = editorialTopic ? `<li><a href="/${editorialTopic.slug}/">${htmlEscape(editorialTopic.title)}</a></li>` : "";
  const { alternates, xDefaultHref } = getAlternatesForItem(
    item,
    idToPostPath,
    idToCluster,
    idToStatus,
    false
  );
  const hreflangHeadLinks = buildHeadHreflangLinks(alternates, xDefaultHref);
  const languageLinks = alternates.map(
    (alt) =>
      `<li><a href="${htmlEscape(alt.href)}">${htmlEscape(String(alt.hreflang).toUpperCase())}</a></li>`
  );
  const groups = buildRelatedPostGroups(item, entries);
  const candidates = [...groups.relatedBySection, ...groups.relatedByTopic, ...groups.relatedBySource]
    .filter((entry) => normalizeLang(entry.item.language) === normalizeLang(item.language));
  const related = [...new Map(candidates.map((entry) => [entry.item.id, entry])).values()].slice(0, 4);
  const topicLinks = buildRelatedLinks(related);
  const selectedSectionId = classifySelectedSection(item);
  const selectedSectionLabel = selectedSectionLabelById(selectedSectionId);
  const localizedHomeHref = htmlLang === "en" ? "/" : `/${htmlLang}/`;
  const localizedBioHref = htmlLang === "en" ? "/bio/" : `/bio/${htmlLang}/`;
  const localizedInterviewsHref = htmlLang === "en" ? "/interviews/" : `/interviews/${htmlLang}/`;
  const localizedInsightsHref = htmlLang === "en" ? "/insights/" : `/insights/${htmlLang}/`;
  const { person, organization, website } = buildCoreEntities(htmlLang);
  const pageId = buildPageNodeId(canonical, "WebPage");
  const articleId = `${canonical}#article`;
  const breadcrumbId = `${canonical}#breadcrumb`;
  // Original publication dates are not dates of this site's annotation.
  const publishedIso = toIsoTimestamp(item.annotationPublishedAt) || undefined;
  const modifiedIso = toIsoTimestamp(item.annotationModifiedAt) || undefined;
  const breadcrumb = buildBreadcrumbList(breadcrumbId, [
    { name: sectionLabelForLang("home", htmlLang), url: languageHomeUrl(htmlLang) },
    { name: "Posts", url: canonicalUrl("posts/index.html") },
    { name: displayTitle, url: canonical },
  ]);
  const sourceName = normalizeText(item.source || "");
  const edition = item.translation;
  if (edition && (!publicSourceUrl(edition.url) || !edition.language || !edition.title || !toIsoTimestamp(edition.date))) {
    throw new Error("Invalid translation: " + item.id);
  }
  const originalSourceLink = publicSourceUrl(item.originalSourceUrl || item.url);
  const sourceEntityLink = sourceEntityUrl(originalSourceLink);
  const sourceOrigin = sourceEntityLink
    ? (() => {
        try {
          return new URL(sourceEntityLink).origin;
        } catch {
          return undefined;
        }
      })()
    : undefined;
  const sourceNodeId = originalSourceLink && sourceName ? buildSourceEntityId(sourceName, originalSourceLink) : undefined;
  const sourceOrganization =
    sourceNodeId && sourceName
      ? {
          "@type": "Organization",
          "@id": sourceNodeId,
          name: sourceName,
          url: sourceOrigin || sourceLink,
          sameAs: sourceOrigin ? [sourceOrigin] : undefined,
        }
      : undefined;
  const basedOn =
    sourceLink
      ? {
          "@type": "CreativeWork",
          "@id": originalSourceLink,
          url: originalSourceLink,
          name: item.sourceTitle || displayTitle,
          translationOfWork: item.originalEdition ? {
            "@type": "CreativeWork", "@id": item.originalEdition.url, url: item.originalEdition.url,
            name: item.originalEdition.title, inLanguage: item.originalEdition.language,
            publisher: { "@type": "Organization", name: item.originalEdition.publisher },
          } : undefined,
          workTranslation: edition ? {
            "@type": "CreativeWork",
            "@id": edition.url,
            publisher: edition.publisher ? { "@type": "Organization", name: edition.publisher } : undefined,
            translationOfWork: { "@id": originalSourceLink },
            name: edition.title,
            url: edition.url,
            inLanguage: edition.language,
            datePublished: edition.date,
          } : undefined,
          datePublished: item.sourcePublishedAt || item.date || undefined,
          inLanguage: item.sourceLanguage || undefined,
          publisher: sourceOrganization ? { "@id": sourceNodeId } : undefined,
          author: normalizeCardRole(item.role) === CONTENT_ROLE.AUTHORED ? { "@id": PERSON_ID } : undefined,
        }
      : undefined;
  const normalizedRole = normalizeCardRole(item?.role);
  const articleAuthor = normalizedRole === CONTENT_ROLE.AUTHORED ? { "@id": PERSON_ID } : undefined;
  const sourceCtaHtml = sourceLink
    ? `\n        <p class="source"><a href="${htmlEscape(sourceLink)}" rel="noreferrer" target="_blank">${htmlEscape(sourceCtaLabel)}${edition ? " (" + htmlEscape(item.sourceLanguage.toUpperCase()) + ")" : ""}</a></p>`
    : "";
  const originalEditionLink = item.originalEdition
    ? `\n        <p class="meta"><a href="${htmlEscape(item.originalEdition.url)}" hreflang="ru">Russian original · ${htmlEscape(item.originalEdition.publisher)}</a></p>`
    : "";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      person,
      organization,
      website,
      breadcrumb,
      ...(sourceOrganization ? [sourceOrganization] : []),
      {
        "@type": "WebPage",
        "@id": pageId,
        url: canonical,
        name: displayTitle,
        mainEntity: { "@id": articleId },
        breadcrumb: { "@id": breadcrumbId },
        inLanguage: htmlLang,
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
      },
      {
        "@type": "Article",
        "@id": articleId,
        headline: displayTitle,
        description,
        abstract: summary || undefined,
        articleBody: item.annotationParagraphs?.length ? [summary, ...item.annotationParagraphs].join("\n\n") : undefined,
        inLanguage: htmlLang,
        datePublished: publishedIso,
        dateModified: modifiedIso,
        author: articleAuthor,
        publisher: { "@id": ORGANIZATION_ID },
        isPartOf: { "@id": WEBSITE_ID },
        mainEntityOfPage: { "@id": pageId },
        about: { "@id": PERSON_ID },
        url: canonical,
        citation: item.republicationPublisher ? {
          "@type": "CreativeWork",
          "@id": sourceLink, url: sourceLink,
          publisher: { "@type": "Organization", name: item.republicationPublisher },
          isBasedOn: { "@type": "CreativeWork", "@id": originalSourceLink, url: originalSourceLink },
        } : sourceLink || undefined,
        isBasedOn: basedOn,
        genre: ["Archive annotation", normalizedRole],
        mentions: sourceOrganization ? { "@id": sourceNodeId } : undefined,
        keywords: publicSemanticTags.length > 0 ? publicSemanticTags.join(", ") : undefined,
        isAccessibleForFree: true,
      },
    ],
  };

  return `<!doctype html>
<html lang="${htmlLang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${htmlEscape(title)}</title>
    <meta name="description" content="${htmlEscape(description)}" />
    <link rel="canonical" href="${canonical}" />
    ${hreflangHeadLinks}
    ${renderSocialMetaTags(postSocialMeta)}
    <meta name="robots" content="${robotsMetaForPageClass(pageClass)}" />
    <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
    <link rel="stylesheet" href="/styles.css" />
    <link rel="stylesheet" href="/posts/post.css" />
  </head>
  <body class="post-page">
    ${renderReaderHeader({ locale: htmlLang, currentKey: "posts" })}
    <main>
      <article>
        <header class="post-header">
          <p class="post-kind">${htmlEscape({en:"Archive annotation", fr:"Note d’archive", de:"Archivnotiz", es:"Nota de archivo"}[htmlLang])}</p>
          <h1>${htmlEscape(displayTitle)}</h1>
          <p class="meta">${htmlEscape(composeCardMeta(item))}</p>
          <p class="meta">${htmlEscape(({en: {authored: "Authored work", quoted: "Expert comment", reference: "External reference"}, fr: {authored: "Texte signé", quoted: "Commentaire d’expert", reference: "Référence externe"}, de: {authored: "Eigener Beitrag", quoted: "Expertenkommentar", reference: "Externe Referenz"}, es: {authored: "Texto de autor", quoted: "Comentario experto", reference: "Referencia externa"}}[htmlLang] || {})[normalizedRole] || normalizedRole)}</p>
          ${item.sourceLanguage ? `<p class="meta">${htmlEscape({en:"Original language",fr:"Langue de l’original",de:"Originalsprache",es:"Idioma del original"}[htmlLang])}: ${htmlEscape(item.sourceLanguage.toUpperCase())} · ${htmlEscape({en:"Annotation",fr:"Note",de:"Notiz",es:"Nota"}[htmlLang])}: ${htmlLang.toUpperCase()}</p>` : ""}
          ${item.sourceTitle && edition ? `<p class="meta" lang="${htmlEscape(item.sourceLanguage)}">${htmlEscape(item.sourceTitle)}</p>` : ""}${item.republicationPublisher ? `<p class="meta">${htmlEscape({en:"Available republication",fr:"Republication disponible",de:"Verfügbare Wiederveröffentlichung",es:"Republicación disponible"}[htmlLang])}: ${htmlEscape(item.republicationPublisher)} · <a href="${htmlEscape(originalSourceLink)}">${htmlEscape(sourceName)}</a></p>` : ""}
        </header>
        <section>
          <p class="post-summary">${htmlEscape(summary)}</p>
          ${(item.annotationParagraphs || []).map((paragraph) => `<p>${htmlEscape(paragraph)}</p>`).join("\n")}
        </section>${sourceCtaHtml}${originalEditionLink}${edition ? `\n        <p class="meta"><a href="${htmlEscape(edition.url)}" hreflang="${htmlEscape(edition.language)}">${htmlEscape(new Intl.DisplayNames([htmlLang], {type: "language"}).of(edition.language))}${edition.publisher ? " · " + htmlEscape(edition.publisher) : ""}</a> · ${htmlEscape(edition.date)}</p>` : ""}
        <section class="post-related">
          <h2>${htmlEscape(postLabels.continueOnSite)}</h2>
          <ul class="post-routes">${topicRoute ? `\n            ${topicRoute}` : ""}
            <li><a href="/selected/">${htmlEscape(postLabels.selectedWork)}</a></li>
            <li><a href="/posts/all.html">${htmlEscape(postLabels.fullArchive)}</a></li>
          </ul>
          ${languageLinks.length > 1 ? `<h3>${htmlEscape(postLabels.availableLanguages)}</h3><ul class="post-routes">${languageLinks.join("")}</ul>` : ""}
          ${topicLinks.length ? `<h3>${htmlEscape(postLabels.relatedTopic)}</h3><ul>${topicLinks.join("")}</ul>` : ""}
        </section>
      </article>
    </main>
    ${renderReaderFooter({ locale: htmlLang, labelContext: "footer" })}
  </body>
</html>
`.replace(/[ \t]+$/gm, "");
};

const buildPostsIndexHtml = (entries, idToCluster = new Map(), options = {}) => {
  const {
    canonicalPath = "posts/index.html",
    pageTitle = "Published pieces",
    pageDescription = "Published pieces in chronological order.",
    listHeading = "Published posts",
    indexable = true,
  } = options;
  const scopedEntries = indexable ? entries.filter((entry) => isShowcaseCandidate(entry?.item)) : entries;
  const writingGroups = groupEntriesForListing(
    scopedEntries.filter((entry) => !isReferenceCard(entry?.item)),
    idToCluster
  );
  const referenceGroups = groupEntriesForListing(
    scopedEntries.filter((entry) => isReferenceCard(entry?.item)),
    idToCluster
  );
  const visibleGroups = writingGroups;
  const postsCanonical = canonicalUrl(canonicalPath);
  const postsSocialImage = SOCIAL_OG_IMAGE_BY_TYPE.default || DEFAULT_SOCIAL_IMAGE;
  const postsSocialMeta = buildSocialMetaSpec({
    title: pageTitle,
    socialTitle: pageTitle,
    description: pageDescription,
    canonical: postsCanonical,
    type: "website",
    imageUrl: postsSocialImage,
  });
  const { person, organization, website } = buildCoreEntities();
  const itemListId = `${postsCanonical}#itemlist`;
  const breadcrumbId = `${postsCanonical}#breadcrumb`;
  const sectionName =
    canonicalPath === "posts/all.html"
      ? "Full archive"
      : canonicalPath === "posts/drafts.html"
        ? "Draft archive"
        : "Posts";
  const breadcrumbItems = [
    { name: "Home", url: canonicalUrl("index.html") },
    { name: "Posts", url: canonicalUrl("posts/index.html") },
  ];
  if (canonicalPath !== "posts/index.html") {
    breadcrumbItems.push({ name: sectionName, url: postsCanonical });
  }
  const breadcrumb = buildBreadcrumbList(breadcrumbId, breadcrumbItems);
  const postsJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      person,
      organization,
      website,
      breadcrumb,
      {
        "@type": "CollectionPage",
        "@id": buildPageNodeId(postsCanonical, "CollectionPage"),
        url: postsCanonical,
        name: pageTitle,
        description: pageDescription,
        inLanguage: ["en", "fr", "de", "es"],
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
        mainEntity: { "@id": itemListId },
      },
      {
        "@type": "ItemList",
        "@id": itemListId,
        name: "Published pieces index",
        itemListOrder: "https://schema.org/ItemListOrderAscending",
        numberOfItems: visibleGroups.length,
        itemListElement: visibleGroups.map((group, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          url: canonicalUrl(`posts/${group.representative.postPath}`),
          name: resolveDisplayTitle(group.representative.item),
          inLanguage: toHtmlLang(group.representative.item.language),
        })),
      },
    ],
  };

  const renderGroupList = (groups) =>
    groups
      .map((group) => {
        const rep = group.representative;
        const title = htmlEscape(resolveDisplayTitle(rep.item));
        const meta = htmlEscape(composeCardMeta(rep.item));
        const alternates =
          group.variants.length > 1
            ? ` <span aria-label="Available languages">(${group.variants
                .map(
                  (variant) =>
                    `<a href="./${htmlEscape(variant.postPath)}">${htmlEscape(String(variant.language || "").toUpperCase())}</a>`
                )
                .join(" · ")})</span>`
            : "";
        return `        <li><a href="./${rep.postPath}">${title}</a> — ${meta}${alternates}</li>`;
      })
      .join("\n");

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${htmlEscape(pageTitle)}</title>
    <meta name="description" content="${htmlEscape(pageDescription)}" />
    <link rel="canonical" href="${postsCanonical}" />
    <link rel="alternate" hreflang="en" href="${postsCanonical}" />
    <link rel="alternate" hreflang="${X_DEFAULT}" href="${postsCanonical}" />
    ${renderSocialMetaTags(postsSocialMeta)}
    <meta name="robots" content="${indexable ? robotsMetaForPageClass(PAGE_CLASS.INDEXABLE) : robotsMetaForPageClass(PAGE_CLASS.SERVICE)}" />
    <script type="application/ld+json">${JSON.stringify(postsJsonLd)}</script>
    <style>
      * { box-sizing: border-box; }
      :root {
        --bg: #f5f3ee;
        --paper: #fffdfa;
        --ink: #111417;
        --muted: #59616a;
        --line: #d9ded8;
        --accent-strong: #0f4e56;
      }
      body {
        margin: 0;
        font-family: "Manrope", "Segoe UI", sans-serif;
        background:
          linear-gradient(180deg, rgba(255, 253, 250, 0.92) 0%, rgba(242, 246, 244, 0.98) 44%, rgba(247, 242, 234, 0.98) 100%),
          repeating-linear-gradient(90deg, rgba(15, 78, 86, 0.05) 0 1px, transparent 1px 72px);
        color: var(--ink);
        overflow-x: clip;
        line-height: 1.62;
      }
      main {
        width: min(900px, calc(100% - 2rem));
        margin: 0 auto;
        padding: 20px 0 46px;
      }
      li { margin: 8px 0; }
      a { color: var(--accent-strong); overflow-wrap: anywhere; text-underline-offset: 0.18em; }
      section { margin-top: 16px; }
      h1 {
        margin: 0;
        font-family: Georgia, "Times New Roman", serif;
        font-size: 3rem;
        line-height: 1.02;
        letter-spacing: 0;
        text-wrap: balance;
      }
      h2 { margin: 0 0 8px; font-size: 1.08rem; letter-spacing: 0; text-wrap: balance; }
      p, li, h1, h2, h3 { overflow-wrap: anywhere; }
      .lead { margin: 8px 0 0; color: var(--muted); }
      main > section:first-child {
        border-top: 1px solid color-mix(in srgb, var(--ink) 18%, transparent);
        border-bottom: 1px solid color-mix(in srgb, var(--accent-strong) 16%, transparent);
        background:
          linear-gradient(135deg, rgba(15, 78, 86, 0.08), transparent 46%),
          linear-gradient(90deg, rgba(212, 198, 75, 0.12), transparent 32%);
        padding: 1.35rem 0;
      }
${ARCHIVE_LAYOUT_CSS}
      @media (max-width: 520px) {
        main { width: min(880px, calc(100% - 1.3rem)); }
        h1 { font-size: 2.05rem; line-height: 1.08; }
      }
    </style>
  </head>
  <body class="archive-layout">
    ${renderArchiveHeader({ locale: "en", currentKey: "posts" })}
    <main>
      <section>
        <h1>${htmlEscape(pageTitle)}</h1>
        <p class="lead">${htmlEscape(pageDescription)}</p>
      </section>
      <section>
        <h2>See also</h2>
        <ul>
          <li><a href="/">Home</a></li>
          <li><a href="/selected/">Selected Work</a></li>
          <li><a href="/insights/">Publications and interviews</a></li>
          <li><a href="/posts/all.html">${INCLUDE_DRAFT_OUTPUTS ? "Full archive (including drafts)" : "Full archive"}</a></li>
          <li><a href="/bio/">Biography (EN, FR, DE, ES)</a></li>
        </ul>
      </section>
      <section>
        <h2>${htmlEscape(listHeading)}</h2>
        <ul>
${renderGroupList(writingGroups)}
        </ul>
      </section>
      ${referenceGroups.length > 0
        ? `<section>
        <h2>References</h2>
        <ul>
${renderGroupList(referenceGroups)}
        </ul>
      </section>`
        : ""}
    </main>
    ${renderArchiveFooter({ locale: "en" })}
  </body>
</html>
`;
};

const buildUrlSet = (urls, withAlternates = false) => {
  const xmlns = withAlternates
    ? `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`
    : `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;
  return `<?xml version="1.0" encoding="UTF-8"?>
${xmlns}
${urls
  .map((item) => {
    const alternates = withAlternates
      ? (item.alternates || [])
          .map(
            (alt) =>
              `    <xhtml:link rel="alternate" hreflang="${xmlEscape(alt.hreflang)}" href="${xmlEscape(alt.href)}" />`
          )
          .join("\n")
      : "";
    return `  <url>
    <loc>${xmlEscape(item.url)}</loc>
    <lastmod>${item.lastmod}</lastmod>
    <changefreq>weekly</changefreq>${alternates ? `\n${alternates}` : ""}
  </url>`;
  })
  .join("\n")}
</urlset>
`;
};

const buildSitemapIndex = (sitemaps, childLastmods = new Map(), fallbackIso = EPOCH_ISO) => `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps
  .map(
    (name) =>
      `  <sitemap><loc>${xmlEscape(canonicalUrl(name))}</loc><lastmod>${latestIso([childLastmods.get(name)], fallbackIso)}</lastmod></sitemap>`
  )
  .join("\n")}
</sitemapindex>
`;

const buildSitemaps = (entries, idToPostPath, idToCluster, idToStatus, revisions) => {
  const buildIso = latestBuildIso(entries);
  const coreUrls = ["index.html", ...INDEXABLE_STATIC_SECTIONS].map(section => ({
    url: canonicalUrl(section),
    lastmod: revisions[section].modified,
  }));

  const files = [
    {
      name: "sitemap-core.xml",
      content: buildUrlSet(coreUrls, false),
    },
  ];
  const childLastmods = new Map([["sitemap-core.xml", latestIso(coreUrls.map((item) => item.lastmod), buildIso)]]);

  for (const lang of LANGS) {
    const langEntries = entries.filter((entry) => normalizeLang(entry?.item?.language) === lang);
    const urls = [];
    for (const entry of langEntries) {
      const canonical = canonicalUrl(`posts/${entry.postPath}`);
      const { alternates, xDefaultHref } = getAlternatesForItem(
        entry.item,
        idToPostPath,
        idToCluster,
        idToStatus,
        true
      );
      const hreflangs = alternates.map((alt) => ({ hreflang: alt.hreflang, href: alt.href }));
      if (xDefaultHref) {
        hreflangs.push({ hreflang: X_DEFAULT, href: xDefaultHref });
      }
      urls.push({
        url: canonical,
        lastmod: revisions[`posts/${entry.postPath}`].modified,
        alternates: hreflangs,
      });
    }
    const sitemapName = `sitemap-${lang.toLowerCase()}.xml`;
    files.push({
      name: sitemapName,
      content: buildUrlSet(urls, true),
    });
    childLastmods.set(sitemapName, latestIso(urls.map((item) => item.lastmod), buildIso));
  }

  const indexFileNames = files.map((file) => file.name);
  files.push({
    name: "sitemap.xml",
    content: buildSitemapIndex(indexFileNames, childLastmods, buildIso),
  });

  return files;
};

const buildRss = (entries) => {
  const buildIso = latestBuildIso(entries);
  const now = new Date(buildIso).toUTCString();
  const items = entries
    .slice()
    .sort((a, b) => String(b.item.date || "").localeCompare(String(a.item.date || "")))
    .slice(0, 50)
    .map((entry) => {
      const link = canonicalUrl(`posts/${entry.postPath}`);
      const source = publicSourceUrl(entry.item.url || "");
      const summary = previewSummary(entry.item);
      const descriptionParts = [summary, source ? "Original source: " + source : ""].filter(Boolean);
      const description = descriptionParts.join("\n\n");
      const pubDate = toIsoTimestamp(entry.item.date);
      return `    <item>
      <title>${xmlEscape(resolveDisplayTitle(entry.item))}</title>
      <link>${xmlEscape(link)}</link>
      <guid>${xmlEscape(link)}</guid>
      ${pubDate ? `<pubDate>${new Date(pubDate).toUTCString()}</pubDate>` : ""}
      <description>${xmlEscape(description)}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${xmlEscape(PUBLICATIONS_FEED_TITLE)}</title>
    <link>${xmlEscape(canonicalUrl("index.html"))}</link>
    <description>Publication cards with concise summaries and links to original sources.</description>
    <lastBuildDate>${now}</lastBuildDate>
${items}
  </channel>
</rss>
`;
};

const renderBotBlock = (agent, { allowRoot = true, disallowPaths = [] } = {}) => {
  const lines = [`User-agent: ${agent}`];
  if (allowRoot) lines.push("Allow: /");
  for (const disallow of disallowPaths) {
    lines.push(`Disallow: ${disallow}`);
  }
  return lines.join("\n");
};

const FULL_WHITELIST_BOTS = [
  "Googlebot",
  "Bingbot",
  "YandexBot",
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "CCBot",
];

const EXTRA_ALLOW_BOTS = ["Google-Extended", "DuckDuckBot", "DuckAssistBot", "Applebot", "Yandex"];
const ROBOTS_SITEMAP_FILES = ["sitemap.xml", "sitemap-core.xml", "sitemap-en.xml", "sitemap-fr.xml", "sitemap-de.xml", "sitemap-es.xml"];
const SEARCH_BOT_UTILITY_DISALLOWS = ["/data/"];
const LEGACY_POST_REDIRECTS = new Map([
  ["en-004-interview-on-creating-an-emigrant-focused-media-project.html", VOLNA_INTERVIEW],
  ["de-152-gazetaru-interview-zur-moeglichen-sperre-von-youtube-und-google.html", canonicalUrl("posts/de-152-gazeta-ru-papa-johns.html")],
  ["en-152-gazetaru-interview-on-possible-blocking-of-youtube-and-google.html", canonicalUrl("posts/en-152-gazeta-ru-papa-johns.html")],
  ["es-152-entrevista-en-gazetaru-sobre-posible-bloqueo-de-youtube-y-google.html", canonicalUrl("posts/es-152-gazeta-ru-papa-johns.html")],
  ["fr-152-entretien-gazetaru-sur-un-possible-blocage-de-youtube-et-google.html", canonicalUrl("posts/fr-152-gazeta-ru-papa-johns.html")],
  [
    "de-017-guardian-profil-nennt-technischen-beitrag-zur-protest-infrastruktur.html",
    canonicalUrl("posts/en-021-guardian-profile-notes-role-in-protest-era-digital-infrastructure.html"),
  ],
  ["en-068-authored-commentary-snob-2026-03-06-magazine-piece.html", "https://snob.ru/entry/84040/"],
  ["fr-068-commentaire-signe-snob-2026-03-06-texte-de-magazine.html", "https://snob.ru/entry/84040/"],
  ["de-068-signierter-kommentar-snob-2026-03-06-magazintext.html", "https://snob.ru/entry/84040/"],
  ["en-075-authored-commentary-republic-2026-03-06-co-byline-piece-record-1.html", "https://republic.ru/posts/18877"],
  ["es-086-comentario-firmado-republic-2026-03-06-texto-cofirmado-texto-cofirmado-r.html", "https://republic.ru/posts/18856"],
  ["es-010-canales-anonimos-de-telegram-estan-moldeando-la-vida-cotidiana-en-rusia.html", "https://www.themoscowtimes.com/2020/09/28/anonymous-telegram-channels-are-shaping-russias-reality-a71588"],
  ["fr-029-pourquoi-des-russes-rejettent-les-medias-occidentaux-sur-les-protestatio.html", "https://www.themoscowtimes.com/2020/08/14/why-do-russians-resent-western-media-over-the-protests-in-belarus-a71155"],
  ["de-035-signierter-kommentar-vedomosti-2019-10-30-skuchayuschaya-propaganda.html", "https://www.vedomosti.ru/opinion/columns/2019/10/30/815138-skuchayuschaya-propaganda"],
]);
const LEGACY_POST_REDIRECT_FILES = new Set(LEGACY_POST_REDIRECTS.keys());

const buildRobots = () => {
  const blocks = [
    // Utility datasets stay public, but we keep them out of search indexing paths.
    renderBotBlock("*", { allowRoot: true, disallowPaths: SEARCH_BOT_UTILITY_DISALLOWS }),
    ...FULL_WHITELIST_BOTS.map((agent) => renderBotBlock(agent, { allowRoot: true, disallowPaths: SEARCH_BOT_UTILITY_DISALLOWS })),
    ...EXTRA_ALLOW_BOTS.map((agent) => renderBotBlock(agent, { allowRoot: true, disallowPaths: SEARCH_BOT_UTILITY_DISALLOWS })),
  ];

  const sitemapLines = ROBOTS_SITEMAP_FILES.map((name) => `Sitemap: ${canonicalUrl(name)}`).join("\n");
  return `${blocks.join("\n\n")}\n\n${sitemapLines}\n`;
};

const buildLegacyRedirectHtml = (legacyPath = "", targetUrl = "") => {
  const canonical = canonicalUrl(`posts/${legacyPath}`);
  const safeTarget = String(targetUrl || "").trim();
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Moved | Ilia Klishin</title>
    <meta name="robots" content="noindex,follow,max-image-preview:large" />
    <meta http-equiv="refresh" content="0; url=${htmlEscape(safeTarget)}" />
    <link rel="canonical" href="${htmlEscape(canonical)}" />
  </head>
  <body>
    <p>This page has moved. Continue to <a href="${htmlEscape(safeTarget)}">${htmlEscape(safeTarget)}</a>.</p>
    <script>
      window.location.replace(${JSON.stringify(safeTarget)});
    </script>
  </body>
</html>
`;
};

const main = async () => {
  const sourceUrlHealth = await loadSourceUrlHealth();
  const raw = await fs.readFile(dataPath, "utf8");
  const payload = JSON.parse(raw);
  const items = Array.isArray(payload.items) ? payload.items.map((item) => normalizeContentItem(item)) : [];

  await fs.mkdir(postsDir, { recursive: true });
  FIXED_IMAGE_VERSION = await computeFixedImageVersion();
  await materializeFixedImageAssets();

  const entries = items.map((item) => {
    const explicitSlug = String(item.slug || "").trim().replace(/\.html$/i, "");
    const slug = explicitSlug || `${item.id || "item"}-${slugify(item.title || "entry")}`;
    const postPath = `${slug}.html`;
    return { item, postPath };
  });
  const compiledEntries = entries.filter((entry) => shouldCompileItem(entry?.item, { production: PRODUCTION_BUILD }));
  const publicEntries = compiledEntries.filter((entry) => isPublicRenderableItem(entry?.item));
  const publishedEntries = compiledEntries.filter((entry) => isPublishedStatus(entry?.item?.status));
  const indexableEntries = compiledEntries.filter((entry) => isIndexablePost(entry?.item));
  const draftEntries = entries.filter((entry) => isDraftLikeItem(entry?.item));
  const excludedDraftEntries = PRODUCTION_BUILD
    ? entries.filter((entry) => !shouldCompileItem(entry?.item, { production: true }))
    : [];
  const idToPostPath = new Map(compiledEntries.map((entry) => [entry.item.id, entry.postPath]));
  // Two notes may cover one column. Retain both URLs, but count the work once in Selected.
  const byId = new Map(publicEntries.map(({ item }) => [item.id, item]));
  for (const { item } of publicEntries) {
    if (!item.translationOfId) continue;
    const original = byId.get(item.translationOfId);
    if (!original?.translation || original.translation.url !== item.url ||
        original.translation.language !== item.sourceLanguage || original.translation.publisher !== item.source ||
        original.translation.date !== item.date || original.role !== item.role ||
        original.sourceLanguage !== "ru" || item.sourceLanguage !== "en") {
      throw new Error("Mismatched edition: " + item.id);
    }
    original.translation.noteId = item.id;
    item.originalEdition = {
      title: original.sourceTitle, language: original.sourceLanguage, publisher: original.source,
      url: original.url, noteUrl: canonicalUrl("posts/" + idToPostPath.get(original.id)),
    };
  }
  const publicInterviews = buildPublicInterviewsDataset(sourceUrlHealth);
  await updateInterviewPages(sourceUrlHealth);
  await updateSelectedWorkPage(publicEntries, idToPostPath, publicInterviews);
  const selectedCards = buildSelectedSearchCards(publicEntries, idToPostPath);
  const { idToCluster, idToContentId } = buildContentTranslationMaps(items);
  const idToIndexStatus = new Map(
    compiledEntries.map((entry) => [String(entry?.item?.id || "").trim(), classifyPostPage(entry?.item)])
  );
  const searchIndexes = buildSearchIndexes(
    publicEntries,
    selectedCards,
    sourceUrlHealth,
    idToCluster,
    idToContentId,
    idToPostPath,
    idToIndexStatus
  );
  const publicDigests = buildPublicDigestsDataset(
    publicEntries,
    idToCluster,
    idToContentId,
    idToPostPath,
    idToIndexStatus
  );

  for (const entry of compiledEntries) {
    const html = buildPostHtml(
      entry.item,
      `posts/${entry.postPath}`,
      idToPostPath,
      idToCluster,
      indexableEntries,
      idToIndexStatus
    );
    await fs.writeFile(path.join(postsDir, entry.postPath), html, "utf8");
  }

  for (const [legacyPath, targetUrl] of LEGACY_POST_REDIRECTS.entries()) {
    if (compiledEntries.some((entry) => entry.postPath === legacyPath)) continue;
    await fs.writeFile(path.join(postsDir, legacyPath), buildLegacyRedirectHtml(legacyPath, targetUrl), "utf8");
  }

  // Remove stale generated HTML pages left from old slugs/names.
  const desiredHtmlFiles = new Set(compiledEntries.map((entry) => entry.postPath));
  for (const legacyPath of LEGACY_POST_REDIRECT_FILES) {
    desiredHtmlFiles.add(legacyPath);
  }
  desiredHtmlFiles.add("index.html");
  desiredHtmlFiles.add("all.html");
  if (INCLUDE_DRAFT_OUTPUTS) {
    desiredHtmlFiles.add("drafts.html");
  }
  const existingPosts = await fs.readdir(postsDir);
  for (const file of existingPosts) {
    if (!file.toLowerCase().endsWith(".html")) continue;
    if (desiredHtmlFiles.has(file)) continue;
    await fs.unlink(path.join(postsDir, file));
  }

  await fs.writeFile(
    path.join(postsDir, "index.html"),
    buildPostsIndexHtml(indexableEntries, idToCluster, {
      canonicalPath: "posts/index.html",
      pageTitle: "Published pieces",
      pageDescription: "Published pieces in chronological order.",
      listHeading: "Published posts",
      indexable: false,
    }),
    "utf8"
  );
  await fs.writeFile(
    path.join(postsDir, "all.html"),
    buildPostsIndexHtml(compiledEntries, idToCluster, {
      canonicalPath: "posts/all.html",
      pageTitle: "Full archive",
      pageDescription: INCLUDE_DRAFT_OUTPUTS
        ? "Complete archive, including working drafts."
        : "Complete archive of published pieces.",
      listHeading: "Writing",
      indexable: false,
    }),
    "utf8"
  );
  if (INCLUDE_DRAFT_OUTPUTS && draftEntries.length > 0) {
    await fs.writeFile(
      path.join(postsDir, "drafts.html"),
      buildPostsIndexHtml(draftEntries, idToCluster, {
        canonicalPath: "posts/drafts.html",
        pageTitle: "Draft archive",
        pageDescription: "Working draft archive. Not indexed.",
        listHeading: "Draft pieces",
        indexable: false,
      }),
      "utf8"
    );
  } else {
    try {
      await fs.unlink(path.join(postsDir, "drafts.html"));
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
  }
  await fs.writeFile(path.join(siteDir, "rss.xml"), buildRss(publicEntries), "utf8");
  await fs.writeFile(path.join(siteDir, "robots.txt"), buildRobots(), "utf8");
  await fs.writeFile(publicDigestsPath, JSON.stringify(publicDigests, null, 2) + "\n", "utf8");
  await fs.writeFile(publicInterviewsPath, JSON.stringify(publicInterviews, null, 2) + "\n", "utf8");
  await fs.writeFile(
    searchIndexManifestPath,
    JSON.stringify(
      {
        generated_at: searchIndexes.generated_at,
        counts: searchIndexes.counts,
        locales: searchIndexes.locales,
      },
      null,
      2
    ) + "\n",
    "utf8"
  );
  for (const locale of HREFLANG_ORDER) {
    await fs.writeFile(
      searchIndexLocalePath(locale),
      JSON.stringify(searchIndexes.itemsByLocale[locale] || buildSearchIndexForLocale(locale, [], [], sourceUrlHealth), null, 2) + "\n",
      "utf8"
    );
  }
  await applySearchInitialResults(searchIndexes);
  const notesSource = path.resolve(process.cwd(), "reputation-case", "digest-multilingual-notes-v1.md");
  const notesTarget = path.join(siteDir, "digest-multilingual-notes-v1.md");
  try {
    await fs.copyFile(notesSource, notesTarget);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  await updateHomeHtmlFirstCards(publicEntries, sourceUrlHealth);
  await writeEditorialTopics(indexableEntries);
  await writeProfessionalPages();
  const localPages = new Map();
  for (const [file, { lang, key }] of LOCAL_PAGES) {
    const page = renderLocalPage(lang, key, publicDigests.items, htmlEscape);
    const target = path.join(siteDir, file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, page.html, "utf8");
    localPages.set(file, page);
  }
  await applyStaticHeadSeoPolicies();
  await applyStaticSocialPreviewPolicies();
  await applyStaticTrustBlockPolicies();
  await rewriteFixedImageLinksInHtml();
  await cleanupDeprecatedFingerprintedKeyImages();
  await applyNavigationUiPolicies();
  await applyStaticLanguageSwitchPolicies();
  await applyStaticPerformancePolicies();
  await applyStaticEntityLayer(compiledEntries, localPages);
  await applyEditorialIdentity();
  const fingerprintedAssets = await fingerprintStaticAssets();
  const revisions = await syncPageRevisions(siteDir, [
    ...STATIC_ENTITY_SECTIONS, "posts/index.html", "posts/all.html",
    ...compiledEntries.map(entry => "posts/" + entry.postPath),
  ], PRODUCTION_BUILD);
  const sitemapFiles = buildSitemaps(indexableEntries, idToPostPath, idToCluster, idToIndexStatus, revisions);
  for (const file of sitemapFiles) {
    await fs.writeFile(path.join(siteDir, file.name), file.content, "utf8");
  }

  console.log(
    `Generated ${compiledEntries.length} post pages (${publishedEntries.length} ready, ${indexableEntries.length} indexable, ${draftEntries.length} draft signals${PRODUCTION_BUILD ? `, excluded-from-production=${excludedDraftEntries.length}` : ""}), sitemap index + ${sitemapFiles.length - 1} child sitemaps, rss.xml, robots.txt, search-index (${HREFLANG_ORDER.map((locale) => `${locale}:${searchIndexes.counts.locales[locale] || 0}`).join(", ")}), home HTML-first cards, fingerprinted assets (${fingerprintedAssets.length}), source-url-broken=${sourceUrlHealth.brokenUrls.size}, build-env=${BUILD_ENV}`
  );
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
