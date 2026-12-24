import { useStage } from './useHall'

export function Choice({ name, label, options }: { name: string; label: string; options: string[] }) {
  const { values, send } = useStage()
  return (
    <div className="choice controls" role="group" aria-label={label}>
      {options.map((text, i) => (
        <button key={text} type="button" aria-pressed={values[name] === i} onClick={() => send(name, i)}>
          {text}
        </button>
      ))}
    </div>
  )
}

export function Slider({ name, label, min, max, initial }: { name: string; label: string; min: number; max: number; initial: number }) {
  const { send } = useStage()
  return (
    <label className="slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={0.01} defaultValue={initial} onChange={(e) => send(name, Number(e.target.value))} />
    </label>
  )
}

export function Source({ href, children }: { href: string; children: string }) {
  return (
    <a className="source" href={href}>
      {children}
    </a>
  )
}
