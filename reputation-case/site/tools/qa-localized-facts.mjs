// Check the English original and translations against the same factual anchors.
// These checks intentionally cover known facts, not the quality of the translation.
const sevenCountries = /seven countries|sept pays|sieben Ländern|siete países|septyniose|siedmiu|семи країн|sette paesi|sete países|zeven landen|sju länder|seitsemä|سبع دول|семи стран|(?<!\d)7(?:か国|개국)|七(?:個國家|國)/iu;
const clients = /(?:KF Agency|وكالة KF).{0,80}(?:(?:nearly|près de|knapp|cerca de) 100(?!\d)|beveik šimtu|blisko stu|майже зі ста|quasi cento|quase cem|bijna honderd|nästan hundra|lähes sadalle|نحو مئة|почти с сотней|(?<!\d)100(?:近い|곳에 가까운)|近百)/iu;
const thousand = /(?<!\d)1[,. ]?000(?!\d)|\bmil(?:le)?\b|tūkstantį|tysiąca|тысячи|тисячі|duizend|tusen|tuhat|ألف|一千/iu;
const names = { lt: "Ilja Klišinas", pl: "Ilja Kliszin", uk: "Ілля Клішин", ar: "إيليا كليشين",
  ru: "Илья Клишин", ja: "イリヤ・クリシン", zh: "伊利亞・克利申", ko: "일리야 클리신" };

const plain = html => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const compact = value => value.replace(/[\s・]/g, "");

export function checkFacts(key, lang, html, person) {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] || "";
  const text = plain(main);
  const parts = Object.fromEntries(Array.from(
    main.matchAll(/<section\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g),
    match => [match[1], plain(match[2])]));
  const errors = [];
  const requireFact = (ok, name) => { if (!ok) errors.push(name); };
  if (key === "home") {
    const name = names[lang] || "Ilia Klishin";
    requireFact(compact(text).includes(compact(name)) && text.includes("Ilia Klishin") &&
      (name === person.name || person.alternateName?.includes(name)), "local name");
    requireFact(clients.test(text), "KF Agency: nearly 100 clients");
    requireFact(sevenCountries.test(text), "Volna: seven countries");
    requireFact(person.description?.includes(name) && person.description.includes("KF Agency") &&
      person.description.includes("Volna") && sevenCountries.test(person.description), "localized Person facts");
  } else if (key === "bio") {
    const roles = person.affiliation || [];
    for (const [org, start, end] of [["TV Rain / Dozhd", "2013", "2016"], ["RTVI", "2016", "2019"]]) {
      requireFact(roles.some(r => r.affiliation?.name === org && r.startDate === start && r.endDate === end),
        org + ": JSON-LD role dates");
    }
    requireFact(/2013\D{1,20}2016/.test(text) && /TV Rain|Дожд|Дощ|Do[žż]d/iu.test(text), "TV Rain: 2013-2016");
    requireFact(/2016\D{1,20}2019/.test(text) && text.includes("RTVI"), "RTVI: 2016-2019");
    requireFact(/(?<!\d)250(?!\d)/.test(text), "book club: 250 online");
  } else if (key === "projects") {
    const intro = plain(main.split(/<section\b[^>]*id="newsrooms"/)[0]);
    requireFact(intro.includes("2017") && intro.includes("RTVI") && thousand.test(intro), "RTVI: 2017, 1,000 videos");
    requireFact(/(?<!\d)30\D{1,22}40(?!\d)/.test(parts.newsrooms), "video duration: 30-40 seconds");
    requireFact(/JUNG/.test(parts.jung), "JUNG");
    requireFact(sevenCountries.test(parts.volna), "Volna: seven countries");
    requireFact(/(?<!\d)50(?!\d)|五十多/.test(parts.mentoring) &&
      /(?<!\d)20\D{1,20}30(?!\d)|二十至三十/.test(parts.mentoring), "school: 50+ registered, 20-30 regulars");
    requireFact(/People in Need/.test(parts["media-literacy"]), "People in Need programme");
  } else if (key === "consulting") {
    requireFact(parts["the-brief"] && !/Greenpeace|Гринпис|Ґрінпіс|綠色和平|グリーンピース|그린피스|غرينبيس/iu.test(parts["the-brief"]), "anonymous brief");
    requireFact(/JUNG/.test(parts.newsrooms) && /KF Agency/.test(text), "agency and launch example");
  } else if (key === "research") {
    requireFact(/2001/.test(parts.archives), "archive: 2001");
    requireFact(/VPN/.test(parts.audiences) && /CEPA/.test(parts.audiences) &&
      main.includes("cepa.org/article/the-firewall-of-the-russian-popular-mind/"), "CEPA: access and audiences");
    requireFact(main.includes("kennaninstitute.org/articles/vanishing-archives"), "Kennan: archives");
  } else if (key === "speaking") {
    requireFact(parts.workshops && main.includes("7518583736146493440") && main.includes("semnasem.org"),
      "school and mentoring sources");
  } else if (key === "contact") {
    requireFact(/href="mailto:ilyaklishin@gmail\.com(?:\?[^"]*)?"/i.test(main), "public contact address");
  }
  return errors;
}
