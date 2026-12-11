// Archive locales and professional pages intentionally have separate coverage.
export const PRIMARY_LANGUAGES = ["en", "fr", "de", "es"];
export const LANGUAGE_NAMES = {
  en: "English", fr: "Français", de: "Deutsch", es: "Español",
  lt: "Lietuvių", pl: "Polski", uk: "Українська", it: "Italiano", pt: "Português",
  nl: "Nederlands", sv: "Svenska", fi: "Suomi", ar: "العربية", ru: "Русский",
  ja: "日本語", zh: "繁體中文", ko: "한국어",
};
export const SITE_LANGUAGES = Object.keys(LANGUAGE_NAMES);
export const PRACTICE_KEYS = ["projects", "consulting", "research", "speaking"];
export const CONTEXT_LANGUAGES = ["en", "uk", "ru"];

export function sectionUrl(key, lang) {
  const section = key === "home" ? "/" : "/" + key + "/";
  return lang === "en" ? section : section + lang + "/";
}

function cluster(name, languages) {
  const pages = Object.fromEntries(languages.map(lang => [lang, sectionUrl(name, lang).slice(1) + "index.html"]));
  return { name, pages, xDefault: pages.en };
}

export const SITE_CLUSTERS = [
  ...["home", "bio", ...PRACTICE_KEYS, "contact"].map(key => cluster(key, SITE_LANGUAGES)),
  ...["cases", "insights", "interviews"].map(key => cluster(key, PRIMARY_LANGUAGES)),
  cluster("statement", CONTEXT_LANGUAGES),
];

export const LOCAL_PAGES = new Map();
for (const { name, pages } of SITE_CLUSTERS) {
  for (const [lang, file] of Object.entries(pages)) {
    if (lang === "en") continue;
    if (PRIMARY_LANGUAGES.includes(lang) && !PRACTICE_KEYS.includes(name) && name !== "contact") continue;
    LOCAL_PAGES.set(file, { lang, key: name });
  }
}
