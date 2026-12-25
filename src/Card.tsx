import { useRef, useState } from 'react'
import type { Project } from './content'
import { visuals } from './visuals'

const shot = (id: string, n: number, width: 640 | 1280) => `/images/projects/${id}-${n}-${width}.webp`

export function Card({ project: p, price }: { project: Project; price?: string }) {
  const [at, setAt] = useState(1)
  const dialog = useRef<HTMLDialogElement>(null)
  const shots = p.shots ?? 0
  const Visual = p.visual && visuals[p.visual]
  const alt = shots > 1 ? `${p.name}, ${at} of ${shots}` : p.name
  const step = (by: number) => setAt(((at - 1 + by + shots) % shots) + 1)

  return (
    <article className="card" id={`work/${p.id}`} data-reveal aria-labelledby={`${p.id}-name`}>
      <div className="card-body">
        {/* The card is lit by a blurred copy of its own picture. */}
        {shots > 0 && <img className="card-light" src={shot(p.id, at, 640)} alt="" loading="lazy" />}
        <div className="card-media">
          {Visual && <Visual />}
          {shots > 0 && (
            <button type="button" className="shot" aria-label={`Enlarge ${alt}`} onClick={() => dialog.current?.showModal()}>
              <img
                src={shot(p.id, at, 1280)}
                srcSet={`${shot(p.id, at, 640)} 640w, ${shot(p.id, at, 1280)} 1280w`}
                sizes="(min-width: 900px) 560px, 92vw"
                alt={alt}
                width={1280}
                height={720}
                loading="lazy"
              />
            </button>
          )}
          {shots > 1 && (
            <div className="thumbs">
              {Array.from({ length: shots }, (_, i) => (
                <button key={i} type="button" aria-label={`Show picture ${i + 1} of ${shots}`} aria-pressed={at === i + 1} onClick={() => setAt(i + 1)}>
                  <img src={shot(p.id, i + 1, 640)} alt="" width={64} height={48} loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="card-text">
          <ul className="tags">
            {p.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
          <h3 id={`${p.id}-name`}>{p.name}</h3>
          {price && <p className="price">{price}</p>}
          <p className="line">{p.line}</p>
          <p>{p.text}</p>
          <dl>
            {p.facts.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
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
        </div>
      </div>
      {shots > 0 && (
        <dialog
          ref={dialog}
          className="viewer"
          aria-label={p.name}
          onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
          onKeyDown={(e) => {
            if (shots < 2) return
            if (e.key === 'ArrowLeft') step(-1)
            if (e.key === 'ArrowRight') step(1)
          }}
        >
          <img src={shot(p.id, at, 1280)} alt={alt} loading="lazy" />
          <div className="row">
            {shots > 1 && (
              <>
                <button type="button" onClick={() => step(-1)}>
                  Previous
                </button>
                <span>
                  {at} of {shots}
                </span>
                <button type="button" onClick={() => step(1)}>
                  Next
                </button>
              </>
            )}
            <button type="button" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </div>
        </dialog>
      )}
    </article>
  )
}
