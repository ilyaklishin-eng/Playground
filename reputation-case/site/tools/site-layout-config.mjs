import { sectionUrl } from "./site-languages.mjs";

const SUPPORTED_LOCALES = new Set(["en", "fr", "de", "es"]);

export const LAYOUT_FAMILY = Object.freeze({
  READER: "reader",
  ARCHIVE: "archive",
});

export const NAV_KEY = Object.freeze({
  HOME: "home",
  BIO: "bio",
  SELECTED: "selected",
  INTERVIEWS: "interviews",
  CONTACT: "contact",
  SEARCH: "search",
  ARCHIVE: "archive",
  INSIGHTS: "insights",
  ABOUT: "about",
  POSTS: "posts",
  CASES: "cases",
});

const NAV_LABELS = Object.freeze({
  home: { en: "Home", fr: "Accueil", de: "Startseite", es: "Inicio" },
  bio: { en: "Bio", fr: "Biographie", de: "Biografie", es: "Biografía" },
  selected: { en: "Selected Work", fr: "Travaux sélectionnés", de: "Ausgewählte Arbeiten", es: "Trabajo seleccionado" },
  interviews: { en: "Interviews", fr: "Entretiens", de: "Interviews", es: "Entrevistas" },
  contact: { en: "Contact", fr: "Contact (EN)", de: "Kontakt (EN)", es: "Contacto (EN)" },
  search: { en: "Search", fr: "Recherche", de: "Suche", es: "Búsqueda" },
  archive: { en: "Archive", fr: "Archives", de: "Archiv", es: "Archivo" },
  insights: { en: "Publications and interviews", fr: "Publications et entretiens", de: "Publikationen und Interviews", es: "Publicaciones y entrevistas" },
  about: { en: "About", fr: "À propos", de: "Über", es: "Acerca de" },
  posts: { en: "Posts", fr: "Publications", de: "Beiträge", es: "Publicaciones" },
  cases: {
    en: "Public context notes",
    fr: "Notes de contexte public",
    de: "Notizen zum öffentlichen Kontext",
    es: "Notas de contexto público",
  },
});

const FOOTER_NAV_LABELS = Object.freeze({
  selected: {
    fr: "Travaux sélectionnés (archive en anglais)",
    de: "Ausgewählte Arbeiten (englisches Archiv)",
    es: "Trabajo seleccionado (archivo en inglés)",
  },
});

const UI_LABELS = Object.freeze({
  en: {
    primaryNav: "Primary",
    secondaryNav: "Secondary",
    archiveNav: "Archive navigation",
    archiveFooter: "Archive footer",
    siteLanguage: "Site language",
    goHome: "Go to home",
    archiveShell: "Archive / Utility",
  },
  fr: {
    primaryNav: "Navigation principale",
    secondaryNav: "Navigation secondaire",
    archiveNav: "Navigation d’archive",
    archiveFooter: "Pied de page d’archive",
    siteLanguage: "Langue du site",
    goHome: "Aller à l’accueil",
    archiveShell: "Archive / utilitaires",
  },
  de: {
    primaryNav: "Hauptnavigation",
    secondaryNav: "Sekundäre Navigation",
    archiveNav: "Navigation im Archiv",
    archiveFooter: "Archivfußzeile",
    siteLanguage: "Sprache der Website",
    goHome: "Zur Startseite",
    archiveShell: "Archiv / Hilfsseiten",
  },
  es: {
    primaryNav: "Navegación principal",
    secondaryNav: "Navegación secundaria",
    archiveNav: "Navegación de archivo",
    archiveFooter: "Pie del archivo",
    siteLanguage: "Idioma del sitio",
    goHome: "Ir al inicio",
    archiveShell: "Archivo / utilidades",
  },
});

const normalizeLocale = (locale = "en") => {
  const value = String(locale || "en").trim().slice(0, 2).toLowerCase();
  return SUPPORTED_LOCALES.has(value) ? value : "en";
};

const localeScopedHref = (basePath, locale = "en") => {
  const lang = normalizeLocale(locale);
  if (lang === "en") return basePath;
  return `${basePath}${lang}/`;
};

const NAV_HREF_BUILDERS = Object.freeze({
  home: (locale = "en") => (normalizeLocale(locale) === "en" ? "/" : `/${normalizeLocale(locale)}/`),
  bio: (locale = "en") => localeScopedHref("/bio/", locale),
  selected: () => "/selected/",
  interviews: (locale = "en") => localeScopedHref("/interviews/", locale),
  contact: () => "/contact/",
  search: () => "/search/",
  archive: () => "/archive/",
  insights: (locale = "en") => localeScopedHref("/insights/", locale),
  about: () => "/about/",
  posts: () => "/posts/",
  cases: (locale = "en") => localeScopedHref("/cases/", locale),
});

export const NAV_LAYOUTS = Object.freeze({
  reader: {
    header: [NAV_KEY.HOME, NAV_KEY.BIO, NAV_KEY.SELECTED, NAV_KEY.INTERVIEWS, NAV_KEY.CONTACT],
    footer: [NAV_KEY.HOME, NAV_KEY.BIO, NAV_KEY.SELECTED, NAV_KEY.CONTACT],
  },
  archive: {
    header: [NAV_KEY.HOME, NAV_KEY.BIO, NAV_KEY.SELECTED, NAV_KEY.INTERVIEWS, NAV_KEY.CONTACT],
    footer: [NAV_KEY.HOME, NAV_KEY.BIO, NAV_KEY.SELECTED, NAV_KEY.CONTACT],
  },
});

const STATIC_LAYOUT_OVERRIDES = new Map([
  ["index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.HOME }],
  ["fr/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.HOME }],
  ["de/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.HOME }],
  ["es/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.HOME }],
  ["bio/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.BIO }],
  ["bio/fr/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.BIO }],
  ["bio/de/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.BIO }],
  ["bio/es/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.BIO }],
  ["selected/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.SELECTED }],
  ["interviews/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.INTERVIEWS }],
  ["interviews/fr/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.INTERVIEWS }],
  ["interviews/de/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.INTERVIEWS }],
  ["interviews/es/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.INTERVIEWS }],
  ["contact/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.CONTACT }],
  ["search/index.html", { family: LAYOUT_FAMILY.READER, currentKey: NAV_KEY.SEARCH }],
  ["archive/index.html", { family: LAYOUT_FAMILY.ARCHIVE, currentKey: NAV_KEY.ARCHIVE }],
  ["about/index.html", { family: LAYOUT_FAMILY.ARCHIVE, currentKey: NAV_KEY.ABOUT }],
  ["insights/index.html", { family: LAYOUT_FAMILY.ARCHIVE, currentKey: NAV_KEY.INSIGHTS }],
  ["insights/fr/index.html", { family: LAYOUT_FAMILY.ARCHIVE, currentKey: NAV_KEY.INSIGHTS }],
  ["insights/de/index.html", { family: LAYOUT_FAMILY.ARCHIVE, currentKey: NAV_KEY.INSIGHTS }],
  ["insights/es/index.html", { family: LAYOUT_FAMILY.ARCHIVE, currentKey: NAV_KEY.INSIGHTS }],
  ["cases/index.html", { family: LAYOUT_FAMILY.ARCHIVE, currentKey: NAV_KEY.CASES }],
  ["cases/fr/index.html", { family: LAYOUT_FAMILY.ARCHIVE, currentKey: NAV_KEY.CASES }],
  ["cases/de/index.html", { family: LAYOUT_FAMILY.ARCHIVE, currentKey: NAV_KEY.CASES }],
  ["cases/es/index.html", { family: LAYOUT_FAMILY.ARCHIVE, currentKey: NAV_KEY.CASES }],
]);

export const ARCHIVE_LAYOUT_CSS = `
      .archive-header,
      .archive-footer {
        width: min(960px, calc(100% - 2rem));
        margin: 0 auto;
      }
      .archive-header {
        padding: 0;
      }
      .archive-shell {
        display: grid;
        gap: 0.58rem;
        padding: 0.78rem 0;
        border: 0;
        border-bottom: 1px solid #d9ded8;
        border-radius: 0;
        background: transparent;
        box-shadow: none;
        backdrop-filter: none;
      }
      .archive-shell-label {
        margin: 0;
        color: #59616a;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0;
        text-transform: uppercase;
      }
      .archive-brand {
        width: fit-content;
        color: #171b1e;
        font-family: Georgia, "Times New Roman", serif;
        font-size: 1.12rem;
        font-weight: 700;
        line-height: 1.5;
        text-decoration: none;
      }
      .archive-brand:hover {
        text-decoration: underline;
        text-underline-offset: 0.2em;
      }
      .archive-brand:focus-visible {
        outline: 2px solid #9d332b;
        outline-offset: 4px;
      }
      .archive-nav,
      .archive-footer-nav {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .archive-nav a,
      .archive-footer-nav a {
        display: inline-flex;
        align-items: center;
        min-height: 44px;
        border: 0;
        border-radius: 0;
        padding: 0.42rem 0;
        text-decoration: none;
        color: #59616a;
        background: transparent;
        font-size: 0.8rem;
      }
      .archive-nav a[aria-current="page"],
      .archive-footer-nav a[aria-current="page"] {
        border-bottom: 2px solid #9d332b;
        background: transparent;
        color: #0f4e56;
      }
      .archive-footer {
        margin: 24px auto 28px;
        padding-top: 12px;
        border-top: 1px solid #d9ded8;
      }
      @media (max-width: 520px) {
        .archive-header,
        .archive-footer {
          width: min(960px, calc(100% - 1.3rem));
        }
        .archive-nav a,
        .archive-footer-nav a {
          min-height: 44px;
          padding: 0.42rem 0;
          font-size: 0.76rem;
        }
        .archive-nav {
          flex-wrap: nowrap;
          overflow-x: auto;
          scrollbar-width: none;
        }
        .archive-nav::-webkit-scrollbar {
          display: none;
        }
      }
`;

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const getNavLabel = (key, locale = "en", options = {}) => {
  const lang = normalizeLocale(locale);
  const labelContext = String(options.labelContext || "");
  if (labelContext === "footer") {
    const footerPack = FOOTER_NAV_LABELS[key];
    if (footerPack?.[lang]) return footerPack[lang];
  }
  const pack = NAV_LABELS[key];
  if (!pack) return "";
  return pack[lang] || pack.en || "";
};

export const getNavHref = (key, locale = "en") => {
  const builder = NAV_HREF_BUILDERS[key];
  return typeof builder === "function" ? builder(locale) : "/";
};

export const buildNavItems = (keys = [], locale = "en", options = {}) =>
  keys.map((key) => ({
    key,
    label: getNavLabel(key, locale, options),
    href: getNavHref(key, locale),
  }));

const renderNavLinks = (keys = [], locale = "en", currentKey = "", className = "", options = {}) =>
  buildNavItems(keys, locale, options)
    .map((item) => {
      if (options.local && item.key === "contact") {
        item.href = sectionUrl("contact", locale);
        item.label = item.label.replace(" (EN)", "");
      }
      if (options.local && item.key === "selected") {
        item.href = sectionUrl("research", locale) + "#reading";
        item.label = NAV_LABELS.selected[locale];
      }
      const active = item.key === currentKey ? ` aria-current="page"` : "";
      const activeClass = item.key === currentKey && className ? ` class="${className}"` : "";
      return `<a${activeClass} href="${escapeHtml(item.href)}"${active}>${escapeHtml(item.label)}</a>`;
    })
    .join("\n        ");

const renderLanguageSwitchPlaceholder = (locale = "en", tagName = "nav") => {
  const lang = normalizeLocale(locale);
  const ui = UI_LABELS[lang] || UI_LABELS.en;
  return `<${tagName} class="site-lang-switch" aria-label="${escapeHtml(ui.siteLanguage)}">
        <a class="active" href="${escapeHtml(getNavHref(NAV_KEY.HOME, lang))}" aria-current="page">${lang.toUpperCase()}</a>
      </${tagName}>`;
};

export const renderReaderHeader = ({ locale = "en", currentKey = "", brandLabel = "Ilia Klishin", languageSwitchTag = "nav", local = false } = {}) => {
  const lang = normalizeLocale(locale);
  const ui = UI_LABELS[lang] || UI_LABELS.en;
  return `<header class="topbar" id="siteTopbar">
      <a class="brand" href="${escapeHtml(getNavHref(NAV_KEY.HOME, lang))}" aria-label="${escapeHtml(ui.goHome)}">${escapeHtml(brandLabel)}</a>
      <nav class="primary-nav" aria-label="${escapeHtml(ui.primaryNav)}">
        ${renderNavLinks(NAV_LAYOUTS.reader.header, lang, currentKey, "", { local: local || (lang !== "en" && ["home", "bio"].includes(currentKey)) })}
      </nav>
      ${renderLanguageSwitchPlaceholder(lang, languageSwitchTag)}
    </header>`;
};

export const renderReaderFooter = ({ locale = "en", labelContext = "", local = false } = {}) => {
  const lang = normalizeLocale(locale);
  const ui = UI_LABELS[lang] || UI_LABELS.en;
  return `<footer class="footer">
      <nav class="secondary-nav" aria-label="${escapeHtml(ui.secondaryNav)}">
        ${renderNavLinks(NAV_LAYOUTS.reader.footer, lang, "", "", { labelContext, local })}
      </nav>
    </footer>`;
};

export const renderArchiveHeader = ({ locale = "en", currentKey = "" } = {}) => {
  const lang = normalizeLocale(locale);
  const ui = UI_LABELS[lang] || UI_LABELS.en;
  return `<header class="archive-header">
      <div class="archive-shell">
        <a class="archive-brand" href="${escapeHtml(getNavHref(NAV_KEY.HOME, lang))}">Ilia Klishin</a>
        <nav class="archive-nav" aria-label="${escapeHtml(ui.archiveNav)}">
          ${renderNavLinks(NAV_LAYOUTS.archive.header, lang, currentKey)}
        </nav>
      </div>
    </header>`;
};

export const renderArchiveFooter = ({ locale = "en", labelContext = "", showResources = false } = {}) => {
  const lang = normalizeLocale(locale);
  const ui = UI_LABELS[lang] || UI_LABELS.en;
  return `<footer class="archive-footer">
      <nav class="archive-footer-nav" aria-label="${escapeHtml(ui.archiveFooter)}">
        ${renderNavLinks(NAV_LAYOUTS.archive.footer, lang, "", "", { labelContext })}${showResources ? `
        <a href="/rss.xml">RSS</a>
        <a href="/archive/">${escapeHtml(NAV_LABELS.archive[lang])}</a>` : ""}
      </nav>
    </footer>`;
};

export const resolveStaticLayout = (relativePath = "") => {
  const clean = String(relativePath || "").replace(/^\/+/, "");
  return STATIC_LAYOUT_OVERRIDES.get(clean) || null;
};
