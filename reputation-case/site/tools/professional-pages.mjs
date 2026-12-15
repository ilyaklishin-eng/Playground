const theFix = "https://thefix.media/2026/09/14/volna-the-news-network-built-for-the-new-russian-diaspora/";
const mentoring = "https://lr.semnasem.org/mediamarker/";
const cossa = "https://www.cossa.ru/211/171260/";
const designer = "https://designer.kz/2024/10/jung-launched-the-first-brand-media-for-designers-in-kazakhstan/";
export const SCHOOL_ACCOUNT = "https://www.linkedin.com/feed/update/urn:li:activity:7518583736146493440/";

// Only these individual reports document projects. Publisher homepages,
// directories and general background links are not evidence of a role.
export const PROJECT_SOURCES = new Map([
  [cossa, "Cossa"], [designer, "Designer.kz"], [theFix, "The Fix"], [mentoring, "7×7"],
]);
const carnegie = "https://carnegieendowment.org/russia-eurasia/politika/2026/10/russia-AI-political-influence";
const kennan = "https://www.kennaninstitute.org/articles/vanishing-archives";
const cepa = "https://cepa.org/article/the-firewall-of-the-russian-popular-mind/";

export const PROFESSIONAL_PAGES = new Map([
  ["projects/index.html", {
    label: "Projects",
    title: "Newsroom leadership and media launches",
    description: "Ilia Klishin’s work in editorial strategy, media launches, mobile journalism and mentoring, from a design magazine in Kazakhstan to local news in seven countries.",
    intro: "In 2017, three years before Instagram launched Reels, my team at RTVI was producing about 1,000 vertical news videos a month.",
    sections: [
      {
        id: "newsrooms",
        heading: "RTVI: a vertical video for every story",
        organisations: ["RTVI"],
        text: "I led the digital newsroom at RTVI, an international television network. By August 2017, 60–65% of our online audience watched on mobile devices. We wanted people to be able to watch just the story they’d come to read.",
        detail: "When we relaunched the website, we built that step into the newsroom’s daily routine. For each story, a presenter recorded a 30- to 40-second video in portrait format. It went up alongside the text.",
        links: [["RTVI’s digital team in conversation with Cossa (in Russian)", cossa], ["Instagram’s 2020 Reels announcement", "https://about.fb.com/news/2020/08/introducing-instagram-reels/"], ["How I approach an audit", "/consulting/#project-review"]],
      },
      {
        id: "jung",
        heading: "Why a German manufacturer launched a design magazine in Kazakhstan",
        organisations: ["KF Agency", "JUNG Central Asia"],
        text: "JUNG makes sockets, light switches and smart home systems. In Kazakhstan, the company wanted architects and interior designers to know its products well enough to recommend them to clients and specify them in their plans.",
        detail: "At KF Agency, we proposed a magazine for the people making those decisions. We helped JUNG Central Asia launch JUNG Media, where designers in Kazakhstan could walk their peers through a project and explain their choices, right down to where they put a light switch.",
        links: [["Our interview with Designer.kz (in Russian)", designer], ["Putting strategy into practice", "/consulting/#launches"]],
      },
      {
        id: "volna",
        heading: "One daily briefing, seven countries",
        organisations: ["Volna"],
        text: "How do you enrol a child in a local school? The question travels well. The answer changes as soon as you cross a border.",
        detail: "We started Volna in Lithuania in 2022 as a daily briefing for Russian-speaking newcomers. As co-founder and editor-in-chief, I work with editors in seven countries across Europe and Central Asia. I’m responsible for the shared format and editorial voice. Local editors decide what makes the news each day.",
        links: [["The Fix on Volna, four years on", theFix], ["Find a local edition", "https://linktr.ee/volnamedia"]],
      },
      {
        id: "mentoring",
        heading: "Training editors and young reporters",
        text: "I led workshops on starting a small publication for 7×7 and mentored editors in its Marker programme. In Vilnius, two colleagues and I started a free journalism school for teenagers. More than 50 signed up and 20 to 30 attended regularly. Several students went on to launch their own publication on Telegram.",
        links: [["The Marker programme (in Russian)", mentoring], ["The journalism school in Vilnius", SCHOOL_ACCOUNT], ["Workshops", "/speaking/#workshops"]],
      },
      {
        id: "media-literacy",
        heading: "Strategy sessions and media literacy",
        organisations: ["People in Need", "Internews Central Asia"],
        text: "I designed and facilitated strategy sessions as part of a People in Need programme. I also worked with Internews Central Asia on Tri Tochki, a media literacy project in Kazakhstan.",
        links: [["Further collaborations", "/bio/#collaborations"], ["Communications and product audits", "/consulting/#project-review"]],
      },
    ],
    invitation: "Got a project in mind?",
    action: "Email me about a project",
    subject: "Editorial project",
  }],
  ["consulting/index.html", {
    label: "Consulting",
    title: "Media strategy and consulting",
    description: "Ilia Klishin helps publishers, companies and nonprofits diagnose stalled audience growth and improve communications without increasing their budget.",
    intro: "I’m most useful when a team knows that what it’s been doing no longer works but can’t quite put its finger on why. Sometimes the brief is already several pages long.",
    sections: [
      {
        id: "how-i-work",
        heading: "How I work",
        text: "When someone asks me how to launch a podcast, I want to know where the idea came from in the first place. What problem were you trying to solve before anyone said the word “podcast”?",
        detail: "I take on projects where the client and I can revisit the brief as we learn more. If I think a podcast won’t help, I’ll say so and won’t launch it. If you already knew exactly what was wrong and how to fix it, what would you need me for?",
        links: [["Consulting background", "/bio/#collaborations"]],
      },
      {
        id: "the-brief",
        heading: "The brief behind the brief",
        text: "An environmental organisation once asked us to triple traffic to its website. As we worked together, we found that the real goal was to raise more money from individual donors and increase the share of the organisation’s funding that came from them.",
        detail: "The brief assumed that reaching more donors meant bringing more people to the website. But people could hear about a campaign and donate without ever visiting the site. We could have met the brief to the letter without raising an extra penny.",
        links: [["Agency portfolio", "https://kf.agency/"]],
      },
      {
        id: "newsrooms",
        heading: "The problems I enjoy solving",
        service: "Editorial strategy and audience development",
        organisations: ["KF Agency", "JUNG Central Asia"],
        text: "Sometimes a publication’s audience has stopped growing and the editor wants a fresh pair of eyes. Sometimes a publisher needs to build a newsroom from scratch. I particularly enjoy the puzzles where the goal is clear but the solution isn’t obvious.",
        detail: "JUNG, a German manufacturer of sockets and light switches, wanted architects and interior designers in Kazakhstan to know its products and recommend them to clients. At KF Agency we suggested a magazine those same architects and designers would want to read.",
        links: [["JUNG Media in Kazakhstan", "/projects/#jung"], ["RTVI’s digital newsroom", "/projects/#newsrooms"], ["Local editions at Volna", "/projects/#volna"]],
      },
      {
        id: "project-review",
        heading: "From diagnosis to strategy",
        service: "Communications, organizational and product audits",
        text: "I audit products, communications and the way teams work. Depending on the assignment, I conduct in-depth interviews, analyse internal records and audience data, and do desk research on the market and comparable organisations. I compare the findings, look into any contradictions and test our initial assumptions about what’s causing the problem.",
        detail: "Only then do I draw up a strategy and a roadmap. The team and I agree on priorities, work out what we can do within the existing budget and revise the plan as we go.",
        links: [["Discuss an audit", "/contact/"]],
      },
      {
        id: "launches",
        heading: "Putting strategy into practice",
        service: "Strategy implementation, recruitment, training and publication launches",
        organisations: ["KF Agency"],
        text: "Sometimes my work ends when I hand over the audit findings, strategy and roadmap. Other clients ask me to stay on as an adviser, help hire a specialist or train the people already on the team.",
        detail: "My colleagues at KF Agency and I can also put all or part of the strategy into practice. We launch and relaunch publications, develop training programmes for staff and manage social media day to day.",
        links: [["KF Agency", "https://kf.agency/"], ["Teaching and mentoring", "/projects/#mentoring"], ["Research and writing", "/research/"]],
      },
    ],
    invitation: "Drop me a line. We’ll take it from there.",
    action: "Email me about consulting",
    subject: "Consulting enquiry",
  }],
  ["research/index.html", {
    label: "Research",
    title: "Research on AI, journalism and public trust",
    description: "Ilia Klishin on AI search, news archives and public trust. Essays for Carnegie Politika, the Kennan Institute and CEPA.",
    intro: "I write about how people decide which sources to trust.",
    sections: [
      {
        id: "ai",
        heading: "Russian influence campaigns online",
        text: "For Carnegie Politika, I wrote about how Russian influence networks exploit gaps in news coverage and how bot farms operate across borders.",
        links: [["In the Kremlin’s AI Propaganda Blitz, the Noise Is the Signal", carnegie], ["Bots Without Borders: Russia’s Propaganda Machine Is an International Web", "https://carnegieendowment.org/russia-eurasia/politika/2026/11/russia-bot-farms-structure"], ["More on digital propaganda", "/russian-digital-propaganda/"]],
      },
      {
        id: "archives",
        heading: "Who keeps a newsroom’s memory?",
        text: "For years it was hard to find NTV’s own account of its takeover in 2001. When the old website became searchable again, it offered a rare chance to compare the record left by the newsroom with the story told by its new owners. I wrote about this for the Kennan Institute’s Russia File.",
        links: [["Vanishing Archives of Russia’s Alternative Futures", kennan], ["Independent media in Russia", "/independent-media/"]],
      },
      {
        id: "audiences",
        heading: "The semantic firewall",
        text: "Imagine a woman in her sixties in Saratov, Russia. She opposes the war but hardly thinks of herself as a liberal. Her children have installed a VPN for her. Now she can read independent Russian media. Will she? In an essay for CEPA, I call this the semantic firewall. Years of Kremlin propaganda have taught her to distrust an outlet before she even clicks. If she does open the story, a single word in the byline, like avtorka, the feminine form of “author”, may tell her that the editors are writing for someone else.",
        links: [["The Firewall of the Russian Popular Mind", cepa], ["Reporting from exile", "/exile-media/"]],
      },
    ],
    invitation: "Interested in working together?",
    action: "Email me about research",
    subject: "Research collaboration or visiting fellowship",
  }],
  ["speaking/index.html", {
    label: "Teaching",
    title: "Guest lectures and workshops",
    description: "Invite Ilia Klishin to give a lecture or lead a workshop on media and communications for a university, newsroom, business or nonprofit.",
    intro: "I give guest lectures and run workshops on media and communications for universities, newsrooms, businesses and nonprofits.",
    sections: [
      {
        id: "workshops",
        heading: "Topics",
        service: "Guest lectures and workshops",
        text: "We can talk about running a newsroom, reaching new readers, political propaganda, AI and public trust, or another topic that matters to your audience.",
        detail: "I’ve mentored editors and co-founded a free journalism school in Vilnius, where a group of teenagers went on to launch their own publication.",
        links: [["My workshops and mentoring with 7×7 (in Russian)", mentoring], ["My account of the Vilnius school", SCHOOL_ACCOUNT], ["Examples of launches", "/projects/"]],
      },
    ],
    invitation: "Tell me what you have in mind.",
    action: "Email me about a session",
    subject: "Guest lecture or workshop",
  }],
]);
