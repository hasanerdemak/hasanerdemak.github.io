import { HI, N, type Context, type Form, type Target, type Framing } from '../types'
import { hideFrom, mix, ramp, rgb, smooth } from '../util'

const LAYERS = 2
const front = ramp(rgb('#ffb27a'), rgb('#ffe2bd'), rgb('#ffffff'), rgb('#d5fbf4'))
const back = ramp(rgb('#0f8f8c'), rgb('#19b3ad'), rgb('#7fe6dc'))
const hot = rgb('#ff6a35', 2)

/** Draws the lines with the page font and returns the inked pixels, about `want` of them. */
const trace = (lines: string[], want: number) => {
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  const draw = (size: number) => {
    const font = `780 ${size}px "Archivo Variable", "Arial Black", sans-serif`
    g.font = font
    g.fontStretch = 'expanded'
    canvas.width = Math.ceil(Math.max(...lines.map((l) => g.measureText(l).width))) + 2
    canvas.height = Math.ceil(size * (0.72 + (lines.length - 1) * 0.86)) + 2
    g.font = font
    g.fontStretch = 'expanded'
    lines.forEach((l, i) => g.fillText(l, 0, size * (0.7 + i * 0.86)))
    const { data, width, height } = g.getImageData(0, 0, canvas.width, canvas.height)
    const cells: number[] = []
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (data[(y * width + x) * 4 + 3] > 120) cells.push(x, height - 1 - y)
    return { cells, width, height }
  }
  const probe = draw(60)
  return draw(Math.floor(60 * Math.sqrt(want / (probe.cells.length / 2))))
}

export class Name implements Form {
  private at = new Float32Array(0)
  private count = 0
  private u = 0.1
  private high = 10
  private off = new Float32Array(0)
  private vel = new Float32Array(0)

  view(portrait: boolean): Framing {
    return portrait
      ? { target: [0, this.high / 2 + 0.2, 0], azimuth: -10, elevation: 8, width: 17.6, height: 16 }
      : { target: [0, this.high / 2 + 0.1, 0], azimuth: -8, elevation: 3, width: 26, height: 11 }
  }

  enter(ctx: Context) {
    const { cells, width, height } = trace(ctx.portrait ? ['HASAN', 'ERDEM', 'AK'] : ['HASAN', 'ERDEM AK'], HI ? 6200 : 2500)
    const wide = ctx.portrait ? 17 : 25.5
    this.u = wide / width
    this.high = height * this.u
    this.count = (cells.length / 2) * LAYERS
    this.at = new Float32Array(this.count * 3)
    for (let i = 0; i < this.count; i++) {
      const c = Math.floor(i / LAYERS) * 2
      this.at.set([(cells[c] + 0.5) * this.u - wide / 2, (cells[c + 1] + 0.5) * this.u, i % LAYERS ? 0.32 : -0.32], i * 3)
    }
    this.off = new Float32Array(this.count * 3)
    this.vel = new Float32Array(this.count * 3)
  }

  private hit(ctx: Context) {
    const { origin: o, direction: d } = ctx.pointer.ray
    const k = (0.6 - o.z) / d.z
    return { x: o.x + d.x * k, y: o.y + d.y * k }
  }

  tap(ctx: Context) {
    const h = this.hit(ctx)
    for (let i = 0; i < this.count; i++) {
      const a = i * 3
      const dx = this.at[a] - h.x
      const dy = this.at[a + 1] - h.y
      const dist = Math.hypot(dx, dy) + 0.4
      const f = 50 / (1 + dist * 0.5)
      this.vel[a] += (dx / dist) * f * (0.4 + ((i * 7) % 11) / 9)
      this.vel[a + 1] += (dy / dist) * f * 0.8 + ((i * 5) % 13) * 0.6
      this.vel[a + 2] += f * (((i * 13) % 17) / 17 - 0.3) * 1.5
    }
  }

  update(out: Target, ctx: Context) {
    const { dt } = ctx
    const { at, off, vel, u } = this
    const h = this.hit(ctx)
    const live = ctx.pointer.idle < 2.5 && !ctx.reduced
    const damp = Math.exp(-dt * 6)
    for (let i = 0; i < this.count; i++) {
      const a = i * 3
      const x = at[a]
      const y = at[a + 1]
      const z = at[a + 2]
      let fx = 0
      let fy = 0
      let fz = 0
      if (live) {
        const dx = x - h.x
        const dy = y - h.y
        const d2 = dx * dx + dy * dy
        if (d2 < 6.5) {
          const near = 1 - smooth(0.2, 2.5, Math.sqrt(d2))
          const grain = 0.5 + ((i * 37) % 29) / 29
          fx = dx * near * 95 * grain
          fy = dy * near * 95 * grain
          fz = near * 120 * grain
        }
      }
      vel[a] = (vel[a] + (fx - off[a] * 60) * dt) * damp
      vel[a + 1] = (vel[a + 1] + (fy - off[a + 1] * 60) * dt) * damp
      vel[a + 2] = (vel[a + 2] + (fz - off[a + 2] * 60) * dt) * damp
      off[a] += vel[a] * dt
      off[a + 1] += vel[a + 1] * dt
      off[a + 2] += vel[a + 2] * dt
      const heat = smooth(0.15, 2, Math.abs(off[a]) + Math.abs(off[a + 1]) + Math.abs(off[a + 2]))
      const base = (z > 0 ? front : back)(y / this.high)
      const p = i * 3
      out.p[p] = x + off[a]
      out.p[p + 1] = Math.max(u / 2, y + off[a + 1])
      out.p[p + 2] = z + off[a + 2]
      out.s[p] = out.s[p + 1] = u
      out.s[p + 2] = mix(0.64, u, heat)
      for (let k = 0; k < 3; k++) out.c[p + k] = mix(base[k], hot[k], heat)
    }

    hideFrom(out, this.count, N)
    return !ctx.reduced
  }
}
