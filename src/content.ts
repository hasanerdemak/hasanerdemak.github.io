import type { SceneId } from './engine/types'

export const links = {
  github: 'https://github.com/hasanerdemak',
  linkedin: 'https://www.linkedin.com/in/hasan-erdem-ak/',
  email: 'hasanerdemak@gmail.com',
}

export const role = 'Engineering manager and lead software engineer in Ankara'

export interface Project {
  id: string
  scene: SceneId
  name: string
  tags: string[]
  /** One line that says what it does. */
  line: string
  text: string
  facts: [string, string][]
  sources: [string, string][]
}

export const projects: Project[] = [
  {
    id: 'trim',
    scene: 'trim',
    name: 'trim',
    tags: ['Plugin', 'Claude Code'],
    line: 'Reopens a long Claude Code session for a fraction of the cost.',
    text: 'When the prompt cache of a session has expired, the next message pays for the whole conversation again. trim keeps every message word for word and drops the tool output.',
    facts: [['Type', 'Claude Code plugin'], ['Part of', 'agent-toolkit']],
    sources: [['https://github.com/hasanerdemak/agent-toolkit/tree/HEAD/plugins/trim', 'Source and cost estimates']],
  },
  {
    id: 'freya',
    scene: 'freya',
    name: 'Build the Builder',
    tags: ['Hackathon', 'AI agents'],
    line: 'Reads a bank’s documents and builds its phone agent.',
    text: 'My entry for the Freya hackathon. It goes from a folder of documents to a phone agent that takes calls, with no manual step.',
    facts: [['Type', 'Hackathon entry']],
    sources: [['https://github.com/hasanerdemak/freya-build-the-builder', 'Source']],
  },
  {
    id: 'logistics',
    scene: 'turkey',
    name: 'Logistics map',
    tags: ['Optimisation', 'Linear program'],
    line: 'Finds the cheapest places for logistics centres in Turkey.',
    text: 'A linear program that weighs rent, staff and transport against each other. The map is drawn from the project’s own data.',
    facts: [['Demand', '769 cities and districts'], ['Candidates', '154 sites']],
    sources: [['https://github.com/hasanerdemak/AI-Logistics-Centers-Turkey-LP', 'Source and report']],
  },
  {
    id: 'marsim',
    scene: 'sea',
    name: 'MARSIM',
    tags: ['Simulator', 'Internship'],
    line: 'A ship’s bridge simulator for training crews, and Turkey’s first home-grown one.',
    text: 'I built navigation and engine control panels that talked to the simulation over UDP.',
    facts: [['Where', 'SimBT, 2021'], ['Role', 'Full-stack developer intern'], ['Made with', 'C#, WPF']],
    sources: [],
  },
  {
    id: 'metafuar',
    scene: 'bowling',
    name: 'MetaFuar',
    tags: ['VR', 'Unity'],
    line: 'A fairground in VR where visitors meet and talk.',
    text: 'It has voice chat, product stands, a race track and a bowling alley.',
    facts: [['Type', 'Graduation project'], ['Team', 'Five people'], ['Made with', 'Unity']],
    sources: [['https://github.com/TOBB-ETU-Seniors/MetaFuar', 'Source'], ['https://www.youtube.com/watch?v=HPDZl7QPJkE', 'Watch the video']],
  },
]

export interface Job {
  company: string
  role: string
  period: string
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
    period: 'December 2024 to now, freelance',
    text: 'Reviewing and rewriting the code that AI models are trained on, in Next.js, React and TypeScript.',
  },
  {
    company: 'Solarity AI',
    role: 'Engineering manager and lead software engineer',
    period: 'December 2025 to now, part-time',
    text: '',
  },
]

export const others = [
  {
    name: 'FreeRun',
    text: 'First-person parkour game with wall running, rope swinging and shooting. I built the weapons, the menus and the medium level. Team of three.',
    stack: 'Unity, C#',
    href: 'https://github.com/hasanerdemak/FreeRunGame',
  },
  {
    name: 'Turkish lyrics classifier',
    text: "Predicts a song’s genre from its lyrics alone, with 0.77 accuracy. Built by two of us, corpus included.",
    stack: 'Python, Bi-LSTM, Random Forest',
    href: 'https://github.com/hasanerdemak/NLP-Music-Genre-Classification',
  },
  {
    name: 'RISC-V simulator',
    text: 'Runs RISC-V assembly, counts cycles and compares two processor configurations.',
    stack: 'Java',
    href: 'https://github.com/hasanerdemak/RISC-V-Simulator',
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
