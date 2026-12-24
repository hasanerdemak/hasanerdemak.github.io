import { useEffect, useRef, type ReactNode } from 'react'
import { Choice, Slider } from './controls'
import { jobs, links, others, projects, role, tools, type Project } from './content'
import { HallContext, linkTo, stopOf, stops, useHall, useStage, type Route } from './useHall'

function TrimDesk() {
  const { values, send } = useStage()
  const trimmed = values.trimmed === 1
  return (
    <>
      <p className="readout" aria-live="polite">
        <strong>{trimmed ? '$0.54' : '$3.20'}</strong>
        <span>{trimmed ? 'for the next message, after /trim' : 'for the next message in a 400k token session'}</span>
      </p>
      <button type="button" className="go" onClick={() => send('trim', trimmed ? 0 : 1)}>
        {trimmed ? 'Bring the tool output back' : 'Run /trim'}
      </button>
    </>
  )
}

const freyaSteps = [
  'It starts with a folder of the bank’s documents and the address of its services.',
  'A model turns them into a design: the conversation, the tools it may call and every way a call can end.',
  'Code and a second model review the design against the documents. One repair is allowed.',
  'The compiled agent goes live on the phone platform and takes a test call.',
]

function FreyaDesk() {
  const { values } = useStage()
  return (
    <>
      <Choice name="freya" label="Pipeline step" options={['Read', 'Design', 'Check', 'Publish']} />
      <p className="note">{freyaSteps[Number(values.freya ?? 3)]}</p>
    </>
  )
}

const mapNotes = [
  'Yearly demand at 769 cities and districts, estimated from population.',
  '154 places were on the table as warehouse sites.',
  'The cheapest plan opens 27 of them: 11 in cities, 16 in districts.',
]

function MapDesk() {
  const { values } = useStage()
  return (
    <>
      <Choice name="turkey" label="Map layer" options={['Demand', 'Candidates', 'Chosen']} />
      <p className="note">{values.place ? <strong>{values.place}</strong> : mapNotes[Number(values.turkey ?? 2)]}</p>
    </>
  )
}

function SeaDesk() {
  const { values } = useStage()
  return (
    <>
      <Slider name="rudder" label="Rudder" min={-1} max={1} initial={0} />
      <Slider name="sea" label="Sea state" min={0} max={1} initial={0.45} />
      <p className="readout">
        <strong>{values.heading ?? '061'}°</strong>
        <span>heading</span>
      </p>
    </>
  )
}

function BowlingDesk() {
  const { values, send } = useStage()
  const pins = Number(values.pins ?? -1)
  return (
    <>
      <Slider name="aim" label="Aim" min={-1} max={1} initial={0} />
      <div className="row">
        <button type="button" className="go" disabled={values.rolling === 1} onClick={() => send('bowl', 1)}>
          Bowl
        </button>
        <p className="score" aria-live="polite">
          {pins === 10 ? 'Strike!' : pins >= 0 ? `${pins} of 10 pins` : ''}
        </p>
      </div>
    </>
  )
}

const desks: Record<string, () => ReactNode> = { trim: TrimDesk, freya: FreyaDesk, logistics: MapDesk, marsim: SeaDesk, metafuar: BowlingDesk }

interface Shown {
  on: boolean
  live: boolean
}

function Item({ project: p, at, view, live }: { project: Project; at: number; view: Route['view'] | null; live: boolean }) {
  const Desk = desks[p.id]
  const next = (at + 1) % projects.length
  return (
    <article>
      <section className="foot" id={`work/${p.id}`} data-on={view === 'work'} inert={live && view !== 'work'} aria-label={p.name}>
        <h2 tabIndex={-1}>{p.name}</h2>
        <p>{p.line}</p>
        <a className="go open" href={linkTo({ view: 'project', at })}>
          Try the model
        </a>
      </section>
      <section className="side" id={`project/${p.id}`} data-on={view === 'project'} inert={live && view !== 'project'} aria-label={`${p.name}, details`}>
        <div className="sheet">
          <h2 tabIndex={-1} className="again">
            {p.name}
          </h2>
          <p className="again">{p.line}</p>
          <p>{p.text}</p>
          {view === 'project' && (
            <div className="desk">
              <Desk />
            </div>
          )}
          <dl className="facts">
            {p.facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {p.sources.length > 0 && (
            <p className="row">
              {p.sources.map(([href, text]) => (
                <a key={href} href={href}>
                  {text}
                </a>
              ))}
            </p>
          )}
          <p className="row onward">
            <a href={linkTo({ view: 'work', at })}>Back to the hall</a>
            <a href={linkTo({ view: 'project', at: next })}>Next: {projects[next].name}</a>
          </p>
        </div>
      </section>
    </article>
  )
}

function Contact({ on, live }: Shown) {
  const { values } = useStage()
  const best = Number(values.best ?? 0)
  return (
    <section className="side" id="contact" data-on={on} inert={live && !on} aria-labelledby="contact-title">
      <div className="sheet">
        <h2 id="contact-title" tabIndex={-1}>
          Write to me
        </h2>
        <ul className="contact">
          <li>
            <a href={`mailto:${links.email}`}>{links.email}</a>
          </li>
          <li>
            <a href={links.linkedin}>LinkedIn</a>
          </li>
          <li>
            <a href={links.github}>GitHub</a>
          </li>
        </ul>
        <p className="desk-only">I started the table tennis club at my university, so the last model is a table. Move your pointer or finger to play.</p>
        <p className="readout desk-only">
          <strong>{Number(values.streak ?? 0)}</strong>
          <span>{best > 0 ? `returns in a row, best ${best}` : 'returns in a row'}</span>
        </p>
      </div>
    </section>
  )
}

function About({ on, live }: Shown) {
  return (
    <section className="side about" id="about" data-on={on} inert={live && !on} aria-labelledby="about-title">
      <div className="sheet">
        <div className="first">
          <h2 id="about-title" tabIndex={-1}>
            About me
          </h2>
          <p>
            I’m an engineering manager and lead software engineer at Solarity AI. I use C#/.NET and Node.js on the backend, and TypeScript with React or React Native on the front.
          </p>
          <p>Before that I co-led a team of nine at Siren, planning the work, reviewing code and mentoring junior developers.</p>
          <p className="desk-only when">Scroll for work history, more projects and tools.</p>
        </div>

        <h3>Work</h3>
        <ol className="list">
          {[...jobs].reverse().map((job) => (
            <li key={job.company}>
              <h4>{job.company}</h4>
              <p className="when">{job.period}</p>
              <p>{job.role}</p>
              {job.text && <p className="what">{job.text}</p>}
            </li>
          ))}
        </ol>
        <p>Computer engineering at TOBB ETU, 2018 to 2023.</p>

        <h3>More projects</h3>
        <ul className="list">
          {others.map((o) => (
            <li key={o.name}>
              <h4>
                <a href={o.href}>{o.name}</a>
              </h4>
              <p>{o.text}</p>
              <p className="when">{o.stack}</p>
            </li>
          ))}
        </ul>

        <h3>Tools I use</h3>
        <dl className="tools">
          {tools.map(([name, list]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{list}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

const stopName = ({ view, at }: Route) => (view === 'home' ? 'Hello' : view === 'contact' ? 'Contact' : projects[at].name)

export function App() {
  const { canvas, route, step, enter, live, api } = useHall()
  const { view, at } = route
  const load = Number(api.values.load ?? 0)
  const inside = view !== 'gate'
  const stop = stopOf(route)
  const place = `${view} ${at}`
  const browsing = view === 'home' || view === 'work' || view === 'contact'
  const before = useRef(place)
  useEffect(() => {
    const moved = before.current !== place && inside
    before.current = place
    // The previous and next buttons keep the focus, so they can be pressed again.
    if (!moved || (browsing && document.activeElement?.matches('.stops button'))) return
    // The new part cannot take focus until it is visible, which takes a few frames.
    let tries = 0
    const id = setInterval(() => {
      const title = document.querySelector<HTMLElement>(`[data-on='true'] :is(h1, h2)[tabindex]`)
      title?.focus({ preventScroll: true })
      if (document.activeElement === title || ++tries > 12) clearInterval(id)
    }, 60)
    return () => clearInterval(id)
  }, [place, inside, browsing])

  return (
    <HallContext value={api}>
      <a className="skip" href="#about">
        Skip to work history
      </a>
      <canvas ref={canvas} className="stage" aria-hidden="true" />

      <header data-on={inside} inert={live && !inside}>
        <a href="#home" className="name">
          Hasan Erdem Ak
        </a>
        <nav aria-label="Main">
          <a href={linkTo({ view: 'work', at })} aria-current={view === 'work' || view === 'project' || undefined}>
            Projects
          </a>
          <a href="#about" aria-current={view === 'about' || undefined}>
            About
          </a>
          <a href="#contact" aria-current={view === 'contact' || undefined}>
            Contact
          </a>
        </nav>
      </header>

      <div className="gate" data-on={!inside} inert={live && inside}>
        <p>
          <strong>Hasan Erdem Ak</strong>
          {role}
        </p>
        {/* A click without a pointer comes from a keyboard or a screen reader and goes straight in. */}
        <button type="button" onClick={(e) => e.detail === 0 && enter()} disabled={load < 100}>
          <span>{load < 100 ? `Loading ${load}%` : 'Hold to pour the light'}</span>
          <small>{load < 100 ? '\u00a0' : 'or hold the space bar'}</small>
          <i aria-hidden="true" />
        </button>
        <a href="#about">Skip to about me</a>
      </div>

      <main>
        <section className="foot home" id="home" data-on={view === 'home'} inert={live && view !== 'home'}>
          <h1 tabIndex={-1}>Hasan Erdem Ak</h1>
          <p>{role}. I build web apps, mobile apps and SaaS products, some for people and some for AI agents.</p>
        </section>
        {projects.map((p, i) => (
          <Item key={p.id} project={p} at={i} live={live} view={i === at ? view : null} />
        ))}
        <About on={view === 'about'} live={live} />
        <Contact on={view === 'contact'} live={live} />
      </main>

      <nav className="stops" aria-label="Stops in the hall" data-on={browsing} inert={live && !browsing}>
        <button type="button" aria-label="Previous stop" onClick={() => step(-1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M15 4 7 12l8 8" />
          </svg>
        </button>
        <ol>
          {stops.map((s, i) => (
            <li key={linkTo(s)}>
              <a href={linkTo(s)} aria-current={i === stop || undefined}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 1.5C12 1.5 4.5 10.3 4.5 15.2a7.5 7.3 0 0 0 15 0C19.5 10.3 12 1.5 12 1.5z" />
                </svg>
                <span>{stopName(s)}</span>
              </a>
            </li>
          ))}
        </ol>
        <button type="button" aria-label="Next stop" onClick={() => step(1)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m9 4 8 8-8 8" />
          </svg>
        </button>
      </nav>
    </HallContext>
  )
}
