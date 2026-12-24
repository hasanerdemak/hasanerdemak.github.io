import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { projects } from './content'
import type { Stage } from './engine/stage'
import type { SceneId, View } from './engine/types'

type Values = Record<string, string | number>

export interface Route {
  view: View
  at: number
}

export interface HallApi {
  values: Values
  send(key: string, value: number): void
}

export const HallContext = createContext<HallApi>({ values: {}, send: () => {} })
export const useStage = () => useContext(HallContext)

/** What the wheel, the arrows and a swipe go through. */
export const stops: Route[] = [{ view: 'home', at: 0 }, ...projects.map((_, at) => ({ view: 'work' as const, at })), { view: 'contact', at: 0 }]
export const stopOf = ({ view, at }: Route) => stops.findIndex((s) => s.view === view && (view !== 'work' || s.at === at))

const parse = (hash: string, at = 0): Route => {
  const [view, id] = hash.slice(1).split('/')
  if (view === 'home' || view === 'about' || view === 'contact') return { view, at }
  const found = projects.findIndex((p) => p.id === id)
  if (view === 'project' && found >= 0) return { view, at: found }
  if (view === 'work') return { view, at: Math.max(0, found) }
  return { view: 'gate', at: 0 }
}
const scenes = { gate: 'bowl', home: 'name', about: 'portrait', contact: 'rally' } as const
const sceneOf = ({ view, at }: Route): SceneId => (view === 'work' || view === 'project' ? projects[at].scene : scenes[view])
export const linkTo = ({ view, at }: Route) => (view === 'work' || view === 'project' ? `#${view}/${projects[at].id}` : view === 'gate' ? '#' : `#${view}`)

/** Runs the 3D stage and the way through the hall. */
export function useHall() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stage = useRef<Stage | null>(null)
  const [values, setValues] = useState<Values>({})
  const [route, setRoute] = useState<Route>({ view: 'gate', at: 0 })
  /** False on the server, without WebGL and until the page runs: everything is then one plain document. */
  const [live, setLive] = useState(false)
  const now = useRef(route)

  const go = useCallback((next: Route, quiet = false) => {
    history[quiet ? 'replaceState' : 'pushState'](null, '', linkTo(next))
    now.current = next
    setRoute(next)
  }, [])
  const step = useCallback((by: number) => go(stops[(stopOf(now.current) + by + stops.length) % stops.length], true), [go])
  const send = useCallback((key: string, value: number) => stage.current?.send(key, value), [])
  const enter = useCallback(() => go({ view: 'home', at: 0 }), [go])

  useEffect(() => {
    now.current = route
    document.documentElement.dataset.view = route.view
    stage.current?.show(route.view, sceneOf(route))
  }, [route])

  useEffect(() => {
    const root = document.documentElement
    const flat = () => {
      root.classList.add('flat')
      setLive(false)
    }
    const follow = () => {
      const next = parse(location.hash, now.current.at)
      now.current = next
      setRoute(next)
    }
    // The first page always starts at the gate, also when it is reloaded from inside. Links to a project or a page skip it.
    if (location.hash === '#home') history.replaceState(null, '', location.pathname + location.search)
    follow()
    addEventListener('hashchange', follow)
    addEventListener('popstate', follow)

    let gone = false
    const stop = new AbortController()
    const on = <K extends keyof WindowEventMap>(type: K, act: (e: WindowEventMap[K]) => void, passive = true) => addEventListener(type, act, { signal: stop.signal, passive })

    void import('./engine/stage')
      .then(({ Stage, supported }) => {
        if (gone || !canvas.current) return
        if (!supported()) return flat()
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
        const listen = (key: string, value: string | number) => {
          if (key === 'hold') return root.style.setProperty('--hold', String(value))
          if (key === 'entered') return enter()
          if (key === 'stood') return root.toggleAttribute('data-stood', value === 1)
          setValues((v) => (v[key] === value ? v : { ...v, [key]: value }))
        }
        const s = new Stage(canvas.current, now.current.view, sceneOf(now.current), listen, reduced)
        stage.current = s
        setLive(true)
        root.classList.add('ready')
        if (import.meta.env.DEV) Object.assign(window, { stage: s })

        const control = (t: EventTarget | null) => t instanceof Element && !!t.closest('a, button, input, label')
        const at = (view: View) => now.current.view === view
        /** Nothing reacts while the hall is still being built, the release of the long press included. */
        const browsing = () => stopOf(now.current) >= 0 && root.hasAttribute('data-stood')
        on('pointermove', (e) => s.move(e.clientX, e.clientY))
        on('click', (e) => {
          if (control(e.target)) return
          s.move(e.clientX, e.clientY)
          s.tap()
          const [dx, dy] = [e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.45]
          if (at('work') && browsing() && Math.abs(dx) < 0.3 && Math.abs(dy) < 0.24) go({ ...now.current, view: 'project' })
        })
        on('pointerdown', (e) => at('gate') && e.button === 0 && !(e.target as Element).closest('a') && s.hold(true))
        for (const type of ['pointerup', 'pointercancel', 'blur'] as const) on(type, () => s.hold(false))
        on('contextmenu', (e) => at('gate') && e.preventDefault(), false)
        on(
          'keydown',
          (e) => {
            if (at('gate')) {
              if (e.key === ' ') {
                e.preventDefault()
                s.hold(true)
              }
              return
            }
            if (e.key === 'Escape' && at('project')) return go({ ...now.current, view: 'work' })
            if ((e.target as Element).closest?.('input')) return
            const by = ['ArrowRight', 'ArrowDown'].includes(e.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 0
            if (by && browsing()) {
              e.preventDefault()
              step(by)
            }
          },
          false,
        )
        on('keyup', (e) => e.key === ' ' && s.hold(false))

        let rolled = 0
        let last = 0
        on('wheel', (e) => {
          if (!browsing() || e.timeStamp - last < 750) return
          rolled += e.deltaY + e.deltaX
          if (Math.abs(rolled) < 40) return
          step(Math.sign(rolled))
          rolled = 0
          last = e.timeStamp
        })
        let touch: Touch | null = null
        on('touchstart', (e) => (touch = e.touches[0]))
        on('touchend', (e) => {
          // On the contact page a finger moves the bat.
          if (!touch || !browsing() || at('contact')) return
          const [dx, dy] = [e.changedTouches[0].clientX - touch.clientX, e.changedTouches[0].clientY - touch.clientY]
          if (Math.max(Math.abs(dx), Math.abs(dy)) > 60) step(Math.abs(dx) > Math.abs(dy) ? -Math.sign(dx) : -Math.sign(dy))
          touch = null
        })
        const resize = new ResizeObserver(() => s.resize())
        resize.observe(canvas.current)
        stop.signal.addEventListener('abort', () => {
          resize.disconnect()
          s.dispose()
        })
      })
      .catch(flat)

    return () => {
      gone = true
      removeEventListener('hashchange', follow)
      removeEventListener('popstate', follow)
      stop.abort()
      stage.current = null
    }
  }, [enter, go, step])

  return { canvas, route, go, step, enter, live, api: { values, send } }
}
