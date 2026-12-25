import { use, useEffect, useState } from 'react'
import { Card } from './Card'
import { Contact } from './Contact'
import { icons, jobs, links, portrait, products, projects, role, services, stats, tools } from './content'
import { LangContext, paths, useText, type Lang, type Text } from './lang'
import { useReveal } from './useReveal'

const headings = {
  products: { en: 'Products', tr: 'Ürünler' },
  services: { en: 'Services', tr: 'Hizmetler' },
  projects: { en: 'Projects', tr: 'Projeler' },
} satisfies Record<string, Text>

const menu: [string, Text][] = [
  ...(products.length ? [['#products', headings.products] as [string, Text]] : []),
  ...(services.length ? [['#services', headings.services] as [string, Text]] : []),
  ['#projects', headings.projects],
  ['#about', { en: 'About', tr: 'Hakkımda' }],
]

const contactMe: Text = { en: 'Contact me', tr: 'Bana yazın' }

function Stat({ value, unit, label }: Omit<(typeof stats)[number], 'label'> & { label: string }) {
  const lang = use(LangContext)
  const [shown, setShown] = useState(value)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let frame = 0
    const start = performance.now() + 700
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / 1300))
      setShown(Math.round(value * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value])
  return (
    <li>
      <strong>{lang === 'tr' && unit === '%' ? `%${shown}` : `${shown}${unit ?? ''}`}</strong>
      {label}
    </li>
  )
}

function Hero() {
  const t = useText()
  return (
    <section className="hero" id="home">
      <div className="wrap hero-grid">
        <div className="hello">
          <h1>
            <span>{t({ en: 'Hi, I’m Hasan. I build', tr: 'Merhaba, ben Hasan.' })}</span>{' '}
            <strong>{t({ en: 'web, mobile and SaaS products.', tr: 'Web, mobil ve SaaS ürünleri geliştiriyorum.' })}</strong>
          </h1>
          <p>
            {t(role)}.{' '}
            {t({ en: 'Some of what I build is for people, some for AI agents.', tr: 'Geliştirdiklerimin bir kısmı insanlar için, bir kısmı AI agent’lar için.' })}
          </p>
          <p className="row">
            <a className="go" href="#contact">
              {t(contactMe)}
            </a>
            <a className="go quiet" href="#projects">
              {t({ en: 'See my work', tr: 'Projelerime göz atın' })}
            </a>
          </p>
        </div>
        <div className="orb">
          <div className="orb-clip">
            <img src={portrait} alt="Hasan Erdem Ak" width={531} height={434} />
          </div>
          <ul className="stats">
            {stats.map((s) => (
              <Stat key={s.label.en} {...s} label={t(s.label)} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

const employers: [string, number, number][] = [
  ['siren', 282, 96],
  ['innova', 360, 80],
  ['bumper', 201, 52],
  ['simbt', 360, 76],
]

function Employers() {
  const t = useText()
  return (
    <section className="employers wrap" data-reveal aria-labelledby="employers-title">
      <h2 id="employers-title">{t({ en: 'Where I’ve worked', tr: 'Çalıştığım şirketler' })}</h2>
      <ul>
        <li>Solarity AI</li>
        <li>Outlier</li>
        {employers.map(([id, width, height]) => (
          <li key={id}>
            <img src={`/images/companies/${id}.webp`} alt={id === 'simbt' ? 'SimBT' : id[0].toUpperCase() + id.slice(1)} width={width} height={height} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function About() {
  const t = useText()
  return (
    <section id="about" className="wrap">
      <h2 data-reveal>{t({ en: 'About me', tr: 'Hakkımda' })}</h2>
      <div className="bento">
        <div className="panel me" data-reveal>
          <h3>Hasan Erdem Ak</h3>
          <p>
            {t({
              en: 'I’m an engineering manager and lead software engineer at Solarity AI. I use C#/.NET and Node.js on the backend, and TypeScript with React or React Native on the front.',
              tr: 'Solarity AI’da mühendislik yöneticisi ve lider yazılım mühendisiyim. Backend’de C#/.NET ve Node.js, frontend’de React veya React Native ile TypeScript kullanıyorum.',
            })}
          </p>
          <p>
            {t({
              en: 'Before that I co-led a team of nine at Siren, planning the work, reviewing code and mentoring junior developers.',
              tr: 'Öncesinde Siren’de dokuz kişilik bir ekibin liderliğini paylaştım. İşleri planladım, kod incelemesi yaptım ve junior geliştiricilere mentorluk ettim.',
            })}
          </p>
          <p>{t({ en: 'Computer engineering at TOBB ETU, 2018 to 2023.', tr: 'TOBB ETÜ, bilgisayar mühendisliği, 2018-2023.' })}</p>
          <p className="row">
            <a href={links.linkedin}>LinkedIn</a>
            <a href={links.github}>GitHub</a>
            <a href={links.cv}>{t({ en: 'CV (PDF)', tr: 'CV (İngilizce, PDF)' })}</a>
          </p>
        </div>
        <div className="panel stack" data-reveal>
          <h3>{t({ en: 'Tools I use', tr: 'Kullandığım araçlar' })}</h3>
          <ul className="icons">
            {icons.map(([id, name]) => (
              <li key={id}>
                <img src={`/images/tech/${id}.svg`} alt="" width={32} height={32} loading="lazy" />
                {name}
              </li>
            ))}
          </ul>
          <dl>
            {tools.map(([name, list]) => (
              <div key={name.en}>
                <dt>{t(name)}</dt>
                <dd>{t(list)}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="panel jobs" data-reveal>
          <h3>{t({ en: 'Experience', tr: 'Deneyim' })}</h3>
          <ol>
            {[...jobs].reverse().map((job) => (
              <li key={job.company}>
                <h4>
                  {job.company}
                  {job.present && <span className="now">{t({ en: 'Present', tr: 'Devam ediyor' })}</span>}
                </h4>
                <p className="when">{t(job.period)}</p>
                <div>
                  <p>{t(job.role)}</p>
                  {job.text && <p className="what">{t(job.text)}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

/** Names the other language in that language, for people who can't read this one. */
function LangSwitch() {
  const other = use(LangContext) === 'en' ? 'tr' : 'en'
  const name: Text = { en: 'EN, English', tr: 'TR, Türkçe' }
  return (
    <a className="lang" href={paths[other]} lang={other} hrefLang={other} aria-label={name[other]}>
      {other.toUpperCase()}
    </a>
  )
}

export function App({ lang }: { lang: Lang }) {
  return (
    <LangContext value={lang}>
      <Page />
    </LangContext>
  )
}

function Page() {
  const t = useText()
  useReveal()
  return (
    <>
      <header>
        <a className="name" href="#home">
          Hasan Erdem Ak
        </a>
        <nav aria-label={t({ en: 'Main', tr: 'Ana menü' })}>
          {menu.map(([href, name]) => (
            <a key={href} href={href}>
              {t(name)}
            </a>
          ))}
        </nav>
        <div className="actions">
          <LangSwitch />
          <a className="go" href="#contact">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 6h18v12H3zM3 7l9 6 9-6" />
            </svg>
            <span>{t(contactMe)}</span>
          </a>
        </div>
      </header>
      <main>
        <Hero />
        <Employers />
        {products.length > 0 && (
          <section id="products" className="wrap">
            <h2 data-reveal>{t(headings.products)}</h2>
            <div className="cards">
              {products.map((p) => (
                <Card key={p.id} project={p} price={p.price} />
              ))}
            </div>
          </section>
        )}
        {services.length > 0 && (
          <section id="services" className="wrap">
            <h2 data-reveal>{t(headings.services)}</h2>
            <ul className="services">
              {services.map((s) => (
                <li key={s.name.en} className="panel" data-reveal>
                  <h3>{t(s.name)}</h3>
                  <p>{t(s.text)}</p>
                  {s.price && <p className="price">{t(s.price)}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
        <section id="projects" className="wrap">
          <h2 data-reveal>{t(headings.projects)}</h2>
          <div className="cards">
            {projects.map((p) => (
              <Card key={p.id} project={p} />
            ))}
          </div>
        </section>
        <About />
        <Contact />
      </main>
      <footer>
        <p className="signature" aria-hidden="true">
          Hasan Erdem Ak
        </p>
        <div className="wrap">
          <p>© {new Date().getFullYear()} Hasan Erdem Ak</p>
          <p className="row">
            <a href={links.linkedin}>LinkedIn</a>
            <a href={links.github}>GitHub</a>
            <a href="#home">{t({ en: 'Back to top', tr: 'Başa dön' })}</a>
          </p>
        </div>
      </footer>
    </>
  )
}
