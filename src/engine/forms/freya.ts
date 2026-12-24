import { HI, N, type Context, type Form, type Target, type Framing } from '../types'
import { hideFrom, mixRGB, put, ramp, rand, rgb, smooth, turn, voxelise, type RGB, type Voxel } from '../util'

const PAGES = 7
const PAGE_W = HI ? 32 : 20
const PAGE_H = HI ? 42 : 26
const PAGE = 6.4 / PAGE_W

const paper = ramp(rgb('#f3d9cf'), rgb('#ffffff'))
const text = rgb('#7a1f4a')
const title = rgb('#ff6a3d', 1.3)
const wine = rgb('#5a1244')
const flash = rgb('#ffffff', 2.4)

const CELL = HI ? 0.2 : 0.32
const ball = (r: number, colour: (k: number) => RGB) =>
  voxelise([-r, -r, -r], [r, r, r], CELL, (x, y, z) => (Math.hypot(x, y, z) < r ? colour((y / r + 1) / 2) : null))
const cube = (r: number, colour: (k: number) => RGB) =>
  voxelise([-r, -r, -r], [r, r, r], CELL, (x, y, z) => (Math.abs(x) ** 5 + Math.abs(y) ** 5 + Math.abs(z) ** 5 < r ** 5 ? colour((y / r + 1) / 2) : null))

const step = ball(2.1, ramp(rgb('#7a1458'), rgb('#e0356a'), rgb('#ff8a5c')))
const tool = cube(1.15, ramp(rgb('#ffd2b8'), rgb('#ffffff')))
const end = ball(1.2, ramp(rgb('#ff8a2a'), rgb('#ffd56a', 1.3)))
type Vec = [number, number, number]
// One conversation step in the middle, its tools on the left, one end step per outcome on the right.
const nodes: { at: Vec; body: Voxel[] }[] = [
  { at: [0, 10.5, 0], body: step },
  ...[17, 12.7, 8.3, 4].map((y, i) => ({ at: [-8, y, i % 2 ? 1.8 : -1.8] as Vec, body: tool })),
  ...[15.6, 10.5, 5.4].map((y, i) => ({ at: [8, y, i === 1 ? 1.8 : -1.8] as Vec, body: end })),
]

const SCREEN_W = HI ? 60 : 34
const SCREEN_H = HI ? 120 : 68
const PX = 10.2 / SCREEN_W
const screen = ramp(rgb('#ff7a3d'), rgb('#c02a63'), rgb('#4a1260'), rgb('#1c0838'))
const metal = ramp(rgb('#c9a9b8'), rgb('#ffffff'))
const accept = rgb('#3df0a0', 1.6)
const voice = rgb('#fff1df', 1.9)

export class Freya implements Form {
  private step = 3
  private started = -100
  private auto = -1

  view(): Framing {
    if (this.step === 0) return { target: [0, 9.8, 0], azimuth: -26, elevation: 10, width: 18, height: 14 }
    if (this.step === 3) return { target: [0, 10.4, 0], azimuth: -27, elevation: 6, width: 17, height: 22.5 }
    return { target: [0, 10.4, 0], azimuth: -18, elevation: 9, width: 21, height: 18 }
  }

  enter(ctx: Context) {
    this.step = ctx.reduced ? 3 : 0
    this.auto = ctx.reduced ? -1 : ctx.t + 2.6
    this.started = ctx.t
    ctx.emit('freya', this.step)
  }

  private go(next: number, ctx: Context) {
    this.step = next
    this.started = ctx.t
    ctx.emit('freya', next)
    ctx.morph(1.25)
  }

  send(key: string, value: number, ctx: Context) {
    if (key !== 'freya') return
    this.auto = -1
    if (value !== this.step) this.go(value, ctx)
  }

  update(out: Target, ctx: Context) {
    if (this.auto > 0 && ctx.t > this.auto) {
      this.auto = this.step < 2 ? ctx.t + 2.3 : -1
      this.go(this.step + 1, ctx)
    }
    if (this.step !== 0) for (let i = 0; i < N; i++) turn(out, i, 0, 0, 0, 1)
    const count = this.step === 0 ? this.pages(out) : this.step === 3 ? this.phone(out, ctx) : this.graph(out, ctx)
    hideFrom(out, count, N)
    return !ctx.reduced && (this.auto > 0 || this.step >= 2)
  }

  private pages(out: Target) {
    let i = 0
    const margin = Math.round(PAGE_W * 0.12)
    for (let p = 0; p < PAGES; p++) {
      const a = -0.62 + p * 0.12
      const s = Math.sin(a / 2)
      const w = Math.cos(a / 2)
      for (let r = 0; r < PAGE_H; r++)
        for (let c = 0; c < PAGE_W; c++, i++) {
          const fromTop = PAGE_H - 1 - r
          const line = Math.floor(fromTop / 2)
          const inside = c >= margin && c < PAGE_W - margin && fromTop > 3 && r > 3
          const head = inside && line === 2 && c < PAGE_W * 0.62
          const body = inside && line > 3 && fromTop % 2 === 0 && c < PAGE_W * (0.5 + rand(p * 50 + line, 2) * 0.45) && rand(p * 900 + line * 40 + c, 3) > 0.14
          const x = (c + 0.5 - PAGE_W / 2) * PAGE
          const z = (3 - p) * 1.7 - x * Math.sin(a)
          put(out, i, (p - 3) * 1.7 + x * Math.cos(a), 5.6 + (r + 0.5) * PAGE + p * 0.12, z, PAGE, PAGE, head || body ? 0.34 : 0.2, head ? title : body ? text : paper(r / PAGE_H))
          turn(out, i, 0, s, 0, w)
        }
    }
    return i
  }

  private graph(out: Target, ctx: Context) {
    let i = 0
    // The check walks the graph from left to right.
    const sweep = this.step === 2 ? ((ctx.t - this.started) * 9) % 30 : -100
    const lit = (x: number, base: RGB): RGB => {
      const near = this.step === 2 ? 1 - smooth(0, 2.2, Math.abs(x + 13 - sweep)) : 0
      return near > 0 ? mixRGB(base, flash, near) : base
    }
    for (const n of nodes)
      for (const v of n.body) {
        const x = n.at[0] + v.x
        put(out, i++, x, n.at[1] + v.y, n.at[2] + v.z, CELL, CELL, CELL, lit(x, v.c))
      }
    const steps = HI ? 70 : 40
    const thick = 0.13
    for (const n of nodes.slice(1))
      for (let k = 0; k < steps; k++) {
        const u = k / (steps - 1)
        const x = n.at[0] * u
        const y = 10.5 + (n.at[1] - 10.5) * u * u * (3 - 2 * u)
        for (let q = 0; q < 4; q++) put(out, i++, x, y + (q & 1 ? thick : 0), n.at[2] * u + (q & 2 ? thick : 0), 0.16, thick, thick, lit(x, wine))
      }
    return i
  }

  private phone(out: Target, ctx: Context) {
    let i = 0
    const hw = SCREEN_W / 2
    const hh = SCREEN_H / 2
    const round = SCREEN_W * 0.16
    for (let r = 0; r < SCREEN_H; r++)
      for (let c = 0; c < SCREEN_W; c++) {
        const x = c + 0.5 - hw
        const y = r + 0.5 - hh
        // Distance inside the rounded outline, in cells.
        const qx = Math.abs(x) - hw + round
        const qy = Math.abs(y) - hh + round
        const inside = round - Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - Math.min(Math.max(qx, qy), 0)
        if (inside <= 0) continue
        const rim = inside < SCREEN_W * 0.045
        const dial = Math.hypot(x, r + 0.5 - SCREEN_H * 0.15) < SCREEN_W * 0.12
        const top = (r + 0.5) / SCREEN_H
        const name = (Math.abs(top - 0.82) < 0.012 && Math.abs(x) < hw * 0.5) || (Math.abs(top - 0.775) < 0.008 && Math.abs(x) < hw * 0.32)
        const depth = rim ? 1.5 : dial ? 1.42 : name ? 1.3 : 1.2
        put(out, i++, x * PX, 0.3 + (r + 0.5) * PX, depth / 2 - 0.7, PX, PX, depth, rim ? metal(top) : dial ? accept : name ? voice : screen(top))
      }
    const t = ctx.reduced ? 1.2 : ctx.t
    const talk = 0.35 + 0.65 * smooth(-0.2, 0.7, Math.sin(t * 1.3) + 0.5 * Math.sin(t * 3.1))
    const bars = HI ? 27 : 17
    const pitch = 7.6 / bars
    for (let c = 0; c < bars; c++) {
      const u = (c - (bars - 1) / 2) / (bars / 2)
      const h = 0.3 + 6 * (1 - u * u) * talk * Math.abs(Math.sin(t * 5.2 + u * 6.3) * 0.6 + Math.sin(t * 8.1 - u * 12) * 0.4)
      for (let k = 0; k < 8; k++) put(out, i++, (c - (bars - 1) / 2) * pitch, 10.8 + ((k - 3.5) * h) / 8, 0.75, pitch * 0.5, h / 8, 0.4, voice)
    }
    return i
  }
}
