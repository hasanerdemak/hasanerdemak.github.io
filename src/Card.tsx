import { useRef, useState } from 'react'
import type { Project } from './content'
import { useText, type Text } from './lang'
import { visuals } from './visuals'

const shot = (id: string, n: number, width: 640 | 1280) => `/images/projects/${id}-${n}-${width}.webp`

export function Card({ project: p, price }: { project: Project; price?: Text }) {
  const t = useText()
  const [at, setAt] = useState(1)
  const dialog = useRef<HTMLDialogElement>(null)
  const shots = p.shots ?? 0
  const Visual = p.visual && visuals[p.visual]
  const name = t(p.name)
  const alt = shots > 1 ? t({ en: `${name}, ${at} of ${shots}`, tr: `${name}, ${at}. görsel, toplam ${shots}` }) : name
  const step = (by: number) => setAt(((at - 1 + by + shots) % shots) + 1)

  return (
    <article className="card" id={`work/${p.id}`} data-reveal aria-labelledby={`${p.id}-name`}>
      <div className="card-body">
        {/* The card is lit by a blurred copy of its own picture. */}
        {shots > 0 && <img className="card-light" src={shot(p.id, at, 640)} alt="" loading="lazy" />}
        <div className="card-media">
          {Visual && <Visual />}
          {shots > 0 && (
            <button type="button" className="shot" aria-label={t({ en: `Enlarge ${alt}`, tr: `Büyüt: ${alt}` })} onClick={() => dialog.current?.showModal()}>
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
                <button
                  key={i}
                  type="button"
                  aria-label={t({ en: `Show picture ${i + 1} of ${shots}`, tr: `${i + 1}. görseli göster, toplam ${shots}` })}
                  aria-pressed={at === i + 1}
                  onClick={() => setAt(i + 1)}
                >
                  <img src={shot(p.id, i + 1, 640)} alt="" width={64} height={48} loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="card-text">
          <ul className="tags">
            {p.tags.map((tag) => (
              <li key={tag.en}>{t(tag)}</li>
            ))}
          </ul>
          <h3 id={`${p.id}-name`}>{name}</h3>
          {price && <p className="price">{t(price)}</p>}
          <p className="line">{t(p.line)}</p>
          <p>{t(p.text)}</p>
          <dl>
            {p.facts.map(([name, value]) => (
              <div key={name.en}>
                <dt>{t(name)}</dt>
                <dd>{t(value)}</dd>
              </div>
            ))}
          </dl>
          {p.sources.length > 0 && (
            <p className="row">
              {p.sources.map(([href, text]) => (
                <a key={href} href={href}>
                  {t(text)}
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
          aria-label={name}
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
                  {t({ en: 'Previous', tr: 'Önceki' })}
                </button>
                <span>{t({ en: `${at} of ${shots}`, tr: `${at} / ${shots}` })}</span>
                <button type="button" onClick={() => step(1)}>
                  {t({ en: 'Next', tr: 'Sonraki' })}
                </button>
              </>
            )}
            <button type="button" onClick={() => dialog.current?.close()}>
              {t({ en: 'Close', tr: 'Kapat' })}
            </button>
          </div>
        </dialog>
      )}
    </article>
  )
}
