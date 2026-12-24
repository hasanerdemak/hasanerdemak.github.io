import { HI, N, type Context, type Form, type Target, type Framing } from '../types'
import { hideFrom, mixRGB, put, ramp, rand, rgb, smooth, turn, voxelise, type RGB } from '../util'

const SIDE = 22
const GRID = HI ? 118 : 72
const U = SIDE / GRID
const DEPTH = 3
const CELL = HI ? 0.165 : 0.3

const water = ramp(rgb('#07205e'), rgb('#0f4fa8'), rgb('#1f8ecb'), rgb('#6fd6e0'))
const foam = rgb('#ffffff', 1.15)

const hull = rgb('#ff5a36')
const keel = rgb('#5a1226')
const stripe = rgb('#ffffff')
const deck = rgb('#1e5a66')
const cabin = rgb('#fff4e8')
const glass = rgb('#ffcf6a', 2.2)
const dark = rgb('#12203a')
const loads = ['#2a6fe8', '#f2b33d', '#e8495a', '#2fb7a0', '#f4f1ea', '#6a55d8'].map((c) => rgb(c))

/** Half the beam at a point along the ship: square stern, long parallel body, flared bow. */
const beam = (x: number, y: number) => {
  const bow = 5.2 + Math.max(0, y) * 0.42
  if (x > bow || x < -5.3) return 0
  const t = Math.max(0, (x - 1.6) / (bow - 1.6))
  const bilge = y < 0.1 ? 0.86 : 1
  return 1.42 * bilge * Math.sqrt(1 - t ** 2.3)
}

const ship = voxelise([-5.6, -0.7, -1.7], [6.3, 5.6, 1.7], CELL, (x, y, z): RGB | null => {
  const w = Math.abs(z)
  const sheer = 1.25 + Math.max(0, x - 3) ** 2 * 0.09
  if (y < sheer && w < beam(x, y)) return y < 0.12 ? keel : y > 0.12 && y < 0.32 ? stripe : y > sheer - CELL * 1.05 && w < beam(x, y) - CELL * 1.2 ? deck : hull
  if (x > -4.7 && x < -3.1 && y < 3.9 && y >= 1.2 && w < 1.2) {
    const floor = (y - 1.25) % 0.66
    return floor > 0.24 && floor < 0.46 && Math.abs(((x * 2.2 + z * 2.2) % 1) + 0.5) > 0.24 ? glass : cabin
  }
  if (x > -4.5 && x < -2.85 && y >= 3.75 && y < 4.4 && w < 1.55) return y > 3.95 && y < 4.25 ? glass : cabin
  if (Math.hypot(x + 4.2, z) < 0.36 && y >= 4.3 && y < 5.3) return y > 4.75 && y < 4.95 ? stripe : hull
  if (Math.hypot(x - 4.9, z) < 0.12 && y >= 1.2 && y < 3.4) return cabin
  if (x > -2.6 && x < 3.4 && y >= 1.2 && w < 1.26) {
    const bay = Math.floor((x + 2.6) / 1.5)
    const row = Math.floor((z + 1.26) / 0.84)
    const tier = Math.floor((y - 1.2) / 0.74)
    const along = (x + 2.6) % 1.5
    if (along > 1.38 || tier > 1 + Math.floor(rand(bay * 7 + row, 11) * 2.4) - (bay === 3 ? 1 : 0)) return null
    const base = loads[Math.floor(rand(bay * 31 + row * 7 + tier * 3, 12) * loads.length)]
    return Math.floor(x / CELL) % 2 ? base : mixRGB(base, dark, 0.18)
  }
  return null
})

export class Sea implements Form {
  columns = 'y' as const
  private rudder = 0
  private state = 0.45
  private swell = 0.6
  private heading = 0.5
  private turnRate = 0
  private x = 0
  private z = 0
  private trail: { x: number; z: number }[] = []
  private shown = -1

  view(): Framing {
    return { target: [0, 3.4, 0], azimuth: 24, elevation: 21, width: 30, height: 17 }
  }

  enter(ctx: Context) {
    this.trail = []
    this.shown = -1
    ctx.emit('rudder', this.rudder)
    ctx.emit('sea', this.state)
  }

  send(key: string, value: number, ctx: Context) {
    if (key === 'rudder') this.rudder = value
    else if (key === 'sea') this.state = value
    else return
    ctx.emit(key, value)
  }

  private wave(x: number, z: number, t: number) {
    return this.swell * (0.75 * Math.sin(x * 0.42 + t * 1.1) + 0.5 * Math.sin(z * 0.61 - x * 0.2 + t * 1.45) + 0.26 * Math.sin((x + z) * 1.15 + t * 2.2) + 0.09 * Math.sin(x * 3.1 - z * 2.3 + t * 3.4))
  }

  update(out: Target, ctx: Context) {
    const { dt } = ctx
    const t = ctx.reduced ? 0 : ctx.t
    if (!ctx.reduced) {
      this.swell += (0.12 + this.state * 1.4 - this.swell) * (1 - Math.exp(-dt * 1.6))
      this.turnRate += (this.rudder * 0.55 - this.turnRate) * (1 - Math.exp(-dt * 1.2))
      this.heading -= this.turnRate * dt
      this.x += Math.cos(this.heading) * 3.2 * dt
      this.z -= Math.sin(this.heading) * 3.2 * dt
      const last = this.trail[this.trail.length - 1]
      if (!last || Math.hypot(last.x - this.x, last.z - this.z) > 0.7) this.trail.push({ x: this.x, z: this.z })
      if (this.trail.length > 26) this.trail.shift()
    }
    const deg = Math.round((((90 - (this.heading * 180) / Math.PI) % 360) + 360) % 360)
    if (deg !== this.shown) {
      this.shown = deg
      ctx.emit('heading', String(deg).padStart(3, '0'))
    }

    const ch = Math.cos(this.heading)
    const sh = Math.sin(this.heading)
    const at = (along: number, side: number) => this.wave(this.x + ch * along + sh * side, this.z - sh * along + ch * side, t)
    const bow = at(4.6, 0)
    const stern = at(-4.6, 0)
    const lift = (bow + stern + at(0, 0)) / 3 + 0.12 + this.swell * 0.25
    const sternX = ch * 5
    const sternZ = -sh * 5

    let i = 0
    for (let r = 0; r < GRID; r++)
      for (let c = 0; c < GRID; c++, i++) {
        const x = (c + 0.5) * U - SIDE / 2
        const z = (r + 0.5) * U - SIDE / 2
        const wx = x + this.x
        const wz = z + this.z
        let y = this.wave(wx, wz, t)
        const crest = y / Math.max(0.5, this.swell)
        let white = smooth(0.9, 1.5, crest) * smooth(0.3, 1.1, this.swell) * (0.55 + 0.45 * rand(c * 3 + r * 157, 4))
        // The hull presses the crests down around it, so a rough sea never buries the ship.
        const along = x * ch - z * sh
        const side = x * sh + z * ch
        const near = Math.sqrt((along / 6) ** 2 + (side / 1.9) ** 2)
        if (near < 1.5) {
          y += (Math.min(y, lift + 0.15) - y) * (1 - smooth(0.7, 1.5, near))
          const b = beam(along, 0.2)
          if (b > 0) white = Math.max(white, 0.8 * (1 - smooth(0.05, 0.5, Math.abs(Math.abs(side) - b))) * smooth(-3, 5, along))
        }
        for (let n = 0; n < this.trail.length; n++) {
          const dx = wx - this.trail[n].x + sternX
          const dz = wz - this.trail[n].z + sternZ
          const d2 = dx * dx + dz * dz
          if (d2 > 5) continue
          const age = (this.trail.length - n) / 26
          const w = (1 - smooth(0.3 + age * 0.8, 0.8 + age * 1.3, Math.sqrt(d2))) * (1 - age) * (0.6 + 0.4 * rand(c * 5 + r * 91, 6))
          if (w > white) white = w
        }
        // A block has one colour from top to bottom, so foam on the rim would streak down the cut face.
        if (r === 0 || c === 0 || r === GRID - 1 || c === GRID - 1) white *= 0.12
        const base = water(0.42 + crest * 0.27)
        put(out, i, x, (DEPTH + y) / 2, z, U, DEPTH + y, U, white > 0.01 ? mixRGB(base, foam, white) : base)
      }

    const pitch = Math.atan2(bow - stern, 9.2) * 0.8
    const roll = Math.atan2(at(0, 1) - at(0, -1), 2) * -0.45 + this.turnRate * 0.22
    // q = yaw * pitch * roll
    const [cy, sy, cp, sp, cr, sr] = [Math.cos(this.heading / 2), Math.sin(this.heading / 2), Math.cos(pitch / 2), Math.sin(pitch / 2), Math.cos(roll / 2), Math.sin(roll / 2)]
    const qx = cy * cp * sr + sy * sp * cr
    const qy = sy * cp * cr + cy * sp * sr
    const qz = cy * sp * cr - sy * cp * sr
    const qw = cy * cp * cr - sy * sp * sr
    for (const b of ship) {
      const tx = 2 * (qy * b.z - qz * b.y)
      const ty = 2 * (qz * b.x - qx * b.z)
      const tz = 2 * (qx * b.y - qy * b.x)
      put(out, i, b.x + qw * tx + qy * tz - qz * ty, DEPTH + lift + b.y + qw * ty + qz * tx - qx * tz, b.z + qw * tz + qx * ty - qy * tx, CELL, CELL, CELL, b.c)
      turn(out, i++, qx, qy, qz, qw)
    }
    hideFrom(out, i, N)
    return !ctx.reduced
  }
}
