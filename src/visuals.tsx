import { use } from 'react'
import { LangContext, same, useText, type Text } from './lang'

const costs: [Text, number][] = [
  [{ en: 'Do nothing', tr: 'Olduğu gibi' }, 3.2],
  [same('/compact'), 2.32],
  [{ en: 'Idle compaction', tr: 'Boşta sıkıştırma' }, 0.8],
  [same('/trim'), 0.54],
]

function Trim() {
  const t = useText()
  const dollars = new Intl.NumberFormat(use(LangContext), { style: 'currency', currency: 'USD' })
  return (
    <figure className="drawing costs">
      <figcaption>{t({ en: 'First message after a break, 400k token session', tr: 'Aradan sonraki ilk mesaj, 400 bin token’lık oturum' })}</figcaption>
      <dl>
        {costs.map(([name, cost]) => (
          <div key={name.en}>
            <dt>{t(name)}</dt>
            <dd>
              <i style={{ width: `${(cost / costs[0][1]) * 100}%` }} />
              <span>{dollars.format(cost)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </figure>
  )
}

const steps: [Text, string][] = [
  [{ en: 'Documents', tr: 'Belgeler' }, 'M-13-18h18l8 8v28h-26zM5-18v8h8M-7-2h14M-7 6h14'],
  [{ en: 'Design', tr: 'Tasarım' }, 'M-16-14h12v10h-12zM4 4h12v10h-12zM-10-4v13h14'],
  [{ en: 'Checks', tr: 'Kontroller' }, 'M0-18l16 6v10c0 10-7 16-16 20c-9-4-16-10-16-20v-10zM-7 0l5 5l9-10'],
  [{ en: 'Phone agent', tr: 'Telefon agent’ı' }, 'M-12-17l8 2l2 9l-5 4a22 22 0 0 0 9 9l4-5l9 2l2 8c0 3-2 5-5 5a27 27 0 0 1-29-29c0-3 2-5 5-5z'],
]

function Freya() {
  const t = useText()
  return (
    <svg
      className="drawing"
      viewBox="0 0 640 360"
      role="img"
      aria-label={t({
        en: 'Documents go through design and checks and become a phone agent',
        tr: 'Belgeler tasarım ve kontrol adımlarından geçip bir telefon agent’ına dönüşüyor',
      })}
    >
      <path className="flow" d="M92 170H548" />
      {steps.map(([name, icon], i) => (
        <g key={name.en} transform={`translate(${92 + i * 152} 170)`}>
          <circle r="46" />
          <path d={icon} />
          <text y="82">{t(name)}</text>
        </g>
      ))}
    </svg>
  )
}

const program = `sum:
  lw    t0, 0(a0)
  add   t1, t1, t0
  addi  a0, a0, 4
  addi  a1, a1, -1
  bnez  a1, sum`

function RiscV() {
  const t = useText()
  return (
    <pre
      className="drawing program"
      role="img"
      aria-label={t({ en: 'A short RISC-V loop that adds up an array', tr: 'Bir dizinin elemanlarını toplayan kısa bir RISC-V döngüsü' })}
    >
      {program.split('\n').map((line) => (
        <code key={line}>{line}</code>
      ))}
    </pre>
  )
}

export const visuals = { trim: Trim, freya: Freya, riscv: RiscV }
