import { same, type Text } from './lang'

export const links = {
  github: 'https://github.com/hasanerdemak',
  linkedin: 'https://www.linkedin.com/in/hasan-erdem-ak/',
  email: 'hasanerdemak@gmail.com',
  cv: '/Hasan_Erdem_Ak_CV.pdf',
}

export const portrait = '/images/portrait.webp'

export const role: Text = {
  en: 'Engineering manager and lead software engineer in Ankara',
  tr: 'Ankara’da mühendislik yöneticisi ve lider yazılım mühendisiyim',
}

export interface Project {
  id: string
  name: Text
  tags: Text[]
  /** One line that says what it does. */
  line: Text
  text: Text
  facts: [Text, Text][]
  sources: [string, Text][]
  /** How many screenshots tools/images/optimize.py wrote for it. */
  shots?: number
  /** Drawn in src/visuals.tsx, for projects without a screen to show. */
  visual?: 'trim' | 'freya' | 'riscv'
}

const where: Text = { en: 'Where', tr: 'Şirket' }
const madeWith: Text = { en: 'Made with', tr: 'Teknolojiler' }
const type: Text = { en: 'Type', tr: 'Tür' }
const team: Text = { en: 'Team', tr: 'Ekip' }
const source: Text = { en: 'Source', tr: 'Kaynak kodu' }
const internship: Text = { en: 'Internship', tr: 'Staj' }

export const projects: Project[] = [
  {
    id: 'marsim',
    name: same('MARSIM'),
    tags: [{ en: 'Simulator', tr: 'Simülatör' }, internship],
    line: {
      en: 'A ship’s bridge simulator for training crews, and Turkey’s first home-grown one.',
      tr: 'Mürettebat eğitimi için bir gemi köprüüstü simülatörü ve Türkiye’nin bu alandaki ilk yerli ürünü.',
    },
    text: {
      en: 'I built navigation and engine control panels that talked to the simulation over UDP.',
      tr: 'Simülasyonla UDP üzerinden haberleşen seyir ve makine kontrol panelleri geliştirdim.',
    },
    facts: [
      [where, same('SimBT, 2021')],
      [{ en: 'Role', tr: 'Görev' }, { en: 'Full-stack developer intern', tr: 'Stajyer full-stack geliştirici' }],
      [madeWith, same('C#, WPF')],
    ],
    sources: [],
    shots: 10,
  },
  {
    id: 'metafuar',
    name: same('MetaFuar'),
    tags: [same('VR'), same('Unity')],
    line: {
      en: 'A fairground in VR where visitors meet and talk.',
      tr: 'Ziyaretçilerin buluşup konuştuğu bir VR fuar alanı.',
    },
    text: {
      en: 'It has voice chat, product stands, a race track and a bowling alley.',
      tr: 'İçinde sesli sohbet, ürün stantları, yarış pisti ve bowling salonu var.',
    },
    facts: [
      [type, { en: 'Graduation project', tr: 'Bitirme projesi' }],
      [team, { en: 'Five people', tr: 'Beş kişi' }],
      [madeWith, same('Unity')],
    ],
    sources: [
      ['https://github.com/TOBB-ETU-Seniors/MetaFuar', source],
      ['https://www.youtube.com/watch?v=HPDZl7QPJkE', { en: 'Watch the video', tr: 'Videoyu izle' }],
    ],
    shots: 8,
  },
  {
    id: 'trim',
    name: same('trim'),
    tags: [{ en: 'Plugin', tr: 'Eklenti' }, same('Claude Code')],
    line: {
      en: 'Reopens a long Claude Code session for a fraction of the cost.',
      tr: 'Uzun bir Claude Code oturumunu çok daha düşük maliyetle yeniden açar.',
    },
    text: {
      en: 'When the prompt cache of a session has expired, the next message pays for the whole conversation again. trim keeps every message word for word and drops the tool output.',
      tr: 'Bir oturumun prompt cache’inin süresi dolunca, sonraki mesajda bütün konuşmanın ücreti yeniden ödenir. trim her mesajı kelimesi kelimesine korur, tool çıktılarını atar.',
    },
    facts: [
      [type, { en: 'Claude Code plugin', tr: 'Claude Code eklentisi' }],
      [{ en: 'Part of', tr: 'Repo' }, same('agent-toolkit')],
    ],
    sources: [['https://github.com/hasanerdemak/agent-toolkit/tree/HEAD/plugins/trim', { en: 'Source and cost estimates', tr: 'Kaynak kodu ve maliyet tahminleri' }]],
    visual: 'trim',
  },
  {
    id: 'freya',
    name: same('Build the Builder'),
    tags: [same('Hackathon'), { en: 'AI agents', tr: 'AI agent’lar' }],
    line: {
      en: 'Reads a bank’s documents and builds its phone agent.',
      tr: 'Bir bankanın belgelerini okuyup telefon agent’ını oluşturur.',
    },
    text: {
      en: 'My entry for the Freya hackathon. It goes from a folder of documents to a phone agent that takes calls, with no manual step.',
      tr: 'Freya hackathon’una bu projeyle katıldım. Bir klasör dolusu belgeyle başlar, çağrılara cevap veren bir telefon agent’ıyla biter. Arada elle yapılan bir adım yok.',
    },
    facts: [[type, { en: 'Hackathon entry', tr: 'Hackathon projesi' }]],
    sources: [['https://github.com/hasanerdemak/freya-build-the-builder', source]],
    visual: 'freya',
  },
  {
    id: 'smart',
    name: same('SMArt'),
    tags: [same('Web'), { en: 'Internal portal', tr: 'Kurum içi portal' }],
    line: {
      en: 'The portal where Securitas runs its security operations.',
      tr: 'Securitas’ın güvenlik operasyonlarını yürüttüğü portal.',
    },
    text: {
      en: 'Office staff record and report their work in it, and field staff document their tasks. I worked on the back end and the front end.',
      tr: 'Ofis çalışanları işlerini burada kaydedip raporlar, saha çalışanları da görevlerini belgeler. Hem backend hem frontend tarafında çalıştım.',
    },
    facts: [
      [where, { en: 'Siren, 2023 to 2026', tr: 'Siren, 2023-2026' }],
      [madeWith, same('ASP.NET Core, React, TypeScript')],
    ],
    sources: [],
    shots: 1,
  },
  {
    id: 'secfire',
    name: same('Securitas Fire Services'),
    tags: [{ en: 'Website', tr: 'Web sitesi' }],
    line: {
      en: 'The public website of the fire protection company.',
      tr: 'Yangından korunma şirketinin herkese açık web sitesi.',
    },
    text: {
      en: 'I tightened its Content-Security-Policy, upgraded Bootstrap and jQuery, improved the interface and maintained the server.',
      tr: 'Content-Security-Policy kurallarını sıkılaştırdım, Bootstrap ve jQuery sürümlerini yükselttim, arayüzü iyileştirdim ve sunucunun bakımını yaptım.',
    },
    facts: [
      [where, same('Siren')],
      [madeWith, same('HTML, CSS, Bootstrap, jQuery')],
    ],
    sources: [['https://securitasitfaiye.com/index.htm', { en: 'Visit the website', tr: 'Siteye git' }]],
    shots: 1,
  },
  {
    id: 'freerun',
    name: same('FreeRun'),
    tags: [{ en: 'Game', tr: 'Oyun' }, same('Unity')],
    line: {
      en: 'First-person parkour game with wall running, rope swinging and shooting.',
      tr: 'Duvarda koştuğunuz, iple sallandığınız ve ateş ettiğiniz birinci şahıs parkur oyunu.',
    },
    text: {
      en: 'I built the weapons, the menus and the medium level.',
      tr: 'Silahları, menüleri ve orta zorluktaki bölümü ben yaptım.',
    },
    facts: [
      [team, { en: 'Three people', tr: 'Üç kişi' }],
      [madeWith, same('Unity, C#')],
    ],
    sources: [
      ['https://github.com/hasanerdemak/FreeRunGame', source],
      ['https://drive.google.com/file/d/1w6Fumg_bztKazIWO-Vp5HttaIYb8-Fnt/view', { en: 'Download', tr: 'İndir' }],
    ],
    shots: 7,
  },
  {
    id: 'logistics',
    name: { en: 'Logistics map', tr: 'Lojistik Merkezi Yer Seçimi' },
    tags: [{ en: 'Optimisation', tr: 'Optimizasyon' }, { en: 'Linear program', tr: 'Doğrusal program' }],
    line: {
      en: 'Finds the cheapest places for logistics centres in Turkey.',
      tr: 'Türkiye’de lojistik merkezi açmak için en ucuz yerleri bulur.',
    },
    text: {
      en: 'A linear program that weighs rent, staff and transport against each other. The cheapest plan opens 27 of the 154 candidate sites.',
      tr: 'Kira, personel ve taşıma maliyetlerini birbirine karşı tartan bir doğrusal program. En ucuz plan, 154 aday noktanın 27’sinde merkez açıyor.',
    },
    facts: [
      [{ en: 'Demand', tr: 'Talep' }, { en: '769 cities and districts', tr: '769 il ve ilçe' }],
      [{ en: 'Candidates', tr: 'Adaylar' }, { en: '154 sites', tr: '154 nokta' }],
    ],
    sources: [['https://github.com/hasanerdemak/AI-Logistics-Centers-Turkey-LP', { en: 'Source and report', tr: 'Kaynak kodu ve rapor' }]],
    shots: 3,
  },
  {
    id: 'lyrics',
    name: { en: 'Turkish lyrics classifier', tr: 'Türkçe Şarkı Sözü Sınıflandırıcı' },
    tags: [{ en: 'Machine learning', tr: 'Makine öğrenmesi' }, same('NLP')],
    line: {
      en: 'Predicts a song’s genre from its lyrics alone, with 0.77 accuracy.',
      tr: 'Bir şarkının türünü yalnızca sözlerine bakarak 0,77 doğrulukla tahmin eder.',
    },
    text: {
      en: 'Built by two of us, corpus included.',
      tr: 'Korpusu da dahil, iki kişi hazırladık.',
    },
    facts: [[madeWith, same('Python, Bi-LSTM, Random Forest')]],
    sources: [['https://github.com/hasanerdemak/NLP-Music-Genre-Classification', source]],
    shots: 1,
  },
  {
    id: 'lega',
    name: same('LEGA'),
    tags: [same('Web'), internship],
    line: {
      en: 'A case management platform for corporate legal teams and law offices.',
      tr: 'Şirketlerin hukuk ekipleri ve hukuk büroları için dava yönetimi platformu.',
    },
    text: {
      en: 'I built Angular screens on top of its Spring microservices.',
      tr: 'Spring mikroservislerinin üzerine Angular ekranları geliştirdim.',
    },
    facts: [
      [where, same('Innova, 2022')],
      [madeWith, same('Angular, TypeScript, Spring')],
    ],
    sources: [],
    shots: 1,
  },
  {
    id: 'riscv',
    name: { en: 'RISC-V simulator', tr: 'RISC-V Simülatörü' },
    tags: [{ en: 'Systems', tr: 'Sistem' }, same('Java')],
    line: {
      en: 'Runs RISC-V assembly and counts the cycles it takes.',
      tr: 'RISC-V assembly kodunu çalıştırır ve kaç çevrim sürdüğünü sayar.',
    },
    text: {
      en: 'It also compares two processor configurations on the same program.',
      tr: 'Ayrıca aynı programı iki işlemci yapılandırmasında karşılaştırır.',
    },
    facts: [[madeWith, same('Java')]],
    sources: [['https://github.com/hasanerdemak/RISC-V-Simulator', source]],
    visual: 'riscv',
  },
]

/** The section and its menu link stay hidden while this is empty. */
export const products: (Project & { price?: Text })[] = [
  {
    id: 'mediovia',
    name: same('MedioVia'),
    tags: [{ en: 'Web app', tr: 'Web uygulaması' }, { en: 'Maps', tr: 'Harita' }],
    line: {
      en: 'Finds the fairest neighbourhood for a group to meet.',
      tr: 'Bir grubun buluşması için en adil semti bulur.',
    },
    text: {
      en: 'Two to five people enter where they start, by car or on foot. It works out every trip on the city’s real roads and suggests up to three areas that keep the longest one short. I built the back end and the front end.',
      tr: 'İki ila beş kişi, nereden yola çıkacağını ve arabayla mı yürüyerek mi geleceğini girer. MedioVia her yolculuğu şehrin gerçek yolları üzerinden hesaplar, en uzun yolculuğu kısa tutan en fazla üç bölge önerir. Backend’i de frontend’i de ben geliştirdim.',
    },
    facts: [
      [{ en: 'Cities', tr: 'Şehirler' }, { en: 'Istanbul, Ankara, Izmir, Bursa, Antalya, Konya, Adana', tr: 'İstanbul, Ankara, İzmir, Bursa, Antalya, Konya, Adana' }],
      [{ en: 'Access', tr: 'Erişim' }, { en: 'Free, no account', tr: 'Ücretsiz, hesap gerekmiyor' }],
      [madeWith, same('ASP.NET Core, React, TypeScript')],
    ],
    sources: [['https://mediovia.com', { en: 'Open MedioVia', tr: 'MedioVia’yı aç' }]],
    shots: 3,
  },
]

/** The section and its menu link stay hidden while this is empty. */
export const services: { name: Text; text: Text; price?: Text }[] = [
  {
    name: { en: 'AI integration', tr: 'Yapay zekâ entegrasyonu' },
    text: {
      en: 'I integrate AI into the software your company already uses. That could mean adding document analysis to an internal portal or making it easier to find answers in company resources.',
      tr: 'Şirketinizin kullandığı yazılımlara yapay zekâ özellikleri eklerim. Örneğin, kurum içi portalınızda belgeleri incelemeyi veya şirket kaynaklarında yanıt bulmayı kolaylaştırırım.',
    },
  },
  {
    name: { en: 'Workflow automation with AI', tr: 'Yapay zekâ ile iş akışı otomasyonu' },
    text: {
      en: 'I review your workflows with your team to find where routine work takes up time. I use AI to automate suitable steps, such as sorting incoming requests and routing them to the right team.',
      tr: 'Ekibinizle birlikte iş akışlarınızı inceleyip zaman alan rutin işleri belirlerim. Gelen talepleri sınıflandırma ve ilgili ekibe yönlendirme gibi uygun adımları yapay zekâ ile otomatikleştiririm.',
    },
  },
  {
    name: { en: 'AI agent consulting', tr: 'AI agent danışmanlığı' },
    text: {
      en: 'I help your team decide where an AI agent would be useful and choose the right tools. We work through real tasks so the team knows how to use the agent and review its output.',
      tr: 'Ekibinizin hangi işlerde AI agent kullanabileceğini belirlemesine ve uygun araçları seçmesine yardımcı olurum. Agent kullanımını ve ürettiği sonuçların nasıl kontrol edileceğini ekibinizin kendi işleri üzerinden gösteririm.',
    },
  },
  {
    name: { en: 'AI agent setup and configuration', tr: 'AI agent kurulumu ve yapılandırması' },
    text: {
      en: 'I connect agents to the tools and data they need, then configure their instructions and access permissions. If your workflow needs a custom agent, I build one.',
      tr: 'Agent’ları kullanacakları araçlara ve veri kaynaklarına bağlar, talimatlarını ve erişim yetkilerini yapılandırırım. İş akışınız gerektiriyorsa size özel bir agent geliştiririm.',
    },
  },
  {
    name: { en: 'Web and mobile development', tr: 'Web ve mobil uygulama geliştirme' },
    text: {
      en: 'I build web and mobile apps, including SaaS products. I help define the first version, then develop and launch it.',
      tr: 'Web uygulamaları, mobil uygulamalar ve SaaS ürünleri geliştiririm. İlk sürümün kapsamını birlikte belirler, ürünü geliştirip yayına alırım.',
    },
  },
  {
    name: { en: 'Improving existing software', tr: 'Mevcut yazılımı iyileştirme' },
    text: {
      en: 'I add new features to your existing software, investigate performance issues and handle maintenance.',
      tr: 'Kullandığınız yazılıma yeni özellikler ekler, performans sorunlarının nedenini bulup giderir ve bakımını üstlenirim.',
    },
  },
]

export const stats: { value: number; unit?: '+' | '%'; label: Text }[] = [
  { value: 70, unit: '+', label: { en: 'Modules in one portal', tr: 'Tek portalda modül' } },
  { value: 80, unit: '%', label: { en: 'Off API response times', tr: 'Daha kısa API yanıt süresi' } },
  { value: 9, label: { en: 'People in the team I co-led', tr: 'Kişilik ekipte ortak liderlik' } },
  { value: 15, label: { en: 'Ship simulator panels', tr: 'Gemi simülatörü paneli' } },
]

export interface Job {
  company: string
  role: Text
  period: Text
  /** Shown with a Present badge. */
  present?: boolean
  text?: Text
}

/** Oldest first. */
export const jobs: Job[] = [
  {
    company: 'SimBT',
    role: { en: 'Full-stack developer intern', tr: 'Stajyer full-stack geliştirici' },
    period: { en: 'May to September 2021', tr: 'Mayıs - Eylül 2021' },
    text: {
      en: 'Fifteen navigation and engine control panels for the MARSIM ship simulator, in C# and WPF.',
      tr: 'MARSIM gemi simülatörü için C# ve WPF ile on beş seyir ve makine kontrol paneli.',
    },
  },
  {
    company: 'Innova',
    role: { en: 'Front-end developer intern', tr: 'Stajyer frontend geliştirici' },
    period: { en: 'January to April 2022', tr: 'Ocak - Nisan 2022' },
    text: {
      en: 'Angular screens for LEGA, a case management platform for corporate legal teams, on top of Spring microservices.',
      tr: 'Şirketlerin hukuk ekipleri için dava yönetimi platformu olan LEGA’da, Spring mikroservislerinin üzerine Angular ekranları.',
    },
  },
  {
    company: 'Bumper',
    role: { en: 'Back-end developer intern', tr: 'Stajyer backend geliştirici' },
    period: { en: 'September to December 2022', tr: 'Eylül - Aralık 2022' },
    text: {
      en: 'Two admin panel modules in Django, and a CSV import that checks every field before it reaches the database.',
      tr: 'Django ile iki yönetim paneli modülü ve her alanı veritabanına yazılmadan önce kontrol eden bir CSV içe aktarma özelliği.',
    },
  },
  {
    company: 'Siren IT Solutions',
    role: { en: 'Full-stack developer and assistant team leader', tr: 'Full-stack geliştirici ve takım lideri yardımcısı' },
    period: { en: 'October 2023 to February 2026', tr: 'Ekim 2023 - Şubat 2026' },
    text: {
      en: 'Worked on an internal portal for Securitas: 70+ modules in ASP.NET Core and React. Cut API response times by 80% and co-led a team of nine.',
      tr: 'Securitas’ın kurum içi portalında çalıştım: ASP.NET Core ve React ile 70’ten fazla modül. API yanıt sürelerini %80 kısalttım ve dokuz kişilik bir ekibin liderliğini paylaştım.',
    },
  },
  {
    company: 'Outlier',
    role: { en: 'Software engineer for AI training', tr: 'Yapay zekâ eğitimi için yazılım mühendisi' },
    period: { en: 'Since December 2024, freelance', tr: 'Aralık 2024’ten beri, freelance' },
    present: true,
    text: {
      en: 'Reviewing and rewriting the code that AI models are trained on, in Next.js, React and TypeScript.',
      tr: 'Yapay zekâ modellerinin eğitildiği Next.js, React ve TypeScript kodlarını inceliyor ve yeniden yazıyorum.',
    },
  },
  {
    company: 'Solarity AI',
    role: { en: 'Engineering manager and lead software engineer', tr: 'Mühendislik yöneticisi ve lider yazılım mühendisi' },
    period: { en: 'Since December 2025, part-time', tr: 'Aralık 2025’ten beri, yarı zamanlı' },
    present: true,
  },
]

export const tools: [Text, Text][] = [
  [
    { en: 'AI agents', tr: 'AI agent’lar' },
    {
      en: 'Agent orchestration, context engineering, MCP servers, tool calling, guardrails, evals, voice agents',
      tr: 'Agent orkestrasyonu, context engineering, MCP server’lar, tool calling, guardrail’ler, eval’ler, sesli agent’lar',
    },
  ],
  [
    { en: 'AI coding tools', tr: 'AI kodlama araçları' },
    { en: 'Claude Code plugins, skills and hooks, Codex, Antigravity', tr: 'Claude Code eklentileri, skill’leri ve hook’ları, Codex, Antigravity' },
  ],
  [same('Backend'), same('C#, ASP.NET Core, EF Core, Node.js, Java, Spring Boot, Python')],
  [{ en: 'Frontend and mobile', tr: 'Frontend ve mobil' }, same('TypeScript, React, React Native, Kotlin')],
  [{ en: 'Data', tr: 'Veri' }, same('SQL Server, PostgreSQL, SQLite')],
  [{ en: 'Everyday', tr: 'Günlük kullanım' }, same('Git, Azure DevOps, Postman, Swagger')],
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
