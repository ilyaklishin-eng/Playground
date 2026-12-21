export const VOLNA_INTERVIEW = "https://www.semnasem.org/articles/2023/09/27/ideya-vitala-v-vozduhe-soosnovatel-telegram-kanala-volna-ilya-klishin-o-tom-kak-poyavilos-media-dlya-emigrantov-iz-raznyh-stran";

export const EDITORIAL_TOPICS = [
  {
    slug: "russian-digital-propaganda",
    section: "information-war",
    title: "Russian digital propaganda",
    description: "Ilia Klishin traces Russian influence campaigns from newspaper comment sections to networks of imitation news sites that can turn up in AI answers.",
    intro: "In 2012, Ilia Klishin read nearly 7,000 tweets and retweets to see who was pushing a hashtag about a Moscow protest. Many accounts belonged to activists posting by hand. Two years later, he examined documents describing how Russian contractors tested the comment sections of Western newspapers.",
    heading: "How many sources are behind one story?",
    context: "A dozen web pages can now repeat a single planted story. On a subject with little other coverage, a search engine may return several of them together. An AI assistant can then cite what looks like independent corroboration. In two columns for Carnegie Politika, Klishin follows the story back to the people who commission the work and the companies that host the sites.",
    items: ["en-156", "en-154", "en-029", "en-107", "en-009", "en-047"],
    further: [
      ["VSquare on the shift from domestic campaigns to foreign audiences", "https://vsquare.org/from-kremlin-web-brigades-to-russian-troll-factories/"],
    ],
  },
  {
    slug: "independent-media",
    section: "media-under-pressure",
    title: "Independent media in Russia",
    description: "Ilia Klishin on what happens to reporters, readers and newsroom archives when a Russian news outlet closes or changes hands.",
    intro: "When NTV changed hands in 2001, thirteen-year-old Ilia Klishin wrote a message in support of the channel on his classroom blackboard. In April 2026, the Russian Independent Media Archive made the surviving texts of NTV’s old website searchable again. Among them was the newsroom’s own account of the takeover.",
    heading: "Who keeps the newsroom’s memory?",
    context: "Ilia Klishin edited TV Rain’s website from 2013 to 2016 and led digital editorial work at RTVI from 2016 to 2019. In The Russia File, he returns to a problem familiar to anyone who has tried to reconstruct a news story years later. The official announcement still opens. The reporter’s account leads to a dead link.",
    items: ["en-155", "en-019", "en-024", "en-137"],
    further: [
      ["RFE/RL interviews Klishin and other journalists about independent outlets in Russia", "https://www.rferl.org/a/a-whole-new-ecosystem-independent-journalism-learns-to-survive-in-putin-s-toxic-russia/30489081.html"],
      ["Klishin’s account of the 2014 TV Rain poll", "/cases/#tv-rain-poll"],
    ],
  },
  {
    slug: "russian-politics",
    section: "russian-politics",
    title: "Russian politics and protest",
    description: "Ilia Klishin on the 2011 protests in Moscow, the politics of the 2020 constitutional vote and how Russians interpret the language of power.",
    intro: "In December 2011, Ilia Klishin helped run the Facebook page for a Moscow protest over the parliamentary elections. When the rally moved to Bolotnaya Square, he had to tell thousands of people where to go. A decade later he returned to a question that still divided participants: would a different location have changed the outcome?",
    heading: "What does a crowd tell us?",
    context: "A protest organizer wants to know how many people will turn up. So does a government that has already secured the votes it needs in parliament. In April 2020, as the pandemic postponed Russia’s constitutional vote, Klishin asked why a public show of support mattered so much to Vladimir Putin.",
    items: ["en-001", "en-002", "en-026", "en-134"],
    further: [
      ["The Guardian on the questioning of Klishin’s family in 2012", "https://www.theguardian.com/world/2012/feb/02/russian-police-accused-scare-tactics"],
      ["Human Rights Watch on the events in Tambov", "https://www.hrw.org/news/2012/03/01/russia-harassment-critics"],
      ["Klishin’s account of the change of venue in 2011", "/cases/#fair-elections"],
    ],
  },
  {
    slug: "exile-media",
    section: "exile-diaspora",
    title: "Russian-language media in exile",
    description: "How do editors abroad reach readers in Russia? Ilia Klishin writes about that audience and edits Volna for Russian speakers building lives elsewhere.",
    intro: "A Russian speaker in Vilnius may want to know what happened at city hall. A reader in Saratov may want to know what a new law in Moscow will mean for her family. The two can read the same language and have little reason to open the same news story.",
    heading: "Where does the reader live?",
    context: "In Lithuania, Ilia Klishin co-founded Volna, where he is editor-in-chief. Its local editions cover the places readers have moved to. In a column for CEPA, he looks in the other direction, at newsrooms abroad trying to reach people in Russia. His example is a woman whose child has installed a VPN for her. The software works. She still has to decide whether she trusts the people on the screen.",
    items: ["en-157", "en-122"],
    further: [
      ["Klishin in The Insider: how the nineteenth-century émigré press reached Russia", "https://theins.press/en/opinion/ilya-klishin/252347"],
      ["The Fix on Volna’s local editions across seven countries", "https://thefix.media/2026/09/14/volna-the-news-network-built-for-the-new-russian-diaspora/"],
      ["7x7 interviews Klishin about starting Volna in Lithuania (in Russian)", VOLNA_INTERVIEW],
      ["The Fix on Volna and two other publications for new arrivals", "https://thefix.media/2022/08/22/russian-media-of-the-new-diaspora-a-look-at-three-projects/"],
      ["Volna’s local editions", "https://linktr.ee/volnamedia"],
    ],
  },
];

export const TOPIC_PAGES = new Map(EDITORIAL_TOPICS.map((topic) => [topic.slug + "/index.html", topic]));
