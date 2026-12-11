const theFix = "https://thefix.media/2026/09/14/volna-the-news-network-built-for-the-new-russian-diaspora/";
const mentoring = "https://lr.semnasem.org/mediamarker/";
const carnegie = "https://carnegieendowment.org/russia-eurasia/politika/2026/10/russia-AI-political-influence";
const kennan = "https://www.kennaninstitute.org/articles/vanishing-archives";
const cepa = "https://cepa.org/article/the-firewall-of-the-russian-popular-mind/";

export const PROFESSIONAL_PAGES = new Map([
  ["projects/index.html", {
    label: "Projects",
    title: "Selected media projects",
    description: "Ilia Klishin’s work in editorial strategy, media launches, mobile journalism and mentoring, from a design magazine in Kazakhstan to local news in seven countries.",
    intro: "What should a new publication cover? Who decides which stories travel across borders? These are some of the editorial decisions I’ve worked on as a newsroom leader and as a consultant at KF Agency.",
    sections: [
      {
        id: "jung",
        heading: "A magazine for designers in Kazakhstan",
        text: "At KF Agency, we helped JUNG Central Asia launch JUNG Media for designers in Kazakhstan. Our research looked at what younger homeowners wanted from their interiors. The editorial challenge was to show how local designers worked through those choices, from lighting to the placement of a switch.",
        links: [["Our interview with Designer.kz (in Russian)", "https://designer.kz/2024/10/jung-launched-the-first-brand-media-for-designers-in-kazakhstan/"], ["KF Agency", "https://kf.agency/"]],
      },
      {
        id: "newsrooms",
        heading: "From television to the phone",
        text: "I edited the website of TV Rain, an independent news channel, then led the digital newsroom at RTVI, an international television network. A viewer following a story on a phone rarely starts at the beginning of a broadcast. At RTVI we experimented with vertical video and short formats that made sense to someone joining the story halfway through.",
        links: [["RTVI’s digital team in conversation with Cossa (in Russian)", "https://www.cossa.ru/211/171260/"], ["Editorial roles", "/bio/"]],
      },
      {
        id: "volna",
        heading: "Local news for new arrivals",
        text: "How do you enrol a child in a local school? Questions like this shaped the daily briefing we started in Lithuania in 2022. As co-founder and editor-in-chief of Volna, I work with editors in seven countries. We share a format, but the editors in each country choose the stories their Russian-speaking readers need.",
        links: [["The Fix on Volna, four years on", theFix], ["Find a local edition", "https://linktr.ee/volnamedia"]],
      },
      {
        id: "mentoring",
        heading: "Small newsrooms",
        text: "I ran workshops for 7×7 on starting a small publication and joined its Marker programme as a mentor. A practical test for a new editorial plan is whether the team can still put out an issue when the founder takes a week off.",
        links: [["The Marker programme (in Russian)", mentoring], ["Workshops", "/speaking/#workshops"]],
      },
      {
        id: "media-literacy",
        heading: "Media literacy and independent journalism",
        text: "My work with civil society organisations includes strategy sessions for independent media with People in Need and work on Tri Tochki, a media literacy project with Internews Central Asia in Kazakhstan.",
        links: [["Further collaborations", "/bio/#collaborations"], ["Independent project review", "/consulting/#project-review"]],
      },
    ],
    invitation: "What are you trying to launch or change?",
    action: "Discuss a project",
  }],
  ["consulting/index.html", {
    label: "Consulting",
    title: "Media consulting and project review",
    description: "Ilia Klishin advises newsrooms and research teams on launches and audience development and is available to review EU funding proposals and media projects.",
    intro: "I help editors decide what to publish, how to find new readers and where to spend a small team’s time. I also advise research teams on strategic communications and offer independent project reviews.",
    sections: [
      {
        id: "newsrooms",
        heading: "Editorial strategy",
        text: "An editor has a full publishing schedule and a tired team. Which work can they stop doing? I review recent coverage, talk to the people who make it and compare the time each format takes with what readers actually use. We agree on a short list of changes and a way to test them.",
        detail: "At KF Agency, my co-founder and I have worked with nearly 100 clients across business, civil society and journalism. Our work has included a communications audit for Greenpeace Russia and lectures and consulting for the Stockholm School of Economics.",
        links: [["Agency portfolio", "https://kf.agency/"], ["Newsroom experience", "/projects/#newsrooms"], ["Local editions at Volna", "/projects/#volna"]],
      },
      {
        id: "project-review",
        heading: "Independent review of EU proposals and projects",
        text: "I’m available to assess funding proposals and review ongoing projects as an independent expert in journalism, media literacy and research communication, including assignments through the EU Funding & Tenders Portal. I look at the evidence for audience demand, what the team can deliver on its budget and how it will know whether people use the results.",
        detail: "For example, a project may promise to reach teachers. A download count tells us little about classroom use. I would ask how the team plans to find out which lessons teachers tried and what they changed. I only take on reviews where I have no conflict of interest.",
        links: [["Relevant project experience", "/projects/"], ["Ask about an expert assignment", "/contact/"]],
      },
      {
        id: "launches",
        heading: "Launching a publication",
        text: "Before hiring a full team, I help founders identify their first readers and put together a pilot edition. We use it to settle questions about the editorial brief, staffing, costs and frequency. For larger assignments I work with my colleagues at KF Agency.",
        links: [["A launch in Kazakhstan", "/projects/#jung"], ["KF Agency", "https://kf.agency/"]],
      },
      {
        id: "research-communication",
        heading: "Getting research read",
        text: "Which finding would a reporter call you about? I work with research teams to identify that finding, explain the limits of the evidence and prepare a short brief for the people who can use it. Sometimes a chart and a clear caption do more than another executive summary.",
        links: [["My own research and writing", "/research/"]],
      },
    ],
    invitation: "Tell me about the decision you need to make and your deadline.",
    action: "Discuss an assignment",
  }],
  ["research/index.html", {
    label: "Research",
    title: "Research and writing",
    description: "Ilia Klishin’s writing for Carnegie Politika, the Kennan Institute and CEPA on AI search, the loss of digital archives and trust in independent journalism.",
    intro: "What happens when an AI assistant reads the article and the reader sees only the answer? My work on information integrity and public trust starts with questions I’ve faced as an editor. Here are three I’d like to pursue with researchers and students.",
    sections: [
      {
        id: "ai",
        heading: "When do ten sources amount to one?",
        text: "A chatbot can cite several websites that all repeat a single planted story. In Carnegie Politika, I looked at how Russian influence networks exploit gaps in online coverage. The question for researchers is how far a claim travels before its origins become invisible.",
        links: [["In the Kremlin’s AI Propaganda Blitz, the Noise Is the Signal", carnegie], ["More on digital propaganda", "/russian-digital-propaganda/"]],
      },
      {
        id: "archives",
        heading: "Who keeps a newsroom’s memory?",
        text: "For years it was hard to find NTV’s own account of its takeover in 2001. When the old website became searchable again, it offered a rare chance to compare the record left by the newsroom with the story told by its new owners. I wrote about this for the Kennan Institute’s Russia File.",
        links: [["Vanishing Archives of Russia’s Alternative Futures", kennan], ["Independent media in Russia", "/independent-media/"]],
      },
      {
        id: "audiences",
        heading: "What happens after the VPN is installed?",
        text: "A reader can open an independent news site again. Why would she want to? For the Center for European Policy Analysis (CEPA), I wrote about the distance between having access to journalism and making a habit of reading it. It’s a question I also face as an editor.",
        links: [["The Firewall of the Russian Popular Mind", cepa], ["Reporting from exile", "/exile-media/"]],
      },
    ],
    invitation: "I welcome visiting fellowships, joint research and invitations to teach.",
    action: "Discuss a collaboration",
  }],
  ["speaking/index.html", {
    label: "Speaking",
    title: "Lectures and workshops",
    description: "Invite Ilia Klishin to give a guest lecture on AI search and verification, lead a seminar on journalism in exile or run a workshop on launching a publication.",
    intro: "I bring material from my own reporting and editorial work to classes, conferences and newsroom discussions. Here are three sessions I can offer.",
    sections: [
      {
        id: "lectures",
        heading: "Tracing a planted story",
        text: "A guest lecture on Russian propaganda and AI search. We start with an answer that looks well sourced and work backwards through its citations. Where did the claim first appear? Which outlets checked it independently? What can we still verify?",
        links: [["Reading for the lecture: Carnegie Politika", carnegie]],
      },
      {
        id: "seminar",
        heading: "Editing from exile",
        text: "A seminar for journalism, migration and area studies programmes. We compare two editorial decisions: how to report on a country you can no longer work in, and how to cover a country your readers are still getting to know.",
        links: [["The Fix on Volna’s local editions", theFix], ["Research questions", "/research/"]],
      },
      {
        id: "workshops",
        heading: "The first edition",
        text: "A working session for editors and founders. Bring a proposal for a publication and a sample of the stories you want to run. We edit the first issue together and work out how much reporting, production time and money the second one would take.",
        links: [["My workshops and mentoring with 7×7 (in Russian)", mentoring], ["Examples of launches", "/projects/"]],
      },
    ],
    invitation: "Tell me who will be in the room, the date and how much time we have.",
    action: "Send an invitation",
  }],
]);
