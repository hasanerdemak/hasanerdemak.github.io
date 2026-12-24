import { HI, N, type Context, type Form, type Framing, type Target } from '../types'
import { hideFrom, mix, put, ramp, rand, rgb, smooth, turn, type RGB } from '../util'

const CELL = HI ? 0.045 : 0.07
const RIM = 0.95
const DEEP = 0.56
const copper = ramp(rgb('#3d1408'), rgb('#9c4a20'), rgb('#e08d50'), rgb('#ffdcae'))

interface Plate {
  x: number
  y: number
  z: number
  size: [number, number]
  /** Turn from the bowl's own frame, as a quaternion. */
  q: [number, number, number, number]
  c: RGB
}

/** Thin plates in rings, so the metal is smooth instead of stepped. */
const plates: Plate[] = []
const RINGS = HI ? 24 : 15
const profile = (k: number) => {
  // A flat foot with a round side that stands almost upright at the rim.
  const a = k * 1.5
  return [0.16 + (RIM - 0.16) * Math.sin(a), -DEEP * Math.cos(a) ** 0.9]
}
for (let ring = 0; ring < RINGS; ring++) {
  const [r0, y0] = profile(ring / RINGS)
  const [r1, y1] = profile((ring + 1) / RINGS)
  const [r, y, long, slope] = [(r0 + r1) / 2, (y0 + y1) / 2, Math.hypot(r1 - r0, y1 - y0), Math.atan2(y1 - y0, r1 - r0)]
  const n = Math.round((r * 2 * Math.PI) / CELL)
  const rim = ring === RINGS - 1
  const line = ring === RINGS - 4 || ring === RINGS - 7
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    // Two soft bands of light run down the side, as on polished metal.
    const shine = Math.max(0, Math.cos(a - 2.1)) ** 6 * 0.45 + Math.max(0, Math.cos(a - 0.6)) ** 14 * 0.3
    const [ca, sa, cs, ss] = [Math.cos(-a / 2), Math.sin(-a / 2), Math.cos(slope / 2), Math.sin(slope / 2)]
    plates.push({ x: r * Math.cos(a), y, z: r * Math.sin(a), size: [long * 1.1, CELL * 1.05], q: [sa * ss, sa * cs, ca * ss, ca * cs], c: copper(rim ? 0.98 : (line ? 0.12 : 0.34 + 0.16 * (y + DEEP)) + shine) })
  }
}

const FLOW = HI ? 3000 : 1300
const light = rgb('#ffbf6e', 2.1)

/** Height of the light in the bowl at rest, just below the rim. */
const FULL = -0.07
/** Height of the stone under the bowl. */
const STONE = -3.36
/** Tip of the bowl in radians for a share of the hold. */
const lean = (hold: number) => -1.2 * (0.35 * hold + 0.65 * smooth(0, 1, hold))

/** Inner radius of the bowl at a height below its rim. */
const radius = (y: number) => {
  const k = Math.min(1, Math.max(0, -y / DEEP)) ** (1 / 0.9)
  return 0.16 + (RIM - 0.16) * Math.sqrt(1 - k * k)
}

/** Where a level surface meets the sides of the tipped bowl, seen from the front. */
const surface = (c: number, s: number, level: number) => {
  let [from, to] = [RIM * c, -RIM]
  for (let j = -60; j <= 60; j++) {
    const [r, y] = profile(Math.abs(j) / 60)
    const x = Math.sign(j) * r
    if (x * s + y * c > level + 1e-4) continue
    from = Math.min(from, x * c - y * s)
    to = Math.max(to, x * c - y * s)
  }
  return [from, Math.max(from, to)]
}

/** When each bit of light goes over the lip: as soon as the tipped bowl has no room left for it. */
const leaves = (() => {
  const inside: [number, number][] = []
  for (let k = 0; k < 6000; k++) {
    const [x, y, z] = [mix(-RIM, RIM, rand(k, 11)), mix(-DEEP, FULL, rand(k, 12)), mix(-RIM, RIM, rand(k, 13))]
    if (Math.hypot(x, z) < radius(y)) inside.push([x, y])
  }
  const steps = 80
  const kept = Array.from({ length: steps + 1 }, (_, j) => {
    const [c, s] = [Math.cos(lean(j / steps)), Math.sin(lean(j / steps))]
    // The last of it is out a little before the end.
    return (inside.filter(([x, y]) => x * s + y * c < Math.min(FULL, RIM * s)).length / inside.length) * (1 - smooth(0.6, 0.94, j / steps))
  })
  return Array.from({ length: FLOW }, (_, k) => Math.max(0, kept.findIndex((v) => v <= 1 - rand(k, 1)) + rand(k, 2)) / steps)
})()

/** A copper bath bowl full of light, waiting at the door. Holding tips it until the light has run out. */
export class Bowl implements Form {
  private hold = 0

  view(): Framing {
    return { target: [0, -0.15, 0], azimuth: 0, elevation: 24, width: 2, height: 2 }
  }

  send(key: string, value: number) {
    if (key === 'hold') this.hold = value
  }

  update(out: Target, ctx: Context) {
    const { hold } = this
    const still = ctx.reduced ? 0 : 1 - smooth(0, 0.12, hold)
    const tilt = lean(hold) + still * 0.03 * Math.sin(ctx.t * 0.9)
    const lift = still * 0.03 * Math.sin(ctx.t * 1.3)
    const [c, s] = [Math.cos(tilt), Math.sin(tilt)]
    const [ct, st] = [Math.cos(tilt / 2), Math.sin(tilt / 2)]
    plates.forEach(({ x, y, z, size, q, c: colour }, i) => {
      put(out, i, x * c - y * s, x * s + y * c + lift, z, size[0], 0.035, size[1], colour)
      turn(out, i, ct * q[0] - st * q[1], ct * q[1] + st * q[0], ct * q[2] + st * q[3], ct * q[3] - st * q[2])
    })
    const lip = [RIM * c, RIM * s]
    const level = Math.min(FULL, lip[1])
    const [from, to] = surface(c, s, level)
    const middle = (from + to) / 2
    const deep = Math.sqrt(Math.max(0.002, radius(level * c - middle * s) ** 2 - (middle * c + level * s) ** 2))
    // Once it pours, the light reaches right up to the rim it leaves by.
    const reach = mix(1, 1.13, smooth(0.02, 0.12, hold))
    for (let k = 0; k < FLOW; k++) {
      const i = plates.length + k
      const a = rand(k, 6) * Math.PI * 2
      const r = Math.sqrt(rand(k, 7)) * 0.87
      const wave = still * 0.014 * Math.sin(ctx.t * 2.2 + r * 9)
      const side = Math.cos(a)
      const x = middle + ((to - from) / 2) * r * side * (side > 0 ? reach : 1)
      const z = deep * r * Math.sin(a)
      // Time since this bit set off: first over the surface to the lip, then down to its place in the stream or on the stone.
      const gone = hold - leaves[k]
      if (gone <= 0) {
        put(out, i, x, level + lift + wave, z, CELL * 1.4, 0.02, CELL * 1.4, light)
        continue
      }
      const slide = smooth(0, 0.08, gone)
      const time = Math.min(rand(k, 8), Math.max(0, gone - 0.08) * 3.6)
      const fall = Math.min(1, time / 0.72)
      const spread = Math.max(0, time - 0.72) / 0.28
      const shiver = Math.sin(time * 42 - ctx.t * 22)
      const beat = 1 + 0.3 * shiver * Math.min(1, time * 8)
      const size = CELL * mix(1.2, 0.5, spread)
      // A thin sheet as it bends over the rim, a round stream further down.
      const round = smooth(0, 0.3, fall)
      const thick = mix(0.012, 0.035, round) * Math.sqrt(rand(k, 3)) + 0.75 * spread * rand(k, 4)
      const wide = mix(0.15, 0.035, round) * (2 * rand(k, 5) - 1) * (1 - spread) + 0.75 * spread * rand(k, 4) * Math.sin(a)
      const over = lip[0] - 0.02 + 0.13 * fall + 0.012 * shiver * fall + thick * Math.cos(a)
      const y = lip[1] - (lip[1] - STONE) * fall * fall + 0.25 * Math.sin(spread * Math.PI) * rand(k, 5)
      put(out, i, mix(x, over, slide), mix(level, y, slide) + lift, mix(z, wide, slide), size, size * mix(mix(0.4, 3, round), 1, spread), size, [light[0] * beat, light[1] * beat, light[2] * beat])
    }
    hideFrom(out, plates.length + FLOW, N)
    return !ctx.reduced
  }
}
