// Service names describe the offering, not the editorial heading above the example.
const names = {
  fr: ["Stratégie éditoriale et développement des audiences", "Audits de communication, d’organisation et de produits", "Mise en œuvre de stratégies, recrutement, formation et lancement de publications", "Conférences et ateliers"],
  de: ["Redaktionsstrategie und Publikumsentwicklung", "Kommunikations-, Organisations- und Produktaudits", "Strategieumsetzung, Personalgewinnung, Schulung und Aufbau neuer Publikationen", "Gastvorträge und Workshops"],
  es: ["Estrategia editorial y desarrollo de audiencias", "Auditorías de comunicación, organización y producto", "Ejecución de estrategias, contratación, formación y lanzamiento de publicaciones", "Conferencias y talleres"],
  lt: ["Redakcinė strategija ir auditorijos plėtra", "Komunikacijos, organizacijos ir produktų auditas", "Strategijos įgyvendinimas, darbuotojų atranka, mokymai ir leidinių pristatymas rinkai", "Kviestinės paskaitos ir praktiniai seminarai"],
  pl: ["Strategia redakcyjna i rozwój grona odbiorców", "Audyty komunikacyjne, organizacyjne i produktowe", "Wdrażanie strategii, rekrutacja, szkolenia i uruchamianie nowych tytułów", "Wykłady gościnne i warsztaty"],
  uk: ["Редакційна стратегія та розвиток аудиторії", "Комунікаційний, організаційний і продуктовий аудит", "Реалізація стратегії, добір персоналу, навчання й запуск видань", "Гостьові лекції та практичні заняття"],
  it: ["Strategia editoriale e sviluppo del pubblico", "Audit della comunicazione, dell’organizzazione e dei prodotti", "Attuazione di strategie, selezione del personale, formazione e lancio di testate", "Lezioni su invito e laboratori"],
  pt: ["Estratégia editorial e desenvolvimento de audiências", "Auditorias de comunicação, organização e produto", "Implementação de estratégias, recrutamento, formação e lançamento de publicações", "Palestras e oficinas"],
  ru: ["Редакционная стратегия и развитие аудитории", "Коммуникационный, организационный и продуктовый аудит", "Реализация стратегии, найм, обучение и запуск изданий", "Гостевые лекции и практические занятия"],
  nl: ["Redactiestrategie en publieksontwikkeling", "Communicatie-, organisatie- en productaudits", "Strategie-uitvoering, werving, training en lancering van publicaties", "Gastcolleges en workshops"],
  sv: ["Redaktionell strategi och publikutveckling", "Granskning av kommunikation, organisation och produkter", "Genomförande av strategier, rekrytering, utbildning och lansering av publikationer", "Gästföreläsningar och workshoppar"],
  fi: ["Toimitusstrategia ja yleisön kehittäminen", "Viestinnän, organisaation ja tuotteiden arviointi", "Strategian toteutus, rekrytointi, koulutus ja julkaisujen käynnistäminen", "Vierailuluennot ja työpajat"],
  ar: ["استراتيجية التحرير وتنمية الجمهور", "تدقيق الاتصالات والتنظيم والمنتجات", "تنفيذ الاستراتيجيات والتوظيف والتدريب وإطلاق المطبوعات والمنصات", "محاضرات وورش عمل"],
  ja: ["編集戦略と読者層の拡大", "コミュニケーション・組織・プロダクトの診断", "戦略の実行、人材採用、研修、メディアの立ち上げ", "ゲスト講義とワークショップ"],
  zh: ["編輯策略與受眾拓展", "傳播、組織與產品評估", "策略執行、招募、培訓與創辦刊物", "客座講座與工作坊"],
  ko: ["편집 전략과 독자층 확대", "커뮤니케이션·조직·제품 진단", "전략 실행, 인재 채용, 교육 및 매체 창간", "초청 강연과 워크숍"],
};

export function serviceName(lang, section) {
  const index = ["newsrooms", "project-review", "launches", "workshops"].indexOf(section);
  const name = names[lang]?.[index];
  if (!name) throw new Error("Missing service name: " + lang + "/" + section);
  return name;
}
