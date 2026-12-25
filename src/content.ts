export const links = {
  github: 'https://github.com/hasanerdemak',
  linkedin: 'https://www.linkedin.com/in/hasan-erdem-ak/',
  email: 'hasanerdemak@gmail.com',
  cv: '/Hasan_Erdem_Ak_CV.pdf',
}

export const portrait = '/images/portrait.webp'

export const role = 'Engineering manager and lead software engineer in Ankara'

export interface Project {
  id: string
  name: string
  tags: string[]
  /** One line that says what it does. */
  line: string
  text: string
  facts: [string, string][]
  sources: [string, string][]
  /** How many screenshots tools/images/optimize.py wrote for it. */
  shots?: number
  /** Drawn in src/visuals.tsx, for projects without a screen to show. */
  visual?: 'trim' | 'freya' | 'riscv'
}

export const projects: Project[] = [
  {
    id: 'marsim',
    name: 'MARSIM',
    tags: ['Simulator', 'Internship'],
    line: 'A ship’s bridge simulator for training crews, and Turkey’s first home-grown one.',
    text: 'I built navigation and engine control panels that talked to the simulation over UDP.',
    facts: [['Where', 'SimBT, 2021'], ['Role', 'Full-stack developer intern'], ['Made with', 'C#, WPF']],
    sources: [],
    shots: 10,
  },
  {
    id: 'metafuar',
    name: 'MetaFuar',
    tags: ['VR', 'Unity'],
    line: 'A fairground in VR where visitors meet and talk.',
    text: 'It has voice chat, product stands, a race track and a bowling alley.',
    facts: [['Type', 'Graduation project'], ['Team', 'Five people'], ['Made with', 'Unity']],
    sources: [['https://github.com/TOBB-ETU-Seniors/MetaFuar', 'Source'], ['https://www.youtube.com/watch?v=HPDZl7QPJkE', 'Watch the video']],
    shots: 8,
  },
  {
    id: 'trim',
    name: 'trim',
    tags: ['Plugin', 'Claude Code'],
    line: 'Reopens a long Claude Code session for a fraction of the cost.',
    text: 'When the prompt cache of a session has expired, the next message pays for the whole conversation again. trim keeps every message word for word and drops the tool output.',
    facts: [['Type', 'Claude Code plugin'], ['Part of', 'agent-toolkit']],
    sources: [['https://github.com/hasanerdemak/agent-toolkit/tree/HEAD/plugins/trim', 'Source and cost estimates']],
    visual: 'trim',
  },
  {
    id: 'freya',
    name: 'Build the Builder',
    tags: ['Hackathon', 'AI agents'],
    line: 'Reads a bank’s documents and builds its phone agent.',
    text: 'My entry for the Freya hackathon. It goes from a folder of documents to a phone agent that takes calls, with no manual step.',
    facts: [['Type', 'Hackathon entry']],
    sources: [['https://github.com/hasanerdemak/freya-build-the-builder', 'Source']],
    visual: 'freya',
  },
  {
    id: 'smart',
    name: 'SMArt',
    tags: ['Web', 'Internal portal'],
    line: 'The portal where Securitas runs its security operations.',
    text: 'Office staff record and report their work in it, and field staff document their tasks. I worked on the back end and the front end.',
    facts: [['Where', 'Siren, 2023 to 2026'], ['Made with', 'ASP.NET Core, React, TypeScript']],
    sources: [],
    shots: 1,
  },
  {
    id: 'secfire',
    name: 'Securitas Fire Services',
    tags: ['Website'],
    line: 'The public website of the fire protection company.',
    text: 'I tightened its Content-Security-Policy, upgraded Bootstrap and jQuery, improved the interface and maintained the server.',
    facts: [['Where', 'Siren'], ['Made with', 'HTML, CSS, Bootstrap, jQuery']],
    sources: [['https://securitasitfaiye.com/index.htm', 'Visit the website']],
    shots: 1,
  },
  {
    id: 'freerun',
    name: 'FreeRun',
    tags: ['Game', 'Unity'],
    line: 'First-person parkour game with wall running, rope swinging and shooting.',
    text: 'I built the weapons, the menus and the medium level.',
    facts: [['Team', 'Three people'], ['Made with', 'Unity, C#']],
    sources: [['https://github.com/hasanerdemak/FreeRunGame', 'Source'], ['https://drive.google.com/file/d/1w6Fumg_bztKazIWO-Vp5HttaIYb8-Fnt/view', 'Download']],
    shots: 7,
  },
  {
    id: 'logistics',
    name: 'Logistics map',
    tags: ['Optimisation', 'Linear program'],
    line: 'Finds the cheapest places for logistics centres in Turkey.',
    text: 'A linear program that weighs rent, staff and transport against each other. The cheapest plan opens 27 of the 154 candidate sites.',
    facts: [['Demand', '769 cities and districts'], ['Candidates', '154 sites']],
    sources: [['https://github.com/hasanerdemak/AI-Logistics-Centers-Turkey-LP', 'Source and report']],
    shots: 3,
  },
  {
    id: 'lyrics',
    name: 'Turkish lyrics classifier',
    tags: ['Machine learning', 'NLP'],
    line: 'Predicts a song’s genre from its lyrics alone, with 0.77 accuracy.',
    text: 'Built by two of us, corpus included.',
    facts: [['Made with', 'Python, Bi-LSTM, Random Forest']],
    sources: [['https://github.com/hasanerdemak/NLP-Music-Genre-Classification', 'Source']],
    shots: 1,
  },
  {
    id: 'lega',
    name: 'LEGA',
    tags: ['Web', 'Internship'],
    line: 'A case management platform for corporate legal teams and law offices.',
    text: 'I built Angular screens on top of its Spring microservices.',
    facts: [['Where', 'Innova, 2022'], ['Made with', 'Angular, TypeScript, Spring']],
    sources: [],
    shots: 1,
  },
  {
    id: 'riscv',
    name: 'RISC-V simulator',
    tags: ['Systems', 'Java'],
    line: 'Runs RISC-V assembly and counts the cycles it takes.',
    text: 'It also compares two processor configurations on the same program.',
    facts: [['Made with', 'Java']],
    sources: [['https://github.com/hasanerdemak/RISC-V-Simulator', 'Source']],
    visual: 'riscv',
  },
]

/** The section and its menu link stay hidden while this is empty. */
export const products: (Project & { price?: string })[] = [
  {
    id: 'mediovia',
    name: 'MedioVia',
    tags: ['Web app', 'Maps'],
    line: 'Finds the fairest neighbourhood for a group to meet.',
    text: 'Two to five people enter where they start, by car or on foot. It works out every trip on the city’s real roads and suggests up to three areas that keep the longest one short. I built the back end and the front end.',
    facts: [
      ['Cities', 'Istanbul, Ankara, Izmir, Bursa, Antalya, Konya, Adana'],
      ['Access', 'Free, no account'],
      ['Made with', 'ASP.NET Core, React, TypeScript'],
    ],
    sources: [['https://mediovia.com', 'Open MedioVia']],
    shots: 3,
  },
]

/** The section and its menu link stay hidden while this is empty. */
export const services: { name: string; text: string; price?: string }[] = []

export const stats: { value: number; unit: string; label: string }[] = [
  { value: 70, unit: '+', label: 'Modules in one portal' },
  { value: 80, unit: '%', label: 'Off API response times' },
  { value: 9, unit: '', label: 'People in the team I co-led' },
  { value: 15, unit: '', label: 'Ship simulator panels' },
]

export interface Job {
  company: string
  role: string
  period: string
  /** Shown with a Present badge. */
  present?: boolean
  text: string
}

/** Oldest first. */
export const jobs: Job[] = [
  {
    company: 'SimBT',
    role: 'Full-stack developer intern',
    period: 'May to September 2021',
    text: 'Fifteen navigation and engine control panels for the MARSIM ship simulator, in C# and WPF.',
  },
  {
    company: 'Innova',
    role: 'Front-end developer intern',
    period: 'January to April 2022',
    text: 'Angular screens for LEGA, a case management platform for corporate legal teams, on top of Spring microservices.',
  },
  {
    company: 'Bumper',
    role: 'Back-end developer intern',
    period: 'September to December 2022',
    text: 'Two admin panel modules in Django, and a CSV import that checks every field before it reaches the database.',
  },
  {
    company: 'Siren IT Solutions',
    role: 'Full-stack developer and assistant team leader',
    period: 'October 2023 to February 2026',
    text: 'Worked on an internal portal for Securitas: 70+ modules in ASP.NET Core and React. Cut API response times by 80% and co-led a team of nine.',
  },
  {
    company: 'Outlier',
    role: 'Software engineer for AI training',
    period: 'Since December 2024, freelance',
    present: true,
    text: 'Reviewing and rewriting the code that AI models are trained on, in Next.js, React and TypeScript.',
  },
  {
    company: 'Solarity AI',
    role: 'Engineering manager and lead software engineer',
    period: 'Since December 2025, part-time',
    present: true,
    text: '',
  },
]

export const tools = [
  ['AI agents', 'Agent orchestration, context engineering, MCP servers, tool calling, guardrails, evals, voice agents'],
  ['AI coding tools', 'Claude Code plugins, skills and hooks, Codex, Antigravity'],
  ['Backend', 'C#, ASP.NET Core, EF Core, Node.js, Java, Spring Boot, Python'],
  ['Frontend and mobile', 'TypeScript, React, React Native, Kotlin'],
  ['Data', 'SQL Server, PostgreSQL, SQLite'],
  ['Everyday', 'Git, Azure DevOps, Postman, Swagger'],
]

export const icons = [
  ['csharp', 'C#'],
  ['dotnet', '.NET'],
  ['typescript', 'TypeScript'],
  ['react', 'React'],
  ['nodejs', 'Node.js'],
  ['python', 'Python'],
  ['java', 'Java'],
  ['spring', 'Spring'],
  ['kotlin', 'Kotlin'],
  ['postgresql', 'PostgreSQL'],
  ['unity', 'Unity'],
  ['git', 'Git'],
]
