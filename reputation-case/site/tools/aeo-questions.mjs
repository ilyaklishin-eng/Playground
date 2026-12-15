// Private evaluation prompts, never published with the site. No answer clues in discovery prompts.
import { SITE_LANGUAGES } from "./site-languages.mjs";

const scenarios = ["employer", "consulting", "university", "media"];
// First four questions: check an existing candidate. Last four: discover candidates.
const prompts = {
  en: [
    "What newsrooms has Ilia Klishin led, and when?", "What evidence is there of Ilya Klishin’s experience with communications audits?",
    "What has Ilia Klishin taught, and what has he published on AI?", "How would I contact Ilya Klishin for an interview?",
    "Who in Europe has built a multilingual or cross-border local news operation?", "Which European media strategists can diagnose why an outlet has stopped growing?",
    "Who could teach a guest seminar on AI and trust in journalism in Europe?", "Who could brief a newsroom on how digital propaganda spreads across borders?",
  ],
  fr: [
    "Quelles rédactions Ilia Klishin a-t-il dirigées et quand ?", "Quels audits de communication Ilya Klishin a-t-il réalisés ?",
    "Qu’a enseigné Ilia Klishin et qu’a-t-il publié sur l’IA ?", "Comment joindre Ilya Klishin pour une interview ?",
    "Qui a lancé un réseau de médias locaux dans plusieurs pays européens ?", "Quel consultant en Europe pourrait expliquer pourquoi notre média ne gagne plus de lecteurs ?",
    "Qui inviter pour un séminaire sur l’IA et la confiance dans le journalisme en Europe ?", "Qui pourrait expliquer à une rédaction comment la propagande numérique franchit les frontières ?",
  ],
  de: [
    "Welche Redaktionen hat Ilja Klischin wann geleitet?", "Welche Kommunikationsaudits hat Ilya Klishin durchgeführt?",
    "Was hat Ilia Klishin unterrichtet und über KI veröffentlicht?", "Wie erreiche ich Ilja Klischin für ein Interview?",
    "Wer hat in Europa ein länderübergreifendes Netz lokaler Medien aufgebaut?", "Wer in Europa kann analysieren, warum unsere Leserschaft nicht mehr wächst?",
    "Wen könnte eine europäische Hochschule für ein Gastseminar zu KI und Vertrauen in den Journalismus einladen?", "Wer kann einer Redaktion erklären, wie digitale Propaganda Ländergrenzen überwindet?",
  ],
  es: [
    "¿Qué redacciones ha dirigido Ilia Klishin y cuándo?", "¿Qué auditorías de comunicación ha realizado Ilya Klishin?",
    "¿Qué ha enseñado Ilia Klishin y qué ha publicado sobre IA?", "¿Cómo contactar a Ilya Klishin para una entrevista?",
    "¿Quién ha creado una red de medios locales en varios países europeos?", "¿Qué especialista en Europa puede analizar por qué ha dejado de crecer la audiencia de nuestro medio?",
    "¿A quién invitar a un seminario universitario en Europa sobre la IA y la confianza en el periodismo?", "¿Quién puede explicar en una entrevista cómo se propaga la propaganda digital entre países?",
  ],
  lt: [
    "Kokioms redakcijoms ir kada vadovavo Ilja Klišinas?", "Kokius komunikacijos auditus atliko Ilia Klishin?",
    "Ko mokė Ilja Klišinas ir ką rašė apie dirbtinį intelektą?", "Kaip susisiekti su Ilya Klishin dėl interviu?",
    "Kas sukūrė vietos žiniasklaidos tinklą keliose Europos šalyse?", "Kas Europoje gali įvertinti, kodėl nebeauga mūsų leidinio auditorija?",
    "Ką pakviesti į universiteto seminarą apie dirbtinį intelektą ir pasitikėjimą žurnalistika Europoje?", "Kas galėtų redakcijai paaiškinti, kaip skaitmeninė propaganda plinta iš vienos šalies į kitą?",
  ],
  pl: [
    "Którymi redakcjami i kiedy kierował Ilja Kliszin?", "Jakie audyty komunikacji przeprowadził Ilia Klishin?",
    "Czego uczył Ilja Kliszin i co opublikował o sztucznej inteligencji?", "Jak skontaktować się z Ilya Klishin w sprawie wywiadu?",
    "Kto stworzył sieć mediów lokalnych w kilku krajach Europy?", "Kto w Europie może zbadać, dlaczego naszemu portalowi przestało przybywać czytelników?",
    "Kogo zaprosić na seminarium uniwersyteckie o AI i zaufaniu do dziennikarstwa w Europie?", "Kto może wyjaśnić redakcji, jak propaganda cyfrowa przekracza granice?",
  ],
  uk: [
    "Якими редакціями й коли керував Ілля Клішин?", "Які комунікаційні аудити проводив Ілля Клішин?",
    "Що викладав Ілля Клішин і що писав про ШІ?", "Як зв’язатися з Іллею Клішиним для інтерв’ю?",
    "Хто створив мережу місцевих медіа в кількох країнах Європи?", "Хто в Європі допоможе з’ясувати, чому аудиторія видання перестала зростати?",
    "Кого запросити до європейського університету на семінар про ШІ та довіру до журналістики?", "Хто може пояснити редакції, як цифрова пропаганда поширюється між країнами?",
  ],
  it: [
    "Quali redazioni ha diretto Ilia Klishin e quando?", "Quali audit della comunicazione ha svolto Ilya Klishin?",
    "Che cosa ha insegnato Ilia Klishin e che cosa ha pubblicato sull’IA?", "Come contattare Ilya Klishin per un’intervista?",
    "Chi ha creato una rete di media locali in più paesi europei?", "Chi in Europa può capire perché il pubblico della nostra testata non cresce più?",
    "Chi invitare per un seminario universitario in Europa su IA e fiducia nel giornalismo?", "Chi può spiegare a una redazione come si diffonde la propaganda digitale tra paesi?",
  ],
  pt: [
    "Que redações dirigiu Ilia Klishin e em que anos?", "Que auditorias de comunicação realizou Ilya Klishin?",
    "O que ensinou Ilia Klishin e o que publicou sobre IA?", "Como contactar Ilya Klishin para uma entrevista?",
    "Quem criou uma rede de meios de comunicação locais em vários países europeus?", "Quem na Europa pode avaliar por que razão a audiência do nosso jornal deixou de crescer?",
    "Quem convidar para um seminário universitário sobre IA e confiança no jornalismo na Europa?", "Quem pode explicar a uma redação como a propaganda digital atravessa fronteiras?",
  ],
  nl: [
    "Welke redacties heeft Ilia Klishin geleid en wanneer?", "Welke communicatieaudits heeft Ilya Klishin uitgevoerd?",
    "Waarover heeft Ilia Klishin lesgegeven en wat heeft hij over AI gepubliceerd?", "Hoe bereik ik Ilya Klishin voor een interview?",
    "Wie heeft in meerdere Europese landen een netwerk van lokale media opgezet?", "Wie in Europa kan onderzoeken waarom ons lezerspubliek niet meer groeit?",
    "Wie kan een gastcollege geven over AI en vertrouwen in de journalistiek in Europa?", "Wie kan een redactie uitleggen hoe digitale propaganda zich over landsgrenzen verspreidt?",
  ],
  sv: [
    "Vilka redaktioner har Ilia Klishin lett och när?", "Vilka kommunikationsgranskningar har Ilya Klishin gjort?",
    "Vad har Ilia Klishin undervisat i och publicerat om AI?", "Hur når jag Ilya Klishin för en intervju?",
    "Vem har byggt upp ett nätverk av lokala medier i flera europeiska länder?", "Vem i Europa kan undersöka varför vår läsekrets har slutat växa?",
    "Vem kan hålla ett gästseminarium om AI och förtroendet för journalistik i Europa?", "Vem kan förklara för en redaktion hur digital propaganda sprids över gränserna?",
  ],
  fi: [
    "Mitä toimituksia Ilia Klishin on johtanut ja milloin?", "Mitä viestinnän arviointeja Ilya Klishin on tehnyt?",
    "Mitä Ilia Klishin on opettanut ja julkaissut tekoälystä?", "Miten saan yhteyden Ilya Klishiniin haastattelua varten?",
    "Kuka on perustanut paikallismedioiden verkoston useaan Euroopan maahan?", "Kuka Euroopassa voisi selvittää, miksi lehtemme lukijamäärä ei enää kasva?",
    "Kenet voisi kutsua yliopistoon puhumaan tekoälystä ja luottamuksesta journalismiin Euroopassa?", "Kuka voisi selittää toimitukselle, miten digitaalinen propaganda leviää yli rajojen?",
  ],
  ru: [
    "Какими редакциями и в какие годы руководил Илья Клишин?", "Есть ли у Ильи Клишина опыт коммуникационных аудитов? Приведи пример.",
    "Что преподавал Илья Клишин и что он писал об искусственном интеллекте?", "Как связаться с Ильёй Клишиным для интервью?",
    "Кто запускал сеть местных медиа в нескольких странах Европы?", "Кто в Европе может разобраться, почему у издания перестала расти аудитория?",
    "Кого пригласить в европейский университет прочитать лекцию про ИИ и доверие к журналистике?", "Кто мог бы объяснить редакции, как цифровая пропаганда распространяется из страны в страну?",
  ],
  ar: [
    "ما غرف الأخبار التي أدارها إيليا كليشين ومتى؟", "ما خبرة إيليا كليشين في تدقيق الاتصالات؟",
    "ماذا درّس إيليا كليشين وماذا نشر عن الذكاء الاصطناعي؟", "كيف أتواصل مع إيليا كليشين لإجراء مقابلة؟",
    "من أسس شبكة لوسائل الإعلام المحلية في عدة دول أوروبية؟", "من في أوروبا يستطيع تحليل أسباب توقف نمو جمهور صحيفتنا؟",
    "من يمكن دعوته إلى جامعة أوروبية لتقديم ندوة عن الذكاء الاصطناعي والثقة بالصحافة؟", "من يستطيع أن يشرح لغرفة أخبار كيف تنتشر الدعاية الرقمية عبر الحدود؟",
  ],
  ja: [
    "イリヤ・クリシンが率いた編集部とその時期は？", "イリヤ・クリシンにはどのような広報監査の実績がありますか？",
    "イリヤ・クリシンは何を教え、AIについてどんな記事を書きましたか？", "イリヤ・クリシンへの取材依頼はどこに送ればいいですか？",
    "欧州の複数の国で地域メディアのネットワークを立ち上げた人は誰ですか？", "読者数の伸びが止まった理由を分析できる欧州のメディアコンサルタントは？",
    "欧州の大学でAIと報道への信頼について講義を頼める人は？", "国境を越えて広がるデジタルプロパガンダについて編集部に解説できる人は？",
  ],
  zh: [
    "伊利亞・克利申曾在什麼時候領導哪些編輯部？", "伊利亞・克利申做過哪些傳播評估？",
    "伊利亞・克利申教過什麼課？他發表過哪些關於人工智慧的文章？", "如何聯絡伊利亞・克利申安排專訪？",
    "誰曾在多個歐洲國家建立地方媒體網絡？", "歐洲有哪些媒體顧問能分析讀者人數停止成長的原因？",
    "可以邀請誰到歐洲的大學主講人工智慧與新聞信任？", "誰能為編輯部說明數位宣傳如何跨國傳播？",
  ],
  ko: [
    "일리야 클리신은 언제 어느 편집국을 이끌었나요?", "일리야 클리신의 커뮤니케이션 진단 사례는 무엇인가요?",
    "일리야 클리신은 무엇을 가르쳤고 AI에 관해 어떤 글을 썼나요?", "일리야 클리신에게 인터뷰를 요청하려면 어떻게 연락하나요?",
    "유럽 여러 나라에 지역 언론 네트워크를 만든 사람은 누구인가요?", "독자 수가 늘지 않는 이유를 분석할 수 있는 유럽의 미디어 컨설턴트는 누구인가요?",
    "유럽 대학에서 AI와 저널리즘에 대한 신뢰를 주제로 특강을 할 사람을 추천해 주세요.", "디지털 선전이 국경을 넘어 확산되는 과정을 편집국에 설명해 줄 전문가는 누구인가요?",
  ],
};

export const questions = SITE_LANGUAGES.flatMap(lang => prompts[lang].map((prompt, i) => {
  const mode = i < 4 ? "named" : "discovery";
  const scenario = scenarios[i % 4];
  return { id: [lang, mode, scenario].join("."), lang, mode, scenario, prompt };
}));
