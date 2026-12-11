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
    intro: "At RTVI, my job was to reach people who might never tune in to the television channel. When KF Agency helped JUNG launch a design magazine in Kazakhstan, we had a different question: what could local editors offer that an international magazine couldn’t?",
    sections: [
      {
        id: "newsrooms",
        heading: "Relaunching RTVI for a mobile audience",
        text: "After running the website of TV Rain, an independent news channel, I joined RTVI as digital director. I helped build the newsroom for the international network’s 2017 relaunch and worked with our New York team on audience research and distribution.",
        detail: "In August 2017, three years before Instagram launched Reels, 60–65% of our audience was already watching on mobile devices. Instead of asking viewers to turn their phones sideways to watch a TV clip, we made vertical news videos for them.",
        links: [["RTVI’s digital team in conversation with Cossa (in Russian)", "https://www.cossa.ru/211/171260/"], ["Instagram’s 2020 Reels announcement", "https://about.fb.com/news/2020/08/introducing-instagram-reels/"], ["Editorial roles", "/bio/"]],
      },
      {
        id: "jung",
        heading: "A magazine for designers in Kazakhstan",
        text: "At KF Agency, we helped JUNG Central Asia launch JUNG Media for designers in Kazakhstan. Our research looked at what younger homeowners wanted from their interiors. The editorial challenge was to show how local designers worked through those choices, from lighting to the placement of a switch.",
        links: [["Our interview with Designer.kz (in Russian)", "https://designer.kz/2024/10/jung-launched-the-first-brand-media-for-designers-in-kazakhstan/"], ["KF Agency", "https://kf.agency/"]],
      },
      {
        id: "volna",
        heading: "Local news for new arrivals",
        text: "How do you enrol a child in a local school? Questions like this shaped the daily briefing we started in Lithuania in 2022. As co-founder and editor-in-chief of Volna, I work with editors in seven countries. We share a format, but the editors in each country choose the stories their Russian-speaking readers need.",
        links: [["The Fix on Volna, four years on", theFix], ["Find a local edition", "https://linktr.ee/volnamedia"]],
      },
      {
        id: "mentoring",
        heading: "Training editors and young reporters",
        text: "I taught workshops on starting a small publication for 7×7 and mentored editors in its Marker programme. In Vilnius, two colleagues and I started a free journalism school. More than 50 teenagers signed up, and a group of students went on to launch their own publication.",
        links: [["The Marker programme (in Russian)", mentoring], ["The journalism school in Vilnius", "https://www.linkedin.com/feed/update/urn:li:activity:7518583736146493440/"], ["Workshops", "/speaking/#workshops"]],
      },
      {
        id: "media-literacy",
        heading: "Media literacy and independent journalism",
        text: "I worked with People in Need on strategy sessions for independent media and with Internews Central Asia on Tri Tochki, a media literacy project in Kazakhstan. Both experiences inform the questions I would ask when reviewing a proposal: who will use the work, and how will the team find out whether it helped?",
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
    intro: "I work with publishers, businesses, universities and nonprofits. I help them decide whether to start a publication, what to change in an existing one and how to tell if it reaches the right people.",
    sections: [
      {
        id: "newsrooms",
        heading: "Editorial strategy",
        text: "For an editorial audit, I compare recent coverage and audience data with the time and money each format takes. I interview the people doing the work. The team gets a shortlist of changes, including what it can stop doing and how to test the alternatives.",
        detail: "KF Agency, which I co-founded, has worked with nearly 100 clients. We audited communications for Greenpeace Russia, advised the Stockholm School of Economics and gave lectures there.",
        links: [["Agency portfolio", "https://kf.agency/"], ["Newsroom experience", "/projects/#newsrooms"], ["Local editions at Volna", "/projects/#volna"]],
      },
      {
        id: "project-review",
        heading: "Independent review of EU funding proposals and projects",
        text: "I’m available for independent expert assignments through the EU Funding & Tenders Portal in journalism, media literacy and research communication. I can assess proposals and review work in progress. I look at whether the team has identified a real need, whether the budget fits the work and how the team will measure its impact.",
        detail: "For example, a project may promise to reach teachers. A download count tells us little about classroom use. I would ask how the team plans to find out which lessons teachers tried and what they changed. I only take on reviews where I have no conflict of interest.",
        links: [["Media literacy projects", "/projects/#media-literacy"], ["Teaching and mentoring", "/projects/#mentoring"], ["Discuss a review", "/contact/"]],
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
    description: "Ilia Klishin on public trust, AI search and journalism. Essays for Carnegie Politika, the Kennan Institute and CEPA, with proposals for visiting fellowships.",
    intro: "A search engine used to send readers to a story. An AI assistant can read it for them and leave the source out of the answer. I write about who gets to shape that answer, whose reporting survives and why people trust one account over another.",
    sections: [
      {
        id: "ai",
        heading: "When do ten sources amount to one?",
        text: "A chatbot can cite several websites that all repeat a single planted story. In Carnegie Politika, I looked at how Russian influence networks exploit gaps in online coverage. The question for researchers is how far a claim travels before its origins become invisible.",
        detail: "For a visiting fellowship, I’d like to compare answers to the same news questions in different languages. I would trace each citation back to its first report and count how often apparently independent sources share a single origin.",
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
    label: "Teaching",
    title: "Guest lectures and workshops",
    description: "Invite Ilia Klishin to give a guest lecture on AI search and verification, lead a seminar on journalism in exile or run a workshop on launching a publication.",
    intro: "I teach with material students can check for themselves: a chatbot’s citations, an archived news report, a draft front page. I’ve taught workshops for editors and co-founded a free journalism school for teenagers in Vilnius. Several students went on to start their own publication.",
    sections: [
      {
        id: "lectures",
        heading: "Tracing a planted story",
        text: "A guest lecture on Russian propaganda and AI search. We start with an answer that looks well sourced and work backwards through its citations. Where did the claim first appear? Which outlets checked it independently? What can we still verify?",
        detail: "By the end, students have a source map they can use to distinguish independent reporting from repetition.",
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
        links: [["My workshops and mentoring with 7×7 (in Russian)", mentoring], ["My account of the Vilnius school", "https://www.linkedin.com/feed/update/urn:li:activity:7518583736146493440/"], ["Examples of launches", "/projects/"]],
      },
    ],
    invitation: "Tell me who will be in the room, the date and how much time we have.",
    action: "Send an invitation",
  }],
]);
