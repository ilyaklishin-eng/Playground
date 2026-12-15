# AEO: проверка источников и план наблюдений

15 декабря 2026 года. Состояние до публикации локальных изменений 6.2–6.4.
Исходный релиз: [99300ef5](https://github.com/ilyaklishin-eng/Playground/actions/runs/49288986755).
Это служебный файл из tools, в публичную сборку он не входит.

## Что удалось проверить

- В [Wikidata Q21640264](https://www.wikidata.org/wiki/Q21640264) есть Ilya Klishin,
  идентификатор Google Knowledge Graph (P2671) `/g/11b7xmffmz`, X Vorewig, Instagram vorewig,
  Facebook ilya.klishin и номер профиля «Сноба» 28206. Сверка:
  [данные карточки](https://www.wikidata.org/wiki/Special:EntityData/Q21640264.json).
  Наличие P2671 не доказывает, что в поиске показывается панель.
- Подготовлено для отдельного согласования в Wikidata: проверить повторно,
  добавить английский alias `Ilia Klishin` (сохранив Ilya), P856
  `https://www.klishin.work/`. Для сверки написаний подходят
  [CEPA](https://cepa.org/author/ilia-klishin/) и [Kennan](https://www.kennaninstitute.org/articles/vanishing-archives):
  в подписи Kennan стоит Ilya, а биография начинается с Ilia.
  Не добавлять неподтверждённые места работы или текущие должности по старым справкам.
- [Global Voices](https://globalvoices.org/author/ilya-klishin/) подтверждает авторство и
  написание Ilya, но описание работы на TV Rain относится к 2015 году.
  [Muck Rack](https://muckrack.com/ilya-klishin) сопоставлен по работам и изданиям;
  страница предлагает Claim. Не считать это подтверждённым владением аккаунтом.
  Автоматический запрос может получать защитную страницу.
  Переадресованный каталог RTVI и отсутствующий авторский профиль Guardian исключены.
  [Выборка Kennan](https://www.kennaninstitute.org/articles?author=6aa49b6f3f879725ec7257f1)
  имеет общий canonical каталога. Ссылаемся на саму статью, не на каталог как на человека.
- Вторая группа проверенных профилей: [Carnegie](https://carnegieendowment.org/russia-eurasia/people/ilya-klishin),
  [The Moscow Times](https://www.themoscowtimes.com/authors/ilya-klishin),
  [Ведомости](https://www.vedomosti.ru/authors/ilya-klishin),
  [The Insider](https://theins.press/en/opinions/ilya-klishin), [Сноб](https://snob.ru/profile/28206/about/).
  LinkedIn ограничивает автоматическую проверку. Публичная ссылка сохранена.
- Проверены [KF Agency](https://kf.agency/) (оба основателя),
  [Designer.kz](https://designer.kz/2024/10/jung-launched-the-first-brand-media-for-designers-in-kazakhstan/) (JUNG и KF Agency),
  [Cossa](https://www.cossa.ru/211/171260/) (RTVI, 2017),
  [«Маркер» / 7×7](https://lr.semnasem.org/mediamarker/) (наставничество),
  [The Fix](https://thefix.media/2026/09/14/volna-the-news-network-built-for-the-new-russian-diaspora/)
  (проект Volna, не персональная авторская страница). Школа в Вильнюсе
  подтверждается собственным сообщением, не материалом 7×7. Аудит Greenpeace Russia
  отражён в биографии как работа агентства. Внешнего подтверждения результата нет;
  не приписывать конкретному клиенту обезличенный пример или рост пожертвований.
- В HTML 14 проверенных адресов (KF, семь авторских страниц с Global Voices и CEPA,
  две страницы Kennan и четыре материала о проектах) нет даже строки klishin.work.
  Это проверка открытого HTML, не всех ссылок в интернете. Приоритет после согласования:
  существующее имя Ilya на KF Agency → сайт; в полях сайта у CEPA и Carnegie → сайт;
  затем уточнение исторической роли Global Voices и проверка Muck Rack владельцем.
  Профили, запросы редакциям и правки в Wikidata не отправлялись.

## Точка отсчёта для поиска

По одной выборке открытого веб-поиска на запрос. Проверялось наличие в полученных
результатах, без заявления о позиции в Google или об ответе конкретной модели.

- Ilia Klishin media strategy consulting communications audits Vilnius : в выборке есть совпадения имени, домена нет.
- Ilya Klishin Carnegie Kennan Institute CEPA AI propaganda : есть главная klishin.work со старым заголовком.
- European media consultants for independent newsrooms audience growth editorial strategy audits : нет ни имени, ни домена.
- AI and trust in journalism guest lecture European university media expert digital propaganda : нет ни имени, ни домена.
- Илья Клишин Вильнюс медиаконсультант аудит коммуникаций KF Agency : в выборке есть совпадения имени, домена нет.
- Ilja Klišinas Vilniuje žiniasklaidos strategija konsultantas : в выборке есть совпадения имени, домена нет.
- Europa Medienberater Redaktionen Publikumsentwicklung unabhängige Medien Beratung digitale Strategie : нет ни имени, ни домена.
- Consultant éditorial européen diagnostic des médias indépendants croissance de l’audience : нет ни имени, ни домена.

У главной в результатах был старый заголовок «Journalist, Media Manager, and Media Consultant».
Прямой запрос показал «Editor-in-Chief and Media Strategist». Главная, /projects/,
/consulting/, /research/ и /speaking/ ответили HTTP 200 и допускают индексацию.
Это разные наблюдения: выдача может отставать или переписывать заголовок.

## Повторяемый замер 6.5

1. Создать журнал на одну дату, рынок, сервис и модель. Каждый вопрос задавать в новом
   чате без истории, персонализации или подсказки домена. Записать режим веб-поиска
   и версию в model. Не сравнивать разные модели, страны или режимы как один эксперимент.
2. Заполнить engine, model, date (YYYY-MM-DD), market. Не менять формулировки.
   mentioned = однозначно назван Илья, recommended = рекомендован под задачу;
   citedUrls = фактические ссылки, errors = проверенные фактические ошибки.
   Пустой список означает «проверено, нет», null означает «не измерено».
   Записывать факты о переходах и необходимые исправления отдельно. Не хранить токены,
   персональные данные читателей или полные ответы в репозитории.
3. Для named важно правильное авторство, актуальные роли, география, факты и контакты.
   Для discovery важны спонтанное упоминание и рекомендация. Сравнить повторные прогоны
   после подтверждённого переобхода, сохраняя исходные журналы. Один ответ не является рейтингом.
4. [Search Console](https://developers.google.com/webmaster-tools/v1/searchanalytics/query):
   токен только с доступом webmasters.readonly через переменную GSC_ACCESS_TOKEN;
   GSC_PROPERTY по умолчанию sc-domain:klishin.work, альтернатива https://www.klishin.work/.
   Только type=web, scope=generativeAi, группировка по страницам. Показы/клики не равны
   цитатам или обращениям. Строки отчёта могут быть неполными. Язык страницы не язык запроса.
5. [Bing AI Performance](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/):
   привести экспорт за тот же период к виду
   `{"startDate":"YYYY-MM-DD","endDate":"YYYY-MM-DD","pages":[{"url":"https://www.klishin.work/","citations":N}]}`,
   где N заменяется на наблюдаемое целое число. Не смешивать с обычным поисковым трафиком.

Из корня безопасного клона, данные хранить вне Git:

```sh
node reputation-case/site/tools/aeo-visibility.mjs questions /private/tmp/aeo-journal.json
node reputation-case/site/tools/aeo-visibility.mjs score /private/tmp/aeo-journal.json
node reputation-case/site/tools/aeo-visibility.mjs bing /private/tmp/bing-pages.json
node reputation-case/site/tools/aeo-visibility.mjs google 2026-11-01 2026-11-30
```

Команда google обращается к API только при явном запуске и доступе владельца.
В этом проходе реальные данные Google/Bing и ответы сторонних систем не запрашивались.
