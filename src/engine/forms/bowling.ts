import { HI, N, type Context, type Form, type Target, type Framing } from '../types'
import { clamp, hideFrom, mixRGB, put, ramp, rand, rgb, turn, voxelise } from '../util'

const LANE = 6
const LENGTH = 27.6
const NEAR = 13.5
const HALF_LANE = LANE / 2
const WIDE = HI ? 30 : 16
const LONG = HI ? 130 : 72
/** The lane surface sits this far above the ground. */
const DECK = 0.7

const BALL_R = 0.94
const BALL_CELL = HI ? 0.13 : 0.2
const marble = ramp(rgb('#3a0f8a'), rgb('#c026b8'), rgb('#ff6aa8'), rgb('#ffd0a8'))
const ball = voxelise([-BALL_R, -BALL_R, -BALL_R], [BALL_R, BALL_R, BALL_R], BALL_CELL, (x, y, z) => {
  if (Math.hypot(x, y, z) > BALL_R) return null
  const holes = z > 0.55 && (Math.hypot(x - 0.18, y - 0.2) < 0.12 || Math.hypot(x + 0.18, y - 0.2) < 0.12 || Math.hypot(x, y + 0.16) < 0.13)
  return holes ? rgb('#12041f') : marble(0.5 + 0.32 * Math.sin(x * 3.1 + Math.sin(y * 4.2) * 1.4) + 0.18 * Math.sin(z * 5 + y * 3))
})

const PIN_CELL = HI ? 0.092 : 0.15
const PIN_R = 0.42
const PIN_H = 2.4
const profile: [number, number][] = [
  [0, 0.27],
  [0.3, 0.36],
  [0.75, 0.46],
  [1.2, 0.36],
  [1.6, 0.2],
  [1.85, 0.19],
  [2.1, 0.28],
  [2.3, 0.2],
  [2.4, 0.06],
]
const girth = (y: number) => {
  const k = Math.max(1, profile.findIndex(([h]) => h >= y))
  const [h0, r0] = profile[k - 1]
  const [h1, r1] = profile[k]
  const u = (y - h0) / (h1 - h0)
  return r0 + (r1 - r0) * u * u * (3 - 2 * u)
}
const enamel = rgb('#fffaf2', 1.05)
const band = rgb('#ff2f5a', 1.2)
const pin = voxelise([-0.5, 0, -0.5], [0.5, PIN_H, 0.5], PIN_CELL, (x, y, z) =>
  Math.hypot(x, z) > girth(y) ? null : (y > 1.62 && y < 1.72) || (y > 1.8 && y < 1.9) ? band : enamel,
)

const wood = ramp(rgb('#8a4a24'), rgb('#c67a3c'), rgb('#e8a862'), rgb('#f7cf94'))
const inlay = rgb('#4a1a3a')
const gutter = rgb('#1a0838')
const neon = rgb('#ff3fa8', 3.2)
const cyan = rgb('#3fd8ff', 2.8)
const panel = ramp(rgb('#2a0a5e'), rgb('#7a1f9a'), rgb('#ff5a8a'), rgb('#ffb46a'))
const spots: [number, number][] = []
for (let row = 0; row < 4; row++) for (let k = 0; k <= row; k++) spots.push([(k - row / 2) * 1.32, -9 - row * 1.14])

interface Body {
  x: number
  z: number
  vx: number
  vz: number
  tilt: number
  dx: number
  dz: number
  down: boolean
}

export class Bowling implements Form {
  private pins: Body[] = []
  private aim = 0
  private rolling = false
  private ended = -1
  private b = { x: 0, z: NEAR - 1.4, vx: 0, vz: 0, y: 0, roll: 0 }

  view(portrait: boolean): Framing {
    return { target: [0, 0.8, portrait ? 1.5 : 1], azimuth: portrait ? -24 : -32, elevation: 23, width: portrait ? 19 : 22, height: 19 }
  }

  enter(ctx: Context) {
    this.rack(ctx)
  }

  private rack(ctx: Context) {
    this.pins = spots.map(([x, z]) => ({ x, z, vx: 0, vz: 0, tilt: 0, dx: 0, dz: -1, down: false }))
    this.b = { x: this.aim, z: NEAR - 1.4, vx: 0, vz: 0, y: 0, roll: 0 }
    this.rolling = false
    this.ended = -1
    ctx.emit('rolling', 0)
  }

  send(key: string, value: number, ctx: Context) {
    if (key === 'aim') this.aim = value * (HALF_LANE - BALL_R)
    if (key === 'bowl' && !this.rolling && this.ended < 0) {
      this.rolling = true
      this.b.vz = -19
      // A slight hook towards the middle.
      this.b.vx = -this.b.x * 0.1
      ctx.emit('pins', -1)
      ctx.emit('rolling', 1)
    }
  }

  tap(ctx: Context) {
    this.send('bowl', 1, ctx)
  }

  private step(dt: number) {
    const { b, pins } = this
    b.x += b.vx * dt
    b.z += b.vz * dt
    b.roll -= (b.vz / BALL_R) * dt
    for (const p of pins) {
      const dx = p.x - b.x
      const dz = p.z - b.z
      const d = Math.hypot(dx, dz)
      if (d < BALL_R + PIN_R && b.y > -0.5) {
        const nx = dx / d
        const nz = dz / d
        const push = (b.vx - p.vx) * nx + (b.vz - p.vz) * nz
        if (push > 0) {
          p.vx += nx * push * 0.7
          p.vz += nz * push * 0.7
          b.vx -= nx * push * 0.16
          b.vz -= nz * push * 0.16
          p.down = true
        }
      }
    }
    for (let i = 0; i < pins.length; i++)
      for (let j = i + 1; j < pins.length; j++) {
        const p = pins[i]
        const q = pins[j]
        const dx = q.x - p.x
        const dz = q.z - p.z
        const d = Math.hypot(dx, dz)
        // A falling pin reaches further than a standing one.
        const reach = PIN_R * 2 + Math.max(p.tilt, q.tilt) * 0.12
        if (d >= reach || d === 0) continue
        const nx = dx / d
        const nz = dz / d
        const push = (p.vx - q.vx) * nx + (p.vz - q.vz) * nz
        if (push <= 2.6) continue
        p.vx -= nx * push * 0.7
        p.vz -= nz * push * 0.7
        q.vx += nx * push * 0.7
        q.vz += nz * push * 0.7
        p.down = q.down = true
      }
    for (const p of pins) {
      const v = Math.hypot(p.vx, p.vz)
      if (p.down) {
        if (v > 0.6 && p.tilt < 0.2) {
          p.dx = p.vx / v
          p.dz = p.vz / v
        }
        p.tilt = Math.min(Math.PI / 2, p.tilt + dt * (3 + p.tilt * 7))
      }
      p.x += p.vx * dt
      p.z += p.vz * dt
      const drag = Math.exp(-dt * 4.2)
      p.vx *= drag
      p.vz *= drag
    }
  }

  update(out: Target, ctx: Context) {
    const { b } = this
    if (this.rolling) {
      const n = 4
      for (let k = 0; k < n; k++) this.step(ctx.dt / n)
      if (Math.abs(b.x) > HALF_LANE || b.z < NEAR - LENGTH) b.y -= ctx.dt * 9
      if (b.y < -5 || (Math.abs(b.vz) < 0.5 && Math.abs(b.vx) < 0.5)) {
        this.rolling = false
        this.ended = ctx.t
        ctx.emit('pins', this.pins.filter((p) => p.down).length)
      }
    } else if (this.ended > 0) {
      this.step(ctx.dt)
      if (ctx.t - this.ended > 2.2) {
        this.rack(ctx)
        ctx.morph(0.9)
      }
    } else {
      b.x += (this.aim - b.x) * (1 - Math.exp(-ctx.dt * 12))
    }

    let i = 0
    const tx = LANE / WIDE
    const tz = LENGTH / LONG
    for (let r = 0; r < LONG; r++)
      for (let c = 0; c < WIDE; c++, i++) {
        const x = (c + 0.5) * tx - HALF_LANE
        const z = NEAR - (r + 0.5) * tz
        const board = Math.floor((x + HALF_LANE) / 0.4)
        const plank = Math.floor((NEAR - z + rand(board, 21) * 5) / 4.6)
        const grain = 0.5 + 0.34 * (rand(board * 13 + plank, 22) - 0.5) + 0.16 * (rand(c * 7 + r * 131, 23) - 0.5) + 0.1 * Math.sin(z * 2.3 + board)
        // Aiming arrows, set in a V.
        const lane = Math.round(x / 0.9)
        const tip = 4.6 - Math.abs(lane) * 0.8
        const arrow = Math.abs(lane) < 4 && z < tip && z > tip - 0.9 && Math.abs(x - lane * 0.9) < (tip - z) * 0.26
        const foul = Math.abs(z - (NEAR - 3)) < tz * 0.6
        put(out, i, x, DECK / 2, z, tx, DECK, tz, arrow || foul ? inlay : wood(grain))
      }
    for (const side of [-1, 1])
      for (let r = 0; r < LONG; r++) {
        const z = NEAR - (r + 0.5) * tz
        put(out, i++, side * (HALF_LANE + 0.32), 0.17, z, 0.64, 0.34, tz, gutter)
        put(out, i++, side * (HALF_LANE + 0.76), 0.38, z, 0.24, 0.76, tz, gutter)
        put(out, i++, side * (HALF_LANE + 0.76), 0.79, z, 0.1, 0.07, tz, side < 0 ? cyan : neon)
      }
    // Back wall, so falling pins have something to land against.
    const cols = HI ? 46 : 24
    const rows = HI ? 28 : 14
    const px = 8.8 / cols
    const py = 5.6 / rows
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++, i++) {
        const frame = r === 0 || r === rows - 1 || c === 0 || c === cols - 1
        const x = (c + 0.5) * px - 4.4
        const y = (r + 0.5) * py
        const sun = Math.hypot(x, y - 2.6)
        const picture = panel(0.15 + (1 - y / 5.6) * 0.6 + (sun < 1.5 && Math.floor(y / 0.28) % 2 ? 0.45 : 0))
        put(out, i, x, DECK + y, NEAR - LENGTH - 1.6, px, py, frame ? 0.7 : 0.45, frame ? neon : mixRGB(picture, panel(1), sun < 1.5 ? 0.35 : 0))
      }
    const hr = b.roll / 2
    const qx = -Math.sin(hr)
    const qw = Math.cos(hr)
    const c = qw * qw - qx * qx
    const s = 2 * qw * qx
    for (const v of ball) {
      put(out, i, b.x + v.x, DECK + BALL_R + b.y + v.y * c - v.z * s, b.z + v.y * s + v.z * c, BALL_CELL, BALL_CELL, BALL_CELL, v.c)
      turn(out, i++, qx, 0, 0, qw)
    }
    const back = NEAR - LENGTH - 1
    for (const p of this.pins) {
      const z = Math.max(back, p.z)
      const off = clamp(Math.max(Math.abs(p.x) - HALF_LANE, 0), 0, 1)
      const h = p.tilt / 2
      // Tilt about the horizontal axis at right angles to the direction of travel.
      const ax = p.dz * Math.sin(h)
      const az = -p.dx * Math.sin(h)
      const w = Math.cos(h)
      for (const v of pin) {
        const ox = -2 * az * v.y
        const oy = 2 * (az * v.x - ax * v.z)
        const oz = 2 * ax * v.y
        put(
          out,
          i,
          p.x + v.x + w * ox - az * oy,
          DECK + v.y + w * oy + az * ox - ax * oz + Math.sin(p.tilt) * PIN_R * 0.9 - off * 0.7,
          z + v.z + w * oz + ax * oy,
          PIN_CELL,
          PIN_CELL,
          PIN_CELL,
          v.c,
        )
        turn(out, i++, ax, 0, az, w)
      }
    }
    hideFrom(out, i, N)
    return true
  }
}
