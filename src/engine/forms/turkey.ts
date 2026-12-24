import data from '../../data/turkey.json'
import { HI, N, type Context, type Form, type Target, type Framing } from '../types'
import { decode, hideFrom, mixRGB, put, ramp, rgb } from '../util'

type Place = [col: number, row: number, demand: number, kind: number, name: string]
const places = data.places as Place[]
const STEP = HI ? 1 : 2
const U = 0.122
const W = U * STEP
const BASE = 0.4

const relief = ramp(rgb('#0f4a5c'), rgb('#1f8a8c'), rgb('#6fd0a8'), rgb('#ffe08a'), rgb('#ff9a4d', 1.2), rgb('#ff5a3a', 1.5))
const land = ramp(rgb('#1d6470'), rgb('#4aa79a'), rgb('#a5dcb8'))
const candidate = rgb('#5fe6ff', 1.5)
const chosen = rgb('#ff8038', 1.9)
const passed = rgb('#0c3448')
const hot = rgb('#ffffff', 1.5)

const bits = decode(data.land)
const heights = decode(data.relief)
const cells: { c: number; r: number; x: number; z: number; h: number; site: number; pick: number }[] = []
for (let r = 0; r < data.rows; r += STEP)
  for (let c = 0; c < data.cols; c += STEP) {
    const i = r * data.cols + c
    if (!((bits[i >> 3] >> (7 - (i & 7))) & 1)) continue
    const cx = c + (STEP - 1) / 2
    const cy = r + (STEP - 1) / 2
    // Sites are drawn as round posts a few cells wide.
    let site = 0
    let pick = 0
    for (const p of places) {
      if (!p[3]) continue
      const d = Math.hypot(p[0] - cx, p[1] - cy)
      if (d < 1.75 + (STEP - 1) * 0.4) site = Math.max(site, p[3])
      if (p[3] === 2 && d < 2.3 + (STEP - 1) * 0.2) pick = 1
    }
    cells.push({ c: cx, r: cy, x: (c + STEP / 2 - data.cols / 2) * U, z: (r + STEP / 2 - data.rows / 2) * U, h: heights[i] / 255, site, pick })
  }

export class Turkey implements Form {
  columns = 'y' as const
  private mode = 2
  private hover = -1

  view(portrait: boolean): Framing {
    return { target: [0, 0.9, 0], azimuth: -15, elevation: portrait ? 50 : 40, width: 24.5, height: 13 }
  }

  enter(ctx: Context) {
    this.mode = 2
    this.hover = -1
    ctx.emit('turkey', 2)
    ctx.emit('place', '')
  }

  send(key: string, value: number, ctx: Context) {
    if (key !== 'turkey' || value === this.mode) return
    this.mode = value
    ctx.emit('turkey', value)
    ctx.morph(1.1)
  }

  private heightOf(i: number) {
    const b = cells[i]
    if (this.mode === 0) return BASE + 5.2 * b.h ** 1.25
    const ground = BASE + 0.9 * b.h
    if (this.mode === 1) return ground + (b.site ? 1.3 : 0)
    return ground + (b.pick ? 2.9 : b.site ? 0.12 : 0)
  }

  /** Place closest to the block under the pointer, or -1. */
  private find(ctx: Context) {
    if (ctx.pointer.idle > 6) return -1
    const { origin: o, direction: d } = ctx.pointer.ray
    let hit = -1
    let near = Infinity
    for (let i = 0; i < cells.length; i++) {
      const b = cells[i]
      const ax = (b.x - W / 2 - o.x) / d.x
      const bx = (b.x + W / 2 - o.x) / d.x
      const ay = -o.y / d.y
      const by = (this.heightOf(i) - o.y) / d.y
      const az = (b.z - W / 2 - o.z) / d.z
      const bz = (b.z + W / 2 - o.z) / d.z
      const enter = Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz))
      const exit = Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz))
      if (enter <= exit && enter > 0 && enter < near) {
        near = enter
        hit = i
      }
    }
    if (hit < 0) return -1
    let best = -1
    let least = 6
    places.forEach((p, i) => {
      if (this.mode && p[3] < this.mode) return
      const far = Math.hypot(p[0] - cells[hit].c, p[1] - cells[hit].r)
      if (far < least) {
        least = far
        best = i
      }
    })
    return best
  }

  update(out: Target, ctx: Context) {
    const hover = this.find(ctx)
    if (hover !== this.hover) {
      this.hover = hover
      ctx.emit('place', hover < 0 ? '' : places[hover][4])
    }
    const at = hover < 0 ? null : places[hover]
    for (let i = 0; i < cells.length; i++) {
      const b = cells[i]
      const h = this.heightOf(i)
      let colour = this.mode === 0 ? relief(b.h * 1.08) : land(b.h * 1.3)
      if (this.mode === 1 && b.site) colour = candidate
      if (this.mode === 2) colour = b.pick ? chosen : b.site ? passed : colour
      if (at && Math.hypot(at[0] - b.c, at[1] - b.r) < 2.4) colour = mixRGB(colour, hot, 0.8)
      put(out, i, b.x, h / 2, b.z, W, h, W, colour)
    }
    hideFrom(out, cells.length, N)
    return false
  }
}
