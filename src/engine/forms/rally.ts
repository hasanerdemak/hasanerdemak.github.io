import { HI, N, type Context, type Form, type Target, type Framing } from '../types'
import { clamp, hideFrom, mix, put, ramp, rand, rgb, turn, voxelise, type Voxel } from '../util'

const TOP = 5
const HALF_X = 5.04
const HALF_Z = 8.82
const COLS = HI ? 72 : 36
const ROWS = HI ? 126 : 63
const HIT_Z = HALF_Z + 1.2

const table = ramp(rgb('#0a4fc0'), rgb('#1273e6'), rgb('#2fa4ff'))
const line = rgb('#f4f8ff')
const net = rgb('#d6f4ff')
const tape = rgb('#ffffff')
const steel = ramp(rgb('#0a1a3a'), rgb('#3a5a92'))
const spark = rgb('#ffb03a', 2.6)

const BALL = HI ? 0.075 : 0.12
const ball = voxelise([-0.3, -0.3, -0.3], [0.3, 0.3, 0.3], BALL, (x, y, z) => (Math.hypot(x, y, z) < 0.3 ? spark : null))

const CELL = HI ? 0.09 : 0.15
const RADIUS = 1.2
const REACH = RADIUS + 0.75
const wood = ramp(rgb('#a8622e'), rgb('#f0bd7c'))
const bat = (face: string): Voxel[] => {
  const rubber = rgb(face)
  return voxelise([-1.3, -2.5, -0.16], [1.3, 1.3, 0.16], CELL, (x, y, z) => {
    if (Math.hypot(x, y * 0.94) < RADIUS && y > -1) return Math.hypot(x, y * 0.94) > RADIUS - 0.09 || Math.abs(z) < 0.05 ? wood(0.6) : rubber
    return y <= -0.9 && Math.abs(x) < 0.2 + Math.max(0, y + 1.2) * 0.8 ? wood(0.5 + Math.sin(x * 22) * 0.4) : null
  })
}
const mine = bat('#ff3b3f')
const theirs = bat('#14182e')

export class Rally implements Form {
  private me = { x: 0, y: TOP + 1.6 }
  private foe = { x: 0, y: TOP + 1.6 }
  private shot = { from: 0, to: 0, bounce: 0, start: 0, length: 1.1, mine: false, n: 0 }
  private streak = 0
  private best = 0
  private missed = -1
  private swing = 0

  view(portrait: boolean): Framing {
    return { target: [0, 4.6, 0], azimuth: portrait ? 0 : -9, elevation: 25, width: portrait ? 14 : 19, height: 17.5 }
  }

  enter(ctx: Context) {
    this.streak = 0
    this.serve(ctx, 1.9)
    ctx.emit('streak', 0)
    ctx.emit('best', this.best)
  }

  private serve(ctx: Context, wait: number) {
    this.missed = -1
    this.shot = { from: 0, to: 0, bounce: 0, start: ctx.t + wait, length: 1.25, mine: false, n: this.shot.n + 1 }
  }

  private reply(ctx: Context, mine: boolean) {
    const n = this.shot.n + 1
    const spread = mine ? 0.55 : 0.4 + Math.min(this.streak, 20) * 0.025
    const to = (rand(n, 3) - 0.5) * 2 * HALF_X * spread
    this.shot = { from: this.shot.to, to, bounce: 0, start: ctx.t, length: Math.max(0.62, 1.15 - this.streak * 0.018), mine, n }
  }

  /** Ball height: one arc over the net, one bounce, then up to the other paddle. */
  private heightAt(k: number) {
    const hit = TOP + 1.7
    if (k < 0.7) {
      const u = k / 0.7
      return mix(hit, TOP + 0.3, u) + Math.sin(Math.PI * u) * 1.7 * (1 - u * 0.25)
    }
    const u = (k - 0.7) / 0.3
    return mix(TOP + 0.3, hit, u) + Math.sin(Math.PI * u) * 0.35
  }

  update(out: Target, ctx: Context) {
    const { shot, me, foe } = this
    const player = ctx.pointer.idle < 5
    const follow = 1 - Math.exp(-ctx.dt * 22)
    const k = (ctx.t - shot.start) / shot.length
    if (player) {
      const { origin: o, direction: d } = ctx.pointer.ray
      const u = (HIT_Z - o.z) / d.z
      me.x += (clamp(o.x + d.x * u, -HALF_X - 2, HALF_X + 2) - me.x) * follow
      me.y += (clamp(o.y + d.y * u, TOP - 0.2, TOP + 4) - me.y) * follow
    } else {
      const goal = shot.mine ? 0 : shot.to
      me.x += (goal - me.x) * (1 - Math.exp(-ctx.dt * 6))
      me.y += (TOP + 1.6 - me.y) * (1 - Math.exp(-ctx.dt * 6))
    }
    foe.x += ((shot.mine ? shot.to : 0) - foe.x) * (1 - Math.exp(-ctx.dt * 6))
    this.swing *= Math.exp(-ctx.dt * 7)

    if (!ctx.reduced && this.missed < 0 && k >= 1) {
      if (shot.mine) this.reply(ctx, false)
      else if (Math.abs(me.x - shot.to) < REACH) {
        this.swing = 1
        if (player) {
          this.streak++
          this.best = Math.max(this.best, this.streak)
          ctx.emit('streak', this.streak)
          ctx.emit('best', this.best)
        }
        this.reply(ctx, true)
      } else {
        this.missed = ctx.t
        this.streak = 0
        ctx.emit('streak', 0)
      }
    }
    if (this.missed > 0 && ctx.t - this.missed > 1) this.serve(ctx, 0.5)

    let i = 0
    const u0 = (HALF_X * 2) / COLS
    const v0 = (HALF_Z * 2) / ROWS
    const edge = HI ? 2 : 1
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++, i++) {
        const border = r < edge || r >= ROWS - edge || c < edge || c >= COLS - edge
        const middle = c === COLS / 2 || c === COLS / 2 - 1
        const tone = 0.3 + 0.5 * (1 - r / ROWS) + 0.08 * (rand(c * 11 + r * 137, 51) - 0.5)
        put(out, i, (c + 0.5) * u0 - HALF_X, TOP - 0.15, (r + 0.5) * v0 - HALF_Z, u0, 0.3, v0, border || (middle && HI) ? line : table(tone))
      }
    // Net: a woven mesh under a white tape, on two posts.
    const strands = HI ? 78 : 40
    const pitch = (HALF_X * 2 + 1.4) / strands
    for (let c = 0; c <= strands; c++, i++) put(out, i, c * pitch - HALF_X - 0.7, TOP + 0.52, 0, 0.03, 1, 0.03, net)
    for (let y = 0; y < 8; y++) for (let c = 0; c < 12; c++, i++) put(out, i, ((c + 0.5) / 12) * (HALF_X * 2 + 1.4) - HALF_X - 0.7, TOP + 0.08 + y * 0.125, 0, (HALF_X * 2 + 1.4) / 12, 0.03, 0.03, net)
    for (let c = 0; c < strands; c++, i++) put(out, i, (c + 0.5) * pitch - HALF_X - 0.7, TOP + 1.07, 0, pitch, 0.13, 0.08, tape)
    for (const x of [-1, 1]) for (let y = 0; y < 10; y++, i++) put(out, i, x * (HALF_X + 0.7), TOP - 0.1 + y * 0.125, 0, 0.14, 0.125, 0.14, steel(0.8))
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        for (let y = 0; y < 24; y++, i++) put(out, i, x * (HALF_X - 0.9), (y + 0.5) * 0.2, z * (HALF_Z - 2), 0.28, 0.2, 0.28, steel(y / 24))
        for (let k = 0; k < 10; k++, i++) put(out, i, x * (HALF_X - 0.9) * (1 - (k + 0.5) / 10), 0.8, z * (HALF_Z - 2), ((HALF_X - 0.9) * 1) / 10, 0.16, 0.16, steel(0.3))
      }

    const play = this.shot
    const u = clamp((ctx.t - play.start) / play.length, 0, 1)
    const dir = play.mine ? -1 : 1
    let bx = mix(play.from, play.to, u)
    let by = this.heightAt(u)
    let bz = dir * mix(-HIT_Z, HIT_Z, u)
    if (this.missed > 0) {
      const s = ctx.t - this.missed
      bx = play.to + (play.to - play.from) * s * 0.8
      bz = HIT_Z + s * 13
      by = Math.max(0.3, TOP + 1.7 + s * 2 - s * s * 14)
    }
    for (const v of ball) put(out, i++, bx + v.x, by + v.y, bz + v.z, BALL, BALL, BALL, v.c)

    for (const who of [0, 1]) {
      const p = who ? foe : me
      const z = who ? -HIT_Z - 0.4 : HIT_Z + 0.4 - this.swing * 1.1
      // The handle leans out as the paddle moves away from the body.
      const lean = clamp(p.x * 0.13, -0.7, 0.7) * (who ? -1 : 1)
      const cs = Math.cos(lean)
      const sn = Math.sin(lean)
      for (const v of who ? theirs : mine) {
        put(out, i, p.x + v.x * cs - v.y * sn, p.y + v.x * sn + v.y * cs, z + v.z, CELL, CELL, CELL, v.c)
        turn(out, i++, 0, 0, Math.sin(lean / 2), Math.cos(lean / 2))
      }
    }
    hideFrom(out, i, N)
    return !ctx.reduced
  }
}
