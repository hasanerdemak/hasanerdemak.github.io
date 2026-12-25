import { useEffect, useState } from 'react'
import { Card } from './Card'
import { Contact } from './Contact'
import { icons, jobs, links, products, projects, role, services, stats, tools } from './content'
import { useReveal } from './useReveal'

const menu = [
  ...(products.length ? [['#products', 'Products']] : []),
  ...(services.length ? [['#services', 'Services']] : []),
  ['#projects', 'Projects'],
  ['#about', 'About'],
]

function Stat({ value, unit, label }: (typeof stats)[number]) {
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
      <strong>
        {shown}
        {unit}
      </strong>
      {label}
    </li>
  )
}

function Hero() {
  return (
    <section className="hero" id="home">
      <div className="wrap hero-grid">
        <div className="hello">
          <h1>
            <span>Hi, I’m Hasan. I build</span> <strong>web, mobile and SaaS products.</strong>
          </h1>
          <p>{role}. Some of what I build is for people, some for AI agents.</p>
          <p className="row">
            <a className="go" href="#contact">
              Contact me
            </a>
            <a className="go quiet" href="#projects">
              See my work
            </a>
          </p>
        </div>
        <div className="orb">
          <div className="orb-clip">
            <img src="/images/portrait.webp" alt="Hasan Erdem Ak" width={531} height={434} />
          </div>
          <ul className="stats">
            {stats.map((s) => (
              <Stat key={s.label} {...s} />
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
  return (
    <section className="employers wrap" data-reveal aria-labelledby="employers-title">
      <h2 id="employers-title">Where I’ve worked</h2>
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
  return (
    <section id="about" className="wrap">
      <h2 data-reveal>About me</h2>
      <div className="bento">
        <div className="panel me" data-reveal>
          <h3>Hasan Erdem Ak</h3>
          <p>
            I’m an engineering manager and lead software engineer at Solarity AI. I use C#/.NET and Node.js on the backend, and TypeScript with React or React Native on the
            front.
          </p>
          <p>Before that I co-led a team of nine at Siren, planning the work, reviewing code and mentoring junior developers.</p>
          <p>Computer engineering at TOBB ETU, 2018 to 2023.</p>
          <p className="row">
            <a href={links.linkedin}>LinkedIn</a>
            <a href={links.github}>GitHub</a>
            <a href={links.cv}>CV (PDF)</a>
          </p>
        </div>
        <div className="panel stack" data-reveal>
          <h3>Tools I use</h3>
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
              <div key={name}>
                <dt>{name}</dt>
                <dd>{list}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="panel jobs" data-reveal>
          <h3>Experience</h3>
          <ol>
            {[...jobs].reverse().map((job) => (
              <li key={job.company}>
                <h4>
                  {job.company}
                  {job.present && <span className="now">Present</span>}
                </h4>
                <p className="when">{job.period}</p>
                <div>
                  <p>{job.role}</p>
                  {job.text && <p className="what">{job.text}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

export function App() {
  useReveal()
  return (
    <>
      <header>
        <a className="name" href="#home">
          Hasan Erdem Ak
        </a>
        <nav aria-label="Main">
          {menu.map(([href, name]) => (
            <a key={href} href={href}>
              {name}
            </a>
          ))}
        </nav>
        <a className="go" href="#contact">
          Contact me
        </a>
      </header>
      <main>
        <Hero />
        <Employers />
        {products.length > 0 && (
          <section id="products" className="wrap">
            <h2 data-reveal>Products</h2>
            <div className="cards">
              {products.map((p) => (
                <Card key={p.id} project={p} price={p.price} />
              ))}
            </div>
          </section>
        )}
        {services.length > 0 && (
          <section id="services" className="wrap">
            <h2 data-reveal>Services</h2>
            <ul className="services">
              {services.map((s) => (
                <li key={s.name} className="panel" data-reveal>
                  <h3>{s.name}</h3>
                  <p>{s.text}</p>
                  {s.price && <p className="price">{s.price}</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
        <section id="projects" className="wrap">
          <h2 data-reveal>Projects</h2>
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
            <a href="#home">Back to top</a>
          </p>
        </div>
      </footer>
    </>
  )
}
