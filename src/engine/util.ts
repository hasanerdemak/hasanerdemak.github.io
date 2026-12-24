import { Color } from 'three'
import type { Target } from './types'

export type RGB = [number, number, number]

export const rgb = (hex: string, gain = 1): RGB => {
  const c = new Color(hex)
  return [c.r * gain, c.g * gain, c.b * gain]
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const smooth = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a))
  return k * k * (3 - 2 * k)
}
export const mixRGB = (a: RGB, b: RGB, k: number): RGB => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]

/** Colour scale over 0..1 with evenly spaced stops, precomputed because forms sample it per block per frame. */
export const ramp = (...stops: RGB[]) => {
  const table = Array.from({ length: 257 }, (_, i) => {
    const v = (i / 256) * (stops.length - 1)
    const n = Math.min(stops.length - 2, Math.floor(v))
    return mixRGB(stops[n], stops[n + 1], v - n)
  })
  return (k: number) => table[(clamp(k) * 256) | 0]
}

/** Deterministic noise in 0..1, so every visit builds the same thing. */
export const rand = (i: number, seed = 0) => {
  const v = Math.sin(i * 127.1 + seed * 311.7 + 1.3) * 43758.5453
  return v - Math.floor(v)
}

export const put = (o: Target, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, c: RGB) => {
  const a = i * 3
  o.p[a] = x
  o.p[a + 1] = y
  o.p[a + 2] = z
  o.s[a] = sx
  o.s[a + 1] = sy
  o.s[a + 2] = sz
  o.c[a] = c[0]
  o.c[a + 1] = c[1]
  o.c[a + 2] = c[2]
}

export const turn = (o: Target, i: number, x: number, y: number, z: number, w: number) => {
  const a = i * 4
  o.q[a] = x
  o.q[a + 1] = y
  o.q[a + 2] = z
  o.q[a + 3] = w
}

export const used = { count: 0 }

/** Hides every element from `from` on, tucked inside elements that are visible. */
export const hideFrom = (o: Target, from: number, total: number) => {
  used.count = from
  for (let i = from; i < total; i++) {
    const src = (((i * 7919) % from) | 0) * 3
    const a = i * 3
    for (let k = 0; k < 3; k++) {
      o.p[a + k] = o.p[src + k]
      o.s[a + k] = 0
      o.c[a + k] = o.c[src + k]
    }
  }
}

export interface Voxel {
  x: number
  y: number
  z: number
  c: RGB
}

/** Fills a solid described by `at` with cells and keeps the ones on its surface. */
export const voxelise = (min: RGB, max: RGB, cell: number, at: (x: number, y: number, z: number) => RGB | null) => {
  const n = [0, 1, 2].map((k) => Math.ceil((max[k] - min[k]) / cell))
  const grid: (RGB | null)[] = []
  for (let x = 0; x < n[0]; x++)
    for (let y = 0; y < n[1]; y++) for (let z = 0; z < n[2]; z++) grid.push(at(min[0] + (x + 0.5) * cell, min[1] + (y + 0.5) * cell, min[2] + (z + 0.5) * cell))
  const get = (x: number, y: number, z: number) => (x < 0 || y < 0 || z < 0 || x >= n[0] || y >= n[1] || z >= n[2] ? null : grid[(x * n[1] + y) * n[2] + z])
  const out: Voxel[] = []
  for (let x = 0; x < n[0]; x++)
    for (let y = 0; y < n[1]; y++)
      for (let z = 0; z < n[2]; z++) {
        const c = get(x, y, z)
        if (!c) continue
        if (get(x - 1, y, z) && get(x + 1, y, z) && get(x, y - 1, z) && get(x, y + 1, z) && get(x, y, z - 1) && get(x, y, z + 1)) continue
        out.push({ x: min[0] + (x + 0.5) * cell, y: min[1] + (y + 0.5) * cell, z: min[2] + (z + 0.5) * cell, c })
      }
  return out
}

export const decode = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
